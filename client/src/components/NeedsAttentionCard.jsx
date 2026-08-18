import React from 'react';
import { AlertTriangle, Clock, ArrowRight, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const NeedsAttentionCard = ({ items = [], onSelectAsset }) => {
  const navigate = useNavigate();

  if (!items || items.length === 0) {
    return (
      <div className="needs-attention-container clean-state">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-400/40">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">All Custody Workflows Operational</h3>
            <p className="text-xs text-gray-400">
              No assets are currently stuck in transitional stages beyond central threshold limits.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="needs-attention-container active-warnings my-4">
      {/* Header */}
      <div className="needs-attention-header">
        <div className="flex items-center gap-2.5">
          <div className="warning-pulse-badge">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white">
              ⚠️ Needs Attention ({items.length} {items.length === 1 ? 'Asset' : 'Assets'} Stuck)
            </h3>
            <p className="text-xs text-amber-300/80">
              Assets exceeding configured bottleneck thresholds requiring administrative or operational action.
            </p>
          </div>
        </div>
      </div>

      {/* Warning Cards Grid */}
      <div className="needs-attention-grid mt-3">
        {items.map((item) => (
          <div key={item._id} className="warning-item-card">
            <div className="warning-card-top">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-amber-400 text-sm">{item.assetId}</span>
                <span className="text-xs text-gray-300 font-semibold">{item.name}</span>
              </div>
              <span className={`status-badge status-${item.status?.toLowerCase()}`}>
                {item.status}
              </span>
            </div>

            <div className="warning-card-body">
              <div className="stuck-days-pill">
                <Clock className="w-3.5 h-3.5 text-rose-400 inline mr-1" />
                <span className="text-rose-300 font-bold">
                  Stuck for {item.daysElapsed} Days
                </span>{' '}
                <span className="text-gray-400 text-[11px]">(Threshold: {item.thresholdDays} days)</span>
              </div>

              <div className="required-action-box">
                <span className="text-[10px] uppercase font-bold text-amber-400 block tracking-wider">
                  Required Action:
                </span>
                <p className="text-xs text-gray-200 font-medium">{item.requiredAction}</p>
              </div>

              {item.recyclerName && (
                <p className="text-xs text-purple-300 mt-1">
                  Recycler: <strong>{item.recyclerName}</strong>
                </p>
              )}
            </div>

            <div className="warning-card-footer">
              <span className="text-[11px] text-gray-400">
                Last Stage Date:{' '}
                {item.lastActionDate ? new Date(item.lastActionDate).toLocaleDateString() : 'N/A'}
              </span>
              <button
                onClick={() => (onSelectAsset ? onSelectAsset(item._id) : navigate(`/assets`))}
                className="btn-resolve-warning"
              >
                Resolve Stage <ArrowRight className="w-3 h-3 ml-1 inline" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NeedsAttentionCard;
