import React, { useState, useEffect } from 'react';
import { maintenanceService } from '../services/api.js';
import {
  X,
  Search,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Calendar,
  Wrench,
  Recycle,
} from 'lucide-react';

const CONDITION_OPTIONS = ['WORKING', 'DEFECTIVE', 'DAMAGED', 'OBSOLETE', 'CANNIBALIZED'];

const InspectAssetModal = ({ isOpen, onClose, onSuccess, request }) => {
  const [formData, setFormData] = useState({
    inspectionCondition: 'DEFECTIVE',
    diagnosisRemarks: '',
    decision: '',
    repairDetails: '',
    recycleRemarks: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setFormData({
      inspectionCondition: 'DEFECTIVE',
      diagnosisRemarks: '',
      decision: '',
      repairDetails: '',
      recycleRemarks: '',
    });
    setError('');
  }, [isOpen, request]);

  if (!isOpen || !request) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.decision) {
      setError('Please select a decision: REPAIR or RECYCLE');
      return;
    }
    if (!formData.diagnosisRemarks.trim()) {
      setError('Diagnosis remarks are required');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await maintenanceService.submitInspection(request._id, formData);
      const action = formData.decision === 'REPAIR' ? 'Repair started' : 'Recycling recommended';
      onSuccess(`Inspection submitted for ${request.asset?.assetId || 'asset'}. ${action}.`);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to submit inspection');
    } finally {
      setSubmitting(false);
    }
  };

  const asset = request.asset;

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: '580px' }}>
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-indigo-400" />
            <h2 className="modal-title">Asset Inspection: {request.requestId}</h2>
          </div>
          <button onClick={onClose} className="modal-close-btn" disabled={submitting}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Asset & Problem Info */}
        <div
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '1rem',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
            <div>
              <span className="asset-type-badge" style={{ marginBottom: '0.25rem', display: 'inline-block' }}>
                {asset?.type}
              </span>
              <h3 style={{ fontWeight: 700, color: 'var(--text-main)', margin: '0.25rem 0 0.1rem' }}>
                {asset?.name}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {asset?.brand} {asset?.model} · {asset?.department}
              </p>
            </div>
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                background: `${request.priority === 'CRITICAL' ? 'rgba(239,68,68,0.15)' : request.priority === 'HIGH' ? 'rgba(249,115,22,0.15)' : 'rgba(251,191,36,0.12)'}`,
                color: request.priority === 'CRITICAL' ? '#ef4444' : request.priority === 'HIGH' ? '#f97316' : '#fbbf24',
                border: '1px solid currentColor',
                whiteSpace: 'nowrap',
              }}
            >
              {request.priority} PRIORITY
            </span>
          </div>
          <div
            style={{
              marginTop: '0.75rem',
              padding: '0.6rem 0.85rem',
              background: 'rgba(245,158,11,0.08)',
              borderRadius: '8px',
              border: '1px solid rgba(245,158,11,0.2)',
            }}
          >
            <p style={{ fontSize: '0.75rem', color: '#fbbf24', fontWeight: 600, marginBottom: '0.2rem' }}>
              Reported Problem:
            </p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-main)' }}>
              {request.problemDescription}
            </p>
          </div>
        </div>

        {error && (
          <div className="alert-error">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Inspection Condition */}
          <div className="input-group">
            <label>Asset Condition (after inspection) *</label>
            <select
              name="inspectionCondition"
              value={formData.inspectionCondition}
              onChange={handleChange}
              required
            >
              {CONDITION_OPTIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Diagnosis */}
          <div className="input-group">
            <label>Diagnosis / Technical Findings *</label>
            <div className="input-field-wrapper">
              <FileText className="input-icon" />
              <textarea
                name="diagnosisRemarks"
                placeholder="Describe the technical findings, root cause, and scope of damage..."
                value={formData.diagnosisRemarks}
                onChange={handleChange}
                required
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

          {/* Decision */}
          <div className="input-group">
            <label>Maintenance Decision *</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              {/* REPAIR */}
              <button
                type="button"
                onClick={() => setFormData({ ...formData, decision: 'REPAIR' })}
                style={{
                  padding: '1rem',
                  borderRadius: '12px',
                  border: `2px solid ${formData.decision === 'REPAIR' ? '#60a5fa' : 'var(--border-color)'}`,
                  background: formData.decision === 'REPAIR' ? 'rgba(37,99,235,0.15)' : 'var(--bg-input)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.15s',
                }}
              >
                <Wrench style={{ width: '1.5rem', height: '1.5rem', color: '#60a5fa' }} />
                <span style={{ fontWeight: 700, color: '#60a5fa', fontSize: '0.9rem' }}>REPAIR</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  Asset can be fixed and returned to service
                </span>
              </button>

              {/* RECYCLE */}
              <button
                type="button"
                onClick={() => setFormData({ ...formData, decision: 'RECYCLE' })}
                style={{
                  padding: '1rem',
                  borderRadius: '12px',
                  border: `2px solid ${formData.decision === 'RECYCLE' ? '#f87171' : 'var(--border-color)'}`,
                  background: formData.decision === 'RECYCLE' ? 'rgba(239,68,68,0.12)' : 'var(--bg-input)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.15s',
                }}
              >
                <Recycle style={{ width: '1.5rem', height: '1.5rem', color: '#f87171' }} />
                <span style={{ fontWeight: 700, color: '#f87171', fontSize: '0.9rem' }}>RECYCLE</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  Asset is beyond repair — recommend recycling
                </span>
              </button>
            </div>
          </div>

          {/* Conditional: repair details */}
          {formData.decision === 'REPAIR' && (
            <div className="input-group">
              <label>Repair Plan / Estimated Work</label>
              <div className="input-field-wrapper">
                <Wrench className="input-icon" />
                <input
                  type="text"
                  name="repairDetails"
                  placeholder="e.g. Replace motherboard, reinstall OS, estimated 2 days"
                  value={formData.repairDetails}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}

          {/* Conditional: recycle remarks */}
          {formData.decision === 'RECYCLE' && (
            <div className="input-group">
              <label>Recycling Justification *</label>
              <div className="input-field-wrapper">
                <Recycle className="input-icon" />
                <textarea
                  name="recycleRemarks"
                  placeholder="Explain why the asset cannot be repaired and must be recycled..."
                  value={formData.recycleRemarks}
                  onChange={handleChange}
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
          )}

          <div className="modal-actions-footer">
            <button type="button" className="btn-cancel-modal" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !formData.decision}
              style={{
                background: formData.decision === 'REPAIR'
                  ? 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)'
                  : formData.decision === 'RECYCLE'
                  ? 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)'
                  : 'var(--bg-input)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '0.6rem 1.5rem',
                fontWeight: 700,
                fontSize: '0.875rem',
                cursor: submitting || !formData.decision ? 'not-allowed' : 'pointer',
                opacity: submitting || !formData.decision ? 0.6 : 1,
              }}
            >
              {submitting
                ? 'Submitting...'
                : formData.decision === 'REPAIR'
                ? '🔧 Submit — Start Repair'
                : formData.decision === 'RECYCLE'
                ? '♻️ Submit — Recommend Recycling'
                : 'Select a Decision First'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default InspectAssetModal;
