import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUser = async () => {
            if (token) {
                axios.defaults.headers.common['x-auth-token'] = token;
                try {
                    const res = await axios.get('/api/auth/me');
                    setUser(res.data);
                } catch (err) {
                    console.error('Error fetching user', err);
                    logout();
                }
            } else {
                delete axios.defaults.headers.common['x-auth-token'];
                setUser(null);
            }
            setLoading(false);
        };
        fetchUser();
    }, [token]);

    const login = async (email, password) => {
        const res = await axios.post('/api/auth/login', { email, password });
        localStorage.setItem('token', res.data.token);
        setToken(res.data.token);
        return res.data;
    };

    const register = async (userData) => {
        const res = await axios.post('/api/auth/register', userData);
        return res.data;
    };

    const verifyEmailOtp = async (email, otp) => {
        const res = await axios.post('/api/auth/verify-email', { email, otp });
        return res.data;
    };

    const resendOtp = async (email, purpose = 'verification') => {
        const res = await axios.post('/api/auth/resend-otp', { email, purpose });
        return res.data;
    };

    const forgotPassword = async (email) => {
        const res = await axios.post('/api/auth/forgot-password', { email });
        return res.data;
    };

    const verifyResetOtp = async (email, otp) => {
        const res = await axios.post('/api/auth/verify-reset-otp', { email, otp });
        return res.data;
    };

    const resetPassword = async (email, resetToken, newPassword, confirmPassword) => {
        const res = await axios.post('/api/auth/reset-password', {
            email,
            resetToken,
            newPassword,
            confirmPassword,
        });
        return res.data;
    };

    const logout = () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                login,
                register,
                verifyEmailOtp,
                resendOtp,
                forgotPassword,
                verifyResetOtp,
                resetPassword,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
