/**
 * Modal.jsx - Reusable Modal Dialog Component
 * 
 * Replaces native browser dialogs with styled, accessible modals.
 * Uses Tailwind CSS for styling.
 * 
 * @module components/Modal
 */

import { useState, useEffect, useCallback } from 'react';
import { X, AlertTriangle, CheckCircle, Info, AlertCircle } from 'lucide-react';

// Icon and color mapping
const iconMap = {
  success: CheckCircle,
  error: AlertTriangle,
  warning: AlertCircle,
  info: Info,
  confirm: AlertTriangle,
};

const colorMap = {
  success: 'text-emerald-500',
  error: 'text-rose-500',
  warning: 'text-amber-500',
  info: 'text-blue-500',
  confirm: 'text-amber-500',
};

/**
 * Modal Component
 * 
 * @param {Object} props
 * @param {boolean} props.isOpen - Modal visibility
 * @param {function} props.onClose - Close callback
 * @param {string} [props.title] - Modal title
 * @param {string} [props.message] - Modal message
 * @param {string} [props.type='info'] - Modal type (success, error, warning, info, confirm)
 * @param {function} [props.onConfirm] - Confirm callback
 * @param {function} [props.onCancel] - Cancel callback
 * @param {string} [props.confirmText='Confirm'] - Confirm button text
 * @param {string} [props.cancelText='Cancel'] - Cancel button text
 * @param {React.ReactNode} [props.children] - Custom content
 */
const Modal = ({
  isOpen,
  onClose,
  title,
  message,
  type = 'info',
  onConfirm,
  onCancel,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  children,
  showCloseButton = true,
  closeOnOverlayClick = true,
  closeOnEscape = true,
}) => {
  // Escape key handler
  const handleKeyDown = useCallback((event) => {
    if (closeOnEscape && event.key === 'Escape') {
      onClose?.();
    }
  }, [closeOnEscape, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const IconComponent = iconMap[type] || Info;
  const colorClass = colorMap[type] || 'text-blue-500';

  const handleOverlayClick = (e) => {
    if (closeOnOverlayClick && e.target === e.currentTarget) {
      onClose?.();
    }
  };

  const handleConfirm = () => {
    onConfirm?.();
    onClose?.();
  };

  const handleCancel = () => {
    onCancel?.();
    onClose?.();
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal max-w-md" role="dialog" aria-modal="true">
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-3">
            <div className={`${colorClass}`}>
              <IconComponent size={24} />
            </div>
            {title && (
              <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text)' }}>
                {title}
              </h2>
            )}
          </div>
          {showCloseButton && (
            <button className="close-btn" onClick={onClose} aria-label="Close modal">
              <X size={20} />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="modal-body">
          {children || (message && <p className="text-muted">{message}</p>)}
        </div>

        {/* Actions */}
        <div className="modal-actions">
          {type === 'confirm' ? (
            <>
              <button className="btn btn-secondary" onClick={handleCancel}>
                {cancelText}
              </button>
              <button className="btn btn-danger" onClick={handleConfirm}>
                {confirmText}
              </button>
            </>
          ) : (
            <button className="btn btn-primary" onClick={onClose}>
              OK
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Hook for managing modal state
 * 
 * @returns {Object} { isOpen, open, close, toggle }
 */
export const useModal = (initialState = false) => {
  const [isOpen, setIsOpen] = useState(initialState);
  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    toggle: () => setIsOpen(prev => !prev),
  };
};

export default Modal;
