import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { Menu, LogOut, User as UserIcon, Sun, Moon, ChevronRight } from 'lucide-react';

// Map of path → breadcrumb label
const PAGE_LABELS = {
  '/dashboard': 'Dashboard',
  '/maintenance': 'Maintenance Dashboard',
  '/assets': 'Asset Management',
  '/recyclers': 'Recycler Registry',
  '/recycler/dashboard': 'Recycler Portal',
  '/recycler': 'Recycler Portal',
  '/reports': 'Reports',
  '/auditor': 'Auditor Dashboard',
};

const Navbar = ({ onToggleSidebar }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const pageLabel = PAGE_LABELS[location.pathname] || '';

  return (
    <header className="navbar" role="banner">
      <div className="navbar-container">
        {/* Left side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
          {isAuthenticated && (
            <button
              onClick={onToggleSidebar}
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
                flexShrink: 0,
              }}
              title="Toggle sidebar"
              aria-label="Toggle navigation sidebar"
              className="md-hidden-on-desktop"
            >
              <Menu style={{ width: '1rem', height: '1rem' }} />
            </button>
          )}

          <Link to="/" className="navbar-brand" aria-label="E-Waste Custody Platform home">
            <span className="brand-title">E-Waste Custody</span>
            <span className="brand-subtitle">Chain-of-Custody Platform</span>
          </Link>

          {/* Breadcrumb on authenticated pages */}
          {isAuthenticated && pageLabel && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                color: 'var(--text-muted)',
                fontSize: '0.78rem',
                fontWeight: 500,
              }}
              aria-label={`Current page: ${pageLabel}`}
            >
              <ChevronRight style={{ width: '0.85rem', height: '0.85rem', opacity: 0.5 }} aria-hidden="true" />
              <span style={{ color: 'var(--text-main)', fontWeight: 600 }}>{pageLabel}</span>
            </div>
          )}
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          {/* Theme Toggle */}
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
              flexShrink: 0,
            }}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? (
              <Sun style={{ width: '1rem', height: '1rem', color: '#fbbf24' }} />
            ) : (
              <Moon style={{ width: '1rem', height: '1rem', color: '#64748b' }} />
            )}
          </button>

          {isAuthenticated ? (
            <div className="navbar-actions">
              {/* User chip */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'var(--bg-main)',
                  border: '1.5px solid var(--border-color)',
                  borderRadius: '20px',
                  padding: '0.3rem 0.75rem 0.3rem 0.4rem',
                }}
                className="user-chip-desktop"
              >
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, rgba(16,185,129,0.25) 0%, rgba(5,150,105,0.15) 100%)',
                    border: '1.5px solid rgba(16,185,129,0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  aria-hidden="true"
                >
                  <UserIcon style={{ width: '0.8rem', height: '0.8rem', color: '#10b981' }} />
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                  {user?.name}
                </span>
                <span
                  style={{
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    padding: '0.15rem 0.5rem',
                    borderRadius: '10px',
                    background: 'var(--primary-muted)',
                    color: 'var(--primary)',
                    border: '1px solid var(--primary-light)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {user?.role}
                </span>
              </div>

              <button
                onClick={handleLogout}
                className="btn-secondary"
                style={{ fontSize: '0.78rem', gap: '0.35rem', padding: '0.45rem 0.85rem' }}
                title="Sign out"
                aria-label="Sign out of the platform"
              >
                <LogOut style={{ width: '0.85rem', height: '0.85rem' }} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="navbar-guest-actions">
              <Link to="/login" className="btn-primary" style={{ fontSize: '0.82rem' }}>
                Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
