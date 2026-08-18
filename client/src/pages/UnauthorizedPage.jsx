import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';

const UnauthorizedPage = () => {
  const navigate = useNavigate();

  return (
    <div className="unauthorized-page">
      <div
        style={{
          textAlign: 'center',
          maxWidth: '440px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '18px',
          padding: '3rem 2rem',
          boxShadow: 'var(--shadow-xl)',
          animation: 'scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        <div
          style={{
            width: '72px',
            height: '72px',
            borderRadius: '18px',
            background: 'rgba(239,68,68,0.10)',
            border: '1.5px solid rgba(239,68,68,0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.25rem',
          }}
          aria-hidden="true"
        >
          <ShieldAlert style={{ width: '2rem', height: '2rem', color: '#ef4444' }} />
        </div>

        <h1
          style={{
            fontFamily: 'Outfit, sans-serif',
            fontSize: '1.45rem',
            fontWeight: 800,
            color: 'var(--text-main)',
            marginBottom: '0.5rem',
          }}
        >
          Access Restricted
        </h1>

        <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.75rem' }}>
          You do not have the required role permissions to access this page.
          Please contact your system administrator or return to a permitted area.
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => navigate(-1)}
            className="btn-secondary"
            aria-label="Go back to previous page"
          >
            <ArrowLeft style={{ width: '0.9rem', height: '0.9rem' }} aria-hidden="true" />
            Go Back
          </button>
          <Link to="/dashboard" className="btn-primary" aria-label="Return to dashboard">
            <Home style={{ width: '0.9rem', height: '0.9rem' }} aria-hidden="true" />
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
