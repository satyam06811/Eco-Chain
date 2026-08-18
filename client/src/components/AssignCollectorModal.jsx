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
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-container"
        style={{ maxWidth: '520px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{
              width: '2rem', height: '2rem', borderRadius: '8px',
              background: 'linear-gradient(135deg,#0ea5e9,#6366f1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <UserCheck style={{ width: '1rem', height: '1rem', color: '#fff' }} />
            </div>
            <div>
              <h2 className="modal-title" style={{ margin: 0 }}>Assign Collector</h2>
              <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.6 }}>
                Request {request.requestId}
              </p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X style={{ width: '1rem', height: '1rem' }} />
          </button>
        </div>

        {/* Asset summary */}
        <div style={{
          margin: '0.5rem 1.5rem 1rem',
          padding: '0.75rem 1rem',
          borderRadius: '10px',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          fontSize: '0.82rem',
        }}>
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
            <span><strong>Asset:</strong> {request.asset?.assetId || '—'}</span>
            <span><strong>Type:</strong> {request.asset?.type || '—'}</span>
            <span><strong>Org:</strong> {request.organization?.name || (typeof request.organization === 'string' ? request.organization : '—')}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '0 1.5rem 1.5rem' }}>
          {/* Collector select */}
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <UserCheck style={{ width: '0.85rem', height: '0.85rem' }} />
              Collector <span style={{ color: '#ef4444' }}>*</span>
            </label>
            {loadingCollectors ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem', fontSize: '0.82rem', opacity: 0.7 }}>
                <Loader2 style={{ width: '0.9rem', height: '0.9rem' }} className="spin" />
                Loading collectors…
              </div>
            ) : activeCollectors.length === 0 ? (
              <div style={{
                padding: '0.75rem 1rem', borderRadius: '8px',
                background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
                color: '#ef4444', fontSize: '0.82rem',
              }}>
                No active collectors found for your company. Register a COLLECTOR user first.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {activeCollectors.map((c) => (
                  <label
                    key={c._id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem',
                      padding: '0.75rem 1rem', borderRadius: '10px', cursor: 'pointer',
                      border: `1px solid ${selectedCollector === c._id ? 'var(--primary)' : 'var(--border-color)'}`,
                      background: selectedCollector === c._id ? 'rgba(99,102,241,0.08)' : 'var(--bg-secondary)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <input
                      type="radio"
                      name="collector"
                      value={c._id}
                      checked={selectedCollector === c._id}
                      onChange={() => setSelectedCollector(c._id)}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{c.name}</div>
                      <div style={{ fontSize: '0.75rem', opacity: 0.65 }}>{c.email} · {c.phone || 'No phone'}</div>
                    </div>
                    <div style={{ fontSize: '0.72rem', opacity: 0.6 }}>
                      {c.activeAssignments ?? 0} active job{c.activeAssignments !== 1 ? 's' : ''}
                    </div>
                    <StatusBadge status={c.status} size="sm" />
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Scheduled pickup (optional) */}
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Calendar style={{ width: '0.85rem', height: '0.85rem' }} />
              Scheduled Pickup Date &amp; Time <span style={{ fontSize: '0.7rem', opacity: 0.6 }}>(optional)</span>
            </label>
            <input
              type="datetime-local"
              className="form-input"
              value={scheduledPickupAt}
              onChange={(e) => setScheduledPickupAt(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
            />
          </div>

          {/* Pickup location (optional) */}
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <MapPin style={{ width: '0.85rem', height: '0.85rem' }} />
              Pickup Location <span style={{ fontSize: '0.7rem', opacity: 0.6 }}>(defaults to asset location)</span>
            </label>
            <input
              type="text"
              className="form-input"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              placeholder={request.asset?.location || 'e.g. Room 204, IT Block'}
            />
          </div>

          {/* Notes (optional) */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label">Notes for Collector <span style={{ fontSize: '0.7rem', opacity: 0.6 }}>(optional)</span></label>
            <textarea
              className="form-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any special instructions for the collector…"
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Error */}
          {error && (
            <div style={{
              marginBottom: '1rem', padding: '0.75rem 1rem', borderRadius: '8px',
              background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
              color: '#ef4444', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
            }}>
              <AlertCircle style={{ width: '0.9rem', height: '0.9rem', flexShrink: 0 }} />
              {error}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !selectedCollector || loadingCollectors}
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
