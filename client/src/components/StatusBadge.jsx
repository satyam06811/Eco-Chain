import React from 'react';
import {
  CheckCircle2,
  Archive,
  Truck,
  RefreshCw,
  PackageCheck,
  Flame,
  Award,
  Clock,
  ShieldCheck,
  AlertOctagon,
  XCircle,
  AlertTriangle,
  Search,
  Wrench,
  Hammer,
  CheckCheck,
  Recycle,
  Hourglass,
} from 'lucide-react';

const STATUS_CONFIG = {
  // ── Phase 1: Active inventory ────────────────────────────────────
  ACTIVE: {
    label: 'Active',
    bg: 'rgba(5,150,105,0.12)',
    color: '#059669',
    border: 'rgba(5,150,105,0.30)',
    darkBg: 'rgba(16,185,129,0.15)',
    darkColor: '#34d399',
    darkBorder: 'rgba(16,185,129,0.30)',
    icon: CheckCircle2,
  },

  // ── Phase 2: Maintenance workflow ────────────────────────────────
  MAINTENANCE_PENDING: {
    label: 'Maintenance Pending',
    bg: 'rgba(234,179,8,0.10)',
    color: '#b45309',
    border: 'rgba(234,179,8,0.30)',
    darkBg: 'rgba(250,204,21,0.13)',
    darkColor: '#fde047',
    darkBorder: 'rgba(250,204,21,0.30)',
    icon: AlertTriangle,
  },
  UNDER_INSPECTION: {
    label: 'Under Inspection',
    bg: 'rgba(99,102,241,0.10)',
    color: '#4338ca',
    border: 'rgba(99,102,241,0.28)',
    darkBg: 'rgba(129,140,248,0.14)',
    darkColor: '#a5b4fc',
    darkBorder: 'rgba(129,140,248,0.30)',
    icon: Search,
  },
  REPAIR_IN_PROGRESS: {
    label: 'Repair In Progress',
    bg: 'rgba(37,99,235,0.10)',
    color: '#1d4ed8',
    border: 'rgba(37,99,235,0.28)',
    darkBg: 'rgba(96,165,250,0.13)',
    darkColor: '#93c5fd',
    darkBorder: 'rgba(96,165,250,0.28)',
    icon: Wrench,
  },
  REPAIRED: {
    label: 'Repaired',
    bg: 'rgba(16,185,129,0.10)',
    color: '#047857',
    border: 'rgba(16,185,129,0.28)',
    darkBg: 'rgba(52,211,153,0.13)',
    darkColor: '#6ee7b7',
    darkBorder: 'rgba(52,211,153,0.28)',
    icon: CheckCheck,
  },
  RECYCLE_RECOMMENDED: {
    label: 'Recycle Recommended',
    bg: 'rgba(239,68,68,0.08)',
    color: '#b91c1c',
    border: 'rgba(239,68,68,0.25)',
    darkBg: 'rgba(248,113,113,0.12)',
    darkColor: '#fca5a5',
    darkBorder: 'rgba(248,113,113,0.28)',
    icon: Recycle,
  },
  RETIREMENT_PENDING: {
    label: 'Retirement Pending',
    bg: 'rgba(217,119,6,0.10)',
    color: '#92400e',
    border: 'rgba(217,119,6,0.28)',
    darkBg: 'rgba(251,191,36,0.12)',
    darkColor: '#fcd34d',
    darkBorder: 'rgba(251,191,36,0.28)',
    icon: Hourglass,
  },

  // ── Phase 1/3: Retirement & recycler chain ───────────────────────
  RETIRED: {
    label: 'Retired',
    bg: 'rgba(217,119,6,0.10)',
    color: '#b45309',
    border: 'rgba(217,119,6,0.25)',
    darkBg: 'rgba(245,158,11,0.12)',
    darkColor: '#fbbf24',
    darkBorder: 'rgba(245,158,11,0.30)',
    icon: Archive,
  },
  COLLECTED: {
    label: 'Collected',
    bg: 'rgba(2,132,199,0.10)',
    color: '#0369a1',
    border: 'rgba(2,132,199,0.25)',
    darkBg: 'rgba(6,182,212,0.12)',
    darkColor: '#38bdf8',
    darkBorder: 'rgba(6,182,212,0.28)',
    icon: Truck,
  },
  HANDED_OVER: {
    label: 'Handed Over',
    bg: 'rgba(168,85,247,0.10)',
    color: '#7c3aed',
    border: 'rgba(168,85,247,0.25)',
    darkBg: 'rgba(168,85,247,0.15)',
    darkColor: '#c084fc',
    darkBorder: 'rgba(168,85,247,0.30)',
    icon: RefreshCw,
  },
  RECEIVED: {
    label: 'Received',
    bg: 'rgba(3,105,161,0.10)',
    color: '#1d4ed8',
    border: 'rgba(29,78,216,0.25)',
    darkBg: 'rgba(99,102,241,0.12)',
    darkColor: '#818cf8',
    darkBorder: 'rgba(99,102,241,0.28)',
    icon: PackageCheck,
  },
  RECYCLING_IN_PROGRESS: {
    label: 'Recycling In Progress',
    bg: 'rgba(249,115,22,0.10)',
    color: '#c2410c',
    border: 'rgba(249,115,22,0.25)',
    darkBg: 'rgba(251,146,60,0.12)',
    darkColor: '#fdba74',
    darkBorder: 'rgba(251,146,60,0.28)',
    icon: RefreshCw,
  },
  RECYCLED: {
    label: 'Recycled',
    bg: 'rgba(20,184,166,0.10)',
    color: '#0f766e',
    border: 'rgba(20,184,166,0.25)',
    darkBg: 'rgba(45,212,191,0.12)',
    darkColor: '#2dd4bf',
    darkBorder: 'rgba(45,212,191,0.28)',
    icon: Flame,
  },
  CERTIFIED: {
    label: 'Certified',
    bg: 'rgba(5,150,105,0.15)',
    color: '#065f46',
    border: 'rgba(5,150,105,0.30)',
    darkBg: 'rgba(16,185,129,0.20)',
    darkColor: '#6ee7b7',
    darkBorder: 'rgba(16,185,129,0.35)',
    icon: Award,
  },

  // ── Phase 4: CollectorAssignment statuses ────────────────────────
  COLLECTOR_ASSIGNED: {
    label: 'Collector Assigned',
    bg: 'rgba(14,165,233,0.10)',
    color: '#0369a1',
    border: 'rgba(14,165,233,0.28)',
    darkBg: 'rgba(56,189,248,0.12)',
    darkColor: '#38bdf8',
    darkBorder: 'rgba(56,189,248,0.28)',
    icon: Truck,
  },
  PICKUP_SCHEDULED: {
    label: 'Pickup Scheduled',
    bg: 'rgba(99,102,241,0.10)',
    color: '#4338ca',
    border: 'rgba(99,102,241,0.28)',
    darkBg: 'rgba(129,140,248,0.13)',
    darkColor: '#a5b4fc',
    darkBorder: 'rgba(129,140,248,0.28)',
    icon: Clock,
  },
  PICKUP_STARTED: {
    label: 'Pickup Started',
    bg: 'rgba(245,158,11,0.10)',
    color: '#b45309',
    border: 'rgba(245,158,11,0.28)',
    darkBg: 'rgba(251,191,36,0.12)',
    darkColor: '#fcd34d',
    darkBorder: 'rgba(251,191,36,0.28)',
    icon: Truck,
  },
  IN_TRANSIT: {
    label: 'In Transit',
    bg: 'rgba(16,185,129,0.10)',
    color: '#047857',
    border: 'rgba(16,185,129,0.25)',
    darkBg: 'rgba(52,211,153,0.12)',
    darkColor: '#34d399',
    darkBorder: 'rgba(52,211,153,0.28)',
    icon: Truck,
  },
  DELIVERED: {
    label: 'Delivered',
    bg: 'rgba(5,150,105,0.15)',
    color: '#065f46',
    border: 'rgba(5,150,105,0.30)',
    darkBg: 'rgba(16,185,129,0.18)',
    darkColor: '#6ee7b7',
    darkBorder: 'rgba(16,185,129,0.32)',
    icon: PackageCheck,
  },

  // ── Recycler verification statuses ───────────────────────────────
  PENDING: {
    label: 'Pending',
    bg: 'rgba(100,116,139,0.08)',
    color: '#475569',
    border: 'rgba(100,116,139,0.20)',
    darkBg: 'rgba(100,116,139,0.12)',
    darkColor: '#94a3b8',
    darkBorder: 'rgba(100,116,139,0.25)',
    icon: Clock,
  },
  VERIFIED: {
    label: 'Verified',
    bg: 'rgba(5,150,105,0.10)',
    color: '#047857',
    border: 'rgba(5,150,105,0.25)',
    darkBg: 'rgba(16,185,129,0.12)',
    darkColor: '#34d399',
    darkBorder: 'rgba(16,185,129,0.28)',
    icon: ShieldCheck,
  },
  SUSPENDED: {
    label: 'Suspended',
    bg: 'rgba(239,68,68,0.08)',
    color: '#b91c1c',
    border: 'rgba(239,68,68,0.20)',
    darkBg: 'rgba(239,68,68,0.12)',
    darkColor: '#fca5a5',
    darkBorder: 'rgba(239,68,68,0.25)',
    icon: AlertOctagon,
  },
  REJECTED: {
    label: 'Rejected',
    bg: 'rgba(190,18,60,0.08)',
    color: '#be123c',
    border: 'rgba(190,18,60,0.20)',
    darkBg: 'rgba(251,113,133,0.12)',
    darkColor: '#fb7185',
    darkBorder: 'rgba(251,113,133,0.25)',
    icon: XCircle,
  },

  // ── Phase 3: Recycling Request statuses ──────────────────────────
  ACCEPTED: {
    label: 'Accepted',
    bg: 'rgba(5,150,105,0.12)',
    color: '#047857',
    border: 'rgba(5,150,105,0.28)',
    darkBg: 'rgba(16,185,129,0.16)',
    darkColor: '#34d399',
    darkBorder: 'rgba(16,185,129,0.32)',
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Cancelled',
    bg: 'rgba(100,116,139,0.08)',
    color: '#475569',
    border: 'rgba(100,116,139,0.20)',
    darkBg: 'rgba(100,116,139,0.12)',
    darkColor: '#94a3b8',
    darkBorder: 'rgba(100,116,139,0.25)',
    icon: XCircle,
  },
};

