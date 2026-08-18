import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { assetService } from '../services/api.js';
import AssetFormModal from '../components/AssetFormModal.jsx';
import AssetDetailsModal from '../components/AssetDetailsModal.jsx';
import RetireAssetModal from '../components/RetireAssetModal.jsx';
import ReportProblemModal from '../components/ReportProblemModal.jsx';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  Cpu,
  Plus,
  Search,
  RotateCcw,
  Eye,
  Edit2,
  CheckCircle2,
  AlertCircle,
  MapPin,
  PackageX,
  ShieldAlert,
  Archive,
  Truck,
  RefreshCw,
} from 'lucide-react';

const ASSET_TYPES = [
  'ALL',
  'COMPUTER',
  'DESKTOP',
  'LAPTOP',
  'PRINTER',
  'PROJECTOR',
  'UPS',
  'BATTERY',
  'MONITOR',
  'SERVER',
  'NETWORKING',
  'SMARTPHONE',
  'PCB',
  'OTHER',
];

const ASSET_STATUSES = [
  'ALL',
  // Phase 2 — Maintenance workflow
  'ACTIVE',
  'MAINTENANCE_PENDING',
  'UNDER_INSPECTION',
  'REPAIR_IN_PROGRESS',
  'REPAIRED',
  'RECYCLE_RECOMMENDED',
  'RETIREMENT_PENDING',
  // Phase 3 — Recycler chain
  'RETIRED',
  'COLLECTED',
  'HANDED_OVER',
  'RECEIVED',
  'RECYCLED',
  'CERTIFIED',
];

const DEPARTMENTS = [
  'ALL',
  'Computer Science & Engg',
  'Information Technology',
  'Electronics & Comm Engg',
  'Electrical & Electronics',
  'Mechanical Engineering',
  'Civil Engineering',
  'Administration & Office',
  'Central Library',
  'Research & Innovation Lab',
  'Finance & Accounts',
];

const AssetManagementPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ORGANIZATION_ADMIN';
  const isMaintenanceOrAdmin = user?.role === 'ORGANIZATION_ADMIN' || user?.role === 'MAINTENANCE_STAFF';

  // State
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedDept, setSelectedDept] = useState('ALL');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [viewingAssetId, setViewingAssetId] = useState(null);
  const [retiringAsset, setRetiringAsset] = useState(null);
  const [collectingAsset, setCollectingAsset] = useState(null);
  const [handoverAsset, setHandoverAsset] = useState(null);
  const [reportingProblemAsset, setReportingProblemAsset] = useState(null); // Phase 2

  const fetchAssets = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (selectedType !== 'ALL') params.type = selectedType;
      if (selectedStatus !== 'ALL') params.status = selectedStatus;
      if (selectedDept !== 'ALL') params.department = selectedDept;

      const response = await assetService.getAssets(params);
      setAssets(response.assets || []);
    } catch (err) {
      setError(err.message || 'Failed to retrieve electronic assets from system');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, [selectedType, selectedStatus, selectedDept]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchAssets();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedType('ALL');
    setSelectedStatus('ALL');
    setSelectedDept('ALL');
    fetchAssets();
  };

  const handleOpenAddModal = () => {
    setEditingAsset(null);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (asset) => {
    setEditingAsset(asset);
    setIsFormOpen(true);
  };

  const handleActionSuccess = (message) => {
    setSuccessMessage(message);
    fetchAssets();
    setTimeout(() => setSuccessMessage(''), 5000);
  };

  return (
    <div className="asset-management-page">
      {/* Top Header */}
      <div className="page-header">
        <div className="header-left">
          <div className="header-icon">
            <Cpu className="w-8 h-8 text-emerald-400" />
          </div>
          <div>
            <h1 className="page-title">Electronic Asset Management</h1>
            <p className="page-subtitle">
            Custody Workflow: ACTIVE → Maintenance → REPAIR (back to ACTIVE) or RECYCLE → RETIRED → Phase 3
          </p>
          </div>
        </div>

        <div className="header-right">
          {isAdmin ? (
            <button onClick={handleOpenAddModal} className="btn-add-asset">
              <Plus className="w-5 h-5 mr-1.5 inline" /> Add New Asset
            </button>
          ) : (
            <div className="admin-only-tag">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>Role: {user?.role}</span>
            </div>
          )}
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
          <button onClick={fetchAssets} className="ml-auto underline font-bold">
            Retry
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="toolbar-container">
        <form onSubmit={handleSearchSubmit} className="search-form">
          <div className="search-input-wrapper">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search by Asset ID (COMP-001), Name, Brand, Serial Number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-search">
            Search
          </button>
        </form>

        <div className="filter-group">
          {/* Type Filter */}
          <div className="filter-item">
            <label>Type:</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              {ASSET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="filter-item">
            <label>Status:</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              {ASSET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Department Filter */}
          <div className="filter-item">
            <label>Department:</label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Reset */}
          <button
            onClick={handleResetFilters}
            className="btn-reset-filter"
            title="Reset Filters"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>
      </div>

      {/* Asset Table / Empty State / Loading */}
      {loading ? (
        <SkeletonLoader type="table" count={6} />
      ) : assets.length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-icon-box">
            <PackageX className="w-12 h-12 text-gray-500" />
          </div>
          <h2>No Electronic Assets Found</h2>
          <p>
            {searchTerm || selectedType !== 'ALL' || selectedStatus !== 'ALL' || selectedDept !== 'ALL'
              ? 'No hardware assets matched your current search and filter criteria.'
              : 'There are currently no electronic hardware assets registered in the system.'}
          </p>
        </div>
      ) : (
        <div className="table-responsive-container">
          <table className="asset-table">
            <thead>
              <tr>
                <th>Asset ID</th>
                <th>Name & Specs</th>
                <th>Hardware Type</th>
                <th>Department</th>
                <th>Location</th>
                <th>Condition</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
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

                  {/* Type */}
                  <td>
                    <span className="type-badge-pill">{asset.type}</span>
                  </td>

                  {/* Department */}
                  <td>
                     <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                      {asset.department}
                     </span>
                  </td>

                  {/* Location */}
                  <td>
                    <div className="location-cell">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{asset.location}</span>
                    </div>
                  </td>

                  {/* Condition */}
                  <td>
                    <span
                      className={`condition-pill condition-${asset.condition?.toLowerCase()}`}
                    >
                      {asset.condition}
                    </span>
                  </td>

                  {/* Status */}
                  <td>
                    <StatusBadge status={asset.status} />
                  </td>

                  {/* Actions */}
                  <td className="text-right">
                     <div className="table-actions">
                       {/* View Details */}
                       <button
                         onClick={() => setViewingAssetId(asset._id)}
                         className="btn-action-icon view"
                         title="View Full Details, Proof & Audit Logs"
                       >
                         <Eye className="w-4 h-4" />
                       </button>

                       {/* Edit Metadata (ADMIN only) */}
                       {isAdmin && (
                         <button
                           onClick={() => handleOpenEditModal(asset)}
                           className="btn-action-icon edit"
                           title="Edit Asset Metadata"
                         >
                           <Edit2 className="w-4 h-4" />
                         </button>
                       )}

                       {/* Phase 2: Report Problem (ACTIVE → MAINTENANCE_PENDING) — ADMIN only */}
                       {asset.status === 'ACTIVE' && isAdmin && (
                         <button
                           onClick={() => setReportingProblemAsset(asset)}
                           className="btn-action-status retire"
                           title="Report a Problem with this Asset"
                           style={{ background: 'rgba(245,158,11,0.15)', borderColor: 'rgba(245,158,11,0.3)', color: '#fbbf24' }}
                         >
                           <Archive className="w-3.5 h-3.5 mr-1" /> Report Problem
                         </button>
                       )}
                     </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      <AssetFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSuccess={handleActionSuccess}
        initialData={editingAsset}
      />

      <AssetDetailsModal
        assetId={viewingAssetId}
        isOpen={!!viewingAssetId}
        onClose={() => setViewingAssetId(null)}
        onRefresh={fetchAssets}
      />

      <RetireAssetModal
        isOpen={!!retiringAsset}
        onClose={() => setRetiringAsset(null)}
        onSuccess={handleActionSuccess}
        asset={retiringAsset}
      />

      {/* Phase 2: Report Problem Modal */}
      <ReportProblemModal
        isOpen={!!reportingProblemAsset}
        onClose={() => setReportingProblemAsset(null)}
        onSuccess={handleActionSuccess}
        asset={reportingProblemAsset}
      />
    </div>
  );
};

export default AssetManagementPage;
