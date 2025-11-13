import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { 
  TrendingUp, 
  Brain, 
  Settings, 
  ArrowUp, 
  ArrowDown, 
  BarChart3, 
  Activity,
  Coins,
} from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../api/axiosConfig';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const cryptocurrencies = [
  { 
    id: 'bitcoin', 
    name: 'Bitcoin', 
    symbol: 'BTC', 
    icon: '₿', 
    price: '₹1,06,77,010.18',
    color: 'from-orange-500 to-yellow-500'
  },
  { 
    id: 'ethereum', 
    name: 'Ethereum', 
    symbol: 'ETH', 
    icon: 'Ξ', 
    price: '₹3,87,380',
    color: 'from-blue-500 to-purple-500'
  },
  { 
    id: 'binance', 
    name: 'Binance', 
    symbol: 'BNB', 
    icon: '🔸', 
    price: '₹1,13,120',
    color: 'from-yellow-400 to-orange-500'
  },
  { 
    id: 'solana', 
    name: 'Solana', 
    symbol: 'SOL', 
    icon: '◎', 
    price: '₹19,085',
    color: 'from-purple-500 to-pink-500'
  },
  { 
    id: 'avalanche', 
    name: 'Avalanche', 
    symbol: 'AVAX', 
    icon: '🔺', 
    price: '₹2,150',
    color: 'from-red-500 to-pink-500'
  }
];

