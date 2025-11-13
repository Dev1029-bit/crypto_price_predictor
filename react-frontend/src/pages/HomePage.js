import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  LineChart, 
  Brain, 
  Shield, 
  TrendingUp, 
  ArrowRight
} from 'lucide-react';

const HomePage = () => {
  const features = [
    {
      icon: <Brain className="h-8 w-8" />,
      title: 'AI-Powered Predictions',
      description: 'Advanced LSTM neural networks trained on historical data for accurate cryptocurrency price forecasting.'
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: 'Secure & Reliable',
      description: 'Enterprise-grade security with encrypted data transmission and secure user authentication.'
    },
    {
      icon: <TrendingUp className="h-8 w-8" />,
      title: 'Multiple Timeframes',
      description: 'Hourly and daily predictions with customizable forecasting periods up to 30 days.'
    }
  ];

  return (
    <div className="pt-16">
      {/* Hero Section */}
      <section className="min-h-screen flex items-center justify-center relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          >
            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              <span className="gradient-text">Future</span>
              <span className="text-white">Coin AI</span>
            </h1>
            <p className="text-xl md:text-2xl text-white/80 mb-8 max-w-3xl mx-auto leading-relaxed">
              Harness the power of artificial intelligence to predict cryptocurrency prices 
              with unprecedented accuracy and make informed investment decisions.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                to="/prediction"
                className="btn-primary text-lg px-8 py-3 flex items-center space-x-2"
              >
                <LineChart className="h-5 w-5" />
                <span>Start Predicting</span>
                <ArrowRight className="h-5 w-5" />
              </Link>
              
              <Link
                to="/auth"
                className="btn-glass text-lg px-8 py-3"
              >
                Get Started Free
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-black/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              <span className="gradient-text">Why Choose</span>{' '}
              <span className="text-white">FutureCoin AI?</span>
            </h2>
            <p className="text-xl text-white/70 max-w-2xl mx-auto">
              Experience the next generation of cryptocurrency analysis with our 
              cutting-edge AI technology and intuitive platform.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card text-center group hover:scale-105"
              >
                <div className="text-primary-400 mb-4 flex justify-center group-hover:text-secondary-400 transition-colors duration-300">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold mb-3 text-white">
                  {feature.title}
                </h3>
                <p className="text-white/70 leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary-600/20 to-secondary-600/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6 gradient-text">
              Ready to Start Predicting?
            </h2>
            <p className="text-xl text-white/80 mb-8 leading-relaxed">
              Join thousands of traders and investors who trust FutureCoin AI 
              for accurate cryptocurrency price predictions.
            </p>
            <Link
              to="/auth"
              className="btn-primary text-lg px-8 py-4 inline-flex items-center space-x-2"
            >
              <span>Get Started Today</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
