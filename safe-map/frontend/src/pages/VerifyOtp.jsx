import React, { useState, useEffect, useRef, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ShieldCheck, Mail, RefreshCw, ArrowLeft } from 'lucide-react';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

const getInitialPendingOtp = (locationState) => {
    if (locationState?.email) {
        return {
            email: locationState.email,
            mode: locationState.mode === 'reset' ? 'reset' : 'register',
            infoMessage: locationState.infoMessage || '',
        };
    }

    try {
        const stored = sessionStorage.getItem('pendingOtp');
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed?.email) {
                return {
                    email: parsed.email,
                    mode: parsed.mode === 'reset' ? 'reset' : 'register',
                    infoMessage: '',
                };
            }
        }
    } catch {
        // Ignore malformed sessionStorage data
    }

    return { email: '', mode: 'register', infoMessage: '' };
};

const VerifyOtp = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { verifyEmailOtp, verifyResetOtp, resendOtp } = useContext(AuthContext);

    const initial = getInitialPendingOtp(location.state);
    const [email] = useState(initial.email);
    const [mode] = useState(initial.mode);
    const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
    const [countdown, setCountdown] = useState(initial.email ? RESEND_COOLDOWN_SECONDS : 0);
    const [info, setInfo] = useState(initial.infoMessage);
    const [error, setError] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [resending, setResending] = useState(false);

    const inputRefs = useRef([]);

    useEffect(() => {
        if (countdown <= 0) return;
        const timer = setInterval(() => {
            setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [countdown]);

    useEffect(() => {
        if (email && inputRefs.current[0]) {
            inputRefs.current[0].focus();
        }
    }, [email]);

    const handleDigitChange = (index, value) => {
        const cleaned = value.replace(/\D/g, '');
        if (!cleaned) {
            const next = [...digits];
            next[index] = '';
            setDigits(next);
            return;
        }

        const next = [...digits];
        // Handle multi-digit input (e.g. mobile autofill)
        if (cleaned.length > 1) {
            const chars = cleaned.slice(0, OTP_LENGTH).split('');
            for (let i = 0; i < OTP_LENGTH; i++) {
                next[i] = chars[i] || '';
            }
            setDigits(next);
            const focusIdx = Math.min(chars.length, OTP_LENGTH - 1);
            inputRefs.current[focusIdx]?.focus();
            return;
        }

        next[index] = cleaned;
        setDigits(next);
        if (error) setError('');

        if (index < OTP_LENGTH - 1) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index, e) => {
        if (e.key === 'Backspace' && !digits[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        } else if (e.key === 'ArrowLeft' && index > 0) {
            inputRefs.current[index - 1]?.focus();
        } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
        if (!pasted) return;
        const next = Array(OTP_LENGTH).fill('');
        pasted.split('').forEach((ch, idx) => {
            next[idx] = ch;
        });
        setDigits(next);
        setError('');
        const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
        inputRefs.current[focusIdx]?.focus();
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        setError('');
        setInfo('');

        const otp = digits.join('');
        if (!/^\d{6}$/.test(otp)) {
            return setError('Please enter the complete 6-digit OTP.');
        }

        setVerifying(true);
        try {
            if (mode === 'reset') {
                const res = await verifyResetOtp(email, otp);
                sessionStorage.removeItem('pendingOtp');
                sessionStorage.setItem(
                    'pendingPasswordReset',
                    JSON.stringify({ email, resetToken: res.resetToken })
                );
                navigate('/reset-password', {
                    state: { email, resetToken: res.resetToken },
                });
            } else {
                const res = await verifyEmailOtp(email, otp);
                sessionStorage.removeItem('pendingOtp');
                navigate('/login', {
                    state: {
                        successMessage: res.message || 'Email verified successfully! You can now log in.',
                    },
                });
            }
        } catch (err) {
            setError(err.response?.data?.message || 'OTP verification failed. Please try again.');
        } finally {
            setVerifying(false);
        }
    };

    const handleResend = async () => {
        if (countdown > 0 || resending || !email) return;
        setError('');
        setInfo('');
        setResending(true);

        try {
            const purpose = mode === 'reset' ? 'reset' : 'verification';
            const res = await resendOtp(email, purpose);
            setInfo(res.message || 'A new 6-digit OTP has been sent to your email.');
            setDigits(Array(OTP_LENGTH).fill(''));
            setCountdown(RESEND_COOLDOWN_SECONDS);
            inputRefs.current[0]?.focus();
        } catch (err) {
            const retryAfter = err.response?.data?.retryAfter;
            if (retryAfter) {
                setCountdown(retryAfter);
            }
            setError(err.response?.data?.message || 'Failed to resend OTP.');
        } finally {
            setResending(false);
        }
    };

    if (!email) {
        return (
            <div className="max-w-md mx-auto mt-10 md:mt-20 p-6 md:p-8 glass px-4 md:px-8 text-center space-y-6">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <ShieldCheck size={28} className="text-primary" />
                </div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-black">Verification Session Missing</h2>
                    <p className="text-text-dim text-sm">
                        Please start from registration or password recovery to receive a 6-digit OTP.
                    </p>
                </div>
                <div className="flex flex-col gap-3">
                    <Link to="/register" className="btn-primary w-full text-center">
                        <span className="relative z-10">Go to Register</span>
                    </Link>
                    <Link to="/login" className="text-sm font-medium text-primary hover:text-primary-dark">
                        Back to Login
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-md mx-auto mt-4 sm:mt-10 md:mt-16 p-5 sm:p-8 glass">
            <div className="text-center mb-6 sm:mb-8 space-y-2.5">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <ShieldCheck size={28} className="text-primary" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-black">
                    {mode === 'reset' ? 'Verify Reset OTP' : 'Verify Your Email'}
                </h2>
                <p className="text-text-dim text-sm">
                    Enter the 6-digit OTP sent to{' '}
                    <span className="font-semibold text-bg-navy inline-flex items-center gap-1 break-all">
                        <Mail size={14} className="text-primary shrink-0" />
                        {email}
                    </span>
                </p>
                <p className="text-xs text-text-dim">OTP expires in 5 minutes.</p>
            </div>

            {info && !error && (
                <div className="bg-accent-safe/10 border border-accent-safe text-accent-safe px-4 py-2.5 rounded-lg mb-6 text-center text-sm">
                    {info}
                </div>
            )}

            {error && (
                <div className="bg-accent-danger/10 border border-accent-danger text-accent-danger px-4 py-2.5 rounded-lg mb-6 text-center text-sm">
                    {error}
                </div>
            )}

            <form onSubmit={handleVerify} className="space-y-6">
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5 max-w-[320px] mx-auto" onPaste={handlePaste}>
                    {digits.map((digit, index) => (
                        <input
                            key={index}
                            ref={(el) => {
                                inputRefs.current[index] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            pattern="\d*"
                            autoComplete={index === 0 ? 'one-time-code' : 'off'}
                            maxLength={1}
                            aria-label={`OTP digit ${index + 1}`}
                            value={digit}
                            onChange={(e) => handleDigitChange(index, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(index, e)}
                            className="w-full aspect-square min-h-[44px] max-h-[54px] text-center text-lg sm:text-xl font-bold rounded-xl border border-glass bg-white/80 text-bg-navy focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                        />
                    ))}
                </div>

                <button
                    type="submit"
                    disabled={verifying}
                    className="btn-primary w-full min-h-[48px] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    <span>{verifying ? 'Verifying...' : 'Verify OTP'}</span>
                </button>
            </form>

            <div className="mt-6 text-center space-y-4">
                <div className="text-sm text-text-dim">
                    Didn&apos;t receive the code?{' '}
                    <button
                        type="button"
                        onClick={handleResend}
                        disabled={countdown > 0 || resending}
                        className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-primary-dark disabled:text-text-dim disabled:cursor-not-allowed transition-colors"
                    >
                        <RefreshCw size={14} className={resending ? 'animate-spin' : ''} />
                        {resending
                            ? 'Sending...'
                            : countdown > 0
                                ? `Resend OTP in ${countdown}s`
                                : 'Resend OTP'}
                    </button>
                </div>

                <div>
                    <Link
                        to={mode === 'reset' ? '/forgot-password' : '/register'}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-text-dim hover:text-bg-navy transition-colors"
                    >
                        <ArrowLeft size={14} />
                        {mode === 'reset' ? 'Change email address' : 'Back to Register'}
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default VerifyOtp;