const StatusBadge = ({ status, size = 'normal' }) => {
  if (!status) return null;

  const normalized = status.toUpperCase();
  const config = STATUS_CONFIG[normalized] || {
    label: status,
    bg: 'rgba(100,116,139,0.08)',
    color: '#475569',
    border: 'rgba(100,116,139,0.20)',
    darkBg: 'rgba(100,116,139,0.12)',
    darkColor: '#94a3b8',
    darkBorder: 'rgba(100,116,139,0.25)',
    icon: null,
  };

  const padding = size === 'small' ? '0.15rem 0.55rem' : '0.25rem 0.75rem';
  const fontSize = size === 'small' ? '0.68rem' : '0.72rem';

  const IconComp = config.icon;

  return (
    <span
      className="status-badge"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.3rem',
        padding,
        fontSize,
        fontWeight: 700,
        borderRadius: '9999px',
        border: `1.5px solid`,
        whiteSpace: 'nowrap',
        letterSpacing: '0.03em',
        // Use CSS variables so dark mode works
        backgroundColor: `var(--status-bg, ${config.bg})`,
        color: `var(--status-color, ${config.color})`,
        borderColor: `var(--status-border, ${config.border})`,
      }}
      data-status={normalized}
    >
      {IconComp && (
        <IconComp
          style={{ width: '0.78rem', height: '0.78rem', flexShrink: 0 }}
          aria-hidden="true"
        />
      )}
      {config.label}
    </span>
  );
};

export default StatusBadge;
