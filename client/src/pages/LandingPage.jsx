import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import {
  ShieldCheck,
  Cpu,
  RefreshCw,
  Award,
  ArrowRight,
  Sun,
  Moon,
  CheckCircle2,
  Archive,
  Truck,
  PackageCheck,
  Flame,
  Search,
  Lock,
  Zap,
  BarChart3,
  FileCheck,
  QrCode,
  Building2,
  ClipboardCheck,
  AlertCircle,
  Recycle,
} from 'lucide-react';

const LandingPage = () => {
  const { isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const journeyStages = [
    { stage: '1', title: 'Asset Creation', desc: 'Registered with unique Asset ID & QR Code', icon: Cpu, color: 'emerald' },
    { stage: '2', title: 'Retirement', desc: 'Marked Beyond Repair or End-of-Life', icon: Archive, color: 'amber' },
    { stage: '3', title: 'Depot Collection', desc: 'Transferred to central institutional storage', icon: Truck, color: 'blue' },
    { stage: '4', title: 'Custody Handover', desc: 'Handed over with base64 proof attachment', icon: RefreshCw, color: 'purple' },
    { stage: '5', title: 'Recycler Receipt', desc: 'Physical receipt confirmed by verified facility', icon: PackageCheck, color: 'indigo' },
    { stage: '6', title: 'Recycling Complete', desc: 'Hardware shredded & materials extracted', icon: Flame, color: 'teal' },
    { stage: '7', title: 'CPCB Certificate', desc: 'Official Destruction Certificate uploaded', icon: Award, color: 'green' },
  ];

  const features = [
    { title: 'QR Code Verification', desc: 'Every asset gets a unique scannable QR tag for instant public verification', icon: QrCode },
    { title: 'Verified Recyclers', desc: 'Only CPCB-authorized facilities can receive and process assets', icon: ShieldCheck },
    { title: 'Digital Handover Proof', desc: 'Base64-encoded custody transfer proof attached to every handover record', icon: ClipboardCheck },
    { title: 'Recycler Confirmation', desc: 'Physical receipt must be confirmed by the receiving recycler facility', icon: Building2 },
    { title: 'Recycling Certificate', desc: 'Official CPCB destruction certificates uploaded and permanently recorded', icon: FileCheck },
    { title: 'Complete Audit Trail', desc: 'Every action timestamped and attributed to a named officer — immutable ledger', icon: Lock },
    { title: 'Analytics Dashboard', desc: 'Visual KPI charts and recycler output metrics in real-time', icon: BarChart3 },
    { title: 'Needs Attention Alerts', desc: 'Highlight delayed or stuck assets requiring immediate action', icon: AlertCircle },
  ];

  const accPills = [
    { label: 'WHO', val: 'Role Actor' },
    { label: 'WHAT', val: 'Audit Action' },
    { label: 'WHICH ASSET', val: 'COMP-001 Code' },
    { label: 'WHEN', val: 'Timestamp' },
    { label: 'WHERE', val: 'Storage Depot' },
    { label: 'PROOF', val: 'CPCB Cert / PDF' },
  ];

  return (
    <div className="landing-page-wrapper">
      {/* ─── Top Navbar ─── */}
      <header className="landing-navbar">
        <div className="landing-navbar-container">
          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 10px rgba(5,150,105,0.35)',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              <Recycle style={{ width: '1.1rem', height: '1.1rem', color: '#ffffff' }} />
            </div>
            <div>
              <span
                style={{
                  fontFamily: 'Outfit, sans-serif',
                  fontSize: '1rem',
                  fontWeight: 800,
                  color: 'var(--text-main)',
                  display: 'block',
                  lineHeight: 1.2,
                }}
              >
                E-Waste Custody Platform
              </span>
              <span
                style={{
                  fontSize: '0.65rem',
                  color: 'var(--primary)',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  display: 'block',
                }}
              >
                Government & Institutional Chain-of-Custody
              </span>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              onClick={toggleTheme}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                border: '1.5px solid var(--border-color)',
                background: 'var(--bg-main)',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark
                ? <Sun style={{ width: '1rem', height: '1rem', color: '#fbbf24' }} />
                : <Moon style={{ width: '1rem', height: '1rem', color: '#64748b' }} />
              }
            </button>

            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary-landing">
                Go to Dashboard <ArrowRight style={{ width: '0.9rem', height: '0.9rem' }} />
              </Link>
            ) : (
              <Link to="/login" className="btn-primary-landing">
                Sign In <ArrowRight style={{ width: '0.9rem', height: '0.9rem' }} />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <section className="landing-hero-section">
        <div className="hero-badge">
          <ShieldCheck style={{ width: '0.9rem', height: '0.9rem' }} aria-hidden="true" />
          <span>CPCB Compliant • Immutable Chain-of-Custody</span>
        </div>

        <h1 className="hero-title">
          Track Every Asset.{' '}
          <br />
          <span className="text-gradient-emerald">Prove Every Journey.</span>
        </h1>

        <p className="hero-subtitle">
          An institutional-grade e-waste lifecycle management platform ensuring complete
          accountability, verified facility isolation, base64 handover proofs, and official
          CPCB destruction certificates — from retirement to recycling.
        </p>

        <div className="hero-cta-group">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn-primary-hero">
              Access Dashboard <ArrowRight style={{ width: '1rem', height: '1rem' }} />
            </Link>
          ) : (
            <Link to="/login" className="btn-primary-hero">
              Get Started <ArrowRight style={{ width: '1rem', height: '1rem' }} />
            </Link>
          )}
          <Link to="/asset/COMP-001" className="btn-secondary-hero">
            <Search style={{ width: '0.95rem', height: '0.95rem', color: 'var(--primary)' }} aria-hidden="true" />
            Verify Sample Asset
          </Link>
        </div>
      </section>

      {/* ─── Journey Section ─── */}
      <section className="journey-section">
        <div className="section-header">
          <span className="section-tag">7-Stage Lifecycle Verification</span>
          <h2 className="section-title">Complete E-Waste Chain-of-Custody Flow</h2>
          <p className="section-subtitle">
            Every electronic hardware asset moves through strict linear lifecycle states, guarded
            by role-based authorization controls.
          </p>
        </div>

        <div className="journey-flow-grid">
          {journeyStages.map((item) => {
            const IconComp = item.icon;
            return (
              <div key={item.stage} className="journey-stage-card">
                <div
                  className="stage-number"
                  style={{
                    background: `rgba(5,150,105,0.10)`,
                    color: 'var(--primary)',
                    border: '1px solid rgba(5,150,105,0.25)',
                  }}
                >
                  Stage {item.stage}
                </div>
                <div className="stage-icon-box">
                  <IconComp style={{ width: '1.35rem', height: '1.35rem', color: 'var(--primary)' }} aria-hidden="true" />
                </div>
                <h3 className="stage-card-title">{item.title}</h3>
                <p className="stage-card-desc">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── Features ─── */}
      <section className="features-section">
        <div className="section-header">
          <span className="section-tag">Platform Capabilities</span>
          <h2 className="section-title">Everything You Need for Compliance</h2>
          <p className="section-subtitle">
            A comprehensive toolset designed for government institutions, universities, and
            corporate organizations managing e-waste responsibly.
          </p>
        </div>

        <div className="features-grid">
          {features.map((feat) => {
            const IconComp = feat.icon;
            return (
              <div key={feat.title} className="feature-card">
                <div className="feature-icon-box">
                  <IconComp style={{ width: '1.15rem', height: '1.15rem', color: 'var(--primary)' }} aria-hidden="true" />
                </div>
                <h3 className="feature-title">{feat.title}</h3>
                <p className="feature-desc">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── Accountability Section ─── */}
      <section className="accountability-section">
        <div className="accountability-card">
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'var(--primary)',
                display: 'block',
                marginBottom: '0.5rem',
              }}
            >
              Immutable Traceability Principle
            </span>
            <h2
              style={{
                fontFamily: 'Outfit, sans-serif',
                fontSize: 'clamp(1.4rem, 3vw, 1.85rem)',
                fontWeight: 800,
                color: '#ffffff',
                lineHeight: 1.2,
              }}
            >
              Who • What • Which Asset • When • Where • Proof
            </h2>
            <p
              style={{
                fontSize: '0.88rem',
                color: '#94a3b8',
                marginTop: '0.5rem',
                maxWidth: '500px',
                margin: '0.65rem auto 0',
              }}
            >
              Every action in the platform is permanently recorded with six dimensions of accountability.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '1rem',
            }}
          >
            {accPills.map((p) => (
              <div key={p.label} className="acc-pill-box">
                <span className="acc-pill-label">{p.label}</span>
                <span className="acc-pill-val">{p.val}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA Section ─── */}
      <section className="cta-section">
        <div className="cta-card">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'rgba(16,185,129,0.15)',
              border: '1px solid rgba(16,185,129,0.3)',
              borderRadius: '20px',
              padding: '0.35rem 1rem',
              marginBottom: '1.25rem',
            }}
          >
            <Zap style={{ width: '0.9rem', height: '0.9rem', color: '#34d399' }} aria-hidden="true" />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Ready to Deploy
            </span>
          </div>

          <h2
            style={{
              fontFamily: 'Outfit, sans-serif',
              fontSize: 'clamp(1.6rem, 4vw, 2.25rem)',
              fontWeight: 900,
              color: '#ffffff',
              marginBottom: '0.85rem',
              lineHeight: 1.15,
            }}
          >
            Start Managing E-Waste{' '}
            <span style={{ color: '#34d399' }}>Responsibly</span>
          </h2>

          <p style={{ color: '#94a3b8', fontSize: '0.9rem', maxWidth: '480px', margin: '0 auto 2rem', lineHeight: 1.7 }}>
            Join government institutions and universities using our platform to ensure
            full compliance, traceability, and accountability for every electronic asset.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary-hero">
                Go to Dashboard <ArrowRight style={{ width: '1rem', height: '1rem' }} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-primary-hero">
                  Authenticate & Access <ArrowRight style={{ width: '1rem', height: '1rem' }} />
                </Link>
                <Link to="/asset/COMP-001" className="btn-secondary-hero" style={{ color: '#cbd5e1', borderColor: 'rgba(255,255,255,0.15)' }}>
                  <Search style={{ width: '0.95rem', height: '0.95rem' }} />
                  Verify Asset QR
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="landing-footer">
        <div className="footer-container">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '7px',
                background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-hidden="true"
            >
              <Recycle style={{ width: '0.85rem', height: '0.85rem', color: '#fff' }} />
            </div>
            <div>
              <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)', display: 'block' }}>
                E-Waste Chain-of-Custody Management System
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                Institutional Audit Engine • CPCB Compliance & Environmental Protection
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
            <Link to="/login" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textDecoration: 'none' }}
              className="footer-link">
              Sign In
            </Link>
            <Link to="/asset/COMP-001" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textDecoration: 'none' }}
              className="footer-link">
              Asset Verification
            </Link>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', opacity: 0.7 }}>
              © {new Date().getFullYear()} E-Waste CoC Platform
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
