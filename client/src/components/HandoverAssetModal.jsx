import React, { useState, useEffect } from 'react';
import { assetService, recyclerService } from '../services/api.js';
import {
  X,
  RefreshCw,
  Calendar,
  Building,
  User as UserIcon,
  FileText,
  Upload,
  AlertCircle,
  CheckCircle2,
  FileCheck,
  ShieldCheck,
  Eye,
} from 'lucide-react';

const HandoverAssetModal = ({ isOpen, onClose, onSuccess, asset }) => {
  const [verifiedRecyclers, setVerifiedRecyclers] = useState([]);
  const [loadingRecyclers, setLoadingRecyclers] = useState(true);

  const [formData, setFormData] = useState({
    recyclerId: '',
    handoverDate: new Date().toISOString().split('T')[0],
    receivedByName: '',
    proofFile: '',
    proofFileType: 'PNG',
    remarks: '',
  });

  const [fileName, setFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmPrompt, setConfirmPrompt] = useState(false);

  useEffect(() => {
    if (isOpen && asset) {
      fetchVerifiedRecyclers();
      setFormData({
        recyclerId: '',
        handoverDate: new Date().toISOString().split('T')[0],
        receivedByName: '',
        proofFile: '',
        proofFileType: 'PNG',
        remarks: '',
      });
      setFileName('');
      setError('');
      setConfirmPrompt(false);
    }
  }, [isOpen, asset]);

  const fetchVerifiedRecyclers = async () => {
    setLoadingRecyclers(true);
    try {
      // Query ONLY VERIFIED Recyclers
      const response = await recyclerService.getRecyclers({ status: 'VERIFIED' });
      setVerifiedRecyclers(response.recyclers || []);
      if (response.recyclers && response.recyclers.length > 0) {
        setFormData((prev) => ({ ...prev, recyclerId: response.recyclers[0]._id }));
      }
    } catch (err) {
      console.error('[Failed to fetch verified recyclers]:', err);
    } finally {
      setLoadingRecyclers(false);
    }
  };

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
      return setError('File size exceeds 5MB limit. Please upload a smaller document or image.');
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
        proofFile: reader.result,
        proofFileType: fileExt === 'JPG' ? 'JPEG' : fileExt,
      });
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!formData.recyclerId) {
      return setError('Please select a verified recycler facility');
    }

    if (!formData.proofFile) {
      return setError('Handover proof document/file (PDF or Image) is required');
    }

    setConfirmPrompt(true);
  };

  const executeHandover = async () => {
    setSubmitting(true);
    setError('');

    try {
      const response = await assetService.handoverAsset(asset._id, formData);
      onSuccess(
        `Asset '${asset.assetId}' successfully HANDED OVER to recycler`
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to complete custody handover');
    } finally {
      setSubmitting(false);
      setConfirmPrompt(false);
    }
  };

  const selectedRecyclerObj = verifiedRecyclers.find((r) => r._id === formData.recyclerId);

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-purple-400" />
            <h2 className="modal-title">Custody Handover: {asset.assetId}</h2>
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
              Current Location: {asset.location} • Dept: {asset.department}
            </p>
          </div>
          <span className="status-badge status-collected">COLLECTED</span>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert-error my-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Confirmation Step */}
        {confirmPrompt ? (
          <div className="confirm-prompt-box warning">
            <div className="confirm-prompt-header">
              <ShieldCheck className="w-6 h-6 text-purple-400" />
              <h3>Confirm E-Waste Custody Handover</h3>
            </div>
            <p>
              Are you sure you want to transfer legal custody of asset{' '}
              <strong>"{asset.name}"</strong> ({asset.assetId}) to VERIFIED recycler{' '}
              <strong className="text-purple-400">"{selectedRecyclerObj?.companyName}"</strong>?
            </p>
            <p className="text-xs text-gray-400">
              CPCB License: <strong>{selectedRecyclerObj?.licenseNumber}</strong> | Date: {formData.handoverDate}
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
                className="btn-confirm-retire"
                style={{ background: '#a855f7', color: '#ffffff' }}
                onClick={executeHandover}
                disabled={submitting}
              >
                {submitting ? 'Executing Handover...' : 'Confirm & Mark HANDED_OVER'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} className="modal-form">
            {/* Recycler Dropdown (VERIFIED ONLY) */}
            <div className="input-group">
              <label>Select VERIFIED E-Waste Recycler Facility *</label>
              {loadingRecyclers ? (
                <p className="text-xs text-gray-400">Loading verified recyclers...</p>
              ) : verifiedRecyclers.length === 0 ? (
                <div className="alert-error py-2 text-xs">
                  <span>No VERIFIED recyclers available in system. Please verify a recycler facility in the Recycler Registry first.</span>
                </div>
              ) : (
                <div className="input-field-wrapper">
                  <Building className="input-icon" />
                  <select
                    name="recyclerId"
                    value={formData.recyclerId}
                    onChange={handleChange}
                    required
                  >
                    {verifiedRecyclers.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.companyName} (License: {r.licenseNumber} - {r.city}, {r.state})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Handover Date & Recipient Name */}
            <div className="form-grid-2">
              <div className="input-group">
                <label>Handover Date *</label>
                <div className="input-field-wrapper">
                  <Calendar className="input-icon" />
                  <input
                    type="date"
                    name="handoverDate"
                    value={formData.handoverDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Recipient Representative Name</label>
                <div className="input-field-wrapper">
                  <UserIcon className="input-icon" />
                  <input
                    type="text"
                    name="receivedByName"
                    placeholder="e.g. Ramesh Chandra (Facility Agent)"
                    value={formData.receivedByName}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            {/* Proof File Attachment (PDF, JPG, JPEG, PNG) */}
            <div className="documents-section-box">
              <label className="text-xs font-bold uppercase text-gray-300">
                Upload Handover Proof Document / Manifest * (PDF, JPG, PNG - Max 5MB)
              </label>
              <div className="flex items-center gap-3 mt-1">
                <label className="btn-add-doc flex items-center cursor-pointer">
                  <Upload className="w-4 h-4 mr-1.5 inline" /> Select Proof File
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
                    <span>{fileName} ({formData.proofFileType})</span>
                  </div>
                ) : (
                  <span className="text-xs text-gray-400">No proof file attached yet</span>
                )}
              </div>

              {/* Proof File Thumbnail Preview */}
              {formData.proofFile && formData.proofFileType !== 'PDF' && (
                <div className="proof-preview-thumb mt-2">
                  <img src={formData.proofFile} alt="Proof Thumbnail" className="h-20 rounded border border-gray-700" />
                </div>
              )}
            </div>

            {/* Remarks */}
            <div className="input-group">
              <label>Custody Handover Remarks / Vehicle Manifest Notes</label>
              <div className="input-field-wrapper">
                <FileText className="input-icon" />
                <input
                  type="text"
                  name="remarks"
                  placeholder="e.g. Handover manifest #891 verified, loaded on transport vehicle KA-05-9988"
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
                style={{ background: 'linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)' }}
                disabled={submitting || verifiedRecyclers.length === 0}
              >
                Proceed to Handover Asset
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default HandoverAssetModal;
