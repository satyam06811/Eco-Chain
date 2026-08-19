import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import {
  LayoutDashboard,
  Cpu,
  RefreshCw,
  FileText,
  LogOut,
  Sun,
  Moon,
  Building2,
  Recycle,
  Wrench,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';


const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
    onClose?.();
  };

  const navItems = [
    // ── ORGANIZATION_ADMIN home dashboard ──
    {
      label: 'Dashboard',
      path: '/dashboard',
      icon: <LayoutDashboard style={{ width: '1.05rem', height: '1.05rem' }} />,
      roles: ['ORGANIZATION_ADMIN'],
    },
    // ── MAINTENANCE_STAFF home dashboard ──
    {
      label: 'Maintenance Dashboard',
      path: '/maintenance',
      icon: <Wrench style={{ width: '1.05rem', height: '1.05rem' }} />,
      roles: ['MAINTENANCE_STAFF'],
    },
    // ── Maintenance Requests Workflow (MAINTENANCE_STAFF + ORGANIZATION_ADMIN) ──
    {
      label: 'Maintenance Requests',
      path: '/maintenance/requests',
      icon: <Wrench style={{ width: '1.05rem', height: '1.05rem', color: '#a5b4fc' }} />,
      roles: ['ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'],
    },
    // ── Asset Management: ORGANIZATION_ADMIN + MAINTENANCE_STAFF ──
    {
      label: 'Asset Management',
      path: '/assets',
      icon: <Cpu style={{ width: '1.05rem', height: '1.05rem' }} />,
      roles: ['ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'],
    },
    // ── Recycler Registry: CONTROLLER only ──
    {
      label: 'Recycler Registry',
      path: '/recyclers',
      icon: <Building2 style={{ width: '1.05rem', height: '1.05rem' }} />,
      roles: ['CONTROLLER'],
    },
    // ── Recycler Portal: RECYCLER_ADMIN ──
    {
      label: 'Recycler Portal',
      path: '/recycler/dashboard',
      icon: <Recycle style={{ width: '1.05rem', height: '1.05rem' }} />,
      roles: ['RECYCLER_ADMIN'],
    },
    // ── Collector Portal: RECYCLER_STAFF ──
    {
      label: 'Collector Portal',
      path: '/collector/dashboard',
      icon: <Truck style={{ width: '1.05rem', height: '1.05rem' }} />,
      roles: ['RECYCLER_STAFF'],
    },
    // ── Reports: ORGANIZATION_ADMIN + MAINTENANCE_STAFF ──
    {
      label: 'Reports',
      path: '/reports',
      icon: <FileText style={{ width: '1.05rem', height: '1.05rem' }} />,
      roles: ['ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'],
    },
  ];

  const filteredItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(user?.role)
  );

  // Get user initials for avatar
  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : '??';

  return (
    <aside className={`sidebar-container${isOpen ? ' open' : ''}`} aria-label="Main navigation">
      {/* Brand Header */}
      <div className="sidebar-brand-header">
        <div className="sidebar-logo-box" aria-hidden="true">
          <RefreshCw style={{ width: '1.1rem', height: '1.1rem', color: '#ffffff' }} />
        </div>
        <div className="sidebar-brand-text">
          <span className="brand-name">Eco-Chain</span>
          <span className="brand-tag">E-Waste Platform</span>
        </div>
        <button
          onClick={onClose}
          className="sidebar-mobile-close-btn"
          title="Close navigation"
          aria-label="Close navigation sidebar"
        >
          <X style={{ width: '1.1rem', height: '1.1rem' }} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav" role="navigation">
        <div className="nav-section-label">Navigation</div>
        {filteredItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onClose}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <span className="link-icon" aria-hidden="true">{item.icon}</span>
            <span className="link-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="btn-theme-toggle"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isDark ? (
              <Sun style={{ width: '0.95rem', height: '0.95rem', color: '#fbbf24' }} />
            ) : (
              <Moon style={{ width: '0.95rem', height: '0.95rem', color: '#94a3b8' }} />
            )}
            <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
          </span>
          <span style={{ fontSize: '0.6rem', fontWeight: 700, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Switch
          </span>
        </button>

        {/* User profile */}
        <div className="user-profile-badge">
          <div className="avatar-circle" aria-hidden="true">
            {initials}
          </div>
          <div className="user-details-box">
            <span className="user-display-name">{user?.name || 'User'}</span>
            <span className="user-role-tag">{user?.role}</span>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="btn-sidebar-logout"
          title="Sign out of platform"
        >
          <LogOut style={{ width: '0.9rem', height: '0.9rem' }} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
