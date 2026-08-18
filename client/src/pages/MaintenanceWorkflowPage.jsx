import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { maintenanceService } from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import InspectAssetModal from '../components/InspectAssetModal.jsx';
import CompleteRepairModal from '../components/CompleteRepairModal.jsx';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import {
  Wrench,
  ClipboardList,
  Search,
  CheckCheck,
  RotateCcw,
  AlertTriangle,
  Clock,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  Eye,
} from 'lucide-react';

const STATUS_GROUPS = {
  'PENDING': { label: 'Awaiting Inspection', color: '#fbbf24', bg: 'rgba(251,191,36,0.1)' },
  'UNDER_INSPECTION': { label: 'Under Inspection', color: '#a5b4fc', bg: 'rgba(129,140,248,0.1)' },
  'RETURNED_FOR_REVIEW': { label: 'Returned for Review', color: '#c084fc', bg: 'rgba(192,132,252,0.1)' },
  'REPAIR_IN_PROGRESS': { label: 'Repair In Progress', color: '#93c5fd', bg: 'rgba(96,165,250,0.1)' },
  'REPAIRED': { label: 'Repaired / Closed', color: '#6ee7b7', bg: 'rgba(52,211,153,0.1)' },
  'RECYCLE_RECOMMENDED': { label: 'Recycle Recommended', color: '#fca5a5', bg: 'rgba(248,113,113,0.1)' },
  'CLOSED': { label: 'Closed', color: '#94a3b8', bg: 'rgba(100,116,139,0.1)' },
};

