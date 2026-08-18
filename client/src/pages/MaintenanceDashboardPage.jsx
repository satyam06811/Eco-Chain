import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardService } from '../services/api.js';
import { Link } from 'react-router-dom';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import AssetDetailsModal from '../components/AssetDetailsModal.jsx';
import {
  Cpu,
  Archive,
  Truck,
  RefreshCw,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Clock,
  Wrench,
  ClipboardList,
  ChevronRight,
  FileText,
  Activity,
} from 'lucide-react';

const MaintenanceDashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getSummary();
      setData(response);
    } catch (err) {
      setError(err.message || 'Failed to fetch maintenance dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const kpis = data?.kpis || {
    total: 0,
    active: 0,
    retired: 0,
    collected: 0,
    handedOver: 0,
  };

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

  // Filter needs-attention items relevant to maintenance (RETIRED = needs collection, COLLECTED = needs handover)
  const maintenanceAttentionItems = (data?.needsAttention || []).filter((item) =>
    ['RETIRED', 'COLLECTED'].includes(item.status)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-text">
          <div className="status-pill">
            <span className="dot-active" aria-hidden="true" />
            Maintenance Operations — E-Waste Chain-of-Custody
          </div>
          <h1>
            {getGreeting()}, {user?.name?.split(' ')[0] || 'Maintenance Staff'}
          </h1>
          <p>
            Role:{' '}
            <strong style={{ color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Maintenance Staff
            </strong>{' '}
            &bull; {today}
          </p>
        </div>
        <div className="role-hero-badge" aria-hidden="true">
          <Wrench style={{ width: '2.25rem', height: '2.25rem', color: '#34d399' }} />
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <SkeletonLoader type="cards" count={4} />
      ) : error ? (
        <div className="alert-error" role="alert">
          <AlertTriangle style={{ width: '1.1rem', height: '1.1rem', flexShrink: 0 }} aria-hidden="true" />
          <span>{error}</span>
          <button
            onClick={fetchData}
            className="btn-secondary"
            style={{ marginLeft: 'auto', fontSize: '0.78rem', padding: '0.3rem 0.75rem' }}
          >
            <RotateCcw style={{ width: '0.8rem', height: '0.8rem' }} aria-hidden="true" /> Retry
          </button>
        </div>
      ) : (
        <>
          {/* KPI Cards — Maintenance Relevant Only */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
            }}
          >
            {/* Total Assets */}
            <Link to="/assets" className="kpi-card kpi-total" aria-label={`Total Assets: ${kpis.total}`}>
              <div className="kpi-top">
                <span className="kpi-label">Total Assets</span>
                <Cpu style={{ width: '1rem', height: '1rem', color: '#94a3b8' }} />
              </div>
              <div className="kpi-val">{kpis.total}</div>
              <div className="kpi-sub">All Registered</div>
            </Link>

            {/* Active */}
            <Link to="/assets?status=ACTIVE" className="kpi-card kpi-active" aria-label={`Active: ${kpis.active}`}>
              <div className="kpi-top">
                <span className="kpi-label">Active</span>
                <ShieldCheck style={{ width: '1rem', height: '1rem', color: '#059669' }} />
              </div>
              <div className="kpi-val">{kpis.active}</div>
              <div className="kpi-sub">In Service</div>
            </Link>

            {/* Retired — needs maintenance attention */}
            <Link
              to="/assets?status=RETIRED"
              className="kpi-card kpi-retired"
              aria-label={`Retired: ${kpis.retired}`}
            >
              <div className="kpi-top">
                <span className="kpi-label">Retired</span>
                <Archive style={{ width: '1rem', height: '1rem', color: '#d97706' }} />
              </div>
              <div className="kpi-val">{kpis.retired}</div>
              <div className="kpi-sub">Pending Collection</div>
            </Link>

            {/* Collected — needs handover */}
            <Link
              to="/assets?status=COLLECTED"
              className="kpi-card kpi-collected"
              aria-label={`Collected: ${kpis.collected}`}
            >
              <div className="kpi-top">
                <span className="kpi-label">Collected</span>
                <Truck style={{ width: '1rem', height: '1rem', color: '#0284c7' }} />
              </div>
              <div className="kpi-val">{kpis.collected}</div>
              <div className="kpi-sub">In Depot</div>
            </Link>

            {/* Handed Over */}
            <Link
              to="/assets?status=HANDED_OVER"
              className="kpi-card kpi-handed-over"
              aria-label={`Handed Over: ${kpis.handedOver}`}
            >
              <div className="kpi-top">
                <span className="kpi-label">Handed Over</span>
                <RefreshCw style={{ width: '1rem', height: '1rem', color: '#9333ea' }} />
              </div>
              <div className="kpi-val">{kpis.handedOver}</div>
              <div className="kpi-sub">At Recycler</div>
            </Link>
          </div>

          {/* Quick Actions */}
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '16px',
              padding: '1.25rem 1.5rem',
            }}
          >
            <div className="card-header" style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ClipboardList
                  style={{ width: '1rem', height: '1rem', color: 'var(--primary)' }}
                  aria-hidden="true"
                />
                <h3>Quick Actions</h3>
              </div>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '0.75rem',
              }}
            >
              <Link
                to="/assets?status=RETIRED"
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}
              >
                <Archive style={{ width: '0.9rem', height: '0.9rem' }} />
                View Retired Assets
                <ChevronRight style={{ width: '0.8rem', height: '0.8rem', marginLeft: 'auto' }} />
              </Link>
              <Link
                to="/assets?status=COLLECTED"
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}
              >
                <Truck style={{ width: '0.9rem', height: '0.9rem' }} />
                Manage Collected Assets
                <ChevronRight style={{ width: '0.8rem', height: '0.8rem', marginLeft: 'auto' }} />
              </Link>
              <Link
                to="/assets"
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}
              >
                <Cpu style={{ width: '0.9rem', height: '0.9rem' }} />
                All Asset Records
                <ChevronRight style={{ width: '0.8rem', height: '0.8rem', marginLeft: 'auto' }} />
              </Link>
            </div>
          </div>

          {/* Needs Attention — Maintenance Relevant Items */}
          {maintenanceAttentionItems.length > 0 && (
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid rgba(245,158,11,0.3)',
                borderRadius: '16px',
                padding: '1.25rem 1.5rem',
              }}
            >
              <div className="card-header" style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertTriangle
                    style={{ width: '1rem', height: '1rem', color: '#f59e0b' }}
                    aria-hidden="true"
                  />
                  <h3>Needs Your Attention ({maintenanceAttentionItems.length})</h3>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {maintenanceAttentionItems.slice(0, 5).map((item) => (
                  <div
                    key={item._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem 1rem',
                      background: 'var(--bg-main)',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      gap: '1rem',
                      cursor: 'pointer',
                    }}
                    onClick={() => setSelectedAssetId(item._id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setSelectedAssetId(item._id);
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', minWidth: 0 }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: 'var(--primary)',
                        }}
                      >
                        {item.assetId}
                      </span>
                      <span
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: 'var(--text-main)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.name}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {item.requiredAction}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.2rem', flexShrink: 0 }}>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '8px',
                          background: item.daysElapsed > 14 ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)',
                          color: item.daysElapsed > 14 ? '#ef4444' : '#f59e0b',
                          border: `1px solid ${item.daysElapsed > 14 ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}`,
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                        }}
                      >
                        {item.status}
                      </span>
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '0.7rem',
                          color: item.daysElapsed > 14 ? '#ef4444' : '#f59e0b',
                        }}
                      >
                        <Clock style={{ width: '0.65rem', height: '0.65rem' }} />
                        {item.daysElapsed}d elapsed
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Activity */}
          {data?.recentActivity?.length > 0 && (
            <div className="activity-card">
              <div className="card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Activity style={{ width: '1rem', height: '1rem', color: 'var(--primary)' }} aria-hidden="true" />
                  <h3>Recent Audit Activity</h3>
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
                {data.recentActivity.slice(0, 6).map((act) => (
                  <div key={act._id} className="activity-item">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                      <span className="action-tag">{act.action}</span>
                      <span
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--text-main)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {act.remarks}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        color: 'var(--text-muted)',
                        fontFamily: 'var(--font-mono)',
                        flexShrink: 0,
                      }}
                    >
                      {new Date(act.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Asset Details Modal */}
      <AssetDetailsModal
        assetId={selectedAssetId}
        isOpen={!!selectedAssetId}
        onClose={() => setSelectedAssetId(null)}
        onRefresh={fetchData}
      />
    </div>
  );
};

export default MaintenanceDashboardPage;
