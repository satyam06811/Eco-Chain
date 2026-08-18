import mongoose from 'mongoose';

/**
 * RecyclingRequest Schema — Phase 3
 *
 * Represents an organization's request to a verified recycler to process a RETIRED asset.
 *
 * Lifecycle:
 *   PENDING  → ACCEPTED   (Recycler Admin accepts)
 *   PENDING  → REJECTED   (Recycler Admin rejects, reason required)
 *   PENDING  → CANCELLED  (Organization Admin cancels before a decision)
 *
 * IMPORTANT:
 *   - The Asset status remains RETIRED throughout Phase 3.
 *   - Only the RecyclingRequest status changes.
 *   - Asset transition to COLLECTED belongs to Phase 4 (collector assignment).
 *   - Duplicate active requests for the same asset are prevented at the controller level.
 *
 * Multi-tenancy:
 *   - organization: scopes the request to the originating organization.
 *   - recycler:     scopes the request to the destination recycler company (ObjectId).
 *     The recycler company may have multiple staff users in Phase 4+.
 */

export const RECYCLING_REQUEST_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
};

const RECYCLING_REQUEST_STATUS_VALUES = Object.values(RECYCLING_REQUEST_STATUS);

const recyclingRequestSchema = new mongoose.Schema(
  {
    // ── Unique Request Identifier ─────────────────────────────────────
    requestId: {
      type: String,
      required: [true, 'Recycling Request ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },

    // ── Asset linkage ─────────────────────────────────────────────────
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

    // ── Who created the request (Organization Admin) ──────────────────
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Requesting user is required'],
      index: true,
    },

    // ── Destination recycler company ──────────────────────────────────
    // Stored as company ObjectId — supports multiple users per company (Phase 4+)
    recycler: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recycler',
      required: [true, 'Recycler company reference is required'],
      index: true,
    },

    // ── Request lifecycle status ──────────────────────────────────────
    status: {
      type: String,
      enum: {
        values: RECYCLING_REQUEST_STATUS_VALUES,
        message: 'Invalid recycling request status: {VALUE}',
      },
      default: RECYCLING_REQUEST_STATUS.PENDING,
      index: true,
    },

    // ── Optional notes from Organization Admin ────────────────────────
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },

    // ── Recycler decision (ACCEPTED or REJECTED) ──────────────────────
    decidedAt: {
      type: Date,
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // The RECYCLER-role user who made the decision
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Rejection reason cannot exceed 500 characters'],
    },

    // ── Cancellation (PENDING → CANCELLED by Organization Admin only) ─
    cancelledAt: {
      type: Date,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Cancellation reason cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes for efficient queries
recyclingRequestSchema.index({ asset: 1, status: 1 });
recyclingRequestSchema.index({ organization: 1, status: 1 });
recyclingRequestSchema.index({ recycler: 1, status: 1 });
recyclingRequestSchema.index({ requestedBy: 1, createdAt: -1 });

const RecyclingRequest =
  mongoose.models.RecyclingRequest ||
  mongoose.model('RecyclingRequest', recyclingRequestSchema);

export default RecyclingRequest;
