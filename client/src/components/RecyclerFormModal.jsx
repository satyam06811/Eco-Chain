import React, { useState, useEffect } from 'react';
import { recyclerService } from '../services/api.js';
import {
  X,
  Building,
  Award,
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  FileText,
  AlertCircle,
  Plus,
  Trash2,
} from 'lucide-react';

const RecyclerFormModal = ({ isOpen, onClose, onSuccess, initialData }) => {
  const isEditing = !!initialData;

  const [formData, setFormData] = useState({
    companyName: '',
    licenseNumber: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    remarks: '',
    documents: [],
    acceptedCategories: [],
    serviceAvailable: true,
  });

  const [docName, setDocName] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        companyName: initialData.companyName || '',
        licenseNumber: initialData.licenseNumber || '',
        contactPerson: initialData.contactPerson || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        address: initialData.address || '',
        city: initialData.city || '',
        state: initialData.state || '',
        remarks: initialData.remarks || '',
        documents: initialData.documents || [],
        acceptedCategories: initialData.acceptedCategories || [],
        serviceAvailable: initialData.serviceAvailable !== undefined ? initialData.serviceAvailable : true,
      });
    } else {
      setFormData({
        companyName: '',
        licenseNumber: '',
        contactPerson: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        remarks: '',
        documents: [],
        acceptedCategories: [],
        serviceAvailable: true,
      });
    }
    setError('');
    setDocName('');
    setDocUrl('');
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleAddDocument = () => {
    if (!docName.trim() || !docUrl.trim()) {
      return setError('Document name and valid URL are required');
    }
    setFormData({
      ...formData,
      documents: [...formData.documents, { name: docName.trim(), url: docUrl.trim() }],
    });
    setDocName('');
    setDocUrl('');
    setError('');
  };

  const handleRemoveDocument = (index) => {
    const updatedDocs = formData.documents.filter((_, i) => i !== index);
    setFormData({ ...formData, documents: updatedDocs });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    const missing = [];
    if (!formData.companyName.trim()) missing.push('Company Name');
    if (!formData.licenseNumber.trim()) missing.push('CPCB License Number');
    if (!formData.contactPerson.trim()) missing.push('Contact Person');
    if (!formData.email.trim()) missing.push('Email Address');
    if (!formData.phone.trim()) missing.push('Phone Number');
    if (!formData.address.trim()) missing.push('Address');
    if (!formData.city.trim()) missing.push('City');
    if (!formData.state.trim()) missing.push('State');

    if (missing.length > 0) {
      return setError(`Missing required fields: ${missing.join(', ')}`);
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        await recyclerService.updateRecycler(initialData._id, formData);
        onSuccess(`Recycler '${formData.companyName}' updated successfully`);
      } else {
        await recyclerService.createRecycler(formData);
        onSuccess(`Recycler '${formData.companyName}' registered successfully`);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Operation failed');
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
            <Building className="w-5 h-5 text-emerald-400" />
            <h2 className="modal-title">
              {isEditing ? `Edit Recycler: ${formData.companyName}` : 'Register Authorized E-Waste Recycler'}
            </h2>
          </div>
          <button onClick={onClose} className="modal-close-btn" disabled={submitting}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert-error my-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Company Name & License Number */}
          <div className="form-grid-2">
            <div className="input-group">
              <label>Company / Facility Name *</label>
              <div className="input-field-wrapper">
                <Building className="input-icon" />
                <input
                  type="text"
                  name="companyName"
                  placeholder="e.g. GreenTech E-Waste Processors Pvt Ltd"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label>CPCB / State PCB License Number *</label>
              <div className="input-field-wrapper">
                <Award className="input-icon" />
                <input
                  type="text"
                  name="licenseNumber"
                  placeholder="e.g. CPCB/EW/2026/089"
                  value={formData.licenseNumber}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Contact Person, Email & Phone */}
          <div className="form-grid-3">
            <div className="input-group">
              <label>Contact Person *</label>
              <div className="input-field-wrapper">
                <UserIcon className="input-icon" />
                <input
                  type="text"
                  name="contactPerson"
                  placeholder="e.g. Rajesh Kumar"
                  value={formData.contactPerson}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label>Official Email *</label>
              <div className="input-field-wrapper">
                <Mail className="input-icon" />
                <input
                  type="email"
                  name="email"
                  placeholder="e.g. contact@greentech.org"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label>Phone Number *</label>
              <div className="input-field-wrapper">
                <Phone className="input-icon" />
                <input
                  type="text"
                  name="phone"
                  placeholder="e.g. +91 98765 43210"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Address, City, State */}
          <div className="form-grid-3">
            <div className="input-group">
              <label>Physical Facility Address *</label>
              <div className="input-field-wrapper">
                <MapPin className="input-icon" />
                <input
                  type="text"
                  name="address"
                  placeholder="e.g. Plot 42, Industrial Eco Park"
                  value={formData.address}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label>City *</label>
              <input
                type="text"
                name="city"
                placeholder="e.g. Bengaluru"
                value={formData.city}
                onChange={handleChange}
                required
              />
            </div>

            <div className="input-group">
              <label>State *</label>
              <input
                type="text"
                name="state"
                placeholder="e.g. Karnataka"
                value={formData.state}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Document Upload / Reference URLs */}
          <div className="documents-section-box">
            <label className="text-xs font-bold uppercase text-gray-300">
              Verification Documents (CPCB Certificate / Consent Form)
            </label>
            <div className="doc-input-grid mt-1">
              <input
                type="text"
                placeholder="Document Title (e.g. CPCB License PDF)"
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
              />
              <input
                type="text"
                placeholder="URL / File Link (e.g. https://docs.cpcb.gov.in/license.pdf)"
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
              />
              <button type="button" onClick={handleAddDocument} className="btn-add-doc">
                <Plus className="w-4 h-4 mr-1 inline" /> Add Doc
              </button>
            </div>

            {/* List of Attached Documents */}
            {formData.documents.length > 0 && (
              <div className="attached-docs-list mt-2">
                {formData.documents.map((doc, idx) => (
                  <div key={idx} className="doc-item">
                    <span className="doc-name">{doc.name}</span>
                    <a href={doc.url} target="_blank" rel="noopener noreferrer" className="doc-link">
                      {doc.url.substring(0, 30)}...
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRemoveDocument(idx)}
                      className="btn-remove-doc"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Remarks */}
          <div className="input-group">
            <label>Internal Audit Remarks / Licensing Notes</label>
            <input
              type="text"
              name="remarks"
              placeholder="e.g. CPCB license valid through 2028, authorized for hazardous PCB processing"
              value={formData.remarks}
              onChange={handleChange}
            />
          </div>

          {/* Phase 3: Accepted E-Waste Categories */}
          <div className="input-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
              Accepted E-Waste Categories
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                (Select all that apply)
              </span>
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {['LAPTOP', 'DESKTOP', 'COMPUTER', 'MONITOR', 'PRINTER', 'SERVER', 'NETWORKING',
                'SMARTPHONE', 'UPS', 'BATTERY', 'PROJECTOR', 'PCB', 'OTHER'].map((cat) => {
                const selected = formData.acceptedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      const next = selected
                        ? formData.acceptedCategories.filter((c) => c !== cat)
                        : [...formData.acceptedCategories, cat];
                      setFormData({ ...formData, acceptedCategories: next });
                    }}
                    style={{
                      padding: '0.25rem 0.65rem',
                      borderRadius: '9999px',
                      border: `1.5px solid ${selected ? 'rgba(16,185,129,0.5)' : 'rgba(100,116,139,0.3)'}`,
                      background: selected ? 'rgba(16,185,129,0.15)' : 'rgba(0,0,0,0.25)',
                      color: selected ? '#34d399' : 'var(--text-muted)',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Phase 3: Service Availability Toggle */}
          <div className="input-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label style={{ marginBottom: 0 }}>
              Currently Accepting Recycling Requests
              <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                Organisation Admins can only select facilities that are available
              </span>
            </label>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, serviceAvailable: !formData.serviceAvailable })}
              style={{
                padding: '0.35rem 0.9rem',
                borderRadius: '9999px',
                border: `1.5px solid ${formData.serviceAvailable ? 'rgba(16,185,129,0.4)' : 'rgba(100,116,139,0.3)'}`,
                background: formData.serviceAvailable ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.12)',
                color: formData.serviceAvailable ? '#34d399' : '#fca5a5',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {formData.serviceAvailable ? '✓ Available' : '✗ Unavailable'}
            </button>
          </div>

          {/* Footer Actions */}
          <div className="modal-actions-footer">
            <button
              type="button"
              className="btn-cancel-modal"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn-submit-form" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : isEditing
                ? 'Update Recycler Record'
                : 'Register Recycler'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RecyclerFormModal;
