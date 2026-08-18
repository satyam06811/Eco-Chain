import mongoose from 'mongoose';

/**
 * HandoverRecord Schema
 * Captures custody transfer records of assets from institution to verified recyclers.
 */
const handoverRecordSchema = new mongoose.Schema(
  {
    handoverId: {
      type: String,
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      required: [true, 'Target Asset is required'],
      index: true,
    },
    recycler: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recycler',
      required: [true, 'Verified Recycler facility is required'],
      index: true,
    },
    handoverDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    handedOverBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User performing handover is required'],
      index: true,
    },
    receivedByName: {
      type: String,
      trim: true,
    },
    proofFile: {
      type: String, // Base64 Data URL or File URL
      required: [true, 'Handover proof document/file is required'],
    },
    proofFileType: {
      type: String,
      enum: ['PDF', 'JPG', 'JPEG', 'PNG'],
      default: 'PNG',
    },
    remarks: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

handoverRecordSchema.index({ handoverDate: -1 });

const HandoverRecord =
  mongoose.models.HandoverRecord ||
  mongoose.model('HandoverRecord', handoverRecordSchema);

export default HandoverRecord;
