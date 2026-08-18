import React, { useState, useEffect } from 'react';
import { recyclingService } from '../services/api.js';
import {
  X,
  Award,
  Calendar,
  AlertCircle,
  FileCheck,
  Upload,
  Hash,
  FileText,
} from 'lucide-react';

const UploadCertificateModal = ({ isOpen, onClose, onSuccess, asset }) => {
  const [formData, setFormData] = useState({
    certificateNumber: '',
    certificateDate: new Date().toISOString().split('T')[0],
    certificateFile: '',
    certificateFileType: 'PDF',
    remarks: '',
  });

  const [fileName, setFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && asset) {
      const year = new Date().getFullYear();
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      setFormData({
        certificateNumber: `CERT-${year}-${randomNum}`,
        certificateDate: new Date().toISOString().split('T')[0],
        certificateFile: '',
        certificateFileType: 'PDF',
        remarks: '',
      });
      setFileName('');
      setError('');
    }
  }, [isOpen, asset]);

  if (!isOpen || !asset) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // File Size Validation: Max 5MB
    if (file.size > 5 * 1024 * 1024) {
      return setError('Certificate file size exceeds 5MB limit. Please upload a smaller document.');
    }

    const fileExt = file.name.split('.').pop().toUpperCase();
    const allowed = ['PDF', 'JPG', 'JPEG', 'PNG'];
    if (!allowed.includes(fileExt)) {
      return setError(`Invalid file format '${fileExt}'. Allowed formats: PDF, JPG, JPEG, PNG`);
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData({
        ...formData,
        certificateFile: reader.result,
        certificateFileType: fileExt === 'JPG' ? 'JPEG' : fileExt,
      });
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.certificateFile) {
      return setError('Certificate document file (PDF or Image) is required');
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        certificateUrl: formData.certificateFile,
      };
      const response = await recyclingService.uploadCertificate(asset._id, payload);
      onSuccess(
        `Official Recycling Certificate '${response.certificate?.certificateNumber || formData.certificateNumber}' uploaded! Status set to CERTIFIED.`
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to upload recycling certificate');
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
            <Award className="w-5 h-5 text-emerald-400" />
            <h2 className="modal-title">Upload Certificate: {asset.assetId}</h2>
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
          <span className="status-badge status-recycled">RECYCLED</span>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert-error my-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Certificate Number & Date */}
          <div className="form-grid-2">
            <div className="input-group">
              <label>Certificate Number *</label>
              <div className="input-field-wrapper">
                <Hash className="input-icon" />
                <input
                  type="text"
                  name="certificateNumber"
                  value={formData.certificateNumber}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label>Certificate Issue Date *</label>
              <div className="input-field-wrapper">
                <Calendar className="input-icon" />
                <input
                  type="date"
                  name="certificateDate"
                  value={formData.certificateDate}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          {/* Certificate Document Upload */}
          <div className="documents-section-box">
            <label className="text-xs font-bold uppercase text-gray-300">
              Attach Official CPCB Recycling Certificate * (PDF, JPG, PNG - Max 5MB)
            </label>
            <div className="flex items-center gap-3 mt-1">
              <label className="btn-add-doc flex items-center cursor-pointer">
                <Upload className="w-4 h-4 mr-1.5 inline" /> Select Certificate File
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {fileName ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                  <FileCheck className="w-4 h-4" />
                  <span>{fileName} ({formData.certificateFileType})</span>
                </div>
              ) : (
                <span className="text-xs text-gray-400">No certificate document selected</span>
              )}
            </div>

            {/* Thumbnail Preview */}
            {formData.certificateFile && formData.certificateFileType !== 'PDF' && (
              <div className="proof-preview-thumb mt-2">
                <img src={formData.certificateFile} alt="Cert Preview" className="h-20 rounded border border-gray-700" />
              </div>
            )}
          </div>

          {/* Remarks */}
          <div className="input-group">
            <label>Certificate Remarks / Compliance Notes</label>
            <div className="input-field-wrapper">
              <FileText className="input-icon" />
              <input
                type="text"
                name="remarks"
                placeholder="e.g. Compliant with CPCB E-Waste Management Rules 2022"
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
              disabled={submitting}
            >
              {submitting ? 'Uploading Certificate...' : 'Upload & Mark CERTIFIED'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadCertificateModal;
