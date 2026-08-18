import React, { useState, useEffect } from 'react';
import { assetService } from '../services/api.js';
import {
  X,
  PlusCircle,
  Edit3,
  Cpu,
  AlertCircle,
  Calendar,
  Building,
  MapPin,
  Tag,
  Hash,
  CheckCircle2,
} from 'lucide-react';

const ASSET_TYPES = [
  { value: 'COMPUTER', label: 'Computer / Desktop', prefix: 'COMP' },
  { value: 'LAPTOP', label: 'Laptop', prefix: 'LAP' },
  { value: 'PRINTER', label: 'Printer', prefix: 'PRI' },
  { value: 'PROJECTOR', label: 'Projector', prefix: 'PROJ' },
  { value: 'UPS', label: 'UPS', prefix: 'UPS' },
  { value: 'BATTERY', label: 'Battery Unit', prefix: 'BAT' },
  { value: 'MONITOR', label: 'Monitor / Display', prefix: 'MON' },
  { value: 'SERVER', label: 'Server Unit', prefix: 'SRV' },
  { value: 'NETWORKING', label: 'Networking Hardware', prefix: 'NET' },
  { value: 'SMARTPHONE', label: 'Mobile / Tablet', prefix: 'MOB' },
  { value: 'PCB', label: 'Circuit / PCB Unit', prefix: 'PCB' },
  { value: 'OTHER', label: 'Other E-Waste Asset', prefix: 'AST' },
];

const DEPARTMENTS = [
  'Computer Science & Engg',
  'Information Technology',
  'Electronics & Comm Engg',
  'Electrical & Electronics',
  'Mechanical Engineering',
  'Civil Engineering',
  'Administration & Office',
  'Central Library',
  'Research & Innovation Lab',
  'Finance & Accounts',
];

const CONDITIONS = [
  { value: 'WORKING', label: 'Working / Good Condition' },
  { value: 'DEFECTIVE', label: 'Defective / Needs Repair' },
  { value: 'DAMAGED', label: 'Physical Damage' },
  { value: 'OBSOLETE', label: 'Obsolete / Outdated' },
  { value: 'CANNIBALIZED', label: 'Cannibalized / Spare Parts' },
];

