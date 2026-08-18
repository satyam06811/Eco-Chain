import mongoose from 'mongoose';

/**
 * Phase 5: RecyclingRecord Schema
 * Tracks the actual physical receipt and recycling process at the Recycler facility.
 * Distinct from Asset and CollectorAssignment.
 */
const recyclingRecordSchema = new mongoose.Schema(
  {
    recordId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      required: true,
      index: true,
    },
    recyclingRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecyclingRequest',
      required: false,
      index: true,
    },
    recyclerCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recycler',
      required: true,
      index: true,
    },
    
    // Receipt Information
    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    receivedAt: {
      type: Date,
    },
    receiptNotes: {
      type: String,
      trim: true,
    },
    
    // Discrepancy Information (if rejected at receipt)
    discrepancyReason: {
      type: String,
      trim: true,
    },
    discrepancyReportedAt: {
      type: Date,
    },

    // Recycling Process
    startedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    startedAt: {
      type: Date,
    },
    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    completedAt: {
      type: Date,
    },
    recyclingMethod: {
      type: String,
      trim: true,
    },
    materialCategory: {
      type: String,
      trim: true,
    },
    outcome: {
      type: String,
      trim: true,
    },
    remarks: {
      type: String,
      trim: true,
    },

    // Certificate (updated when generation happens)
    certificate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Certificate',
    },

    status: {
      type: String,
      enum: ['RECEIVED', 'DISCREPANCY', 'RECYCLING_IN_PROGRESS', 'RECYCLED'],
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

const RecyclingRecord =
  mongoose.models.RecyclingRecord ||
  mongoose.model('RecyclingRecord', recyclingRecordSchema);

export default RecyclingRecord;
