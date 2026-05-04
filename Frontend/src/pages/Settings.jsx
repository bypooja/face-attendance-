/**
 * Settings.jsx - System Configuration
 * 
 * Premium control panel for system parameters.
 * Features: Dirty state tracking, custom switches, precision sliders.
 * Uses CSS variables for proper light/dark theme support.
 * 
 * @module pages/Settings
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, Bell, Save,
  RefreshCw, CheckCircle, Zap, Server, RotateCcw, Cpu, Info
} from 'lucide-react';
import api from '../services/api';
import Breadcrumbs from '../components/Breadcrumbs';

// --- Animation Variants ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

function Settings() {
  // --- State ---
  const [settings, setSettings] = useState({
    office_start: '10:00',
    office_end: '18:00',
    grace_period: 15,
    break_start: '14:00',
    break_end: '14:45',
    half_day_threshold: 4,
    detection_cooldown: 60,
    recognition_threshold: 0.6,
    enable_late_alerts: true,
    enable_absent_alerts: true,
    capture_interval: 2
  });

  const [initialSettings, setInitialSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // --- Effects ---
  // --- Effects ---
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await api.getSettings();
        if (data) {
          setSettings(data);
          setInitialSettings(data);
        }
        setLoading(false);
      } catch (err) {
        console.error('Settings load error:', err);
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  useEffect(() => {
    if (!initialSettings) return;
    const changed = JSON.stringify(settings) !== JSON.stringify(initialSettings);
    setHasChanges(changed);
  }, [settings, initialSettings]);

  // --- Handlers ---
  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setSuccess(false);
  };

  const handleReset = () => {
    if (confirm("Revert all unsaved changes?")) {
      setSettings(initialSettings);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await new Promise(r => setTimeout(r, 600));

      await api.updateSettings(settings);

      setInitialSettings(settings);
      setHasChanges(false);
      setSuccess(true);

      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error('Save error:', error);
      alert('Failed to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <SettingsSkeleton />;

  return (
    <motion.div
      initial="hidden" animate="visible" variants={containerVariants}
      className="max-w-7xl mx-auto space-y-8"
    >
      <Breadcrumbs />

      {/* --- Header --- */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-6 mb-2"
        style={{ 
          background: 'linear-gradient(135deg, #9D174D 0%, #DB2777 50%, #F472B6 100%)',
          boxShadow: '0 10px 40px rgba(157, 23, 77, 0.3)'
        }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Title Section */}
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm">
              <Cpu size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                System Configuration
              </h1>
              <p className="text-pink-100 text-sm mt-0.5">
                Manage operational parameters and AI thresholds
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <AnimatePresence>
              {hasChanges && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={handleReset}
                  className="px-4 py-2.5 rounded-xl font-medium transition-all flex items-center gap-2 cursor-pointer bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm"
                >
                  <RotateCcw size={16} />
                  <span className="hidden sm:inline">Revert</span>
                </motion.button>
              )}
            </AnimatePresence>

            <motion.button
              onClick={handleSave}
              disabled={!hasChanges || saving}
              whileHover={hasChanges && !saving ? { scale: 1.02 } : {}}
              whileTap={hasChanges && !saving ? { scale: 0.98 } : {}}
              className={`px-5 py-2.5 rounded-xl font-semibold transition-all flex items-center gap-2 min-w-[130px] justify-center ${
                !hasChanges || saving ? 'cursor-not-allowed' : 'cursor-pointer'
              }`}
              style={{
                background: !hasChanges ? 'rgba(255,255,255,0.2)' : success ? '#059669' : 'white',
                color: !hasChanges ? 'rgba(255,255,255,0.6)' : success ? 'white' : '#9D174D',
                boxShadow: hasChanges && !saving ? '0 4px 15px rgba(0,0,0,0.2)' : 'none'
              }}
            >
              {saving ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : success ? (
                <CheckCircle size={16} />
              ) : (
                <Save size={16} />
              )}
              {saving ? 'Saving...' : success ? 'Saved!' : 'Save'}
            </motion.button>
          </div>
        </div>

        {/* Unsaved Changes Indicator */}
        <AnimatePresence>
          {hasChanges && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-white/20"
            >
              <div className="flex items-center gap-2 text-pink-100 text-sm">
                <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                You have unsaved changes
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* --- 1. Workplace & Time --- */}
        <motion.div variants={sectionVariants} className="space-y-6">
          <SectionHeader
            icon={Clock}
            title="Workplace Logistics"
            desc="Define standard operating hours and attendance rules."
            color="#0891B2"
          />

          <div className="rounded-3xl p-6 shadow-sm" style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}>
            <div className="grid grid-cols-2 gap-6 mb-6">
              <InputGroup label="Office Start" type="time" value={settings.office_start} onChange={v => handleChange('office_start', v)} />
              <InputGroup label="Office End" type="time" value={settings.office_end} onChange={v => handleChange('office_end', v)} />
            </div>

            <div className="p-4 rounded-2xl mb-6" style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#D97706' }}></div>
                <h4 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Break Duration</h4>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <InputGroup label="Start Time" type="time" value={settings.break_start} onChange={v => handleChange('break_start', v)} />
                <InputGroup label="End Time" type="time" value={settings.break_end} onChange={v => handleChange('break_end', v)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <InputGroup
                label="Grace Period"
                type="number"
                value={settings.grace_period}
                onChange={v => handleChange('grace_period', parseInt(v))}
                suffix="min"
                hint="Allowed delay before marked late"
              />
              <InputGroup
                label="Half-Day Limit"
                type="number"
                value={settings.half_day_threshold}
                onChange={v => handleChange('half_day_threshold', parseInt(v))}
                suffix="hours"
                hint="Minimum hours for half-day"
              />
            </div>
          </div>
        </motion.div>

        {/* --- 2. AI & Detection --- */}
        <motion.div variants={sectionVariants} className="space-y-6">
          <SectionHeader
            icon={Zap}
            title="AI & Detection Engine"
            desc="Fine-tune the computer vision model parameters."
            color="#9D174D"
          />

          <div className="rounded-3xl p-6 shadow-sm space-y-8" style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}>
            {/* Threshold Slider */}
            <div>
              <div className="flex justify-between items-end mb-4">
                <label className="text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>Confidence Threshold</label>
                <span className="text-2xl font-bold" style={{ color: '#9D174D' }}>
                  {(settings.recognition_threshold * 100).toFixed(0)}%
                </span>
              </div>
              <RangeSlider
                value={settings.recognition_threshold}
                onChange={v => handleChange('recognition_threshold', v)}
                min={0.4} max={0.9} step={0.05}
              />
              <div className="flex justify-between text-xs font-medium mt-2" style={{ color: 'var(--color-text-muted)' }}>
                <span>Loose (40%)</span>
                <span>Strict (90%)</span>
              </div>
              <p className="text-xs mt-2 p-2 rounded-lg" style={{ background: 'rgba(157,23,77,0.1)', color: '#9D174D', border: '1px solid rgba(157,23,77,0.2)' }}>
                <Info size={12} className="inline mr-1" />
                Higher values reduce false positives but might miss faces in poor lighting.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 pt-4" style={{ borderTop: '1px solid var(--color-border)' }}>
              <InputGroup
                label="Re-ID Cooldown"
                type="number"
                value={settings.detection_cooldown}
                onChange={v => handleChange('detection_cooldown', parseInt(v))}
                suffix="sec"
                hint="Prevent log spamming"
              />
              <InputGroup
                label="Frame Rate"
                type="number"
                value={settings.capture_interval}
                onChange={v => handleChange('capture_interval', parseInt(v))}
                suffix="sec"
                hint="Process every N seconds"
              />
            </div>
          </div>
        </motion.div>

        {/* --- 3. Notifications --- */}
        <motion.div variants={sectionVariants} className="space-y-6">
          <SectionHeader
            icon={Bell}
            title="Notifications"
            desc="Control automated system alerts."
            color="#D97706"
          />

          <div className="rounded-3xl p-6 shadow-sm" style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}>
            <SwitchItem
              label="Late Arrival Alerts"
              desc="Notify admin when an employee checks in after the grace period."
              checked={settings.enable_late_alerts}
              onChange={v => handleChange('enable_late_alerts', v)}
            />
            <SwitchItem
              label="Absence Reporting"
              desc="Generate daily reports for employees who did not check in."
              checked={settings.enable_absent_alerts}
              onChange={v => handleChange('enable_absent_alerts', v)}
            />
            <SwitchItem
              label="Unknown Person Alerts"
              desc="Trigger security alert when an unidentified face is detected."
              checked={true}
              onChange={() => { }}
              disabled={true}
            />
          </div>
        </motion.div>

        {/* --- 4. System Info --- */}
        <motion.div variants={sectionVariants} className="space-y-6">
          <SectionHeader
            icon={Server}
            title="System Diagnostics"
            desc="Read-only system status."
            color="#6B7280"
          />

          <div className="rounded-3xl p-6 shadow-lg relative overflow-hidden" style={{ background: '#111827', color: '#D1D5DB' }}>
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Cpu size={120} />
            </div>
            <div className="relative z-10 space-y-4">
              <InfoRow label="Core Version" value="v2.4.0 (Stable)" />
              <InfoRow label="Database" value="Firestore (Live)" />
              <InfoRow label="Last Sync" value={new Date().toLocaleTimeString()} />
              <InfoRow label="License" value="Enterprise Pro" highlight />
            </div>
          </div>
        </motion.div>

      </div>
    </motion.div>
  );
}

