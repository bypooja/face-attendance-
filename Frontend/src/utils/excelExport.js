/**
 * excelExport.js - Premium Excel Export Utilities
 * 
 * Creates beautifully formatted Excel exports with:
 * - Professional cell styling with brand colors
 * - Proper alignment (center, vertical center)
 * - Frozen columns and rows for navigation
 * - Summary sheets with statistics
 * - Conditional formatting for status indicators
 * - Check-in and Check-out in separate columns
 * 
 * Uses xlsx-js-style for full styling support
 * @module utils/excelExport
 */

import XLSX from 'xlsx-js-style';
import api from '../services/api';

// ============================================
// BRAND COLOR PALETTE
// ============================================
const COLORS = {
  // Primary Brand Colors
  primary: 'C2185B',       // Deep Pink
  primaryDark: '880E4F',   // Darker Pink
  primaryLight: 'FCE4EC',  // Light Pink

  // Status Colors
  success: '2E7D32',       // Green
  successLight: 'E8F5E9',
  successBg: 'C8E6C9',

  // ... (rest of colors)
  warning: 'F57C00',       // Orange
  warningLight: 'FFF3E0',
  warningBg: 'FFE0B2',

  danger: 'C62828',        // Red
  dangerLight: 'FFEBEE',
  dangerBg: 'FFCDD2',

  info: '0277BD',          // Blue
  infoLight: 'E1F5FE',
  infoBg: 'B3E5FC',

  // Neutral Colors
  headerBg: '1A237E',      // Dark Blue
  headerText: 'FFFFFF',    // White
  subHeaderBg: '3949AB',   // Lighter Blue

  dark: '212121',          // Almost Black
  gray: '757575',          // Gray
  lightGray: 'F5F5F5',     // Light Gray
  border: 'E0E0E0',        // Border Gray
  white: 'FFFFFF',

  // Row Colors (Zebra)
  rowEven: 'FFFFFF',
  rowOdd: 'FAFAFA',
};

