import React from 'react';
import { motion } from 'framer-motion';
import { LineChart } from 'lucide-react';

const Footer = () => {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="relative mt-auto"
    >
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary-600/10 via-secondary-600/10 to-primary-600/10" />
      
      {/* Shimmer effect */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary-500 to-transparent animate-shimmer" />
      
      <div className="relative glass border-t border-white/20 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Main Footer Content */}
          <div className="text-center">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mb-6"
            >
              <div className="flex items-center justify-center space-x-2 mb-3">
                <LineChart className="h-8 w-8 text-primary-500" />
                <h4 className="text-2xl font-bold gradient-text">
                  FutureCoin AI
                </h4>
              </div>
              <p className="text-white/80 max-w-2xl mx-auto leading-relaxed">
                Advanced cryptocurrency prediction platform powered by machine learning. 
                Get accurate forecasts with AI-driven analytics and real-time market insights.
              </p>
            </motion.div>
          </div>

          {/* Legal Section */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="border-t border-white/20 pt-6 text-center"
          >
            <div className="space-y-2">
              <p className="text-white/70 text-sm">
                &copy; 2025 FutureCoin AI. All rights reserved.
              </p>
              <p className="text-white/60 text-xs max-w-3xl mx-auto leading-relaxed">
                <span className="font-semibold text-warning-400">Disclaimer:</span>{' '}
                Cryptocurrency predictions are for informational purposes only. 
                Past performance does not guarantee future results. 
                Please invest responsibly and consult financial advisors.
              </p>
            </div>
          </motion.div>

          {/* Background decoration */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-primary-500/5 rounded-full blur-xl" />
            <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-secondary-500/5 rounded-full blur-xl" />
          </div>
        </div>
      </div>
    </motion.footer>
  );
};

export default Footer;
