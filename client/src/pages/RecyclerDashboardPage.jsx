import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { assetService, recyclingRequestService, handoverService, recyclingService, certificateService } from '../services/api.js';
import { subscribeToRealtimeEvent } from '../services/realtime.js';
import ConfirmReceiptModal from '../components/ConfirmReceiptModal.jsx';
import RecycleAssetModal from '../components/RecycleAssetModal.jsx';
import ProvideCertificateModal from '../components/ProvideCertificateModal.jsx';
import DigitalCertificateModal from '../components/DigitalCertificateModal.jsx';
import AssetDetailsModal from '../components/AssetDetailsModal.jsx';
import AssignCollectorModal from '../components/AssignCollectorModal.jsx';
import RecyclingRequestDetailsModal from '../components/RecyclingRequestDetailsModal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import {
  RefreshCw,
  PackageCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileCheck,
  Building,
  ExternalLink,
  Search,
  PackageX,
  ShieldCheck,
  Flame,
  Award,
  Download,
  Inbox,
  Check,
  XCircle,
  MessageSquare,
  UserCheck,
  Truck,
  MapPin,
  Calendar,
} from 'lucide-react';

const RecyclerDashboardPage = () => {
  const { user } = useAuth();

  // State
  const [activeTab, setActiveTab] = useState('INCOMING'); // 'INCOMING' | 'ACCEPTED' | 'ASSIGNMENTS' | 'PENDING' | 'RECEIVED' | 'RECYCLED' | 'CERTIFIED'
  const [pendingAssets, setPendingAssets] = useState([]);
  const [receivedAssets, setReceivedAssets] = useState([]);
  const [recyclingAssets, setRecyclingAssets] = useState([]);
  const [recycledAssets, setRecycledAssets] = useState([]);
  const [certifiedAssets, setCertifiedAssets] = useState([]);

  // Phase 3: Incoming recycling requests
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [incomingStats, setIncomingStats] = useState({ pending: 0, accepted: 0, rejected: 0, total: 0 });
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  // Phase 4: Accepted requests (need collector assignment)
  const [acceptedRequests, setAcceptedRequests] = useState([]);
  // Phase 4: Collector Assignments for this company
  const [companyAssignments, setCompanyAssignments] = useState([]);
  const [assignmentStats, setAssignmentStats] = useState({});
  // Phase 4: Assign collector modal
  const [assigningRequest, setAssigningRequest] = useState(null);
  // Phase 4: View request details modal
  const [viewingRequest, setViewingRequest] = useState(null);

  const [facilityInfo, setFacilityInfo] = useState(null);
  const [stats, setStats] = useState({
    pending: 0,
    received: 0,
    recycling: 0,
    recycled: 0,
    certified: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [confirmingAsset, setConfirmingAsset] = useState(null);
  const [recyclingAsset, setRecyclingAsset] = useState(null);
  const [certifyingAsset, setCertifyingAsset] = useState(null);
  const [viewingAssetId, setViewingAssetId] = useState(null);
  const [viewingCertificate, setViewingCertificate] = useState(null);
  const [viewingCertificateAsset, setViewingCertificateAsset] = useState(null);

  const fetchRecyclerData = async () => {
    setLoading(true);
    setError('');
    try {
      // Phase 3: incoming requests
      try {
        const rRes = await recyclingRequestService.getIncomingRequests();
        const allRequests = rRes.requests || [];
        setIncomingRequests(allRequests.filter((r) => r.status === 'PENDING'));
        setAcceptedRequests(allRequests.filter((r) => r.status === 'ACCEPTED'));
        setIncomingStats(rRes.stats || { pending: 0, accepted: 0, rejected: 0, total: 0 });
      } catch (e) {
        // Non-fatal: recycler may not be linked yet
        setIncomingRequests([]);
        setAcceptedRequests([]);
      }

      // Phase 4: load company assignments
      try {
        const aRes = await handoverService.getRecyclerAssignments();
        setCompanyAssignments(aRes.assignments || []);
        setAssignmentStats(aRes.stats || {});
      } catch (e) {
        setCompanyAssignments([]);
      }

      // Phase 5: Handovers / Processing Inventory
      const response = await assetService.getRecyclerHandovers(searchTerm);
      if (response.recyclerCompany) {
        setFacilityInfo(response.recyclerCompany);
      }
      setPendingAssets(response.pendingAssets || response.pending || []);
      setReceivedAssets(response.receivedAssets || response.received || []);
      setRecyclingAssets(response.recyclingAssets || response.recycling || []);
      setRecycledAssets(response.recycledAssets || response.recycled || []);
      setCertifiedAssets(response.certifiedAssets || response.certified || []);
      setStats({
        pending: response.pendingCount || 0,
        received: response.receivedCount || 0,
        recycling: response.recyclingCount || 0,
        recycled: response.recycledCount || 0,
        certified: response.certifiedCount || 0,
        total: response.totalCount || 0,
      });
    } catch (err) {
      setError(err.message || 'Failed to retrieve recycler handovers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecyclerData();

    // Subscribe to real-time events for instant UI synchronization
    const unsub1 = subscribeToRealtimeEvent('ASSET_RECEIVED', () => fetchRecyclerData());
    const unsub2 = subscribeToRealtimeEvent('RECYCLING_STARTED', () => fetchRecyclerData());
    const unsub3 = subscribeToRealtimeEvent('RECYCLING_COMPLETED', () => fetchRecyclerData());
    const unsub4 = subscribeToRealtimeEvent('CERTIFICATE_GENERATED', () => fetchRecyclerData());
    const unsub5 = subscribeToRealtimeEvent('ASSET_CERTIFIED', () => fetchRecyclerData());
    const unsub6 = subscribeToRealtimeEvent('ASSET_STATUS_CHANGED', () => fetchRecyclerData());

    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
      unsub5();
      unsub6();
    };
  }, [activeTab]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRecyclerData();
  };

  const handleSuccess = (msg) => {
    setSuccessMessage(msg);
    fetchRecyclerData();
    setTimeout(() => setSuccessMessage(''), 5000);
  };

  // Phase 3: Accept incoming recycling request
  const handleAccept = async (requestId) => {
    setActionLoading(true);
    setActionError('');
    try {
      await recyclingRequestService.acceptRequest(requestId);
      setActionSuccess('Request accepted. Asset remains RETIRED until Phase 4 pickup.');
      fetchRecyclerData();
      setTimeout(() => setActionSuccess(''), 6000);
    } catch (err) {
      setActionError(err.message || 'Failed to accept request');
    } finally {
      setActionLoading(false);
    }
  };

  // Phase 3: Reject incoming recycling request (requires reason)
  const handleReject = async (requestId) => {
    if (!rejectReason.trim()) {
      setActionError('Please provide a rejection reason.');
      return;
    }
    setActionLoading(true);
    setActionError('');
    try {
      await recyclingRequestService.rejectRequest(requestId, { rejectionReason: rejectReason.trim() });
      setRejectingId(null);
      setRejectReason('');
      setActionSuccess('Request rejected. Organization can now select another recycler.');
      fetchRecyclerData();
      setTimeout(() => setActionSuccess(''), 6000);
    } catch (err) {
      setActionError(err.message || 'Failed to reject request');
    } finally {
      setActionLoading(false);
    }
  };

  const getCurrentList = () => {
    switch (activeTab) {
      case 'PENDING':
        return pendingAssets;
      case 'RECEIVED':
        return receivedAssets;
      case 'RECYCLING':
        return recyclingAssets;
      case 'RECYCLED':
        return recycledAssets;
      case 'CERTIFIED':
        return certifiedAssets;
      default:
        return pendingAssets;
    }
  };

  const recObj = facilityInfo || (typeof user?.recyclerCompany === 'object' ? user?.recyclerCompany : null);
  const companyName = recObj?.companyName || user?.companyName || 'Recycling Facility';
  const recyclerId = recObj?.recyclerId || user?.recyclerId || '';
  const verificationStatus = recObj?.verificationStatus || 'PENDING';
  const isVerified = verificationStatus === 'VERIFIED';

  return (
    <div className="asset-management-page">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-text">
          <div className="status-pill">
            <span className="dot-active"></span> Recycler Portal Active
          </div>
          <h1>Recycler Facility Dashboard</h1>
          <p>
            Logged in as <strong>{user?.name}</strong> ({companyName}). Manage incoming handovers, physical receipt, hardware recycling, and official CPCB destruction certificates.
          </p>

          {/* Recycler Facility Details: Name, Recycler ID, License Status */}
          {(companyName || recyclerId) && (
            <div
              style={{
                marginTop: '0.85rem',
                padding: '0.65rem 1rem',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '1.25rem',
                flexWrap: 'wrap',
                fontSize: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Building style={{ width: '0.95rem', height: '0.95rem', color: '#a78bfa' }} />
                <span style={{ fontWeight: 700, color: '#ffffff' }}>{companyName}</span>
              </div>
              {recyclerId && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.75rem' }}>Recycler ID:</span>
                  <span
                    style={{
                      fontWeight: 800,
                      fontFamily: 'monospace',
                      background: 'rgba(139, 92, 246, 0.25)',
                      color: '#c4b5fd',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '6px',
                      border: '1px solid rgba(139, 92, 246, 0.4)',
                      fontSize: '0.8rem',
                    }}
                  >
                    {recyclerId}
                  </span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.75rem' }}>License:</span>
                <span
                  style={{
                    fontWeight: 700,
                    color: isVerified ? '#34d399' : '#fbbf24',
                    background: isVerified ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                    border: isVerified ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.35)',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                  }}
                >
                  {isVerified ? 'VERIFIED' : 'PENDING'}
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="role-hero-badge">
          <RefreshCw className="w-12 h-12 text-purple-400" />
        </div>
      </div>

      {/* Stat Counter Cards */}
      <div className="grid-cards-container">
        {/* Phase 3: Incoming Requests — first card */}
        <div
          onClick={() => setActiveTab('INCOMING')}
          className={`info-card hover-card ${activeTab === 'INCOMING' ? 'border-emerald-500' : ''}`}
        >
          <div className="card-label">
            <Inbox className="w-4 h-4 text-emerald-400" /> Incoming Requests
          </div>
          <div className="card-value text-emerald-400">{incomingStats.pending}</div>
          <div className="card-sub">Awaiting Decision</div>
        </div>

        {/* Phase 4: Accepted — need collector assignment */}
        <div
          onClick={() => setActiveTab('ACCEPTED')}
          className={`info-card hover-card ${activeTab === 'ACCEPTED' ? 'border-sky-500' : ''}`}
        >
          <div className="card-label">
            <UserCheck className="w-4 h-4 text-sky-400" /> Accepted Requests
          </div>
          <div className="card-value text-sky-400">{acceptedRequests.length}</div>
          <div className="card-sub">Awaiting Collector</div>
        </div>

        {/* Phase 4: Active Assignments */}
        <div
          onClick={() => setActiveTab('ASSIGNMENTS')}
          className={`info-card hover-card ${activeTab === 'ASSIGNMENTS' ? 'border-violet-500' : ''}`}
        >
          <div className="card-label">
            <Truck className="w-4 h-4 text-violet-400" /> Active Assignments
          </div>
          <div className="card-value text-violet-400">
            {(assignmentStats.assigned || 0) + (assignmentStats.scheduled || 0) + (assignmentStats.started || 0) + (assignmentStats.collected || 0) + (assignmentStats.inTransit || 0)}
          </div>
          <div className="card-sub">In Progress</div>
        </div>

        <div
          onClick={() => setActiveTab('PENDING')}
          className={`info-card hover-card ${activeTab === 'PENDING' ? 'border-purple-500' : ''}`}
        >
          <div className="card-label">
            <Clock className="w-4 h-4 text-purple-400" /> Pending Receipts
          </div>
          <div className="card-value text-purple-400">{stats.pending}</div>
          <div className="card-sub">Awaiting Confirmation</div>
        </div>

        <div
          onClick={() => setActiveTab('RECEIVED')}
          className={`info-card hover-card ${activeTab === 'RECEIVED' ? 'border-cyan-500' : ''}`}
        >
          <div className="card-label">
            <CheckCircle2 className="w-4 h-4 text-cyan-400" /> Received Assets
          </div>
          <div className="card-value text-cyan-400">{stats.received}</div>
          <div className="card-sub">Ready for Recycling</div>
        </div>

        <div
          onClick={() => setActiveTab('RECYCLING')}
          className={`info-card hover-card ${activeTab === 'RECYCLING' ? 'border-orange-500' : ''}`}
        >
          <div className="card-label">
            <RefreshCw className="w-4 h-4 text-orange-400" /> In Progress
          </div>
          <div className="card-value text-orange-400">{stats.recycling}</div>
          <div className="card-sub">Currently Recycling</div>
        </div>

        <div
          onClick={() => setActiveTab('RECYCLED')}
          className={`info-card hover-card ${activeTab === 'RECYCLED' ? 'border-amber-500' : ''}`}
        >
          <div className="card-label">
            <Flame className="w-4 h-4 text-amber-400" /> Recycled Hardware
          </div>
          <div className="card-value text-amber-400">{stats.recycled}</div>
          <div className="card-sub">Awaiting Certificate Upload</div>
        </div>

        <div
          onClick={() => setActiveTab('CERTIFIED')}
          className={`info-card hover-card ${activeTab === 'CERTIFIED' ? 'border-emerald-500' : ''}`}
        >
          <div className="card-label">
            <Award className="w-4 h-4 text-emerald-400" /> Certified Finalized
          </div>
          <div className="card-value text-emerald-400">{stats.certified}</div>
          <div className="card-sub">Official Certificate Uploaded</div>
        </div>
      </div>

      {/* Success Notification Alert */}
      {successMessage && (
        <div className="alert-success">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="alert-error">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
          <button onClick={fetchRecyclerData} className="ml-auto underline font-bold">
            Retry
          </button>
        </div>
      )}

      {/* Search & Tabs Toolbar */}
      <div className="toolbar-container">
        <form onSubmit={handleSearchSubmit} className="search-form">
          <div className="search-input-wrapper">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search assigned handovers by Asset ID, Name, Serial Number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-search">
            Search
          </button>
        </form>

        <div className="flex items-center gap-2 mt-2 flex-wrap">
          {/* Phase 3: Incoming Requests tab — first */}
          <button
            onClick={() => setActiveTab('INCOMING')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'INCOMING'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/40'
                : 'bg-black/40 text-gray-400 border border-gray-700 hover:text-white'
            }`}
          >
            <Inbox style={{ width: '0.75rem', height: '0.75rem', display: 'inline', marginRight: '0.3rem' }} />
            Incoming ({incomingStats.pending})
          </button>

          {/* Phase 4: Accepted Requests tab */}
          <button
            onClick={() => setActiveTab('ACCEPTED')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'ACCEPTED'
                ? 'bg-sky-600 text-white shadow-lg shadow-sky-900/40'
                : 'bg-black/40 text-gray-400 border border-gray-700 hover:text-white'
            }`}
          >
            <UserCheck style={{ width: '0.75rem', height: '0.75rem', display: 'inline', marginRight: '0.3rem' }} />
            Accepted ({acceptedRequests.length})
          </button>

          {/* Phase 4: Active Assignments tab */}
          <button
            onClick={() => setActiveTab('ASSIGNMENTS')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'ASSIGNMENTS'
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/40'
                : 'bg-black/40 text-gray-400 border border-gray-700 hover:text-white'
            }`}
          >
            <Truck style={{ width: '0.75rem', height: '0.75rem', display: 'inline', marginRight: '0.3rem' }} />
            Assignments ({companyAssignments.length})
          </button>

          <button
            onClick={() => setActiveTab('PENDING')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'PENDING'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/40'
                : 'bg-black/40 text-gray-400 border border-gray-700 hover:text-white'
            }`}
          >
            Pending ({stats.pending})
          </button>

          <button
            onClick={() => setActiveTab('RECEIVED')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'RECEIVED'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/40'
                : 'bg-black/40 text-gray-400 border border-gray-700 hover:text-white'
            }`}
          >
            Received ({stats.received})
          </button>

          <button
            onClick={() => setActiveTab('RECYCLED')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'RECYCLED'
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/40'
                : 'bg-black/40 text-gray-400 border border-gray-700 hover:text-white'
            }`}
          >
            Recycled ({stats.recycled})
          </button>

          <button
            onClick={() => setActiveTab('CERTIFIED')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'CERTIFIED'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/40'
                : 'bg-black/40 text-gray-400 border border-gray-700 hover:text-white'
            }`}
          >
            Certified ({stats.certified})
          </button>
        </div>
      </div>

      {/* Phase 3: Action alerts */}
      {actionSuccess && (
        <div className="alert-success">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
          <span>{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="alert-error">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{actionError}</span>
          <button onClick={() => setActionError('')} className="ml-auto text-xs underline">Dismiss</button>
        </div>
      )}

      {/* ── Phase 4: ACCEPTED Requests Tab (need collector assignment) ── */}
      {activeTab === 'ACCEPTED' && (
        loading ? (
          <SkeletonLoader type="table" count={3} />
        ) : acceptedRequests.length === 0 ? (
          <div className="empty-state-card">
            <div className="empty-icon-box">
              <UserCheck className="w-12 h-12 text-gray-500" />
            </div>
            <h2>No Accepted Requests Pending Collector Assignment</h2>
            <p>Accepted recycling requests that still need a collector to be assigned will appear here.</p>
          </div>
        ) : (
          <div className="table-responsive-container">
            <table className="asset-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Asset</th>
                  <th>Organization</th>
                  <th>Accepted On</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {acceptedRequests.map((req) => (
                  <tr key={req._id}>
                    <td>
                      <button
                        onClick={() => setViewingRequest(req)}
                        className="asset-id-code"
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: 'left',
                          padding: 0,
                          fontSize: '0.78rem',
                          color: '#38bdf8',
                          textDecoration: 'underline',
                        }}
                        title="Click to view full request details"
                      >
                        {req.requestId}
                      </button>
                    </td>
                    <td>
                      <div
                        onClick={() => setViewingRequest(req)}
                        style={{ cursor: 'pointer' }}
                        title="Click to view details"
                      >
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{req.asset?.assetId || '—'}</div>
                        <div style={{ fontSize: '0.72rem', opacity: 0.65 }}>{req.asset?.type} · {req.asset?.name}</div>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        {req.organization?.name || (typeof req.organization === 'string' ? req.organization : req.requestedBy?.organization || '—')}
                      </span>
                      {req.asset?.location && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          📍 {req.asset.location}
                        </div>
                      )}
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{req.decidedAt ? new Date(req.decidedAt).toLocaleDateString() : '—'}</td>
                    <td className="text-right">
                      <div className="table-actions" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
                        <button
                          onClick={() => setViewingRequest(req)}
                          className="btn-action-icon view"
                          title="Open Request Details"
                          style={{
                            padding: '0.35rem 0.6rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            fontSize: '0.75rem',
                          }}
                        >
                          <Eye className="w-4 h-4" />
                          <span>Details</span>
                        </button>
                        <button
                          className="btn btn-primary"
                          style={{ fontSize: '0.78rem', padding: '0.35rem 0.85rem' }}
                          onClick={() => setAssigningRequest(req)}
                          title="Assign Recycler Staff / Collector"
                        >
                          <UserCheck style={{ width: '0.8rem', height: '0.8rem' }} />
                          Assign Staff
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* ── Phase 4: ASSIGNMENTS Tab (all company assignments) ── */}
      {activeTab === 'ASSIGNMENTS' && (
        loading ? (
          <SkeletonLoader type="table" count={4} />
        ) : companyAssignments.length === 0 ? (
          <div className="empty-state-card">
            <div className="empty-icon-box">
              <Truck className="w-12 h-12 text-gray-500" />
            </div>
            <h2>No Active Collector Assignments</h2>
            <p>Assignments created after accepting recycling requests will appear here. Assign a collector from the Accepted tab.</p>
          </div>
        ) : (
          <div className="table-responsive-container">
            <table className="asset-table">
              <thead>
                <tr>
                  <th>Assignment ID</th>
                  <th>Asset</th>
                  <th>Organization</th>
                  <th>Collector</th>
                  <th>Scheduled Pickup</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {companyAssignments.map((a) => (
                  <tr key={a._id}>
                    <td><code style={{ fontSize: '0.78rem' }}>{a.assignmentId}</code></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{a.asset?.assetId || '—'}</div>
                      <div style={{ fontSize: '0.72rem', opacity: 0.65 }}>{a.asset?.type}</div>
                    </td>
                    <td>{a.organization?.name || (typeof a.organization === 'string' ? a.organization : '—')}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{a.collector?.name || '—'}</div>
                      <div style={{ fontSize: '0.72rem', opacity: 0.65 }}>{a.collector?.phone || a.collector?.email}</div>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      {a.scheduledPickupAt
                        ? new Date(a.scheduledPickupAt).toLocaleString()
                        : <span style={{ opacity: 0.5 }}>Not scheduled</span>
                      }
                    </td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* ── Phase 3: INCOMING Requests Tab ── */}
      {activeTab === 'INCOMING' && (
        loading ? (
          <SkeletonLoader type="table" count={4} />
        ) : incomingRequests.length === 0 ? (
          <div className="empty-state-card">
            <div className="empty-icon-box">
              <Inbox className="w-12 h-12 text-gray-500" />
            </div>
            <h2>No Incoming Recycling Requests</h2>
            <p>Organizations will send recycling requests here once their assets are retired and a recycler is selected.</p>
          </div>
        ) : (
          <div className="table-responsive-container">
            <table className="asset-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Asset</th>
                  <th>Organization</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {incomingRequests.map((req) => (
                  <tr key={req._id}>
                    <td>
                      <button
                        onClick={() => setViewingRequest(req)}
                        className="asset-id-code"
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          textAlign: 'left',
                          padding: 0,
                          fontSize: '0.7rem',
                          color: '#38bdf8',
                          textDecoration: 'underline',
                        }}
                        title="Click to view full request details"
                      >
                        {req.requestId}
                      </button>
                    </td>
                    <td>
                      <div
                        onClick={() => setViewingRequest(req)}
                        style={{ cursor: 'pointer' }}
                        className="asset-name-cell"
                        title="Click to view details"
                      >
                        <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.85rem' }}>
                          {req.asset?.assetId}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {req.asset?.type} — {req.asset?.name}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        {req.organization?.name || (typeof req.organization === 'string' ? req.organization : req.requestedBy?.organization || '—')}
                      </span>
                      {req.asset?.location && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          📍 {req.asset.location}
                        </div>
                      )}
                    </td>
                    <td>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {new Date(req.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="text-right">
                      <div className="table-actions">
                        {req.status === 'PENDING' && (
                          <>
                            {rejectingId === req._id ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', justifyContent: 'flex-end' }}>
                                <input
                                  type="text"
                                  placeholder="Rejection reason..."
                                  value={rejectReason}
                                  onChange={(e) => setRejectReason(e.target.value)}
                                  style={{
                                    padding: '0.25rem 0.5rem', borderRadius: '0.4rem',
                                    border: '1px solid rgba(239,68,68,0.4)',
                                    background: 'rgba(0,0,0,0.3)', color: 'white',
                                    fontSize: '0.72rem', width: '160px',
                                  }}
                                />
                                <button
                                  onClick={() => handleReject(req._id)}
                                  disabled={actionLoading}
                                  style={{
                                    padding: '0.25rem 0.6rem', borderRadius: '0.4rem', fontSize: '0.7rem',
                                    background: 'rgba(239,68,68,0.2)', color: '#fca5a5',
                                    border: '1px solid rgba(239,68,68,0.35)', cursor: 'pointer', fontWeight: 700,
                                  }}
                                >
                                  {actionLoading ? '...' : 'Confirm'}
                                </button>
                                <button
                                  onClick={() => { setRejectingId(null); setRejectReason(''); }}
                                  style={{
                                    padding: '0.25rem 0.5rem', borderRadius: '0.4rem', fontSize: '0.7rem',
                                    background: 'transparent', color: '#94a3b8',
                                    border: '1px solid rgba(100,116,139,0.3)', cursor: 'pointer',
                                  }}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  onClick={() => handleAccept(req._id)}
                                  disabled={actionLoading}
                                  style={{
                                    padding: '0.3rem 0.7rem', borderRadius: '0.4rem', fontSize: '0.72rem',
                                    background: 'rgba(16,185,129,0.15)', color: '#34d399',
                                    border: '1px solid rgba(16,185,129,0.35)', cursor: 'pointer', fontWeight: 700,
                                    display: 'flex', alignItems: 'center', gap: '0.25rem',
                                  }}
                                >
                                  <Check style={{ width: '0.75rem' }} /> Accept
                                </button>
                                <button
                                  onClick={() => { setRejectingId(req._id); setActionError(''); }}
                                  style={{
                                    padding: '0.3rem 0.7rem', borderRadius: '0.4rem', fontSize: '0.72rem',
                                    background: 'rgba(239,68,68,0.1)', color: '#fca5a5',
                                    border: '1px solid rgba(239,68,68,0.3)', cursor: 'pointer', fontWeight: 700,
                                    display: 'flex', alignItems: 'center', gap: '0.25rem',
                                  }}
                                >
                                  <XCircle style={{ width: '0.75rem' }} /> Reject
                                </button>
                              </>
                            )}
                          </>
                        )}
                        {req.status === 'ACCEPTED' && (
                          <span style={{ fontSize: '0.72rem', color: '#34d399', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <CheckCircle2 style={{ width: '0.8rem' }} /> Accepted
                          </span>
                        )}
                        {req.status === 'REJECTED' && (
                          <span style={{ fontSize: '0.72rem', color: '#fca5a5', fontWeight: 700 }}>
                            Rejected
                            {req.rejectionReason && (
                              <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                                {req.rejectionReason}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Content Table — existing handover tabs (PENDING/RECEIVED/RECYCLED/CERTIFIED) */}
      {!['INCOMING', 'ACCEPTED', 'ASSIGNMENTS'].includes(activeTab) && (loading ? (
        <SkeletonLoader type="table" count={5} />
      ) : getCurrentList().length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-icon-box">
            <PackageX className="w-12 h-12 text-gray-500" />
          </div>
          <h2>No Assets Found in {activeTab} Inventory</h2>
          <p>There are currently no assets under this filter tab.</p>
        </div>
      ) : (
        <div className="table-responsive-container">
          <table className="asset-table">
            <thead>
              <tr>
                <th>Asset ID</th>
                <th>Name & Specs</th>
                <th>Institution Dept</th>
                <th>Handover Date</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {getCurrentList().map((asset) => (
                <tr key={asset._id}>
                  {/* Asset ID */}
                  <td>
                    <span className="asset-id-code">{asset.assetId}</span>
                  </td>

                  {/* Name */}
                  <td>
                    <div className="asset-name-cell">
                      <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{asset.name}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {asset.brand} {asset.model} • S/N: {asset.serialNumber}
                      </span>
                    </div>
                  </td>

                  {/* Institution Dept */}
                  <td>
                    <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                      {asset.department}
                    </span>
                  </td>

                  {/* Handover Date */}
                  <td>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {asset.handoverDetails?.handoverDate
                        ? new Date(asset.handoverDetails.handoverDate).toLocaleDateString()
                        : 'N/A'}
                    </span>
                  </td>

                  {/* Status */}
                  <td>
                    <StatusBadge status={asset.status} />
                  </td>

                  {/* Actions */}
                  <td className="text-right">
                    <div className="table-actions">
                      <button
                        onClick={() => setViewingAssetId(asset._id)}
                        className="btn-action-icon view"
                        title="View Asset Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {asset.status === 'HANDED_OVER' && (
                        <button
                          onClick={() => setConfirmingAsset(asset)}
                          className="btn-action-status retire"
                          style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', borderColor: '#10b981' }}
                          title="Confirm Physical Receipt"
                        >
                          <PackageCheck className="w-3.5 h-3.5 mr-1" /> Confirm Receipt
                        </button>
                      )}

                      {asset.status === 'RECEIVED' && (
                        <button
                          onClick={async () => {
                            try {
                              await recyclingService.startRecycling(asset._id);
                              handleSuccess('Recycling process started successfully.');
                            } catch (err) {
                              setActionError(err.message || 'Failed to start recycling');
                            }
                          }}
                          className="btn-action-status collect"
                          style={{ background: 'rgba(249, 115, 22, 0.2)', color: '#fb923c', borderColor: '#f97316' }}
                          title="Start Recycling Process"
                        >
                          <RefreshCw className="w-3.5 h-3.5 mr-1" /> Start Recycling
                        </button>
                      )}

                      {asset.status === 'RECYCLING_IN_PROGRESS' && (
                        <button
                          onClick={() => setRecyclingAsset(asset)}
                          className="btn-action-status collect"
                          style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', borderColor: '#f59e0b' }}
                          title="Mark Asset as Recycled"
                        >
                          <Flame className="w-3.5 h-3.5 mr-1" /> Complete Recycling
                        </button>
                      )}

                      {asset.status === 'RECYCLED' && (
                        <button
                          onClick={() => setCertifyingAsset(asset)}
                          className="btn-action-status handover"
                          style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', borderColor: '#10b981' }}
                          title="Provide Digital Certificate"
                        >
                          <Award className="w-3.5 h-3.5 mr-1" /> Provide Certificate
                        </button>
                      )}

                      {asset.status === 'CERTIFIED' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => {
                              setViewingCertificateAsset(asset);
                            }}
                            className="btn-action-status"
                            style={{
                              background: 'rgba(16, 185, 129, 0.15)',
                              color: '#34d399',
                              borderColor: 'rgba(16, 185, 129, 0.4)',
                              padding: '0.25rem 0.6rem',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                            }}
                            title="View Digital Recycling Certificate"
                          >
                            <Award className="w-3.5 h-3.5" /> Certificate
                          </button>
                          <button
                            onClick={() => {
                              certificateService.downloadCertificatePDF(
                                asset.certificateDetails?.certificateNumber || asset.assetId
                              );
                            }}
                            className="btn-action-icon"
                            style={{
                              padding: '0.35rem',
                              background: 'rgba(16, 185, 129, 0.1)',
                              color: '#34d399',
                              border: '1px solid rgba(16, 185, 129, 0.2)',
                            }}
                            title="Download Certificate PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {/* Modals */}
      <ConfirmReceiptModal
        isOpen={!!confirmingAsset}
        onClose={() => setConfirmingAsset(null)}
        onSuccess={handleSuccess}
        asset={confirmingAsset}
      />

      <RecycleAssetModal
        isOpen={!!recyclingAsset}
        onClose={() => setRecyclingAsset(null)}
        onSuccess={handleSuccess}
        asset={recyclingAsset}
      />

      <ProvideCertificateModal
        isOpen={!!certifyingAsset}
        onClose={() => setCertifyingAsset(null)}
        onSuccess={(generatedCert) => {
          setCertifyingAsset(null);
          setViewingCertificate(generatedCert);
          handleSuccess(`Certificate ${generatedCert.certificateNumber} generated successfully!`);
        }}
        asset={certifyingAsset}
      />

      <DigitalCertificateModal
        isOpen={!!viewingCertificate || !!viewingCertificateAsset}
        onClose={() => {
          setViewingCertificate(null);
          setViewingCertificateAsset(null);
        }}
        certificate={viewingCertificate}
        asset={viewingCertificateAsset}
      />

      <AssetDetailsModal
        assetId={viewingAssetId}
        isOpen={!!viewingAssetId}
        onClose={() => setViewingAssetId(null)}
        onRefresh={fetchRecyclerData}
      />

      {/* Phase 4: Assign Collector Modal */}
      {assigningRequest && (
        <AssignCollectorModal
          request={assigningRequest}
          onClose={() => setAssigningRequest(null)}
          onSuccess={(assignment) => {
            setActionSuccess(`Collector '${assignment?.collector?.name || 'assigned'}' assigned successfully! Assignment ID: ${assignment?.assignmentId}`);
            fetchRecyclerData();
            setTimeout(() => setActionSuccess(''), 7000);
          }}
        />
      )}

      {/* Phase 3/4: Recycling Request Details Modal */}
      {viewingRequest && (
        <RecyclingRequestDetailsModal
          isOpen={!!viewingRequest}
          request={viewingRequest}
          requestId={viewingRequest?._id || viewingRequest?.requestId}
          onClose={() => setViewingRequest(null)}
          onAssignStaff={(reqToAssign) => {
            setViewingRequest(null);
            setAssigningRequest(reqToAssign);
          }}
          onRefresh={fetchRecyclerData}
        />
      )}
    </div>
  );
};

export default RecyclerDashboardPage;
