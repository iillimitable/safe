// src/utils/otp.js
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_REGEX = /^\d{6}$/;

/**
 * Normalize an email string for consistent lookup and storage.
 */
function normalizeEmail(email) {
    return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/**
 * Generate a cryptographically secure 6-digit numeric OTP.
 */
function generateOtp() {
    return crypto.randomInt(0, 1000000).toString().padStart(6, '0');
}

/**
 * Hash a 6-digit OTP using bcrypt so plain-text OTPs are never persisted.
 */
function hashOtp(otp) {
    return bcrypt.hash(String(otp), 10);
}

/**
 * Compare a candidate OTP against a stored bcrypt hash.
 */
function verifyOtpHash(otp, hash) {
    if (!otp || !hash) return Promise.resolve(false);
    return bcrypt.compare(String(otp), hash);
}

/**
 * Generate a single-use random reset token and its SHA-256 hash.
 */
function generateResetToken() {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(token);
    return { token, tokenHash };
}

/**
 * Hash a high-entropy token with SHA-256.
 */
function hashToken(token) {
    return crypto.createHash('sha256').update(String(token)).digest('hex');
}

/**
 * Constant-time comparison between a raw token and a stored SHA-256 hex digest.
 */
function tokensMatch(rawToken, storedHash) {
    if (!rawToken || !storedHash) return false;
    const candidateHash = hashToken(rawToken);
    const a = Buffer.from(candidateHash, 'hex');
    const b = Buffer.from(storedHash, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

/**
 * Return remaining cooldown seconds if an OTP was sent within the last 60s.
 */
function getCooldownRemainingSeconds(lastSentAt) {
    if (!lastSentAt) return 0;
    const elapsed = Date.now() - new Date(lastSentAt).getTime();
    if (elapsed >= OTP_RESEND_COOLDOWN_MS) return 0;
    return Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000);
}

module.exports = {
    OTP_EXPIRY_MS,
    OTP_RESEND_COOLDOWN_MS,
    MAX_OTP_ATTEMPTS,
    RESET_TOKEN_EXPIRY_MS,
    EMAIL_REGEX,
    OTP_REGEX,
    normalizeEmail,
    generateOtp,
    hashOtp,
    verifyOtpHash,
    generateResetToken,
    hashToken,
    tokensMatch,
    getCooldownRemainingSeconds,
};
