import React, { useState, useEffect } from 'react';
import { maintenanceService } from '../services/api.js';
import { X, Wrench, FileText, Calendar, CheckCircle2, AlertCircle } from 'lucide-react';

const CompleteRepairModal = ({ isOpen, onClose, onSuccess, request }) => {
  const [formData, setFormData] = useState({
    repairDetails: '',
    repairCompletedDate: new Date().toISOString().split('T')[0],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setFormData({
      repairDetails: request?.repairDetails || '',
      repairCompletedDate: new Date().toISOString().split('T')[0],
    });
    setError('');
  }, [isOpen, request]);

  if (!isOpen || !request) return null;

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await maintenanceService.completeRepair(request._id, formData);
      onSuccess(
        `Repair completed for '${request.asset?.assetId}'. Asset returned to ACTIVE service.`
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to complete repair');
    } finally {
      setSubmitting(false);
    }
  };

  const asset = request.asset;

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: '480px' }}>
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <h2 className="modal-title">Complete Repair: {request.requestId}</h2>
          </div>
          <button onClick={onClose} className="modal-close-btn" disabled={submitting}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Asset info */}
        <div className="asset-hero-box my-1">
          <div>
            <span className="asset-type-badge">{asset?.type}</span>
            <h3 className="text-lg font-bold text-white mt-1">{asset?.name}</h3>
            <p className="text-xs text-gray-400">
              {asset?.brand} {asset?.model} · {asset?.department}
            </p>
          </div>
        </div>

        <div
          style={{
            background: 'rgba(37,99,235,0.08)',
            border: '1px solid rgba(37,99,235,0.25)',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            fontSize: '0.8rem',
            color: '#93c5fd',
            marginBottom: '0.75rem',
          }}
        >
          <strong>🔧 Repair Plan:</strong>{' '}
          {request.repairDetails || request.diagnosisRemarks || 'Repair in progress'}
        </div>

        {error && (
          <div className="alert-error">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-grid-2">
            <div className="input-group">
              <label>Completion Date *</label>
              <div className="input-field-wrapper">
                <Calendar className="input-icon" />
                <input
                  type="date"
                  name="repairCompletedDate"
                  value={formData.repairCompletedDate}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <div className="input-group">
            <label>Final Repair Summary</label>
            <div className="input-field-wrapper">
              <FileText className="input-icon" />
              <textarea
                name="repairDetails"
                placeholder="Summarize the work done, parts replaced, tests performed..."
                value={formData.repairDetails}
                onChange={handleChange}
                rows={3}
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

          <div
            style={{
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.2)',
              borderRadius: '10px',
              padding: '0.75rem 1rem',
              fontSize: '0.78rem',
              color: '#6ee7b7',
            }}
          >
            ✅ After confirmation, the asset will be marked <strong>REPAIRED</strong> then automatically
            returned to <strong>ACTIVE</strong> service.
          </div>

          <div className="modal-actions-footer">
            <button type="button" className="btn-cancel-modal" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: '10px',
                padding: '0.6rem 1.5rem',
                fontWeight: 700,
                fontSize: '0.875rem',
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? 'Processing...' : '✅ Confirm Repair Complete'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CompleteRepairModal;
