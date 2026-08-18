import React, { useState, useEffect } from 'react';
import { recyclingRequestService, handoverService } from '../services/api.js';
import StatusBadge from './StatusBadge.jsx';
import SkeletonLoader from './SkeletonLoader.jsx';
import {
  X,
  FileText,
  Building2,
  Cpu,
  Calendar,
  Clock,
  UserCheck,
  Truck,
  MapPin,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

/**
 * RecyclingRequestDetailsModal
 *
 * Detailed view for an individual recycling request.
 * Displays:
 *   - Request ID
 *   - Asset ID, Name, Type, Brand, Model, Serial Number
 *   - Organization name & Organization ID
 *   - Asset location & condition
 *   - Request date (createdAt)
 *   - Acceptance date (decidedAt) & Decided By
 *   - Current status
 *   - Recycler Company name, license, contact
 *   - Notes / rejection reason
 *   - Collector Assignment info (if already assigned)
 *   - Action: "Assign Recycler Staff" (when status is ACCEPTED)
 */
const RecyclingRequestDetailsModal = ({
  requestId,
  request: initialRequest,
  isOpen,
  onClose,
  onAssignStaff,
  onRefresh,
}) => {
  const [requestData, setRequestData] = useState(initialRequest || null);
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const targetId = requestId || initialRequest?._id || initialRequest?.requestId;

  useEffect(() => {
    if (isOpen && targetId) {
      fetchDetails();
    }
  }, [isOpen, targetId]);

  const fetchDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await recyclingRequestService.getRequestById(targetId);
      const req = res.request || res;
      setRequestData(req);

      // Check if there is an existing collector assignment for this asset
      if (req.asset?._id) {
        try {
          const assignRes = await handoverService.getAssignmentByAsset(req.asset._id);
          setAssignment(assignRes.assignment || null);
        } catch (e) {
          setAssignment(null);
        }
      }
    } catch (err) {
      console.error('Failed to fetch request details:', err);
      // If API failed but we have initial data, keep initial data
      if (!initialRequest) {
        setError(err.message || 'Failed to load request details');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const req = requestData || initialRequest;
  const asset = req?.asset;
  const orgName = req?.organization?.name || (typeof req?.organization === 'string' ? req.organization : '—');
  const orgId = req?.organization?.organizationId || req?.organization?._id || '—';
  const recyclerCompany = req?.recycler?.companyName || (typeof req?.recycler === 'string' ? req.recycler : '—');
  const isAccepted = req?.status === 'ACCEPTED';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card details-card"
        style={{ maxWidth: '680px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '2.5rem',
                height: '2.5rem',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FileText style={{ width: '1.25rem', height: '1.25rem', color: '#fff' }} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h2 className="modal-title" style={{ margin: 0, fontSize: '1.2rem', color: '#f8fafc' }}>
                  Recycling Request Details
                </h2>
                {req?.status && <StatusBadge status={req.status} />}
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8' }}>
                ID: <span className="font-mono text-white font-bold">{req?.requestId || '—'}</span>
              </p>
            </div>
          </div>
          <button
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '0.25rem',
            }}
          >
            <X style={{ width: '1.2rem', height: '1.2rem' }} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="modal-body" style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {error && (
            <div className="alert-error" style={{ marginBottom: 0 }}>
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && !req ? (
            <SkeletonLoader type="card" count={3} />
          ) : req ? (
            <>
              {/* Section 1: Asset Information */}
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '12px',
                  padding: '1rem 1.25rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <Cpu style={{ width: '1rem', height: '1rem', color: '#38bdf8' }} />
                  <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#f1f5f9' }}>
                    Asset Information
                  </h3>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '0.75rem 1.25rem',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Asset ID</span>
                    <strong style={{ color: '#38bdf8', fontFamily: 'monospace' }}>{asset?.assetId || '—'}</strong>
                  </div>

                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Asset Type</span>
                    <span style={{ color: '#f8fafc', fontWeight: 600 }}>{asset?.type || '—'}</span>
                  </div>

                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Name / Model</span>
                    <span style={{ color: '#f8fafc' }}>
                      {asset?.name || '—'} {asset?.brand ? `(${asset.brand} ${asset.model || ''})` : ''}
                    </span>
                  </div>

                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Asset Location</span>
                    <span style={{ color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <MapPin style={{ width: '0.8rem', height: '0.8rem', color: '#10b981' }} />
                      {asset?.location || 'Not specified'}
                    </span>
                  </div>

                  {asset?.condition && (
                    <div>
                      <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Condition</span>
                      <span style={{ color: '#f8fafc' }}>{asset.condition}</span>
                    </div>
                  )}

                  {asset?.department && (
                    <div>
                      <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Department</span>
                      <span style={{ color: '#f8fafc' }}>{asset.department}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Section 2: Organization & Requester */}
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '12px',
                  padding: '1rem 1.25rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <Building2 style={{ width: '1rem', height: '1rem', color: '#a78bfa' }} />
                  <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#f1f5f9' }}>
                    Originating Organization
                  </h3>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '0.75rem 1.25rem',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Organization</span>
                    <strong style={{ color: '#f8fafc' }}>{orgName}</strong>
                  </div>

                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Organization ID</span>
                    <span style={{ color: '#94a3b8', fontFamily: 'monospace' }}>{orgId}</span>
                  </div>

                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Requested By</span>
                    <span style={{ color: '#f8fafc' }}>
                      {req.requestedBy?.name || 'Admin'}
                      {req.requestedBy?.email ? ` (${req.requestedBy.email})` : ''}
                    </span>
                  </div>

                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Request Date</span>
                    <span style={{ color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Calendar style={{ width: '0.8rem', height: '0.8rem', color: '#94a3b8' }} />
                      {req.createdAt ? new Date(req.createdAt).toLocaleString() : '—'}
                    </span>
                  </div>
                </div>

                {req.notes && (
                  <div
                    style={{
                      marginTop: '0.75rem',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      fontSize: '0.78rem',
                      color: '#cbd5e1',
                    }}
                  >
                    <strong>Notes from Organization:</strong> {req.notes}
                  </div>
                )}
              </div>

              {/* Section 3: Recycler Facility & Decision Status */}
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '12px',
                  padding: '1rem 1.25rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <ShieldCheck style={{ width: '1rem', height: '1rem', color: '#34d399' }} />
                  <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#f1f5f9' }}>
                    Recycler Facility &amp; Status
                  </h3>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '0.75rem 1.25rem',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Recycler Company</span>
                    <strong style={{ color: '#34d399' }}>{recyclerCompany}</strong>
                    {req?.recycler?.recyclerId && (
                      <span
                        style={{
                          display: 'inline-block',
                          marginLeft: '0.4rem',
                          fontSize: '0.72rem',
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          color: '#34d399',
                          background: 'rgba(16, 185, 129, 0.15)',
                          padding: '0.1rem 0.4rem',
                          borderRadius: '4px',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                        }}
                      >
                        {req.recycler.recyclerId}
                      </span>
                    )}
                  </div>

                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Current Status</span>
                    <StatusBadge status={req.status} size="sm" />
                  </div>

                  {req.decidedAt && (
                    <div>
                      <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>
                        {req.status === 'ACCEPTED' ? 'Acceptance Date' : 'Decision Date'}
                      </span>
                      <span style={{ color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock style={{ width: '0.8rem', height: '0.8rem', color: '#34d399' }} />
                        {new Date(req.decidedAt).toLocaleString()}
                      </span>
                    </div>
                  )}

                  {req.decidedBy && (
                    <div>
                      <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Decided By</span>
                      <span style={{ color: '#f8fafc' }}>{req.decidedBy.name || req.decidedBy.email || 'Recycler Admin'}</span>
                    </div>
                  )}

                  {req.rejectionReason && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <span style={{ color: '#f87171', fontSize: '0.72rem', display: 'block' }}>Rejection Reason</span>
                      <span style={{ color: '#fca5a5' }}>{req.rejectionReason}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Section 4: Collector Assignment (if already assigned) */}
              {assignment && (
                <div
                  style={{
                    background: 'rgba(99, 102, 241, 0.08)',
                    border: '1px solid rgba(99, 102, 241, 0.25)',
                    borderRadius: '12px',
                    padding: '1rem 1.25rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Truck style={{ width: '1rem', height: '1rem', color: '#818cf8' }} />
                      <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#f1f5f9' }}>
                        Assigned Collector / Staff
                      </h3>
                    </div>
                    <StatusBadge status={assignment.status} size="sm" />
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '0.75rem 1.25rem',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div>
                      <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Collector Name</span>
                      <strong style={{ color: '#f8fafc' }}>{assignment.collector?.name || '—'}</strong>
                    </div>

                    <div>
                      <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Contact</span>
                      <span style={{ color: '#94a3b8' }}>
                        {assignment.collector?.phone || assignment.collector?.email || '—'}
                      </span>
                    </div>

                    <div>
                      <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Scheduled Pickup</span>
                      <span style={{ color: '#f8fafc' }}>
                        {assignment.scheduledPickupAt
                          ? new Date(assignment.scheduledPickupAt).toLocaleString()
                          : 'Not scheduled yet'}
                      </span>
                    </div>

                    <div>
                      <span style={{ color: '#94a3b8', fontSize: '0.72rem', display: 'block' }}>Assignment ID</span>
                      <span style={{ color: '#818cf8', fontFamily: 'monospace' }}>{assignment.assignmentId}</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Modal Footer */}
        <div
          className="modal-footer"
          style={{
            padding: '1rem 1.5rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'rgba(15, 23, 42, 0.4)',
          }}
        >
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            style={{ fontSize: '0.85rem' }}
          >
            Close
          </button>

          {/* Phase 4 Action: Assign Recycler Staff */}
          {isAccepted && (
            <button
              type="button"
              className="btn btn-primary"
              style={{
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: 'linear-gradient(135deg, #0284c7, #6366f1)',
                border: 'none',
                color: '#ffffff',
                fontWeight: 600,
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
              onClick={() => {
                onAssignStaff?.(req);
              }}
            >
              <UserCheck style={{ width: '1rem', height: '1rem' }} />
              {assignment ? 'Reassign Recycler Staff' : 'Assign Recycler Staff'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecyclingRequestDetailsModal;
