/**
 * Alerts.jsx - System Notification Center
 *
 * High-fidelity alerts dashboard for security & system events.
 * Features: Priority color coding, quick resolution actions, and detailed metadata view.
 * Uses CSS variables for proper light/dark theme support.
 *
 * @module pages/Alerts
 */

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Clock,
  UserX,
  Bell,
  CheckCircle,
  Camera,
  CalendarX,
  Search,
  X,
  Eye,
  Filter,
  Shield,
  Activity,
  FileSpreadsheet,
} from "lucide-react";
import api from "../services/api";
import { format, formatDistanceToNow, isToday, isThisWeek } from "date-fns";
import { exportAlertsToExcel } from "../utils/excelExport";
import Breadcrumbs from "../components/Breadcrumbs";

// --- Helpers ---
const ensureDate = (val) => {
  if (!val) return new Date();
  if (val instanceof Date) return val;
  const d = new Date(val);
  return isNaN(d.getTime()) ? new Date() : d;
};

// --- Animation Variants ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
  exit: {
    opacity: 0,
    height: 0,
    marginBottom: 0,
    transition: { duration: 0.2 },
  },
};

const Alerts = () => {
  // State
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter State
  const [filterStatus, setFilterStatus] = useState("unresolved");
  const [filterPriority, setFilterPriority] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Modal State
  const [selectedAlert, setSelectedAlert] = useState(null);

  // Stats State
  const [stats, setStats] = useState({
    totalUnresolved: 0,
    critical: 0,
    today: 0,
    week: 0,
  });

  // --- Data Subscription ---
  // --- Data Fetching ---
  const fetchAlerts = async () => {
    try {
      const data = await api.getAlerts(); // Returns list of alerts
      setAlerts(data);

      setStats({
        totalUnresolved: data.filter((a) => a.status === "unresolved").length,
        critical: data.filter(
          (a) => a.priority === "critical" && a.status === "unresolved",
        ).length,
        today: data.filter(
          (a) => a.timestamp && isToday(ensureDate(a.timestamp)),
        ).length,
        week: data.filter(
          (a) => a.timestamp && isThisWeek(ensureDate(a.timestamp)),
        ).length,
      });

      setLoading(false);
    } catch (err) {
      console.error("Failed to fetch alerts:", err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000); // 30s polling
    return () => clearInterval(interval);
  }, []);

  // --- Filtering Logic ---
  const filteredAlerts = alerts.filter((alert) => {
    if (filterStatus === "unresolved" && alert.status === "resolved")
      return false;
    if (filterStatus === "resolved" && alert.status !== "resolved")
      return false;

    if (filterPriority !== "all" && alert.priority !== filterPriority)
      return false;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchTitle = alert.title?.toLowerCase().includes(term);
      const matchMsg = alert.message?.toLowerCase().includes(term);
      const matchCam = alert.camera_id?.toLowerCase().includes(term);
      return matchTitle || matchMsg || matchCam;
    }

    return true;
  });

  // --- Actions ---
  const handleResolve = async (e, alertId) => {
    e.stopPropagation();
    try {
      await api.resolveAlert(alertId);
      if (selectedAlert?.id === alertId) setSelectedAlert(null);
      fetchAlerts(); // Refresh list
    } catch (error) {
      console.error("Error resolving alert:", error);
    }
  };

  const handleExport = () => {
    try {
      exportAlertsToExcel(filteredAlerts);
    } catch (error) {
      console.error("Export failed:", error);
    }
  };

  // --- Helper Functions ---
  const getIcon = (type) => {
    switch (type) {
      case "late_arrival":
        return <Clock size={18} />;
      case "unknown_person":
        return <UserX size={18} />;
      case "absent":
        return <CalendarX size={18} />;
      case "camera_offline":
        return <Camera size={18} />;
      case "system":
        return <Activity size={18} />;
      default:
        return <Bell size={18} />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "critical":
        return "#E11D48";
      case "high":
        return "#EA580C";
      case "medium":
        return "#D97706";
      default:
        return "#6B7280";
    }
  };

  if (loading) return <AlertsSkeleton />;

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-7xl mx-auto space-y-8"
    >
      <Breadcrumbs />

      {/* --- Header --- */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-bold flex items-center gap-3"
            style={{ color: "var(--color-text)" }}
          >
            System Alerts
            {stats.critical > 0 && (
              <span
                className="animate-pulse text-xs px-2 py-1 rounded-full font-bold uppercase tracking-wide flex items-center gap-1"
                style={{
                  background: "rgba(225,29,72,0.1)",
                  color: "#E11D48",
                  border: "1px solid rgba(225,29,72,0.2)",
                }}
              >
                <AlertTriangle size={12} /> {stats.critical} Critical
              </span>
            )}
          </h1>
          <p className="mt-2" style={{ color: "var(--color-text-muted)" }}>
            Monitor security incidents and system health notifications.
          </p>
        </div>

        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
            boxShadow: "0 4px 12px rgba(5,150,105,0.3)",
          }}
        >
          <FileSpreadsheet size={18} /> Export Log
        </button>
      </div>

      {/* --- Stats Strip --- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Bell}
          value={stats.totalUnresolved}
          label="Active Alerts"
          color="#D97706"
          active={filterStatus === "unresolved"}
          onClick={() => setFilterStatus("unresolved")}
        />
        <StatCard
          icon={Shield}
          value={stats.critical}
          label="Critical Issues"
          color="#E11D48"
          active={filterPriority === "critical"}
          onClick={() => setFilterPriority("critical")}
        />
        <StatCard
          icon={Clock}
          value={stats.today}
          label="New Today"
          color="#0891B2"
        />
        <StatCard
          icon={CheckCircle}
          value={stats.week}
          label="This Week"
          color="#059669"
        />
      </div>

      {/* --- Controls --- */}
      <div
        className="p-3 rounded-2xl flex flex-col md:flex-row gap-3"
        style={{
          background: "var(--color-card)",
          border: "1px solid var(--color-border)",
        }}
      >
        {/* Search */}
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2"
            style={{ color: "var(--color-text-muted)" }}
          />
          <input
            type="text"
            placeholder="Search alerts by title or camera..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border-0 outline-none transition-all"
            style={{
              background: "var(--color-bg)",
              color: "var(--color-text)",
            }}
          />
        </div>

        {/* Filters Group */}
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
          <div className="relative">
            <Filter
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--color-text-muted)" }}
            />
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="pl-9 pr-8 py-2.5 rounded-xl border-0 outline-none cursor-pointer text-sm font-medium appearance-none min-w-[140px]"
              style={{
                background: "var(--color-bg)",
                color: "var(--color-text)",
              }}
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div
            className="flex p-1 rounded-xl"
            style={{ background: "var(--color-bg)" }}
          >
            {["unresolved", "resolved", "all"].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className="px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all cursor-pointer"
                style={{
                  background:
                    filterStatus === status
                      ? "var(--color-card)"
                      : "transparent",
                  color:
                    filterStatus === status
                      ? "var(--color-text)"
                      : "var(--color-text-muted)",
                  boxShadow:
                    filterStatus === status
                      ? "0 1px 3px rgba(0,0,0,0.1)"
                      : "none",
                }}
              >
                {status === "all" ? "All History" : status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* --- List View --- */}
      <div
        className="rounded-2xl shadow-sm overflow-hidden min-h-[400px]"
        style={{
          background: "var(--color-card)",
          border: "1px solid var(--color-border)",
        }}
      >
        <div
          className="px-6 py-4 flex justify-between items-center"
          style={{
            background: "var(--color-bg)",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <h3 className="font-semibold" style={{ color: "var(--color-text)" }}>
            {filteredAlerts.length}{" "}
            {filterStatus === "all" ? "Total" : filterStatus} Events
          </h3>
          <span
            className="text-xs font-mono"
            style={{ color: "var(--color-text-muted)" }}
          >
            LIVE FEED
          </span>
        </div>

        <ul>
          <AnimatePresence mode="popLayout">
            {filteredAlerts.length === 0 ? (
              <motion.li
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-16 text-center"
              >
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                  style={{ background: "var(--color-bg)" }}
                >
                  <CheckCircle
                    size={32}
                    style={{ color: "var(--color-text-muted)" }}
                  />
                </div>
                <p
                  className="font-medium"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  No alerts matching your filters.
                </p>
              </motion.li>
            ) : (
              filteredAlerts.map((alert) => (
                <AlertItem
                  key={alert.id}
                  alert={alert}
                  getIcon={getIcon}
                  getPriorityColor={getPriorityColor}
                  onResolve={(e) => handleResolve(e, alert.id)}
                  onClick={() => setSelectedAlert(alert)}
                />
              ))
            )}
          </AnimatePresence>
        </ul>
      </div>

      {/* --- Modal --- */}
      <AnimatePresence>
        {selectedAlert && (
          <Modal onClose={() => setSelectedAlert(null)}>
            <div className="max-w-lg w-full">
              {/* Header */}
              <div
                className="px-6 py-4 flex justify-between items-center"
                style={{
                  background: "var(--color-bg)",
                  borderBottom: "1px solid var(--color-border)",
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="p-2 rounded-lg"
                    style={{
                      background: `${getPriorityColor(selectedAlert.priority)}15`,
                      color: getPriorityColor(selectedAlert.priority),
                    }}
                  >
                    {getIcon(selectedAlert.type)}
                  </div>
                  <div>
                    <h2
                      className="text-lg font-bold"
                      style={{ color: "var(--color-text)" }}
                    >
                      Alert Details
                    </h2>
                    <p
                      className="text-xs font-mono uppercase"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      {selectedAlert.id}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedAlert(null)}
                  className="cursor-pointer hover:opacity-70 transition-opacity"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Content */}
              <div
                className="p-6 space-y-6"
                style={{ background: "var(--color-card)" }}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3
                      className="text-xl font-semibold mb-2"
                      style={{ color: "var(--color-text)" }}
                    >
                      {selectedAlert.title}
                    </h3>
                    <p
                      className="leading-relaxed"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      {selectedAlert.message}
                    </p>
                  </div>
                  <StatusBadge status={selectedAlert.status} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <DetailBox
                    label="Priority"
                    value={selectedAlert.priority}
                    color={getPriorityColor(selectedAlert.priority)}
                  />
                  <DetailBox
                    label="Category"
                    value={selectedAlert.type?.replace("_", " ")}
                  />
                  <DetailBox
                    label="Time"
                    value={format(
                      ensureDate(selectedAlert.timestamp),
                      "MMM d, h:mm a",
                    )}
                  />
                  <DetailBox
                    label="Source"
                    value={selectedAlert.camera_id || "System"}
                  />
                </div>

                {/* Raw Metadata */}
                {selectedAlert.metadata &&
                  Object.keys(selectedAlert.metadata).length > 0 && (
                    <div
                      className="rounded-xl p-4"
                      style={{
                        background: "var(--color-bg)",
                        border: "1px solid var(--color-border)",
                      }}
                    >
                      <h4
                        className="text-xs font-bold uppercase mb-2"
                        style={{ color: "var(--color-text-muted)" }}
                      >
                        Technical Metadata
                      </h4>
                      <pre
                        className="text-xs font-mono overflow-x-auto"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        {JSON.stringify(selectedAlert.metadata, null, 2)}
                      </pre>
                    </div>
                  )}
              </div>

              {/* Footer */}
              <div
                className="p-4 flex justify-end gap-3"
                style={{
                  background: "var(--color-bg)",
                  borderTop: "1px solid var(--color-border)",
                }}
              >
                {selectedAlert.status === "unresolved" ? (
                  <button
                    onClick={(e) => handleResolve(e, selectedAlert.id)}
                    className="w-full py-2.5 rounded-xl text-white font-medium flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 transition-opacity"
                    style={{
                      background: "#059669",
                      boxShadow: "0 4px 12px rgba(5,150,105,0.3)",
                    }}
                  >
                    <CheckCircle size={18} /> Mark as Resolved
                  </button>
                ) : (
                  <div
                    className="w-full py-2.5 text-center text-sm flex items-center justify-center gap-2"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    <CheckCircle size={16} style={{ color: "#059669" }} />
                    Resolved on{" "}
                    {format(ensureDate(selectedAlert.resolved_at), "PP")}
                  </div>
                )}
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// --- Sub-Components ---

const AlertItem = ({
  alert,
  getIcon,
  getPriorityColor,
  onResolve,
  onClick,
}) => {
  const isResolved = alert.status === "resolved";
  const priorityColor = getPriorityColor(alert.priority);

  return (
    <motion.li
      layout
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      onClick={onClick}
      className="group flex items-start gap-4 p-4 transition-colors cursor-pointer"
      style={{
        borderLeft: `4px solid ${priorityColor}`,
        borderBottom: "1px solid var(--color-border)",
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.background = "var(--color-bg)")
      }
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {/* Icon Box */}
      <div
        className="shrink-0 p-3 rounded-xl"
        style={{
          background: isResolved ? "var(--color-bg)" : "var(--color-card)",
          border: isResolved ? "none" : "1px solid var(--color-border)",
          color: isResolved ? "var(--color-text-muted)" : "var(--color-text)",
        }}
      >
        {getIcon(alert.type)}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start">
          <h4
            className="text-base font-semibold truncate"
            style={{
              color: isResolved
                ? "var(--color-text-muted)"
                : "var(--color-text)",
              textDecoration: isResolved ? "line-through" : "none",
            }}
          >
            {alert.title}
          </h4>
          <span
            className="text-xs whitespace-nowrap ml-2"
            style={{ color: "var(--color-text-muted)" }}
          >
            {formatDistanceToNow(ensureDate(alert.timestamp), {
              addSuffix: true,
            })}
          </span>
        </div>

        <p
          className="text-sm mt-1 line-clamp-1"
          style={{
            color: isResolved
              ? "var(--color-text-muted)"
              : "var(--color-text-secondary)",
          }}
        >
          {alert.message}
        </p>

        <div className="flex items-center gap-3 mt-2">
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
            style={{
              background: `${priorityColor}15`,
              color: priorityColor,
              border: `1px solid ${priorityColor}30`,
            }}
          >
            {alert.priority}
          </span>
          {alert.camera_id && (
            <span
              className="text-xs flex items-center gap-1"
              style={{ color: "var(--color-text-muted)" }}
            >
              <Camera size={12} /> {alert.camera_id}
            </span>
          )}
        </div>
      </div>

      {/* Actions (Hover) */}
      <div className="self-center opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
        {!isResolved && (
          <button
            onClick={onResolve}
            className="p-2 rounded-lg transition-colors cursor-pointer hover:opacity-70"
            style={{ background: "rgba(5,150,105,0.1)", color: "#059669" }}
            title="Mark Resolved"
          >
            <CheckCircle size={18} />
          </button>
        )}
        <button
          className="p-2 rounded-lg transition-colors cursor-pointer hover:opacity-70"
          style={{
            background: "var(--color-bg)",
            color: "var(--color-text-muted)",
          }}
        >
          <Eye size={18} />
        </button>
      </div>
    </motion.li>
  );
};

const StatCard = ({ icon: Icon, value, label, color, active, onClick }) => (
  <div
    onClick={onClick}
    className={`p-4 rounded-2xl transition-all relative overflow-hidden ${onClick ? "cursor-pointer hover:opacity-90" : ""}`}
    style={{
      background: "var(--color-card)",
      border: active ? `2px solid ${color}` : "1px solid var(--color-border)",
      boxShadow: active ? `0 0 0 3px ${color}20` : "none",
    }}
  >
    <div className="flex items-center gap-3">
      <div
        className="p-2.5 rounded-xl text-white"
        style={{ background: color, boxShadow: `0 4px 12px ${color}40` }}
      >
        <Icon size={20} />
      </div>
      <div>
        <div
          className="text-2xl font-bold"
          style={{ color: "var(--color-text)" }}
        >
          {value}
        </div>
        <div
          className="text-xs uppercase tracking-wide"
          style={{ color: "var(--color-text-muted)" }}
        >
          {label}
        </div>
      </div>
    </div>
  </div>
);

const Modal = ({ children, onClose }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
    style={{ background: "rgba(0,0,0,0.5)" }}
    onClick={onClose}
  >
    <motion.div
      initial={{ scale: 0.95, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.95, opacity: 0, y: 20 }}
      className="rounded-3xl shadow-2xl overflow-hidden w-full max-w-lg"
      style={{ background: "var(--color-bg)" }}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </motion.div>
  </motion.div>
);

const DetailBox = ({ label, value, color }) => (
  <div
    className="p-3 rounded-xl"
    style={{
      background: "var(--color-bg)",
      border: "1px solid var(--color-border)",
    }}
  >
    <p
      className="text-[10px] uppercase tracking-wider mb-1"
      style={{ color: "var(--color-text-muted)" }}
    >
      {label}
    </p>
    <p
      className="text-sm font-medium capitalize"
      style={{ color: color || "var(--color-text)" }}
    >
      {value}
    </p>
  </div>
);

const StatusBadge = ({ status }) => (
  <span
    className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide"
    style={{
      background:
        status === "resolved" ? "rgba(5,150,105,0.1)" : "rgba(217,119,6,0.1)",
      color: status === "resolved" ? "#059669" : "#D97706",
      border: `1px solid ${status === "resolved" ? "rgba(5,150,105,0.2)" : "rgba(217,119,6,0.2)"}`,
    }}
  >
    {status}
  </span>
);

const AlertsSkeleton = () => (
  <div className="max-w-7xl mx-auto space-y-8 p-6 animate-pulse">
    <div
      className="h-16 w-1/3 rounded-xl"
      style={{ background: "var(--color-card)" }}
    ></div>
    <div className="grid grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="h-20 rounded-xl"
          style={{ background: "var(--color-card)" }}
        ></div>
      ))}
    </div>
    <div className="space-y-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="h-24 rounded-xl"
          style={{ background: "var(--color-card)" }}
        ></div>
      ))}
    </div>
  </div>
);

export default Alerts;
