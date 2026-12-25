const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { isEmailConfigured, getMissingSmtpVars, sendOtpEmail } = require('../utils/email');
const {
    OTP_EXPIRY_MS,
    MAX_OTP_ATTEMPTS,
    RESET_TOKEN_EXPIRY_MS,
    EMAIL_REGEX,
    OTP_REGEX,
    normalizeEmail,
    generateOtp,
    hashOtp,
    verifyOtpHash,
    generateResetToken,
    tokensMatch,
    getCooldownRemainingSeconds,
} = require('../utils/otp');

const GENERIC_RESET_RESPONSE = 'If an account with that email exists, a 6-digit OTP has been sent.';

// Rate limiters for OTP generation and verification
const otpGenerateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many OTP requests from this IP. Please try again after 15 minutes.' },
});

const otpVerifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many verification attempts. Please try again after 15 minutes.' },
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many login attempts from this IP. Please try again after 15 minutes.' },
});

/**
 * Assign a newly generated hashed OTP + 5-minute expiry onto a user document.
 */
async function assignOtpToUser(user, prefix) {
    const otp = generateOtp();
    const otpHash = await hashOtp(otp);
    const now = Date.now();

    user[`${prefix}OtpHash`] = otpHash;
    user[`${prefix}OtpExpiresAt`] = new Date(now + OTP_EXPIRY_MS);
    user[`${prefix}OtpAttempts`] = 0;
    user[`${prefix}OtpLastSentAt`] = new Date(now);

    return otp;
}

/**
 * Clear stored OTP fields for the given prefix ('email' or 'reset').
 */
function clearOtpFields(user, prefix, clearCooldown = false) {
    user[`${prefix}OtpHash`] = undefined;
    user[`${prefix}OtpExpiresAt`] = undefined;
    user[`${prefix}OtpAttempts`] = 0;
    if (clearCooldown) {
        user[`${prefix}OtpLastSentAt`] = undefined;
    }
}

/**
 * Shared OTP validation helper handling expiry, attempt limits, and constant-time bcrypt check.
 */
