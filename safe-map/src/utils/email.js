// src/utils/email.js
const nodemailer = require('nodemailer');

let cachedTransporter = null;
let cachedKey = null;

/**
 * Trim whitespace and accidental surrounding quotes from Vercel / .env values.
 */
function cleanEnv(value) {
    if (typeof value !== 'string') return '';
    const trimmed = value.trim();
    if (
        (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
        (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
        return trimmed.slice(1, -1).trim();
    }
    return trimmed;
}

/**
 * Read and sanitize SMTP configuration from environment variables.
 */
function getSmtpConfig() {
    const host = cleanEnv(process.env.SMTP_HOST);
    const port = Number(cleanEnv(process.env.SMTP_PORT)) || 587;
    const user = cleanEnv(process.env.SMTP_USER);
    let pass = cleanEnv(process.env.SMTP_PASS);
    let from = cleanEnv(process.env.EMAIL_FROM);

    // Ensure From header is valid RFC 5322 format (e.g. "Safe Map <user@gmail.com>")
    const validFromRegex = /^(?:.+<[^\s@]+@[^\s@]+\.[^\s@]+>|[^\s@]+@[^\s@]+\.[^\s@]+)$/;
    if (!from || !validFromRegex.test(from)) {
        from = user ? `"Safe Map" <${user}>` : '"Safe Map" <no-reply@safemap.local>';
    }

    // Google displays 16-char App Passwords in 4-char groups separated by spaces
    if (host.toLowerCase().includes('gmail') && pass.replace(/\s+/g, '').length === 16) {
        pass = pass.replace(/\s+/g, '');
    }

    return { host, port, user, pass, from };
}

/**
 * Return names of any missing SMTP env vars.
 */
function getMissingSmtpVars() {
    const missing = [];
    if (!cleanEnv(process.env.SMTP_HOST)) missing.push('SMTP_HOST');
    if (!cleanEnv(process.env.SMTP_PORT)) missing.push('SMTP_PORT');
    if (!cleanEnv(process.env.SMTP_USER)) missing.push('SMTP_USER');
    if (!cleanEnv(process.env.SMTP_PASS)) missing.push('SMTP_PASS');
    return missing;
}

/**
 * Check whether real SMTP environment variables are configured.
 */
function hasSmtpEnv() {
    return getMissingSmtpVars().length === 0;
}

/**
 * Check whether email sending is available (real SMTP or dev Ethereal fallback).
 */
function isEmailConfigured() {
    return hasSmtpEnv() || process.env.NODE_ENV !== 'production';
}

/**
 * Escape basic HTML characters to keep user display names safe inside email HTML.
 */
function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function createSmtpTransporter({ host, port, user, pass }) {
    return nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
        connectionTimeout: 4500,
        greetingTimeout: 4500,
        socketTimeout: 6000,
    });
}

/**
 * Lazily create and reuse a Nodemailer transporter.
 * Uses configured SMTP credentials when present; falls back to an Ethereal test inbox in development.
 */
async function getTransporter() {
    if (hasSmtpEnv()) {
        const cfg = getSmtpConfig();
        const key = `smtp:${cfg.host}:${cfg.port}:${cfg.user}`;
        if (!cachedTransporter || cachedKey !== key) {
            cachedTransporter = createSmtpTransporter(cfg);
            cachedKey = key;
        }
        return { transporter: cachedTransporter, mode: 'smtp', cfg };
    }

    if (process.env.NODE_ENV === 'production') {
        throw new Error(`SMTP configuration is incomplete. Missing: ${getMissingSmtpVars().join(', ')}`);
    }

    if (!cachedTransporter || cachedKey !== 'ethereal') {
        const testAccount = await nodemailer.createTestAccount();
        cachedTransporter = nodemailer.createTransport({
            host: testAccount.smtp.host,
            port: testAccount.smtp.port,
            secure: testAccount.smtp.secure,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
            connectionTimeout: 8000,
            greetingTimeout: 8000,
            socketTimeout: 10000,
        });
        cachedKey = 'ethereal';
        console.warn('[Email] SMTP_* env vars are empty. Using Ethereal test inbox for development.');
    }

    return { transporter: cachedTransporter, mode: 'ethereal', cfg: getSmtpConfig() };
}

