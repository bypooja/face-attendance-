/**
 * DatePicker.jsx - Custom Calendar Date Picker Component
 * 
 * A modern, clean date picker with calendar view.
 * Replaces native HTML date inputs throughout the application.
 * 
 * @module components/DatePicker
 */

import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar, X } from 'lucide-react';

// Month names
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// Day names (short)
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/**
 * DatePicker Component
 * 
 * @param {Object} props
 * @param {string} props.value - Selected date in YYYY-MM-DD format
 * @param {function} props.onChange - Callback when date changes
 * @param {string} [props.placeholder] - Placeholder text
 * @param {string} [props.minDate] - Minimum selectable date (YYYY-MM-DD)
 * @param {string} [props.maxDate] - Maximum selectable date (YYYY-MM-DD)
 * @param {boolean} [props.disabled] - Disable the picker
 * @param {string} [props.className] - Additional CSS classes
 */
const DatePicker = ({
  value,
  onChange,
  placeholder = 'Select date',
  minDate,
  maxDate,
  disabled = false,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => {
    return value ? new Date(value) : new Date();
  });
  const containerRef = useRef(null);

  // Parse selected date
  const selectedDate = value ? new Date(value) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Update view when value changes
  useEffect(() => {
    if (value) {
      setViewDate(new Date(value));
    }
  }, [value]);

  // Get days in month
  const getDaysInMonth = (year, month) => {
    return new Date(year, month + 1, 0).getDate();
  };

  // Get first day of month (0 = Sunday)
  const getFirstDayOfMonth = (year, month) => {
    return new Date(year, month, 1).getDay();
  };

  // Navigate months
  const prevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  // Navigate years
  const prevYear = () => {
    setViewDate(new Date(viewDate.getFullYear() - 1, viewDate.getMonth(), 1));
  };

  const nextYear = () => {
    setViewDate(new Date(viewDate.getFullYear() + 1, viewDate.getMonth(), 1));
  };

  // Select date
  const handleDateSelect = (day) => {
    const selected = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    const dateString = formatDateToISO(selected);

    // Check min/max constraints
    if (minDate && dateString < minDate) return;
    if (maxDate && dateString > maxDate) return;

    onChange(dateString);
    setIsOpen(false);
  };

  // Format date to YYYY-MM-DD
  const formatDateToISO = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Format date for display
  const formatDateDisplay = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Check if date is disabled
  const isDateDisabled = (day) => {
    const dateString = formatDateToISO(new Date(viewDate.getFullYear(), viewDate.getMonth(), day));
    if (minDate && dateString < minDate) return true;
    if (maxDate && dateString > maxDate) return true;
    return false;
  };

  // Check if date is today
  const isToday = (day) => {
    return (
      viewDate.getFullYear() === today.getFullYear() &&
      viewDate.getMonth() === today.getMonth() &&
      day === today.getDate()
    );
  };

  // Check if date is selected
  const isSelected = (day) => {
    if (!selectedDate) return false;
    return (
      viewDate.getFullYear() === selectedDate.getFullYear() &&
      viewDate.getMonth() === selectedDate.getMonth() &&
      day === selectedDate.getDate()
    );
  };

  // Generate calendar days
  const renderCalendarDays = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const days = [];

    // Empty cells for days before first of month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="w-8 h-8" />);
    }

    // Day cells
    for (let day = 1; day <= daysInMonth; day++) {
      const disabled = isDateDisabled(day);
      const selected = isSelected(day);
      const todayClass = isToday(day);

      days.push(
        <button
          key={day}
          type="button"
          disabled={disabled}
          onClick={() => handleDateSelect(day)}
          className={`
            w-8 h-8 rounded-full text-sm font-medium transition-all duration-150
            flex items-center justify-center cursor-pointer disabled:cursor-not-allowed
            ${selected
              ? 'bg-primary-500 text-white shadow-lg'
              : todayClass
                ? 'ring-2 ring-primary-500 font-bold'
                : disabled
                  ? 'opacity-30 cursor-not-allowed'
                  : 'hover:bg-primary-500/20'
            }
          `}
          style={!selected ? { color: disabled ? 'var(--color-text-muted)' : 'var(--color-text)' } : {}}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  // Quick select buttons
  const selectToday = () => {
    const dateString = formatDateToISO(today);
    if (maxDate && dateString > maxDate) return;
    onChange(dateString);
    setViewDate(today);
    setIsOpen(false);
  };

  const clearDate = () => {
    onChange('');
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Input Field */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`
          w-full flex items-center gap-2 px-3 py-2.5 rounded-lg transition-all duration-150
          text-left text-sm
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        style={{
          background: 'var(--color-bg)',
          border: `1px solid ${isOpen ? 'var(--color-primary)' : 'var(--color-border)'}`,
          boxShadow: isOpen ? '0 0 0 3px rgba(157, 23, 77, 0.1)' : 'none',
          color: value ? 'var(--color-text)' : 'var(--color-text-muted)'
        }}
      >
        <Calendar size={16} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
        <span className="flex-1 truncate">
          {value ? formatDateDisplay(value) : placeholder}
        </span>
        {value && !disabled && (
          <X
            size={14}
            className="hover:text-primary-500 transition-colors shrink-0"
            style={{ color: 'var(--color-text-muted)' }}
            onClick={(e) => {
              e.stopPropagation();
              clearDate();
            }}
          />
        )}
      </button>

      {/* Calendar Dropdown */}
      {isOpen && (
        <div
          className="absolute top-full left-0 mt-2 z-50 rounded-xl shadow-2xl p-4 animate-fade-in"
          style={{
            background: 'var(--color-bg)',
            border: '1px solid var(--color-border)',
            minWidth: '280px'
          }}
        >
          {/* Header - Month & Year */}
          <div className="flex items-center justify-between mb-4">
            {/* Previous Buttons */}
            <div className="flex items-center">
              <button
                type="button"
                onClick={prevYear}
                className="p-1.5 rounded-md transition-colors hover:bg-primary-500/10 cursor-pointer"
                style={{ color: 'var(--color-text-muted)' }}
                title="Previous Year"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={prevMonth}
                className="p-1.5 rounded-md transition-colors hover:bg-primary-500/10 cursor-pointer"
                style={{ color: 'var(--color-text-muted)' }}
                title="Previous Month"
              >
                <ChevronLeft size={18} />
              </button>
            </div>

            {/* Month & Year Display */}
            <div className="text-center">
              <span className="text-base font-semibold" style={{ color: 'var(--color-text)' }}>
                {MONTHS[viewDate.getMonth()]} {viewDate.getFullYear()}
              </span>
            </div>

            {/* Next Buttons */}
            <div className="flex items-center">
              <button
                type="button"
                onClick={nextMonth}
                className="p-1.5 rounded-md transition-colors hover:bg-primary-500/10 cursor-pointer"
                style={{ color: 'var(--color-text-muted)' }}
                title="Next Month"
              >
                <ChevronRight size={18} />
              </button>
              <button
                type="button"
                onClick={nextYear}
                className="p-1.5 rounded-md transition-colors hover:bg-primary-500/10 cursor-pointer"
                style={{ color: 'var(--color-text-muted)' }}
                title="Next Year"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {DAYS.map(day => (
              <div
                key={day}
                className="w-8 h-7 flex items-center justify-center text-xs font-semibold"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {renderCalendarDays()}
          </div>

          {/* Footer - Quick Actions */}
          <div
            className="flex items-center justify-between mt-4 pt-3"
            style={{ borderTop: '1px solid var(--color-border)' }}
          >
            <button
              type="button"
              onClick={selectToday}
              className="text-sm font-medium cursor-pointer px-3 py-1.5 rounded-lg transition-colors hover:bg-primary-500/10 "
              style={{ color: 'var(--color-primary)' }}
            >
              Today
            </button>
            <button
              type="button"
              onClick={clearDate}
              className="text-sm px-3 py-1.5 cursor-pointer rounded-lg transition-colors"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;
