import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/authApi';
import axiosInstance from '../api/axiosInstance';
import { safeLocalStorageGet, sanitizeText } from '../utils/security';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    // XSS Hardening: Use safe localStorage reader to prevent
    // prototype pollution and handle corrupted data gracefully.
    // Removed vestigial access_token localStorage read (token is
    // stored only in memory via axios defaults).
    const storedUser = safeLocalStorageGet('user', null);
    if (storedUser && typeof storedUser === 'object' && storedUser.role) {
      return storedUser;
    }
    localStorage.removeItem('user');
    return null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
    };

    window.addEventListener('auth_session_expired', handleSessionExpired);
    return () => {
      window.removeEventListener('auth_session_expired', handleSessionExpired);
    };
  }, []);

  const login = async (email, password, role) => {
    setLoading(true);
    try {
      const response = await authApi.login(email, password, role);
      const { access_token, user: backendUser } = response.data;
      
      const mappedUser = {
        ...backendUser,
        name: sanitizeText(backendUser.full_name || '', 200),
        designation: backendUser.designation || null,
        title: backendUser.role === 'admin'
          ? 'Administrator · Training Office'
          : backendUser.role === 'mentor'
            ? `Mentor · ${sanitizeText(backendUser.email || '', 200)}`
            : `Trainee · ${sanitizeText(backendUser.email || '', 200)}`,
      };

      // Store the access token in memory (axios defaults) to prevent XSS
      axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      localStorage.setItem('user', JSON.stringify(mappedUser));
      
      setUser(mappedUser);
      return mappedUser;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout error on backend:', error);
    } finally {
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  const forgotPassword = async (email) => {
    try {
      return await authApi.forgotPassword(email);
    } catch (error) {
      console.error('Forgot password request failed:', error);
      throw error;
    }
  };

  const verifyOtp = async (email, otp) => {
    try {
      return await authApi.verifyOtp(email, otp);
    } catch (error) {
      console.error('Verify OTP request failed:', error);
      throw error;
    }
  };

  const resetPassword = async (token, newPassword) => {
    try {
      return await authApi.resetPasswordWithToken(token, newPassword);
    } catch (error) {
      console.error('Reset password request failed:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, forgotPassword, verifyOtp, resetPassword, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
