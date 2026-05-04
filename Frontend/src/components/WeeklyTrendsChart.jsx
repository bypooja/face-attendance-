/**
 * WeeklyTrendsChart.jsx - Weekly Attendance Trends Visualization
 *
 * Displays a line chart showing attendance trends over the past 7 days.
 * Uses Recharts for visualization and Firestore for real-time data.
 *
 * @module components/WeeklyTrendsChart
 */

import { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import api from "../services/api";

// Chart Colors
const COLOR_PRESENT = "#10b981";
const COLOR_LATE = "#f59e0b";
const COLOR_ABSENT = "#ef4444";

const WeeklyTrendsChart = () => {
  const [trendsData, setTrendsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Subscribe to weekly trends data
  useEffect(() => {
    const fetchTrends = async () => {
      try {
        const data = await api.getWeeklyTrends();
        console.log("WeeklyTrends API raw response:", data);
        // Backend returns date as "Jan 24" format - need to add year for proper parsing
        const currentYear = new Date().getFullYear();
        const formattedData = data.map((day) => {
          // Calculate total since backend doesn't provide it
          const total =
            (day.present || 0) + (day.late || 0) + (day.absent || 0);
          // Create a proper date string with year for parsing
          const fullDate = `${day.date} ${currentYear}`;
          return {
            ...day,
            name: day.date,
            displayDay: day.date,
            displayDate: day.date,
            fullDate: fullDate,
            total: total,
          };
        });
        console.log("WeeklyTrends formatted data:", formattedData);
        setTrendsData(formattedData);
        setLoading(false);
      } catch (err) {
        console.error("Trends fetch failed:", err);
        setLoading(false);
      }
    };

    fetchTrends();
  }, []);

  // Handle chart click
  const handleDayClick = (data) => {
    if (data?.activePayload?.[0]) {
      setSelectedDay(data.activePayload[0].payload);
      setShowModal(true);
    }
  };

  // Custom Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload?.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
          <p
            className="font-semibold mb-2"
            style={{ color: "var(--color-text)" }}
          >
            {data.displayDay}, {data.displayDate}
          </p>
          <p className="text-sm" style={{ color: COLOR_PRESENT }}>
            Present: <strong>{data.present}</strong>
          </p>
          <p className="text-sm" style={{ color: COLOR_LATE }}>
            Late: <strong>{data.late}</strong>
          </p>
          <p className="text-sm" style={{ color: COLOR_ABSENT }}>
            Absent: <strong>{data.absent}</strong>
          </p>
          <p
            className="text-sm font-semibold mt-2"
            style={{ color: "var(--color-text)" }}
          >
            Total:{" "}
            {data.total ||
              (data.present || 0) + (data.late || 0) + (data.absent || 0)}
          </p>
        </div>
      );
    }
    return null;
  };

  // Custom X-Axis Tick
  const CustomXAxisTick = ({ x, y, payload }) => {
    const data = trendsData.find((d) => d.name === payload.value);
    if (!data) return null;
    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={0}
          y={0}
          dy={16}
          textAnchor="middle"
          fill="var(--color-text)"
          fontSize="13"
          fontWeight="600"
        >
          {data.displayDay}
        </text>
        <text
          x={0}
          y={0}
          dy={32}
          textAnchor="middle"
          fill="var(--color-text-muted)"
          fontSize="11"
        >
          {data.displayDate}
        </text>
      </g>
    );
  };

  // Loading State
  if (loading) {
    return (
      <div className="flex items-center justify-center h-[280px] text-muted">
        Loading trends...
      </div>
    );
  }

  return (
    <>
      {/* Chart */}
      <ResponsiveContainer width="100%" height={280}>
        <LineChart
          data={trendsData}
          margin={{ top: 10, right: 30, left: 0, bottom: 20 }}
          onClick={handleDayClick}
          style={{ cursor: "pointer" }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis
            dataKey="date"
            stroke="var(--color-text-muted)"
            style={{ fontSize: "12px" }}
          />
          <YAxis
            stroke="var(--color-text-muted)"
            style={{ fontSize: "12px" }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ paddingTop: "10px" }} iconType="line" />
          <Line
            type="monotone"
            dataKey="present"
            stroke={COLOR_PRESENT}
            strokeWidth={3}
            dot={{ fill: COLOR_PRESENT, r: 5 }}
            activeDot={{ r: 7 }}
            name="Present"
          />
          <Line
            type="monotone"
            dataKey="late"
            stroke={COLOR_LATE}
            strokeWidth={3}
            dot={{ fill: COLOR_LATE, r: 5 }}
            activeDot={{ r: 7 }}
            name="Late"
          />
          <Line
            type="monotone"
            dataKey="absent"
            stroke={COLOR_ABSENT}
            strokeWidth={3}
            dot={{ fill: COLOR_ABSENT, r: 5 }}
            activeDot={{ r: 7 }}
            name="Absent"
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Detail Modal */}
      {showModal && selectedDay && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3
                className="font-semibold"
                style={{ color: "var(--color-text)" }}
              >
                Attendance Details
              </h3>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              {/* Date */}
              <div className="text-center mb-6">
                <div
                  className="text-2xl font-bold"
                  style={{ color: "var(--color-text)" }}
                >
                  {selectedDay.displayDay}
                </div>
                <div className="text-muted">
                  {selectedDay.fullDate
                    ? new Date(selectedDay.fullDate).toLocaleDateString(
                        "en-US",
                        { month: "long", day: "numeric", year: "numeric" },
                      )
                    : selectedDay.date}
                </div>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <TrendStatCard
                  icon="✓"
                  label="Present"
                  value={selectedDay.present}
                  color="bg-emerald-500/20 text-emerald-500"
                />
                <TrendStatCard
                  icon="⏰"
                  label="Late"
                  value={selectedDay.late}
                  color="bg-amber-500/20 text-amber-500"
                />
                <TrendStatCard
                  icon="✗"
                  label="Absent"
                  value={selectedDay.absent}
                  color="bg-rose-500/20 text-rose-500"
                />
                <TrendStatCard
                  icon="👥"
                  label="Total"
                  value={selectedDay.total}
                  color="bg-primary-500/20 text-primary-500"
                />
              </div>

              {/* Progress Bars */}
              <div className="space-y-4">
                <ProgressBar
                  label="Present"
                  value={selectedDay.present}
                  total={selectedDay.total}
                  color="bg-emerald-500"
                />
                <ProgressBar
                  label="Late"
                  value={selectedDay.late}
                  total={selectedDay.total}
                  color="bg-amber-500"
                />
                <ProgressBar
                  label="Absent"
                  value={selectedDay.absent}
                  total={selectedDay.total}
                  color="bg-rose-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// Trend Stat Card Component
const TrendStatCard = ({ icon, label, value, color }) => (
  <div className={`rounded-lg p-3 text-center ${color}`}>
    <div className="text-xl">{icon}</div>
    <div className="text-xs mt-1">{label}</div>
    <div className="text-xl font-bold">{value}</div>
  </div>
);

// Progress Bar Component
const ProgressBar = ({ label, value, total, color }) => {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted w-16">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span
        className="text-sm font-medium w-10 text-right"
        style={{ color: "var(--color-text)" }}
      >
        {percentage}%
      </span>
    </div>
  );
};

export default WeeklyTrendsChart;
