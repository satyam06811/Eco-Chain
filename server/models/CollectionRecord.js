import mongoose from 'mongoose';
import {
  COLLECTION_STATUS_VALUES,
  COLLECTION_STATUS,
} from './enums.js';

/**
 * CollectionRecord Schema
 * Records batch pickup and internal collection of retired e-waste assets.
 */
const collectionRecordSchema = new mongoose.Schema(
  {
    collectionId: {
      type: String,
      required: [true, 'Collection ID reference is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    assets: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Asset',
        required: true,
      },
    ],
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    pickupLocation: {
      type: String,
      required: [true, 'Pickup location is required'],
      trim: true,
    },
    collectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Collector user reference is required'],
      index: true,
    },
    collectionDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: COLLECTION_STATUS_VALUES,
        message: 'Invalid collection status: {VALUE}',
      },
      default: COLLECTION_STATUS.SCHEDULED,
      index: true,
    },
    remarks: {
      type: String,
      trim: true,
    },
    proofImages: [
      {
        type: String,
        trim: true,
      },
    ],
    digitalSignatureUrl: {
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

// Indexes
collectionRecordSchema.index({ collectionDate: -1 });
collectionRecordSchema.index({ assets: 1 });

const CollectionRecord =
  mongoose.models.CollectionRecord ||
  mongoose.model('CollectionRecord', collectionRecordSchema);

export default CollectionRecord;
