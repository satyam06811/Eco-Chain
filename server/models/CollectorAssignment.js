import mongoose from 'mongoose';
import { ASSIGNMENT_STATUS, ASSIGNMENT_STATUS_VALUES } from './enums.js';

/**
 * CollectorAssignment Schema — Phase 4
 *
 * Central entity for the physical custody chain:
 *   ACCEPTED request → Collector Assigned → Pickup → COLLECTED → IN_TRANSIT → DELIVERED
 *
 * Scoping:
 *   organization    — ties to originating org (org can view own asset's assignment status)
 *   recyclerCompany — ties to recycler company (company sees/manages its own assignments)
 *   collector       — ties to specific collector user (collector sees only their own jobs)
 *
 * Asset status transitions triggered by this assignment:
 *   confirmCollection → Asset = COLLECTED
 *   confirmDelivery   → Asset = HANDED_OVER
 *
 * IN_TRANSIT is tracked only here (CollectorAssignment.status), NOT on Asset.status.
 *
 * Reassignment rule:
 *   Allowed while status is COLLECTOR_ASSIGNED or PICKUP_SCHEDULED.
 *   Locked after PICKUP_STARTED.
 */
const collectorAssignmentSchema = new mongoose.Schema(
  {
    // ── Unique identifier ─────────────────────────────────────────────
    assignmentId: {
      type: String,
      required: [true, 'Assignment ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },

    // ── Linked recycling request (must be ACCEPTED) ───────────────────
    recyclingRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecyclingRequest',
      required: [true, 'Recycling request reference is required'],
      index: true,
    },

    // ── Asset being collected ─────────────────────────────────────────
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      required: [true, 'Asset reference is required'],
      index: true,
    },

    // ── Multi-tenancy: originating organization ───────────────────────
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization is required'],
      index: true,
    },

    // ── Recycler company performing the pickup ────────────────────────
    recyclerCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recycler',
      required: [true, 'Recycler company reference is required'],
      index: true,
    },

    // ── Assigned collector user ───────────────────────────────────────
    collector: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Collector user reference is required'],
      index: true,
    },

    // ── Who assigned the collector (Recycler Admin) ───────────────────
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Assigning admin reference is required'],
    },

    assignedAt: {
      type: Date,
      default: Date.now,
    },

    // ── Reassignment tracking ─────────────────────────────────────────
    previousCollector: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reassignedAt: {
      type: Date,
    },
    reassignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    // ── Pickup scheduling ─────────────────────────────────────────────
    scheduledPickupAt: {
      type: Date,
    },
    pickupLocation: {
      type: String,
      trim: true,
    },

    // ── Timestamp milestones ──────────────────────────────────────────
    acknowledgedAt: { type: Date },
    pickupStartedAt: { type: Date },
    collectedAt: { type: Date },
    transitStartedAt: { type: Date },
    deliveredAt: { type: Date },

    deliveryLocation: {
      type: String,
      trim: true,
    },

    // ── Notes ─────────────────────────────────────────────────────────
    collectorNotes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Collector notes cannot exceed 1000 characters'],
    },

    // ── Optional proof attachments (base64 data URL or file URL) ──────
    pickupProof: {
      type: String,   // Optional — base64 or URL
      trim: true,
    },
    pickupProofType: {
      type: String,
      enum: ['PDF', 'JPG', 'JPEG', 'PNG'],
      default: 'PNG',
    },
    deliveryProof: {
      type: String,   // Optional — base64 or URL
      trim: true,
    },
    deliveryProofType: {
      type: String,
      enum: ['PDF', 'JPG', 'JPEG', 'PNG'],
      default: 'PNG',
    },

    // ── Assignment lifecycle status ───────────────────────────────────
    status: {
      type: String,
      enum: {
        values: ASSIGNMENT_STATUS_VALUES,
        message: 'Invalid assignment status: {VALUE}',
      },
      default: ASSIGNMENT_STATUS.COLLECTOR_ASSIGNED,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes for efficient queries
collectorAssignmentSchema.index({ recyclingRequest: 1, status: 1 });
collectorAssignmentSchema.index({ recyclerCompany: 1, status: 1 });
collectorAssignmentSchema.index({ collector: 1, status: 1 });
collectorAssignmentSchema.index({ organization: 1, status: 1 });
collectorAssignmentSchema.index({ asset: 1 });

/**
 * State machine: valid transitions for CollectorAssignment.status
 */
collectorAssignmentSchema.methods.canTransitionTo = function (next) {
  const transitions = {
    [ASSIGNMENT_STATUS.COLLECTOR_ASSIGNED]: [ASSIGNMENT_STATUS.PICKUP_SCHEDULED, ASSIGNMENT_STATUS.PICKUP_STARTED],
    [ASSIGNMENT_STATUS.PICKUP_SCHEDULED]: [ASSIGNMENT_STATUS.PICKUP_STARTED],
    [ASSIGNMENT_STATUS.PICKUP_STARTED]: [ASSIGNMENT_STATUS.COLLECTED],
    [ASSIGNMENT_STATUS.COLLECTED]: [ASSIGNMENT_STATUS.IN_TRANSIT],
    [ASSIGNMENT_STATUS.IN_TRANSIT]: [ASSIGNMENT_STATUS.DELIVERED],
    [ASSIGNMENT_STATUS.DELIVERED]: [],
  };
  return transitions[this.status]?.includes(next) ?? false;
};

const CollectorAssignment =
  mongoose.models.CollectorAssignment ||
  mongoose.model('CollectorAssignment', collectorAssignmentSchema);

export default CollectorAssignment;
