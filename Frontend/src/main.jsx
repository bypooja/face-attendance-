/**
 * main.jsx - Application Entry Point
 * 
 * This is the main entry point for the Face Attendance System React application.
 * It handles:
 * - Theme initialization from localStorage
 * - React root creation and mounting
 * - StrictMode wrapper for development checks
 * 
 * The application uses:
 * - React 18 with createRoot API
 * - CSS custom properties for theming
 * - localStorage for theme persistence
 * 
 * @module main
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// ============================================
// THEME INITIALIZATION
// ============================================

/**
 * Initialize theme before React renders
 * 
 * This runs before the app mounts to prevent flash of unstyled content.
 * Reads from localStorage and defaults to 'dark' if not set.
 */
const initializeTheme = () => {
  const savedTheme = localStorage.getItem('theme');
  const theme = savedTheme || 'light';
  document.documentElement.setAttribute('data-theme', theme);

  // Save default theme if not already saved
  if (!savedTheme) {
    localStorage.setItem('theme', theme);
  }
};

// Run theme initialization immediately
initializeTheme();

// ============================================
// REACT ROOT MOUNTING
// ============================================

/**
 * Create React root and render the application
 * 
 * Uses React 18's createRoot API for concurrent features.
 * StrictMode enables additional development checks:
 * - Double-rendering to detect side effects
 * - Warning about deprecated APIs
 * - Detecting unexpected side effects
 */
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
