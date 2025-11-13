import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { motion } from 'framer-motion';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import NotificationContainer from './components/NotificationContainer';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import HomePage from './pages/HomePage';
import PredictionPage from './pages/PredictionPage';
import HistoryPage from './pages/HistoryPage';
import ProfilePage from './pages/ProfilePage';
import AuthPage from './pages/AuthPage';

// Context
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <div className="min-h-screen bg-dark-900 flex flex-col prevent-layout-shift">
            {/* Background mesh */}
            <div className="fixed inset-0 bg-mesh pointer-events-none" />
            
            {/* Floating elements */}
            <div className="floating-element w-20 h-20 bg-primary-500 top-10 left-10" />
            <div className="floating-element w-16 h-16 bg-secondary-500 top-32 right-20" />
            <div className="floating-element w-24 h-24 bg-success-500 bottom-20 left-32" />
            
            {/* Navigation */}
            <Navbar />
            
            {/* Main Content */}
            <motion.main 
              className="flex-1 relative z-10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/prediction" element={
                  <ProtectedRoute>
                    <PredictionPage />
                  </ProtectedRoute>
                } />
                <Route path="/history" element={
                  <ProtectedRoute>
                    <HistoryPage />
                  </ProtectedRoute>
                } />
                <Route path="/profile" element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                } />
                <Route path="/auth" element={<AuthPage />} />
              </Routes>
            </motion.main>
            
            {/* Footer */}
            <Footer />
            
            {/* Notifications */}
            <NotificationContainer />
          </div>
        </Router>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