// --- Components ---

const SectionHeader = ({ icon: Icon, title, desc, color }) => (
  <div className="flex items-start gap-4">
    <div className="p-3 rounded-2xl text-white shadow-lg" style={{ background: color, boxShadow: `0 4px 12px ${color}40` }}>
      <Icon size={24} />
    </div>
    <div>
      <h2 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>{title}</h2>
      <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{desc}</p>
    </div>
  </div>
);

const InputGroup = ({ label, type, value, onChange, suffix, hint }) => (
  <div className="relative group">
    <label className="block text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-muted)' }}>{label}</label>
    <div className="relative">
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full rounded-xl px-4 py-3 outline-none transition-all font-mono text-sm"
        style={{
          background: 'var(--color-bg)',
          border: '1px solid var(--color-border)',
          color: 'var(--color-text)'
        }}
      />
      {suffix && (
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>{suffix}</span>
      )}
    </div>
    {hint && <p className="text-[11px] mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--color-text-muted)' }}>{hint}</p>}
  </div>
);

const RangeSlider = ({ value, onChange, min, max, step }) => {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="relative w-full h-6 flex items-center">
      <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--color-bg)' }}>
        <motion.div
          className="h-full"
          style={{ background: 'linear-gradient(to right, #9D174D, #DB2777)' }}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
        />
      </div>
      <input
        type="range"
        value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        min={min} max={max} step={step}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <motion.div
        className="absolute h-5 w-5 rounded-full shadow-md pointer-events-none"
        style={{ background: 'white', border: '2px solid #9D174D' }}
        animate={{ left: `calc(${percentage}% - 10px)` }}
      />
    </div>
  );
};

