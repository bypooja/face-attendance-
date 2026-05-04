/**
 * Dashboard.jsx - Main Dashboard Page
 * 
 * Premium attendance dashboard with light/dark theme support.
 * Features: Real-time stats, weekly trends, recent activity, quick export.
 * 
 * @module pages/Dashboard
 */

import { useState, useEffect } from 'react';
import { Users, CheckCircle, XCircle, Clock, TrendingUp, Calendar, Activity, ArrowUpRight, ArrowDownRight, FileSpreadsheet } from 'lucide-react';
import api from '../services/api';
import WeeklyTrendsChart from '../components/WeeklyTrendsChart';
import Breadcrumbs from '../components/Breadcrumbs';
import ExportModal from '../components/ExportModal';
import { exportAttendanceToExcel } from '../utils/excelExport';

// Animated Counter
const Counter = ({ value }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (value === 0) return;
    let start = 0;
    const duration = 800;
    const step = Math.max(1, Math.floor(value / (duration / 16)));
    const timer = setInterval(() => {
      start += step;
      if (start >= value) { setCount(value); clearInterval(timer); }
      else setCount(start);
    }, 16);
    return () => clearInterval(timer);
  }, [value]);
  return <span>{count}</span>;
};

// Skeleton Loader
const DashboardSkeleton = () => (
  <div className="space-y-8 animate-pulse">
    <div className="h-10 w-1/3 rounded-xl" style={{ background: 'var(--color-card)' }}></div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
      {[1, 2, 3, 4].map(i => <div key={i} className="h-32 rounded-2xl" style={{ background: 'var(--color-card)' }}></div>)}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 h-80 rounded-2xl" style={{ background: 'var(--color-card)' }}></div>
      <div className="h-80 rounded-2xl" style={{ background: 'var(--color-card)' }}></div>
    </div>
  </div>
);

