import React from 'react';
import { CheckCircle2, Circle, GitBranch } from 'lucide-react';

// Repair path stages
const REPAIR_PATH = [
  { key: 'ACTIVE',              label: 'Active',            order: 1 },
  { key: 'MAINTENANCE_PENDING', label: 'Problem Reported',  order: 2 },
  { key: 'UNDER_INSPECTION',    label: 'Inspecting',        order: 3 },
  { key: 'REPAIR_IN_PROGRESS',  label: 'Repairing',         order: 4 },
  { key: 'REPAIRED',            label: 'Repaired',          order: 5 },
];

// Recycle path stages
const RECYCLE_PATH = [
  { key: 'ACTIVE',                 label: 'Active',              order: 1 },
  { key: 'MAINTENANCE_PENDING',    label: 'Problem Reported',    order: 2 },
  { key: 'UNDER_INSPECTION',       label: 'Inspecting',          order: 3 },
  { key: 'RECYCLE_RECOMMENDED',    label: 'Recycle Recommended', order: 4 },
  { key: 'RETIREMENT_PENDING',     label: 'Org Review',          order: 5 },
  { key: 'RETIRED',                label: 'Retired',             order: 6 },
];

// Phase 3, 4 & 5 chain (appended to recycle path after RETIRED)
const PHASE3_PATH = [
  { key: 'COLLECTED',             label: 'Collected',   order: 7 },
  { key: 'HANDED_OVER',           label: 'Handed Over', order: 8 },
  { key: 'RECEIVED',              label: 'Received',    order: 9 },
  { key: 'RECYCLING_IN_PROGRESS', label: 'Processing',  order: 10 },
  { key: 'RECYCLED',              label: 'Recycled',    order: 11 },
  { key: 'CERTIFIED',             label: 'Certified',   order: 12 },
];

// Status sets
const REPAIR_STATUSES = new Set([
  'ACTIVE', 'MAINTENANCE_PENDING', 'UNDER_INSPECTION',
  'REPAIR_IN_PROGRESS', 'REPAIRED',
]);
const RECYCLE_STATUSES = new Set([
  'RECYCLE_RECOMMENDED', 'RETIREMENT_PENDING',
  'RETIRED', 'COLLECTED', 'HANDED_OVER', 'RECEIVED', 'RECYCLING_IN_PROGRESS', 'RECYCLED', 'CERTIFIED',
]);

const isRecyclePath = (status) => RECYCLE_STATUSES.has(status?.toUpperCase());

const getPathAndOrder = (status) => {
  const s = status?.toUpperCase();

  if (RECYCLE_STATUSES.has(s)) {
    const allStages = [...RECYCLE_PATH, ...PHASE3_PATH];
    const found = allStages.find((st) => st.key === s);
    return { stages: allStages, currentOrder: found?.order ?? 1 };
  }

  // Repair path (or ACTIVE with no maintenance)
  const found = REPAIR_PATH.find((st) => st.key === s);
  return { stages: REPAIR_PATH, currentOrder: found?.order ?? 1 };
};

const AssetJourneyTracker = ({ currentStatus }) => {
  const s = currentStatus?.toUpperCase() || 'ACTIVE';
  const onRecyclePath = isRecyclePath(s);
  const { stages, currentOrder } = getPathAndOrder(s);

  const pathLabel = onRecyclePath ? '♻️ Recycle Path' : '🔧 Maintenance Path';

  return (
    <div className="journey-tracker-card my-3">
      <div className="journey-tracker-header">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
          📍 Asset Lifecycle Journey
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              fontSize: '0.68rem',
              padding: '0.15rem 0.5rem',
              borderRadius: '8px',
              background: onRecyclePath ? 'rgba(239,68,68,0.12)' : 'rgba(37,99,235,0.12)',
              color: onRecyclePath ? '#fca5a5' : '#93c5fd',
              border: `1px solid ${onRecyclePath ? 'rgba(239,68,68,0.25)' : 'rgba(37,99,235,0.25)'}`,
              fontWeight: 700,
            }}
          >
            {pathLabel}
          </span>
          <span className="text-xs text-gray-400 font-medium">
            Stage {currentOrder} of {stages.length}:{' '}
            <strong className="text-white font-bold">{currentStatus}</strong>
          </span>
        </div>
      </div>

      <div className="journey-steps-row">
        {stages.map((stage, idx) => {
          const isCompleted = stage.order < currentOrder;
          const isCurrent = stage.order === currentOrder;
          const isUpcoming = stage.order > currentOrder;

          return (
            <div
              key={stage.key}
              className={`journey-step-node ${
                isCompleted ? 'completed' : isCurrent ? 'in-progress' : 'upcoming'
              }`}
            >
              <div className="step-badge-icon">
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : isCurrent ? (
                  <span className="current-pulse-badge">⏳</span>
                ) : (
                  <Circle className="w-4 h-4 text-gray-600" />
                )}
              </div>

              <span className="step-label-text">{stage.label}</span>

              {idx < stages.length - 1 && (
                <div
                  className={`step-connector-line ${
                    stage.order < currentOrder ? 'active-line' : ''
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Phase 3 notice when on recycle path but not yet to Phase 3 */}
      {onRecyclePath && currentOrder <= 6 && (
        <div
          style={{
            marginTop: '0.5rem',
            fontSize: '0.7rem',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          <GitBranch style={{ width: '0.75rem', height: '0.75rem' }} />
          After RETIRED: Phase 3 recycler workflow begins (COLLECTED → HANDED_OVER → RECYCLED → CERTIFIED)
        </div>
      )}
    </div>
  );
};

export default AssetJourneyTracker;

