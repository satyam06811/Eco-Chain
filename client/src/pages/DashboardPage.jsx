import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardService } from '../services/api.js';
import { subscribeToRealtimeEvent } from '../services/realtime.js';
import NeedsAttentionCard from '../components/NeedsAttentionCard.jsx';
import AnalyticsCharts from '../components/AnalyticsCharts.jsx';
import AssetDetailsModal from '../components/AssetDetailsModal.jsx';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import { Link } from 'react-router-dom';
import {
  Cpu,
  Archive,
  Truck,
  RefreshCw,
  PackageCheck,
  Flame,
  Award,
  ShieldCheck,
  AlertTriangle,
  Clock,
  FileText,
  Briefcase,
  Factory,
  ChevronRight,
  TrendingUp,
  RotateCcw,
  Building,
} from 'lucide-react';

const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getSummary();
      setData(response);
    } catch (err) {
      setError(err.message || 'Failed to fetch dashboard summary metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Subscribe to live organization events
    const unsub1 = subscribeToRealtimeEvent('ASSET_STATUS_CHANGED', () => fetchDashboardData());
    const unsub2 = subscribeToRealtimeEvent('ASSET_COLLECTED', () => fetchDashboardData());
    const unsub3 = subscribeToRealtimeEvent('ASSET_DELIVERED', () => fetchDashboardData());
    const unsub4 = subscribeToRealtimeEvent('ASSET_RECEIVED', () => fetchDashboardData());
    const unsub5 = subscribeToRealtimeEvent('RECYCLING_STARTED', () => fetchDashboardData());
    const unsub6 = subscribeToRealtimeEvent('RECYCLING_COMPLETED', () => fetchDashboardData());
    const unsub7 = subscribeToRealtimeEvent('CERTIFICATE_GENERATED', () => fetchDashboardData());
    const unsub8 = subscribeToRealtimeEvent('ASSET_CERTIFIED', () => fetchDashboardData());

    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
      unsub5();
      unsub6();
      unsub7();
      unsub8();
    };
  }, []);

  const kpis = data?.kpis || {
    total: 0,
    active: 0,
    retired: 0,
    collected: 0,
    pendingHandover: 0,
    handedOver: 0,
    received: 0,
    recycled: 0,
    certified: 0,
    verifiedRecyclers: 0,
  };

  const role = user?.role || 'ORGANIZATION_ADMIN';
  const orgObj = typeof user?.organization === 'object' ? user?.organization : null;
  const orgName = orgObj?.name || user?.organizationName || '';
  const orgId = orgObj?.organizationId || '';
  const orgType = orgObj?.type || user?.organizationType || 'College';

  const recObj = typeof user?.recyclerCompany === 'object' ? user?.recyclerCompany : null;
  const recName = recObj?.companyName || user?.companyName || '';
  const recyclerId = recObj?.recyclerId || user?.recyclerId || '';

  // Get current time greeting
  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const kpiCards = [
    {
      label: 'Total Assets',
      value: kpis.total,
      sub: 'Registered Inventory',
      icon: <Briefcase style={{ width: '1rem', height: '1rem', color: '#94a3b8' }} />,
      link: '/assets',
      className: 'kpi-total',
    },
    {
      label: 'Active Assets',
      value: kpis.active,
      sub: 'In Active Service',
      icon: <Cpu style={{ width: '1rem', height: '1rem', color: '#059669' }} />,
      link: '/assets?status=ACTIVE',
      className: 'kpi-active',
    },
    {
      label: 'Retired Assets',
      value: kpis.retired,
      sub: 'Pending Collection',
      icon: <Archive style={{ width: '1rem', height: '1rem', color: '#d97706' }} />,
      link: '/assets?status=RETIRED',
      className: 'kpi-retired',
    },
    {
      label: 'Collected',
      value: kpis.collected,
      sub: 'In Depot Storage',
      icon: <Truck style={{ width: '1rem', height: '1rem', color: '#0284c7' }} />,
      link: '/assets?status=COLLECTED',
      className: 'kpi-collected',
    },
    {
      label: 'Pending Handover',
      value: kpis.pendingHandover,
      sub: 'Ready for Recycler',
      icon: <Clock style={{ width: '1rem', height: '1rem', color: '#7c3aed' }} />,
      link: '/assets?status=COLLECTED',
      className: 'kpi-pending-handover',
    },
    {
      label: 'Handed Over',
      value: kpis.handedOver,
      sub: 'In Transit / Recycler',
      icon: <RefreshCw style={{ width: '1rem', height: '1rem', color: '#9333ea' }} />,
      link: '/assets?status=HANDED_OVER',
      className: 'kpi-handed-over',
    },
    {
      label: 'Received',
      value: kpis.received,
      sub: 'Receipt Confirmed',
      icon: <PackageCheck style={{ width: '1rem', height: '1rem', color: '#0369a1' }} />,
      link: role === 'RECYCLER' ? '/recycler/dashboard' : '/assets?status=RECEIVED',
      className: 'kpi-received',
    },
    {
      label: 'Recycled',
      value: kpis.recycled,
      sub: 'Hardware Shredded',
      icon: <Flame style={{ width: '1rem', height: '1rem', color: '#d97706' }} />,
      link: role === 'RECYCLER' ? '/recycler/dashboard' : '/assets?status=RECYCLED',
      className: 'kpi-recycled',
    },
    {
      label: 'Certified',
      value: kpis.certified,
      sub: 'Official CPCB Cert',
      icon: <Award style={{ width: '1rem', height: '1rem', color: '#059669' }} />,
      link: '/assets?status=CERTIFIED',
      className: 'kpi-certified',
    },
    {
      label: 'Verified Recyclers',
      value: kpis.verifiedRecyclers,
      sub: 'CPCB Authorized',
      icon: <Factory style={{ width: '1rem', height: '1rem', color: '#0891b2' }} />,
      link: '/recyclers',
      className: 'kpi-recyclers',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-text">
          <div className="status-pill">
            <span className="dot-active" aria-hidden="true" />
            Institutional E-Waste Management System
          </div>
          <h1>
            {getGreeting()}, {user?.name?.split(' ')[0] || 'Administrator'}
          </h1>
          <p>
            Role:{' '}
            <strong style={{ color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {role}
            </strong>{' '}
            &bull; {today}
          </p>

          {/* Organization Details: Name, ID, Type (prominently displayed) */}
          {role === 'ORGANIZATION_ADMIN' && orgName && (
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
                <Building style={{ width: '0.95rem', height: '0.95rem', color: '#34d399' }} />
                <span style={{ fontWeight: 700, color: '#ffffff' }}>{orgName}</span>
              </div>
              {orgId && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.75rem' }}>Organization ID:</span>
                  <span
                    style={{
                      fontWeight: 800,
                      fontFamily: 'monospace',
                      background: 'rgba(16, 185, 129, 0.25)',
                      color: '#34d399',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '6px',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                      fontSize: '0.8rem',
                    }}
                  >
                    {orgId}
                  </span>
                </div>
              )}
              {orgType && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.75rem' }}>Type:</span>
                  <span
                    style={{
                      fontWeight: 600,
                      color: '#e2e8f0',
                      background: 'rgba(255, 255, 255, 0.1)',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                    }}
                  >
                    {orgType}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Recycler Details: Name, Recycler ID, Status */}
          {(role === 'RECYCLER' || role === 'RECYCLER_ADMIN' || role === 'RECYCLER_STAFF') && (recName || recyclerId) && (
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
              {recName && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Factory style={{ width: '0.95rem', height: '0.95rem', color: '#a78bfa' }} />
                  <span style={{ fontWeight: 700, color: '#ffffff' }}>{recName}</span>
                </div>
              )}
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
                    color: recObj?.verificationStatus === 'VERIFIED' ? '#34d399' : '#fbbf24',
                    background: recObj?.verificationStatus === 'VERIFIED' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                    border: recObj?.verificationStatus === 'VERIFIED' ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.35)',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                  }}
                >
                  {recObj?.verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'PENDING'}
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="role-hero-badge" aria-hidden="true">
          <ShieldCheck style={{ width: '2.25rem', height: '2.25rem', color: '#34d399' }} />
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <SkeletonLoader type="cards" count={10} />
      ) : error ? (
        <div className="alert-error" role="alert">
          <AlertTriangle style={{ width: '1.1rem', height: '1.1rem', flexShrink: 0 }} aria-hidden="true" />
          <span>{error}</span>
          <button
            onClick={fetchDashboardData}
            className="btn-secondary"
            style={{ marginLeft: 'auto', fontSize: '0.78rem', padding: '0.3rem 0.75rem' }}
          >
            <RotateCcw style={{ width: '0.8rem', height: '0.8rem' }} aria-hidden="true" /> Retry
          </button>
        </div>
      ) : (
        <>
          {/* KPI Cards Grid */}
          <div className="kpi-10-grid">
            {kpiCards.map((kpi) => (
              <Link
                key={kpi.label}
                to={kpi.link}
                className={`kpi-card ${kpi.className}`}
                aria-label={`${kpi.label}: ${kpi.value}`}
              >
                <div className="kpi-top">
                  <span className="kpi-label">{kpi.label}</span>
                  <span aria-hidden="true">{kpi.icon}</span>
                </div>
                <div className="kpi-val">{kpi.value}</div>
                <div className="kpi-sub">{kpi.sub}</div>
              </Link>
            ))}
          </div>

          {/* Needs Attention */}
          <NeedsAttentionCard
            items={data?.needsAttention || []}
            onSelectAsset={(id) => setSelectedAssetId(id)}
          />

          {/* Analytics Charts */}
          <AnalyticsCharts
            statusDistribution={data?.statusDistribution}
            typeDistribution={data?.typeDistribution}
            monthlyRetirements={data?.monthlyRetirements}
            monthlyRecyclings={data?.monthlyRecyclings}
            recyclerOutput={data?.recyclerOutput}
          />

          {/* Activity & Certificates Grid */}
          <div
            className="dashboard-activity-grid"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}
          >
            {/* Recent Audit Activity */}
            <div className="activity-card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText style={{ width: '1rem', height: '1rem', color: 'var(--primary)' }} aria-hidden="true" />
                  <h3>Recent Audit Log Trail</h3>
                </div>
                <Link
                  to="/assets"
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--primary)',
                    textDecoration: 'none',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.2rem',
                  }}
                >
                  View All <ChevronRight style={{ width: '0.8rem', height: '0.8rem' }} />
                </Link>
              </div>
              <div className="activity-list">
                {!data?.recentActivity?.length ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1.5rem 0' }}>
                    No activity recorded yet.
                  </p>
                ) : (
                  data.recentActivity.map((act) => (
                    <div key={act._id} className="activity-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                        <span className="action-tag">{act.action}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {act.remarks}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>
                        {new Date(act.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent CPCB Certificates */}
            <div className="activity-card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Award style={{ width: '1rem', height: '1rem', color: 'var(--primary)' }} aria-hidden="true" />
                  <h3>Recent CPCB Certificates</h3>
                </div>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  {kpis.certified} total
                </span>
              </div>
              <div className="activity-list">
                {!data?.recentCertificates?.length ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1.5rem 0' }}>
                    No certificates uploaded yet.
                  </p>
                ) : (
                  data.recentCertificates.map((cert) => (
                    <div key={cert._id} className="activity-item">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', minWidth: 0 }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)' }}>
                          {cert.certificateNumber}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {cert.asset?.assetId || 'Asset'} — {cert.asset?.name}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                        {cert.certificateDate ? new Date(cert.certificateDate).toLocaleDateString() : 'N/A'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Asset Details Modal */}
      <AssetDetailsModal
        assetId={selectedAssetId}
        isOpen={!!selectedAssetId}
        onClose={() => setSelectedAssetId(null)}
        onRefresh={fetchDashboardData}
      />
    </div>
  );
};

export default DashboardPage;
