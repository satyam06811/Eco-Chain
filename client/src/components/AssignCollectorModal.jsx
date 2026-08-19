import React, { useState, useEffect } from 'react';
import { handoverService } from '../services/api.js';
import StatusBadge from './StatusBadge.jsx';
import { UserCheck, Calendar, MapPin, AlertCircle, Loader2, X, RefreshCw } from 'lucide-react';

/**
 * AssignCollectorModal — Phase 4
 *
 * Allows a Recycler Admin to:
 *   1. Choose a collector from their own company
 *   2. Optionally set scheduled pickup date/time
 *   3. Optionally set pickup location (defaults to asset location)
 *   4. Submit → creates CollectorAssignment
 *
 * Accessible from RecyclerDashboardPage on ACCEPTED requests.
 */
const AssignCollectorModal = ({ request, onClose, onSuccess }) => {
  const [collectors, setCollectors] = useState([]);
  const [loadingCollectors, setLoadingCollectors] = useState(true);
  const [selectedCollector, setSelectedCollector] = useState('');
  const [scheduledPickupAt, setScheduledPickupAt] = useState('');
  const [pickupLocation, setPickupLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCollectors = async () => {
      try {
        setLoadingCollectors(true);
        const res = await handoverService.getCompanyCollectors();
        setCollectors(res.collectors || []);
      } catch (err) {
        setError('Failed to load collectors: ' + err.message);
      } finally {
        setLoadingCollectors(false);
      }
    };
    fetchCollectors();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCollector) {
      setError('Please select a collector');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        collectorId: selectedCollector,
        notes: notes.trim() || undefined,
      };
      if (scheduledPickupAt) payload.scheduledPickupAt = scheduledPickupAt;
      if (pickupLocation.trim()) payload.pickupLocation = pickupLocation.trim();

      const res = await handoverService.assignCollector(request._id, payload);
      onSuccess?.(res.assignment);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to assign collector');
    } finally {
      setSubmitting(false);
    }
  };

  const activeCollectors = collectors.filter((c) => c.status === 'ACTIVE');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: '540px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{
              width: '2.25rem', height: '2.25rem', borderRadius: '10px',
              background: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <UserCheck style={{ width: '1.1rem', height: '1.1rem', color: '#fff' }} />
            </div>
            <div>
              <h2 className="modal-title" style={{ margin: 0 }}>Assign Collector / Staff</h2>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Request ID: {request.requestId}
              </p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X style={{ width: '1rem', height: '1rem' }} />
          </button>
        </div>

        {/* Asset summary */}
        <div style={{
          margin: '1rem 1.5rem 0.5rem',
          padding: '0.85rem 1.1rem',
          borderRadius: '10px',
          background: 'var(--bg-main)',
          border: '1px solid var(--border-color)',
          fontSize: '0.82rem',
        }}>
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span><strong style={{ color: 'var(--text-muted)' }}>Asset:</strong> <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{request.asset?.assetId || '—'}</span></span>
            <span><strong style={{ color: 'var(--text-muted)' }}>Type:</strong> <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{request.asset?.type || '—'}</span></span>
            <span><strong style={{ color: 'var(--text-muted)' }}>Org:</strong> <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{request.organization?.name || (typeof request.organization === 'string' ? request.organization : '—')}</span></span>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '1rem 1.5rem 1.5rem' }}>
          {/* Collector select */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.85rem' }}>
              <UserCheck style={{ width: '0.9rem', height: '0.9rem', color: 'var(--primary)' }} />
              <span>Select Collector</span> <span style={{ color: '#ef4444' }}>*</span>
            </label>
            {loadingCollectors ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                <Loader2 style={{ width: '1rem', height: '1rem' }} className="spin" />
                Loading authorized company collectors…
              </div>
            ) : activeCollectors.length === 0 ? (
              <div style={{
                padding: '0.85rem 1rem', borderRadius: '8px',
                background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
                color: '#ef4444', fontSize: '0.82rem',
              }}>
                No active collectors found for your company. Please register a Recycler Staff / Collector user first.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                {activeCollectors.map((c) => (
                  <label
                    key={c._id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem',
                      padding: '0.75rem 1rem', borderRadius: '10px', cursor: 'pointer',
                      border: `1.5px solid ${selectedCollector === c._id ? 'var(--primary)' : 'var(--border-color)'}`,
                      background: selectedCollector === c._id ? 'var(--primary-muted)' : 'var(--bg-main)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <input
                      type="radio"
                      name="collector"
                      value={c._id}
                      checked={selectedCollector === c._id}
                      onChange={() => setSelectedCollector(c._id)}
                      style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)' }}>{c.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.email} {c.phone ? `• ${c.phone}` : ''}</div>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {c.activeAssignments ?? 0} active job{c.activeAssignments !== 1 ? 's' : ''}
                    </div>
                    <StatusBadge status={c.status} size="sm" />
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Scheduled pickup (optional) */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.85rem' }}>
              <Calendar style={{ width: '0.9rem', height: '0.9rem', color: 'var(--primary)' }} />
              <span>Scheduled Pickup Date &amp; Time</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              type="datetime-local"
              value={scheduledPickupAt}
              onChange={(e) => setScheduledPickupAt(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              style={{
                width: '100%',
                padding: '0.65rem 0.9rem',
                borderRadius: '8px',
                border: '1.5px solid var(--border-color)',
                background: 'var(--bg-main)',
                color: 'var(--text-main)',
                fontSize: '0.85rem',
              }}
            />
          </div>

          {/* Pickup location (optional) */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.85rem' }}>
              <MapPin style={{ width: '0.9rem', height: '0.9rem', color: 'var(--primary)' }} />
              <span>Pickup Location</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>(defaults to asset location)</span>
            </label>
            <input
              type="text"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              placeholder={request.asset?.location || 'e.g. Room 204, IT Block'}
              style={{
                width: '100%',
                padding: '0.65rem 0.9rem',
                borderRadius: '8px',
                border: '1.5px solid var(--border-color)',
                background: 'var(--bg-main)',
                color: 'var(--text-main)',
                fontSize: '0.85rem',
              }}
            />
          </div>

          {/* Notes (optional) */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, fontSize: '0.85rem' }}>
              <span>Notes for Collector</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400, marginLeft: '0.35rem' }}>(optional)</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any special instructions for the collector…"
              style={{
                width: '100%',
                padding: '0.65rem 0.9rem',
                borderRadius: '8px',
                border: '1.5px solid var(--border-color)',
                background: 'var(--bg-main)',
                color: 'var(--text-main)',
                fontSize: '0.85rem',
                resize: 'vertical',
              }}
            />
          </div>

          {/* Error */}
          {error && (
            <div style={{
              marginBottom: '1.25rem', padding: '0.75rem 1rem', borderRadius: '8px',
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
              color: '#ef4444', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
            }}>
              <AlertCircle style={{ width: '0.9rem', height: '0.9rem', flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !selectedCollector || loadingCollectors}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              {submitting ? (
                <><Loader2 style={{ width: '0.9rem', height: '0.9rem' }} className="spin" /> Assigning…</>
              ) : (
                <><UserCheck style={{ width: '0.9rem', height: '0.9rem' }} /> Assign Collector</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AssignCollectorModal;
