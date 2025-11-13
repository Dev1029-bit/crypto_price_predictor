import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  User, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  LogIn, 
  UserPlus, 
  Github, 
  Chrome 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

const AuthPage = () => {
  const { login, register } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    rememberMe: false
  });

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (activeTab === 'signup') {
        if (formData.password !== formData.confirmPassword) {
          throw new Error('Passwords do not match');
        }
        
        console.log('🚀 Attempting registration with data:', {
          username: formData.username,
          email: formData.email,
          password: '***hidden***'
        });
        
        const result = await register({
          username: formData.username,
          email: formData.email,
          password: formData.password
        });
        
        console.log('📝 Registration result:', result);
        
        if (result.success) {
          showNotification('Registration successful! You are now logged in.', 'success');
          navigate('/prediction');
        } else {
          console.error('❌ Registration failed:', result.error);
          throw new Error(result.error || 'Registration failed');
        }
      } else {
        console.log('🔑 Attempting login with:', {
          username: formData.username,
          password: '***hidden***'
        });
        
        const result = await login({
          username: formData.username,
          password: formData.password
        });
        
        console.log('🔓 Login result:', result);
        
        if (result.success) {
          showNotification('Login successful!', 'success');
          navigate('/prediction');
        } else {
          console.error('❌ Login failed:', result.error);
          throw new Error(result.error || 'Login failed');
        }
      }
    } catch (error) {
      console.error('🚨 Auth error:', error);
      showNotification(
        error.message || 'Authentication failed',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const tabVariants = {
    inactive: { 
      backgroundColor: 'rgba(31, 41, 55, 0.5)',
      color: 'rgba(156, 163, 175, 1)'
    },
    active: { 
      backgroundColor: 'rgba(139, 92, 246, 0.2)',
      color: 'rgba(255, 255, 255, 1)'
    }
  };

  const formVariants = {
    hidden: { opacity: 0, x: activeTab === 'signin' ? -50 : 50 },
    visible: { opacity: 1, x: 0 }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-20">
      <motion.div 
        className="w-full max-w-md"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        {/* Auth Card */}
        <div className="glass-card p-8">
          {/* Tab Switcher */}
          <div className="flex mb-8">
            <motion.button
              className="flex-1 py-3 px-4 rounded-l-lg border border-r-0 border-gray-600 flex items-center justify-center transition-all duration-300"
              onClick={() => setActiveTab('signin')}
              variants={tabVariants}
              animate={activeTab === 'signin' ? 'active' : 'inactive'}
            >
              <LogIn className="w-4 h-4 mr-2" />
              Sign In
            </motion.button>
            <motion.button
              className="flex-1 py-3 px-4 rounded-r-lg border border-l-0 border-gray-600 flex items-center justify-center transition-all duration-300"
              onClick={() => setActiveTab('signup')}
              variants={tabVariants}
              animate={activeTab === 'signup' ? 'active' : 'inactive'}
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Sign Up
            </motion.button>
          </div>

          {/* Auth Header */}
          <motion.div 
            className="text-center mb-8"
            key={activeTab}
            variants={formVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl font-bold text-white mb-2">
              {activeTab === 'signin' ? 'Welcome Back!' : 'Join FutureCoin AI'}
            </h2>
            <p className="text-gray-400">
              {activeTab === 'signin' 
                ? 'Sign in to access your AI predictions' 
                : 'Create your account to start predicting'
              }
            </p>
          </motion.div>

          {/* Auth Form */}
          <motion.form 
            onSubmit={handleSubmit}
            key={activeTab}
            variants={formVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.5, delay: 0.1 }}
            className="space-y-6"
          >
            {/* Username Field */}
            <div>
              <label className="block text-gray-300 mb-2">
                <User className="w-4 h-4 inline mr-2" />
                Username
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-300"
                placeholder="Enter your username"
                required
              />
            </div>

            {/* Email Field (Sign Up Only) */}
            {activeTab === 'signup' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <label className="block text-gray-300 mb-2">
                  <Mail className="w-4 h-4 inline mr-2" />
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-300"
                  placeholder="Enter your email"
                  required
                />
              </motion.div>
            )}

            {/* Password Field */}
            <div>
              <label className="block text-gray-300 mb-2">
                <Lock className="w-4 h-4 inline mr-2" />
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-3 pr-12 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-300"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors duration-200"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Confirm Password Field (Sign Up Only) */}
            {activeTab === 'signup' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <label className="block text-gray-300 mb-2">
                  <Lock className="w-4 h-4 inline mr-2" />
                  Confirm Password
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-300"
                  placeholder="Confirm your password"
                  required
                />
              </motion.div>
            )}

            {/* Remember Me (Sign In Only) */}
            {activeTab === 'signin' && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="rememberMe"
                  id="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleInputChange}
                  className="w-4 h-4 text-primary-600 bg-dark-800 border-gray-600 rounded focus:ring-primary-500"
                />
                <label htmlFor="rememberMe" className="ml-2 text-gray-300">
                  Remember me
                </label>
              </div>
            )}

            {/* Submit Button */}
            <motion.button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-primary-600 to-purple-600 hover:from-primary-700 hover:to-purple-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
              ) : (
                activeTab === 'signin' ? (
                  <LogIn className="w-5 h-5 mr-2" />
                ) : (
                  <UserPlus className="w-5 h-5 mr-2" />
                )
              )}
              {loading ? 'Processing...' : (activeTab === 'signin' ? 'Sign In' : 'Sign Up')}
            </motion.button>
          </motion.form>

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-600"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-dark-900 text-gray-400">Or continue with</span>
            </div>
          </div>

          {/* Social Auth */}
          <div className="grid grid-cols-2 gap-4">
            <motion.button
              className="flex items-center justify-center px-4 py-3 border border-gray-600 rounded-lg text-white hover:bg-dark-700 transition-all duration-300"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Chrome className="w-5 h-5 mr-2" />
              Google
            </motion.button>
            <motion.button
              className="flex items-center justify-center px-4 py-3 border border-gray-600 rounded-lg text-white hover:bg-dark-700 transition-all duration-300"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Github className="w-5 h-5 mr-2" />
              GitHub
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default AuthPage;
