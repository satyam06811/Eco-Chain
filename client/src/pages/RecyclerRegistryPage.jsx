import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { recyclerService } from '../services/api.js';
import RecyclerFormModal from '../components/RecyclerFormModal.jsx';
import RecyclerDetailsModal from '../components/RecyclerDetailsModal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import SkeletonLoader from '../components/SkeletonLoader.jsx';
import {
  Building,
  Plus,
  Search,
  RotateCcw,
  Eye,
  Edit2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Award,
  MapPin,
  Mail,
  Phone,
  Ban,
  Check,
  XCircle,
  PackageX,
} from 'lucide-react';

const STATUS_FILTERS = ['ALL', 'VERIFIED', 'PENDING', 'SUSPENDED', 'REJECTED'];
const CATEGORY_FILTERS = ['ALL', 'LAPTOP', 'DESKTOP', 'COMPUTER', 'MONITOR', 'PRINTER', 'SERVER', 'NETWORKING', 'SMARTPHONE', 'UPS', 'BATTERY', 'PROJECTOR', 'PCB', 'OTHER'];

const RecyclerRegistryPage = () => {
  const { user } = useAuth();
  const isController = user?.role === 'CONTROLLER';

  // State
  const [recyclers, setRecyclers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [availableOnly, setAvailableOnly] = useState(false);

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecycler, setEditingRecycler] = useState(null);
  const [viewingRecyclerId, setViewingRecyclerId] = useState(null);

  const fetchRecyclers = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (selectedStatus !== 'ALL') params.status = selectedStatus;
      if (selectedCategory !== 'ALL') params.category = selectedCategory;
      if (availableOnly) params.serviceAvailable = 'true';

      const response = await recyclerService.getRecyclers(params);
      setRecyclers(response.recyclers || []);
    } catch (err) {
      setError(err.message || 'Failed to load recycler registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecyclers();
  }, [selectedStatus, selectedCategory, availableOnly]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRecyclers();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedStatus('ALL');
    setSelectedCategory('ALL');
    setAvailableOnly(false);
    fetchRecyclers();
  };

  const handleOpenAddModal = () => {
    setEditingRecycler(null);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (recycler) => {
    setEditingRecycler(recycler);
    setIsFormOpen(true);
  };

  const handleSuccess = (msg) => {
    setSuccessMessage(msg);
    fetchRecyclers();
    setTimeout(() => setSuccessMessage(''), 5000);
  };

  const handleQuickVerify = async (recyclerId, status) => {
    try {
      await recyclerService.verifyRecycler(recyclerId, {
        status,
        remarks: `Quick ${status} status update by Admin`,
      });
      handleSuccess(`Recycler status updated to ${status}`);
    } catch (err) {
      setError(err.message || 'Verification update failed');
    }
  };

  return (
    <div className="asset-management-page">
      {/* Page Header */}
      <div className="page-header">
        <div className="header-left">
          <div className="header-icon">
            <Building className="w-8 h-8 text-emerald-400" />
          </div>
          <div>
            <h1 className="page-title">Authorized Recycler Registry</h1>
            <p className="page-subtitle">
              Government & CPCB Verified E-Waste Processing Facilities
            </p>
          </div>
        </div>

        <div className="header-right">
          {isController && (
            <button onClick={handleOpenAddModal} className="btn-add-asset">
              <Plus className="w-5 h-5 mr-1.5 inline" /> Register Recycler
            </button>
          )}
        </div>
      </div>

      {/* Success Alert */}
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
        </div>
      )}

      {/* Toolbar & Filter Controls */}
      <div className="toolbar-container">
        <form onSubmit={handleSearchSubmit} className="search-form">
          <div className="search-input-wrapper">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search by Company Name, CPCB License, Contact Person, City, State..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-search">
            Search
          </button>
        </form>

        <div className="filter-group">
          <div className="filter-item">
            <label>Verification Status:</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Phase 3: Category filter */}
          <div className="filter-item">
            <label>Category:</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {CATEGORY_FILTERS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Phase 3: Available only */}
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              style={{ accentColor: '#34d399' }}
            />
            Available Only
          </label>

          <button
            onClick={handleResetFilters}
            className="btn-reset-filter"
            title="Reset Filters"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>
      </div>

      {/* Recyclers Table / Loading / Empty */}
      {loading ? (
        <SkeletonLoader type="table" count={5} />
      ) : recyclers.length === 0 ? (
        <div className="empty-state-card">
          <div className="empty-icon-box">
            <PackageX className="w-12 h-12 text-gray-500" />
          </div>
          <h2>No Recycler Facilities Found</h2>
          <p>
            {searchTerm || selectedStatus !== 'ALL'
              ? 'No recycling facilities matched your current search and filter criteria.'
              : 'There are currently no authorized recycler facilities registered.'}
          </p>
          {isController && (
            <button onClick={handleOpenAddModal} className="btn-primary-auth mt-2">
              <Plus className="w-4 h-4 mr-1 inline" /> Register First Recycler Facility
            </button>
          )}
        </div>
      ) : (
        <div className="table-responsive-container">
          <table className="asset-table">
            <thead>
              <tr>
                <th>Company Facility</th>
                <th>License Number</th>
                <th>Contact Person</th>
                <th>Location</th>
                <th>Verification Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {recyclers.map((r) => (
                <tr key={r._id}>
                  {/* Company */}
                  <td>
                    <div className="asset-name-cell">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-white text-base">{r.companyName}</span>
                        {r.verificationStatus === 'VERIFIED' && (
                          <ShieldCheck className="w-4 h-4 text-emerald-400" title="Verified Facility" />
                        )}
                      </div>
                      <span className="text-xs text-gray-400">
                        Registered: {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </td>

                  {/* License */}
                  <td>
                    <span className="asset-id-code">{r.licenseNumber}</span>
                  </td>

                  {/* Contact */}
                  <td>
                    <div className="asset-name-cell">
                      <span className="text-sm font-semibold text-gray-200">{r.contactPerson}</span>
                      <span className="text-xs text-gray-400">{r.email} • {r.phone}</span>
                    </div>
                  </td>

                  {/* Location */}
                  <td>
                    <div className="location-cell">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{r.city}, {r.state}</span>
                    </div>
                  </td>

                  {/* Status */}
                  <td>
                    <StatusBadge status={r.verificationStatus} />
                  </td>

                  {/* Actions */}
                  <td className="text-right">
                    <div className="table-actions">
                      <button
                        onClick={() => setViewingRecyclerId(r._id)}
                        className="btn-action-icon view"
                        title="View Facility Details & Documents"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {isController && (
                        <>
                          <button
                            onClick={() => handleOpenEditModal(r)}
                            className="btn-action-icon edit"
                            title="Edit Recycler Details"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {r.verificationStatus !== 'VERIFIED' && (
                            <button
                              onClick={() => handleQuickVerify(r._id, 'VERIFIED')}
                              className="btn-action-status retire"
                              title="Approve & Verify Facility"
                            >
                              <Check className="w-3.5 h-3.5 mr-1" /> Approve
                            </button>
                          )}
                        </>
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
      <RecyclerFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSuccess={handleSuccess}
        initialData={editingRecycler}
      />

      <RecyclerDetailsModal
        recyclerId={viewingRecyclerId}
        isOpen={!!viewingRecyclerId}
        onClose={() => setViewingRecyclerId(null)}
        onRefresh={fetchRecyclers}
      />
    </div>
  );
};

export default RecyclerRegistryPage;
