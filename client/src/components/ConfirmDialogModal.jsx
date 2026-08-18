import React from 'react';
import { AlertTriangle, X, Check } from 'lucide-react';

const ConfirmDialogModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed with this operation?',
  confirmText = 'Confirm',
  confirmColor = 'emerald', // 'emerald' | 'rose' | 'amber' | 'purple'
  loading = false,
}) => {
  if (!isOpen) return null;

  const getBtnBg = () => {
    switch (confirmColor) {
      case 'rose':
        return 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)';
      case 'amber':
        return 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)';
      case 'purple':
        return 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)';
      default:
        return 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card max-w-md">
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <AlertTriangle className={`w-5 h-5 text-${confirmColor}-400`} />
            <h2 className="modal-title">{title}</h2>
          </div>
          <button onClick={onClose} className="modal-close-btn" disabled={loading}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-3 text-sm text-gray-300">
          <p>{message}</p>
        </div>

        <div className="modal-actions-footer">
          <button
            type="button"
            className="btn-cancel-modal"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-submit-form"
            style={{ background: getBtnBg() }}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialogModal;