// ============================================
// CELL STYLE PRESETS
// ============================================
const STYLES = {
  // Title Styles
  title: {
    font: { bold: true, sz: 18, color: { rgb: COLORS.headerText } },
    fill: { fgColor: { rgb: COLORS.headerBg } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.headerBg)
  },

  subtitle: {
    font: { bold: true, sz: 12, color: { rgb: COLORS.headerText } },
    fill: { fgColor: { rgb: COLORS.subHeaderBg } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.subHeaderBg)
  },

  // Header Styles
  header: {
    font: { bold: true, sz: 11, color: { rgb: COLORS.headerText } },
    fill: { fgColor: { rgb: COLORS.primary } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: borderAll(COLORS.primaryDark)
  },

  headerSecondary: {
    font: { bold: true, sz: 10, color: { rgb: COLORS.white } },
    fill: { fgColor: { rgb: COLORS.gray } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.gray)
  },

  // Data Cell Styles
  cellCenter: {
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  cellLeft: {
    alignment: { horizontal: 'left', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  cellRight: {
    alignment: { horizontal: 'right', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  // Status Badge Styles
  statusPresent: {
    font: { bold: true, sz: 10, color: { rgb: COLORS.success } },
    fill: { fgColor: { rgb: COLORS.successBg } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.success)
  },

  statusLate: {
    font: { bold: true, sz: 10, color: { rgb: COLORS.warning } },
    fill: { fgColor: { rgb: COLORS.warningBg } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.warning)
  },

  statusAbsent: {
    font: { bold: true, sz: 10, color: { rgb: COLORS.danger } },
    fill: { fgColor: { rgb: COLORS.dangerBg } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.danger)
  },

  statusWeekend: {
    font: { sz: 10, color: { rgb: COLORS.gray } },
    fill: { fgColor: { rgb: COLORS.lightGray } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  // Metric Styles
  metricLabel: {
    font: { bold: true, sz: 11, color: { rgb: COLORS.dark } },
    fill: { fgColor: { rgb: COLORS.lightGray } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  metricValue: {
    font: { bold: true, sz: 14, color: { rgb: COLORS.primary } },
    fill: { fgColor: { rgb: COLORS.primaryLight } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.primary)
  },

  // Summary Row
  totalRow: {
    font: { bold: true, sz: 11, color: { rgb: COLORS.white } },
    fill: { fgColor: { rgb: COLORS.dark } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.dark)
  },

  // Employee Name
  employeeName: {
    font: { bold: true, sz: 11, color: { rgb: COLORS.dark } },
    alignment: { horizontal: 'left', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  employeeId: {
    font: { sz: 10, color: { rgb: COLORS.gray } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  // Time Cells
  timeIn: {
    font: { sz: 10, color: { rgb: COLORS.success } },
    fill: { fgColor: { rgb: COLORS.successLight } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  timeOut: {
    font: { sz: 10, color: { rgb: COLORS.info } },
    fill: { fgColor: { rgb: COLORS.infoLight } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  // Hours
  hours: {
    font: { bold: true, sz: 11, color: { rgb: COLORS.dark } },
    fill: { fgColor: { rgb: COLORS.white } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  hoursGood: {
    font: { bold: true, sz: 11, color: { rgb: COLORS.success } },
    fill: { fgColor: { rgb: COLORS.successLight } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.border)
  },

  hoursLow: {
    font: { bold: true, sz: 11, color: { rgb: COLORS.danger } },
    fill: { fgColor: { rgb: COLORS.dangerLight } },
    alignment: { horizontal: 'center', vertical: 'center' },
    border: borderAll(COLORS.border)
  }
};

// Helper: Create border object
function borderAll(color) {
  const style = { style: 'thin', color: { rgb: color || COLORS.border } };
  return { top: style, bottom: style, left: style, right: style };
}

// ============================================
// MAIN ATTENDANCE EXPORT
// ============================================

/**
 * Export attendance data to Excel with different format options
 * @param {string} monthYear - Month in 'YYYY-MM' format
 * @param {string} format - Export format: 'full', 'summary', or 'daily'
 */
export async function exportAttendanceToExcel(monthYear, format = 'full') {
  try {
    const [year, month] = monthYear.split('-');
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    // Fetch employees first
    console.log(`[Export] Fetching for range: ${formatDateToYYYYMMDD(startDate)} to ${formatDateToYYYYMMDD(endDate)}`);
    const employees = await api.getEmployees();
    console.log(`[Export] Received ${employees?.length || 0} employees`);

    // Fetch attendance data date-by-date (workaround for range API)
    // Generate all dates in the month
    const dates = [];
    const current = new Date(startDate);
    while (current <= endDate) {
      dates.push(formatDateToYYYYMMDD(new Date(current)));
      current.setDate(current.getDate() + 1);
    }

    // Fetch attendance for each date in parallel (batch of 7 days at a time to avoid overload)
    const attendanceData = [];
    const batchSize = 7;
    for (let i = 0; i < dates.length; i += batchSize) {
      const batch = dates.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(date => api.getAttendanceByDate(date).catch(() => []))
      );
      // Flatten and add date to each record
      batchResults.forEach((records, idx) => {
        if (Array.isArray(records)) {
          records.forEach(record => {
            attendanceData.push({
              ...record,
              date: record.date || batch[idx]
            });
          });
        }
      });
    }

    console.log(`[Export] Received ${attendanceData?.length || 0} attendance records`);
    
    if (attendanceData && attendanceData.length > 0) {
      console.log(`[Export] Sample Record:`, attendanceData[0]);
    }

    // Create workbook
    const wb = XLSX.utils.book_new();
    const monthName = startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    // Different sheets based on format
    switch (format) {
      case 'summary':
        // Summary Only - Employee statistics and overview
        {
          const dashboardSheet = createDashboardSheet(attendanceData, employees, startDate, endDate);
          XLSX.utils.book_append_sheet(wb, dashboardSheet, 'Dashboard');

          const summarySheet = createEmployeeSummarySheetStyled(attendanceData, employees, startDate, endDate);
          XLSX.utils.book_append_sheet(wb, summarySheet, 'Employee Summary');

          XLSX.writeFile(wb, `Attendance_Summary_${monthName.replace(' ', '_')}.xlsx`);
        }
        break;

      case 'daily':
        // Daily Details - Day-by-day attendance records with check-in/check-out
        {
          const dailySheet = createDailyRecordsSheet(attendanceData, employees, startDate, endDate);
          XLSX.utils.book_append_sheet(wb, dailySheet, 'Daily Records');

          const calendarSheet = createAttendanceCalendarSheet(attendanceData, employees, startDate, endDate);
          XLSX.utils.book_append_sheet(wb, calendarSheet, 'Calendar View');

          XLSX.writeFile(wb, `Attendance_Daily_${monthName.replace(' ', '_')}.xlsx`);
        }
        break;

      case 'full':
      default:
        // Full Report - All sheets
        {
          const dashboardSheet = createDashboardSheet(attendanceData, employees, startDate, endDate);
          XLSX.utils.book_append_sheet(wb, dashboardSheet, 'Dashboard');

          const attendanceSheet = createAttendanceCalendarSheet(attendanceData, employees, startDate, endDate);
          XLSX.utils.book_append_sheet(wb, attendanceSheet, 'Attendance Calendar');

          const dailySheet = createDailyRecordsSheet(attendanceData, employees, startDate, endDate);
          XLSX.utils.book_append_sheet(wb, dailySheet, 'Daily Records');

          const summarySheet = createEmployeeSummarySheetStyled(attendanceData, employees, startDate, endDate);
          XLSX.utils.book_append_sheet(wb, summarySheet, 'Employee Summary');

          const lateSheet = createLateArrivalsSheetStyled(attendanceData);
          XLSX.utils.book_append_sheet(wb, lateSheet, 'Late Arrivals');

          XLSX.writeFile(wb, `Attendance_Full_Report_${monthName.replace(' ', '_')}.xlsx`);
        }
        break;
    }

    return true;
  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
}

// ============================================
// DASHBOARD SHEET (Styled)
// ============================================

function createDashboardSheet(data, employees, startDate, endDate) {
  const monthName = startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
  const stats = calculateStats(data, employees.length, totalDays);

  const rows = [];

  // Title Row
  rows.push([{ v: `ATTENDANCE DASHBOARD - ${monthName.toUpperCase()}`, s: STYLES.title }]);
  rows.push([{ v: `Generated: ${new Date().toLocaleString()}`, s: STYLES.subtitle }]);
  rows.push(['']);

  // Key Metrics Section
  rows.push([{ v: 'KEY METRICS', s: STYLES.header }, '', '', '']);
  rows.push(['']);

  // Metrics Grid
  rows.push([
    { v: 'Total Employees', s: STYLES.metricLabel },
    { v: employees.length, s: STYLES.metricValue },
    { v: 'Working Days', s: STYLES.metricLabel },
    { v: totalDays, s: STYLES.metricValue }
  ]);
  rows.push([
    { v: 'Total Records', s: STYLES.metricLabel },
    { v: data.length, s: STYLES.metricValue },
    { v: 'Attendance Rate', s: STYLES.metricLabel },
    { v: `${stats.presentPct}%`, s: STYLES.metricValue }
  ]);
  rows.push(['']);

  // Attendance Summary Section
  rows.push([{ v: 'ATTENDANCE BREAKDOWN', s: STYLES.header }, '', '', '']);
  rows.push(['']);

  rows.push([
    { v: 'Status', s: STYLES.headerSecondary },
    { v: 'Count', s: STYLES.headerSecondary },
    { v: 'Percentage', s: STYLES.headerSecondary },
    { v: 'Trend', s: STYLES.headerSecondary }
  ]);

  rows.push([
    { v: '✓ PRESENT', s: STYLES.statusPresent },
    { v: stats.present, s: STYLES.cellCenter },
    { v: `${stats.presentPct}%`, s: { ...STYLES.cellCenter, font: { bold: true, color: { rgb: COLORS.success } } } },
    { v: stats.presentPct >= 80 ? '↑ Good' : '↓ Needs Attention', s: STYLES.cellCenter }
  ]);

  rows.push([
    { v: 'L LATE', s: STYLES.statusLate },
    { v: stats.late, s: STYLES.cellCenter },
    { v: `${stats.latePct}%`, s: { ...STYLES.cellCenter, font: { bold: true, color: { rgb: COLORS.warning } } } },
    { v: stats.latePct <= 10 ? '↑ Acceptable' : '↓ High', s: STYLES.cellCenter }
  ]);

  rows.push([
    { v: '✗ ABSENT', s: STYLES.statusAbsent },
    { v: stats.absent, s: STYLES.cellCenter },
    { v: `${stats.absentPct}%`, s: { ...STYLES.cellCenter, font: { bold: true, color: { rgb: COLORS.danger } } } },
    { v: stats.absentPct <= 5 ? '↑ Low' : '↓ High', s: STYLES.cellCenter }
  ]);
  rows.push(['']);

  // Hours Summary Section
  rows.push([{ v: 'HOURS SUMMARY', s: STYLES.header }, '', '', '']);
  rows.push(['']);

  rows.push([
    { v: 'Total Hours Logged', s: STYLES.metricLabel },
    { v: `${stats.totalHours.toFixed(1)}h`, s: STYLES.metricValue },
    { v: 'Avg Hours/Day', s: STYLES.metricLabel },
    { v: `${stats.avgHoursPerDay.toFixed(1)}h`, s: STYLES.metricValue }
  ]);
  rows.push([
    { v: 'Avg Hours/Employee', s: STYLES.metricLabel },
    { v: `${stats.avgHoursPerEmployee.toFixed(1)}h`, s: STYLES.metricValue },
    { v: 'On-Time Rate', s: STYLES.metricLabel },
    { v: `${stats.onTimeRate}%`, s: STYLES.metricValue }
  ]);
  rows.push(['']);

  // Punctuality Section
  rows.push([{ v: 'PUNCTUALITY REPORT', s: STYLES.header }, '', '', '']);
  rows.push(['']);

  rows.push([
    { v: 'Total Late Instances', s: STYLES.metricLabel },
    { v: stats.lateCount, s: stats.lateCount > 10 ? { ...STYLES.metricValue, font: { bold: true, color: { rgb: COLORS.danger } } } : STYLES.metricValue },
    { v: 'Avg Late Time', s: STYLES.metricLabel },
    { v: `${stats.avgLateMinutes} min`, s: STYLES.metricValue }
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Set column widths
  ws['!cols'] = [
    { wch: 22 },
    { wch: 18 },
    { wch: 22 },
    { wch: 18 }
  ];

  // Row heights
  ws['!rows'] = [
    { hpt: 35 }, // Title
    { hpt: 25 }, // Subtitle
  ];

  // Merge cells for title
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } }, // Title
    { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } }, // Subtitle
    { s: { r: 3, c: 0 }, e: { r: 3, c: 3 } }, // Key Metrics header
    { s: { r: 8, c: 0 }, e: { r: 8, c: 3 } }, // Attendance header
    { s: { r: 15, c: 0 }, e: { r: 15, c: 3 } }, // Hours header
    { s: { r: 20, c: 0 }, e: { r: 20, c: 3 } }, // Punctuality header
  ];

  return ws;
}

// ============================================
// ATTENDANCE CALENDAR SHEET
// ============================================

function createAttendanceCalendarSheet(data, employees, startDate, endDate) {
  // Generate dates
  const dates = [];
  const current = new Date(startDate);
  while (current <= endDate) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  const rows = [];

  // Title Row
  const titleRow = [{ v: 'MONTHLY ATTENDANCE CALENDAR', s: STYLES.title }];
  for (let i = 0; i < dates.length + 5; i++) titleRow.push({ v: '', s: STYLES.title });
  rows.push(titleRow);

  // Subtitle Row
  const subtitleRow = [{ v: startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), s: STYLES.subtitle }];
  for (let i = 0; i < dates.length + 5; i++) subtitleRow.push({ v: '', s: STYLES.subtitle });
  rows.push(subtitleRow);

  rows.push([]); // Empty row

  // Header Row - Employee Info + Dates + Summary
  const headerRow = [
    { v: 'EMPLOYEE NAME', s: STYLES.header },
    { v: 'ID', s: STYLES.header }
  ];

  dates.forEach(d => {
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    headerRow.push({
      v: d.getDate().toString(),
      s: isWeekend ? { ...STYLES.headerSecondary, fill: { fgColor: { rgb: COLORS.gray } } } : STYLES.header
    });
  });

  headerRow.push(
    { v: 'P', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.success } } } },
    { v: 'L', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.warning } } } },
    { v: 'A', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.danger } } } },
    { v: 'HRS', s: STYLES.header }
  );
  rows.push(headerRow);

  // Day Name Row
  const dayRow = [
    { v: '', s: STYLES.headerSecondary },
    { v: '', s: STYLES.headerSecondary }
  ];
  dates.forEach(d => {
    const dayName = d.toLocaleDateString('en-US', { weekday: 'narrow' });
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    dayRow.push({
      v: dayName,
      s: isWeekend ? STYLES.statusWeekend : STYLES.headerSecondary
    });
  });
  dayRow.push(
    { v: '', s: STYLES.headerSecondary },
    { v: '', s: STYLES.headerSecondary },
    { v: '', s: STYLES.headerSecondary },
    { v: '', s: STYLES.headerSecondary }
  );
  rows.push(dayRow);

  // Build attendance map
  const attendanceMap = {};
  data.forEach(record => {
    const key = `${normalizeEmpId(record.employee_id)}_${record.date}`;
    attendanceMap[key] = record;
  });

  // Employee Rows
  employees.sort((a, b) => (a.name || '').localeCompare(b.name || '')).forEach((emp, empIdx) => {
    const isOddRow = empIdx % 2 === 1;
    const rowBg = isOddRow ? COLORS.rowOdd : COLORS.rowEven;

    const row = [
      { v: emp.name || 'Unknown', s: { ...STYLES.employeeName, fill: { fgColor: { rgb: rowBg } } } },
      { v: emp.employee_id || '', s: { ...STYLES.employeeId, fill: { fgColor: { rgb: rowBg } } } }
    ];

    let present = 0, late = 0, absent = 0, totalHours = 0;

    dates.forEach(d => {
      const dateStr = formatDateToYYYYMMDD(d);
      const key = `${normalizeEmpId(emp.employee_id)}_${dateStr}`;
      const record = attendanceMap[key];
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;

      if (record) {
        const status = record.status?.toLowerCase();
        if (status === 'present') {
          row.push({ v: '✓', s: STYLES.statusPresent });
          present++;
        } else if (status === 'late') {
          row.push({ v: 'L', s: STYLES.statusLate });
          late++;
          present++;
        } else if (status === 'absent') {
          row.push({ v: '✗', s: STYLES.statusAbsent });
          absent++;
        } else {
          row.push({ v: '-', s: { ...STYLES.cellCenter, fill: { fgColor: { rgb: rowBg } } } });
        }
        totalHours += record.total_hours || 0;
      } else if (isWeekend) {
        row.push({ v: '•', s: STYLES.statusWeekend });
      } else {
        row.push({ v: '✗', s: STYLES.statusAbsent });
        absent++;
      }
    });

    // Summary columns
    row.push(
      { v: present - late, s: { ...STYLES.cellCenter, fill: { fgColor: { rgb: COLORS.successLight } }, font: { bold: true, color: { rgb: COLORS.success } } } },
      { v: late, s: { ...STYLES.cellCenter, fill: { fgColor: { rgb: COLORS.warningLight } }, font: { bold: true, color: { rgb: COLORS.warning } } } },
      { v: absent, s: { ...STYLES.cellCenter, fill: { fgColor: { rgb: COLORS.dangerLight } }, font: { bold: true, color: { rgb: COLORS.danger } } } },
      { v: totalHours.toFixed(1), s: totalHours >= (present * 8) ? STYLES.hoursGood : STYLES.hoursLow }
    );

    rows.push(row);
  });

  // Legend Row
  rows.push([]);
  rows.push([
    { v: 'Legend:', s: { font: { bold: true } } },
    { v: '✓ = Present', s: STYLES.statusPresent },
    { v: 'L = Late', s: STYLES.statusLate },
    { v: '✗ = Absent', s: STYLES.statusAbsent },
    { v: '• = Weekend', s: STYLES.statusWeekend }
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Column widths
  const cols = [
    { wch: 20 }, // Name
    { wch: 10 }, // ID
  ];
  dates.forEach(() => cols.push({ wch: 3.5 }));
  cols.push({ wch: 5 }, { wch: 5 }, { wch: 5 }, { wch: 7 });
  ws['!cols'] = cols;

  // Freeze panes
  ws['!freeze'] = { xSplit: 2, ySplit: 5 };

  // Merge title rows
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: dates.length + 5 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: dates.length + 5 } }
  ];

  return ws;
}

// ============================================
// DAILY RECORDS SHEET (Check-in/Check-out)
// ============================================

function createDailyRecordsSheet(data, employees, startDate, endDate) {
  const rows = [];

  // Title
  const titleRow = [];
  for (let i = 0; i < 10; i++) titleRow.push({ v: i === 0 ? 'DAILY ATTENDANCE RECORDS' : '', s: STYLES.title });
  rows.push(titleRow);

  const subtitleRow = [];
  for (let i = 0; i < 10; i++) subtitleRow.push({ v: i === 0 ? `${startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}` : '', s: STYLES.subtitle });
  rows.push(subtitleRow);

  rows.push([]);

  // Header
  rows.push([
    { v: '#', s: STYLES.header },
    { v: 'DATE', s: STYLES.header },
    { v: 'DAY', s: STYLES.header },
    { v: 'EMPLOYEE NAME', s: STYLES.header },
    { v: 'EMPLOYEE ID', s: STYLES.header },
    { v: 'STATUS', s: STYLES.header },
    { v: 'CHECK IN', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.success } } } },
    { v: 'CHECK OUT', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.info } } } },
    { v: 'TOTAL HOURS', s: STYLES.header },
    { v: 'LATE BY', s: STYLES.header }
  ]);

  // Sort data by date and name
  const sortedData = [...data].sort((a, b) => {
    const dateCompare = (a.date || '').localeCompare(b.date || '');
    if (dateCompare !== 0) return dateCompare;
    return (a.employee_name || '').localeCompare(b.employee_name || '');
  });

  // Data rows
  sortedData.forEach((record, idx) => {
    const isOddRow = idx % 2 === 1;
    const rowBg = isOddRow ? COLORS.rowOdd : COLORS.rowEven;
    const baseStyle = { ...STYLES.cellCenter, fill: { fgColor: { rgb: rowBg } } };

    const dateObj = new Date(record.date);
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });

    // Status style
    let statusStyle = STYLES.statusAbsent;
    let statusText = 'ABSENT';
    if (record.status === 'present') {
      statusStyle = STYLES.statusPresent;
      statusText = 'PRESENT';
    } else if (record.status === 'late') {
      statusStyle = STYLES.statusLate;
      statusText = 'LATE';
    }

    // Hours style
    const hours = record.total_hours || 0;
    const hoursStyle = hours >= 8 ? STYLES.hoursGood : hours >= 4 ? STYLES.hours : STYLES.hoursLow;

    rows.push([
      { v: idx + 1, s: baseStyle },
      { v: formatDateDisplay(record.date), s: { ...STYLES.cellCenter, fill: { fgColor: { rgb: rowBg } }, font: { bold: true } } },
      { v: dayName, s: baseStyle },
      { v: record.employee_name || 'Unknown', s: { ...STYLES.employeeName, fill: { fgColor: { rgb: rowBg } } } },
      { v: record.employee_id || '-', s: { ...STYLES.employeeId, fill: { fgColor: { rgb: rowBg } } } },
      { v: statusText, s: statusStyle },
      { v: formatTimeForExcel(record.first_seen), s: STYLES.timeIn },
      { v: formatTimeForExcel(record.checkout_time), s: STYLES.timeOut },
      { v: `${hours.toFixed(1)}h`, s: hoursStyle },
      { v: record.is_late ? `${record.late_by_minutes || 0}m` : '-', s: record.is_late ? STYLES.statusLate : baseStyle }
    ]);
  });

  // Total row
  const totalHours = sortedData.reduce((sum, r) => sum + (r.total_hours || 0), 0);
  const totalLate = sortedData.filter(r => r.is_late).length;

  rows.push([]);
  rows.push([
    { v: '', s: STYLES.totalRow },
    { v: 'TOTALS', s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: `${sortedData.length} Records`, s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: `${totalHours.toFixed(1)}h`, s: STYLES.totalRow },
    { v: `${totalLate} Late`, s: STYLES.totalRow }
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);

  ws['!cols'] = [
    { wch: 5 },   // #
    { wch: 12 },  // Date
    { wch: 6 },   // Day
    { wch: 22 },  // Name
    { wch: 12 },  // ID
    { wch: 10 },  // Status
    { wch: 12 },  // Check In
    { wch: 12 },  // Check Out
    { wch: 12 },  // Hours
    { wch: 10 }   // Late By
  ];

  ws['!freeze'] = { xSplit: 0, ySplit: 4 };

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } }
  ];

  return ws;
}

