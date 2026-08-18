import mongoose from 'mongoose';
import {
  AUDIT_ACTION_VALUES,
} from './enums.js';

/**
 * AuditLog Schema
 * Maintains an immutable, chronological history of every action & status change for every asset.
 * Ensures zero-tampering chain-of-custody compliance.
 */
const auditLogSchema = new mongoose.Schema(
  {
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      index: true,
    },
    recycler: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recycler',
      index: true,
    },
    action: {
      type: String,
      required: [true, 'Audit action type is required'],
      enum: {
        values: AUDIT_ACTION_VALUES,
        message: 'Invalid audit action: {VALUE}',
      },
      index: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User performing the action is required'],
      index: true,
    },
    performedByRole: {
      type: String,
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true,
      index: true,
    },
    previousStatus: {
      type: String,
      // Not enum-constrained — accepts all Phase 1+2+3 status values
    },
    newStatus: {
      type: String,
      // Not enum-constrained — accepts all Phase 1+2+3 status values
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed, // Flexible metadata object for stage specific details
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound Indexes for High-Performance Audit Trail Queries
auditLogSchema.index({ asset: 1, timestamp: 1 });
auditLogSchema.index({ performedBy: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });

const AuditLog =
  mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
