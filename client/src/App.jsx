import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import MaintenanceDashboardPage from './pages/MaintenanceDashboardPage.jsx';
import MaintenanceWorkflowPage from './pages/MaintenanceWorkflowPage.jsx';
import AuditorDashboardPage from './pages/AuditorDashboardPage.jsx';
import AssetManagementPage from './pages/AssetManagementPage.jsx';
import RecyclerRegistryPage from './pages/RecyclerRegistryPage.jsx';
import RecyclerDashboardPage from './pages/RecyclerDashboardPage.jsx';
import CollectorDashboardPage from './pages/CollectorDashboardPage.jsx';
import PublicAssetPage from './pages/PublicAssetPage.jsx';
import PublicVerifyCertificatePage from './pages/PublicVerifyCertificatePage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import UnauthorizedPage from './pages/UnauthorizedPage.jsx';

import ControllerLoginPage from './pages/ControllerLoginPage.jsx';
import ControllerDashboardPage from './pages/ControllerDashboardPage.jsx';

// Routes where we hide the app shell (sidebar + navbar)
const PUBLIC_SHELL_ROUTES = ['/', '/landing', '/login', '/unauthorized', '/controller/login', '/verify'];

/**
 * Returns the home route for a given role.
 * Called both here (for root redirect) and in LoginPage after login.
 */
export const getRoleHome = (role) => {
  switch (role) {
    case 'CONTROLLER':           return '/controller/dashboard';
    case 'ORGANIZATION_ADMIN':   return '/dashboard';
    case 'MAINTENANCE_STAFF':    return '/maintenance';
    case 'RECYCLER_ADMIN':       return '/recycler/dashboard';
    case 'RECYCLER_STAFF':       return '/collector/dashboard';
    default:                     return '/dashboard';
  }
};

function AppLayout() {
  const { isAuthenticated, user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Close sidebar on escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, []);

  // Determine if current route is a "public page" (no shell)
  const isPublicPage =
    !isAuthenticated &&
    (PUBLIC_SHELL_ROUTES.includes(location.pathname) ||
      location.pathname.startsWith('/asset/') ||
      location.pathname.startsWith('/verify'));

  if (isPublicPage || location.pathname.startsWith('/verify')) {
    // Render without any shell — landing page, login, controller login, public asset QR page, certificate verify
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/landing" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/controller/login" element={<ControllerLoginPage />} />
        <Route path="/asset/:assetId" element={<PublicAssetPage />} />
        <Route path="/verify/:certificateNumber" element={<PublicVerifyCertificatePage />} />
        <Route path="/verify" element={<PublicVerifyCertificatePage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <div className="app-container">
      {/* Mobile backdrop overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-backdrop visible"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar — only for authenticated users */}
      {isAuthenticated && (
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      )}

      <div className="main-layout-wrapper">
        {/* Top Navbar */}
        <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        <main className="main-content">
          <Routes>
            {/* ── Public routes ── */}
            <Route
              path="/"
              element={
                isAuthenticated
                  ? <Navigate to={getRoleHome(user?.role)} replace />
                  : <LandingPage />
              }
            />
            <Route path="/landing" element={<LandingPage />} />
            <Route
              path="/login"
              element={
                isAuthenticated
                  ? <Navigate to={getRoleHome(user?.role)} replace />
                  : <LoginPage />
              }
            />
            <Route path="/asset/:assetId" element={<PublicAssetPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* ── Controller routes ── */}
            <Route path="/controller/login" element={<ControllerLoginPage />} />
            <Route element={<ProtectedRoute allowedRoles={['CONTROLLER']} />}>
              <Route path="/controller/dashboard" element={<ControllerDashboardPage />} />
              <Route path="/recyclers" element={<RecyclerRegistryPage />} />
            </Route>

            {/* ── ORG ADMIN routes ── */}
            <Route element={<ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']} />}>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Route>

            {/* ── ORG ADMIN + MAINTENANCE STAFF routes ── */}
            <Route element={<ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF']} />}>
              <Route path="/assets" element={<AssetManagementPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/maintenance/requests" element={<MaintenanceWorkflowPage />} />
            </Route>

            {/* ── MAINTENANCE routes ── */}
            <Route element={<ProtectedRoute allowedRoles={['MAINTENANCE_STAFF']} />}>
              <Route path="/maintenance" element={<MaintenanceDashboardPage />} />
            </Route>



            {/* ── RECYCLER Portal (RECYCLER ADMIN + ORG ADMIN can view) ── */}
            <Route element={<ProtectedRoute allowedRoles={['RECYCLER_ADMIN', 'ORGANIZATION_ADMIN']} />}>
              <Route path="/recycler/dashboard" element={<RecyclerDashboardPage />} />
              <Route path="/recycler" element={<RecyclerDashboardPage />} />
            </Route>

            {/* ── COLLECTOR Portal (RECYCLER STAFF) ── */}
            <Route element={<ProtectedRoute allowedRoles={['RECYCLER_STAFF']} />}>
              <Route path="/collector/dashboard" element={<CollectorDashboardPage />} />
              <Route path="/collector" element={<CollectorDashboardPage />} />
            </Route>

            {/* ── Fallback: redirect to role home ── */}
            <Route
              path="*"
              element={
                isAuthenticated
                  ? <Navigate to={getRoleHome(user?.role)} replace />
                  : <Navigate to="/" replace />
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <AppLayout />
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;
