import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Lock, Eye, EyeOff, CheckCircle2 } from 'lucide-react';

const getInitialResetSession = (locationState) => {
    if (locationState?.email && locationState?.resetToken) {
        return { email: locationState.email, resetToken: locationState.resetToken };
    }

    try {
        const stored = sessionStorage.getItem('pendingPasswordReset');
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed?.email && parsed?.resetToken) {
                return { email: parsed.email, resetToken: parsed.resetToken };
            }
        }
    } catch {
        // Ignore malformed sessionStorage data
    }

    return { email: '', resetToken: '' };
};

const ResetPassword = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { resetPassword } = useContext(AuthContext);

    const initial = getInitialResetSession(location.state);
    const [email] = useState(initial.email);
    const [resetToken] = useState(initial.resetToken);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!success) return;
        const timer = setTimeout(() => {
            navigate('/login', {
                replace: true,
                state: { successMessage: success },
            });
        }, 1500);
        return () => clearTimeout(timer);
    }, [success, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (newPassword.length < 6) {
            return setError('New password must be at least 6 characters');
        }
        if (newPassword !== confirmPassword) {
            return setError('Passwords do not match');
        }

        setSubmitting(true);
        try {
            const res = await resetPassword(email, resetToken, newPassword, confirmPassword);
            sessionStorage.removeItem('pendingPasswordReset');
            setSuccess(res.message || 'Password reset successful! Redirecting to login...');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to reset password. Please request a new OTP.');
        } finally {
            setSubmitting(false);
        }
    };

    if (!email || !resetToken) {
        return (
            <div className="max-w-md mx-auto mt-10 md:mt-20 p-6 md:p-8 glass px-4 md:px-8 text-center space-y-6">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <Lock size={28} className="text-primary" />
                </div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-black">Reset Session Expired</h2>
                    <p className="text-text-dim text-sm">
                        Please verify your email with a new OTP before creating a new password.
                    </p>
                </div>
                <Link to="/forgot-password" className="btn-primary w-full inline-block text-center">
                    <span className="relative z-10">Request New OTP</span>
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-md mx-auto mt-4 sm:mt-10 md:mt-16 p-5 sm:p-8 glass">
            <div className="text-center mb-6 sm:mb-8 space-y-2.5">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <Lock size={28} className="text-primary" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-black">Create New Password</h2>
                <p className="text-text-dim text-sm break-all">
                    Set a strong new password for <span className="font-semibold text-bg-navy">{email}</span>
                </p>
            </div>

            {success && (
                <div className="bg-accent-safe/10 border border-accent-safe text-accent-safe px-4 py-3 rounded-lg mb-6 text-center text-sm flex items-center justify-center gap-2 font-medium">
                    <CheckCircle2 size={18} className="shrink-0" />
                    <span>{success}</span>
                </div>
            )}

            {error && (
                <div className="bg-accent-danger/10 border border-accent-danger text-accent-danger px-4 py-2.5 rounded-lg mb-6 text-center text-sm">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-text-main ml-1">New Password</label>
                    <div className="relative group">
                        <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors" />
                        <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            className="input-field pl-12"
                            value={newPassword}
                            onChange={(e) => {
                                if (error) setError('');
                                setNewPassword(e.target.value);
                            }}
                            disabled={Boolean(success)}
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-text-main ml-1">Confirm Password</label>
                    <div className="relative group">
                        <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors" />
                        <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="••••••••"
                            className="input-field pl-12 pr-12"
                            value={confirmPassword}
                            onChange={(e) => {
                                if (error) setError('');
                                setConfirmPassword(e.target.value);
                            }}
                            disabled={Boolean(success)}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-text-dim hover:text-bg-navy transition-colors"
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={submitting || Boolean(success)}
                    className="btn-primary w-full mt-4 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    <span className="relative z-10">{submitting ? 'Updating Password...' : 'Reset Password'}</span>
                </button>
            </form>
        </div>
    );
};

export default ResetPassword;
