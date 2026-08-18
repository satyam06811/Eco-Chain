import mongoose from 'mongoose';

/**
 * Certificate Schema
 * Official Digital Certificate of Recycling generated through E-WasteTrack.
 */
const certificateSchema = new mongoose.Schema(
  {
    certificateNumber: {
      type: String,
      required: [true, 'Certificate Number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      required: [true, 'Target Asset reference is required'],
      index: true,
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization reference is required'],
      index: true,
    },
    recycler: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recycler',
      required: [true, 'Issuing Recycler facility reference is required'],
      index: true,
    },
    recyclerCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recycler',
      index: true,
    },
    recyclingRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecyclingRequest',
      required: [true, 'Recycling Request reference is required'],
      index: true,
    },
    recyclingRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecyclingRecord',
      required: [true, 'Recycling Record reference is required for Phase 5 traceability'],
      index: true,
    },
    certificateDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    statement: {
      type: String,
      trim: true,
    },
    digitalSignature: {
      type: String,
      trim: true,
    },
    signatureTimestamp: {
      type: Date,
      default: Date.now,
    },
    signingAlgorithm: {
      type: String,
      default: 'HMAC-SHA256',
    },
    authorizedBy: {
      type: String,
      trim: true,
    },
    certificateUrl: {
      type: String,
      required: [true, 'Certificate document file/URL is required'],
    },
    certificateFileType: {
      type: String,
      enum: ['PDF', 'JPG', 'JPEG', 'PNG'],
      default: 'PDF',
    },
    certificateStatus: {
      type: String,
      enum: ['ACTIVE', 'REVOKED'],
      default: 'ACTIVE',
      index: true,
    },
    qrCode: {
      type: String,
    },
    verificationUrl: {
      type: String,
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

certificateSchema.index({ certificateDate: -1 });
certificateSchema.index({ organization: 1, createdAt: -1 });
certificateSchema.index({ recycler: 1, createdAt: -1 });

const Certificate =
  mongoose.models.Certificate ||
  mongoose.model('Certificate', certificateSchema);

export default Certificate;