// ============================================
// EMPLOYEE SUMMARY SHEET (Styled)
// ============================================

function createEmployeeSummarySheetStyled(data, employees, startDate, endDate) {
  const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

  // Calculate per-employee stats
  const empStats = {};
  employees.forEach(emp => {
    const normalizedId = normalizeEmpId(emp.employee_id);
    empStats[normalizedId] = {
      name: emp.name || 'Unknown',
      id: emp.employee_id,
      department: emp.department || 'General',
      present: 0,
      late: 0,
      absent: 0,
      totalHours: 0,
      lateMinutes: 0
    };
  });

  data.forEach(record => {
    const stats = empStats[normalizeEmpId(record.employee_id)];
    if (!stats) return;

    const status = record.status?.toLowerCase();
    if (status === 'present') stats.present++;
    else if (status === 'late') { stats.late++; stats.present++; }
    else if (status === 'absent') stats.absent++;

    stats.totalHours += record.total_hours || 0;
    if (record.is_late) stats.lateMinutes += record.late_by_minutes || 0;
  });

  const rows = [];

  // Title
  const titleRow = [];
  for (let i = 0; i < 12; i++) titleRow.push({ v: i === 0 ? 'EMPLOYEE ATTENDANCE SUMMARY' : '', s: STYLES.title });
  rows.push(titleRow);

  const subtitleRow = [];
  for (let i = 0; i < 12; i++) subtitleRow.push({ v: i === 0 ? startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '', s: STYLES.subtitle });
  rows.push(subtitleRow);

  rows.push([]);

  // Header
  rows.push([
    { v: '#', s: STYLES.header },
    { v: 'EMPLOYEE NAME', s: STYLES.header },
    { v: 'ID', s: STYLES.header },
    { v: 'DEPARTMENT', s: STYLES.header },
    { v: 'PRESENT', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.success } } } },
    { v: 'LATE', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.warning } } } },
    { v: 'ABSENT', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.danger } } } },
    { v: 'RATE %', s: STYLES.header },
    { v: 'TOTAL HRS', s: STYLES.header },
    { v: 'AVG HRS', s: STYLES.header },
    { v: 'LATE MIN', s: STYLES.header },
    { v: 'RATING', s: STYLES.header }
  ]);

  // Data rows
  let idx = 1;
  const sortedStats = Object.values(empStats).sort((a, b) => a.name.localeCompare(b.name));

  sortedStats.forEach((stats, i) => {
    const isOddRow = i % 2 === 1;
    const rowBg = isOddRow ? COLORS.rowOdd : COLORS.rowEven;
    const baseStyle = { ...STYLES.cellCenter, fill: { fgColor: { rgb: rowBg } } };

    const attendancePct = totalDays > 0 ? Math.round((stats.present / totalDays) * 100) : 0;
    const avgHours = stats.present > 0 ? (stats.totalHours / stats.present).toFixed(1) : '0.0';

    // Rating based on attendance
    let rating = '★★★★★';
    let ratingColor = COLORS.success;
    if (attendancePct < 95) { rating = '★★★★☆'; ratingColor = COLORS.success; }
    if (attendancePct < 85) { rating = '★★★☆☆'; ratingColor = COLORS.warning; }
    if (attendancePct < 75) { rating = '★★☆☆☆'; ratingColor = COLORS.warning; }
    if (attendancePct < 60) { rating = '★☆☆☆☆'; ratingColor = COLORS.danger; }

    // Rate style
    let rateStyle = { ...baseStyle, font: { bold: true, color: { rgb: COLORS.success } } };
    if (attendancePct < 80) rateStyle = { ...baseStyle, font: { bold: true, color: { rgb: COLORS.warning } } };
    if (attendancePct < 60) rateStyle = { ...baseStyle, font: { bold: true, color: { rgb: COLORS.danger } } };

    rows.push([
      { v: idx++, s: baseStyle },
      { v: stats.name, s: { ...STYLES.employeeName, fill: { fgColor: { rgb: rowBg } } } },
      { v: stats.id, s: { ...STYLES.employeeId, fill: { fgColor: { rgb: rowBg } } } },
      { v: stats.department, s: baseStyle },
      { v: stats.present - stats.late, s: { ...baseStyle, fill: { fgColor: { rgb: COLORS.successLight } } } },
      { v: stats.late, s: stats.late > 0 ? { ...baseStyle, fill: { fgColor: { rgb: COLORS.warningLight } } } : baseStyle },
      { v: stats.absent, s: stats.absent > 0 ? { ...baseStyle, fill: { fgColor: { rgb: COLORS.dangerLight } } } : baseStyle },
      { v: `${attendancePct}%`, s: rateStyle },
      { v: stats.totalHours.toFixed(1), s: baseStyle },
      { v: avgHours, s: parseFloat(avgHours) >= 8 ? STYLES.hoursGood : STYLES.hoursLow },
      { v: stats.lateMinutes, s: stats.lateMinutes > 60 ? { ...baseStyle, font: { color: { rgb: COLORS.danger } } } : baseStyle },
      { v: rating, s: { ...baseStyle, font: { bold: true, color: { rgb: ratingColor } } } }
    ]);
  });

  // Totals row
  const totals = sortedStats.reduce((acc, s) => {
    acc.present += (s.present - s.late);
    acc.late += s.late;
    acc.absent += s.absent;
    acc.hours += s.totalHours;
    acc.lateMin += s.lateMinutes;
    return acc;
  }, { present: 0, late: 0, absent: 0, hours: 0, lateMin: 0 });

  rows.push([]);
  rows.push([
    { v: '', s: STYLES.totalRow },
    { v: 'TOTALS', s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: `${employees.length} Employees`, s: STYLES.totalRow },
    { v: totals.present, s: STYLES.totalRow },
    { v: totals.late, s: STYLES.totalRow },
    { v: totals.absent, s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: totals.hours.toFixed(1), s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: totals.lateMin, s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow }
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);

  ws['!cols'] = [
    { wch: 4 }, { wch: 22 }, { wch: 12 }, { wch: 14 },
    { wch: 9 }, { wch: 7 }, { wch: 8 }, { wch: 8 },
    { wch: 10 }, { wch: 9 }, { wch: 10 }, { wch: 10 }
  ];

  ws['!freeze'] = { xSplit: 0, ySplit: 4 };

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 11 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 11 } }
  ];

  return ws;
}