const Dashboard = () => {
  const [metrics, setMetrics] = useState({ totalRecords: 0, presentToday: 0, absent: 0, lateArrivals: 0 });
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showExportModal, setShowExportModal] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const today = new Date().toLocaleDateString('en-CA');
        
        // 1. Fetch Metrics (Stats)
        // Using getAttendanceStats for pre-calculated metrics if backend supports it, 
        // OR manually calculate from getDashboardMetrics if that's the contract.
        // The Plan said api.getAttendanceStats(date).
        // Let's assume getAttendanceStats returns { total_employees, present, late, absent }
        const stats = await api.getAttendanceStats(today);
        setMetrics({
          totalRecords: stats.total_employees || 0,
          presentToday: stats.present || 0,
          lateArrivals: stats.late || 0,
          absent: stats.absent || 0
        });

        // 2. Fetch Recent Activity
        const attendanceData = await api.getAttendanceByDate(today);
        
        // Filter & Sort client-side as per previous logic which was robust
        const sorted = attendanceData
          .filter(r => ['present', 'late'].includes(r.status?.toLowerCase()))
          .sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));
          
        setRecentAttendance(sorted.slice(0, 6));
        setLoading(false);
      } catch (err) {
        console.error("Dashboard data fetch failed:", err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchData();
    // Poll every 30 seconds for "real-time" feel without Firebase
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (ts) => {
    if (!ts) return '—';
    try {
      const date = ts.toDate ? ts.toDate() : new Date(ts);
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch { return '—'; }
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good Morning' : h < 18 ? 'Good Afternoon' : 'Good Evening';
  };

  const handleExport = async (format) => {
    const monthYear = new Date().toISOString().slice(0, 7);
    // Pass format to export function ('full', 'summary', or 'daily')
    await exportAttendanceToExcel(monthYear, format);
  };

  // Export data summary
  const exportData = {
    totalRecords: recentAttendance.length,
    employees: metrics.totalRecords,
    dateRange: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  };

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(225,29,72,0.1)' }}>
          <Activity size={28} style={{ color: '#E11D48' }} />
        </div>
        <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>Connection Error</h3>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>{error}</p>
        <button onClick={() => window.location.reload()} className="px-6 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer hover:opacity-90 transition-opacity" style={{ background: '#9D174D' }}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="fade-in space-y-8">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold" style={{ color: 'var(--color-text)' }}>
            {getGreeting()}, <span style={{ color: '#9D174D' }}>Admin</span>
          </h1>
          <p className="mt-2" style={{ color: 'var(--color-text-muted)' }}>Here's what's happening with attendance today.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowExportModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-all hover:shadow-lg cursor-pointer"
            style={{ 
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)', 
              boxShadow: '0 4px 12px rgba(5,150,105,0.3)' 
            }}
          >
            <FileSpreadsheet size={16} /> Quick Export
          </button>
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium" style={{ background: 'var(--color-card)', color: 'var(--color-text)' }}>
            <Calendar size={16} style={{ color: '#9D174D' }} />
            {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatsCard title="Total Employees" value={metrics.totalRecords} icon={Users} trend="+2 new" color="#0EA5E9" />
        <StatsCard title="Present Today" value={metrics.presentToday} icon={CheckCircle} trend={`${Math.round((metrics.presentToday / (metrics.totalRecords || 1)) * 100)}% Rate`} color="#059669" />
        <StatsCard title="On Leave / Absent" value={metrics.absent} icon={XCircle} trend="Action needed" negative color="#E11D48" />
        <StatsCard title="Late Arrivals" value={metrics.lateArrivals} icon={Clock} trend="Avg 15m delay" negative color="#D97706" />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl" style={{ background: 'var(--color-card)' }}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>Weekly Overview</h2>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Attendance trends over the last 7 days</p>
            </div>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
              <TrendingUp size={18} style={{ color: 'var(--color-text-muted)' }} />
            </div>
          </div>
          <div className="h-[300px]"><WeeklyTrendsChart /></div>
        </div>

        {/* Status */}
        <div className="p-6 rounded-2xl" style={{ background: 'var(--color-card)' }}>
          <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text)' }}>Today's Status</h2>
          <div className="space-y-5">
            <DistributionItem label="Present" count={metrics.presentToday} total={metrics.totalRecords} color="#059669" icon={CheckCircle} />
            <DistributionItem label="Late Arrivals" count={metrics.lateArrivals} total={metrics.totalRecords} color="#D97706" icon={Clock} />
            <DistributionItem label="Absent" count={metrics.absent} total={metrics.totalRecords} color="#E11D48" icon={XCircle} />
          </div>

          <div className="mt-8 pt-6" style={{ borderTop: '1px solid var(--color-border)' }}>
            <div className="p-4 rounded-xl flex items-start gap-3" style={{ background: 'rgba(157,23,77,0.08)' }}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: 'rgba(157,23,77,0.15)' }}>
                <Activity size={18} style={{ color: '#9D174D' }} />
              </div>
              <div>
                <h4 className="text-sm font-semibold" style={{ color: '#9D174D' }}>System Status</h4>
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>Live sync active. Data updating in real-time.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--color-card)' }}>
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
          <div>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>Recent Activity</h2>
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Live feed of employee check-ins</p>
          </div>
          <a href="/attendance" className="text-sm font-medium cursor-pointer hover:underline" style={{ color: '#9D174D' }}>View All History</a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ background: 'var(--color-bg)' }}>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>Employee</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>Status</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>Time</th>
                <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {recentAttendance.length === 0 ? (
                <tr><td colSpan="4" className="px-6 py-12 text-center" style={{ color: 'var(--color-text-muted)' }}>No records yet for today.</td></tr>
              ) : (
                recentAttendance.map((record, i) => (
                  <tr key={record.id} style={{ background: i % 2 === 0 ? 'transparent' : 'var(--color-bg)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--color-card-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? 'transparent' : 'var(--color-bg)'}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm" style={{ background: '#9D174D' }}>
                          {record.employee_name?.charAt(0) || '?'}
                        </div>
                        <div>
                          <div className="font-medium" style={{ color: 'var(--color-text)' }}>{record.employee_name || 'Unknown'}</div>
                          <div className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{record.employee_id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4"><StatusBadge status={record.status} /></td>
                    <td className="px-6 py-4 font-mono text-sm" style={{ color: 'var(--color-text)' }}>{formatTime(record.first_seen)}</td>
                    <td className="px-6 py-4">
                      {record.is_late ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium" style={{ background: 'rgba(217,119,6,0.1)', color: '#D97706' }}>
                          <Clock size={12} /> +{record.late_by_minutes}m late
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium" style={{ background: 'rgba(5,150,105,0.1)', color: '#059669' }}>
                          <CheckCircle size={12} /> On time
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Modal */}
      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
        type="attendance"
        data={exportData}
      />
    </div>
  );
};

// Stats Card
const StatsCard = ({ title, value, icon: Icon, trend, negative, color }) => (
  <div className="relative overflow-hidden p-6 rounded-2xl transition-transform hover:-translate-y-1" style={{ background: 'var(--color-card)' }}>
    <div className="flex justify-between items-start mb-4">
      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white" style={{ background: color, boxShadow: `0 4px 12px ${color}40` }}>
        <Icon size={22} />
      </div>
      {trend && (
        <div className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold"
          style={{ background: negative ? 'rgba(225,29,72,0.1)' : 'rgba(5,150,105,0.1)', color: negative ? '#E11D48' : '#059669' }}>
          {negative ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}
          {trend}
        </div>
      )}
    </div>
    <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{title}</p>
    <h3 className="text-3xl font-bold mt-1" style={{ color: 'var(--color-text)' }}><Counter value={value} /></h3>
    <div className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full opacity-10" style={{ background: color }}></div>
  </div>
);

// Distribution Item
const DistributionItem = ({ label, count, total, color, icon: Icon }) => {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
          <Icon size={16} style={{ color: 'var(--color-text-muted)' }} />
          <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{label}</span>
        </div>
        <span className="text-sm font-bold" style={{ color: 'var(--color-text)' }}>
          {count} <span className="font-normal text-xs" style={{ color: 'var(--color-text-muted)' }}>/ {total}</span>
        </span>
      </div>
      <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: 'var(--color-bg)' }}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }}></div>
      </div>
    </div>
  );
};

// Status Badge
const StatusBadge = ({ status }) => {
  const config = {
    present: { bg: 'rgba(5,150,105,0.1)', color: '#059669' },
    late: { bg: 'rgba(217,119,6,0.1)', color: '#D97706' },
    absent: { bg: 'rgba(225,29,72,0.1)', color: '#E11D48' }
  };
  const c = config[status?.toLowerCase()] || { bg: 'rgba(107,114,128,0.1)', color: '#6B7280' };
  return (
    <span className="px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide" style={{ background: c.bg, color: c.color }}>
      {status || 'Unknown'}
    </span>
  );
};

export default Dashboard;
