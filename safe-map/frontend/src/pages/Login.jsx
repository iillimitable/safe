import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
    Eye,
    EyeOff,
    Mail,
    Lock,
    ArrowRight,
    Sparkles,
} from 'lucide-react';

const TYPEWRITER_TEXT = 'What is Safe Map? Click here';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [unverifiedEmail, setUnverifiedEmail] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [redirectingToOtp, setRedirectingToOtp] = useState(false);
    const { login, resendOtp } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const successMessage = location.state?.successMessage || '';
    const [typedLength, setTypedLength] = useState(0);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setTypedLength(TYPEWRITER_TEXT.length);
            return undefined;
        }

        let delay = isDeleting ? 35 : 65;
        if (!isDeleting && typedLength === TYPEWRITER_TEXT.length) {
            delay = 2200;
        } else if (isDeleting && typedLength === 0) {
            delay = 450;
        }

        const timer = setTimeout(() => {
            if (!isDeleting && typedLength < TYPEWRITER_TEXT.length) {
                setTypedLength((n) => n + 1);
            } else if (!isDeleting && typedLength === TYPEWRITER_TEXT.length) {
                setIsDeleting(true);
            } else if (isDeleting && typedLength > 0) {
                setTypedLength((n) => n - 1);
            } else {
                setIsDeleting(false);
            }
        }, delay);

        return () => clearTimeout(timer);
    }, [typedLength, isDeleting]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setUnverifiedEmail('');

        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail || !password) {
            return setError('Please enter your email and password');
        }

        setSubmitting(true);
        try {
            await login(normalizedEmail, password);
            navigate('/welcome');
        } catch (err) {
            const data = err.response?.data;
            setError(data?.message || 'Login failed');
            if (data?.requiresVerification) {
                setUnverifiedEmail(data.email || normalizedEmail);
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleVerifyNow = async () => {
        if (!unverifiedEmail) return;
        setRedirectingToOtp(true);
        let infoMessage = 'Enter the 6-digit OTP sent to your email.';
        try {
            const res = await resendOtp(unverifiedEmail, 'verification');
            infoMessage = res.message || infoMessage;
        } catch (err) {
            // If within 60s cooldown, still take user to the OTP page
            if (err.response?.status !== 429) {
                setError(err.response?.data?.message || 'Unable to send OTP right now.');
                setRedirectingToOtp(false);
                return;
            }
            infoMessage = err.response?.data?.message || infoMessage;
        }
        sessionStorage.setItem('pendingOtp', JSON.stringify({ email: unverifiedEmail, mode: 'register' }));
        navigate('/verify-otp', {
            state: { email: unverifiedEmail, mode: 'register', infoMessage },
        });
    };

    return (
        <div className="max-w-md mx-auto mt-4 sm:mt-10 md:mt-14 space-y-4">
            <div className="p-5 sm:p-8 glass">
                <div className="text-center mb-6 sm:mb-7">
                    <h2 className="text-2xl sm:text-3xl font-bold text-black mb-1.5">Login</h2>
                    <p className="text-text-dim text-sm">Login to your Safe Map account</p>
                </div>

                {successMessage && !error && (
                    <div className="bg-accent-safe/10 border border-accent-safe text-accent-safe px-4 py-2.5 rounded-lg mb-6 text-center text-sm font-medium">
                        {successMessage}
                    </div>
                )}

                {error && (
                    <div className="bg-accent-danger/10 border border-accent-danger text-accent-danger px-4 py-3 rounded-lg mb-6 text-center text-sm space-y-2">
                        <p>{error}</p>
                        {unverifiedEmail && (
                            <button
                                type="button"
                                onClick={handleVerifyNow}
                                disabled={redirectingToOtp}
                                className="inline-block text-xs font-bold underline hover:opacity-80 disabled:opacity-50"
                            >
                                {redirectingToOtp ? 'Sending OTP...' : 'Verify Email Now'}
                            </button>
                        )}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                        <label className="text-sm font-medium text-text-main ml-1">Email Address</label>
                        <div className="relative group">
                            <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors pointer-events-none" />
                            <input
                                type="email"
                                inputMode="email"
                                autoComplete="email"
                                placeholder="your@email.com"
                                className="input-field pl-11"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between ml-1">
                            <label className="text-sm font-medium text-text-main">Password</label>
                            <Link
                                to="/forgot-password"
                                className="text-xs font-medium text-primary hover:text-primary-dark py-1 transition-colors"
                            >
                                Forgot Password?
                            </Link>
                        </div>
                        <div className="relative group">
                            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors pointer-events-none" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                placeholder="••••••••"
                                className="input-field pl-11 pr-12"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-text-dim hover:text-bg-navy transition-colors rounded-lg"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="btn-primary w-full min-h-[48px] mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        <span>{submitting ? 'Logging in...' : 'Login'}</span>
                    </button>
                </form>

                <div className="mt-7 text-center text-sm text-text-dim">
                    Don&apos;t have an account?{' '}
                    <Link to="/register" className="text-primary hover:text-primary-hover font-semibold transition-colors">
                        Register
                    </Link>
                </div>
            </div>

            {/* Animated Typewriter CTA Button Below Login */}
            <Link
                to="/about"
                aria-label={TYPEWRITER_TEXT}
                className="group glass w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 border border-primary/25 bg-white/80 hover:bg-white hover:border-primary/50 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-300 shadow-md"
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                        <Sparkles size={16} />
                    </span>
                    <span className="relative text-xs sm:text-sm font-extrabold text-bg-navy text-left">
                        <span aria-hidden="true" className="invisible select-none">
                            {TYPEWRITER_TEXT}
                        </span>
                        <span aria-hidden="true" className="absolute inset-0 flex items-center whitespace-nowrap">
                            <span>{TYPEWRITER_TEXT.slice(0, typedLength)}</span>
                            <span className="inline-block w-[2px] h-4 bg-primary ml-0.5 animate-caret-blink" />
                        </span>
                    </span>
                </div>
                <ArrowRight
                    size={17}
                    className="text-primary shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                />
            </Link>
        </div>
    );
};

export default Login;
