/**
 * Employees.jsx - Employee Management Page
 *
 * High-fidelity employee directory with advanced filtering,
 * tabbed detail views, and seamless animations.
 * Uses CSS variables for proper light/dark theme support.
 *
 * @module pages/Employees
 */

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  UserPlus,
  Search,
  Download,
  X,
  Calendar,
  Briefcase,
  Trash2,
  Camera,
  Upload,
  CheckCircle,
  AlertCircle,
  Plus,
  Users,
  Mail,
  Phone,
  Filter,
  ChevronRight,
} from "lucide-react";
import api from "../services/api";
import { exportEmployeeAttendance } from "../utils/excelExport";
import Breadcrumbs from "../components/Breadcrumbs";
import DatePicker from "../components/DatePicker";
import ExportModal from "../components/ExportModal";

// --- Animation Variants ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
  exit: { opacity: 0, scale: 0.95 },
};

const modalVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
};

// --- Main Component ---

function Employees() {
  // Data State
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);

  // UI State
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("All");
  const [viewMode, setViewMode] = useState("grid");
  const [loading, setLoading] = useState(true);

  // Modal State
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeAttendance, setEmployeeAttendance] = useState([]);
  const [attendanceStats, setAttendanceStats] = useState(null);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // Form State
  const [message, setMessage] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    employee_id: "",
    name: "",
    email: "",
    department: "",
    designation: "",
    phone: "",
    joining_date: "",
  });
  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);

  // --- Effects ---

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await api.getEmployees();
        setEmployees(data);
        setFilteredEmployees(data);
        setLoading(false);
      } catch (err) {
        console.error("Failed to fetch employees:", err);
        showMessage("error", "Failed to load employees");
        setLoading(false);
      }
    };
    fetchEmployees();
  }, []);

  useEffect(() => {
    let result = employees;
    const term = searchTerm.toLowerCase();

    if (term) {
      result = result.filter(
        (emp) =>
          emp.name?.toLowerCase().includes(term) ||
          emp.employee_id?.toLowerCase().includes(term) ||
          emp.department?.toLowerCase().includes(term),
      );
    }

    if (filterDepartment !== "All") {
      result = result.filter((emp) => emp.department === filterDepartment);
    }

    setFilteredEmployees(result);
  }, [searchTerm, employees, filterDepartment]);

  // --- Handlers ---

  const handleCardClick = async (employee) => {
    setSelectedEmployee(employee);
    setActiveTab("overview");
    setAttendanceLoading(true);
    setEmployeeAttendance([]);
    setAttendanceStats(null);

    try {
      const history = await api.getEmployeeAttendance(employee.employee_id);
      setEmployeeAttendance(history || []);

      // Calculate Stats
      if (history && history.length > 0) {
        const present = history.filter(
          (r) => r.status === "present" || r.status === "late",
        ).length;
        const absent = history.filter((r) => r.status === "absent").length;
        const totalHours = history.reduce(
          (acc, curr) => acc + (curr.total_hours || 0),
          0,
        );

        setAttendanceStats({
          present,
          absent,
          avgHours: present > 0 ? totalHours / present : 0,
          attendanceRate: Math.round((present / history.length) * 100),
        });
      } else {
        setAttendanceStats({
          present: 0,
          absent: 0,
          avgHours: 0,
          attendanceRate: 0,
        });
      }
    } catch (err) {
      console.error("Failed to fetch history:", err);
    }

    setAttendanceLoading(false);
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();

    // Validate required fields
    if (!formData.employee_id || !formData.name) {
      showMessage("error", "Employee ID and Name are required.");
      return;
    }

    try {
      // Step 1: Create employee record (JSON)
      const employeeData = {
        employee_id: formData.employee_id,
        name: formData.name,
        email: formData.email || null,
        phone: formData.phone || null,
        department: formData.department || "General",
        designation: formData.designation || null,
        is_active: true,
      };

      await api.createEmployee(employeeData);

      // Step 2: Upload photos for face recognition (if any)
      if (selectedPhotos.length > 0) {
        let successCount = 0;
        for (const file of selectedPhotos) {
          try {
            const fd = new FormData();
            fd.append("file", file);
            await api.uploadEmployeePhoto(formData.employee_id, fd);
            successCount++;
          } catch (photoErr) {
            console.error("Photo upload failed:", photoErr);
          }
        }
        showMessage(
          "success",
          `Employee created with ${successCount} photo(s) registered for face recognition`,
        );
      } else {
        showMessage(
          "success",
          "Employee created. Add photos to enable face recognition.",
        );
      }

      // Refresh employees list
      const updatedEmployees = await api.getEmployees();
      setEmployees(updatedEmployees);
      setFilteredEmployees(updatedEmployees);

      setShowAddModal(false);
      resetForm();
    } catch (error) {
      console.error("Create employee error:", error);
      showMessage("error", error.message || "Failed to create employee");
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure? This action cannot be undone.")) return;

    try {
      await api.deleteEmployee(id);
      showMessage("success", "Employee deleted");
      if (selectedEmployee?.employee_id === id) setSelectedEmployee(null);

      // Refresh employees list
      const updatedEmployees = await api.getEmployees();
      setEmployees(updatedEmployees);
      setFilteredEmployees(updatedEmployees);
    } catch (error) {
      console.error("Delete error:", error);
      showMessage("error", error.message || "Failed to delete employee");
    }
  };

  const handleUpdate = async () => {
    try {
      // Send as JSON object, not FormData (backend expects JSON body)
      await api.updateEmployee(selectedEmployee.employee_id, formData);

      // Update local state
      setSelectedEmployee({ ...selectedEmployee, ...formData });
      setIsEditing(false);

      // Refresh employees list to reflect changes
      const updatedEmployees = await api.getEmployees();
      setEmployees(updatedEmployees);

      showMessage("success", "Profile updated");
    } catch (error) {
      console.error("Update error:", error);
      showMessage("error", "Update failed: " + error.message);
    }
  };

  // --- Utilities ---

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const resetForm = () => {
    setFormData({
      employee_id: "",
      name: "",
      email: "",
      department: "",
      designation: "",
      phone: "",
      joining_date: "",
    });
    setSelectedPhotos([]);
    setPhotoPreviews([]);
  };

  const handlePhotoSelection = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + selectedPhotos.length > 5) {
      showMessage("error", "Maximum 5 photos allowed");
      return;
    }
    const newPhotos = [...selectedPhotos, ...files];
    setSelectedPhotos(newPhotos);
    setPhotoPreviews(newPhotos.map((f) => URL.createObjectURL(f)));
  };

  const uniqueDepartments = [
    "All",
    ...new Set(employees.map((e) => e.department?.trim()).filter(Boolean)),
  ].sort();

  // --- Render ---

  if (loading) return <EmployeesSkeleton />;

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-7xl mx-auto space-y-8"
    >
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-bold"
            style={{ color: "var(--color-text)" }}
          >
            People & Teams
          </h1>
          <p style={{ color: "var(--color-text-muted)" }} className="mt-1">
            Manage your workforce directory and profiles.
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-6 py-3 text-white rounded-xl shadow-lg font-medium transition-colors cursor-pointer"
          style={{
            background: "#9D174D",
            boxShadow: "0 4px 12px rgba(157,23,77,0.3)",
          }}
        >
          <UserPlus size={18} /> Add New Employee
        </motion.button>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 right-4 z-50 p-4 rounded-xl shadow-xl flex items-center gap-3"
            style={{
              background:
                message.type === "success"
                  ? "rgba(5,150,105,0.1)"
                  : "rgba(225,29,72,0.1)",
              border: `1px solid ${message.type === "success" ? "rgba(5,150,105,0.2)" : "rgba(225,29,72,0.2)"}`,
              color: message.type === "success" ? "#059669" : "#E11D48",
            }}
          >
            {message.type === "success" ? (
              <CheckCircle size={20} />
            ) : (
              <AlertCircle size={20} />
            )}
            <span className="font-medium">{message.text}</span>
            <button
              onClick={() => setMessage(null)}
              className="cursor-pointer hover:opacity-100 transition-opacity"
            >
              <X size={16} className="opacity-60" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Statistics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatItem
          icon={Users}
          label="Total Staff"
          value={employees.length}
          color="#0891B2"
        />
        <StatItem
          icon={Briefcase}
          label="Departments"
          value={uniqueDepartments.length - 1}
          color="#9D174D"
        />
        <StatItem
          icon={Calendar}
          label="Joined This Month"
          value={
            employees.filter(
              (e) =>
                e.joining_date &&
                new Date(e.joining_date).getMonth() === new Date().getMonth(),
            ).length
          }
          color="#059669"
        />
        <StatItem
          icon={Upload}
          label="Pending Uploads"
          value={employees.filter((e) => !e.face_encodings).length}
          color="#D97706"
        />
      </div>

      {/* Controls Bar */}
      <div
        className="p-4 rounded-2xl shadow-sm flex flex-col md:flex-row gap-4 items-center"
        style={{
          background: "var(--color-card)",
          border: "1px solid var(--color-border)",
        }}
      >
        <div className="relative flex-1 w-full">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2"
            style={{ color: "var(--color-text-muted)" }}
          />
          <input
            type="text"
            placeholder="Search by name, ID or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border-0 outline-none transition-all"
            style={{
              background: "var(--color-bg)",
              color: "var(--color-text)",
            }}
          />
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <div className="relative">
            <Filter
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--color-text-muted)" }}
            />
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
              className="pl-10 pr-8 py-2.5 rounded-xl border-0 outline-none appearance-none cursor-pointer"
              style={{
                background: "var(--color-bg)",
                color: "var(--color-text)",
              }}
            >
              {uniqueDepartments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Employee Grid */}
      <motion.div
        layout
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
      >
        <AnimatePresence mode="popLayout">
          {filteredEmployees.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="col-span-full py-20 text-center"
            >
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ background: "var(--color-card)" }}
              >
                <Users size={32} style={{ color: "var(--color-text-muted)" }} />
              </div>
              <h3
                className="text-lg font-semibold"
                style={{ color: "var(--color-text)" }}
              >
                No employees found
              </h3>
              <p style={{ color: "var(--color-text-muted)" }}>
                Try adjusting your search or filters.
              </p>
            </motion.div>
          ) : (
            filteredEmployees.map((employee) => (
              <EmployeeCard
                key={employee.id}
                employee={employee}
                onClick={() => handleCardClick(employee)}
                onDelete={(e) => handleDelete(e, employee.employee_id)}
                onPhotoClick={(e) => {
                  e.stopPropagation();
                  setSelectedEmployee(employee);
                  setShowUploadModal(true);
                }}
              />
            ))
          )}
        </AnimatePresence>
      </motion.div>

      {/* --- Modals --- */}

      {/* Employee Detail Modal */}
      <AnimatePresence>
        {selectedEmployee && !showUploadModal && (
          <Modal
            onClose={() => {
              setSelectedEmployee(null);
              setIsEditing(false);
            }}
          >
            <div className="flex flex-col h-[80vh] md:h-[600px] max-w-4xl w-full">
              {/* Header */}
              <div
                className="p-6 flex justify-between items-start"
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <div className="flex gap-4">
                  <Avatar name={selectedEmployee.name} size="lg" />
                  <div>
                    <h2
                      className="text-2xl font-bold"
                      style={{ color: "var(--color-text)" }}
                    >
                      {selectedEmployee.name}
                    </h2>
                    <p className="font-medium" style={{ color: "#9D174D" }}>
                      {selectedEmployee.designation || "No Role"}
                    </p>
                    <p
                      className="text-sm"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      ID: {selectedEmployee.employee_id}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (!isEditing) {
                        // Initialize formData with current employee values when entering edit mode
                        setFormData({
                          employee_id: selectedEmployee.employee_id,
                          name: selectedEmployee.name || "",
                          email: selectedEmployee.email || "",
                          department: selectedEmployee.department || "",
                          designation: selectedEmployee.designation || "",
                          phone: selectedEmployee.phone || "",
                          joining_date: selectedEmployee.joining_date || "",
                        });
                      }
                      setIsEditing(!isEditing);
                    }}
                    className="px-4 py-2 rounded-xl text-sm font-medium cursor-pointer hover:opacity-80 transition-opacity"
                    style={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      color: "var(--color-text)",
                    }}
                  >
                    {isEditing ? "Cancel Edit" : "Edit Profile"}
                  </button>
                  <button
                    onClick={() => setSelectedEmployee(null)}
                    className="p-2 rounded-full cursor-pointer hover:bg-black/10 transition-colors"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div
                className="px-6 flex gap-6"
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <TabButton
                  active={activeTab === "overview"}
                  onClick={() => setActiveTab("overview")}
                  label="Overview"
                />
                <TabButton
                  active={activeTab === "attendance"}
                  onClick={() => setActiveTab("attendance")}
                  label="Attendance History"
                />
              </div>

              {/* Body */}
              <div
                className="flex-1 overflow-y-auto p-6"
                style={{ background: "var(--color-bg)" }}
              >
                {activeTab === "overview" ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Form / Info */}
                    <div
                      className="space-y-4 p-6 rounded-2xl shadow-sm h-fit"
                      style={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                      }}
                    >
                      <h3
                        className="font-semibold mb-4 flex items-center gap-2"
                        style={{ color: "var(--color-text)" }}
                      >
                        <Briefcase
                          size={18}
                          style={{ color: "var(--color-text-muted)" }}
                        />{" "}
                        Professional Details
                      </h3>
                      <InfoField
                        label="Department"
                        value={
                          isEditing
                            ? formData.department
                            : selectedEmployee.department
                        }
                        isEditing={isEditing}
                        onChange={(val) =>
                          setFormData((prev) => ({ ...prev, department: val }))
                        }
                      />
                      <InfoField
                        label="Designation"
                        value={
                          isEditing
                            ? formData.designation
                            : selectedEmployee.designation
                        }
                        isEditing={isEditing}
                        onChange={(val) =>
                          setFormData((prev) => ({ ...prev, designation: val }))
                        }
                      />
                      <InfoField
                        label="Joining Date"
                        value={
                          isEditing
                            ? formData.joining_date
                            : selectedEmployee.joining_date
                        }
                        isEditing={isEditing}
                        type="date"
                        onChange={(val) =>
                          setFormData((prev) => ({
                            ...prev,
                            joining_date: val,
                          }))
                        }
                      />
                    </div>

                    <div
                      className="space-y-4 p-6 rounded-2xl shadow-sm h-fit"
                      style={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                      }}
                    >
                      <h3
                        className="font-semibold mb-4 flex items-center gap-2"
                        style={{ color: "var(--color-text)" }}
                      >
                        <Phone
                          size={18}
                          style={{ color: "var(--color-text-muted)" }}
                        />{" "}
                        Contact Info
                      </h3>
                      <InfoField
                        label="Email"
                        value={
                          isEditing ? formData.email : selectedEmployee.email
                        }
                        isEditing={isEditing}
                        onChange={(val) =>
                          setFormData((prev) => ({ ...prev, email: val }))
                        }
                      />
                      <InfoField
                        label="Phone"
                        value={
                          isEditing ? formData.phone : selectedEmployee.phone
                        }
                        isEditing={isEditing}
                        onChange={(val) =>
                          setFormData((prev) => ({ ...prev, phone: val }))
                        }
                      />
                    </div>

                    {isEditing && (
                      <div className="col-span-full flex justify-end">
                        <button
                          onClick={handleUpdate}
                          className="px-6 py-2.5 rounded-xl text-white font-medium cursor-pointer hover:opacity-90 transition-opacity"
                          style={{
                            background: "#9D174D",
                            boxShadow: "0 4px 12px rgba(157,23,77,0.3)",
                          }}
                        >
                          Save Changes
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Attendance Stats */}
                    {attendanceStats && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <StatBox
                          label="Present Days"
                          value={attendanceStats.present}
                          color="#059669"
                        />
                        <StatBox
                          label="Absent"
                          value={attendanceStats.absent}
                          color="#E11D48"
                        />
                        <StatBox
                          label="Avg Hours"
                          value={`${attendanceStats.avgHours.toFixed(1)}h`}
                        />
                        <StatBox
                          label="Att. Rate"
                          value={`${attendanceStats.attendanceRate}%`}
                        />
                      </div>
                    )}

                    {/* Table */}
                    <div
                      className="rounded-xl overflow-hidden"
                      style={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                      }}
                    >
                      <div
                        className="p-4 flex justify-between items-center"
                        style={{
                          borderBottom: "1px solid var(--color-border)",
                        }}
                      >
                        <h4
                          className="font-semibold"
                          style={{ color: "var(--color-text)" }}
                        >
                          Records ({employeeAttendance.length})
                        </h4>
                        <button
                          onClick={() => setShowExportModal(true)}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-white transition-all cursor-pointer hover:opacity-90"
                          style={{
                            background:
                              "linear-gradient(135deg, #059669 0%, #047857 100%)",
                          }}
                        >
                          <Download size={14} /> Export
                        </button>
                      </div>

                      <div className="max-h-[300px] overflow-y-auto">
                        <table className="w-full text-sm">
                          <thead style={{ background: "var(--color-bg)" }}>
                            <tr>
                              <th
                                className="px-4 py-3 text-left font-medium"
                                style={{ color: "var(--color-text-muted)" }}
                              >
                                Date
                              </th>
                              <th
                                className="px-4 py-3 text-left font-medium"
                                style={{ color: "var(--color-text-muted)" }}
                              >
                                Status
                              </th>
                              <th
                                className="px-4 py-3 text-left font-medium"
                                style={{ color: "var(--color-text-muted)" }}
                              >
                                Check In
                              </th>
                              <th
                                className="px-4 py-3 text-left font-medium"
                                style={{ color: "var(--color-text-muted)" }}
                              >
                                Check Out
                              </th>
                              <th
                                className="px-4 py-3 text-left font-medium"
                                style={{ color: "var(--color-text-muted)" }}
                              >
                                Hours
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {attendanceLoading ? (
                              <tr>
                                <td
                                  colSpan="5"
                                  className="p-8 text-center"
                                  style={{ color: "var(--color-text-muted)" }}
                                >
                                  Loading records...
                                </td>
                              </tr>
                            ) : employeeAttendance.length === 0 ? (
                              <tr>
                                <td
                                  colSpan="5"
                                  className="p-8 text-center"
                                  style={{ color: "var(--color-text-muted)" }}
                                >
                                  No attendance history found.
                                </td>
                              </tr>
                            ) : (
                              employeeAttendance.map((row, index) => (
                                <tr
                                  key={row.id}
                                  style={{
                                    background:
                                      index % 2 === 0
                                        ? "transparent"
                                        : "var(--color-bg)",
                                    borderBottom:
                                      "1px solid var(--color-border)",
                                  }}
                                >
                                  <td
                                    className="px-4 py-3"
                                    style={{ color: "var(--color-text)" }}
                                  >
                                    {formatDate(row.date)}
                                  </td>
                                  <td className="px-4 py-3">
                                    <Badge status={row.status} />
                                  </td>
                                  <td
                                    className="px-4 py-3 font-mono"
                                    style={{ color: "var(--color-text-muted)" }}
                                  >
                                    {formatTime(row.first_seen)}
                                  </td>
                                  <td
                                    className="px-4 py-3 font-mono"
                                    style={{ color: "var(--color-text-muted)" }}
                                  >
                                    {formatTime(row.checkout_time)}
                                  </td>
                                  <td
                                    className="px-4 py-3 font-medium"
                                    style={{ color: "var(--color-text)" }}
                                  >
                                    {(row.total_hours || 0).toFixed(1)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Add Employee Modal */}
      <AnimatePresence>
        {showAddModal && (
          <Modal onClose={() => setShowAddModal(false)}>
            <form onSubmit={handleAddEmployee} className="max-w-2xl w-full">
              <div
                className="p-6 flex justify-between items-center"
                style={{ borderBottom: "1px solid var(--color-border)" }}
              >
                <h2
                  className="text-xl font-bold"
                  style={{ color: "var(--color-text)" }}
                >
                  Register New Employee
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="cursor-pointer hover:opacity-70 transition-opacity"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[70vh] overflow-y-auto">
                <div className="col-span-full">
                  <h3
                    className="text-sm font-semibold uppercase tracking-wider mb-4"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Core Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Employee ID *"
                      value={formData.employee_id}
                      onChange={(v) =>
                        setFormData({ ...formData, employee_id: v })
                      }
                      required
                    />
                    <Input
                      label="Full Name *"
                      value={formData.name}
                      onChange={(v) => setFormData({ ...formData, name: v })}
                      required
                    />
                    <Input
                      label="Email"
                      type="email"
                      value={formData.email}
                      onChange={(v) => setFormData({ ...formData, email: v })}
                    />
                    <Input
                      label="Phone"
                      value={formData.phone}
                      onChange={(v) => setFormData({ ...formData, phone: v })}
                    />
                  </div>
                </div>

                <div className="col-span-full">
                  <h3
                    className="text-sm font-semibold uppercase tracking-wider mb-4 mt-2"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Position
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Department"
                      value={formData.department}
                      onChange={(v) =>
                        setFormData({ ...formData, department: v })
                      }
                    />
                    <Input
                      label="Designation"
                      value={formData.designation}
                      onChange={(v) =>
                        setFormData({ ...formData, designation: v })
                      }
                    />
                    <div className="md:col-span-2">
                      <label
                        className="block text-sm font-medium mb-1"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        Joining Date *
                      </label>
                      <DatePicker
                        value={formData.joining_date}
                        onChange={(d) =>
                          setFormData({ ...formData, joining_date: d })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="col-span-full">
                  <h3
                    className="text-sm font-semibold uppercase tracking-wider mb-4 mt-2"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    Face Recognition Setup
                  </h3>
                  <div
                    className="p-4 rounded-xl mb-4"
                    style={{
                      background: "rgba(14,165,233,0.1)",
                      border: "1px solid rgba(14,165,233,0.2)",
                    }}
                  >
                    <p className="text-sm" style={{ color: "#0284C7" }}>
                      <Camera size={16} className="inline mr-2" />
                      Please upload <strong>5 clear photos</strong> of the
                      employee for AI training.
                    </p>
                  </div>

                  <div className="grid grid-cols-5 gap-3">
                    {photoPreviews.map((src, i) => (
                      <div
                        key={i}
                        className="relative aspect-square rounded-lg overflow-hidden group"
                        style={{ border: "1px solid var(--color-border)" }}
                      >
                        <img src={src} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPhotos((p) =>
                              p.filter((_, idx) => idx !== i),
                            );
                            setPhotoPreviews((p) =>
                              p.filter((_, idx) => idx !== i),
                            );
                          }}
                          className="absolute top-1 right-1 text-white p-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          style={{ background: "#E11D48" }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                    {photoPreviews.length < 5 && (
                      <label
                        className="aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors"
                        style={{ borderColor: "var(--color-border)" }}
                      >
                        <Plus
                          size={24}
                          style={{ color: "var(--color-text-muted)" }}
                        />
                        <span
                          className="text-xs mt-1"
                          style={{ color: "var(--color-text-muted)" }}
                        >
                          Add
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={handlePhotoSelection}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              <div
                className="p-6 flex justify-end gap-3"
                style={{
                  borderTop: "1px solid var(--color-border)",
                  background: "var(--color-bg)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl font-medium cursor-pointer hover:opacity-80 transition-opacity"
                  style={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    color: "var(--color-text)",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer hover:opacity-90 transition-opacity"
                  style={{
                    background: "#9D174D",
                    boxShadow: "0 4px 12px rgba(157,23,77,0.3)",
                  }}
                  disabled={selectedPhotos.length !== 5}
                >
                  Create Profile
                </button>
              </div>
            </form>
          </Modal>
        )}
      </AnimatePresence>

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && selectedEmployee && (
          <Modal onClose={() => setShowUploadModal(false)}>
            <div
              className="p-8 max-w-sm w-full text-center"
              style={{ background: "var(--color-bg)" }}
            >
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ background: "rgba(157,23,77,0.1)", color: "#9D174D" }}
              >
                <Upload size={32} />
              </div>
              <h3
                className="text-lg font-bold mb-2"
                style={{ color: "var(--color-text)" }}
              >
                Update Photo
              </h3>
              <p
                className="text-sm mb-6"
                style={{ color: "var(--color-text-muted)" }}
              >
                Upload a new face reference for {selectedEmployee.name}
              </p>
              <input
                type="file"
                accept="image/*"
                id="single-upload"
                className="hidden"
                onChange={async (e) => {
                  if (e.target.files[0]) {
                    const fd = new FormData();
                    fd.append("file", e.target.files[0]);
                    try {
                      await api.uploadEmployeePhoto(
                        selectedEmployee.employee_id,
                        fd,
                      );
                      showMessage("success", "Photo updated");
                      setShowUploadModal(false);
                    } catch (err) {
                      showMessage("error", "Upload failed");
                    }
                  }
                }}
              />
              <label
                htmlFor="single-upload"
                className="w-full block cursor-pointer py-2.5 rounded-xl text-white font-medium"
                style={{
                  background: "#9D174D",
                  boxShadow: "0 4px 12px rgba(157,23,77,0.3)",
                }}
              >
                Select Image
              </label>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Employee Export Modal */}
      {selectedEmployee && (
        <ExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          onExport={async (format) => {
            const monthYear = new Date().toISOString().slice(0, 7);
            // Format: 'full' = complete profile + attendance, 'attendance' = just records
            await exportEmployeeAttendance(
              selectedEmployee.employee_id,
              selectedEmployee.name,
              monthYear,
              format,
            );
          }}
          type="employees"
          data={{
            totalRecords: employeeAttendance.length,
            employees: 1,
            dateRange: `${selectedEmployee.name}'s Records`,
          }}
        />
      )}
    </motion.div>
  );
}

// --- Sub-Components ---

const EmployeeCard = ({ employee, onClick, onDelete, onPhotoClick }) => (
  <motion.div
    layout
    variants={cardVariants}
    whileHover={{ y: -4, transition: { duration: 0.2 } }}
    className="group rounded-2xl p-5 shadow-sm hover:shadow-xl transition-all cursor-pointer relative overflow-hidden"
    style={{
      background: "var(--color-card)",
      border: "1px solid var(--color-border)",
    }}
    onClick={onClick}
  >
    <div
      className="absolute top-0 right-0 w-24 h-24 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"
      style={{ background: "rgba(157,23,77,0.1)" }}
    />

    <div className="flex items-start justify-between mb-4 relative z-10">
      <Avatar name={employee.name} size="md" />
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onPhotoClick}
          className="p-2 rounded-lg cursor-pointer hover:opacity-70 transition-opacity"
          style={{
            background: "var(--color-bg)",
            color: "var(--color-text-muted)",
          }}
        >
          <Camera size={14} />
        </button>
        <button
          onClick={onDelete}
          className="p-2 rounded-lg cursor-pointer hover:opacity-70 transition-opacity"
          style={{ background: "var(--color-bg)", color: "#E11D48" }}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>

    <div className="relative z-10">
      <h3
        className="font-bold text-lg truncate"
        style={{ color: "var(--color-text)" }}
      >
        {employee.name}
      </h3>
      <p className="text-sm font-medium mb-1" style={{ color: "#9D174D" }}>
        {employee.designation || "Employee"}
      </p>

      <div className="mt-4 space-y-2">
        <div
          className="flex items-center gap-2 text-xs"
          style={{ color: "var(--color-text-muted)" }}
        >
          <Briefcase size={12} /> {employee.department || "General"}
        </div>
        <div
          className="flex items-center gap-2 text-xs"
          style={{ color: "var(--color-text-muted)" }}
        >
          <Mail size={12} /> {employee.email || "No email"}
        </div>
      </div>

      <div
        className="mt-4 pt-3 flex justify-between items-center"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <span
          className="text-xs font-mono"
          style={{ color: "var(--color-text-muted)" }}
        >
          {employee.employee_id}
        </span>
        <ChevronRight
          size={16}
          className="group-hover:translate-x-1 transition-all"
          style={{ color: "var(--color-text-muted)" }}
        />
      </div>
    </div>
  </motion.div>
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
      variants={modalVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="rounded-3xl shadow-2xl overflow-hidden w-full max-w-fit"
      style={{ background: "var(--color-bg)" }}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </motion.div>
  </motion.div>
);

const Avatar = ({ name, size }) => {
  const s = size === "lg" ? "w-16 h-16 text-2xl" : "w-12 h-12 text-lg";
  return (
    <div
      className={`${s} rounded-2xl text-white flex items-center justify-center font-bold shadow-lg`}
      style={{
        background: "#9D174D",
        boxShadow: "0 4px 12px rgba(157,23,77,0.3)",
      }}
    >
      {name?.charAt(0) || "?"}
    </div>
  );
};

const StatItem = ({ icon: Icon, label, value, color }) => (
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
      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
        {label}
      </p>
    </div>
  </div>
);

const TabButton = ({ active, onClick, label }) => (
  <button
    onClick={onClick}
    className="pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer"
    style={{
      borderColor: active ? "#9D174D" : "transparent",
      color: active ? "#9D174D" : "var(--color-text-muted)",
    }}
  >
    {label}
  </button>
);

const Badge = ({ status }) => {
  const styles = {
    present: {
      bg: "rgba(5,150,105,0.1)",
      color: "#059669",
      border: "rgba(5,150,105,0.2)",
    },
    late: {
      bg: "rgba(217,119,6,0.1)",
      color: "#D97706",
      border: "rgba(217,119,6,0.2)",
    },
    absent: {
      bg: "rgba(225,29,72,0.1)",
      color: "#E11D48",
      border: "rgba(225,29,72,0.2)",
    },
  };
  const s = styles[status] || styles.absent;
  return (
    <span
      className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide"
      style={{
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
      }}
    >
      {status}
    </span>
  );
};

const StatBox = ({ label, value, color }) => (
  <div
    className="p-4 rounded-xl text-center"
    style={{
      background: "var(--color-card)",
      border: "1px solid var(--color-border)",
    }}
  >
    <div
      className="text-xl font-bold"
      style={{ color: color || "var(--color-text)" }}
    >
      {value}
    </div>
    <div
      className="text-xs uppercase tracking-wide mt-1"
      style={{ color: "var(--color-text-muted)" }}
    >
      {label}
    </div>
  </div>
);

const Input = ({ label, type = "text", value, onChange, required }) => (
  <div>
    <label
      className="block text-sm font-medium mb-1"
      style={{ color: "var(--color-text-secondary)" }}
    >
      {label}
    </label>
    <input
      type={type}
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      className="w-full px-4 py-2.5 rounded-xl outline-none transition-all"
      style={{
        background: "var(--color-card)",
        border: "1px solid var(--color-border)",
        color: "var(--color-text)",
      }}
    />
  </div>
);

const InfoField = ({ label, value, isEditing, onChange, type = "text" }) => (
  <div>
    <label
      className="text-xs uppercase tracking-wider"
      style={{ color: "var(--color-text-muted)" }}
    >
      {label}
    </label>
    {isEditing ? (
      <input
        type={type}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full mt-1 p-2 rounded-lg text-sm"
        style={{
          background: "var(--color-bg)",
          border: "1px solid var(--color-border)",
          color: "var(--color-text)",
        }}
      />
    ) : (
      <div
        className="font-medium mt-0.5"
        style={{ color: "var(--color-text)" }}
      >
        {value || "—"}
      </div>
    )}
  </div>
);

const EmployeesSkeleton = () => (
  <div className="animate-pulse space-y-8 max-w-7xl mx-auto">
    <div
      className="h-10 w-48 rounded-lg"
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
          className="h-64 rounded-2xl"
          style={{ background: "var(--color-card)" }}
        ></div>
      ))}
    </div>
  </div>
);

// Helpers
const formatDate = (d) => {
  try {
    return new Date(d).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return d;
  }
};

const formatTime = (d) => {
  try {
    return new Date(d).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

export default Employees;
