import React, { useState, useEffect } from 'react';
import { assetService } from '../services/api.js';
import {
  FileText,
  Clock,
  User as UserIcon,
  Shield,
  CheckCircle2,
  AlertCircle,
  Archive,
  Truck,
  RefreshCw,
  PackageCheck,
  Flame,
  Award,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from 'lucide-react';

const getActionIcon = (action) => {
  switch (action) {
    case 'ASSET_CREATED':
      return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    case 'ASSET_RETIRED':
      return <Archive className="w-4 h-4 text-amber-400" />;
    case 'ASSET_COLLECTED':
      return <Truck className="w-4 h-4 text-cyan-400" />;
    case 'ASSET_HANDED_OVER':
      return <RefreshCw className="w-4 h-4 text-purple-400" />;
    case 'ASSET_RECEIVED':
      return <PackageCheck className="w-4 h-4 text-emerald-400" />;
    case 'ASSET_RECYCLED':
      return <Flame className="w-4 h-4 text-amber-400" />;
    case 'CERTIFICATE_UPLOADED':
    case 'CERTIFICATE_ISSUED':
      return <Award className="w-4 h-4 text-emerald-400" />;
    default:
      return <FileText className="w-4 h-4 text-gray-400" />;
  }
};

const getRoleBadgeClass = (role) => {
  switch (role?.toUpperCase()) {
    case 'CONTROLLER':
      return 'badge-admin';
    case 'ORGANIZATION_ADMIN':
    case 'ADMIN':
      return 'badge-admin';
    case 'MAINTENANCE_STAFF':
    case 'MAINTENANCE':
      return 'badge-maintenance';
    case 'RECYCLER_ADMIN':
    case 'RECYCLER':
      return 'badge-recycler';
    case 'RECYCLER_STAFF':
    case 'COLLECTOR':
      return 'badge-recycler';
    default:
      return 'badge-admin';
  }
};

const AssetAuditTimeline = ({ assetId }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedLogId, setExpandedLogId] = useState(null);

  useEffect(() => {
    if (assetId) {
      fetchAuditTrail();
    }
  }, [assetId]);

  const fetchAuditTrail = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await assetService.getAssetAuditTrail(assetId);
      setLogs(response.auditLogs || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch audit trail');
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (logId) => {
    setExpandedLogId(expandedLogId === logId ? null : logId);
  };

  return (
    <div className="audit-timeline-section my-4">
      <div className="section-title justify-between">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-emerald-400" />
          <h3>Immutable Chain-of-Custody Audit Ledger</h3>
        </div>
        <span className="text-xs text-gray-400 font-mono">
          {logs.length} Immutable Events Recorded
        </span>
      </div>

      {loading ? (
        <div className="loading-container p-6">
          <div className="spinner"></div>
          <p className="text-xs text-gray-400">Loading audit history...</p>
        </div>
      ) : error ? (
        <div className="alert-error text-xs my-2">
          <span>{error}</span>
        </div>
      ) : logs.length === 0 ? (
        <p className="no-logs">No audit logs recorded for this asset yet.</p>
      ) : (
        <div className="timeline-list">
          {logs.map((log) => {
            const isExpanded = expandedLogId === log._id;
            const hasMetadata = log.metadata && Object.keys(log.metadata).length > 0;

            return (
              <div key={log._id} className="timeline-item">
                <div className="timeline-bullet">{getActionIcon(log.action)}</div>
                <div className="timeline-content">
                  <div className="timeline-header">
                    <span className="action-tag">{log.action}</span>
                    <span className="timeline-time font-mono">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <p className="timeline-remarks">{log.remarks || 'Action recorded in ledger'}</p>

                  <div className="flex items-center justify-between mt-2 pt-1 border-t border-gray-800 text-xs">
                    <span className="timeline-actor flex items-center gap-1.5 text-gray-300 font-medium">
                      <UserIcon className="w-3.5 h-3.5 text-emerald-400" />
                      {log.performedBy?.name || 'System User'}
                      <span className={`role-badge ${getRoleBadgeClass(log.performedByRole || log.performedBy?.role)}`}>
                        {log.performedByRole || log.performedBy?.role || 'USER'}
                      </span>
                    </span>

                    {hasMetadata && (
                      <button
                        onClick={() => toggleExpand(log._id)}
                        className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        {isExpanded ? 'Hide Metadata' : 'View Metadata'}
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  {/* Expandable Metadata Detail Box */}
                  {isExpanded && hasMetadata && (
                    <div className="metadata-box mt-2 p-2.5 rounded-lg bg-black/50 border border-gray-800 text-xs text-gray-300">
                      <div className="font-mono text-gray-400 font-bold mb-1 uppercase text-[10px]">Event Audit Metadata:</div>
                      {Object.entries(log.metadata).map(([key, val]) => (
                        <div key={key} className="flex justify-between py-0.5 border-b border-gray-900 last:border-0">
                          <span className="text-gray-400 font-mono">{key}:</span>
                          <span className="text-emerald-300 font-semibold break-all text-right ml-2">
                            {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AssetAuditTimeline;