// ============================================
// LATE ARRIVALS SHEET (Styled)
// ============================================

function createLateArrivalsSheetStyled(data) {
  const lateRecords = data.filter(r => r.is_late || r.status === 'late');

  const rows = [];

  // Title
  const titleRow = [];
  for (let i = 0; i < 8; i++) titleRow.push({ v: i === 0 ? 'LATE ARRIVALS REPORT' : '', s: STYLES.title });
  rows.push(titleRow);

  const subtitleRow = [];
  for (let i = 0; i < 8; i++) subtitleRow.push({ v: i === 0 ? `Total Late Instances: ${lateRecords.length}` : '', s: STYLES.subtitle });
  rows.push(subtitleRow);

  rows.push([]);

  // Header
  rows.push([
    { v: '#', s: STYLES.header },
    { v: 'DATE', s: STYLES.header },
    { v: 'EMPLOYEE NAME', s: STYLES.header },
    { v: 'EMPLOYEE ID', s: STYLES.header },
    { v: 'EXPECTED', s: STYLES.header },
    { v: 'ACTUAL', s: STYLES.header },
    { v: 'LATE BY', s: STYLES.header },
    { v: 'SEVERITY', s: STYLES.header }
  ]);

  // Sort by date descending
  lateRecords.sort((a, b) => (b.date || '').localeCompare(a.date || '')).forEach((record, idx) => {
    const isOddRow = idx % 2 === 1;
    const rowBg = isOddRow ? COLORS.rowOdd : COLORS.rowEven;
    const baseStyle = { ...STYLES.cellCenter, fill: { fgColor: { rgb: rowBg } } };

    const lateMin = record.late_by_minutes || 0;
    let severity = 'MINOR';
    let severityStyle = { ...baseStyle, font: { bold: true, color: { rgb: COLORS.warning } }, fill: { fgColor: { rgb: COLORS.warningLight } } };

    if (lateMin > 30) {
      severity = 'MAJOR';
      severityStyle = { ...baseStyle, font: { bold: true, color: { rgb: COLORS.danger } }, fill: { fgColor: { rgb: COLORS.dangerLight } } };
    }
    if (lateMin > 60) {
      severity = 'SEVERE';
      severityStyle = { ...baseStyle, font: { bold: true, color: { rgb: COLORS.white } }, fill: { fgColor: { rgb: COLORS.danger } } };
    }

    rows.push([
      { v: idx + 1, s: baseStyle },
      { v: formatDateDisplay(record.date), s: { ...baseStyle, font: { bold: true } } },
      { v: record.employee_name || 'Unknown', s: { ...STYLES.employeeName, fill: { fgColor: { rgb: rowBg } } } },
      { v: record.employee_id || '-', s: { ...STYLES.employeeId, fill: { fgColor: { rgb: rowBg } } } },
      { v: '09:00 AM', s: baseStyle },
      { v: formatTimeForExcel(record.first_seen), s: STYLES.timeIn },
      { v: `${lateMin} min`, s: { ...baseStyle, font: { bold: true, color: { rgb: lateMin > 30 ? COLORS.danger : COLORS.warning } } } },
      { v: severity, s: severityStyle }
    ]);
  });

  // Summary
  const avgLate = lateRecords.length > 0
    ? Math.round(lateRecords.reduce((sum, r) => sum + (r.late_by_minutes || 0), 0) / lateRecords.length)
    : 0;
  const maxLate = Math.max(...lateRecords.map(r => r.late_by_minutes || 0), 0);

  rows.push([]);
  rows.push([
    { v: '', s: STYLES.totalRow },
    { v: 'SUMMARY', s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: '', s: STYLES.totalRow },
    { v: `Avg: ${avgLate}m`, s: STYLES.totalRow },
    { v: `Max: ${maxLate}m`, s: STYLES.totalRow },
    { v: `${lateRecords.length} Total`, s: STYLES.totalRow }
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);

  ws['!cols'] = [
    { wch: 5 }, { wch: 12 }, { wch: 22 }, { wch: 12 },
    { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }
  ];

  ws['!freeze'] = { xSplit: 0, ySplit: 4 };

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } }
  ];

  return ws;
}

