/**
 * UnknownPeople.jsx - Security Alerts & Unknown Detections
 *
 * Premium dashboard for managing unidentified faces.
 * Features: Masonry-style grid, quick resolution workflows, and detailed event context.
 * Uses CSS variables for proper light/dark theme support.
 *
 * @module pages/UnknownPeople
 */

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  UserPlus,
  Camera,
  Clock,
  Download,
  X,
  User,
  Ban,
  Calendar,
  AlertCircle,
  CheckCircle,
  Search,
  ShieldAlert,
  ChevronRight,
  Filter,
  MoreHorizontal,
} from "lucide-react";
import api from "../services/api";
import {
  format,
  isToday,
  parseISO,
  subDays,
  isAfter,
  isSameDay,
} from "date-fns";
import Breadcrumbs from "../components/Breadcrumbs";
import DatePicker from "../components/DatePicker";
import { API_BASE_URL } from "../services/api";

// --- Animation Variants ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.5, transition: { duration: 0.2 } },
};

const UnknownPeople = () => {
  // --- State ---
  const [detections, setDetections] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterPeriod, setFilterPeriod] = useState("today");
  const [selectedDate, setSelectedDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Modals
  const [selectedDetection, setSelectedDetection] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [employeeForm, setEmployeeForm] = useState({
    name: "",
    employeeId: "",
    department: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    today: 0,
    week: 0,
    cameras: 0,
  });

  // --- Helpers ---
  const getSnapshotUrl = (value) => {
    if (!value) return null;
    // If value is a Base64 Data URI, return it as-is
    if (typeof value === "string" && value.startsWith("data:")) {
      return value;
    }
    // Otherwise treat as file path and prepend API_BASE_URL
    return `${API_BASE_URL}/${value.replace(/\\/g, "/").replace(/^\/+/, "")}`;
  };

  // --- Data Fetching ---
  // --- Data Fetching ---
  const fetchDetections = async () => {
    try {
      // Assuming api.getUnknownFaces exists or I will add it
      const response = await api.getUnknownFaces();
      // Manual filtering logic as before
      const data = response
        .map((d) => ({
          id: d.id,
          ...d,
          timestampDate: d.timestamp ? new Date(d.timestamp) : new Date(),
          // Priority: image_data > image_url > snapshot > snapshot_path
          image_url: getSnapshotUrl(
            d.image_data || d.image_url || d.snapshot || d.snapshot_path,
          ),
        }))
        .filter((d) => !d.ignored && !d.processed);

      processData(data);
      setLoading(false);
    } catch (err) {
      console.error("Failed to fetch unknown faces:", err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetections();
    const interval = setInterval(fetchDetections, 10000);
    return () => clearInterval(interval);
  }, []);

  // --- Grouping Logic ---
  const processData = (data) => {
    const groups = [];
    let current = null;

    data.forEach((log) => {
      if (!current) {
        current = {
          ...log,
          count: 1,
          events: [log],
          latestTimestamp: log.timestampDate,
        };
      } else {
        const diff =
          Math.abs(current.latestTimestamp - log.timestampDate) / 1000;
        if (current.camera_id === log.camera_id && diff < 60) {
          current.events.push(log);
          current.count++;
        } else {
          groups.push(current);
          current = {
            ...log,
            count: 1,
            events: [log],
            latestTimestamp: log.timestampDate,
          };
        }
      }
    });
    if (current) groups.push(current);

    setAllGroups(groups);
    setStats({
      total: data.length,
      today: data.filter((d) => isToday(d.timestampDate)).length,
      week: data.filter((d) => isAfter(d.timestampDate, subDays(new Date(), 7)))
        .length,
      cameras: new Set(data.map((d) => d.camera_id)).size,
    });
  };

  // --- Filtering ---
  useEffect(() => {
    let filtered = allGroups;

    if (filterPeriod === "today") {
      filtered = allGroups.filter((g) => isToday(g.latestTimestamp));
    } else if (filterPeriod === "week") {
      filtered = allGroups.filter((g) =>
        isAfter(g.latestTimestamp, subDays(new Date(), 7)),
      );
    } else if (filterPeriod === "date" && selectedDate) {
      const target = new Date(selectedDate);
      filtered = allGroups.filter((g) => isSameDay(g.latestTimestamp, target));
    }

    if (searchTerm.trim()) {
      filtered = filtered.filter((g) =>
        g.camera_id?.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    setDetections(filtered);
  }, [filterPeriod, allGroups, selectedDate, searchTerm]);

  // --- Actions ---
  const handleIgnore = async (e, detectionId) => {
    e.stopPropagation();
    try {
      setDetections((prev) => prev.filter((d) => d.id !== detectionId));
      setAllGroups((prev) => prev.filter((d) => d.id !== detectionId));
      await api.ignoreUnknownFace(detectionId);
    } catch (e) {
      console.error(e);
      alert("Failed to ignore");
    }
  };

  const handleOpenAddModal = (e, detection) => {
    e.stopPropagation();
    setEmployeeForm({
      name: "",
      employeeId: `EMP-${Math.floor(Math.random() * 10000)}`,
      department: "",
    });
    setSelectedDetection(detection);
    setShowAddModal(true);
  };

  const submitNewEmployee = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // 1. Create Employee
      // Note: This API call assumes backend accepts JSON. If multipart is needed, this might fail unless api.js is fixed.
      // For UnknownPeople flow, we don't upload new images here, just create profile.
      await api.createEmployee({
        employee_id: employeeForm.employeeId,
        name: employeeForm.name,
        department: employeeForm.department || "Unassigned",
        is_active: true,
        created_at: new Date().toISOString(),
      });

      // 2. Mark as processed and link
      await api.markUnknownProcessed(
        selectedDetection.id,
        employeeForm.employeeId,
      );

      setDetections((prev) =>
        prev.filter((d) => d.id !== selectedDetection.id),
      );
      setAllGroups((prev) => prev.filter((d) => d.id !== selectedDetection.id));

      setShowAddModal(false);
      setSelectedDetection(null);
    } catch (e) {
      console.error(e);
      alert("Failed to create employee");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <SkeletonLoader />;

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
            Security Alerts
            {stats.today > 0 && (
              <span
                className="text-xs px-2 py-1 rounded-full font-bold uppercase tracking-wide"
                style={{
                  background: "rgba(225,29,72,0.1)",
                  color: "#E11D48",
                  border: "1px solid rgba(225,29,72,0.2)",
                }}
              >
                {stats.today} New
              </span>
            )}
          </h1>
          <p style={{ color: "var(--color-text-muted)" }} className="mt-2">
            Review and classify unidentified persons detected by the camera
            network.
          </p>
        </div>

        <div className="w-[180px]">
          <DatePicker
            value={selectedDate}
            onChange={(date) => {
              setSelectedDate(date);
              setFilterPeriod("date");
            }}
            placeholder="Select date..."
          />
        </div>
      </div>

      {/* --- Stats Strip --- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatItem
          icon={ShieldAlert}
          value={stats.total}
          label="Pending Review"
          color="#E11D48"
        />
        <StatItem
          icon={Clock}
          value={stats.today}
          label="Detected Today"
          color="#D97706"
        />
        <StatItem
          icon={Calendar}
          value={stats.week}
          label="Last 7 Days"
          color="#0891B2"
        />
        <StatItem
          icon={Camera}
          value={stats.cameras}
          label="Active Cameras"
          color="#059669"
        />
      </div>

      {/* --- Filters & Search --- */}
      <div
        className="p-3 rounded-2xl flex flex-col sm:flex-row gap-3"
        style={{
          background: "var(--color-card)",
          border: "1px solid var(--color-border)",
        }}
      >
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2"
            style={{ color: "var(--color-text-muted)" }}
          />
          <input
            type="text"
            placeholder="Search by camera ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border-0 outline-none transition-all"
            style={{
              background: "var(--color-bg)",
              color: "var(--color-text)",
            }}
          />
        </div>
        <div
          className="flex rounded-xl p-1 gap-1"
          style={{ background: "var(--color-bg)" }}
        >
          {["today", "week", "all"].map((p) => (
            <button
              key={p}
              onClick={() => {
                setFilterPeriod(p);
                setSelectedDate("");
              }}
              className="px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all cursor-pointer"
              style={{
                background:
                  filterPeriod === p ? "var(--color-card)" : "transparent",
                color:
                  filterPeriod === p
                    ? "var(--color-text)"
                    : "var(--color-text-muted)",
                boxShadow:
                  filterPeriod === p ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              {p === "week" ? "Week" : p}
            </button>
          ))}
        </div>
      </div>

      {/* --- Main Grid --- */}
      <motion.div
        layout
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
      >
        <AnimatePresence mode="popLayout">
          {detections.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="col-span-full py-24 text-center"
            >
              <div
                className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ background: "rgba(5,150,105,0.1)" }}
              >
                <CheckCircle size={48} style={{ color: "#059669" }} />
              </div>
              <h3
                className="text-xl font-bold"
                style={{ color: "var(--color-text)" }}
              >
                All Clear
              </h3>
              <p
                style={{ color: "var(--color-text-muted)" }}
                className="mt-2 max-w-sm mx-auto"
              >
                No unknown persons detected for the selected period.
              </p>
            </motion.div>
          ) : (
            detections.map((detection) => (
              <DetectionCard
                key={detection.id}
                data={detection}
                onIgnore={(e) => handleIgnore(e, detection.id)}
                onAdd={(e) => handleOpenAddModal(e, detection)}
                onClick={() => setSelectedDetection(detection)}
              />
            ))
          )}
        </AnimatePresence>
      </motion.div>

      {/* --- Detail Modal --- */}
      <AnimatePresence>
        {selectedDetection && !showAddModal && (
          <Modal onClose={() => setSelectedDetection(null)}>
            <div className="grid grid-cols-1 md:grid-cols-2 max-w-4xl w-full h-[600px] md:h-[500px]">
              {/* Image Section */}
              <div
                className="relative h-64 md:h-full"
                style={{ background: "#111" }}
              >
                {selectedDetection.image_url ? (
                  <img
                    src={selectedDetection.image_url}
                    alt="Snapshot"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    <User size={64} />
                  </div>
                )}
                <div className="absolute top-4 left-4">
                  <span
                    className="text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg"
                    style={{ background: "#E11D48" }}
                  >
                    UNKNOWN
                  </span>
                </div>
              </div>

              {/* Info Section */}
              <div
                className="p-6 md:p-8 flex flex-col h-full relative"
                style={{ background: "var(--color-bg)" }}
              >
                <button
                  onClick={() => setSelectedDetection(null)}
                  className="absolute top-4 right-4 p-2 rounded-full transition-colors cursor-pointer hover:bg-black/10"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  <X size={20} />
                </button>

                <div className="flex-1">
                  <h2
                    className="text-2xl font-bold mb-1"
                    style={{ color: "var(--color-text)" }}
                  >
                    Detection Details
                  </h2>
                  <p
                    className="text-sm mb-6 font-mono"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    ID: {selectedDetection.id.slice(0, 12)}
                  </p>

                  <div className="space-y-4">
                    <DetailRow
                      icon={Camera}
                      label="Camera Source"
                      value={selectedDetection.camera_id}
                    />
                    <DetailRow
                      icon={Clock}
                      label="Timestamp"
                      value={format(selectedDetection.timestampDate, "PP pp")}
                    />
                    <DetailRow
                      icon={AlertCircle}
                      label="Confidence"
                      value={`${((selectedDetection.confidence || 0) * 100).toFixed(1)}%`}
                    />
                    <DetailRow
                      icon={MoreHorizontal}
                      label="Events Grouped"
                      value={`${selectedDetection.count} detections`}
                    />
                  </div>

                  <div
                    className="mt-8 p-4 rounded-xl"
                    style={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                    }}
                  >
                    <h4
                      className="text-xs font-bold uppercase tracking-wider mb-2"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      AI Analysis
                    </h4>
                    <p
                      className="text-sm"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      System could not match this face with any active employee
                      records with sufficient confidence.
                    </p>
                  </div>
                </div>

                <div
                  className="flex gap-3 mt-6 pt-6"
                  style={{ borderTop: "1px solid var(--color-border)" }}
                >
                  <button
                    onClick={(e) => handleIgnore(e, selectedDetection.id)}
                    className="flex-1 py-3 rounded-xl font-medium transition-colors cursor-pointer hover:opacity-80"
                    style={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-text)",
                    }}
                  >
                    Ignore
                  </button>
                  <button
                    onClick={(e) => handleOpenAddModal(e, selectedDetection)}
                    className="flex-1 py-3 rounded-xl text-white font-medium transition-colors cursor-pointer hover:opacity-90"
                    style={{
                      background: "#E11D48",
                      boxShadow: "0 4px 12px rgba(225,29,72,0.3)",
                    }}
                  >
                    Add to Employees
                  </button>
                </div>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* --- Add Employee Modal --- */}
      <AnimatePresence>
        {showAddModal && (
          <Modal onClose={() => setShowAddModal(false)}>
            <div
              className="max-w-md w-full p-6"
              style={{ background: "var(--color-bg)" }}
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2
                    className="text-xl font-bold"
                    style={{ color: "var(--color-text)" }}
                  >
                    Register Face
                  </h2>
                  <p
                    className="text-sm"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Create a new profile for this person.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="cursor-pointer hover:opacity-70 transition-opacity"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={submitNewEmployee} className="space-y-4">
                <div
                  className="flex gap-4 items-center p-3 rounded-xl mb-4"
                  style={{ background: "var(--color-card)" }}
                >
                  <div
                    className="w-12 h-12 rounded-lg overflow-hidden"
                    style={{ background: "var(--color-border)" }}
                  >
                    {selectedDetection?.image_url && (
                      <img
                        src={selectedDetection.image_url}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="text-sm">
                    <p
                      className="font-medium"
                      style={{ color: "var(--color-text)" }}
                    >
                      Reference Image
                    </p>
                    <p style={{ color: "var(--color-text-muted)" }}>
                      Will be used for training
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    className="block text-sm font-medium mb-1"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Full Name
                  </label>
                  <input
                    required
                    value={employeeForm.name}
                    onChange={(e) =>
                      setEmployeeForm({ ...employeeForm, name: e.target.value })
                    }
                    className="w-full px-4 py-2 rounded-xl outline-none transition-all"
                    style={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-text)",
                    }}
                  />
                </div>
                <div>
                  <label
                    className="block text-sm font-medium mb-1"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Employee ID
                  </label>
                  <input
                    required
                    value={employeeForm.employeeId}
                    onChange={(e) =>
                      setEmployeeForm({
                        ...employeeForm,
                        employeeId: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 rounded-xl outline-none transition-all"
                    style={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-text)",
                    }}
                  />
                </div>
                <div>
                  <label
                    className="block text-sm font-medium mb-1"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    Department
                  </label>
                  <input
                    value={employeeForm.department}
                    onChange={(e) =>
                      setEmployeeForm({
                        ...employeeForm,
                        department: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 rounded-xl outline-none transition-all"
                    style={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-text)",
                    }}
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 rounded-xl font-medium cursor-pointer hover:opacity-80 transition-opacity"
                    style={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-text-secondary)",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2.5 rounded-xl text-white font-medium cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: "#E11D48",
                      boxShadow: "0 4px 12px rgba(225,29,72,0.3)",
                    }}
                  >
                    {submitting ? "Saving..." : "Create Profile"}
                  </button>
                </div>
              </form>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// --- Components ---

const DetectionCard = ({ data, onIgnore, onAdd, onClick }) => (
  <motion.div
    variants={cardVariants}
    layout
    className="group rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col h-full"
    style={{
      background: "var(--color-card)",
      border: "1px solid var(--color-border)",
    }}
    onClick={onClick}
  >
    {/* Image Header */}
    <div
      className="relative aspect-4/3 overflow-hidden"
      style={{ background: "#111" }}
    >
      {data.image_url ? (
        <img
          src={data.image_url}
          alt="Detected"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{ color: "var(--color-text-muted)" }}
        >
          <User size={48} />
        </div>
      )}

      {/* Overlay Badges */}
      <div className="absolute top-3 left-3 flex gap-2">
        <span
          className="text-white text-[10px] font-bold px-2 py-1 rounded backdrop-blur-md uppercase tracking-wide"
          style={{ background: "rgba(225,29,72,0.9)" }}
        >
          {((data.confidence || 0) * 100).toFixed(0)}% Match
        </span>
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-3 bg-linear-to-t from-black/80 to-transparent">
        <p className="text-white text-xs font-mono flex items-center gap-1">
          <Camera size={12} /> {data.camera_id}
        </p>
        <p className="text-gray-300 text-[10px]">
          {format(data.timestampDate, "h:mm:ss a")}
        </p>
      </div>
    </div>

    {/* Body */}
    <div className="p-4 flex-1 flex flex-col">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold" style={{ color: "var(--color-text)" }}>
          Unknown Person
        </h3>
        {data.count > 1 && (
          <span
            className="text-xs px-2 py-1 rounded-full"
            style={{
              background: "var(--color-bg)",
              color: "var(--color-text-muted)",
            }}
          >
            +{data.count} snapshots
          </span>
        )}
      </div>
      <p
        className="text-xs mb-4 line-clamp-2"
        style={{ color: "var(--color-text-muted)" }}
      >
        Detected near {data.camera_id}. No matching employee profile found in
        database.
      </p>

      {/* Actions */}
      <div
        className="mt-auto flex gap-2 pt-3"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <button
          onClick={onIgnore}
          className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer hover:bg-black/5"
          style={{ color: "var(--color-text-muted)" }}
        >
          Dismiss
        </button>
        <button
          onClick={onAdd}
          className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1 cursor-pointer hover:opacity-80"
          style={{ background: "rgba(225,29,72,0.1)", color: "#E11D48" }}
        >
          <UserPlus size={14} /> Resolve
        </button>
      </div>
    </div>
  </motion.div>
);

const StatItem = ({ icon: Icon, value, label, color }) => (
  <div
    className="p-4 rounded-2xl shadow-sm flex items-center gap-4"
    style={{
      background: "var(--color-card)",
      border: "1px solid var(--color-border)",
    }}
  >
    <div
      className="p-3 rounded-xl text-white shadow-md"
      style={{ background: color, boxShadow: `0 4px 12px ${color}40` }}
    >
      <Icon size={20} />
    </div>
    <div>
      <p className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>
        {value}
      </p>
      <p
        className="text-xs uppercase tracking-wide"
        style={{ color: "var(--color-text-muted)" }}
      >
        {label}
      </p>
    </div>
  </div>
);

const DetailRow = ({ icon: Icon, label, value }) => (
  <div
    className="flex items-center gap-3 p-3 rounded-xl"
    style={{ background: "var(--color-card)" }}
  >
    <div style={{ color: "var(--color-text-muted)" }}>
      <Icon size={18} />
    </div>
    <div>
      <p
        className="text-xs uppercase"
        style={{ color: "var(--color-text-muted)" }}
      >
        {label}
      </p>
      <p
        className="text-sm font-semibold"
        style={{ color: "var(--color-text)" }}
      >
        {value}
      </p>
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
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.95, opacity: 0 }}
      className="rounded-3xl shadow-2xl overflow-hidden"
      style={{ background: "var(--color-bg)" }}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </motion.div>
  </motion.div>
);

const SkeletonLoader = () => (
  <div className="max-w-7xl mx-auto space-y-8 animate-pulse p-6">
    <div
      className="h-20 rounded-xl w-1/3"
      style={{ background: "var(--color-card)" }}
    ></div>
    <div className="grid grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="h-24 rounded-2xl"
          style={{ background: "var(--color-card)" }}
        ></div>
      ))}
    </div>
    <div className="grid grid-cols-4 gap-6">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div
          key={i}
          className="h-72 rounded-2xl"
          style={{ background: "var(--color-card)" }}
        ></div>
      ))}
    </div>
  </div>
);

export default UnknownPeople;
