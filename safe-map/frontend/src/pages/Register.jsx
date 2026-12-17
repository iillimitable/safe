import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Eye, EyeOff, User, Mail, Lock, Calendar } from 'lucide-react';

const Register = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        age: 18,
        gender: 'Male',
        password: '',
        confirmPassword: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { register } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleChange = (e) => {
        if (error) setError('');
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const trimmedName = formData.name.trim();
        const normalizedEmail = formData.email.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (trimmedName.length < 3) return setError('Name must be at least 3 characters');
        if (!emailRegex.test(normalizedEmail)) return setError('Please enter a valid email address');
        if (Number(formData.age) < 18 || Number(formData.age) > 100) return setError('Age must be between 18 and 100');
        if (formData.password.length < 6) return setError('Password must be at least 6 characters');
        if (formData.password !== formData.confirmPassword) return setError('Passwords do not match');

        setSubmitting(true);
        try {
            const res = await register({
                name: trimmedName,
                email: normalizedEmail,
                age: Number(formData.age),
                gender: formData.gender,
                password: formData.password,
                confirmPassword: formData.confirmPassword,
            });
            const targetEmail = res.email || normalizedEmail;
            sessionStorage.setItem('pendingOtp', JSON.stringify({ email: targetEmail, mode: 'register' }));
            navigate('/verify-otp', {
                state: {
                    email: targetEmail,
                    mode: 'register',
                    infoMessage: res.message || 'Please enter the 6-digit OTP sent to your email.',
                },
            });
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-md mx-auto mt-3 sm:mt-8 p-5 sm:p-8 glass">
            <div className="text-center mb-6 sm:mb-8">
                <h2 className="text-2xl sm:text-3xl font-bold text-black mb-1.5">Register yourself</h2>
                <p className="text-text-dim text-sm">Create an account to start reporting</p>
            </div>

            {error && (
                <div className="bg-accent-danger/10 border border-accent-danger text-accent-danger px-4 py-2 rounded-lg mb-6 text-center text-sm">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-text-main ml-1">Full Name</label>
                    <div className="relative group">
                        <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors" />
                        <input
                            type="text"
                            name="name"
                            placeholder="e.g. Khushi Tiwari"
                            className="input-field pl-12"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-text-main ml-1">Email Address</label>
                    <div className="relative group">
                        <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors" />
                        <input
                            type="email"
                            name="email"
                            placeholder="your@email.com"
                            className="input-field pl-12"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-text-main ml-1">Age</label>
                    <div className="relative group">
                        <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors" />
                        <input
                            type="number"
                            name="age"
                            min="18"
                            max="60"
                            className="input-field pl-12"
                            value={formData.age}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-text-main ml-1">Gender</label>
                    <div className="relative group">
                        <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors" />
                        <select
                            name="gender"
                            className="input-field pl-12"
                            value={formData.gender}
                            onChange={handleChange}
                            required
                        >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-text-main ml-1">Password</label>
                    <div className="relative group">
                        <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-dim group-focus-within:text-primary transition-colors" />
                        <input
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            placeholder="••••••••"
                            className="input-field pl-12"
                            value={formData.password}
                            onChange={handleChange}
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
                            name="confirmPassword"
                            autoComplete="new-password"
                            placeholder="••••••••"
                            className="input-field pl-12 pr-12"
                            value={formData.confirmPassword}
                            onChange={handleChange}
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
                    className="btn-primary w-full mt-4 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    <span className="relative z-10">{submitting ? 'Sending OTP...' : 'Register'}</span>
                </button>
            </form>

            <div className="mt-8 text-center text-sm text-text-dim">
                Already have an account?{' '}
                <Link to="/login" className="text-primary hover:text-primary-hover font-medium transition-colors">
                    Login
                </Link>
            </div>
        </div>
    );
};

export default Register;

