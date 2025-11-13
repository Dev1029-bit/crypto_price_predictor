import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  History, 
  Download,
  Search,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import axiosInstance from '../api/axiosConfig';

const HistoryPage = () => {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    status: '',
    cryptocurrency: '',
    accuracy_level: '',
    date_from: '',
    date_to: ''
  });

  // Fetch prediction history
  const fetchPredictionHistory = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        page_size: '10',
        ...Object.fromEntries(Object.entries(filters).filter(([_, value]) => value))
      });

      const response = await axiosInstance.get(`/api/prediction-history/?${params}`);
      // DRF paginator returns { count, next, previous, results }
      if (response.status === 200 && Array.isArray(response.data.results)) {
        setPredictions(response.data.results);
        // Calculate total pages from count and page_size
        const total = response.data.count || 0;
        setCurrentPage(page);
        setTotalPages(Math.max(1, Math.ceil(total / 10)));
      } else {
        showNotification('Failed to fetch prediction history', 'error');
        setPredictions([]);
        setTotalPages(1);
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
      showNotification('Failed to fetch prediction history', 'error');
      setPredictions([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [filters, showNotification]);

  useEffect(() => {
    if (user) {
      fetchPredictionHistory();
    }
  }, [user, fetchPredictionHistory]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      cryptocurrency: '',
      accuracy_level: '',
      date_from: '',
      date_to: ''
    });
  };

  const getAccuracyColor = (accuracy) => {
    if (accuracy >= 95) return 'text-green-400';
    if (accuracy >= 85) return 'text-blue-400';
    if (accuracy >= 70) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getAccuracyBadge = (level) => {
    const badges = {
      excellent: { color: 'bg-green-500/20 text-green-400 border-green-500/30', icon: '🏆' },
      good: { color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', icon: '👍' },
      fair: { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', icon: '⚡' },
      poor: { color: 'bg-red-500/20 text-red-400 border-red-500/30', icon: '📉' }
    };
    
    const badge = badges[level] || badges.fair;
    return (
      <span className={`px-2 py-1 rounded-full text-xs border ${badge.color} flex items-center gap-1`}>
        <span>{badge.icon}</span>
        {level?.charAt(0).toUpperCase() + level?.slice(1) || 'N/A'}
      </span>
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return `₹${parseFloat(amount).toLocaleString('en-IN')}`;
  };

  if (!user) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center">
        <div className="text-center">
          <History className="w-16 h-16 mx-auto mb-4 text-primary-400" />
          <h2 className="text-2xl font-bold text-white mb-2">Please Login</h2>
          <p className="text-gray-400">You need to be logged in to view your prediction history.</p>
        </div>
      </div>
    );
  }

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
            <span className="gradient-text">Prediction</span>
            <br />
            <span className="text-white">History</span>
          </motion.h1>
          
          <motion.p 
            className="text-xl text-gray-300 max-w-2xl mx-auto mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            Track your prediction performance and analyze accuracy trends
          </motion.p>
        </div>
      </motion.section>

      <div className="container mx-auto px-4 space-y-8">
        {/* Search Section */}
        <motion.section 
          className="glass-card p-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.8 }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-4">
            <h3 className="text-xl font-bold text-white mb-4 lg:mb-0 flex items-center">
              <Search className="w-5 h-5 mr-3 text-primary-400" />
              Search
            </h3>
            
            <div className="flex flex-wrap gap-2">
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-all duration-300"
              >
                Clear All
              </button>
              
              <button
                onClick={() => fetchPredictionHistory(1)}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-all duration-300 flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                Search
              </button>
            </div>
          </div>

          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4"
            initial={{ opacity: 1, height: 'auto' }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ duration: 0.3 }}
          >
            <div>
              <label className="block text-gray-300 mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="w-full bg-dark-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-primary-500"
              >
                <option value="">All Status</option>
                <option value="verified">Verified</option>
                <option value="pending">Pending</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Cryptocurrency</label>
              <input
                type="text"
                placeholder="e.g., BTC"
                value={filters.cryptocurrency}
                onChange={(e) => handleFilterChange('cryptocurrency', e.target.value)}
                className="w-full bg-dark-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Accuracy Level</label>
              <select
                value={filters.accuracy_level}
                onChange={(e) => handleFilterChange('accuracy_level', e.target.value)}
                className="w-full bg-dark-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-primary-500"
              >
                <option value="">All Levels</option>
                <option value="excellent">Excellent ({'>'}95%)</option>
                <option value="good">Good (85-95%)</option>
                <option value="fair">Fair (70-84%)</option>
                <option value="poor">Poor ({'<'}70%)</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-300 mb-2">From Date</label>
              <input
                type="date"
                value={filters.date_from}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
                className="w-full bg-dark-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">To Date</label>
              <input
                type="date"
                value={filters.date_to}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
                className="w-full bg-dark-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </motion.div>
        </motion.section>

        {/* Predictions Table */}
        <motion.section 
          className="glass-card p-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0, duration: 0.8 }}
        >
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-white flex items-center">
              <History className="w-5 h-5 mr-3 text-primary-400" />
              Prediction History
            </h3>
            
            <button className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-all duration-300 flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-white">
                  <thead>
                    <tr className="border-b border-gray-600">
                      <th className="text-left py-3 px-2">Date & Time</th>
                      <th className="text-left py-3 px-2">Cryptocurrency</th>
                      <th className="text-right py-3 px-2">Predicted Price</th>
                      <th className="text-right py-3 px-2">Actual Price</th>
                      <th className="text-center py-3 px-2">Accuracy</th>
                      <th className="text-center py-3 px-2">Confidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {predictions.length === 0 ? (
                      // Show empty rows when no predictions
                      Array.from({ length: 5 }, (_, index) => (
                        <tr key={`empty-${index}`} className="border-b border-gray-700/50">
                          <td className="py-4 px-2 text-gray-500">--</td>
                          <td className="py-4 px-2 text-gray-500">--</td>
                          <td className="py-4 px-2 text-right text-gray-500">--</td>
                          <td className="py-4 px-2 text-right text-gray-500">--</td>
                          <td className="py-4 px-2 text-center text-gray-500">--</td>
                          <td className="py-4 px-2 text-center text-gray-500">--</td>
                        </tr>
                      ))
                    ) : (
                      predictions.map((prediction, index) => (
                        <motion.tr
                          key={prediction.id}
                          className="border-b border-gray-700/50 hover:bg-dark-700/50 transition-all duration-300"
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1, duration: 0.5 }}
                        >
                          <td className="py-4 px-2">
                            <div className="flex flex-col">
                              <span className="text-white text-sm">
                                {formatDate(prediction.prediction_date)}
                              </span>
                              <span className="text-gray-400 text-xs">
                                {prediction.days_since_prediction} days ago
                              </span>
                            </div>
                          </td>
                          
                          <td className="py-4 px-2">
                            <div className="flex flex-col">
                              <span className="text-white font-medium">
                                {prediction.cryptocurrency}
                              </span>
                            </div>
                          </td>
                          
                          <td className="py-4 px-2 text-right">
                            <span className="text-blue-400 font-medium">
                              {prediction.predicted_close !== null && prediction.predicted_close !== undefined && !isNaN(prediction.predicted_close)
                                ? formatCurrency(prediction.predicted_close)
                                : '--'}
                            </span>
                          </td>
                          
                          <td className="py-4 px-2 text-right">
                            {prediction.actual_price ? (
                              <span className="text-white font-medium">
                                {formatCurrency(prediction.actual_price)}
                              </span>
                            ) : (
                              <span className="text-gray-500">Pending</span>
                            )}
                          </td>
                          
                          <td className="py-4 px-2 text-center">
                            {prediction.accuracy ? (
                              <div className="flex flex-col items-center">
                                <span className={`font-bold ${getAccuracyColor(prediction.accuracy)}`}>
                                  {prediction.accuracy.toFixed(1)}%
                                </span>
                                {getAccuracyBadge(prediction.accuracy_level)}
                              </div>
                            ) : (
                              <span className="text-gray-500">N/A</span>
                            )}
                          </td>
                          
                          <td className="py-4 px-2 text-center">
                            <span className="text-purple-400 font-medium">
                              {prediction.confidence !== null && prediction.confidence !== undefined && !isNaN(prediction.confidence)
                                ? Number(prediction.confidence).toFixed(2)
                                : '--'}
                            </span>
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Show message when no predictions and not showing empty rows */}
              {predictions.length === 0 && (
                <div className="text-center py-8">
                  <History className="w-12 h-12 mx-auto mb-4 text-gray-500" />
                  <p className="text-gray-400">No prediction history found. Start making predictions to see them here!</p>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && predictions.length > 0 && (
                <div className="flex justify-center items-center mt-6 space-x-2">
                  <button
                    onClick={() => fetchPredictionHistory(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 bg-dark-700 hover:bg-dark-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  
                  <span className="text-gray-300 px-4">
                    Page {currentPage} of {totalPages}
                  </span>
                  
                  <button
                    onClick={() => fetchPredictionHistory(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 bg-dark-700 hover:bg-dark-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </motion.section>
      </div>
    </div>
  );
};

export default HistoryPage;