const AssetFormModal = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  const isEditing = !!initialData;

  const [formData, setFormData] = useState({
    name: '',
    type: 'COMPUTER',
    brand: '',
    model: '',
    serialNumber: '',
    department: 'Computer Science & Engg',
    location: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    condition: 'WORKING',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmPrompt, setConfirmPrompt] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        type: initialData.type || 'COMPUTER',
        brand: initialData.brand || '',
        model: initialData.model || '',
        serialNumber: initialData.serialNumber || '',
        department: initialData.department || 'Computer Science & Engg',
        location: initialData.location || '',
        purchaseDate: initialData.purchaseDate
          ? new Date(initialData.purchaseDate).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
        condition: initialData.condition || 'WORKING',
      });
    } else {
      setFormData({
        name: '',
        type: 'COMPUTER',
        brand: '',
        model: '',
        serialNumber: '',
        department: 'Computer Science & Engg',
        location: '',
        purchaseDate: new Date().toISOString().split('T')[0],
        condition: 'WORKING',
      });
    }
    setError('');
    setConfirmPrompt(false);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const getExpectedPrefix = () => {
    const found = ASSET_TYPES.find((t) => t.value === formData.type);
    return found ? `${found.prefix}-AUTO` : 'AST-AUTO';
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setError('');

    // Pre-submit validation
    if (!formData.name.trim()) return setError('Asset Name is required');
    if (!formData.brand.trim()) return setError('Brand is required');
    if (!formData.model.trim()) return setError('Model is required');
    if (!formData.serialNumber.trim()) return setError('Serial Number is required');
    if (!formData.location.trim()) return setError('Location / Room Number is required');

    // Show confirmation dialog before processing
    setConfirmPrompt(true);
  };

  const executeSave = async () => {
    setSubmitting(true);
    setError('');

    try {
      if (isEditing) {
        await assetService.updateAsset(initialData._id, formData);
        onSuccess(`Asset '${initialData.assetId}' updated successfully!`);
      } else {
        const response = await assetService.createAsset(formData);
        onSuccess(
          `New asset '${response.asset.name}' registered with ID ${response.asset.assetId}!`
        );
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save asset. Please check fields.');
    } finally {
      setSubmitting(false);
      setConfirmPrompt(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        {/* Modal Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            {isEditing ? (
              <Edit3 className="w-5 h-5 text-indigo-400" />
            ) : (
              <PlusCircle className="w-5 h-5 text-emerald-400" />
            )}
            <h2 className="modal-title">
              {isEditing ? `Edit Asset (${initialData.assetId})` : 'Register New Hardware Asset'}
            </h2>
          </div>
          <button onClick={onClose} className="modal-close-btn" disabled={submitting}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auto ID Preview Banner */}
        {!isEditing && (
          <div className="auto-id-banner">
            <Hash className="w-4 h-4 text-emerald-400" />
            <span>
              Auto-Generated ID Format: <strong>{getExpectedPrefix()}</strong> (Status: <code>ACTIVE</code>)
            </span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="alert-error">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Confirmation Overlay Prompt */}
        {confirmPrompt ? (
          <div className="confirm-prompt-box">
            <div className="confirm-prompt-header">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              <h3>Confirm Asset Save</h3>
            </div>
            <p>
              Are you sure you want to {isEditing ? 'update metadata for' : 'register'} asset{' '}
              <strong>"{formData.name}"</strong> ({formData.brand} {formData.model}) under department{' '}
              <strong>"{formData.department}"</strong>?
            </p>
            <div className="confirm-buttons-group">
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
                className="btn-confirm-save"
                onClick={executeSave}
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Confirm & Save'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} className="modal-form">
            {/* Asset Name & Type */}
            <div className="form-grid-2">
              <div className="input-group">
                <label>Asset Name *</label>
                <div className="input-field-wrapper">
                  <Cpu className="input-icon" />
                  <input
                    type="text"
                    name="name"
                    placeholder="e.g. Dell Latitude 5420 Workstation"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Asset Hardware Type *</label>
                <select name="type" value={formData.type} onChange={handleChange} required>
                  {ASSET_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label} ({t.prefix})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Brand, Model & Serial Number */}
            <div className="form-grid-3">
              <div className="input-group">
                <label>Brand / Manufacturer *</label>
                <input
                  type="text"
                  name="brand"
                  placeholder="e.g. Dell, HP, Lenovo, Epson"
                  value={formData.brand}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="input-group">
                <label>Model Number *</label>
                <input
                  type="text"
                  name="model"
                  placeholder="e.g. Latitude 5420, LaserJet Pro"
                  value={formData.model}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="input-group">
                <label>Serial Number (Unique) *</label>
                <input
                  type="text"
                  name="serialNumber"
                  placeholder="e.g. SN-88492019-X"
                  value={formData.serialNumber}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            {/* Department & Location */}
            <div className="form-grid-2">
              <div className="input-group">
                <label>Assigned Department *</label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  required
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label>Location / Room / Lab *</label>
                <div className="input-field-wrapper">
                  <MapPin className="input-icon" />
                  <input
                    type="text"
                    name="location"
                    placeholder="e.g. Block B - Lab 304, Server Room 1"
                    value={formData.location}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Purchase Date & Condition */}
            <div className="form-grid-2">
              <div className="input-group">
                <label>Purchase Date *</label>
                <div className="input-field-wrapper">
                  <Calendar className="input-icon" />
                  <input
                    type="date"
                    name="purchaseDate"
                    value={formData.purchaseDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Hardware Condition *</label>
                <select
                  name="condition"
                  value={formData.condition}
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
            </div>

            {/* Modal Actions */}
            <div className="modal-actions-footer">
              <button
                type="button"
                className="btn-cancel-modal"
                onClick={onClose}
                disabled={submitting}
              >
                Cancel
              </button>
              <button type="submit" className="btn-submit-modal" disabled={submitting}>
                {isEditing ? 'Save Changes' : 'Register Asset'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AssetFormModal;