// ============================================
// SINGLE EMPLOYEE EXPORT
// ============================================

/**
 * Export single employee attendance data
 * @param {string} employeeId - Employee ID
 * @param {string} employeeName - Employee name
 * @param {string} monthYear - Month in 'YYYY-MM' format
 * @param {string} format - Export format: 'full' (profile + records) or 'attendance' (records only)
 */
export async function exportEmployeeAttendance(employeeId, employeeName, monthYear, format = 'full') {
  try {
    const [year, month] = monthYear.split('-');
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    // Use API instead of query/collection/getDocs which were missing imports/db
    const allRecords = await api.getEmployeeAttendance(employeeId);

    const startStr = startDate.toISOString().split('T')[0];
    const endStr = endDate.toISOString().split('T')[0];
    const data = allRecords.filter(r => r.date >= startStr && r.date <= endStr);

    const wb = XLSX.utils.book_new();
    const safeFileName = employeeName.replace(/[^a-zA-Z0-9]/g, '_');

    if (format === 'attendance') {
      // Attendance Only - just daily records
      const dailySheet = createEmployeeDailySheetStyled(employeeName, data, startDate, endDate);
      XLSX.utils.book_append_sheet(wb, dailySheet, 'Daily Records');
      
      XLSX.writeFile(wb, `${safeFileName}_Daily_Records_${monthYear}.xlsx`);
    } else {
      // Full - Profile + Daily Records
      const profileSheet = createEmployeeProfileSheetStyled(employeeName, employeeId, data, startDate, endDate);
      XLSX.utils.book_append_sheet(wb, profileSheet, 'Profile');

      const dailySheet = createEmployeeDailySheetStyled(employeeName, data, startDate, endDate);
      XLSX.utils.book_append_sheet(wb, dailySheet, 'Daily Records');

      XLSX.writeFile(wb, `${safeFileName}_Complete_Report_${monthYear}.xlsx`);
    }
    
    return true;
  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
}

function createEmployeeProfileSheetStyled(name, id, data, startDate, endDate) {
  const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

  let present = 0, late = 0, absent = 0, totalHours = 0, lateMinutes = 0;
  data.forEach(r => {
    if (r.status === 'present') present++;
    else if (r.status === 'late') { late++; present++; }
    else absent++;
    totalHours += r.total_hours || 0;
    if (r.is_late) lateMinutes += r.late_by_minutes || 0;
  });

  const attendancePct = Math.round((present / totalDays) * 100);
  const avgHours = present > 0 ? (totalHours / present).toFixed(1) : '0.0';

  const rows = [];

  // Title
  const titleRow = [];
  for (let i = 0; i < 4; i++) titleRow.push({ v: i === 0 ? 'EMPLOYEE ATTENDANCE PROFILE' : '', s: STYLES.title });
  rows.push(titleRow);
  rows.push([]);

  // Employee Info
  rows.push([{ v: 'EMPLOYEE INFORMATION', s: STYLES.header }, '', '', '']);
  rows.push([]);
  rows.push([
    { v: 'Employee Name', s: STYLES.metricLabel },
    { v: name, s: { ...STYLES.metricValue, font: { bold: true, sz: 14, color: { rgb: COLORS.dark } } } },
    '', ''
  ]);
  rows.push([
    { v: 'Employee ID', s: STYLES.metricLabel },
    { v: id, s: STYLES.metricValue },
    '', ''
  ]);
  rows.push([
    { v: 'Report Period', s: STYLES.metricLabel },
    { v: startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), s: STYLES.metricValue },
    '', ''
  ]);
  rows.push([]);

  // Attendance Stats
  rows.push([{ v: 'ATTENDANCE STATISTICS', s: STYLES.header }, '', '', '']);
  rows.push([]);
  rows.push([
    { v: 'Metric', s: STYLES.headerSecondary },
    { v: 'Value', s: STYLES.headerSecondary },
    { v: 'Target', s: STYLES.headerSecondary },
    { v: 'Status', s: STYLES.headerSecondary }
  ]);

  const statusGood = { ...STYLES.cellCenter, font: { bold: true, color: { rgb: COLORS.success } }, fill: { fgColor: { rgb: COLORS.successLight } } };
  const statusBad = { ...STYLES.cellCenter, font: { bold: true, color: { rgb: COLORS.danger } }, fill: { fgColor: { rgb: COLORS.dangerLight } } };
  const statusWarn = { ...STYLES.cellCenter, font: { bold: true, color: { rgb: COLORS.warning } }, fill: { fgColor: { rgb: COLORS.warningLight } } };

  rows.push([
    { v: 'Working Days', s: STYLES.metricLabel },
    { v: totalDays, s: STYLES.cellCenter },
    { v: '-', s: STYLES.cellCenter },
    { v: '-', s: STYLES.cellCenter }
  ]);
  rows.push([
    { v: 'Days Present', s: STYLES.metricLabel },
    { v: present, s: STYLES.cellCenter },
    { v: totalDays, s: STYLES.cellCenter },
    { v: present >= totalDays * 0.9 ? '✓ Excellent' : present >= totalDays * 0.8 ? '! Good' : '✗ Needs Improvement', s: present >= totalDays * 0.9 ? statusGood : present >= totalDays * 0.8 ? statusWarn : statusBad }
  ]);
  rows.push([
    { v: 'Days Late', s: STYLES.metricLabel },
    { v: late, s: late > 0 ? { ...STYLES.cellCenter, font: { color: { rgb: COLORS.warning } } } : STYLES.cellCenter },
    { v: '≤3', s: STYLES.cellCenter },
    { v: late === 0 ? '✓ Perfect' : late <= 3 ? '! Acceptable' : '✗ Too Many', s: late === 0 ? statusGood : late <= 3 ? statusWarn : statusBad }
  ]);
  rows.push([
    { v: 'Attendance Rate', s: STYLES.metricLabel },
    { v: `${attendancePct}%`, s: { ...STYLES.metricValue, font: { bold: true, sz: 14, color: { rgb: attendancePct >= 90 ? COLORS.success : COLORS.danger } } } },
    { v: '≥95%', s: STYLES.cellCenter },
    { v: attendancePct >= 95 ? '★ Outstanding' : attendancePct >= 85 ? '✓ Good' : '✗ Below Target', s: attendancePct >= 95 ? statusGood : attendancePct >= 85 ? statusWarn : statusBad }
  ]);
  rows.push([]);

  // Hours Summary
  rows.push([{ v: 'HOURS SUMMARY', s: STYLES.header }, '', '', '']);
  rows.push([]);
  rows.push([
    { v: 'Total Hours Worked', s: STYLES.metricLabel },
    { v: `${totalHours.toFixed(1)}h`, s: STYLES.metricValue },
    '', ''
  ]);
  rows.push([
    { v: 'Average Hours/Day', s: STYLES.metricLabel },
    { v: `${avgHours}h`, s: parseFloat(avgHours) >= 8 ? STYLES.hoursGood : STYLES.hoursLow },
    '', ''
  ]);
  rows.push([
    { v: 'Total Late Minutes', s: STYLES.metricLabel },
    { v: `${lateMinutes} min`, s: lateMinutes > 60 ? { ...STYLES.metricValue, font: { bold: true, color: { rgb: COLORS.danger } } } : STYLES.metricValue },
    '', ''
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);

  ws['!cols'] = [{ wch: 22 }, { wch: 20 }, { wch: 15 }, { wch: 18 }];

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } },
    { s: { r: 9, c: 0 }, e: { r: 9, c: 3 } },
    { s: { r: 17, c: 0 }, e: { r: 17, c: 3 } }
  ];

  return ws;
}

