import React, { createContext, useContext, useState, useEffect } from 'react';
import axiosInstance from '../api/axiosConfig';

export const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Use configured axios instance (configuration is in axiosConfig.js)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('authToken'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in on app start
    const checkAuthStatus = async () => {
      try {
        const storedToken = localStorage.getItem('authToken');
        const storedUser = localStorage.getItem('user');
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          setLoading(false);
          // Always verify token validity on startup
          try {
            const response = await axiosInstance.get('/api/auth/status/');
            if (!response.data.success) {
              // Token is invalid, clear storage and force logout
              logout();
            }
          } catch {
            // Network error or invalid token, force logout
            logout();
          }
        } else {
          setLoading(false);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        logout();
      }
    };

    // Listen for auth expiration events from axios interceptor
    const handleAuthExpired = () => {
      logout();
    };

    window.addEventListener('auth-expired', handleAuthExpired);
    checkAuthStatus();

    return () => {
      window.removeEventListener('auth-expired', handleAuthExpired);
    };
  }, []);

  const login = async (credentials) => {
    try {
      console.log('🔧 AuthContext login called with:', credentials);
      console.log('🌐 Making request to:', axiosInstance.defaults.baseURL + '/api/auth/login/');
      
      const response = await axiosInstance.post('/api/auth/login/', credentials);
      
      console.log('📡 Login response status:', response.status);
      console.log('📄 Login response data:', response.data);
      
      if (response.data.success) {
        const { user: userData, token: authToken } = response.data;
        setUser(userData);
        setToken(authToken);
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('user', JSON.stringify(userData));
        console.log('✅ Login successful, user logged in');
        return { success: true };
      } else {
        console.log('❌ Login failed:', response.data.error);
        return { success: false, error: response.data.error || 'Login failed' };
      }
    } catch (error) {
      console.error('🚨 Login error:', error);
      console.error('📡 Error response:', error.response?.data);
      console.error('🔢 Error status:', error.response?.status);
      return { success: false, error: error.response?.data?.error || 'Login failed' };
    }
  };

  const logout = async () => {
    try {
      await axiosInstance.post('/api/auth/logout/');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      // Optionally redirect to login page
      window.location.href = '/login';
    }
  };

  const updateUser = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const register = async (credentials) => {
    try {
      console.log('🔧 AuthContext register called with:', credentials);
      console.log('🌐 Making request to:', axiosInstance.defaults.baseURL + '/api/auth/register/');
      
      const response = await axiosInstance.post('/api/auth/register/', credentials);
      
      console.log('📡 Registration response status:', response.status);
      console.log('📄 Registration response data:', response.data);
      
      if (response.data.success) {
        const { user: userData, token: authToken } = response.data;
        setUser(userData);
        setToken(authToken);
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('user', JSON.stringify(userData));
        console.log('✅ Registration successful, user logged in');
        return { success: true };
      } else {
        console.log('❌ Registration failed:', response.data.error);
        return { success: false, error: response.data.error || 'Registration failed' };
      }
    } catch (error) {
      console.error('🚨 Registration error:', error);
      console.error('📡 Error response:', error.response?.data);
      console.error('🔢 Error status:', error.response?.status);
      return { success: false, error: error.response?.data?.error || 'Registration failed' };
    }
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    register,
    updateUser,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
