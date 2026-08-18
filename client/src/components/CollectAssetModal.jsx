import React, { useState, useEffect } from 'react';
import { assetService } from '../services/api.js';
import {
  X,
  Truck,
  Calendar,
  MapPin,
  FileText,
  AlertCircle,
  CheckCircle2,
  PackageCheck,
} from 'lucide-react';

const CONDITIONS = [
  { value: 'DEFECTIVE', label: 'Defective / Needs Repair' },
  { value: 'DAMAGED', label: 'Physical Damage' },
  { value: 'OBSOLETE', label: 'Obsolete / Outdated' },
  { value: 'CANNIBALIZED', label: 'Cannibalized / Spare Parts' },
  { value: 'WORKING', label: 'Working / Good Condition' },
];

const CollectAssetModal = ({ isOpen, onClose, onSuccess, asset }) => {
  const [formData, setFormData] = useState({
    collectionDate: new Date().toISOString().split('T')[0],
    storageLocation: 'Central E-Waste Storage Depot, Facility 1',
    conditionAtCollection: 'DEFECTIVE',
    remarks: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmPrompt, setConfirmPrompt] = useState(false);

  useEffect(() => {
    if (asset) {
      setFormData({
        collectionDate: new Date().toISOString().split('T')[0],
        storageLocation: 'Central E-Waste Storage Depot, Facility 1',
        conditionAtCollection: asset.condition || 'DEFECTIVE',
        remarks: '',
      });
    }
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

    if (!formData.storageLocation.trim()) {
      return setError('Storage location is required');
    }

    setConfirmPrompt(true);
  };

  const executeCollect = async () => {
    setSubmitting(true);
    setError('');

    try {
      const response = await assetService.collectAsset(asset._id, formData);
      onSuccess(
        `Asset '${asset.assetId}' collected successfully (Collection ID: ${response.collectionRecord?.collectionId || 'COL-001'})`
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to collect asset');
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
            <Truck className="w-5 h-5 text-cyan-400" />
            <h2 className="modal-title">Collect Asset: {asset.assetId}</h2>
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
              Department: {asset.department} • Pickup Location: {asset.location}
            </p>
          </div>
          <span className="status-badge status-retired">RETIRED</span>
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
          <div className="confirm-prompt-box cyan">
            <div className="confirm-prompt-header">
              <PackageCheck className="w-6 h-6 text-cyan-400" />
              <h3>Confirm E-Waste Asset Pickup & Collection</h3>
            </div>
            <p>
              Are you sure you want to collect asset <strong>"{asset.name}"</strong> ({asset.assetId}) and transfer it to storage location <strong>"{formData.storageLocation}"</strong>?
            </p>
            <p className="text-xs text-gray-400">
              Condition at Collection: <strong>{formData.conditionAtCollection}</strong> | Date: {formData.collectionDate}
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
                className="btn-confirm-collect"
                onClick={executeCollect}
                disabled={submitting}
              >
                {submitting ? 'Collecting...' : 'Confirm & Mark COLLECTED'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} className="modal-form">
            {/* Storage Location & Collection Date */}
            <div className="form-grid-2">
              <div className="input-group">
                <label>Depot / Storage Location *</label>
                <div className="input-field-wrapper">
                  <MapPin className="input-icon" />
                  <input
                    type="text"
                    name="storageLocation"
                    placeholder="e.g. Central E-Waste Storage Depot, Facility 1"
                    value={formData.storageLocation}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Collection Date *</label>
                <div className="input-field-wrapper">
                  <Calendar className="input-icon" />
                  <input
                    type="date"
                    name="collectionDate"
                    value={formData.collectionDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Condition at Collection */}
            <div className="input-group">
              <label>Condition at Collection *</label>
              <select
                name="conditionAtCollection"
                value={formData.conditionAtCollection}
                onChange={handleChange}
                required
              >
                {CONDITIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Remarks */}
            <div className="input-group">
              <label>Collection Remarks / Transport Notes</label>
              <div className="input-field-wrapper">
                <FileText className="input-icon" />
                <input
                  type="text"
                  name="remarks"
                  placeholder="e.g. Pickup completed by logistics team, stored in Bay 3"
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
              <button type="submit" className="btn-submit-collect" disabled={submitting}>
                Proceed to Collect Asset
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default CollectAssetModal;