function createEmployeeDailySheetStyled(name, data, startDate, endDate) {
  const dates = [];
  const current = new Date(startDate);
  while (current <= endDate) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  const recordMap = {};
  data.forEach(r => { recordMap[r.date] = r; });

  const rows = [];

  // Title
  const titleRow = [];
  for (let i = 0; i < 8; i++) titleRow.push({ v: i === 0 ? `DAILY ATTENDANCE - ${name.toUpperCase()}` : '', s: STYLES.title });
  rows.push(titleRow);

  const subtitleRow = [];
  for (let i = 0; i < 8; i++) subtitleRow.push({ v: i === 0 ? startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '', s: STYLES.subtitle });
  rows.push(subtitleRow);

  rows.push([]);

  // Header
  rows.push([
    { v: 'DATE', s: STYLES.header },
    { v: 'DAY', s: STYLES.header },
    { v: 'STATUS', s: STYLES.header },
    { v: 'CHECK IN', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.success } } } },
    { v: 'CHECK OUT', s: { ...STYLES.header, fill: { fgColor: { rgb: COLORS.info } } } },
    { v: 'HOURS', s: STYLES.header },
    { v: 'LATE BY', s: STYLES.header },
    { v: 'NOTES', s: STYLES.header }
  ]);

  dates.forEach((d, idx) => {
    const dateStr = d.toISOString().split('T')[0];
    const record = recordMap[dateStr];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;

    const isOddRow = idx % 2 === 1;
    const rowBg = isOddRow ? COLORS.rowOdd : COLORS.rowEven;
    const baseStyle = { ...STYLES.cellCenter, fill: { fgColor: { rgb: rowBg } } };

    if (record) {
      let statusStyle = STYLES.statusAbsent;
      let statusText = 'ABSENT';

      if (record.status === 'present') {
        statusStyle = STYLES.statusPresent;
        statusText = 'PRESENT';
      } else if (record.status === 'late') {
        statusStyle = STYLES.statusLate;
        statusText = 'LATE';
      }

      const hours = record.total_hours || 0;

      rows.push([
        { v: formatDateDisplay(dateStr), s: { ...baseStyle, font: { bold: true } } },
        { v: dayName, s: baseStyle },
        { v: statusText, s: statusStyle },
        { v: formatTimeForExcel(record.first_seen), s: STYLES.timeIn },
        { v: formatTimeForExcel(record.checkout_time), s: STYLES.timeOut },
        { v: `${hours.toFixed(1)}h`, s: hours >= 8 ? STYLES.hoursGood : STYLES.hoursLow },
        { v: record.is_late ? `${record.late_by_minutes}m` : '-', s: record.is_late ? STYLES.statusLate : baseStyle },
        { v: record.is_late ? 'Late arrival' : '', s: baseStyle }
      ]);
    } else {
      rows.push([
        { v: formatDateDisplay(dateStr), s: { ...baseStyle, font: { bold: true } } },
        { v: dayName, s: isWeekend ? STYLES.statusWeekend : baseStyle },
        { v: isWeekend ? 'WEEKEND' : 'ABSENT', s: isWeekend ? STYLES.statusWeekend : STYLES.statusAbsent },
        { v: '-', s: baseStyle },
        { v: '-', s: baseStyle },
        { v: '-', s: baseStyle },
        { v: '-', s: baseStyle },
        { v: isWeekend ? 'Non-working day' : 'No record', s: { ...baseStyle, font: { italic: true, color: { rgb: COLORS.gray } } } }
      ]);
    }
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);

  ws['!cols'] = [
    { wch: 12 }, { wch: 8 }, { wch: 12 }, { wch: 12 },
    { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 18 }
  ];

  ws['!freeze'] = { xSplit: 0, ySplit: 4 };

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } }
  ];

  return ws;
}

