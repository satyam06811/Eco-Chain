import React, { useState, useEffect } from 'react';
import { recyclingService } from '../services/api.js';
import {
  X,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Building,
  Calendar,
  User as UserIcon,
  ExternalLink,
  ShieldCheck,
  PackageCheck,
  FileText,
} from 'lucide-react';

const ConfirmReceiptModal = ({ isOpen, onClose, onSuccess, asset }) => {
  const [remarks, setRemarks] = useState('');
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRemarks('');
      setConfirmedCheck(false);
      setError('');
    }
  }, [isOpen, asset]);

  if (!isOpen || !asset) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!confirmedCheck) {
      return setError('You must check the confirmation box to verify physical receipt');
    }

    setSubmitting(true);
    try {
      await recyclingService.confirmReceipt(asset._id, {
        receiptNotes: remarks.trim(),
      });
      onSuccess(`Physical receipt confirmed for asset '${asset.assetId}'. Status set to RECEIVED.`);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to confirm asset receipt');
    } finally {
      setSubmitting(false);
    }
  };

  const handoverInfo = asset.handoverDetails || {};

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="modal-title">Confirm Asset Receipt: {asset.assetId}</h2>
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
              Institution Dept: {asset.department} • S/N: {asset.serialNumber}
            </p>
          </div>
          <span className="status-badge status-handed_over">HANDED_OVER</span>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert-error my-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Custody & Handover Proof Summary */}
        <div className="workflow-info-card my-2" style={{ background: 'rgba(16, 185, 129, 0.06)', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
          <div className="card-header">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h3 className="text-emerald-300">Incoming Handover Manifest Summary</h3>
          </div>
          <div className="workflow-grid text-xs">
            <div className="wf-item">
              <span className="wf-label">Handover Date:</span>
              <span className="wf-val">
                {handoverInfo.handoverDate ? new Date(handoverInfo.handoverDate).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            <div className="wf-item">
              <span className="wf-label">Handed Over By:</span>
              <span className="wf-val">{handoverInfo.handedOverBy?.name || 'Institution Administrator'}</span>
            </div>
            <div className="wf-item">
              <span className="wf-label">Attached Proof Document:</span>
              {handoverInfo.proofFile ? (
                <a
                  href={handoverInfo.proofFile}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:underline font-semibold flex items-center gap-1"
                >
                  <FileCheck className="w-3.5 h-3.5" /> View Manifest Proof ({handoverInfo.proofFileType || 'Doc'}) <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="text-gray-400">No proof attached</span>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Remarks */}
          <div className="input-group">
            <label>Recycler Verification Remarks / Inspection Notes</label>
            <div className="input-field-wrapper">
              <FileText className="input-icon" />
              <input
                type="text"
                placeholder="e.g. Physical serial number verified against manifest. Equipment accepted into facility processing bay."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          </div>

          {/* Mandatory Confirmation Checkbox */}
          <div className="confirm-checkbox-card">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmedCheck}
                onChange={(e) => setConfirmedCheck(e.target.checked)}
                className="w-5 h-5 mt-0.5 accent-emerald-500 rounded cursor-pointer"
                required
              />
              <span className="text-xs text-gray-200 leading-relaxed font-semibold">
                I explicitly confirm that our authorized recycling facility has physically received, inspected, and accepted legal custody of electronic asset <strong>"{asset.name}"</strong> ({asset.assetId}).
              </span>
            </label>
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
            <button
              type="submit"
              className="btn-submit-form"
              disabled={submitting || !confirmedCheck}
            >
              {submitting ? 'Confirming Receipt...' : 'Confirm Physical Receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ConfirmReceiptModal;
