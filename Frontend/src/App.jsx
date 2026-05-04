/**
 * App.jsx - Main Application Component
 * 
 * Root component that sets up routing and layout.
 * Uses React.lazy for code splitting to improve performance.
 * 
 * @module App
 */

import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';

// Lazy load page components for better performance
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Employees = lazy(() => import('./pages/Employees'));
const Attendance = lazy(() => import('./pages/Attendance'));
const Cameras = lazy(() => import('./pages/Cameras'));
const UnknownPeople = lazy(() => import('./pages/UnknownPeople'));
const Alerts = lazy(() => import('./pages/Alerts'));
const Settings = lazy(() => import('./pages/Settings'));

/**
 * Loading Spinner Component
 * Displayed while lazy-loaded pages are being fetched
 */
const LoadingSpinner = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
    <div className="spinner"></div>
    <p className="text-muted">Loading...</p>
  </div>
);

/**
 * Main App Component
 * 
 * Sets up the application layout with sidebar navigation
 * and route definitions for all pages.
 */
function App() {
  return (
    <Router>
      <div className="app-container">
        {/* Sidebar Navigation */}
        <Sidebar />

        {/* Main Content Area */}
        <main className="main-content">
          <Suspense fallback={<LoadingSpinner />}>
            <Routes>
              {/* Dashboard - Home page with overview */}
              <Route path="/" element={<Dashboard />} />

              {/* Employee Management */}
              <Route path="/employees" element={<Employees />} />

              {/* Attendance Records */}
              <Route path="/attendance" element={<Attendance />} />

              {/* Camera Network Status */}
              <Route path="/cameras" element={<Cameras />} />

              {/* Unknown Detections */}
              <Route path="/unknown" element={<UnknownPeople />} />

              {/* System Alerts */}
              <Route path="/alerts" element={<Alerts />} />

              {/* System Settings */}
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </Router>
  );
}

export default App;