const PredictionPage = () => {
  const { showNotification } = useNotification();
  const { user } = useAuth();
  
  const [selectedCoin, setSelectedCoin] = useState(cryptocurrencies[0]);
  const [timeFrame, setTimeFrame] = useState('1h');
  const [forecastingNumber, setForecastingNumber] = useState(7);
  const [loading, setLoading] = useState(false);
  const [predictionData, setPredictionData] = useState(null);
  const [chartType, setChartType] = useState('line');
  const [selectedFeature, setSelectedFeature] = useState('close');
  
  // New state for async task handling
  const [taskId, setTaskId] = useState(null);
  const [taskStatus, setTaskStatus] = useState(null);
  const [taskProgress, setTaskProgress] = useState(0);
  const [pollingInterval, setPollingInterval] = useState(null);
  // New state to prevent repeated notifications
  const [notificationShown, setNotificationShown] = useState(false);

  // Cleanup polling on component unmount
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  const pollTaskStatus = async (taskId) => {
    try {
      const response = await axiosInstance.get(`/api/predict/status/${taskId}/`);
      console.log('Polling response:', response.data); // Debug log
      if (response.data.success) {
        const { status, progress, result } = response.data;
        setTaskStatus(status);
        setTaskProgress(progress || 0);
        if (status === 'SUCCESS') {
          // Defensive: Only update if result is valid and not already set
          if (result && result.success && !notificationShown) {
            setPredictionData(result);
            showNotification('Prediction generated successfully!', 'success');
            setNotificationShown(true);
          }
          // Stop polling
          if (pollingInterval) {
            clearInterval(pollingInterval);
            setPollingInterval(null);
          }
          setLoading(false);
          setTaskId(null);
          setTaskStatus(null);
          setTaskProgress(0);
        } else if (status === 'FAILURE') {
          if (!notificationShown) {
            showNotification('Prediction generation failed', 'error');
            setNotificationShown(true);
          }
          if (pollingInterval) {
            clearInterval(pollingInterval);
            setPollingInterval(null);
          }
          setLoading(false);
          setTaskId(null);
          setTaskStatus(null);
          setTaskProgress(0);
        }
        // For PENDING or PROGRESS, continue polling
      } else {
        throw new Error(response.data.error || 'Failed to check task status');
      }
    } catch (error) {
      console.error('Task polling error:', error);
      if (pollingInterval) {
        clearInterval(pollingInterval);
        setPollingInterval(null);
      }
      if (!notificationShown) {
        showNotification('Error checking prediction status', 'error');
        setNotificationShown(true);
      }
      setLoading(false);
      setTaskId(null);
      setTaskStatus(null);
      setTaskProgress(0);
    }
  };

  const startTaskPolling = (taskId) => {
    setNotificationShown(false); // Reset notification state for new task
    // Poll every 2 seconds
    const interval = setInterval(() => {
      pollTaskStatus(taskId);
    }, 2000);
    
    setPollingInterval(interval);
    
    // Initial poll
    pollTaskStatus(taskId);
  };

  const handlePrediction = async () => {
    if (!user) {
      showNotification('Please login to generate predictions', 'error');
      return;
    }

    // Check if there's already a task running
    if (loading || taskId) {
      showNotification('Please wait for the current prediction to complete', 'warning');
      return;
    }

    setLoading(true);
    setTaskProgress(0);
    setTaskStatus('STARTING');
    
    try {
      // Start async prediction task
      const response = await axiosInstance.post('/api/predict/', {
        cryptocurrency: selectedCoin.id,
        time_frame: timeFrame,
        forecasting_number: forecastingNumber
      });

      if (response.data.success && response.data.task_id) {
        // Async task started successfully
        const newTaskId = response.data.task_id;
        setTaskId(newTaskId);
        setTaskStatus('PENDING');
        
        showNotification('Prediction task started. Please wait...', 'info');
        
        // Start polling for task status
        startTaskPolling(newTaskId);
        
      } else if (response.data.success && response.data.predictions) {
        // Synchronous response (fallback mode)
        setPredictionData(response.data);
        showNotification('Prediction generated successfully!', 'success');
        setLoading(false);
        
      } else {
        throw new Error(response.data.error || 'Prediction failed');
      }
    } catch (error) {
      console.error('Prediction error:', error);
      showNotification(error.response?.data?.error || 'Failed to start prediction', 'error');
      setLoading(false);
      setTaskId(null);
      setTaskStatus(null);
      setTaskProgress(0);
    }
  };

  // Handler for fetching actuals
  const handleFetchActuals = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.post('/api/prediction/update-actuals/');
      if (response.data.success) {
        if (response.data.updated) {
          showNotification('Successfully fetched actual price.', 'success');
        } else {
          showNotification('Wait for the forecasting period.', 'info');
        }
      } else {
        showNotification('Failed to trigger actuals update.', 'error');
      }
    } catch (error) {
      showNotification('Error triggering actuals update.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Defensive: Only render chart if predictionData is valid
  const chartData = predictionData && predictionData.predictions ? {
    labels: predictionData.predictions.map((_, index) => `Day ${index + 1}`),
    datasets: [
      {
        label: `${selectedCoin.name} Price (INR)`,
        data: predictionData.predictions.map(p => p.close),
        borderColor: 'rgb(139, 92, 246)',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(139, 92, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8
      }
    ]
  } : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      intersect: false,
      mode: 'index'
    },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          color: '#fff',
          font: {
            size: 14
          }
        }
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: '#fff',
        bodyColor: '#fff',
        borderColor: 'rgb(139, 92, 246)',
        borderWidth: 1
      }
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(255, 255, 255, 0.1)'
        },
        ticks: {
          color: '#fff'
        }
      },
      y: {
        grid: {
          color: 'rgba(255, 255, 255, 0.1)'
        },
        ticks: {
          color: '#fff'
        }
      }
    }
  };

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
            <span className="gradient-text">AI Prediction</span>
            <br />
            <span className="text-white">Dashboard</span>
          </motion.h1>
          
          <motion.p 
            className="text-xl text-gray-300 max-w-2xl mx-auto mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          >
            AI-Powered Cryptocurrency Analysis & Forecasting
          </motion.p>

          <motion.div 
            className="flex justify-center items-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.8 }}
          >
            <div className="text-center">
              <div className="text-3xl font-bold text-primary-400">80%</div>
              <div className="text-gray-400">Accuracy</div>
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* Main Dashboard */}
      <div className="container mx-auto px-4 space-y-8">
        {/* Cryptocurrency Selection */}
        <motion.section 
          className="glass-card p-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.8 }}
        >
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <Coins className="w-6 h-6 mr-3 text-primary-400" />
            Select Cryptocurrency for Prediction
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {cryptocurrencies.map((crypto, index) => (
              <motion.div
                key={crypto.id}
                className={`crypto-card cursor-pointer transition-all duration-300 ${
                  selectedCoin.id === crypto.id ? 'ring-2 ring-primary-500 bg-primary-500/10' : ''
                }`}
                onClick={() => setSelectedCoin(crypto)}
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 + index * 0.1, duration: 0.5 }}
              >
                <div className={`w-12 h-12 rounded-full bg-gradient-to-r ${crypto.color} flex items-center justify-center text-white text-xl font-bold mb-3`}>
                  {crypto.icon}
                </div>
                <div>
                  <div className="font-semibold text-white">{crypto.name}</div>
                  <div className="text-gray-400 text-sm">{crypto.symbol}</div>
                  <div className="text-primary-400 font-bold mt-1">{crypto.price}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Prediction Overview Section */}
        <div className="glass-card p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
            <TrendingUp className="w-6 h-6 mr-3 text-primary-400" />
            Prediction Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-primary-500/20 to-primary-600/20 border border-primary-500/30 rounded-lg p-4 text-center">
              <h4 className="text-primary-400 font-semibold mb-2">Predicted Price</h4>
              <div className="text-2xl font-bold text-white mb-1">
                {predictionData ? `₹${predictionData.predictions?.[predictionData.predictions.length-1]?.close?.toLocaleString('en-IN') || '--'}` : '₹--'}
              </div>
              <p className="text-primary-300 text-sm">Latest Predicted Close Price</p>
            </div>
          </div>
        </div>

        {/* Configuration and Results */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Configuration Panel */}
          <motion.section 
            className="glass-card p-6"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.2, duration: 0.8 }}
          >
            <h3 className="text-xl font-bold text-white mb-6 flex items-center">
              <Settings className="w-5 h-5 mr-3 text-primary-400" />
              Configuration
            </h3>
            
            <div className="space-y-6">
              <div>
                <label className="block text-gray-300 mb-2">Time Frame</label>
                <select 
                  value={timeFrame}
                  onChange={(e) => setTimeFrame(e.target.value)}
                  className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="1h">Hourly</option>
                  <option value="1d">Daily</option>
                </select>
              </div>
              
              <div>
                <label className="block text-gray-300 mb-2">Forecasting Number</label>
                <input 
                  type="number"
                  min="1"
                  max="30"
                  value={forecastingNumber}
                  onChange={(e) => setForecastingNumber(parseInt(e.target.value))}
                  className="w-full bg-dark-800 border border-gray-600 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              
              <button
                onClick={handlePrediction}
                disabled={loading}
                className="w-full bg-gradient-to-r from-primary-600 to-purple-600 hover:from-primary-700 hover:to-purple-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                ) : (
                  <Brain className="w-5 h-5 mr-2" />
                )}
                {loading ? (
                  taskStatus === 'STARTING' ? 'Starting...' :
                  taskStatus === 'PENDING' ? 'Queued...' :
                  taskStatus === 'PROGRESS' ? `Processing... ${taskProgress}%` :
                  'Generating...'
                ) : 'Generate Prediction'}
              </button>
              
              {/* Task Progress Indicator */}
              {loading && taskId && (
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between items-center text-sm text-gray-400">
                    <span>Task ID: {taskId.substring(0, 8)}...</span>
                    <span>{taskStatus || 'PENDING'}</span>
                  </div>
                  
                  {taskProgress > 0 && (
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-primary-600 to-purple-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${taskProgress}%` }}
                      />
                    </div>
                  )}
                  
                  <div className="text-xs text-gray-500 text-center">
                    {taskStatus === 'PENDING' && 'Waiting for available worker...'}
                    {taskStatus === 'PROGRESS' && 'Running ML inference...'}
                    {taskStatus === 'STARTING' && 'Initializing prediction task...'}
                  </div>
                </div>
              )}
            </div>
          </motion.section>

          {/* Results Panel */}
          <motion.section 
            className="lg:col-span-2 space-y-6"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.4, duration: 0.8 }}
          >
            {/* Chart Section */}
            <div className="glass-card p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-white">Price Prediction Chart (INR)</h3>
                <div className="flex items-center space-x-2">
                  {/* Feature Dropdown Selector */}
                  <select
                    value={selectedFeature}
                    onChange={e => setSelectedFeature(e.target.value)}
                    className="bg-dark-800 border border-gray-600 rounded-lg px-3 py-2 text-white mr-2"
                  >
                    <option value="open">Open</option>
                    <option value="high">High</option>
                    <option value="low">Low</option>
                    <option value="close">Close</option>
                    <option value="volume">Volume</option>
                  </select>
                  <button
                    onClick={() => setChartType('line')}
                    className={`px-4 py-2 rounded-lg transition-all duration-300 ${
                      chartType === 'line' 
                        ? 'bg-primary-600 text-white' 
                        : 'bg-dark-700 text-gray-300 hover:bg-dark-600'
                    }`}
                  >
                    Line Chart
                  </button>
                </div>
              </div>
              
              <div className="h-96">
                {chartData ? (
                  <Line data={{
                    ...chartData,
                    datasets: [
                      {
                        ...chartData.datasets[0],
                        label: `${selectedCoin.name} ${selectedFeature.charAt(0).toUpperCase() + selectedFeature.slice(1)} (INR)`,
                        data: predictionData.predictions?.map(p => p[selectedFeature]) || [],
                      }
                    ]
                  }} options={chartOptions} />
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-400">
                    <div className="text-center">
                      <TrendingUp className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p>Generate a prediction to see the chart</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Prediction Features Section (Moved Down) */}
            <motion.div className="glass-card p-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, duration: 0.8 }}>
              <h3 className="text-xl font-bold text-white mb-6 flex items-center">
                <BarChart3 className="w-5 h-5 mr-3 text-primary-400" />
                Prediction Features
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* Open Price */}
                <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/20 border border-blue-500/30 rounded-lg p-4 text-center">
                  <div className="flex items-center justify-center mb-3">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                      <BarChart3 className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <h4 className="text-blue-400 font-semibold mb-2">Open</h4>
                  <div className="text-base font-bold text-white mb-1"> {/* Reduced from text-lg to text-base */}
                    {predictionData ? 
                      `₹${predictionData.predictions?.[0]?.open?.toLocaleString('en-IN') || '0'}` 
                      : '₹--'
                    }
                  </div>
                  <p className="text-blue-300 text-sm">Opening Price</p>
                </div>

                {/* High Price */}
                <div className="bg-gradient-to-br from-green-500/20 to-green-600/20 border border-green-500/30 rounded-lg p-4 text-center">
                  <div className="flex items-center justify-center mb-3">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                      <ArrowUp className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <h4 className="text-green-400 font-semibold mb-2">High</h4>
                  <div className="text-base font-bold text-white mb-1"> {/* Reduced from text-lg to text-base */}
                    {predictionData ? 
                      `₹${Math.max(...(predictionData.predictions?.map(p => p.high) || [0]))?.toLocaleString('en-IN')}` 
                      : '₹--'
                    }
                  </div>
                  <p className="text-green-300 text-sm">Peak Price</p>
                </div>

                {/* Low Price */}
                <div className="bg-gradient-to-br from-red-500/20 to-red-600/20 border border-red-500/30 rounded-lg p-4 text-center">
                  <div className="flex items-center justify-center mb-3">
                    <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                      <ArrowDown className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <h4 className="text-red-400 font-semibold mb-2">Low</h4>
                  <div className="text-base font-bold text-white mb-1"> {/* Reduced from text-lg to text-base */}
                    {predictionData ? 
                      `₹${Math.min(...(predictionData.predictions?.map(p => p.low) || [0]))?.toLocaleString('en-IN')}` 
                      : '₹--'
                    }
                  </div>
                  <p className="text-red-300 text-sm">Lowest Price</p>
                </div>

                {/* Close Price */}
                <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/20 border border-purple-500/30 rounded-lg p-4 text-center">
                  <div className="flex items-center justify-center mb-3">
                    <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <h4 className="text-purple-400 font-semibold mb-2">Close</h4>
                  <div className="text-base font-bold text-white mb-1"> {/* Reduced from text-lg to text-base */}
                    {predictionData ? 
                      `₹${predictionData.predictions?.[predictionData.predictions.length - 1]?.close?.toLocaleString('en-IN') || '0'}` 
                      : '₹--'
                    }
                  </div>
                  <p className="text-purple-300 text-sm">Final Price</p>
                </div>

                {/* Volume */}
                <div className="bg-gradient-to-br from-indigo-500/20 to-indigo-600/20 border border-indigo-500/30 rounded-lg p-4 text-center">
                  <div className="flex items-center justify-center mb-3">
                    <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center">
                      <Activity className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <h4 className="text-indigo-400 font-semibold mb-2">Volume</h4>
                  <div className="text-base font-bold text-white mb-1"> {/* Reduced from text-lg to text-base */}
                    {predictionData ? 
                      `₹${predictionData.predictions?.[0]?.volume?.toLocaleString('en-IN') || '0'}` 
                      : '₹--'
                    }
                  </div>
                  <p className="text-indigo-300 text-sm">Trading Volume</p>
                </div>
              </div>

              {/* Feature Analysis - Only show when data is available */}
              {predictionData && (
                <div className="mt-6 bg-dark-800/50 rounded-lg p-4">
                  <h4 className="text-white font-semibold mb-3">Feature Analysis</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="text-gray-300">
                      <span className="text-blue-400">Price Range:</span> ₹{Math.min(...(predictionData.predictions?.map(p => p.low) || [0]))?.toLocaleString('en-IN')} - ₹{Math.max(...(predictionData.predictions?.map(p => p.high) || [0]))?.toLocaleString('en-IN')}
                    </div>
                    <div className="text-gray-300">
                      <span className="text-green-400">Price Change:</span> {predictionData.predictions?.length > 0 ? 
                        ((predictionData.predictions[predictionData.predictions.length - 1].close - predictionData.predictions[0].open) / predictionData.predictions[0].open * 100).toFixed(2)
                        : '0'}%
                    </div>
                  </div>
                </div>
              )}
            </motion.div>

            {/* Prediction Table */}
            {predictionData && (
              <div className="glass-card p-6">
                <h3 className="text-xl font-bold text-white mb-4">Detailed Predictions</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-white">
                    <thead>
                      <tr className="border-b border-gray-600">
                        <th className="text-left py-3">Period</th>
                        <th className="text-right py-3">Open</th>
                        <th className="text-right py-3">High</th>
                        <th className="text-right py-3">Low</th>
                        <th className="text-right py-3">Close</th>
                        <th className="text-right py-3">Volume</th>
                      </tr>
                    </thead>
                    <tbody>
                      {predictionData.predictions?.map((prediction, index) => (
                        <tr key={index} className="border-b border-gray-700/50 hover:bg-dark-700/50">
                          <td className="py-3">{timeFrame === '1h' ? `Hour ${index + 1}` : `Day ${index + 1}`}</td>
                          <td className="text-right py-3">₹{prediction.open?.toLocaleString('en-IN')}</td>
                          <td className="text-right py-3 text-green-400">₹{prediction.high?.toLocaleString('en-IN')}</td>
                          <td className="text-right py-3 text-red-400">₹{prediction.low?.toLocaleString('en-IN')}</td>
                          <td className="text-right py-3">₹{prediction.close?.toLocaleString('en-IN')}</td>
                          <td className="text-right py-3 text-purple-400">₹{prediction.volume?.toLocaleString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.section>
        </div>

        {/* Button to Trigger Actuals Update */}
        <div className="flex justify-end mb-4">
          <button
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded shadow"
            onClick={handleFetchActuals}
            disabled={loading}
          >
            Fetch Actual Market Data
          </button>
        </div>
      </div>
    </div>
  );
};

export default PredictionPage;