const PRIORITY_COLOR = {
  LOW: '#94a3b8',
  MEDIUM: '#fbbf24',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

const MaintenanceWorkflowPage = () => {
  const { user } = useAuth();
  const isMaintenance = user?.role === 'MAINTENANCE_STAFF';

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [inspectingRequest, setInspectingRequest] = useState(null);
  const [completingRepair, setCompletingRepair] = useState(null);

  const fetchRequests = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      const res = await maintenanceService.getRequests(params);
      setRequests(res.requests || []);
    } catch (err) {
      setError(err.message || 'Failed to load maintenance requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [statusFilter]);

  const handleSuccess = (msg) => {
    setSuccessMsg(msg);
    fetchRequests();
    setTimeout(() => setSuccessMsg(''), 5000);
  };

  const handleStartInspection = async (request) => {
    try {
      await maintenanceService.startInspection(request._id);
      handleSuccess(`Inspection started for ${request.asset?.assetId}`);
    } catch (err) {
      setError(err.message || 'Failed to start inspection');
    }
  };

  // Group requests by status
  const pending = requests.filter((r) => r.status === 'PENDING');
  const underInspection = requests.filter((r) => r.status === 'UNDER_INSPECTION' || r.status === 'RETURNED_FOR_REVIEW');
  const repairInProgress = requests.filter((r) => r.status === 'REPAIR_IN_PROGRESS');
  const recycleRec = requests.filter((r) => r.status === 'RECYCLE_RECOMMENDED');
  const closed = requests.filter((r) => ['REPAIRED', 'CLOSED', 'RETIREMENT_APPROVED'].includes(r.status));

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const RequestCard = ({ request }) => {
    const asset = request.asset;
    const daysSince = Math.floor((Date.now() - new Date(request.reportedAt)) / 86400000);
    const priorityColor = PRIORITY_COLOR[request.priority] || '#94a3b8';

    return (
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '1rem 1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
        }}
      >
        {/* Top row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: 'var(--primary)',
                }}
              >
                {request.requestId}
              </span>
              <span
                style={{
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  padding: '0.1rem 0.45rem',
                  borderRadius: '9999px',
                  background: `${priorityColor}20`,
                  color: priorityColor,
                  border: `1px solid ${priorityColor}40`,
                }}
              >
                {request.priority}
              </span>
            </div>
            <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>
              {asset?.name || 'Unknown Asset'}
            </span>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
              {asset?.assetId} · {asset?.type} · {asset?.department}
            </div>
          </div>
          <StatusBadge status={request.status} size="small" />
        </div>

        {/* Problem description */}
        <div
          style={{
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
            background: 'var(--bg-main)',
            padding: '0.5rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
          }}
        >
          <span style={{ fontWeight: 600, color: '#fbbf24' }}>Problem: </span>
          {request.problemDescription}
        </div>

        {/* Diagnosis (if inspected) */}
        {request.diagnosisRemarks && (
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <span style={{ fontWeight: 600, color: 'var(--primary)' }}>Diagnosis: </span>
            {request.diagnosisRemarks}
          </div>
        )}

        {/* Org feedback if returned for review */}
        {request.reviewRemarks && (
          <div style={{ fontSize: '0.75rem', color: '#c084fc', background: 'rgba(192,132,252,0.1)', padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid rgba(192,132,252,0.25)' }}>
            <span style={{ fontWeight: 600 }}>Organization Feedback: </span>
            {request.reviewRemarks}
          </div>
        )}

        {/* Footer row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Clock style={{ width: '0.65rem', height: '0.65rem' }} />
            {daysSince === 0 ? 'Today' : `${daysSince}d ago`}
          </span>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {/* Start Inspection (PENDING → UNDER_INSPECTION) */}
            {request.status === 'PENDING' && isMaintenance && (
              <button
                onClick={() => handleStartInspection(request)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.35rem',
                  background: 'rgba(129,140,248,0.15)', border: '1px solid rgba(129,140,248,0.35)',
                  color: '#a5b4fc', borderRadius: '8px', padding: '0.35rem 0.9rem',
                  fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
                }}
              >
                <Search style={{ width: '0.75rem', height: '0.75rem' }} /> Start Inspection
              </button>
            )}

            {/* Submit Inspection (UNDER_INSPECTION / RETURNED_FOR_REVIEW → decision) */}
            {(request.status === 'UNDER_INSPECTION' || request.status === 'RETURNED_FOR_REVIEW') && isMaintenance && (
              <button
                onClick={() => setInspectingRequest(request)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.35rem',
                  background: 'rgba(37,99,235,0.15)', border: '1px solid rgba(37,99,235,0.35)',
                  color: '#93c5fd', borderRadius: '8px', padding: '0.35rem 0.9rem',
                  fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
                }}
              >
                <ClipboardList style={{ width: '0.75rem', height: '0.75rem' }} /> Submit Decision
              </button>
            )}

            {/* Complete Repair */}
            {request.status === 'REPAIR_IN_PROGRESS' && isMaintenance && (
              <button
                onClick={() => setCompletingRepair(request)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.35rem',
                  background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)',
                  color: '#6ee7b7', borderRadius: '8px', padding: '0.35rem 0.9rem',
                  fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
                }}
              >
                <CheckCheck style={{ width: '0.75rem', height: '0.75rem' }} /> Complete Repair
              </button>
            )}

            {/* Recycle recommended — info only for maintenance */}
            {request.status === 'RECYCLE_RECOMMENDED' && (
              <span
                style={{
                  fontSize: '0.72rem', color: '#fca5a5', fontStyle: 'italic',
                  display: 'flex', alignItems: 'center', gap: '0.3rem',
                }}
              >
                ⏳ Awaiting Organization Admin approval
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  const SectionHeader = ({ title, count, color, bg }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
      <span
        style={{
          width: '10px', height: '10px', borderRadius: '50%',
          background: color, flexShrink: 0,
        }}
      />
      <h3 style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-main)' }}>{title}</h3>
      <span
        style={{
          fontSize: '0.7rem', fontWeight: 700, padding: '0.1rem 0.5rem',
          borderRadius: '9999px', background: bg, color, border: `1px solid ${color}40`,
        }}
      >
        {count}
      </span>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-text">
          <div className="status-pill">
            <span className="dot-active" aria-hidden="true" />
            Maintenance Workflow — Phase 2
          </div>
          <h1>
            {user?.name?.split(' ')[0] || 'Maintenance Staff'}'s Work Queue
          </h1>
          <p>
            Role: <strong style={{ color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Maintenance Staff
            </strong> · {today}
          </p>
        </div>
        <div className="role-hero-badge" aria-hidden="true">
          <Wrench style={{ width: '2.25rem', height: '2.25rem', color: '#34d399' }} />
        </div>
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
        {[
          { label: 'Pending', count: pending.length, color: '#fbbf24' },
          { label: 'Inspecting', count: underInspection.length, color: '#a5b4fc' },
          { label: 'Repair In Progress', count: repairInProgress.length, color: '#93c5fd' },
          { label: 'Recycle Rec.', count: recycleRec.length, color: '#fca5a5' },
          { label: 'Closed', count: closed.length, color: '#94a3b8' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="kpi-card"
            style={{ borderLeft: `3px solid ${kpi.color}` }}
          >
            <div className="kpi-top">
              <span className="kpi-label">{kpi.label}</span>
            </div>
            <div className="kpi-val" style={{ color: kpi.color }}>{kpi.count}</div>
          </div>
        ))}
      </div>

      {/* Messages */}
      {successMsg && (
        <div className="alert-success">
          <CheckCheck style={{ width: '1rem', height: '1rem' }} />
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="alert-error">
          <AlertCircle style={{ width: '1rem', height: '1rem' }} />
          <span>{error}</span>
          <button onClick={fetchRequests} className="btn-secondary" style={{ marginLeft: 'auto', fontSize: '0.78rem', padding: '0.25rem 0.6rem' }}>
            <RotateCcw style={{ width: '0.75rem', height: '0.75rem' }} /> Retry
          </button>
        </div>
      )}

      {/* Status Filter */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Filter:</span>
        {['ALL', 'PENDING', 'UNDER_INSPECTION', 'REPAIR_IN_PROGRESS', 'RECYCLE_RECOMMENDED', 'CLOSED'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            style={{
              padding: '0.3rem 0.8rem',
              borderRadius: '9999px',
              border: `1px solid ${statusFilter === s ? 'var(--primary)' : 'var(--border-color)'}`,
              background: statusFilter === s ? 'rgba(var(--primary-rgb),0.15)' : 'var(--bg-input)',
              color: statusFilter === s ? 'var(--primary)' : 'var(--text-muted)',
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {s === 'ALL' ? 'All' : s.replace(/_/g, ' ')}
          </button>
        ))}
        <button onClick={fetchRequests} style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
          <RefreshCw style={{ width: '0.75rem', height: '0.75rem' }} /> Refresh
        </button>
      </div>

      {loading ? (
        <SkeletonLoader type="cards" count={4} />
      ) : requests.length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-icon-box">
            <ClipboardList style={{ width: '3rem', height: '3rem', color: '#4b5563' }} />
          </div>
          <h2>No Maintenance Requests</h2>
          <p>
            {statusFilter !== 'ALL'
              ? `No requests with status '${statusFilter}' found for your organization.`
              : 'No maintenance requests have been created for your organization yet.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Pending */}
          {(statusFilter === 'ALL' || statusFilter === 'PENDING') && pending.length > 0 && (
            <div>
              <SectionHeader title="Awaiting Your Inspection" count={pending.length} color="#fbbf24" bg="rgba(251,191,36,0.1)" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {pending.map((r) => <RequestCard key={r._id} request={r} />)}
              </div>
            </div>
          )}

          {/* Under Inspection */}
          {(statusFilter === 'ALL' || statusFilter === 'UNDER_INSPECTION') && underInspection.length > 0 && (
            <div>
              <SectionHeader title="Under Inspection" count={underInspection.length} color="#a5b4fc" bg="rgba(129,140,248,0.1)" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {underInspection.map((r) => <RequestCard key={r._id} request={r} />)}
              </div>
            </div>
          )}

          {/* Repair In Progress */}
          {(statusFilter === 'ALL' || statusFilter === 'REPAIR_IN_PROGRESS') && repairInProgress.length > 0 && (
            <div>
              <SectionHeader title="Repair In Progress" count={repairInProgress.length} color="#93c5fd" bg="rgba(96,165,250,0.1)" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {repairInProgress.map((r) => <RequestCard key={r._id} request={r} />)}
              </div>
            </div>
          )}

          {/* Recycle Recommended */}
          {(statusFilter === 'ALL' || statusFilter === 'RECYCLE_RECOMMENDED') && recycleRec.length > 0 && (
            <div>
              <SectionHeader title="Recycle Recommended (Awaiting Org Admin)" count={recycleRec.length} color="#fca5a5" bg="rgba(248,113,113,0.1)" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {recycleRec.map((r) => <RequestCard key={r._id} request={r} />)}
              </div>
            </div>
          )}

          {/* Closed */}
          {(statusFilter === 'ALL' || statusFilter === 'CLOSED') && closed.length > 0 && (
            <div>
              <SectionHeader title="Completed / Closed" count={closed.length} color="#94a3b8" bg="rgba(100,116,139,0.1)" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {closed.map((r) => <RequestCard key={r._id} request={r} />)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <InspectAssetModal
        isOpen={!!inspectingRequest}
        onClose={() => setInspectingRequest(null)}
        onSuccess={handleSuccess}
        request={inspectingRequest}
      />

      <CompleteRepairModal
        isOpen={!!completingRepair}
        onClose={() => setCompletingRepair(null)}
        onSuccess={handleSuccess}
        request={completingRepair}
      />
    </div>
  );
};

export default MaintenanceWorkflowPage;
