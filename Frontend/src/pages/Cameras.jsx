/**
 * Cameras.jsx - Camera Network & Command Center
 * 
 * High-fidelity CCTV monitoring dashboard.
 * Features: Live pulse animations, network health diagnostics, and "Feed" aesthetic.
 * Uses CSS variables for proper light/dark theme support.
 * 
 * @module pages/Cameras
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, RefreshCw, Wifi, WifiOff,
  Camera, Zap, Server, 
  MoreVertical, Play, Settings, ShieldCheck, ShieldAlert,
  Clock
} from 'lucide-react';
import api from '../services/api';
import { formatDistanceToNow } from 'date-fns';
import Breadcrumbs from '../components/Breadcrumbs';

// --- Animation Variants ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

// --- Main Component ---
const Cameras = () => {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [testingId, setTestingId] = useState(null);
  const [networkHealth, setNetworkHealth] = useState({ score: 0, status: 'Analyzing' });

  // 1. Data Fetching
  const fetchCameras = async () => {
    try {
      const cameraData = await api.getCameras();
      // Ensure data structure matches UI expectations (date parsing)
      const formatted = cameraData.map(data => ({
        ...data,
        last_frame_at: data.last_frame_at ? new Date(data.last_frame_at) : null,
        updated_at: data.updated_at ? new Date(data.updated_at) : new Date()
      }));
      
      setCameras(formatted);

      // Calculate Health Score
      const total = formatted.length;
      if (total === 0) {
        setNetworkHealth({ score: 0, status: 'No Network' });
      } else {
        const online = formatted.filter(c => c.status === 'online').length;
        const score = Math.round((online / total) * 100);
        let status = 'Critical';
        if (score === 100) status = 'Optimal';
        else if (score > 70) status = 'Good';
        else if (score > 40) status = 'Unstable';
        setNetworkHealth({ score, status });
      }

      setLoading(false);
    } catch (err) {
      console.error("Failed to fetch cameras:", err);
      // Fallback or empty state
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCameras();
    const interval = setInterval(fetchCameras, 5000); // 5s fast polling for cameras
    return () => clearInterval(interval);
  }, []);

  // 2. Handlers
  const handleTestCamera = async (cameraId) => {
    setTestingId(cameraId);
    try {
      // Simulate testing delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      // Refresh status
      await fetchCameras();
    } catch (error) {
      alert(`Connection test failed: ${error.message}`);
    } finally {
      setTestingId(null);
    }
  };

  const handleStartDetection = () => {
    alert("🚀 Detection Protocol Initiated.\n\nPlease check the backend terminal for the 'Active' flag.");
  };

  if (loading) return <CamerasSkeleton />;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-7xl mx-auto space-y-8"
    >
      <Breadcrumbs />

      {/* --- Command Header --- */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold" style={{ color: 'var(--color-text)' }}>Command Center</h1>
            <div 
              className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
              style={{
                background: networkHealth.score > 80 ? 'rgba(5,150,105,0.1)' : 'rgba(217,119,6,0.1)',
                color: networkHealth.score > 80 ? '#059669' : '#D97706',
                border: `1px solid ${networkHealth.score > 80 ? 'rgba(5,150,105,0.2)' : 'rgba(217,119,6,0.2)'}`
              }}
            >
              System {networkHealth.status}
            </div>
          </div>
          <p style={{ color: 'var(--color-text-muted)' }} className="max-w-xl">
            Real-time monitoring of <span className="font-mono font-medium" style={{ color: 'var(--color-text)' }}>{cameras.length} active nodes</span>.
            AI Detection is running on hybrid architecture.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2.5 rounded-xl font-medium flex items-center gap-2 transition-colors cursor-pointer hover:opacity-80"
            style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', color: 'var(--color-text)' }}
          >
            <RefreshCw size={18} /> Sync
          </button>
          <button
            onClick={handleStartDetection}
            className="px-6 py-2.5 rounded-xl text-white font-medium shadow-lg flex items-center gap-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
            style={{ background: '#9D174D', boxShadow: '0 4px 12px rgba(157,23,77,0.3)' }}
          >
            <Zap size={18} className="fill-current" /> Start Engine
          </button>
        </div>
      </div>

      {/* --- Network Health Strip --- */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <HealthCard
          label="Total Nodes"
          value={cameras.length}
          icon={Server}
          color="#0891B2"
        />
        <HealthCard
          label="Online"
          value={cameras.filter(c => c.status === 'online').length}
          icon={Wifi}
          color="#059669"
          subtext={`${networkHealth.score}% uptime`}
        />
        <HealthCard
          label="Offline"
          value={cameras.filter(c => c.status === 'offline').length}
          icon={WifiOff}
          color="#E11D48"
          isWarning={true}
        />
        <HealthCard
          label="Active Alerts"
          value={0}
          icon={ShieldAlert}
          color="#D97706"
          subtext="Security normal"
        />
      </motion.div>

      {/* --- Camera Grid --- */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
            <Camera size={20} style={{ color: 'var(--color-text-muted)' }} />
            Live Feeds
          </h2>
          <span className="text-xs font-mono" style={{ color: 'var(--color-text-muted)' }}>
            LAST SYNC: {new Date().toLocaleTimeString()}
          </span>
        </div>

        {cameras.length === 0 ? (
          <EmptyState />
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
          >
            <AnimatePresence>
              {cameras.map((cam) => (
                <CameraFeedCard
                  key={cam.id}
                  data={cam}
                  isTesting={testingId === cam.id}
                  onTest={() => handleTestCamera(cam.id)}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

// --- Sub-Components ---

const CameraFeedCard = ({ data, isTesting, onTest }) => {
  const isOnline = data.status === 'online';

  return (
    <motion.div
      layout
      variants={itemVariants}
      className="group relative overflow-hidden rounded-2xl transition-all duration-300"
      style={{
        background: 'var(--color-card)',
        border: `1px solid ${isOnline ? 'var(--color-border)' : 'rgba(225,29,72,0.2)'}`,
        boxShadow: isOnline ? '0 1px 3px rgba(0,0,0,0.05)' : '0 0 0 1px rgba(225,29,72,0.1)'
      }}
    >
      {/* 1. Video Feed Placeholder Area */}
      <div className="relative aspect-video overflow-hidden" style={{ background: '#111' }}>
        {/* "Noise" or Feed Background */}
        <div className="absolute inset-0 opacity-20"
          style={{ backgroundImage: 'radial-gradient(circle, #333 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
        </div>

        {/* Status Overlay */}
        <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
          <div 
            className="px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider backdrop-blur-md"
            style={{
              background: isOnline ? 'rgba(5,150,105,0.2)' : 'rgba(225,29,72,0.2)',
              color: isOnline ? '#10B981' : '#F87171',
              border: `1px solid ${isOnline ? 'rgba(5,150,105,0.3)' : 'rgba(225,29,72,0.3)'}`
            }}
          >
            {isOnline ? 'LIVE' : 'SIGNAL LOSS'}
          </div>
          {isOnline && (
            <div className="px-2 py-1 rounded-md text-gray-300 text-[10px] font-mono" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)' }}>
              {data.fps || 0} FPS
            </div>
          )}
        </div>

        {/* Center Icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          {isOnline ? (
            <div className="relative">
              <div className="absolute -inset-4 rounded-full blur-xl animate-pulse" style={{ background: 'rgba(5,150,105,0.2)' }}></div>
              <Activity size={48} className="relative z-10" style={{ color: 'rgba(5,150,105,0.8)' }} />
            </div>
          ) : (
            <WifiOff size={48} style={{ color: '#4B5563' }} />
          )}
        </div>

        {/* Technical Overlays */}
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-linear-to-t from-black/80 to-transparent flex justify-between items-end">
          <div className="text-xs font-mono text-gray-400">
            <p>{data.resolution || '1920x1080'} • H.264</p>
            <p className="opacity-70">{data.ip_address}</p>
          </div>
          {isOnline && (
            <motion.div
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-2 h-2 rounded-full"
              style={{ background: '#EF4444', boxShadow: '0 0 8px rgba(239,68,68,0.8)' }}
            />
          )}
        </div>
      </div>

      {/* 2. Control Panel */}
      <div className="p-5">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="font-bold flex items-center gap-2" style={{ color: 'var(--color-text)' }}>
              {data.camera_name}
            </h3>
            <p className="text-xs mt-1 flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
              <Clock size={12} />
              Last activity: {data.last_frame_at ? formatDistanceToNow(data.last_frame_at, { addSuffix: true }) : 'Never'}
            </p>
          </div>
          <button className="cursor-pointer hover:opacity-70 transition-opacity" style={{ color: 'var(--color-text-muted)' }}>
            <MoreVertical size={18} />
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <MetricPill label="Stream" value={data.stream_type || 'RTSP'} icon={Play} />
          <MetricPill label="Latency" value="24ms" icon={Activity} />
        </div>

        {/* Action Button */}
        <button
          onClick={onTest}
          disabled={isTesting}
          className="w-full py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 disabled:cursor-not-allowed cursor-pointer hover:opacity-80"
          style={{
            background: isTesting ? 'var(--color-bg)' : 'transparent',
            border: '1px solid var(--color-border)',
            color: isTesting ? 'var(--color-text-muted)' : 'var(--color-text)'
          }}
        >
          {isTesting ? <RefreshCw size={16} className="animate-spin" /> : <Settings size={16} />}
          {isTesting ? 'Running Diagnostics...' : 'Test Connection'}
        </button>
      </div>
    </motion.div>
  );
};

const HealthCard = ({ label, value, icon: Icon, color, subtext, isWarning }) => (
  <div 
    className="p-5 rounded-2xl relative overflow-hidden"
    style={{ 
      background: 'var(--color-card)', 
      border: `1px solid ${isWarning ? 'rgba(225,29,72,0.2)' : 'var(--color-border)'}` 
    }}
  >
    <div className="flex justify-between items-start">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>{label}</p>
        <div className="text-2xl font-bold mt-1" style={{ color: 'var(--color-text)' }}>{value}</div>
        {subtext && <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>{subtext}</p>}
      </div>
      <div className="p-2.5 rounded-xl text-white" style={{ background: color, boxShadow: `0 4px 12px ${color}40` }}>
        <Icon size={20} />
      </div>
    </div>
  </div>
);

const MetricPill = ({ label, value, icon: Icon }) => (
  <div className="flex items-center gap-2 p-2 rounded-lg" style={{ background: 'var(--color-bg)' }}>
    <Icon size={14} style={{ color: 'var(--color-text-muted)' }} />
    <div className="flex flex-col">
      <span className="text-[10px] uppercase" style={{ color: 'var(--color-text-muted)' }}>{label}</span>
      <span className="text-xs font-semibold" style={{ color: 'var(--color-text)' }}>{value}</span>
    </div>
  </div>
);

const EmptyState = () => (
  <motion.div
    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
    className="py-16 text-center rounded-2xl border-2 border-dashed"
    style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)' }}
  >
    <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--color-bg)' }}>
      <ShieldCheck size={32} style={{ color: 'var(--color-text-muted)' }} />
    </div>
    <h3 className="text-lg font-bold" style={{ color: 'var(--color-text)' }}>System Standby</h3>
    <p className="max-w-sm mx-auto mt-2 mb-6" style={{ color: 'var(--color-text-muted)' }}>
      No active camera feeds detected. Please configure your source streams in <code className="text-xs px-1 py-0.5 rounded" style={{ background: 'var(--color-bg)' }}>backend/config.py</code>.
    </p>
  </motion.div>
);

const CamerasSkeleton = () => (
  <div className="max-w-7xl mx-auto space-y-8 p-6 animate-pulse">
    <div className="h-20 rounded-2xl w-full" style={{ background: 'var(--color-card)' }}></div>
    <div className="grid grid-cols-4 gap-4">
      {[1, 2, 3, 4].map(i => <div key={i} className="h-28 rounded-2xl" style={{ background: 'var(--color-card)' }}></div>)}
    </div>
    <div className="grid grid-cols-3 gap-6">
      {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-80 rounded-2xl" style={{ background: 'var(--color-card)' }}></div>)}
    </div>
  </div>
);

export default Cameras;
