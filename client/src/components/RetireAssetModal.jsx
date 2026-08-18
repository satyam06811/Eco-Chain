import React, { useState, useEffect } from 'react';
import { assetService } from '../services/api.js';
import {
  X,
  AlertTriangle,
  Calendar,
  FileText,
  CheckCircle2,
  AlertCircle,
  Archive,
} from 'lucide-react';

const REASON_OPTIONS = [
  'Beyond Repair',
  'Obsolete',
  'Damaged',
  'End of Life',
  'Other',
];

const RetireAssetModal = ({ isOpen, onClose, onSuccess, asset }) => {
  const [formData, setFormData] = useState({
    retirementDate: new Date().toISOString().split('T')[0],
    reason: 'Beyond Repair',
    remarks: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmPrompt, setConfirmPrompt] = useState(false);

  useEffect(() => {
    setFormData({
      retirementDate: new Date().toISOString().split('T')[0],
      reason: 'Beyond Repair',
      remarks: '',
    });
    setError('');
    setConfirmPrompt(false);
  }, [isOpen, asset]);

  if (!isOpen || !asset) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!formData.reason) return setError('Please select a retirement reason');
    setConfirmPrompt(true);
  };

  const executeRetire = async () => {
    setSubmitting(true);
    setError('');

    try {
      await assetService.retireAsset(asset._id, formData);
      onSuccess(`Asset '${asset.assetId}' has been successfully RETIRED`);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to retire asset');
    } finally {
      setSubmitting(false);
      setConfirmPrompt(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Archive className="w-5 h-5 text-amber-400" />
            <h2 className="modal-title">Retire Asset: {asset.assetId}</h2>
          </div>
          <button onClick={onClose} className="modal-close-btn" disabled={submitting}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hero Notice */}
        <div className="asset-hero-box my-1">
          <div>
            <span className="asset-type-badge">{asset.type}</span>
            <h3 className="text-lg font-bold text-white mt-1">{asset.name}</h3>
            <p className="text-xs text-gray-400">
              Department: {asset.department} • Location: {asset.location}
            </p>
          </div>
          <span className="status-badge status-active">ACTIVE</span>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert-error">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Confirmation Step */}
        {confirmPrompt ? (
          <div className="confirm-prompt-box warning">
            <div className="confirm-prompt-header">
              <AlertTriangle className="w-6 h-6 text-amber-400" />
              <h3>Confirm Asset Retirement</h3>
            </div>
            <p>
              Are you sure you want to mark <strong>"{asset.name}"</strong> ({asset.assetId}) as{' '}
              <strong className="text-amber-400">RETIRED</strong>?
            </p>
            <p className="text-xs text-gray-400">
              Reason: <strong>{formData.reason}</strong> | Date: {formData.retirementDate}
            </p>
            <div className="confirm-buttons-group mt-2">
              <button
                type="button"
                className="btn-cancel-modal"
                onClick={() => setConfirmPrompt(false)}
                disabled={submitting}
              >
                Go Back & Edit
              </button>
              <button
                type="button"
                className="btn-confirm-retire"
                onClick={executeRetire}
                disabled={submitting}
              >
                {submitting ? 'Processing...' : 'Confirm & Mark RETIRED'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} className="modal-form">
            {/* Retirement Reason & Date */}
            <div className="form-grid-2">
              <div className="input-group">
                <label>Retirement Reason *</label>
                <select name="reason" value={formData.reason} onChange={handleChange} required>
                  {REASON_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label>Retirement Date *</label>
                <div className="input-field-wrapper">
                  <Calendar className="input-icon" />
                  <input
                    type="date"
                    name="retirementDate"
                    value={formData.retirementDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Remarks */}
            <div className="input-group">
              <label>Retirement Remarks / Justification</label>
              <div className="input-field-wrapper">
                <FileText className="input-icon" />
                <input
                  type="text"
                  name="remarks"
                  placeholder="e.g. Failed motherboard, obsolete hardware beyond economic repair"
                  value={formData.remarks}
                  onChange={handleChange}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="modal-actions-footer">
              <button
                type="button"
                className="btn-cancel-modal"
                onClick={onClose}
                disabled={submitting}
              >
                Cancel
              </button>
              <button type="submit" className="btn-submit-retire" disabled={submitting}>
                Proceed to Retire Asset
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default RetireAssetModal;
