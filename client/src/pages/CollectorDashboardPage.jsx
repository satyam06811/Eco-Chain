import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { handoverService } from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import {
  Truck, Package, CheckCircle2, Clock, MapPin,
  AlertCircle, RefreshCw, Building2, ChevronDown,
  Loader2, PackageCheck, Calendar, FileText,
  ShieldCheck, X,
} from 'lucide-react';

/**
 * Verification Modal for physical collection
 */
const CollectVerificationModal = ({ isOpen, onClose, assignment, onConfirm, loading, error }) => {
  const [serialInput, setSerialInput] = useState('');
  const [notesInput, setNotesInput] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSerialInput('');
      setNotesInput('');
    }
  }, [isOpen, assignment]);

  if (!isOpen || !assignment) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!serialInput.trim()) return;
    onConfirm(assignment._id, { serialNumber: serialInput.trim(), notes: notesInput.trim() });
  };

  return (
    <div className="modal-backdrop" style={{ zIndex: 1050 }}>
      <div className="modal-card" style={{ maxWidth: '480px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck style={{ width: '1.25rem', height: '1.25rem', color: '#818cf8' }} />
            <h2 className="modal-title" style={{ fontSize: '1.1rem', margin: 0 }}>
              Physical Serial Number Verification
            </h2>
          </div>
          <button onClick={onClose} className="modal-close-btn" disabled={loading}>
            <X style={{ width: '1.2rem', height: '1.2rem' }} />
          </button>
        </div>

        <div
          style={{
            margin: '0.85rem 0',
            padding: '0.75rem 1rem',
            background: 'var(--bg-primary)',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              color: '#38bdf8',
              letterSpacing: '0.05em',
            }}
          >
            {assignment.asset?.type || 'ASSET'}
          </span>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff', margin: '0.2rem 0' }}>
            {assignment.asset?.name} ({assignment.asset?.assetId})
          </h3>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
            Pickup Location: {assignment.pickupLocation || assignment.asset?.location || 'Organization Site'}
          </p>
        </div>

        {error && (
          <div className="alert-error" style={{ marginBottom: '1rem' }}>
            <AlertCircle style={{ width: '1rem', height: '1rem', flexShrink: 0 }} />
            <span style={{ fontSize: '0.82rem' }}>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Physical Serial Number <span style={{ color: '#f87171' }}>*</span>
            </label>
            <p style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
              Enter the exact serial number printed on the physical asset to verify custody.
            </p>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. SN-LAP-001"
              value={serialInput}
              onChange={(e) => setSerialInput(e.target.value)}
              style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.95rem' }}
              autoFocus
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              Collection Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Hardware inspected and intact at pickup point"
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              className="form-input"
              style={{ resize: 'vertical', fontSize: '0.82rem' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !serialInput.trim()}
              style={{ background: 'linear-gradient(135deg,#0ea5e9,#6366f1)', padding: '0.5rem 1.25rem' }}
            >
              {loading ? 'Verifying...' : 'Verify & Confirm Collection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * CollectorDashboardPage — Phase 4
 */
const CollectorDashboardPage = () => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, collected: 0, inTransit: 0, delivered: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [actionLoading, setActionLoading] = useState('');
  const [activeTab, setActiveTab] = useState('ACTIVE');

  // Verification modal state
  const [verificationAssignment, setVerificationAssignment] = useState(null);
  const [verificationError, setVerificationError] = useState('');
  const [verificationLoading, setVerificationLoading] = useState(false);

  // Expanded card for notes/proof input
  const [expanded, setExpanded] = useState(null);
  const [notes, setNotes] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await handoverService.getMyAssignments();
      setAssignments(res.assignments || []);
      setStats(res.stats || {});
    } catch (err) {
      setError(err.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    fetchData();
    setTimeout(() => setSuccessMsg(''), 6000);
  };

  const handleAction = async (fn, successText, assignmentId) => {
    setActionLoading(assignmentId);
    try {
      await fn();
      setExpanded(null);
      setNotes('');
      showSuccess(successText);
    } catch (err) {
      setError(err.message || 'Action failed');
    } finally {
      setActionLoading('');
    }
  };

  const handleConfirmCollectionSubmit = async (assignmentId, data) => {
    setVerificationLoading(true);
    setVerificationError('');
    try {
      await handoverService.confirmCollection(assignmentId, data);
      setVerificationAssignment(null);
      showSuccess('Collection confirmed with verified serial number. Asset is now COLLECTED.');
    } catch (err) {
      setVerificationError(err.message || 'Serial number verification failed.');
    } finally {
      setVerificationLoading(false);
    }
  };

  const filteredAssignments = assignments.filter((a) => {
    switch (activeTab) {
      case 'ACTIVE':
        return ['COLLECTOR_ASSIGNED', 'PICKUP_SCHEDULED', 'PICKUP_STARTED'].includes(a.status);
      case 'COLLECTED':
        return a.status === 'COLLECTED';
      case 'IN_TRANSIT':
        return a.status === 'IN_TRANSIT';
      case 'DELIVERED':
        return a.status === 'DELIVERED';
      default:
        return true;
    }
  });

  const tabs = [
    { key: 'ACTIVE', label: 'Active Jobs', count: stats.active },
    { key: 'COLLECTED', label: 'Collected (Pending Transit)', count: stats.collected },
    { key: 'IN_TRANSIT', label: 'In Transit', count: stats.inTransit },
    { key: 'DELIVERED', label: 'Completed Deliveries', count: stats.delivered },
    { key: 'ALL', label: 'All Jobs', count: stats.total },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div className="status-pill" style={{ marginBottom: '0.4rem' }}>
            <span className="dot-active" /> Field Collector Portal
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: 0 }}>My Pickup & Transit Jobs</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            Collector: <strong>{user?.name}</strong> &bull; Staff ID: <strong>{user?.staffId || '—'}</strong>
          </p>
        </div>
        <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
          <RefreshCw style={{ width: '0.85rem', height: '0.85rem' }} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="alert-error">
          <AlertCircle style={{ width: '1rem', height: '1rem', flexShrink: 0 }} />
          <span>{error}</span>
          <button onClick={() => setError('')} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>&times;</button>
        </div>
      )}
      {successMsg && (
        <div className="alert-success">
          <CheckCircle2 style={{ width: '1rem', height: '1rem', flexShrink: 0 }} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* KPI Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        {[
          { label: 'Active Jobs', val: stats.active, color: '#38bdf8', icon: <Truck style={{ width: '1.1rem', height: '1.1rem', color: '#38bdf8' }} /> },
          { label: 'Collected (In Depot)', val: stats.collected, color: '#818cf8', icon: <Package style={{ width: '1.1rem', height: '1.1rem', color: '#818cf8' }} /> },
          { label: 'In Transit', val: stats.inTransit, color: '#f59e0b', icon: <Clock style={{ width: '1.1rem', height: '1.1rem', color: '#f59e0b' }} /> },
          { label: 'Delivered', val: stats.delivered, color: '#34d399', icon: <PackageCheck style={{ width: '1.1rem', height: '1.1rem', color: '#34d399' }} /> },
          { label: 'Total Assigned', val: stats.total, color: '#94a3b8', icon: <FileText style={{ width: '1.1rem', height: '1.1rem', color: '#94a3b8' }} /> },
        ].map((s) => (
          <div key={s.label} className="kpi-card" style={{ padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{s.label}</span>
              {s.icon}
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: s.color, marginTop: '0.4rem' }}>{s.val}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', overflowX: 'auto' }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: activeTab === t.key ? 700 : 500,
              background: activeTab === t.key ? 'var(--primary-color)' : 'transparent',
              color: activeTab === t.key ? '#fff' : 'var(--text-secondary)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              whiteSpace: 'nowrap',
            }}
          >
            {t.label}
            <span style={{
              background: activeTab === t.key ? 'rgba(255,255,255,0.25)' : 'var(--bg-secondary)',
              padding: '0.1rem 0.4rem',
              borderRadius: '999px',
              fontSize: '0.72rem',
            }}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Job Cards List */}
      {loading ? (
        <SkeletonLoader type="cards" count={3} />
      ) : filteredAssignments.length === 0 ? (
        <div className="empty-state-card" style={{ padding: '3rem 1rem' }}>
          <Truck style={{ width: '2.5rem', height: '2.5rem', color: 'var(--text-secondary)', margin: '0 auto 1rem' }} />
          <h3>No assignments found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            There are no jobs under the "{tabs.find((t) => t.key === activeTab)?.label}" tab.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredAssignments.map((a) => (
            <AssignmentCard
              key={a._id}
              assignment={a}
              isExpanded={expanded === a._id}
              onToggleExpand={() => setExpanded(expanded === a._id ? null : a._id)}
              notes={notes}
              setNotes={setNotes}
              onAction={handleAction}
              onOpenCollectVerification={(item) => {
                setVerificationError('');
                setVerificationAssignment(item);
              }}
              actionLoading={actionLoading}
            />
          ))}
        </div>
      )}

      {/* Physical Serial Number Verification Modal */}
      <CollectVerificationModal
        isOpen={!!verificationAssignment}
        onClose={() => {
          if (!verificationLoading) {
            setVerificationAssignment(null);
            setVerificationError('');
          }
        }}
        assignment={verificationAssignment}
        onConfirm={handleConfirmCollectionSubmit}
        loading={verificationLoading}
        error={verificationError}
      />
    </div>
  );
};

// Sub-component: Assignment Card
const AssignmentCard = ({
  assignment: a,
  isExpanded,
  onToggleExpand,
  notes,
  setNotes,
  onAction,
  onOpenCollectVerification,
  actionLoading,
}) => {
  const isLoading = actionLoading === a._id;

  const canAcknowledge = !a.acknowledgedAt && ['COLLECTOR_ASSIGNED', 'PICKUP_SCHEDULED'].includes(a.status);
  const canStartPickup = a.status === 'PICKUP_SCHEDULED' || a.status === 'COLLECTOR_ASSIGNED';
  const canConfirmCollection = a.status === 'PICKUP_STARTED';
  const canStartTransit = a.status === 'COLLECTED';
  const canConfirmDelivery = a.status === 'IN_TRANSIT';
  const isDelivered = a.status === 'DELIVERED';

  const scheduledDate = a.scheduledPickupDate
    ? new Date(a.scheduledPickupDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : null;

  return (
    <div
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border-color)',
        borderRadius: '12px',
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem',
      }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8' }}>
              {a.assignmentId}
            </span>
            <StatusBadge status={a.status} type="handover" />
          </div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0.35rem 0 0.15rem' }}>
            {a.asset?.name || 'Asset'}
            <span style={{ fontSize: '0.82rem', fontWeight: 400, color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>
              ({a.asset?.assetId})
            </span>
          </h3>
        </div>

        <button
          onClick={onToggleExpand}
          className="btn btn-secondary"
          style={{ padding: '0.3rem 0.65rem', fontSize: '0.78rem' }}
        >
          {isExpanded ? 'Hide Details' : 'View Details & Actions'}
          <ChevronDown
            style={{
              width: '0.8rem',
              height: '0.8rem',
              transform: isExpanded ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.2s',
            }}
          />
        </button>
      </div>

      {/* Key metadata chips */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <MapPin style={{ width: '0.85rem', height: '0.85rem', color: '#38bdf8' }} />
          <span>{a.pickupLocation || a.asset?.location || 'Organization Site'}</span>
        </div>
        {scheduledDate && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Calendar style={{ width: '0.85rem', height: '0.85rem', color: '#a78bfa' }} />
            <span>Scheduled: {scheduledDate}</span>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <Building2 style={{ width: '0.85rem', height: '0.85rem', color: '#34d399' }} />
          <span>{a.recyclerCompany?.companyName || 'Recycler Facility'}</span>
        </div>
      </div>

      {/* Expanded detail section */}
      {isExpanded && (
        <div style={{
          borderTop: '1px solid var(--border-color)',
          paddingTop: '0.85rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}>
          {/* Asset details grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.65rem', fontSize: '0.8rem' }}>
            <div>
              <span style={{ color: 'var(--text-secondary)' }}>Type: </span>
              <strong>{a.asset?.type || '—'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-secondary)' }}>Brand / Model: </span>
              <strong>{a.asset?.brand} {a.asset?.model || '—'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-secondary)' }}>Department: </span>
              <strong>{a.asset?.department || '—'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-secondary)' }}>Assigned On: </span>
              <strong>{new Date(a.createdAt).toLocaleDateString()}</strong>
            </div>
          </div>

          {a.collectorNotes && (
            <div style={{ padding: '0.65rem 0.9rem', background: 'var(--bg-primary)', borderRadius: '8px', fontSize: '0.8rem' }}>
              <strong>Notes:</strong> {a.collectorNotes}
            </div>
          )}

          {/* Action area */}
          {!isDelivered && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {/* Notes input for confirm/delivery actions */}
              {(canStartTransit || canConfirmDelivery) && (
                <textarea
                  className="form-input"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes (optional)..."
                  style={{ resize: 'vertical', fontSize: '0.82rem' }}
                />
              )}

              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                {/* Acknowledge */}
                {canAcknowledge && (
                  <button
                    className="btn btn-secondary"
                    disabled={isLoading}
                    onClick={() => onAction(
                      () => handoverService.acknowledge(a._id),
                      'Assignment acknowledged.',
                      a._id
                    )}
                  >
                    {isLoading ? <Loader2 style={{ width: '0.85rem', height: '0.85rem' }} className="spin" /> : <CheckCircle2 style={{ width: '0.85rem', height: '0.85rem' }} />}
                    Acknowledge
                  </button>
                )}

                {/* Start Pickup */}
                {canStartPickup && (
                  <button
                    className="btn btn-primary"
                    disabled={isLoading}
                    onClick={() => onAction(
                      () => handoverService.startPickup(a._id),
                      'Pickup started. Head to the asset location.',
                      a._id
                    )}
                  >
                    {isLoading ? <Loader2 style={{ width: '0.85rem', height: '0.85rem' }} className="spin" /> : <Truck style={{ width: '0.85rem', height: '0.85rem' }} />}
                    Start Pickup
                  </button>
                )}

                {/* Confirm Collection with Serial Number Verification Modal */}
                {canConfirmCollection && (
                  <button
                    className="btn btn-primary"
                    disabled={isLoading}
                    style={{ background: 'linear-gradient(135deg,#0ea5e9,#6366f1)' }}
                    onClick={() => onOpenCollectVerification(a)}
                  >
                    {isLoading ? <Loader2 style={{ width: '0.85rem', height: '0.85rem' }} className="spin" /> : <Package style={{ width: '0.85rem', height: '0.85rem' }} />}
                    Confirm Collection (Verify Serial)
                  </button>
                )}

                {/* Start Transit */}
                {canStartTransit && (
                  <button
                    className="btn btn-primary"
                    disabled={isLoading}
                    style={{ background: 'linear-gradient(135deg,#8b5cf6,#ec4899)' }}
                    onClick={() => onAction(
                      () => handoverService.startTransit(a._id, { notes }),
                      'Transit started. Drive safe!',
                      a._id
                    )}
                  >
                    {isLoading ? <Loader2 style={{ width: '0.85rem', height: '0.85rem' }} className="spin" /> : <Truck style={{ width: '0.85rem', height: '0.85rem' }} />}
                    Start Transit
                  </button>
                )}

                {/* Confirm Delivery */}
                {canConfirmDelivery && (
                  <button
                    className="btn btn-primary"
                    disabled={isLoading}
                    style={{ background: 'linear-gradient(135deg,#059669,#10b981)' }}
                    onClick={() => onAction(
                      () => handoverService.confirmDelivery(a._id, { notes }),
                      'Delivery confirmed! Asset is now HANDED OVER to the recycler facility. Phase 4 complete.',
                      a._id
                    )}
                  >
                    {isLoading ? <Loader2 style={{ width: '0.85rem', height: '0.85rem' }} className="spin" /> : <PackageCheck style={{ width: '0.85rem', height: '0.85rem' }} />}
                    Confirm Delivery
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Completed stamp */}
          {isDelivered && (
            <div style={{
              padding: '0.75rem 1rem', borderRadius: '10px',
              background: 'rgba(5,150,105,0.10)', border: '1px solid rgba(5,150,105,0.25)',
              display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.83rem', color: '#34d399',
            }}>
              <CheckCircle2 style={{ width: '1rem', height: '1rem' }} />
              <div>
                <strong>Delivered</strong> on {a.deliveredAt ? new Date(a.deliveredAt).toLocaleString() : '—'}.
                Asset is HANDED OVER to the recycler facility. Phase 4 complete.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CollectorDashboardPage;
