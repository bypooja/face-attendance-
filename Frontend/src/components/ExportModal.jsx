/**
 * ExportModal.jsx - Premium Excel Export Modal Component
 *
 * Beautiful modal for exporting data to Excel with options.
 * Features:
 * - Multiple export format options
 * - Date range selection
 * - Export preview
 * - Progress indicator
 * - Animated UI
 */

import { useState } from "react";
import {
  X,
  FileSpreadsheet,
  Download,
  Calendar,
  Users,
  Clock,
  AlertCircle,
  CheckCircle,
  Loader2,
  FileText,
  BarChart3,
} from "lucide-react";

/**
 * ExportModal Component
 *
 * @param {boolean} isOpen - Whether modal is visible
 * @param {function} onClose - Close handler
 * @param {function} onExport - Export handler (receives export options)
 * @param {string} type - Type of export ('attendance', 'alerts', 'employees')
 * @param {object} data - Data summary for preview
 */
export default function ExportModal({
  isOpen,
  onClose,
  onExport,
  type = "attendance",
  data = {},
}) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState("full");

  if (!isOpen) return null;

  // Export format options based on type
  const formatOptions = {
    attendance: [
      {
        id: "full",
        label: "Full Report",
        icon: FileSpreadsheet,
        desc: "Dashboard + Attendance + Summary + Late Report",
      },
      {
        id: "summary",
        label: "Summary Only",
        icon: BarChart3,
        desc: "Employee statistics and overview",
      },
      {
        id: "daily",
        label: "Daily Details",
        icon: Calendar,
        desc: "Day-by-day attendance records",
      },
    ],
    alerts: [
      {
        id: "full",
        label: "Full Report",
        icon: FileSpreadsheet,
        desc: "Summary + All Alerts Details",
      },
      {
        id: "unresolved",
        label: "Unresolved Only",
        icon: AlertCircle,
        desc: "Only pending alerts",
      },
    ],
    employees: [
      {
        id: "full",
        label: "Complete Profile",
        icon: Users,
        desc: "Profile + Attendance History",
      },
      {
        id: "attendance",
        label: "Attendance Only",
        icon: Calendar,
        desc: "Just attendance records",
      },
    ],
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportSuccess(false);

    try {
      await onExport(selectedFormat);
      setExportSuccess(true);
      setTimeout(() => {
        onClose();
        setExportSuccess(false);
      }, 1500);
    } catch (error) {
      console.error("Export failed:", error);
    } finally {
      setIsExporting(false);
    }
  };

  const titles = {
    attendance: "Export Attendance Report",
    alerts: "Export Alerts Report",
    employees: "Export Employee Data",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        backdropFilter: "blur(4px)",
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-fade-in"
        style={{
          backgroundColor: "var(--color-bg)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Premium gradient that works in both light and dark mode */}
        <div
          className="px-6 py-5 flex items-center justify-between relative overflow-hidden"
          style={{
            background:
              "linear-gradient(135deg, #9D174D 0%, #BE185D 50%, #DB2777 100%)",
            boxShadow: "0 4px 20px rgba(157, 23, 77, 0.3)",
          }}
        >
          {/* Decorative background pattern */}
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}
          />

          <div className="flex items-center gap-4 relative z-10">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: "rgba(255, 255, 255, 0.2)",
                backdropFilter: "blur(10px)",
              }}
            >
              <FileSpreadsheet size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                {titles[type]}
              </h2>
              <p className="text-sm text-white/80 mt-0.5">
                Export to Excel (.xlsx)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 rounded-xl hover:bg-white/20 transition-all duration-200 cursor-pointer relative z-10"
            style={{ backdropFilter: "blur(10px)" }}
          >
            <X size={22} className="text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Data Preview */}
          {data && (
            <div
              className="rounded-xl p-4 grid grid-cols-3 gap-4"
              style={{ backgroundColor: "var(--color-card)" }}
            >
              <div className="text-center">
                <div
                  className="text-2xl font-bold"
                  style={{ color: "var(--color-primary)" }}
                >
                  {data.totalRecords || 0}
                </div>
                <div
                  className="text-xs mt-1"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  Total Records
                </div>
              </div>
              <div className="text-center">
                <div
                  className="text-2xl font-bold"
                  style={{ color: "#059669" }}
                >
                  {data.employees || 0}
                </div>
                <div
                  className="text-xs mt-1"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  Employees
                </div>
              </div>
              <div className="text-center">
                <div
                  className="text-2xl font-bold"
                  style={{ color: "#D97706" }}
                >
                  {data.dateRange || "-"}
                </div>
                <div
                  className="text-xs mt-1"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  Date Range
                </div>
              </div>
            </div>
          )}

          {/* Format Selection */}
          <div>
            <label
              className="block text-sm font-medium mb-3"
              style={{ color: "var(--color-text)" }}
            >
              Export Format
            </label>
            <div className="space-y-2">
              {formatOptions[type]?.map((option) => (
                <label
                  key={option.id}
                  className={`
                    flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all duration-200
                    ${
                      selectedFormat === option.id
                        ? "ring-2 ring-primary-500"
                        : "hover:bg-opacity-80"
                    }
                  `}
                  style={{
                    backgroundColor:
                      selectedFormat === option.id
                        ? "rgba(157, 23, 77, 0.1)"
                        : "var(--color-card)",
                    border: "1px solid var(--color-border)",
                  }}
                >
                  <input
                    type="radio"
                    name="exportFormat"
                    value={option.id}
                    checked={selectedFormat === option.id}
                    onChange={() => setSelectedFormat(option.id)}
                    className="sr-only"
                  />
                  <div
                    className={`
                      w-10 h-10 rounded-lg flex items-center justify-center shrink-0
                      ${selectedFormat === option.id ? "bg-primary-500 text-white" : ""}
                    `}
                    style={{
                      backgroundColor:
                        selectedFormat === option.id
                          ? "var(--color-primary)"
                          : "var(--color-card-hover)",
                      color:
                        selectedFormat === option.id
                          ? "white"
                          : "var(--color-text-muted)",
                    }}
                  >
                    <option.icon size={20} />
                  </div>
                  <div className="flex-1">
                    <div
                      className="font-medium"
                      style={{ color: "var(--color-text)" }}
                    >
                      {option.label}
                    </div>
                    <div
                      className="text-sm"
                      style={{ color: "var(--color-text-muted)" }}
                    >
                      {option.desc}
                    </div>
                  </div>
                  <div
                    className={`
                      w-5 h-5 rounded-full border-2 flex items-center justify-center
                    `}
                    style={{
                      borderColor:
                        selectedFormat === option.id
                          ? "var(--color-primary)"
                          : "var(--color-border)",
                    }}
                  >
                    {selectedFormat === option.id && (
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: "var(--color-primary)" }}
                      />
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* File Info */}
          <div
            className="flex items-center gap-3 p-3 rounded-lg text-sm"
            style={{
              backgroundColor: "rgba(6, 182, 212, 0.1)",
              border: "1px solid rgba(6, 182, 212, 0.2)",
              color: "#0891B2",
            }}
          >
            <FileText size={18} />
            <span>
              File will include styled headers, frozen columns, and summary
              statistics
            </span>
          </div>
        </div>

        {/* Footer */}
        <div
          className="px-6 py-4 flex items-center justify-end gap-3"
          style={{
            backgroundColor: "var(--color-card)",
            borderTop: "1px solid var(--color-border)",
          }}
        >
          <button
            onClick={onClose}
            disabled={isExporting}
            className="px-5 py-2.5 rounded-xl font-medium transition-all duration-200 cursor-pointer hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              color: "var(--color-text-secondary)",
              border: "1px solid var(--color-border)",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className={`
              px-5 py-2.5 rounded-xl font-medium flex items-center gap-2 transition-all duration-200 cursor-pointer
              ${isExporting ? "opacity-70 cursor-not-allowed" : "hover:shadow-lg"}
              ${exportSuccess ? "bg-green-500" : ""}
            `}
            style={{
              background: exportSuccess
                ? "#059669"
                : "linear-gradient(135deg, var(--color-primary) 0%, #831843 100%)",
              color: "white",
              boxShadow: "0 4px 15px rgba(157, 23, 77, 0.3)",
            }}
          >
            {isExporting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Exporting...
              </>
            ) : exportSuccess ? (
              <>
                <CheckCircle size={18} />
                Downloaded!
              </>
            ) : (
              <>
                <Download size={18} />
                Export Excel
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * ExportButton Component
 *
 * Standalone premium export button with icon
 */
export function ExportButton({
  onClick,
  disabled,
  label = "Export",
  className = "",
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium
        transition-all duration-200 hover:shadow-lg disabled:opacity-50
        disabled:cursor-not-allowed cursor-pointer ${className}
      `}
      style={{
        background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
        color: "white",
        boxShadow: "0 4px 15px rgba(5, 150, 105, 0.3)",
      }}
    >
      <FileSpreadsheet size={18} />
      {label}
    </button>
  );
}