/**
 * Send a 6-digit OTP email for either account verification or password reset.
 * Never includes passwords or sensitive secrets.
 */
async function sendOtpEmail({ to, name, otp, purpose }) {
    const { transporter, mode, cfg } = await getTransporter();
    const isReset = purpose === 'reset';

    const subject = isReset
        ? 'Safe Map - Password Reset OTP'
        : 'Safe Map - Verify Your Email Address';

    const heading = isReset ? 'Password Reset Request' : 'Verify Your Email Address';
    const intro = isReset
        ? 'We received a request to reset your Safe Map account password. Enter the 6-digit OTP below to continue:'
        : 'Welcome to Safe Map! Please enter the 6-digit OTP below to verify your email address and activate your account:';

    const safeName = escapeHtml(name || 'Safe Map User');
    const safeOtp = escapeHtml(otp);

    const mailOptions = {
        from: cfg.from,
        to,
        subject,
        text: [
            `Hi ${name || 'Safe Map User'},`,
            '',
            intro,
            '',
            `Your 6-digit OTP: ${otp}`,
            '',
            'This code expires in 5 minutes. Do not share this code with anyone.',
            'If you did not request this, you can safely ignore this email.',
            '',
            '- Safe Map Team',
        ].join('\n'),
        html: `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background-color: #fff5eb; border-radius: 16px; border: 1px solid #eadbc8; color: #111f35;">
        <div style="text-align: center; margin-bottom: 20px;">
            <span style="font-size: 22px; font-weight: 800; letter-spacing: -0.5px; color: #111f35;">
                SAFE<span style="color: #f63049;">MAP</span>
            </span>
        </div>
        <div style="background-color: #ffffff; border-radius: 12px; padding: 24px; border: 1px solid rgba(17, 31, 53, 0.08);">
            <h2 style="margin: 0 0 12px; font-size: 20px; color: #111f35;">${heading}</h2>
            <p style="margin: 0 0 12px; font-size: 14px; color: #475569; line-height: 1.6;">Hi ${safeName},</p>
            <p style="margin: 0 0 20px; font-size: 14px; color: #475569; line-height: 1.6;">${intro}</p>
            <div style="text-align: center; margin: 24px 0;">
                <span style="display: inline-block; font-size: 32px; font-weight: 800; letter-spacing: 8px; padding: 14px 24px; background-color: #fff5eb; color: #f63049; border: 2px dashed #f63049; border-radius: 12px;">
                    ${safeOtp}
                </span>
            </div>
            <p style="margin: 0 0 8px; font-size: 13px; color: #475569;">
                This OTP will expire in <strong>5 minutes</strong>. For your security, never share this code with anyone.
            </p>
            <p style="margin: 0; font-size: 12px; color: #64748b;">
                If you did not request this, you can safely ignore this email.
            </p>
        </div>
    </div>`,
    };

    let info;
    try {
        info = await transporter.sendMail(mailOptions);
    } catch (err) {
        // Fallback from STARTTLS (587) to SMTPS (465) if Gmail socket/connection fails on serverless
        const canRetrySsl =
            mode === 'smtp' &&
            cfg.port !== 465 &&
            cfg.host.toLowerCase().includes('gmail') &&
            err.code !== 'EAUTH';

        if (!canRetrySsl) {
            throw err;
        }

        console.warn(`[Email] Port ${cfg.port} failed (${err.code || err.message}), retrying over port 465...`);
        const sslTransporter = createSmtpTransporter({ ...cfg, port: 465 });
        info = await sslTransporter.sendMail(mailOptions);
        cachedTransporter = sslTransporter;
        cachedKey = `smtp:${cfg.host}:465:${cfg.user}`;
    }

    if (mode === 'ethereal') {
        const previewUrl = nodemailer.getTestMessageUrl(info);
        console.log(`[Email] Ethereal OTP preview URL for ${to}: ${previewUrl}`);
    } else {
        console.log(`[Email] Sent ${purpose} OTP to ${to} (messageId: ${info.messageId})`);
    }
}

module.exports = {
    isEmailConfigured,
    getMissingSmtpVars,
    sendOtpEmail,
};
