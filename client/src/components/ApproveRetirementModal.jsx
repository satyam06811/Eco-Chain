import React, { useState, useEffect } from 'react';
import { maintenanceService } from '../services/api.js';
import { X, Archive, FileText, AlertTriangle, AlertCircle, RotateCcw } from 'lucide-react';

const ApproveRetirementModal = ({ isOpen, onClose, onSuccess, request }) => {
  const [retirementRemarks, setRetirementRemarks] = useState('');
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [mode, setMode] = useState('APPROVE'); // 'APPROVE' | 'RETURN'

  useEffect(() => {
    setRetirementRemarks('');
    setReviewRemarks('');
    setError('');
    setConfirmed(false);
    setMode('APPROVE');
  }, [isOpen, request]);

  if (!isOpen || !request) return null;

  const handleApprove = async (e) => {
    e.preventDefault();
    if (!confirmed) {
      setError('Please confirm that you have reviewed the maintenance recommendation');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await maintenanceService.approveRetirement(request._id, { retirementRemarks });
      onSuccess(
        `Asset '${request.asset?.assetId}' has been RETIRED and is ready for Phase 3 recycling workflow.`
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to approve retirement');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnReview = async (e) => {
    e.preventDefault();
    if (!reviewRemarks.trim()) {
      setError('Please provide remarks explaining why the recommendation is returned for review');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await maintenanceService.returnForReview(request._id, { reviewRemarks });
      onSuccess(
        `Recycling recommendation for '${request.asset?.assetId}' has been returned to Maintenance for review.`
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to return recommendation for review');
    } finally {
      setSubmitting(false);
    }
  };

  const asset = request.asset;

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: '540px' }}>
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Archive className="w-5 h-5 text-amber-400" />
            <h2 className="modal-title">Review Recycling Recommendation</h2>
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
          <span className="status-badge" style={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)' }}>
            RECYCLE RECOMMENDED
          </span>
        </div>

        {/* Maintenance recommendation */}
        <div
          style={{
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: '10px',
            padding: '0.85rem 1rem',
            marginBottom: '0.75rem',
          }}
        >
          <p style={{ fontSize: '0.75rem', color: '#f87171', fontWeight: 600, marginBottom: '0.25rem' }}>
            🔧 Maintenance Staff Recommendation:
          </p>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>
            {request.recycleRemarks || request.diagnosisRemarks || 'Asset is beyond repair and should be recycled.'}
          </p>
          {request.assignedTo && (
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
              Recommended by: <strong>{request.assignedTo.name || 'Maintenance Staff'}</strong>
            </p>
          )}
        </div>

        {/* Mode Selector Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <button
            type="button"
            onClick={() => { setMode('APPROVE'); setError(''); }}
            style={{
              flex: 1,
              padding: '0.5rem',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
              background: mode === 'APPROVE' ? 'rgba(245,158,11,0.2)' : 'var(--bg-input)',
              color: mode === 'APPROVE' ? '#fbbf24' : 'var(--text-muted)',
              border: `1px solid ${mode === 'APPROVE' ? 'rgba(245,158,11,0.4)' : 'var(--border-color)'}`,
            }}
          >
            📦 Approve Retirement
          </button>
          <button
            type="button"
            onClick={() => { setMode('RETURN'); setError(''); }}
            style={{
              flex: 1,
              padding: '0.5rem',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
              background: mode === 'RETURN' ? 'rgba(99,102,241,0.2)' : 'var(--bg-input)',
              color: mode === 'RETURN' ? '#a5b4fc' : 'var(--text-muted)',
              border: `1px solid ${mode === 'RETURN' ? 'rgba(99,102,241,0.4)' : 'var(--border-color)'}`,
            }}
          >
            ↩️ Return for Review
          </button>
        </div>

        {error && (
          <div className="alert-error">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {mode === 'APPROVE' ? (
          <form onSubmit={handleApprove} className="modal-form">
            <div className="input-group">
              <label>Organization Remarks (optional)</label>
              <div className="input-field-wrapper">
                <FileText className="input-icon" />
                <textarea
                  value={retirementRemarks}
                  onChange={(e) => setRetirementRemarks(e.target.value)}
                  placeholder="Optional: Add any organizational notes about this retirement decision..."
                  rows={2}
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

            {/* Confirmation checkbox */}
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.6rem',
                cursor: 'pointer',
                padding: '0.75rem',
                background: confirmed ? 'rgba(16,185,129,0.08)' : 'var(--bg-input)',
                border: `1px solid ${confirmed ? 'rgba(16,185,129,0.25)' : 'var(--border-color)'}`,
                borderRadius: '10px',
                transition: 'all 0.15s',
              }}
            >
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                style={{ marginTop: '0.15rem', flexShrink: 0 }}
              />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-main)', lineHeight: 1.5 }}>
                I confirm that I approve the retirement of <strong>{asset?.name}</strong> ({asset?.assetId}).
                This asset will be marked <strong>RETIRED</strong> and ready for Phase 3 recycling workflow.
              </span>
            </label>

            <div className="modal-actions-footer">
              <button type="button" className="btn-cancel-modal" onClick={onClose} disabled={submitting}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !confirmed}
                style={{
                  background: confirmed
                    ? 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)'
                    : 'var(--bg-input)',
                  color: confirmed ? '#fff' : 'var(--text-muted)',
                  border: `1px solid ${confirmed ? 'transparent' : 'var(--border-color)'}`,
                  borderRadius: '10px',
                  padding: '0.6rem 1.5rem',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  cursor: submitting || !confirmed ? 'not-allowed' : 'pointer',
                  opacity: submitting ? 0.7 : 1,
                }}
              >
                {submitting ? 'Processing...' : '📦 Approve Retirement'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleReturnReview} className="modal-form">
            <div className="input-group">
              <label>Reason for Returning to Maintenance <span style={{ color: '#ef4444' }}>*</span></label>
              <div className="input-field-wrapper">
                <FileText className="input-icon" />
                <textarea
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder="Explain why this asset should be reconsidered for repair instead of recycling..."
                  rows={3}
                  required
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

            <div className="modal-actions-footer">
              <button type="button" className="btn-cancel-modal" onClick={onClose} disabled={submitting}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !reviewRemarks.trim()}
                style={{
                  background: reviewRemarks.trim()
                    ? 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)'
                    : 'var(--bg-input)',
                  color: reviewRemarks.trim() ? '#fff' : 'var(--text-muted)',
                  border: `1px solid ${reviewRemarks.trim() ? 'transparent' : 'var(--border-color)'}`,
                  borderRadius: '10px',
                  padding: '0.6rem 1.5rem',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  cursor: submitting || !reviewRemarks.trim() ? 'not-allowed' : 'pointer',
                  opacity: submitting ? 0.7 : 1,
                }}
              >
                {submitting ? 'Processing...' : '↩️ Return for Review'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ApproveRetirementModal;