async function verifyUserOtp({ user, otp, prefix }) {
    const hashKey = `${prefix}OtpHash`;
    const expiresKey = `${prefix}OtpExpiresAt`;
    const attemptsKey = `${prefix}OtpAttempts`;
    const isReset = prefix === 'reset';

    if (!user[hashKey] || !user[expiresKey]) {
        return {
            ok: false,
            status: 400,
            message: isReset ? 'Invalid or expired OTP.' : 'No active OTP found. Please request a new OTP.',
        };
    }

    if (new Date(user[expiresKey]) < new Date()) {
        clearOtpFields(user, prefix);
        await user.save();
        return {
            ok: false,
            status: 400,
            message: isReset ? 'Invalid or expired OTP.' : 'OTP has expired. Please request a new OTP.',
        };
    }

    if ((user[attemptsKey] || 0) >= MAX_OTP_ATTEMPTS) {
        clearOtpFields(user, prefix);
        await user.save();
        return {
            ok: false,
            status: 429,
            message: 'Too many failed verification attempts. Please request a new OTP.',
        };
    }

    const isValid = await verifyOtpHash(otp, user[hashKey]);
    if (!isValid) {
        user[attemptsKey] = (user[attemptsKey] || 0) + 1;
        if (user[attemptsKey] >= MAX_OTP_ATTEMPTS) {
            clearOtpFields(user, prefix);
            await user.save();
            return {
                ok: false,
                status: 429,
                message: 'Too many failed verification attempts. Your OTP has been invalidated. Please request a new one.',
            };
        }

        await user.save();
        const remaining = MAX_OTP_ATTEMPTS - user[attemptsKey];
        return {
            ok: false,
            status: 400,
            message: isReset
                ? 'Invalid or expired OTP.'
                : `Invalid OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        };
    }

    clearOtpFields(user, prefix, true);
    return { ok: true };
}

/**
 * Shared password-recovery OTP sender that never reveals whether an email exists.
 */
async function handleForgotPasswordOtp(rawEmail) {
    const email = normalizeEmail(rawEmail);
    const user = await User.findOne({ email }).select('+resetOtpLastSentAt');

    if (!user || user.isBanned || user.authProvider === 'google' || !user.passwordHash) {
        return;
    }

    const cooldown = getCooldownRemainingSeconds(user.resetOtpLastSentAt);
    if (cooldown > 0) {
        return;
    }

    const otp = await assignOtpToUser(user, 'reset');
    user.resetTokenHash = undefined;
    user.resetTokenExpiresAt = undefined;
    await user.save();

    try {
        await sendOtpEmail({
            to: user.email,
            name: user.name,
            otp,
            purpose: 'reset',
        });
    } catch (emailErr) {
        clearOtpFields(user, 'reset', true);
        await user.save();
        throw emailErr;
    }
}

// @route   POST /api/auth/register
// @desc    Register user and send 6-digit email verification OTP
router.post('/register', otpGenerateLimiter, async (req, res) => {
    const { name, email, age, gender, password, confirmPassword } = req.body;
    const normalizedEmail = normalizeEmail(email);
    const trimmedName = typeof name === 'string' ? name.trim() : '';

    if (trimmedName.length < 3) {
        return res.status(400).json({ message: 'Name must be at least 3 characters' });
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    const parsedAge = Number(age);
    if (!Number.isFinite(parsedAge) || parsedAge < 18 || parsedAge > 100) {
        return res.status(400).json({ message: 'Age must be between 18 and 100' });
    }
    if (!['Male', 'Female', 'Other'].includes(gender)) {
        return res.status(400).json({ message: 'Please select a valid gender' });
    }
    if (!password || password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
        return res.status(400).json({ message: 'Passwords do not match' });
    }
    if (!isEmailConfigured()) {
        console.error('Email service not configured. Missing:', getMissingSmtpVars().join(', '));
        return res.status(500).json({ message: 'Email service is not configured. Please contact support.' });
    }

    try {
        let user = await User.findOne({ email: normalizedEmail }).select('+emailOtpLastSentAt');
        let isNewUser = false;

        if (user) {
            if (user.isBanned) {
                return res.status(403).json({ message: 'This email is associated with a banned account and cannot be used.' });
            }
            if (user.isEmailVerified) {
                return res.status(400).json({ message: 'User already exists' });
            }
            if (user.authProvider === 'google') {
                return res.status(400).json({ message: 'This email is registered with Google Sign-In. Please log in with Google.' });
            }

            const cooldown = getCooldownRemainingSeconds(user.emailOtpLastSentAt);
            if (cooldown > 0) {
                return res.status(429).json({
                    message: `Please wait ${cooldown}s before requesting another OTP.`,
                    retryAfter: cooldown,
                });
            }
        } else {
            isNewUser = true;
            user = new User({ email: normalizedEmail });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        user.name = trimmedName;
        user.age = parsedAge;
        user.gender = gender;
        user.passwordHash = passwordHash;
        user.authProvider = 'local';
        user.isEmailVerified = false;

        const otp = await assignOtpToUser(user, 'email');
        await user.save();

        try {
            await sendOtpEmail({
                to: user.email,
                name: user.name,
                otp,
                purpose: 'verification',
            });
        } catch (emailErr) {
            console.error('Error sending registration OTP email:', {
                code: emailErr.code,
                responseCode: emailErr.responseCode,
                message: emailErr.message,
            });
            if (isNewUser) {
                await User.findByIdAndDelete(user._id);
            } else {
                clearOtpFields(user, 'email', true);
                await user.save();
            }
            return res.status(500).json({ message: 'Failed to send verification OTP email. Please check email settings and try again.' });
        }

        res.status(201).json({
            message: 'Registration successful! Please enter the 6-digit OTP sent to your email.',
            email: user.email,
            requiresVerification: true,
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/auth/verify-email
// @desc    Verify registration 6-digit email OTP
router.post('/verify-email', otpVerifyLimiter, async (req, res) => {
    const normalizedEmail = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || '').trim();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (!OTP_REGEX.test(otp)) {
        return res.status(400).json({ message: 'Please enter a valid 6-digit OTP' });
    }

    try {
        const user = await User.findOne({ email: normalizedEmail }).select(
            '+emailOtpHash +emailOtpExpiresAt +emailOtpAttempts'
        );

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired verification request.' });
        }
        if (user.isBanned) {
            return res.status(403).json({ message: 'This account has been banned.' });
        }
        if (user.isEmailVerified) {
            return res.status(400).json({ message: 'Email is already verified. Please log in.' });
        }

        const result = await verifyUserOtp({ user, otp, prefix: 'email' });
        if (!result.ok) {
            return res.status(result.status).json({ message: result.message });
        }

        user.isEmailVerified = true;
        await user.save();

        res.json({ message: 'Email verified successfully! You can now log in.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/auth/resend-otp
// @desc    Resend 6-digit OTP for email verification or password reset (60s cooldown)
router.post('/resend-otp', otpGenerateLimiter, async (req, res) => {
    const normalizedEmail = normalizeEmail(req.body.email);
    const purpose = req.body.purpose === 'reset' ? 'reset' : 'verification';

    if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (!isEmailConfigured()) {
        console.error('Email service not configured. Missing:', getMissingSmtpVars().join(', '));
        return res.status(500).json({ message: 'Email service is not configured. Please contact support.' });
    }

    try {
        if (purpose === 'reset') {
            await handleForgotPasswordOtp(normalizedEmail);
            return res.json({ message: GENERIC_RESET_RESPONSE });
        }

        const user = await User.findOne({ email: normalizedEmail }).select('+emailOtpLastSentAt');
        if (!user) {
            return res.status(404).json({ message: 'Account not found. Please register first.' });
        }
        if (user.isBanned) {
            return res.status(403).json({ message: 'This account has been banned.' });
        }
        if (user.isEmailVerified) {
            return res.status(400).json({ message: 'Email is already verified. Please log in.' });
        }

        const cooldown = getCooldownRemainingSeconds(user.emailOtpLastSentAt);
        if (cooldown > 0) {
            return res.status(429).json({
                message: `Please wait ${cooldown}s before requesting a new OTP.`,
                retryAfter: cooldown,
            });
        }

        const otp = await assignOtpToUser(user, 'email');
        await user.save();

        try {
            await sendOtpEmail({
                to: user.email,
                name: user.name,
                otp,
                purpose: 'verification',
            });
        } catch (emailErr) {
            console.error('Error resending verification OTP:', {
                code: emailErr.code,
                responseCode: emailErr.responseCode,
                message: emailErr.message,
            });
            clearOtpFields(user, 'email', true);
            await user.save();
            return res.status(500).json({ message: 'Failed to send OTP email. Please try again.' });
        }

        res.json({ message: 'A new 6-digit OTP has been sent to your email.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/auth/login
// @desc    Login verified user and return JWT token
router.post('/login', loginLimiter, async (req, res) => {
    const normalizedEmail = normalizeEmail(req.body.email);
    const { password } = req.body;

    if (!EMAIL_REGEX.test(normalizedEmail) || typeof password !== 'string' || !password) {
        return res.status(400).json({ message: 'Invalid Credentials' });
    }

    try {
        const user = await User.findOne({ email: normalizedEmail });
        if (!user) return res.status(400).json({ message: 'Invalid Credentials' });

        if (user.isBanned) {
            return res.status(403).json({ message: 'This account has been banned.' });
        }

        if (!user.passwordHash) {
            return res.status(400).json({ message: 'Invalid Credentials' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid Credentials' });

        if (!user.isEmailVerified) {
            return res.status(403).json({
                message: 'Please verify your email address before logging in.',
                requiresVerification: true,
                email: user.email,
            });
        }

        const payload = { user: { id: user.id } };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' }, (err, token) => {
            if (err) throw err;
            res.json({ token });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/auth/forgot-password
// @desc    Initiate password recovery by sending a 6-digit OTP (non-enumerating)
router.post('/forgot-password', otpGenerateLimiter, async (req, res) => {
    const normalizedEmail = normalizeEmail(req.body.email);

    if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (!isEmailConfigured()) {
        console.error('Email service not configured. Missing:', getMissingSmtpVars().join(', '));
        return res.status(500).json({ message: 'Email service is not configured. Please contact support.' });
    }

    try {
        await handleForgotPasswordOtp(normalizedEmail);
        res.json({ message: GENERIC_RESET_RESPONSE });
    } catch (err) {
        console.error('Error in forgot-password:', err.message);
        res.status(500).json({ message: 'Unable to process password reset request right now. Please try again.' });
    }
});

// @route   POST /api/auth/verify-reset-otp
// @desc    Verify password reset OTP, invalidate OTP, and issue single-use reset token
router.post('/verify-reset-otp', otpVerifyLimiter, async (req, res) => {
    const normalizedEmail = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || '').trim();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (!OTP_REGEX.test(otp)) {
        return res.status(400).json({ message: 'Please enter a valid 6-digit OTP' });
    }

    try {
        const user = await User.findOne({ email: normalizedEmail }).select(
            '+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts'
        );

        if (!user || user.isBanned || user.authProvider === 'google' || !user.passwordHash) {
            return res.status(400).json({ message: 'Invalid or expired OTP.' });
        }

        const result = await verifyUserOtp({ user, otp, prefix: 'reset' });
        if (!result.ok) {
            return res.status(result.status).json({ message: result.message });
        }

        const { token, tokenHash } = generateResetToken();
        user.resetTokenHash = tokenHash;
        user.resetTokenExpiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);
        await user.save();

        res.json({
            message: 'OTP verified. You can now create a new password.',
            resetToken: token,
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/auth/reset-password
// @desc    Reset password with single-use reset token and invalidate all reset tokens/OTPs
router.post('/reset-password', otpVerifyLimiter, async (req, res) => {
    const normalizedEmail = normalizeEmail(req.body.email);
    const { resetToken, newPassword, confirmPassword } = req.body;

    if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (!resetToken || typeof resetToken !== 'string') {
        return res.status(400).json({ message: 'Invalid or expired reset session. Please request a new OTP.' });
    }
    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
        return res.status(400).json({ message: 'Passwords do not match' });
    }

    try {
        const user = await User.findOne({ email: normalizedEmail }).select(
            '+resetTokenHash +resetTokenExpiresAt'
        );

        if (
            !user ||
            user.isBanned ||
            user.authProvider === 'google' ||
            !user.resetTokenHash ||
            !user.resetTokenExpiresAt ||
            new Date(user.resetTokenExpiresAt) < new Date() ||
            !tokensMatch(resetToken, user.resetTokenHash)
        ) {
            return res.status(400).json({ message: 'Invalid or expired reset session. Please request a new OTP.' });
        }

        const salt = await bcrypt.genSalt(10);
        user.passwordHash = await bcrypt.hash(newPassword, salt);

        // Immediately invalidate OTP and reset token so neither can be reused
        clearOtpFields(user, 'reset', true);
        user.resetTokenHash = undefined;
        user.resetTokenExpiresAt = undefined;
        await user.save();

        res.json({ message: 'Password reset successful! You can now log in with your new password.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /api/auth/me
// @desc    Get current authenticated user data
router.get('/me', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-passwordHash');
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
