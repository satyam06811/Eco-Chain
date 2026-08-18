import React, { useState, useEffect } from 'react';
import { maintenanceService } from '../services/api.js';
import {
  X,
  AlertTriangle,
  FileText,
  Zap,
  AlertCircle,
} from 'lucide-react';

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low — Not urgent', color: '#94a3b8' },
  { value: 'MEDIUM', label: 'Medium — Needs attention soon', color: '#fbbf24' },
  { value: 'HIGH', label: 'High — Affects operations', color: '#f97316' },
  { value: 'CRITICAL', label: 'Critical — Asset completely non-functional', color: '#ef4444' },
];

const ReportProblemModal = ({ isOpen, onClose, onSuccess, asset }) => {
  const [formData, setFormData] = useState({
    problemDescription: '',
    priority: 'MEDIUM',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setFormData({ problemDescription: '', priority: 'MEDIUM' });
    setError('');
  }, [isOpen, asset]);

  if (!isOpen || !asset) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.problemDescription.trim()) {
      setError('Problem description is required');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await maintenanceService.reportProblem(asset._id, formData);
      onSuccess(
        `Problem reported for '${asset.assetId}'. Maintenance request ${res.request?.requestId || ''} created.`
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to report problem');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPriority = PRIORITY_OPTIONS.find((p) => p.value === formData.priority);

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: '520px' }}>
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h2 className="modal-title">Report Problem: {asset.assetId}</h2>
          </div>
          <button onClick={onClose} className="modal-close-btn" disabled={submitting}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Asset info */}
        <div className="asset-hero-box my-1">
          <div>
            <span className="asset-type-badge">{asset.type}</span>
            <h3 className="text-lg font-bold text-white mt-1">{asset.name}</h3>
            <p className="text-xs text-gray-400">
              {asset.brand} {asset.model} · Dept: {asset.department}
            </p>
          </div>
          <span className="status-badge status-active">ACTIVE</span>
        </div>

        <div
          style={{
            background: 'rgba(245,158,11,0.08)',
            border: '1px solid rgba(245,158,11,0.25)',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            fontSize: '0.8rem',
            color: '#fbbf24',
            marginBottom: '0.75rem',
          }}
        >
          <strong>⚠ Note:</strong> Reporting a problem will move this asset to{' '}
          <strong>MAINTENANCE_PENDING</strong> and notify maintenance staff. A maintenance
          request will be created for inspection.
        </div>

        {error && (
          <div className="alert-error">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Problem Description */}
          <div className="input-group">
            <label>Problem Description *</label>
            <div className="input-field-wrapper">
              <FileText className="input-icon" />
              <textarea
                name="problemDescription"
                placeholder="Describe the issue in detail (e.g., System no longer boots, display flickering, battery fails to charge...)"
                value={formData.problemDescription}
                onChange={handleChange}
                required
                rows={4}
                style={{
                  width: '100%',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '0.6rem 0.75rem 0.6rem 2.2rem',
                  color: 'var(--text-main)',
                  fontSize: '0.875rem',
                  resize: 'vertical',
                }}
              />
            </div>
          </div>

          {/* Priority */}
          <div className="input-group">
            <label>Priority *</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {PRIORITY_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.4rem 0.85rem',
                    borderRadius: '9999px',
                    border: `1.5px solid ${formData.priority === opt.value ? opt.color : 'var(--border-color)'}`,
                    background: formData.priority === opt.value ? `${opt.color}20` : 'var(--bg-input)',
                    color: formData.priority === opt.value ? opt.color : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    transition: 'all 0.15s',
                  }}
                >
                  <input
                    type="radio"
                    name="priority"
                    value={opt.value}
                    checked={formData.priority === opt.value}
                    onChange={handleChange}
                    style={{ display: 'none' }}
                  />
                  <Zap style={{ width: '0.75rem', height: '0.75rem', color: opt.color }} />
                  {opt.value}
                </label>
              ))}
            </div>
            {selectedPriority && (
              <p style={{ fontSize: '0.72rem', color: selectedPriority.color, marginTop: '0.25rem' }}>
                {selectedPriority.label}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="modal-actions-footer">
            <button type="button" className="btn-cancel-modal" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: '#000',
                border: 'none',
                borderRadius: '10px',
                padding: '0.6rem 1.5rem',
                fontWeight: 700,
                fontSize: '0.875rem',
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? 'Submitting...' : '⚠ Report Problem & Create Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportProblemModal;
