/**
 * Attendance.jsx - Attendance Management Page
 *
 * Premium attendance dashboard with clean zebra-striped table.
 * Features: Custom date picker, status filtering, premium export to Excel.
 *
 * @module pages/Attendance
 */

import { useState, useEffect } from "react";
import {
  Clock,
  Search,
  X,
  Users,
  UserCheck,
  UserX,
  AlertTriangle,
  FileSpreadsheet,
  TrendingUp,
} from "lucide-react";
import api from "../services/api";
import { format } from "date-fns";
import Breadcrumbs from "../components/Breadcrumbs";
import DatePicker from "../components/DatePicker";
import ExportModal from "../components/ExportModal";
import { exportAttendanceToExcel } from "../utils/excelExport";

function Attendance() {
  // State
  const [attendance, setAttendance] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toLocaleDateString("en-CA"),
  );
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showExportModal, setShowExportModal] = useState(false);

  // Subscribe to employees and attendance
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. Fetch Employees
        const employeeList = await api.getEmployees();
        setEmployees(employeeList || []);

        // 2. Fetch Attendance for Date
        const attendanceData = await api.getAttendanceByDate(selectedDate);

        // 3. Merge
        const merged = mergeAttendanceWithEmployees(
          attendanceData || [],
          employeeList || [],
        );
        setAttendance(Array.isArray(merged) ? merged : []);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load attendance data:", err);
        setLoading(false);
      }
    };

    fetchData();

    // Poll if selected date is today
    let interval;
    const todayStr = new Date().toLocaleDateString("en-CA");
    if (selectedDate === todayStr) {
      interval = setInterval(fetchData, 30000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [selectedDate]);

  // Merge attendance with employees
  const mergeAttendanceWithEmployees = (attendanceData, allEmployees) => {
    const attendanceMap = {};
    attendanceData.forEach((record) => {
      attendanceMap[record.employee_id] = record;
    });

    return allEmployees.map((employee) => {
      if (attendanceMap[employee.employee_id]) {
        return attendanceMap[employee.employee_id];
      }
      return {
        id: employee.employee_id,
        employee_id: employee.employee_id,
        employee_name: employee.name,
        status: "absent",
        first_seen: null,
        checkout_time: null,
        effective_hours: 0,
        is_late: false,
        late_by_minutes: 0,
        detection_count: 0,
      };
    });
  };

  // Filter attendance - 'present' filter includes late employees too
  const filteredAttendance = attendance.filter((emp) => {
    const name = emp.employee_name || "";
    const id = emp.employee_id?.toString() || "";
    const status = emp.status?.toLowerCase();

    // When filtering by 'present', include both 'present' and 'late'
    let matchesStatus = filterStatus === "all";
    if (filterStatus === "present") {
      matchesStatus = status === "present" || status === "late";
    } else if (filterStatus !== "all") {
      matchesStatus = status === filterStatus;
    }

    const matchesSearch =
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      id.includes(searchTerm);
    return matchesStatus && matchesSearch;
  });

  // Status counts - late employees are also counted as present
  const statusCounts = {
    all: attendance.length,
    present: attendance.filter(
      (e) => e.status === "present" || e.status === "late",
    ).length,
    late: attendance.filter((e) => e.status === "late").length,
    absent: attendance.filter((e) => e.status === "absent").length,
  };

  // Calculate attendance rate
  const attendanceRate =
    statusCounts.all > 0
      ? Math.round(
          ((statusCounts.present + statusCounts.late) / statusCounts.all) * 100,
        )
      : 0;

  // Format helpers
  const formatTime = (ts) => {
    if (!ts) return "—";
    try {
      const date = ts.toDate ? ts.toDate() : new Date(ts);
      return format(date, "hh:mm a");
    } catch {
      return "—";
    }
  };

  const formatDateTime = (ts) => {
    if (!ts) return "N/A";
    try {
      const date = ts.toDate ? ts.toDate() : new Date(ts);
      return format(date, "MMM d, yyyy HH:mm");
    } catch {
      return "N/A";
    }
  };

  // Export handler
  const handleExport = async (format) => {
    try {
      const monthYear = selectedDate.substring(0, 7);
      // Pass format to export function ('full', 'summary', or 'daily')
      await exportAttendanceToExcel(monthYear, format);
    } catch (error) {
      console.error("Export failed:", error);
      throw error;
    }
  };

  // Export data summary
  const exportData = {
    totalRecords: attendance.length,
    employees: employees.length,
    dateRange: selectedDate ? format(new Date(selectedDate), "MMM yyyy") : "-",
  };

  // Loading State
  if (loading) {
    return (
      <div className="loading-container min-h-[60vh]">
        <div className="spinner"></div>
        <p className="text-muted">Loading attendance...</p>
      </div>
    );
  }

  return (
    <div className="fade-in max-w-7xl mx-auto">
      <Breadcrumbs />

      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1
            className="text-3xl font-bold mb-2"
            style={{ color: "var(--color-text)" }}
          >
            Attendance
          </h1>
          <p className="text-muted">
            Track and manage daily employee attendance
          </p>
        </div>

        {/* Export Button */}
        <button
          onClick={() => setShowExportModal(true)}
          className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-white transition-all hover:shadow-lg cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
            boxShadow: "0 4px 12px rgba(5,150,105,0.3)",
          }}
        >
          <FileSpreadsheet size={18} /> Export Report
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <StatCard
          icon={<Users />}
          value={statusCounts.all}
          label="Total"
          color="#9D174D"
        />
        <StatCard
          icon={<UserCheck />}
          value={statusCounts.present}
          label="Present"
          color="#059669"
        />
        <StatCard
          icon={<AlertTriangle />}
          value={statusCounts.late}
          label="Late"
          color="#D97706"
        />
        <StatCard
          icon={<UserX />}
          value={statusCounts.absent}
          label="Absent"
          color="#E11D48"
        />
        <StatCard
          icon={<TrendingUp />}
          value={`${attendanceRate}%`}
          label="Attendance Rate"
          color="#0891B2"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--color-text-muted)" }}
          />
          <input
            type="text"
            placeholder="Search employees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full py-3 pl-12 pr-10 rounded-xl border-0 text-sm"
            style={{
              background: "var(--color-card)",
              color: "var(--color-text)",
              boxShadow: "inset 0 1px 2px rgba(0,0,0,0.05)",
            }}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer hover:opacity-70 transition-opacity"
              style={{ color: "var(--color-text-muted)" }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Date Picker */}
        <div className="w-[180px]">
          <DatePicker
            value={selectedDate}
            onChange={setSelectedDate}
            maxDate={new Date().toISOString().split("T")[0]}
          />
        </div>

        {/* Status Pills */}
        <div className="flex gap-2">
          {[
            { key: "all", label: "All", color: "#9D174D" },
            { key: "present", label: "Present", color: "#059669" },
            { key: "late", label: "Late", color: "#D97706" },
            { key: "absent", label: "Absent", color: "#E11D48" },
          ].map(({ key, label, color }) => (
            <button
              key={key}
              onClick={() => setFilterStatus(key)}
              className="px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer"
              style={{
                background: filterStatus === key ? color : "var(--color-card)",
                color:
                  filterStatus === key ? "#fff" : "var(--color-text-muted)",
                boxShadow:
                  filterStatus === key ? `0 4px 12px ${color}40` : "none",
              }}
            >
              {label}{" "}
              <span className="ml-1 opacity-80">{statusCounts[key]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Table Card */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: "var(--color-card)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-5"
          style={{ borderBottom: "1px solid var(--color-border)" }}
        >
          <h2
            className="text-lg font-semibold"
            style={{ color: "var(--color-text)" }}
          >
            {selectedDate
              ? format(new Date(selectedDate), "EEEE, MMMM d, yyyy")
              : "Today"}
          </h2>
          <p
            className="text-sm mt-1"
            style={{ color: "var(--color-text-muted)" }}
          >
            Showing {filteredAttendance.length} of {attendance.length} employees
          </p>
        </div>

        {filteredAttendance.length === 0 ? (
          <div className="py-20 text-center">
            <Clock
              size={48}
              style={{
                color: "var(--color-text-muted)",
                margin: "0 auto 16px",
              }}
            />
            <p style={{ color: "var(--color-text-muted)" }}>No records found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ background: "var(--color-bg)" }}>
                  <th
                    className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Employee
                  </th>
                  <th
                    className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Status
                  </th>
                  <th
                    className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Check In
                  </th>
                  <th
                    className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Check Out
                  </th>
                  <th
                    className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Hours
                  </th>
                  <th
                    className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Punctuality
                  </th>
                  <th
                    className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Detections
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance.map((emp, index) => (
                  <tr
                    key={emp.id}
                    onClick={() => setSelectedEmployee(emp)}
                    className="cursor-pointer transition-colors"
                    style={{
                      background:
                        index % 2 === 0 ? "transparent" : "var(--color-bg)",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background =
                        "var(--color-card-hover)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background =
                        index % 2 === 0 ? "transparent" : "var(--color-bg)")
                    }
                  >
                    {/* Employee */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm"
                          style={{ background: "#9D174D" }}
                        >
                          {emp.employee_name?.charAt(0)?.toUpperCase() || "E"}
                        </div>
                        <div>
                          <div
                            className="font-medium"
                            style={{ color: "var(--color-text)" }}
                          >
                            {emp.employee_name}
                          </div>
                          <div
                            className="text-xs"
                            style={{ color: "var(--color-text-muted)" }}
                          >
                            {emp.employee_id}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <StatusBadge status={emp.status} />
                    </td>

                    {/* Check In */}
                    <td className="px-6 py-4">
                      <span
                        className="font-medium"
                        style={{
                          color: emp.first_seen
                            ? "var(--color-text)"
                            : "var(--color-text-muted)",
                        }}
                      >
                        {formatTime(emp.first_seen)}
                      </span>
                    </td>

                    {/* Check Out */}
                    <td className="px-6 py-4">
                      <span
                        className="font-medium"
                        style={{
                          color: emp.checkout_time
                            ? "var(--color-text)"
                            : "var(--color-text-muted)",
                        }}
                      >
                        {emp.checkout_time
                          ? formatTime(emp.checkout_time)
                          : "—"}
                      </span>
                    </td>

                    {/* Hours */}
                    <td className="px-6 py-4">
                      <span
                        className="font-semibold"
                        style={{ color: "var(--color-text)" }}
                      >
                        {(emp.total_hours || 0).toFixed(1)}h
                      </span>
                    </td>

                    {/* Punctuality */}
                    <td className="px-6 py-4">
                      {emp.status === "absent" ? (
                        <span style={{ color: "var(--color-text-muted)" }}>
                          —
                        </span>
                      ) : emp.is_late ? (
                        <span
                          className="px-2.5 py-1 rounded-md text-xs font-medium"
                          style={{
                            background: "rgba(225,29,72,0.1)",
                            color: "#E11D48",
                          }}
                        >
                          {emp.late_by_minutes}m late
                        </span>
                      ) : (
                        <span
                          className="px-2.5 py-1 rounded-md text-xs font-medium"
                          style={{
                            background: "rgba(5,150,105,0.1)",
                            color: "#059669",
                          }}
                        >
                          On time
                        </span>
                      )}
                    </td>

                    {/* Detections */}
                    <td className="px-6 py-4 text-center">
                      <span
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-semibold"
                        style={{
                          background: "rgba(157,23,77,0.1)",
                          color: "#9D174D",
                        }}
                      >
                        {emp.detection_count || 0}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedEmployee && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedEmployee(null)}
        >
          <div className="modal max-w-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="flex items-center gap-4">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ background: "#9D174D" }}
                >
                  {selectedEmployee.employee_name?.charAt(0)?.toUpperCase() ||
                    "E"}
                </div>
                <div>
                  <h2
                    className="text-lg font-semibold"
                    style={{ color: "var(--color-text)" }}
                  >
                    {selectedEmployee.employee_name}
                  </h2>
                  <p
                    className="text-sm"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    {selectedEmployee.employee_id}
                  </p>
                </div>
              </div>
              <button
                className="close-btn cursor-pointer"
                onClick={() => setSelectedEmployee(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body grid grid-cols-2 gap-4">
              <InfoCard
                label="Date"
                value={selectedEmployee.date || selectedDate}
              />
              <InfoCard label="Status">
                <StatusBadge status={selectedEmployee.status} />
              </InfoCard>
              <InfoCard
                label="Check In"
                value={formatDateTime(selectedEmployee.first_seen)}
              />
              <InfoCard
                label="Check Out"
                value={formatDateTime(selectedEmployee.checkout_time)}
              />
              <InfoCard
                label="Total Hours"
                value={`${(selectedEmployee.total_hours || 0).toFixed(2)} hrs`}
              />
              <InfoCard
                label="Effective Hours"
                value={`${(selectedEmployee.effective_hours || 0).toFixed(2)} hrs`}
              />
              <InfoCard
                label="Punctuality"
                value={
                  selectedEmployee.is_late
                    ? `${selectedEmployee.late_by_minutes} min late`
                    : "On time"
                }
              />
              <InfoCard
                label="Detections"
                value={selectedEmployee.detection_count || 0}
              />
            </div>
            <div className="modal-actions">
              <button
                className="btn btn-secondary cursor-pointer"
                onClick={() => setSelectedEmployee(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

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
}

// Stat Card
const StatCard = ({ icon, value, label, color }) => (
  <div className="p-5 rounded-2xl" style={{ background: "var(--color-card)" }}>
    <div className="flex items-center gap-4">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center"
        style={{ background: `${color}15`, color }}
      >
        {icon}
      </div>
      <div>
        <div
          className="text-2xl font-bold"
          style={{ color: "var(--color-text)" }}
        >
          {value}
        </div>
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>
          {label}
        </div>
      </div>
    </div>
  </div>
);

// Status Badge
const StatusBadge = ({ status }) => {
  const config = {
    present: { bg: "rgba(5,150,105,0.1)", color: "#059669", label: "Present" },
    late: { bg: "rgba(217,119,6,0.1)", color: "#D97706", label: "Late" },
    absent: { bg: "rgba(225,29,72,0.1)", color: "#E11D48", label: "Absent" },
  };
  const c = config[status] || config.absent;
  return (
    <span
      className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide"
      style={{ background: c.bg, color: c.color }}
    >
      {c.label}
    </span>
  );
};

// Info Card
const InfoCard = ({ label, value, children }) => (
  <div className="p-4 rounded-xl" style={{ background: "var(--color-bg)" }}>
    <div
      className="text-xs uppercase tracking-wide mb-1"
      style={{ color: "var(--color-text-muted)" }}
    >
      {label}
    </div>
    {children || (
      <div className="font-medium" style={{ color: "var(--color-text)" }}>
        {value}
      </div>
    )}
  </div>
);

export default Attendance;
