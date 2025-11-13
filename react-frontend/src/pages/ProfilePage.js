import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { 
  User, 
  Mail, 
  Calendar, 
  Shield, 
  Star, 
  Edit3, 
  Save, 
  Camera,
  TrendingUp,
  Award,
  Activity,
  DollarSign
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import axiosInstance from '../api/axiosConfig';

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const { showNotification } = useNotification();
  
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState({
    totalPredictions: 0,
    accuracyRate: '85%',
    joinDate: new Date(),
    isVerified: true
  });
  
  const [editData, setEditData] = useState({
    firstName: user?.first_name || '',
    lastName: user?.last_name || '',
    email: user?.email || '',
    bio: ''
  });

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get('/api/profile/');
      if (response.data.success) {
        setUserProfile(response.data.profile);
        setEditData({
          firstName: response.data.profile.first_name || '',
          lastName: response.data.profile.last_name || '',
          email: response.data.profile.email || '',
          bio: response.data.profile.bio || ''
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await axios.post('/api/profile/update/', editData);
      if (response.data.success) {
        updateUser(response.data.user);
        setIsEditing(false);
        showNotification('Profile updated successfully!', 'success');
      } else {
        throw new Error(response.data.error || 'Update failed');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      showNotification(error.response?.data?.error || 'Failed to update profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const statsCards = [
    {
      title: 'Total Predictions',
      value: userProfile.totalPredictions,
      icon: TrendingUp,
      color: 'blue',
      suffix: ''
    },
    {
      title: 'Accuracy Rate',
      value: userProfile.accuracyRate,
      icon: Award,
      color: 'green',
      suffix: ''
    },
    {
      title: 'Active Days',
      value: Math.floor((new Date() - new Date(userProfile.joinDate)) / (1000 * 60 * 60 * 24)),
      icon: Activity,
      color: 'purple',
      suffix: ' days'
    },
    {
      title: 'Profit Margin',
      value: '12.5%',
      icon: DollarSign,
      color: 'yellow',
      suffix: ''
    }
  ];

  return (
    <div className="min-h-screen pt-20 pb-10">
      {/* Hero Section */}
      <motion.section 
        className="relative py-16 px-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <div className="container mx-auto text-center">
          <motion.h1 
            className="text-5xl md:text-6xl font-bold mb-6"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.8 }}
          >
            <span className="gradient-text">User Profile</span>
          </motion.h1>
          
          <motion.p 
            className="text-xl text-gray-300 max-w-2xl mx-auto mb-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            Manage Your Account & Trading Preferences
          </motion.p>

          <motion.p 
            className="text-gray-400 max-w-xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.8 }}
          >
            Customize your trading experience and manage your account settings.
          </motion.p>
        </div>
      </motion.section>

      {/* Profile Content */}
      <div className="container mx-auto px-4 space-y-8">
        {/* Account Information Section */}
        <motion.section 
          className="glass-card p-8"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.8 }}
        >
          <div className="flex justify-between items-start mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">Account Information</h2>
              <p className="text-gray-400">Manage your profile and trading preferences</p>
            </div>
            
            {/* Edit/Save Button */}
            <motion.button
              onClick={isEditing ? handleSave : () => setIsEditing(true)}
              disabled={loading}
              className={`flex items-center px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
                isEditing 
                  ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700' 
                  : 'bg-gradient-to-r from-primary-600 to-purple-600 hover:from-primary-700 hover:to-purple-700'
              } text-white disabled:opacity-50 disabled:cursor-not-allowed`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
              ) : isEditing ? (
                <Save className="w-5 h-5 mr-2" />
              ) : (
                <Edit3 className="w-5 h-5 mr-2" />
              )}
              {loading ? 'Saving...' : isEditing ? 'Save Changes' : 'Edit Profile'}
            </motion.button>
          </div>

          {/* Main Profile Card */}
          <div className="bg-gradient-to-br from-dark-800/80 to-dark-900/80 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-8 shadow-2xl">
            {/* Profile Header */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center space-y-6 lg:space-y-0 lg:space-x-8 mb-8">
              {/* Profile Avatar */}
              <motion.div 
                className="relative"
                whileHover={{ scale: 1.05 }}
                transition={{ duration: 0.3 }}
              >
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-white text-4xl font-bold shadow-2xl">
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
                <motion.button
                  className="absolute bottom-2 right-2 bg-dark-700 hover:bg-dark-600 text-white p-2 rounded-full border-2 border-gray-600 transition-all duration-300"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <Camera className="w-4 h-4" />
                </motion.button>
                
                {/* Status Badge */}
                <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center shadow-lg">
                  <div className="w-2 h-2 bg-white rounded-full mr-1 animate-pulse" />
                  Professional Trader
                </div>
              </motion.div>

              {/* Profile Info */}
              <div className="flex-1 space-y-4">
                <div>
                  <h3 className="text-3xl font-bold text-white mb-2">
                    {user?.get_full_name || user?.username || 'Anonymous User'}
                  </h3>
                  <p className="text-xl text-primary-400 font-medium">Cryptocurrency Analyst</p>
                </div>
                
                {/* Profile Badges */}
                <div className="flex flex-wrap gap-3">
                  <motion.span 
                    className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg"
                    whileHover={{ scale: 1.05 }}
                  >
                    {userProfile.totalPredictions} Predictions
                  </motion.span>
                  {userProfile.isVerified && (
                    <motion.span 
                      className="bg-gradient-to-r from-green-600 to-green-700 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg flex items-center"
                      whileHover={{ scale: 1.05 }}
                    >
                      <Shield className="w-4 h-4 mr-1" />
                      Verified Trader
                    </motion.span>
                  )}
                </div>
                
                {/* Rating */}
                <div className="flex items-center space-x-3">
                  <span className="text-2xl font-bold text-yellow-400">{userProfile.accuracyRate}</span>
                  <div className="flex space-x-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <span className="text-gray-400">Accuracy Rating</span>
                </div>
              </div>
            </div>

            {/* Account Details */}
            <div className="space-y-6">
              <h4 className="text-2xl font-bold text-white mb-6 flex items-center">
                <User className="w-6 h-6 mr-3 text-primary-400" />
                Account Details
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Full Name */}
                <motion.div 
                  className="bg-dark-700/50 backdrop-blur-sm border border-gray-600/50 rounded-xl p-6 hover:border-primary-500/50 transition-all duration-300"
                  whileHover={{ y: -2 }}
                >
                  <div className="flex items-start space-x-4">
                    <div className="bg-primary-600/20 p-3 rounded-lg">
                      <User className="w-6 h-6 text-primary-400" />
                    </div>
                    <div className="flex-1">
                      <label className="block text-gray-400 text-sm font-medium mb-2">Full Name</label>
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            name="firstName"
                            value={editData.firstName}
                            onChange={handleInputChange}
                            placeholder="First Name"
                            className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          />
                          <input
                            type="text"
                            name="lastName"
                            value={editData.lastName}
                            onChange={handleInputChange}
                            placeholder="Last Name"
                            className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                          />
                        </div>
                      ) : (
                        <span className="text-xl font-semibold text-white">
                          {`${editData.firstName} ${editData.lastName}` || user?.username || 'Not provided'}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>

                {/* Email */}
                <motion.div 
                  className="bg-dark-700/50 backdrop-blur-sm border border-gray-600/50 rounded-xl p-6 hover:border-primary-500/50 transition-all duration-300"
                  whileHover={{ y: -2 }}
                >
                  <div className="flex items-start space-x-4">
                    <div className="bg-blue-600/20 p-3 rounded-lg">
                      <Mail className="w-6 h-6 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <label className="block text-gray-400 text-sm font-medium mb-2">Email Address</label>
                      {isEditing ? (
                        <input
                          type="email"
                          name="email"
                          value={editData.email}
                          onChange={handleInputChange}
                          className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        />
                      ) : (
                        <span className="text-xl font-semibold text-white">
                          {editData.email || 'Not provided'}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>

                {/* Member Since */}
                <motion.div 
                  className="bg-dark-700/50 backdrop-blur-sm border border-gray-600/50 rounded-xl p-6 hover:border-primary-500/50 transition-all duration-300"
                  whileHover={{ y: -2 }}
                >
                  <div className="flex items-start space-x-4">
                    <div className="bg-green-600/20 p-3 rounded-lg">
                      <Calendar className="w-6 h-6 text-green-400" />
                    </div>
                    <div className="flex-1">
                      <label className="block text-gray-400 text-sm font-medium mb-2">Member Since</label>
                      <span className="text-xl font-semibold text-white">
                        {new Date(userProfile.joinDate).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'long' 
                        })}
                      </span>
                    </div>
                  </div>
                </motion.div>

                {/* Account Status */}
                <motion.div 
                  className="bg-dark-700/50 backdrop-blur-sm border border-gray-600/50 rounded-xl p-6 hover:border-primary-500/50 transition-all duration-300"
                  whileHover={{ y: -2 }}
                >
                  <div className="flex items-start space-x-4">
                    <div className="bg-purple-600/20 p-3 rounded-lg">
                      <Shield className="w-6 h-6 text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <label className="block text-gray-400 text-sm font-medium mb-2">Account Status</label>
                      <div className="flex items-center space-x-2">
                        <span className="text-xl font-semibold text-green-400">Verified</span>
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Bio (Full width) */}
                {isEditing && (
                  <motion.div 
                    className="md:col-span-2 bg-dark-700/50 backdrop-blur-sm border border-gray-600/50 rounded-xl p-6 hover:border-primary-500/50 transition-all duration-300"
                    whileHover={{ y: -2 }}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <div className="flex items-start space-x-4">
                      <div className="bg-indigo-600/20 p-3 rounded-lg">
                        <Edit3 className="w-6 h-6 text-indigo-400" />
                      </div>
                      <div className="flex-1">
                        <label className="block text-gray-400 text-sm font-medium mb-2">Bio</label>
                        <textarea
                          name="bio"
                          value={editData.bio}
                          onChange={handleInputChange}
                          rows={4}
                          placeholder="Tell us about yourself..."
                          className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Performance Stats */}
        <motion.section 
          className="glass-card p-8"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0, duration: 0.8 }}
        >
          <h2 className="text-3xl font-bold text-white mb-8 flex items-center">
            <TrendingUp className="w-8 h-8 mr-3 text-primary-400" />
            Performance Statistics
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {statsCards.map((stat, index) => (
              <motion.div
                key={stat.title}
                className="bg-gradient-to-br from-dark-800/80 to-dark-900/80 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6 hover:border-primary-500/50 transition-all duration-300"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 + index * 0.1, duration: 0.5 }}
                whileHover={{ y: -5 }}
              >
                <div className={`w-12 h-12 bg-${stat.color}-600/20 rounded-xl flex items-center justify-center mb-4`}>
                  <stat.icon className={`w-6 h-6 text-${stat.color}-400`} />
                </div>
                <div className={`text-3xl font-bold text-${stat.color}-400 mb-2`}>
                  {stat.value}{stat.suffix}
                </div>
                <div className="text-gray-400 font-medium">{stat.title}</div>
              </motion.div>
            ))}
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default ProfilePage;
