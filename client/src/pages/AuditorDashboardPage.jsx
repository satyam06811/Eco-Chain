import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardService } from '../services/api.js';
import { Link } from 'react-router-dom';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import {
  Cpu,
  Archive,
  Truck,
  RefreshCw,
  PackageCheck,
  Flame,
  Award,
  AlertTriangle,
  RotateCcw,
  FileText,
  Activity,
  ShieldCheck,
  Factory,
  ChevronRight,
} from 'lucide-react';

const AuditorDashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getSummary();
      setData(response);
    } catch (err) {
      setError(err.message || 'Failed to fetch audit dashboard data');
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
    received: 0,
    recycled: 0,
    certified: 0,
    verifiedRecyclers: 0,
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

  const kpiCards = [
    {
      label: 'Total Assets',
      value: kpis.total,
      sub: 'Registered Inventory',
      icon: <Cpu style={{ width: '1rem', height: '1rem', color: '#94a3b8' }} />,
      className: 'kpi-total',
    },
    {
      label: 'Active Assets',
      value: kpis.active,
      sub: 'In Service',
      icon: <ShieldCheck style={{ width: '1rem', height: '1rem', color: '#059669' }} />,
      className: 'kpi-active',
    },
    {
      label: 'Retired',
      value: kpis.retired,
      sub: 'Pending Collection',
      icon: <Archive style={{ width: '1rem', height: '1rem', color: '#d97706' }} />,
      className: 'kpi-retired',
    },
    {
      label: 'Collected',
      value: kpis.collected,
      sub: 'In Depot Storage',
      icon: <Truck style={{ width: '1rem', height: '1rem', color: '#0284c7' }} />,
      className: 'kpi-collected',
    },
    {
      label: 'Handed Over',
      value: kpis.handedOver,
      sub: 'In Transit',
      icon: <RefreshCw style={{ width: '1rem', height: '1rem', color: '#9333ea' }} />,
      className: 'kpi-handed-over',
    },
    {
      label: 'Received',
      value: kpis.received,
      sub: 'At Recycler',
      icon: <PackageCheck style={{ width: '1rem', height: '1rem', color: '#0369a1' }} />,
      className: 'kpi-received',
    },
    {
      label: 'Recycled',
      value: kpis.recycled,
      sub: 'Hardware Shredded',
      icon: <Flame style={{ width: '1rem', height: '1rem', color: '#d97706' }} />,
      className: 'kpi-recycled',
    },
    {
      label: 'Certified',
      value: kpis.certified,
      sub: 'Official CPCB Cert',
      icon: <Award style={{ width: '1rem', height: '1rem', color: '#059669' }} />,
      className: 'kpi-certified',
    },
    {
      label: 'Verified Recyclers',
      value: kpis.verifiedRecyclers,
      sub: 'CPCB Authorized',
      icon: <Factory style={{ width: '1rem', height: '1rem', color: '#0891b2' }} />,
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
            Compliance Auditor — Read-Only System Overview
          </div>
          <h1>
            {getGreeting()}, {user?.name?.split(' ')[0] || 'Auditor'}
          </h1>
          <p>
            Role:{' '}
            <strong style={{ color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Compliance Auditor
            </strong>{' '}
            &bull; {today}
          </p>
        </div>
        <div className="role-hero-badge" aria-hidden="true">
          <ShieldCheck style={{ width: '2.25rem', height: '2.25rem', color: '#34d399' }} />
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <SkeletonLoader type="cards" count={9} />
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
          {/* Read-only info notice */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.75rem 1rem',
              background: 'rgba(99,102,241,0.08)',
              border: '1px solid rgba(99,102,241,0.2)',
              borderRadius: '10px',
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
            }}
          >
            <ShieldCheck style={{ width: '0.95rem', height: '0.95rem', color: '#818cf8', flexShrink: 0 }} />
            <span>
              <strong style={{ color: '#818cf8' }}>Auditor View</strong> — This dashboard provides a
              read-only overview of the entire E-Waste Chain-of-Custody system.
            </span>
          </div>

          {/* KPI Grid — Full system overview for auditing */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '1rem',
            }}
          >
            {kpiCards.map((kpi) => (
              <div key={kpi.label} className={`kpi-card ${kpi.className}`} aria-label={`${kpi.label}: ${kpi.value}`}>
                <div className="kpi-top">
                  <span className="kpi-label">{kpi.label}</span>
                  <span aria-hidden="true">{kpi.icon}</span>
                </div>
                <div className="kpi-val">{kpi.value}</div>
                <div className="kpi-sub">{kpi.sub}</div>
              </div>
            ))}
          </div>

          {/* Quick Links */}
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
                <FileText style={{ width: '1rem', height: '1rem', color: 'var(--primary)' }} aria-hidden="true" />
                <h3>Audit Reports</h3>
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
                to="/reports"
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}
              >
                <FileText style={{ width: '0.9rem', height: '0.9rem' }} />
                View Full Reports
                <ChevronRight style={{ width: '0.8rem', height: '0.8rem', marginLeft: 'auto' }} />
              </Link>
            </div>
          </div>

          {/* Recent Audit Activity */}
          <div className="activity-card">
            <div className="card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity style={{ width: '1rem', height: '1rem', color: 'var(--primary)' }} aria-hidden="true" />
                <h3>Recent Audit Log Trail</h3>
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                Last 8 events
              </span>
            </div>
            <div className="activity-list">
              {!data?.recentActivity?.length ? (
                <p
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    textAlign: 'center',
                    padding: '1.5rem 0',
                  }}
                >
                  No activity recorded yet.
                </p>
              ) : (
                data.recentActivity.map((act) => (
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
              <span
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {kpis.certified} total
              </span>
            </div>
            <div className="activity-list">
              {!data?.recentCertificates?.length ? (
                <p
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    textAlign: 'center',
                    padding: '1.5rem 0',
                  }}
                >
                  No certificates uploaded yet.
                </p>
              ) : (
                data.recentCertificates.map((cert) => (
                  <div key={cert._id} className="activity-item">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', minWidth: 0 }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: 'var(--primary)',
                        }}
                      >
                        {cert.certificateNumber}
                      </span>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {cert.asset?.assetId || 'Asset'} — {cert.asset?.name}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                      {cert.certificateDate
                        ? new Date(cert.certificateDate).toLocaleDateString()
                        : 'N/A'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AuditorDashboardPage;
