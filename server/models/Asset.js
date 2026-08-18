import mongoose from 'mongoose';
import {
  ASSET_STATUS_VALUES,
  ASSET_CONDITION_VALUES,
  ASSET_TYPE_VALUES,
  ASSET_STATUS,
  ASSET_CONDITION,
  ASSET_TYPE,
} from './enums.js';

/**
 * Asset Schema
 * Represents hardware / IT equipment tracked through the E-Waste Chain-of-Custody lifecycle.
 */
const assetSchema = new mongoose.Schema(
  {
    assetId: {
      type: String,
      required: [true, 'Asset ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Asset name is required'],
      trim: true,
      maxlength: [150, 'Asset name cannot exceed 150 characters'],
    },
    type: {
      type: String,
      required: [true, 'Asset type is required'],
      enum: {
        values: ASSET_TYPE_VALUES,
        message: 'Invalid asset type: {VALUE}',
      },
      default: ASSET_TYPE.LAPTOP,
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      trim: true,
    },
    serialNumber: {
      type: String,
      required: [true, 'Serial number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    purchaseDate: {
      type: Date,
      required: [true, 'Purchase date is required'],
    },
    condition: {
      type: String,
      required: [true, 'Condition is required'],
      enum: {
        values: ASSET_CONDITION_VALUES,
        message: 'Invalid asset condition: {VALUE}',
      },
      default: ASSET_CONDITION.WORKING,
    },
    status: {
      type: String,
      required: [true, 'Asset status is required'],
      enum: {
        values: ASSET_STATUS_VALUES,
        message: 'Invalid asset status: {VALUE}. Must be one of: ' + ASSET_STATUS_VALUES.join(', '),
      },
      default: ASSET_STATUS.ACTIVE,
      index: true,
    },
    qrCode: {
      type: String,
      trim: true,
    },
    qrUrl: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator (User) is required'],
      index: true,
    },
    retirementDetails: {
      retiredAt: { type: Date },
      retiredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reason: { type: String, trim: true },
      remarks: { type: String, trim: true },
    },
    /**
     * organization — used for multi-tenancy asset scoping.
     * Populated from req.user.organization at asset creation time.
     * Existing assets are backfilled via POST /api/maintenance/admin/backfill-org.
     */
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      index: true,
    },
    /**
     * maintenanceDetails — Phase 2 embedded maintenance tracking.
     * Tracks the current active maintenance request and the original problem report.
     */
    maintenanceDetails: {
      currentRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceRequest' },
      problemDescription: { type: String, trim: true },
      problemReportedAt: { type: Date },
      problemReportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    collectionDetails: {
      collectedAt: { type: Date },
      collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      collectionRecord: { type: mongoose.Schema.Types.ObjectId, ref: 'CollectionRecord' },
      collectionId: { type: String, trim: true },
      storageLocation: { type: String, trim: true },
      conditionAtCollection: { type: String, trim: true },
      remarks: { type: String, trim: true },
    },
    handoverDetails: {
      handoverDate: { type: Date },
      recycler: { type: mongoose.Schema.Types.ObjectId, ref: 'Recycler' },
      handedOverBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      receivedByName: { type: String, trim: true },
      proofFile: { type: String },
      proofFileType: { type: String, trim: true },
      remarks: { type: String, trim: true },
    },
    receiptDetails: {
      receivedAt: { type: Date },
      receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      recycler: { type: mongoose.Schema.Types.ObjectId, ref: 'Recycler' },
      remarks: { type: String, trim: true },
    },
    recyclingDetails: {
      recycledAt: { type: Date },
      recycledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      recyclingMethod: { type: String, trim: true },
      materialCategory: { type: String, trim: true },
      outcome: { type: String, trim: true },
      remarks: { type: String, trim: true },
    },
    certificateDetails: {
      certificate: { type: mongoose.Schema.Types.ObjectId, ref: 'Certificate' },
      certificateNumber: { type: String, trim: true },
      certificateDate: { type: Date },
      certificateUrl: { type: String },
      certificateFileType: { type: String, trim: true },
      issuedAt: { type: Date },
      uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      remarks: { type: String, trim: true },
    },
  },
  {
    timestamps: true, // Auto-generates createdAt and updatedAt fields
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound and Search Indexes
assetSchema.index({ status: 1, department: 1 });
assetSchema.index({ status: 1, type: 1 });
assetSchema.index(
  { name: 'text', brand: 'text', model: 'text', serialNumber: 'text', assetId: 'text' },
  { name: 'AssetSearchIndex' }
);

// Schema Methods / Helpers for Phase 2 Workflow Validation
assetSchema.methods.canTransitionTo = function (nextStatus) {
  /**
   * Valid Asset Status Transitions — Phase 1 + Phase 2
   *
   * Phase 2 Maintenance Workflow:
   *   ACTIVE → MAINTENANCE_PENDING (problem reported by org admin)
   *   MAINTENANCE_PENDING → UNDER_INSPECTION (maintenance staff starts inspection)
   *   UNDER_INSPECTION → REPAIR_IN_PROGRESS (maintenance decides: REPAIR)
   *   UNDER_INSPECTION → RECYCLE_RECOMMENDED (maintenance decides: RECYCLE)
   *   REPAIR_IN_PROGRESS → REPAIRED (maintenance completes repair)
   *   REPAIRED → ACTIVE (asset returns to service)
   *   RECYCLE_RECOMMENDED → RETIREMENT_PENDING (organization approves retirement)
   *   RECYCLE_RECOMMENDED → UNDER_INSPECTION (organization returns for review)
   *   RETIREMENT_PENDING → RETIRED (organization approved retirement finalized)
   *
   * Phase 3+ Chain-of-Custody:
   *   RETIRED → COLLECTED → HANDED_OVER → RECEIVED → RECYCLED → CERTIFIED
   *
   * NOTE: ACTIVE → RETIRED direct path is intentionally removed.
   * Assets MUST go through the maintenance workflow before retirement.
   */
  const validTransitions = {
    [ASSET_STATUS.ACTIVE]: [ASSET_STATUS.MAINTENANCE_PENDING],
    [ASSET_STATUS.MAINTENANCE_PENDING]: [ASSET_STATUS.UNDER_INSPECTION],
    [ASSET_STATUS.UNDER_INSPECTION]: [ASSET_STATUS.REPAIR_IN_PROGRESS, ASSET_STATUS.RECYCLE_RECOMMENDED],
    [ASSET_STATUS.REPAIR_IN_PROGRESS]: [ASSET_STATUS.REPAIRED],
    [ASSET_STATUS.REPAIRED]: [ASSET_STATUS.ACTIVE],
    [ASSET_STATUS.RECYCLE_RECOMMENDED]: [ASSET_STATUS.RETIREMENT_PENDING, ASSET_STATUS.UNDER_INSPECTION],
    [ASSET_STATUS.RETIREMENT_PENDING]: [ASSET_STATUS.RETIRED],
    [ASSET_STATUS.RETIRED]: [ASSET_STATUS.COLLECTED],
    [ASSET_STATUS.COLLECTED]: [ASSET_STATUS.HANDED_OVER],
    [ASSET_STATUS.HANDED_OVER]: [ASSET_STATUS.RECEIVED],
    [ASSET_STATUS.RECEIVED]: [ASSET_STATUS.RECYCLED],
    [ASSET_STATUS.RECYCLED]: [ASSET_STATUS.CERTIFIED],
    [ASSET_STATUS.CERTIFIED]: [], // Terminal state
  };

  return validTransitions[this.status]?.includes(nextStatus) ?? false;
};

const Asset = mongoose.models.Asset || mongoose.model('Asset', assetSchema);

export default Asset;
