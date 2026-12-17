import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Mail, KeyRound, ArrowLeft } from 'lucide-react';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { forgotPassword } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const normalizedEmail = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return setError('Please enter a valid email address');
        }

        setSubmitting(true);
        try {
            const res = await forgotPassword(normalizedEmail);
            sessionStorage.setItem('pendingOtp', JSON.stringify({ email: normalizedEmail, mode: 'reset' }));
            navigate('/verify-otp', {
                state: {
                    email: normalizedEmail,
                    mode: 'reset',
                    infoMessage: res.message || 'If an account with that email exists, a 6-digit OTP has been sent.',
                },
            });
        } catch (err) {
            setError(err.response?.data?.message || 'Unable to process request. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-md mx-auto mt-4 sm:mt-10 md:mt-16 p-5 sm:p-8 glass">
            <div className="text-center mb-6 sm:mb-8 space-y-2.5">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <KeyRound size={28} className="text-primary" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-black">Forgot Password</h2>
                <p className="text-text-dim text-sm">
                    Enter your registered email address and we&apos;ll send you a 6-digit OTP to reset your password.
                </p>
            </div>

            {error && (
                <div className="bg-accent-danger/10 border border-accent-danger text-accent-danger px-4 py-2.5 rounded-lg mb-6 text-center text-sm">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-text-main ml-1">Registered Email Address</label>
                    <div className="relative group">
                        <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors" />
                        <input
                            type="email"
                            placeholder="your@email.com"
                            className="input-field pl-12"
                            value={email}
                            onChange={(e) => {
                                if (error) setError('');
                                setEmail(e.target.value);
                            }}
                            required
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary w-full disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    <span className="relative z-10">{submitting ? 'Sending OTP...' : 'Send OTP'}</span>
                </button>
            </form>

            <div className="mt-8 text-center">
                <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-dark transition-colors"
                >
                    <ArrowLeft size={15} />
                    Back to Login
                </Link>
            </div>
        </div>
    );
};

export default ForgotPassword;