const SwitchItem = ({ label, desc, checked, onChange, disabled }) => (
  <div
    className="flex items-center justify-between py-4"
    style={{
      opacity: disabled ? 0.5 : 1,
      cursor: disabled ? 'not-allowed' : 'default',
      borderBottom: '1px solid var(--color-border)'
    }}
  >
    <div className="max-w-[80%]">
      <h4 className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>{label}</h4>
      <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>{desc}</p>
    </div>
    <button
      onClick={() => !disabled && onChange(!checked)}
      className={`w-12 h-7 rounded-full p-1 transition-colors duration-300 relative ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      style={{ background: checked ? '#059669' : 'var(--color-border)' }}
    >
      <motion.div
        className="w-5 h-5 bg-white rounded-full shadow-sm"
        animate={{ x: checked ? 20 : 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    </button>
  </div>
);

const InfoRow = ({ label, value, highlight }) => (
  <div className="flex justify-between items-center py-1" style={{ borderBottom: '1px solid #374151' }}>
    <span className="text-sm" style={{ color: '#9CA3AF' }}>{label}</span>
    <span className="text-sm font-mono" style={{ color: highlight ? '#10B981' : '#D1D5DB', fontWeight: highlight ? 'bold' : 'normal' }}>{value}</span>
  </div>
);

const SettingsSkeleton = () => (
  <div className="max-w-7xl mx-auto space-y-8 animate-pulse p-6">
    <div className="flex justify-between items-end">
      <div className="h-10 w-1/3 rounded-lg" style={{ background: 'var(--color-card)' }}></div>
      <div className="h-10 w-32 rounded-lg" style={{ background: 'var(--color-card)' }}></div>
    </div>
    <div className="grid grid-cols-2 gap-8">
      {[1, 2, 3, 4].map(i => <div key={i} className="h-64 rounded-3xl" style={{ background: 'var(--color-card)' }}></div>)}
    </div>
  </div>
);

export default Settings;
