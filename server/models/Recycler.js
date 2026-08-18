import mongoose from 'mongoose';
import {
  RECYCLER_VERIFICATION_STATUS_VALUES,
  RECYCLER_VERIFICATION_STATUS,
  ASSET_TYPE_VALUES,
} from './enums.js';

/**
 * Recycler Schema
 * Represents authorized & verified e-waste recycling facility registries.
 */
const recyclerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    recyclerId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      index: true,
    },
    licenseNumber: {
      type: String,
      required: [true, 'Registration/CPCB License number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    contactPerson: {
      type: String,
      required: [true, 'Contact person name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Physical address is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: {
        values: RECYCLER_VERIFICATION_STATUS_VALUES,
        message: 'Invalid verification status: {VALUE}. Must be PENDING, VERIFIED, SUSPENDED, or REJECTED',
      },
      default: RECYCLER_VERIFICATION_STATUS.PENDING,
      index: true,
    },
    verificationDate: {
      type: Date,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Admin who verified or updated status
    },
    documents: [
      {
        name: { type: String, trim: true },
        url: { type: String, trim: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    remarks: {
      type: String,
      trim: true,
    },

    /**
     * Phase 3 fields — Recycler discovery & selection.
     */
    // Which asset types this recycler accepts (e-waste categories)
    acceptedCategories: {
      type: [String],
      enum: {
        values: ASSET_TYPE_VALUES,
        message: 'Invalid asset category: {VALUE}',
      },
      default: [],
    },

    // Whether the facility is currently accepting new recycling requests
    serviceAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual alias for verifiedAt
recyclerSchema.virtual('verifiedAt').get(function () {
  return this.verificationDate;
});

const Recycler = mongoose.models.Recycler || mongoose.model('Recycler', recyclerSchema);

export default Recycler;
