import React, { useState, useEffect } from 'react';
import { recyclerService, recyclingRequestService } from '../services/api.js';
import StatusBadge from './StatusBadge.jsx';
import {
  X,
  Building,
  ShieldCheck,
  Search,
  RotateCcw,
  MapPin,
  Phone,
  Mail,
  Award,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Tag,
  Wifi,
  WifiOff,
  SendHorizonal,
  Loader,
} from 'lucide-react';

const ASSET_CATEGORIES = [
  'ALL', 'LAPTOP', 'DESKTOP', 'COMPUTER', 'MONITOR', 'PRINTER',
  'SERVER', 'NETWORKING', 'SMARTPHONE', 'UPS', 'BATTERY', 'PROJECTOR', 'PCB', 'OTHER',
];

/**
 * SelectRecyclerModal — Phase 3
 *
 * Allows an Organization Admin to:
 *   1. Browse VERIFIED recyclers with search/filter
 *   2. View a recycler's profile
 *   3. Select a VERIFIED + available recycler
 *   4. Confirm and submit the recycling request
 *
 * Only VERIFIED recyclers with serviceAvailable = true are selectable.
 * Asset stays RETIRED — only RecyclingRequest is created.
 */
const SelectRecyclerModal = ({ isOpen, onClose, asset, onSuccess }) => {
  const [step, setStep] = useState('browse'); // 'browse' | 'confirm'
  const [recyclers, setRecyclers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [availableOnly, setAvailableOnly] = useState(true);

  // Selection
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState('');

  const fetchRecyclers = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { status: 'VERIFIED' };
      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (categoryFilter !== 'ALL') params.category = categoryFilter;
      if (availableOnly) params.serviceAvailable = 'true';

      const res = await recyclerService.getRecyclers(params);
      setRecyclers(res.recyclers || []);
    } catch (err) {
      setError(err.message || 'Failed to load recycler registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRecyclers();
      setStep('browse');
      setSelected(null);
      setNotes('');
      setSubmitError('');
    }
  }, [isOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRecyclers();
  };

  const handleReset = () => {
    setSearchTerm('');
    setCategoryFilter('ALL');
    setAvailableOnly(true);
    setTimeout(fetchRecyclers, 0);
  };

  const handleSelectRecycler = (r) => {
    setSelected(r);
    setStep('confirm');
    setSubmitError('');
  };

  const handleConfirm = async () => {
    if (!selected || !asset) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await recyclingRequestService.createRequest({
        assetId: asset._id,
        recyclerId: selected._id,
        notes: notes.trim(),
      });
      onSuccess?.(`Recycling request sent to ${selected.companyName}`);
      onClose();
    } catch (err) {
      setSubmitError(err.message || 'Failed to create recycling request');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card details-card" style={{ maxWidth: '780px' }}>
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <Building style={{ width: '1.1rem', height: '1.1rem', color: '#34d399' }} />
            <h2 className="modal-title">
              {step === 'browse' ? 'Select a Verified Recycler' : `Confirm Request — ${selected?.companyName}`}
            </h2>
          </div>
          <button onClick={onClose} className="modal-close-btn" disabled={submitting}>
            <X style={{ width: '1.1rem', height: '1.1rem' }} />
          </button>
        </div>

        {/* Asset info strip */}
        <div style={{
          padding: '0.6rem 1rem',
          background: 'rgba(245,158,11,0.08)',
          borderBottom: '1px solid rgba(245,158,11,0.15)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          fontSize: '0.78rem',
        }}>
          <Award style={{ width: '0.9rem', height: '0.9rem', color: '#fbbf24' }} />
          <span style={{ color: 'var(--text-muted)' }}>Asset:</span>
          <span style={{ fontWeight: 700, color: '#fbbf24', fontFamily: 'monospace' }}>{asset?.assetId}</span>
          <span style={{ color: 'var(--text-muted)' }}>— {asset?.name}</span>
          <StatusBadge status={asset?.status} size="small" />
        </div>

        <div className="details-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {/* ── STEP 1: Browse Recyclers ── */}
          {step === 'browse' && (
            <>
              {/* Search + Filter bar */}
              <form onSubmit={handleSearch} className="toolbar-container" style={{ marginBottom: '0.75rem' }}>
                <div className="search-form" style={{ gap: '0.5rem' }}>
                  <div className="search-input-wrapper">
                    <Search className="search-icon" />
                    <input
                      type="text"
                      placeholder="Search by company name, license, city, state..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn-search">Search</button>
                </div>
                <div className="filter-group" style={{ flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <div className="filter-item">
                    <label>Category:</label>
                    <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                      {ASSET_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <label style={{
                    display: 'flex', alignItems: 'center', gap: '0.4rem',
                    fontSize: '0.75rem', color: 'var(--text-muted)', cursor: 'pointer',
                  }}>
                    <input
                      type="checkbox"
                      checked={availableOnly}
                      onChange={(e) => setAvailableOnly(e.target.checked)}
                      style={{ accentColor: '#34d399' }}
                    />
                    Available Only
                  </label>
                  <button type="button" onClick={handleReset} className="btn-reset-filter" title="Reset Filters">
                    <RotateCcw style={{ width: '0.85rem', height: '0.85rem' }} /> Reset
                  </button>
                </div>
              </form>

              {/* Error */}
              {error && (
                <div className="alert-error" style={{ marginBottom: '0.75rem' }}>
                  <AlertCircle style={{ width: '1rem', height: '1rem' }} />
                  <span>{error}</span>
                </div>
              )}

              {/* Recycler cards */}
              {loading ? (
                <div className="loading-container" style={{ padding: '2rem' }}>
                  <div className="spinner" />
                  <p>Loading verified recyclers...</p>
                </div>
              ) : recyclers.length === 0 ? (
                <div className="empty-state-card" style={{ padding: '2rem' }}>
                  <Building style={{ width: '2.5rem', height: '2.5rem', color: '#4b5563', margin: '0 auto 0.5rem' }} />
                  <h2>No Verified Recyclers Found</h2>
                  <p>Try adjusting your search filters, or contact the platform admin to register recycler facilities.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {recyclers.map((r) => {
                    const canSelect = r.verificationStatus === 'VERIFIED' && r.serviceAvailable;
                    return (
                      <div
                        key={r._id}
                        style={{
                          background: 'var(--card-bg)',
                          border: `1.5px solid ${canSelect ? 'rgba(16,185,129,0.2)' : 'rgba(100,116,139,0.15)'}`,
                          borderRadius: '0.75rem',
                          padding: '0.85rem 1rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '1rem',
                          transition: 'border-color 0.15s',
                        }}
                      >
                        {/* Icon */}
                        <div style={{
                          width: '2.5rem', height: '2.5rem', borderRadius: '0.5rem', flexShrink: 0,
                          background: canSelect ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.1)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <Building style={{ width: '1.1rem', height: '1.1rem', color: canSelect ? '#34d399' : '#6b7280' }} />
                        </div>

                        {/* Info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.9rem' }}>
                              {r.companyName}
                            </span>
                            {r.verificationStatus === 'VERIFIED' && (
                              <ShieldCheck style={{ width: '0.85rem', height: '0.85rem', color: '#34d399' }} title="Verified" />
                            )}
                            <StatusBadge status={r.verificationStatus} size="small" />
                            {r.serviceAvailable ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.65rem', color: '#34d399', fontWeight: 700 }}>
                                <Wifi style={{ width: '0.7rem' }} /> Available
                              </span>
                            ) : (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.65rem', color: '#f87171', fontWeight: 700 }}>
                                <WifiOff style={{ width: '0.7rem' }} /> Unavailable
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.3rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <MapPin style={{ width: '0.7rem' }} />{r.city}, {r.state}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Award style={{ width: '0.7rem' }} />{r.licenseNumber}
                            </span>
                          </div>
                          {r.acceptedCategories?.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.4rem' }}>
                              {r.acceptedCategories.map((cat) => (
                                <span key={cat} style={{
                                  padding: '0.1rem 0.45rem', borderRadius: '9999px',
                                  background: 'rgba(99,102,241,0.1)', color: '#a5b4fc',
                                  border: '1px solid rgba(99,102,241,0.25)', fontSize: '0.63rem', fontWeight: 700,
                                }}>
                                  {cat}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Select action */}
                        <button
                          onClick={() => canSelect && handleSelectRecycler(r)}
                          disabled={!canSelect}
                          style={{
                            padding: '0.4rem 0.9rem',
                            borderRadius: '0.5rem',
                            border: `1.5px solid ${canSelect ? 'rgba(16,185,129,0.4)' : 'rgba(100,116,139,0.2)'}`,
                            background: canSelect ? 'rgba(16,185,129,0.12)' : 'rgba(100,116,139,0.06)',
                            color: canSelect ? '#34d399' : '#6b7280',
                            fontSize: '0.72rem', fontWeight: 700,
                            cursor: canSelect ? 'pointer' : 'not-allowed',
                            display: 'flex', alignItems: 'center', gap: '0.3rem', whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                          title={!canSelect ? 'Only VERIFIED and Available recyclers can be selected' : 'Select this recycler'}
                        >
                          Select <ChevronRight style={{ width: '0.8rem' }} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── STEP 2: Confirm Request ── */}
          {step === 'confirm' && selected && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Recycler summary */}
              <div style={{
                background: 'rgba(16,185,129,0.06)', border: '1.5px solid rgba(16,185,129,0.2)',
                borderRadius: '0.75rem', padding: '1rem',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                  <ShieldCheck style={{ width: '1rem', height: '1rem', color: '#34d399' }} />
                  <span style={{ fontWeight: 700, color: '#34d399', fontSize: '0.85rem' }}>
                    Selected: {selected.companyName}
                  </span>
                  <StatusBadge status={selected.verificationStatus} size="small" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <span><MapPin style={{ width: '0.7rem', display: 'inline', marginRight: '0.2rem' }} />{selected.city}, {selected.state}</span>
                  <span><Award style={{ width: '0.7rem', display: 'inline', marginRight: '0.2rem' }} />{selected.licenseNumber}</span>
                  <span><Mail style={{ width: '0.7rem', display: 'inline', marginRight: '0.2rem' }} />{selected.email}</span>
                  <span><Phone style={{ width: '0.7rem', display: 'inline', marginRight: '0.2rem' }} />{selected.phone}</span>
                </div>
                {selected.acceptedCategories?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.5rem' }}>
                    <Tag style={{ width: '0.7rem', height: '0.7rem', color: '#a5b4fc', flexShrink: 0, marginTop: '0.15rem' }} />
                    {selected.acceptedCategories.map((cat) => (
                      <span key={cat} style={{
                        padding: '0.1rem 0.45rem', borderRadius: '9999px',
                        background: 'rgba(99,102,241,0.1)', color: '#a5b4fc',
                        border: '1px solid rgba(99,102,241,0.25)', fontSize: '0.63rem', fontWeight: 700,
                      }}>
                        {cat}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="input-group">
                <label>Request Notes (optional)</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Urgent: 40 laptops, contact coordinator before pickup..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  style={{ resize: 'vertical', minHeight: '4rem' }}
                />
              </div>

              {/* Important notice */}
              <div style={{
                padding: '0.65rem 0.9rem', borderRadius: '0.6rem',
                background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.18)',
                fontSize: '0.73rem', color: '#fbbf24', lineHeight: 1.5,
              }}>
                <strong>Note:</strong> Creating this request does NOT move the asset. The asset remains{' '}
                <strong>RETIRED</strong> until the recycler accepts and a collector is assigned in Phase 4.
              </div>

              {submitError && (
                <div className="alert-error">
                  <AlertCircle style={{ width: '1rem', height: '1rem' }} />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Confirm buttons */}
              <div className="modal-actions-footer">
                <button
                  type="button"
                  className="btn-cancel-modal"
                  onClick={() => { setStep('browse'); setSubmitError(''); }}
                  disabled={submitting}
                >
                  ← Back to List
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={submitting}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.4rem',
                    padding: '0.5rem 1.1rem', borderRadius: '0.6rem',
                    background: 'linear-gradient(135deg, #059669, #10b981)',
                    color: '#fff', border: 'none', fontWeight: 700, fontSize: '0.82rem',
                    cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting
                    ? <><Loader style={{ width: '0.85rem', height: '0.85rem', animation: 'spin 1s linear infinite' }} /> Sending...</>
                    : <><SendHorizonal style={{ width: '0.85rem', height: '0.85rem' }} /> Send Recycling Request</>
                  }
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SelectRecyclerModal;
