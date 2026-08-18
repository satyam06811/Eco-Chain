import React, { useState, useEffect } from 'react';
import { recyclingService } from '../services/api.js';
import {
  X,
  RefreshCw,
  Calendar,
  AlertCircle,
  CheckCircle2,
  FileText,
  Flame,
  Layers,
} from 'lucide-react';

const RECYCLING_METHODS = [
  'Hydrometallurgical & Smelting',
  'Mechanical Shredding & Magnetic Separation',
  'Disassembly & Component Harvesting',
  'Pyrometallurgical Material Extraction',
  'Chemical Leaching & Gold Recovery',
  'Thermal Processing & De-soldering',
];

const MATERIAL_CATEGORIES = [
  'Precious Metals & High-Grade PCBs',
  'Plastics, Polymers & CRT Glass',
  'Ferrous & Non-Ferrous Base Metals',
  'Lithium-Ion / Heavy Metal Batteries',
  'Mixed E-Waste Bulk Scrap',
];

const RecycleAssetModal = ({ isOpen, onClose, onSuccess, asset }) => {
  const [formData, setFormData] = useState({
    recyclingDate: new Date().toISOString().split('T')[0],
    recyclingMethod: RECYCLING_METHODS[0],
    materialCategory: MATERIAL_CATEGORIES[0],
    outcome: '',
    remarks: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormData({
        recyclingDate: new Date().toISOString().split('T')[0],
        recyclingMethod: RECYCLING_METHODS[0],
        materialCategory: MATERIAL_CATEGORIES[0],
        outcome: '',
        remarks: '',
      });
      setError('');
    }
  }, [isOpen, asset]);

  if (!isOpen || !asset) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await recyclingService.completeRecycling(asset._id, formData);
      onSuccess(`Asset '${asset.assetId}' successfully processed & marked as RECYCLED`);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to process asset recycling');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-400" />
            <h2 className="modal-title">Mark Asset Recycled: {asset.assetId}</h2>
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
          <span className="status-badge status-recycling">RECYCLING_IN_PROGRESS</span>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert-error my-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Recycling Process Method */}
          <div className="input-group">
            <label>Recycling Method / Extraction Process *</label>
            <div className="input-field-wrapper">
              <Flame className="input-icon" />
              <select
                name="recyclingMethod"
                value={formData.recyclingMethod}
                onChange={handleChange}
                required
              >
                {RECYCLING_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Material Category */}
          <div className="input-group">
            <label>Primary Material / Scrap Category *</label>
            <div className="input-field-wrapper">
              <Layers className="input-icon" />
              <select
                name="materialCategory"
                value={formData.materialCategory}
                onChange={handleChange}
                required
              >
                {MATERIAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Recycling Date */}
          <div className="input-group">
            <label>Completion Date *</label>
            <div className="input-field-wrapper">
              <Calendar className="input-icon" />
              <input
                type="date"
                name="recyclingDate"
                value={formData.recyclingDate}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Remarks */}
          <div className="input-group">
            <label>Recycling Execution Remarks / Batch Log Notes</label>
            <div className="input-field-wrapper">
              <FileText className="input-icon" />
              <input
                type="text"
                name="remarks"
                placeholder="e.g. Hardware completely shredded & metals extracted in Batch #9021"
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
            <button
              type="submit"
              className="btn-submit-form"
              style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}
              disabled={submitting}
            >
              {submitting ? 'Processing...' : 'Confirm Asset RECYCLED'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RecycleAssetModal;
