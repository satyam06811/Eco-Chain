import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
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
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
  Calendar,
  Clock,
  Ban,
  Check,
  Tag,
  Wifi,
  WifiOff,
} from 'lucide-react';

const RecyclerDetailsModal = ({ recyclerId, isOpen, onClose, onRefresh }) => {
  const { user } = useAuth();
  const isController = user?.role === 'CONTROLLER';

  const [loading, setLoading] = useState(true);
  const [recycler, setRecycler] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionPrompt, setActionPrompt] = useState(null); // 'VERIFY' | 'SUSPEND' | 'REJECT'
  const [actionRemarks, setActionRemarks] = useState('');

  useEffect(() => {
    if (recyclerId && isOpen) {
      fetchRecyclerDetails();
    }
  }, [recyclerId, isOpen]);

  const fetchRecyclerDetails = async () => {
    setLoading(true);
    setError('');
    setActionPrompt(null);
    try {
      const response = await recyclerService.getRecyclerById(recyclerId);
      setRecycler(response.recycler);
    } catch (err) {
      setError(err.message || 'Failed to load recycler details');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (status) => {
    setSubmitting(true);
    setError('');
    try {
      await recyclerService.verifyRecycler(recycler._id, {
        status,
        remarks: actionRemarks || `Verification status updated to ${status}`,
      });
      fetchRecyclerDetails();
      if (onRefresh) onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to update verification status');
    } finally {
      setSubmitting(false);
      setActionPrompt(null);
      setActionRemarks('');
    }
  };

  const handleSuspend = async (action) => {
    setSubmitting(true);
    setError('');
    try {
      await recyclerService.suspendRecycler(recycler._id, {
        action,
        remarks: actionRemarks || `Recycler status updated to ${action}`,
      });
      fetchRecyclerDetails();
      if (onRefresh) onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to update suspension status');
    } finally {
      setSubmitting(false);
      setActionPrompt(null);
      setActionRemarks('');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card details-card">
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-emerald-400" />
            <h2 className="modal-title">Recycler Details: {recycler?.companyName || 'Loading...'}</h2>
          </div>
          <button onClick={onClose} className="modal-close-btn">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="loading-container p-8">
            <div className="spinner"></div>
            <p>Fetching recycler facility record & verification details...</p>
          </div>
        ) : error ? (
          <div className="alert-error my-4">
            <span>{error}</span>
          </div>
        ) : recycler ? (
          <div className="details-body">
            {/* Title & Status Banner */}
            <div className="asset-hero-box">
              <div className="asset-hero-left">
                <span className="asset-type-badge font-mono">{recycler.licenseNumber}</span>
                <h1 className="asset-title">{recycler.companyName}</h1>
                <p className="asset-subtitle">
                  Location: {recycler.city}, {recycler.state} • Contact: {recycler.contactPerson}
                </p>
              </div>

              <div className="asset-hero-right">
                <span
                  className={`status-badge status-${recycler.verificationStatus?.toLowerCase()}`}
                >
                  {recycler.verificationStatus}
                </span>
                {recycler.verificationStatus === 'VERIFIED' && (
                  <span className="verified-seal-badge">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 inline mr-1" /> Verified Facility
                  </span>
                )}
              </div>
            </div>

            {/* Error Alert */}
            {error && (
              <div className="alert-error my-2">
                <span>{error}</span>
              </div>
            )}

            {/* Verification Action Prompts for ADMIN */}
            {actionPrompt && (
              <div
                className={`confirm-prompt-box ${
                  actionPrompt === 'VERIFY' ? 'cyan' : 'warning'
                }`}
              >
                <div className="confirm-prompt-header">
                  <AlertTriangle className="w-5 h-5" />
                  <h3>
                    Confirm Action: {actionPrompt} Recycler License
                  </h3>
                </div>
                <p className="text-sm text-gray-300">
                  Are you sure you want to change verification status of{' '}
                  <strong>"{recycler.companyName}"</strong> to{' '}
                  <strong>
                    {actionPrompt === 'VERIFY'
                      ? 'VERIFIED'
                      : actionPrompt === 'SUSPEND'
                      ? 'SUSPENDED'
                      : 'REJECTED'}
                  </strong>
                  ?
                </p>
                <input
                  type="text"
                  placeholder="Audit Remarks / Justification (optional)"
                  value={actionRemarks}
                  onChange={(e) => setActionRemarks(e.target.value)}
                  className="w-full bg-black/40 border border-gray-700 rounded-lg p-2 text-sm text-white mt-2"
                />
                <div className="confirm-buttons-group mt-2">
                  <button
                    type="button"
                    className="btn-cancel-modal"
                    onClick={() => setActionPrompt(null)}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  {actionPrompt === 'VERIFY' && (
                    <button
                      type="button"
                      className="btn-confirm-collect"
                      onClick={() => handleVerify('VERIFIED')}
                      disabled={submitting}
                    >
                      {submitting ? 'Updating...' : 'Confirm Verification'}
                    </button>
                  )}
                  {actionPrompt === 'SUSPEND' && (
                    <button
                      type="button"
                      className="btn-confirm-retire"
                      onClick={() => handleSuspend('SUSPEND')}
                      disabled={submitting}
                    >
                      {submitting ? 'Updating...' : 'Confirm Suspension'}
                    </button>
                  )}
                  {actionPrompt === 'REJECT' && (
                    <button
                      type="button"
                      className="btn-logout"
                      onClick={() => handleVerify('REJECTED')}
                      disabled={submitting}
                    >
                      {submitting ? 'Updating...' : 'Confirm Rejection'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Facility Metadata Grid */}
            <div className="public-details-grid">
              <div className="public-detail-item">
                <span className="detail-label">
                  <Award className="w-4 h-4 text-emerald-400" /> CPCB License Number
                </span>
                <span className="detail-val font-mono">{recycler.licenseNumber}</span>
              </div>

              <div className="public-detail-item">
                <span className="detail-label">
                  <UserIcon className="w-4 h-4 text-emerald-400" /> Contact Person
                </span>
                <span className="detail-val">{recycler.contactPerson}</span>
              </div>

              <div className="public-detail-item">
                <span className="detail-label">
                  <Mail className="w-4 h-4 text-emerald-400" /> Email Address
                </span>
                <span className="detail-val text-sm break-all">{recycler.email}</span>
              </div>

              <div className="public-detail-item">
                <span className="detail-label">
                  <Phone className="w-4 h-4 text-emerald-400" /> Phone Number
                </span>
                <span className="detail-val">{recycler.phone}</span>
              </div>

              <div className="public-detail-item">
                <span className="detail-label">
                  <MapPin className="w-4 h-4 text-emerald-400" /> Physical Address
                </span>
                <span className="detail-val text-sm">
                  {recycler.address}, {recycler.city}, {recycler.state}
                </span>
              </div>

              <div className="public-detail-item">
                <span className="detail-label">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Verified By Admin
                </span>
                <span className="detail-val text-sm">
                  {recycler.verifiedBy?.name || (recycler.verificationStatus === 'VERIFIED' ? 'System Administrator' : 'Pending Verification')}
                </span>
              </div>

              {/* Phase 3: Service Availability */}
              <div className="public-detail-item">
                <span className="detail-label">
                  {recycler.serviceAvailable !== false ? (
                    <Wifi className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <WifiOff className="w-4 h-4 text-red-400" />
                  )}
                  Service Availability
                </span>
                <span className="detail-val text-sm" style={{ color: recycler.serviceAvailable !== false ? '#34d399' : '#f87171', fontWeight: 700 }}>
                  {recycler.serviceAvailable !== false ? 'Currently Accepting Requests' : 'Not Accepting Requests'}
                </span>
              </div>
            </div>

            {/* Phase 3: Accepted E-Waste Categories */}
            {recycler.acceptedCategories?.length > 0 && (
              <div className="audit-timeline-section mt-4">
                <div className="section-title">
                  <Tag className="w-4 h-4 text-emerald-400" />
                  <h3>Accepted E-Waste Categories</h3>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
                  {recycler.acceptedCategories.map((cat) => (
                    <span key={cat} style={{
                      padding: '0.2rem 0.6rem', borderRadius: '9999px',
                      background: 'rgba(99,102,241,0.12)', color: '#a5b4fc',
                      border: '1px solid rgba(99,102,241,0.3)', fontSize: '0.72rem', fontWeight: 700,
                    }}>
                      {cat}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Attached Verification Documents */}
            <div className="audit-timeline-section mt-4">
              <div className="section-title">
                <FileText className="w-4 h-4 text-emerald-400" />
                <h3>Verification Documents & CPCB Certificates</h3>
              </div>

              {!recycler.documents || recycler.documents.length === 0 ? (
                <p className="no-logs">No verification documents attached to this facility record.</p>
              ) : (
                <div className="attached-docs-list mt-2">
                  {recycler.documents.map((doc, idx) => (
                    <div key={idx} className="doc-item">
                      <FileText className="w-4 h-4 text-emerald-400" />
                      <span className="doc-name font-semibold">{doc.name}</span>
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="doc-link flex items-center gap-1 text-emerald-400 hover:underline ml-auto text-xs"
                      >
                        View Certificate <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer with Verification Controls */}
            <div className="modal-actions-footer justify-between mt-4">
              {isController && (
                <div className="flex items-center gap-2">
                  {recycler.verificationStatus !== 'VERIFIED' && (
                    <button
                      onClick={() => setActionPrompt('VERIFY')}
                      className="btn-qr-action download"
                    >
                      <Check className="w-4 h-4 mr-1 inline" /> Approve Verification
                    </button>
                  )}

                  {recycler.verificationStatus !== 'SUSPENDED' && (
                    <button
                      onClick={() => setActionPrompt('SUSPEND')}
                      className="btn-qr-action print"
                    >
                      <Ban className="w-4 h-4 mr-1 inline" /> Suspend License
                    </button>
                  )}

                  {recycler.verificationStatus !== 'REJECTED' && (
                    <button
                      onClick={() => setActionPrompt('REJECT')}
                      className="btn-logout"
                    >
                      <XCircle className="w-4 h-4 mr-1 inline" /> Reject
                    </button>
                  )}
                </div>
              )}

              <button type="button" className="btn-cancel-modal" onClick={onClose}>
                Close Details
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default RecyclerDetailsModal;