// ============================================
// ALERTS EXPORT
// ============================================

/**
 * Export alerts data to Excel with different format options
 * @param {Array} alertsData - Array of alert objects
 * @param {string} format - Export format: 'full' or 'unresolved'
 */
export async function exportAlertsToExcel(alertsData, format = 'full') {
  try {
    if (!alertsData?.length) throw new Error('No alerts to export');

    // Filter based on format
    const dataToExport = format === 'unresolved'
      ? alertsData.filter(a => a.status === 'unresolved')
      : alertsData;

    if (!dataToExport.length) throw new Error('No alerts matching filter');

    const wb = XLSX.utils.book_new();

    // Summary Sheet
    const summaryRows = [];

    const titleRow = [];
    for (let i = 0; i < 3; i++) titleRow.push({ v: i === 0 ? 'ALERTS EXPORT REPORT' : '', s: STYLES.title });
    summaryRows.push(titleRow);

    const subtitleRow = [];
    for (let i = 0; i < 3; i++) subtitleRow.push({ v: i === 0 ? `Generated: ${new Date().toLocaleString()}` : '', s: STYLES.subtitle });
    summaryRows.push(subtitleRow);

    summaryRows.push([]);
    summaryRows.push([{ v: 'SUMMARY', s: STYLES.header }, '', '']);
    summaryRows.push([]);
    summaryRows.push([
      { v: 'Total Alerts', s: STYLES.metricLabel },
      { v: dataToExport.length, s: STYLES.metricValue },
      ''
    ]);
    summaryRows.push([
      { v: 'Unresolved', s: STYLES.metricLabel },
      { v: dataToExport.filter(a => a.status === 'unresolved').length, s: { ...STYLES.metricValue, font: { bold: true, color: { rgb: COLORS.danger } } } },
      ''
    ]);
    summaryRows.push([
      { v: 'Resolved', s: STYLES.metricLabel },
      { v: dataToExport.filter(a => a.status === 'resolved').length, s: { ...STYLES.metricValue, font: { bold: true, color: { rgb: COLORS.success } } } },
      ''
    ]);
    summaryRows.push([]);
    summaryRows.push([{ v: 'BY PRIORITY', s: STYLES.header }, '', '']);
    summaryRows.push([]);
    summaryRows.push([
      { v: 'Critical', s: { ...STYLES.metricLabel, fill: { fgColor: { rgb: COLORS.dangerLight } } } },
      { v: dataToExport.filter(a => a.priority === 'critical').length, s: { ...STYLES.cellCenter, font: { bold: true, color: { rgb: COLORS.danger } } } },
      ''
    ]);
    summaryRows.push([
      { v: 'High', s: { ...STYLES.metricLabel, fill: { fgColor: { rgb: COLORS.warningLight } } } },
      { v: dataToExport.filter(a => a.priority === 'high').length, s: STYLES.cellCenter },
      ''
    ]);
    summaryRows.push([
      { v: 'Medium', s: STYLES.metricLabel },
      { v: dataToExport.filter(a => a.priority === 'medium').length, s: STYLES.cellCenter },
      ''
    ]);
    summaryRows.push([
      { v: 'Low', s: STYLES.metricLabel },
      { v: dataToExport.filter(a => a.priority === 'low').length, s: STYLES.cellCenter },
      ''
    ]);

    const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
    summarySheet['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 10 }];
    summarySheet['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } },
      { s: { r: 3, c: 0 }, e: { r: 3, c: 2 } },
      { s: { r: 9, c: 0 }, e: { r: 9, c: 2 } }
    ];
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

    // Details Sheet
    const detailRows = [];
    const sheetTitle = format === 'unresolved' ? 'UNRESOLVED ALERTS' : 'ALL ALERTS DETAILS';
    
    const detailTitle = [];
    for (let i = 0; i < 10; i++) detailTitle.push({ v: i === 0 ? sheetTitle : '', s: STYLES.title });
    detailRows.push(detailTitle);
    detailRows.push([]);
    
    detailRows.push([
      { v: '#', s: STYLES.header },
      { v: 'TIMESTAMP', s: STYLES.header },
      { v: 'TYPE', s: STYLES.header },
      { v: 'PRIORITY', s: STYLES.header },
      { v: 'STATUS', s: STYLES.header },
      { v: 'TITLE', s: STYLES.header },
      { v: 'MESSAGE', s: STYLES.header },
      { v: 'CAMERA', s: STYLES.header },
      { v: 'USER', s: STYLES.header },
      { v: 'RESOLVED', s: STYLES.header }
    ]);
    
    dataToExport.forEach((alert, idx) => {
      const isOddRow = idx % 2 === 1;
      const rowBg = isOddRow ? COLORS.rowOdd : COLORS.rowEven;
      const baseStyle = { ...STYLES.cellCenter, fill: { fgColor: { rgb: rowBg } } };

      let priorityStyle = baseStyle;
      if (alert.priority === 'critical') priorityStyle = { ...STYLES.statusAbsent };
      else if (alert.priority === 'high') priorityStyle = { ...STYLES.statusLate };
      else if (alert.priority === 'medium') priorityStyle = { ...baseStyle, font: { color: { rgb: COLORS.warning } } };

      let statusStyle = alert.status === 'resolved' ? STYLES.statusPresent : { ...STYLES.statusLate, fill: { fgColor: { rgb: COLORS.dangerLight } } };

      detailRows.push([
        { v: idx + 1, s: baseStyle },
        { v: formatDateSafe(alert.timestamp), s: baseStyle },
        { v: alert.type || '-', s: baseStyle },
        { v: (alert.priority || 'low').toUpperCase(), s: priorityStyle },
        { v: alert.status === 'resolved' ? 'RESOLVED' : 'PENDING', s: statusStyle },
        { v: alert.title || '-', s: { ...STYLES.cellLeft, fill: { fgColor: { rgb: rowBg } } } },
        { v: alert.message || '-', s: { ...STYLES.cellLeft, fill: { fgColor: { rgb: rowBg } }, alignment: { wrapText: true } } },
        { v: alert.camera_id || '-', s: baseStyle },
        { v: alert.employee_name || '-', s: baseStyle },
        { v: formatDateSafe(alert.resolved_at), s: baseStyle }
      ]);
    });

    const detailSheet = XLSX.utils.aoa_to_sheet(detailRows);
    detailSheet['!cols'] = [
      { wch: 4 }, { wch: 18 }, { wch: 12 }, { wch: 10 }, { wch: 10 },
      { wch: 25 }, { wch: 35 }, { wch: 12 }, { wch: 15 }, { wch: 18 }
    ];
    detailSheet['!freeze'] = { xSplit: 0, ySplit: 3 };
    detailSheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }];
    const sheetName = format === 'unresolved' ? 'Unresolved Alerts' : 'All Alerts';
    XLSX.utils.book_append_sheet(wb, detailSheet, sheetName);

    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = format === 'unresolved' 
      ? `Unresolved_Alerts_${timestamp}.xlsx`
      : `Alerts_Report_${timestamp}.xlsx`;
    XLSX.writeFile(wb, filename);
    return true;
  } catch (error) {
    console.error('Alerts export failed:', error);
    throw error;
  }
}

