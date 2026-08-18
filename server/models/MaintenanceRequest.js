import mongoose from 'mongoose';

/**
 * MaintenanceRequest Schema — Phase 2
 *
 * Tracks a single maintenance lifecycle for an asset:
 * problem report → inspection → decision (REPAIR or RECYCLE) → resolution
 *
 * IMPORTANT: MaintenanceRequest.status is SEPARATE from Asset.status.
 * Asset status reflects where the asset is in the overall lifecycle.
 * MaintenanceRequest.status reflects the internal maintenance workflow state.
 *
 * MaintenanceRequest statuses:
 *   PENDING         — Request created, awaiting maintenance staff
 *   UNDER_INSPECTION — Maintenance staff started inspection
 *   REPAIR_IN_PROGRESS — Repair work started
 *   REPAIRED        — Repair completed, asset returned to service
 *   RECYCLE_RECOMMENDED — Staff recommends recycling
 *   RETIREMENT_APPROVED — Organization approved retirement
 *   CLOSED          — Request closed (completed or cancelled)
 */

export const MAINTENANCE_REQUEST_STATUS = {
  PENDING: 'PENDING',
  UNDER_INSPECTION: 'UNDER_INSPECTION',
  REPAIR_IN_PROGRESS: 'REPAIR_IN_PROGRESS',
  REPAIRED: 'REPAIRED',
  RECYCLE_RECOMMENDED: 'RECYCLE_RECOMMENDED',
  RETURNED_FOR_REVIEW: 'RETURNED_FOR_REVIEW',
  RETIREMENT_APPROVED: 'RETIREMENT_APPROVED',
  CLOSED: 'CLOSED',
};

export const MAINTENANCE_PRIORITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

export const MAINTENANCE_DECISION = {
  REPAIR: 'REPAIR',
  RECYCLE: 'RECYCLE',
};

const MAINTENANCE_REQUEST_STATUS_VALUES = Object.values(MAINTENANCE_REQUEST_STATUS);
const MAINTENANCE_PRIORITY_VALUES = Object.values(MAINTENANCE_PRIORITY);
const MAINTENANCE_DECISION_VALUES = Object.values(MAINTENANCE_DECISION);

const maintenanceRequestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      required: [true, 'Maintenance Request ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },

    // ── Asset linkage ───────────────────────────────────────────────
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      required: [true, 'Asset reference is required'],
      index: true,
    },

    /**
     * organization \u2014 multi-tenancy scoping.
     * Copied from asset.organization at request creation time.
     * Maintenance staff only see requests for their organization.
     */
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization is required for maintenance request'],
      index: true,
    },

    // ── Problem report (set by Organization Admin) ──────────────────
    problemDescription: {
      type: String,
      required: [true, 'Problem description is required'],
      trim: true,
      maxlength: [1000, 'Problem description cannot exceed 1000 characters'],
    },
    priority: {
      type: String,
      enum: {
        values: MAINTENANCE_PRIORITY_VALUES,
        message: 'Invalid priority: {VALUE}',
      },
      default: MAINTENANCE_PRIORITY.MEDIUM,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporting user is required'],
      index: true,
    },
    reportedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    // ── Maintenance Request Status (separate from Asset status) ─────
    status: {
      type: String,
      enum: {
        values: MAINTENANCE_REQUEST_STATUS_VALUES,
        message: 'Invalid maintenance request status: {VALUE}',
      },
      default: MAINTENANCE_REQUEST_STATUS.PENDING,
      index: true,
    },

    // ── Assignment (optional — future: specific staff assignment) ───
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },

    // ── Inspection data (filled by Maintenance Staff) ────────────────
    inspectionStartedAt: {
      type: Date,
    },
    inspectionCompletedAt: {
      type: Date,
    },
    inspectionCondition: {
      type: String,
      trim: true,
    },
    diagnosisRemarks: {
      type: String,
      trim: true,
      maxlength: [2000, 'Diagnosis remarks cannot exceed 2000 characters'],
    },

    // ── Maintenance Decision (set during inspection submission) ──────
    decision: {
      type: String,
      enum: {
        values: [...MAINTENANCE_DECISION_VALUES, null],
        message: 'Invalid decision: {VALUE}. Must be REPAIR or RECYCLE.',
      },
      default: null,
    },

    // ── Repair details (filled if decision = REPAIR) ─────────────────
    repairStartedAt: {
      type: Date,
    },
    repairCompletedAt: {
      type: Date,
    },
    repairDetails: {
      type: String,
      trim: true,
      maxlength: [2000, 'Repair details cannot exceed 2000 characters'],
    },

    // ── Recycle / Retirement details (filled if decision = RECYCLE) ─
    recycleRemarks: {
      type: String,
      trim: true,
      maxlength: [2000, 'Recycle remarks cannot exceed 2000 characters'],
    },
    retirementApprovedAt: {
      type: Date,
    },
    retirementApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    retirementRemarks: {
      type: String,
      trim: true,
    },
    reviewRemarks: {
      type: String,
      trim: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },

    // ── Closure ──────────────────────────────────────────────────────
    closedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes for efficient queries
maintenanceRequestSchema.index({ asset: 1, status: 1 });
maintenanceRequestSchema.index({ organization: 1, status: 1 });
maintenanceRequestSchema.index({ reportedBy: 1, reportedAt: -1 });
maintenanceRequestSchema.index({ assignedTo: 1, status: 1 });

const MaintenanceRequest =
  mongoose.models.MaintenanceRequest ||
  mongoose.model('MaintenanceRequest', maintenanceRequestSchema);

export default MaintenanceRequest;