// ============================================
// HELPER FUNCTIONS
// ============================================



function calculateStats(data, totalEmployees, totalDays) {
  let present = 0, late = 0, absent = 0, totalHours = 0, lateMinutes = 0, lateCount = 0;

  data.forEach(r => {
    if (r.status === 'present') present++;
    else if (r.status === 'late') { late++; present++; }
    else absent++;
    totalHours += r.total_hours || 0;
    if (r.is_late) {
      lateMinutes += r.late_by_minutes || 0;
      lateCount++;
    }
  });

  const total = present + absent;
  return {
    present,
    late,
    absent,
    totalHours,
    presentPct: total > 0 ? Math.round((present / total) * 100) : 0,
    latePct: total > 0 ? Math.round((late / total) * 100) : 0,
    absentPct: total > 0 ? Math.round((absent / total) * 100) : 0,
    avgHoursPerDay: totalDays > 0 ? totalHours / totalDays : 0,
    avgHoursPerEmployee: totalEmployees > 0 ? totalHours / totalEmployees : 0,
    onTimeRate: present > 0 ? Math.round(((present - late) / present) * 100) : 0,
    avgLateMinutes: lateCount > 0 ? Math.round(lateMinutes / lateCount) : 0,
    lateCount
  };
}

function formatTimeForExcel(timestamp) {
  if (!timestamp) return '-';
  try {
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    if (isNaN(date.getTime())) return '-';
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch { return '-'; }
}

function formatDateDisplay(dateStr) {
  if (!dateStr) return '-';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch { return dateStr; }
}

function formatDateSafe(date) {
  if (!date) return '-';
  try {
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return '-'; }
}

function formatDateToYYYYMMDD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeEmpId(empId) {
  if (!empId) return '';
  const s = String(empId);
  const match = s.match(/\d+/);
  return match ? String(parseInt(match[0], 10)) : s;
}
