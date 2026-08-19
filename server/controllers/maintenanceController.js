import Asset from '../models/Asset.js';
import AuditLog from '../models/AuditLog.js';
import MaintenanceRequest, {
  MAINTENANCE_REQUEST_STATUS,
  MAINTENANCE_PRIORITY,
  MAINTENANCE_DECISION,
} from '../models/MaintenanceRequest.js';
import {
  ASSET_STATUS,
  AUDIT_ACTION,
  ASSET_CONDITION,
} from '../models/enums.js';

// ─── ID Generator ───────────────────────────────────────────────────────────

const generateMaintenanceRequestId = async () => {
  const year = new Date().getFullYear();
  const count = await MaintenanceRequest.countDocuments();
  let nextNum = count + 1;
  let candidateId = `MNT-${year}-${String(nextNum).padStart(4, '0')}`;

  while (await MaintenanceRequest.exists({ requestId: candidateId })) {
    nextNum++;
    candidateId = `MNT-${year}-${String(nextNum).padStart(4, '0')}`;
  }

  return candidateId;
};

// ─── Helper: resolve asset by Mongo _id or assetId string ────────────────────

const resolveAsset = async (id) => {
  if (id.match(/^[0-9a-fA-F]{24}$/)) {
    return Asset.findById(id);
  }
  return Asset.findOne({ assetId: id.toUpperCase() });
};

// ─── Helper: org-scope check ─────────────────────────────────────────────────

/**
 * Returns true if the user's organization matches the asset/request org.
 * ADMIN users are still org-scoped — they can only act within their own org.
 */
const isSameOrg = (userOrg, resourceOrg) => {
  if (!userOrg || !resourceOrg) return false;
  return userOrg.toString() === resourceOrg.toString();
};

// ─── 1. reportProblem ────────────────────────────────────────────────────────

/**
 * @desc    Organization Admin reports a problem with an ACTIVE asset.
 *          Asset transitions: ACTIVE → MAINTENANCE_PENDING
 *          A new MaintenanceRequest is created and linked to the asset.
 * @route   POST /api/maintenance/report/:assetId
 * @access  Private — ADMIN only
 */
export const reportProblem = async (req, res) => {
  try {
    const { assetId } = req.params;
    const { problemDescription, priority } = req.body;

    if (!problemDescription?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Problem description is required',
      });
    }

    const asset = await resolveAsset(assetId);
    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }

    // Org scope check
    if (!isSameOrg(req.user.organization, asset.organization)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Asset does not belong to your organization',
      });
    }

    if (asset.status !== ASSET_STATUS.ACTIVE) {
      return res.status(400).json({
        success: false,
        message: `Cannot report problem: Asset '${asset.assetId}' is currently '${asset.status}'. Only ACTIVE assets can have problems reported.`,
      });
    }

    if (!asset.canTransitionTo(ASSET_STATUS.MAINTENANCE_PENDING)) {
      return res.status(400).json({
        success: false,
        message: `Invalid state transition from ${asset.status} to MAINTENANCE_PENDING`,
      });
    }

    const formattedPriority = priority?.toUpperCase();
    const validPriority = Object.values(MAINTENANCE_PRIORITY).includes(formattedPriority)
      ? formattedPriority
      : MAINTENANCE_PRIORITY.MEDIUM;

    const requestId = await generateMaintenanceRequestId();

    // Create MaintenanceRequest
    const request = await MaintenanceRequest.create({
      requestId,
      asset: asset._id,
      organization: asset.organization || req.user.organization,
      problemDescription: problemDescription.trim(),
      priority: validPriority,
      reportedBy: req.user._id,
      reportedAt: new Date(),
      status: MAINTENANCE_REQUEST_STATUS.PENDING,
    });

    // Update Asset
    const prevStatus = asset.status;
    asset.status = ASSET_STATUS.MAINTENANCE_PENDING;
    asset.condition = ASSET_CONDITION.DEFECTIVE;
    asset.maintenanceDetails = {
      currentRequest: request._id,
      problemDescription: problemDescription.trim(),
      problemReportedAt: new Date(),
      problemReportedBy: req.user._id,
    };
    await asset.save();

    // Audit log
    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.PROBLEM_REPORTED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: prevStatus,
      newStatus: ASSET_STATUS.MAINTENANCE_PENDING,
      remarks: `Problem reported: ${problemDescription.trim()}`,
      metadata: {
        requestId,
        priority: validPriority,
        problemDescription: problemDescription.trim(),
      },
    });

    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.MAINTENANCE_REQUEST_CREATED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      remarks: `Maintenance request ${requestId} created`,
      metadata: { requestId, priority: validPriority },
    });

    return res.status(201).json({
      success: true,
      message: `Problem reported for asset '${asset.assetId}'. Maintenance request ${requestId} created.`,
      request,
      asset,
    });
  } catch (error) {
    console.error('[Report Problem Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ─── 2. getMaintenanceRequests ───────────────────────────────────────────────

/**
 * @desc    Get all maintenance requests for the user's organization.
 *          Maintenance Staff see their org's requests.
 *          Admin sees their org's requests.
 * @route   GET /api/maintenance
 * @access  Private — ADMIN + MAINTENANCE
 */
export const getMaintenanceRequests = async (req, res) => {
  try {
    const { status, priority, page = 1, limit = 50 } = req.query;

    const query = {};

    // Org scoping
    if (req.user.organization) {
      query.organization = req.user.organization;
    }

    if (status && status !== 'ALL') {
      query.status = status.toUpperCase();
    }
    if (priority && priority !== 'ALL') {
      query.priority = priority.toUpperCase();
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const total = await MaintenanceRequest.countDocuments(query);
    const requests = await MaintenanceRequest.find(query)
      .populate('asset', 'assetId name type department location condition status brand model serialNumber')
      .populate('reportedBy', 'name email role department')
      .populate('assignedTo', 'name email role')
      .sort({ reportedAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      count: requests.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      requests,
    });
  } catch (error) {
    console.error('[Get Maintenance Requests Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ─── 3. getMaintenanceRequestById ───────────────────────────────────────────

/**
 * @desc    Get a single maintenance request by ID.
 * @route   GET /api/maintenance/:id
 * @access  Private — ADMIN + MAINTENANCE
 */
export const getMaintenanceRequestById = async (req, res) => {
  try {
    const { id } = req.params;

    let request;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      request = await MaintenanceRequest.findById(id);
    } else {
      request = await MaintenanceRequest.findOne({ requestId: id.toUpperCase() });
    }

    if (!request) {
      return res.status(404).json({ success: false, message: 'Maintenance request not found' });
    }

    // Org scope check
    if (!isSameOrg(req.user.organization, request.organization)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: This maintenance request belongs to another organization',
      });
    }

    await request.populate('asset');
    await request.populate('reportedBy', 'name email role department');
    await request.populate('assignedTo', 'name email role');
    await request.populate('retirementApprovedBy', 'name email role');

    // Fetch related audit logs for this asset
    const auditLogs = await AuditLog.find({ asset: request.asset?._id })
      .populate('performedBy', 'name email role')
      .sort({ timestamp: -1 })
      .limit(20);

    return res.status(200).json({
      success: true,
      request,
      auditLogs,
    });
  } catch (error) {
    console.error('[Get Maintenance Request By ID Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ─── 4. startInspection ─────────────────────────────────────────────────────

/**
 * @desc    Maintenance Staff starts inspection of an asset.
 *          Asset: MAINTENANCE_PENDING → UNDER_INSPECTION
 *          Request: PENDING → UNDER_INSPECTION
 * @route   POST /api/maintenance/:id/start
 * @access  Private — MAINTENANCE only
 */
export const startInspection = async (req, res) => {
  try {
    const { id } = req.params;

    const request = await MaintenanceRequest.findById(id).populate('asset');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Maintenance request not found' });
    }

    if (!isSameOrg(req.user.organization, request.organization)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: This request belongs to another organization',
      });
    }

    if (request.status !== MAINTENANCE_REQUEST_STATUS.PENDING) {
      return res.status(400).json({
        success: false,
        message: `Cannot start inspection: Request is already in '${request.status}' status.`,
      });
    }

    const asset = request.asset;
    if (!asset || !asset.canTransitionTo(ASSET_STATUS.UNDER_INSPECTION)) {
      return res.status(400).json({
        success: false,
        message: `Asset '${asset?.assetId}' cannot transition from '${asset?.status}' to UNDER_INSPECTION.`,
      });
    }

    // Update request
    request.status = MAINTENANCE_REQUEST_STATUS.UNDER_INSPECTION;
    request.assignedTo = req.user._id;
    request.inspectionStartedAt = new Date();
    await request.save();

    // Update asset
    const prevStatus = asset.status;
    asset.status = ASSET_STATUS.UNDER_INSPECTION;
    await asset.save();

    // Audit log
    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.INSPECTION_STARTED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: prevStatus,
      newStatus: ASSET_STATUS.UNDER_INSPECTION,
      remarks: `Maintenance inspection started by ${req.user.name}`,
      metadata: { requestId: request.requestId },
    });

    return res.status(200).json({
      success: true,
      message: `Inspection started for asset '${asset.assetId}'.`,
      request,
    });
  } catch (error) {
    console.error('[Start Inspection Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ─── 5. submitInspection ────────────────────────────────────────────────────

/**
 * @desc    Maintenance Staff submits inspection results and makes decision.
 *          Decision = REPAIR:
 *            Asset: UNDER_INSPECTION → REPAIR_IN_PROGRESS
 *            Request: UNDER_INSPECTION → REPAIR_IN_PROGRESS
 *          Decision = RECYCLE:
 *            Asset: UNDER_INSPECTION → RECYCLE_RECOMMENDED
 *            Request: UNDER_INSPECTION → RECYCLE_RECOMMENDED
 * @route   POST /api/maintenance/:id/inspect
 * @access  Private — MAINTENANCE only
 */
export const submitInspection = async (req, res) => {
  try {
    const { id } = req.params;
    const { inspectionCondition, diagnosisRemarks, decision, recycleRemarks, repairDetails } = req.body;

    if (!decision || !['REPAIR', 'RECYCLE'].includes(decision.toUpperCase())) {
      return res.status(400).json({
        success: false,
        message: 'Decision is required and must be REPAIR or RECYCLE',
      });
    }
    if (!diagnosisRemarks?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Diagnosis remarks are required',
      });
    }

    const request = await MaintenanceRequest.findById(id).populate('asset');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Maintenance request not found' });
    }

    if (!isSameOrg(req.user.organization, request.organization)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: This request belongs to another organization',
      });
    }

    if (
      request.status !== MAINTENANCE_REQUEST_STATUS.UNDER_INSPECTION &&
      request.status !== MAINTENANCE_REQUEST_STATUS.RETURNED_FOR_REVIEW
    ) {
      return res.status(400).json({
        success: false,
        message: `Cannot submit inspection: Request is in '${request.status}' status. Must be UNDER_INSPECTION or RETURNED_FOR_REVIEW.`,
      });
    }

    const asset = request.asset;
    const formattedDecision = decision.toUpperCase();

    // Determine new statuses based on decision
    const newAssetStatus = formattedDecision === 'REPAIR'
      ? ASSET_STATUS.REPAIR_IN_PROGRESS
      : ASSET_STATUS.RECYCLE_RECOMMENDED;

    const newRequestStatus = formattedDecision === 'REPAIR'
      ? MAINTENANCE_REQUEST_STATUS.REPAIR_IN_PROGRESS
      : MAINTENANCE_REQUEST_STATUS.RECYCLE_RECOMMENDED;

    if (!asset.canTransitionTo(newAssetStatus)) {
      return res.status(400).json({
        success: false,
        message: `Asset '${asset.assetId}' cannot transition from '${asset.status}' to ${newAssetStatus}.`,
      });
    }

    // Update request
    request.status = newRequestStatus;
    request.inspectionCompletedAt = new Date();
    request.inspectionCondition = inspectionCondition?.trim() || '';
    request.diagnosisRemarks = diagnosisRemarks.trim();
    request.decision = formattedDecision;
    if (formattedDecision === 'REPAIR' && repairDetails?.trim()) {
      request.repairDetails = repairDetails.trim();
    }
    if (formattedDecision === 'RECYCLE' && recycleRemarks?.trim()) {
      request.recycleRemarks = recycleRemarks.trim();
    }
    if (formattedDecision === 'REPAIR') {
      request.repairStartedAt = new Date();
    }
    await request.save();

    // Update asset
    const prevStatus = asset.status;
    asset.status = newAssetStatus;
    await asset.save();

    // Audit log
    const auditAction = formattedDecision === 'REPAIR'
      ? AUDIT_ACTION.REPAIR_RECOMMENDED
      : AUDIT_ACTION.RECYCLE_RECOMMENDED_ACTION;

    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.INSPECTION_COMPLETED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: prevStatus,
      newStatus: newAssetStatus,
      remarks: `Inspection completed. Decision: ${formattedDecision}. ${diagnosisRemarks.trim()}`,
      metadata: {
        requestId: request.requestId,
        decision: formattedDecision,
        inspectionCondition: inspectionCondition?.trim() || '',
        diagnosisRemarks: diagnosisRemarks.trim(),
      },
    });

    await AuditLog.create({
      asset: asset._id,
      action: auditAction,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      remarks: formattedDecision === 'REPAIR'
        ? `Repair recommended by maintenance staff`
        : `Recycling recommended by maintenance staff: ${recycleRemarks?.trim() || ''}`,
      metadata: { requestId: request.requestId },
    });

    return res.status(200).json({
      success: true,
      message: `Inspection submitted. Decision: ${formattedDecision}. Asset is now '${newAssetStatus}'.`,
      request,
      asset,
    });
  } catch (error) {
    console.error('[Submit Inspection Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ─── 6. completeRepair ───────────────────────────────────────────────────────

/**
 * @desc    Maintenance Staff marks repair as complete.
 *          Asset: REPAIR_IN_PROGRESS → REPAIRED → ACTIVE
 *          Request: REPAIR_IN_PROGRESS → REPAIRED → CLOSED
 * @route   POST /api/maintenance/:id/repair/complete
 * @access  Private — MAINTENANCE only
 */
export const completeRepair = async (req, res) => {
  try {
    const { id } = req.params;
    const { repairDetails, repairCompletedDate } = req.body;

    const request = await MaintenanceRequest.findById(id).populate('asset');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Maintenance request not found' });
    }

    if (!isSameOrg(req.user.organization, request.organization)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: This request belongs to another organization',
      });
    }

    if (request.status !== MAINTENANCE_REQUEST_STATUS.REPAIR_IN_PROGRESS) {
      return res.status(400).json({
        success: false,
        message: `Cannot complete repair: Request is in '${request.status}' status. Must be REPAIR_IN_PROGRESS.`,
      });
    }

    const asset = request.asset;

    // Asset goes REPAIR_IN_PROGRESS → REPAIRED → ACTIVE (two transitions)
    if (!asset.canTransitionTo(ASSET_STATUS.REPAIRED)) {
      return res.status(400).json({
        success: false,
        message: `Asset '${asset.assetId}' cannot transition from '${asset.status}' to REPAIRED.`,
      });
    }

    const parsedDate = repairCompletedDate ? new Date(repairCompletedDate) : new Date();

    // Update request
    request.status = MAINTENANCE_REQUEST_STATUS.REPAIRED;
    request.repairCompletedAt = parsedDate;
    if (repairDetails?.trim()) {
      request.repairDetails = repairDetails.trim();
    }
    request.closedAt = parsedDate;
    await request.save();

    // Update asset: REPAIR_IN_PROGRESS → REPAIRED → ACTIVE
    const prevStatus = asset.status;

    // First: mark as REPAIRED
    asset.status = ASSET_STATUS.REPAIRED;
    await asset.save();

    // Then: return to ACTIVE
    asset.status = ASSET_STATUS.ACTIVE;
    asset.condition = ASSET_CONDITION.WORKING;
    asset.maintenanceDetails = {
      currentRequest: null,
      problemDescription: asset.maintenanceDetails?.problemDescription || '',
      problemReportedAt: asset.maintenanceDetails?.problemReportedAt,
      problemReportedBy: asset.maintenanceDetails?.problemReportedBy,
    };
    await asset.save();

    // Audit log: Repair completed
    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.REPAIR_COMPLETED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: prevStatus,
      newStatus: ASSET_STATUS.ACTIVE,
      remarks: `Repair completed. Asset returned to active service. ${repairDetails?.trim() || ''}`,
      metadata: {
        requestId: request.requestId,
        repairCompletedAt: parsedDate,
        repairDetails: repairDetails?.trim() || '',
      },
    });

    // Close the request
    request.status = MAINTENANCE_REQUEST_STATUS.CLOSED;
    await request.save();

    return res.status(200).json({
      success: true,
      message: `Repair completed for asset '${asset.assetId}'. Asset returned to ACTIVE service.`,
      request,
      asset,
    });
  } catch (error) {
    console.error('[Complete Repair Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ─── 7. approveRetirement ───────────────────────────────────────────────────

/**
 * @desc    Organization Admin reviews RECYCLE_RECOMMENDED and approves retirement.
 *          Asset: RECYCLE_RECOMMENDED → RETIREMENT_PENDING → RETIRED
 *          Request: RECYCLE_RECOMMENDED → RETIREMENT_APPROVED → CLOSED
 * @route   POST /api/maintenance/:id/retire/approve
 * @access  Private — ADMIN only
 */
export const approveRetirement = async (req, res) => {
  try {
    const { id } = req.params;
    const { retirementRemarks } = req.body;

    const request = await MaintenanceRequest.findById(id).populate('asset');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Maintenance request not found' });
    }

    if (!isSameOrg(req.user.organization, request.organization)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: This request belongs to another organization',
      });
    }

    if (request.status !== MAINTENANCE_REQUEST_STATUS.RECYCLE_RECOMMENDED) {
      return res.status(400).json({
        success: false,
        message: `Cannot approve retirement: Request is in '${request.status}' status. Must be RECYCLE_RECOMMENDED.`,
      });
    }

    const asset = request.asset;

    // Validate: RECYCLE_RECOMMENDED → RETIREMENT_PENDING
    if (!asset.canTransitionTo(ASSET_STATUS.RETIREMENT_PENDING)) {
      return res.status(400).json({
        success: false,
        message: `Asset '${asset.assetId}' cannot transition from '${asset.status}' to RETIREMENT_PENDING.`,
      });
    }

    const now = new Date();

    // Update request
    request.status = MAINTENANCE_REQUEST_STATUS.RETIREMENT_APPROVED;
    request.retirementApprovedAt = now;
    request.retirementApprovedBy = req.user._id;
    request.retirementRemarks = retirementRemarks?.trim() || '';
    request.closedAt = now;
    await request.save();

    // Asset: RECYCLE_RECOMMENDED → RETIREMENT_PENDING → RETIRED
    const prevStatus = asset.status;

    asset.status = ASSET_STATUS.RETIREMENT_PENDING;
    await asset.save();

    asset.status = ASSET_STATUS.RETIRED;
    asset.retirementDetails = {
      retiredAt: now,
      retiredBy: req.user._id,
      reason: `Recycling recommended by maintenance: ${request.recycleRemarks || ''}`,
      remarks: retirementRemarks?.trim() || '',
    };
    asset.maintenanceDetails = {
      currentRequest: null,
      problemDescription: asset.maintenanceDetails?.problemDescription || '',
      problemReportedAt: asset.maintenanceDetails?.problemReportedAt,
      problemReportedBy: asset.maintenanceDetails?.problemReportedBy,
    };
    await asset.save();

    // Close the request
    request.status = MAINTENANCE_REQUEST_STATUS.CLOSED;
    await request.save();

    // Audit log
    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.RETIREMENT_APPROVED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: prevStatus,
      newStatus: ASSET_STATUS.RETIRED,
      remarks: `Organization Admin approved retirement. Asset is now RETIRED and ready for Phase 3 recycling workflow. ${retirementRemarks?.trim() || ''}`,
      metadata: {
        requestId: request.requestId,
        recycleRecommendation: request.recycleRemarks || '',
        approvedAt: now,
        retirementRemarks: retirementRemarks?.trim() || '',
      },
    });

    return res.status(200).json({
      success: true,
      message: `Asset '${asset.assetId}' retired and ready for Phase 3 recycling workflow.`,
      request,
      asset,
    });
  } catch (error) {
    console.error('[Approve Retirement Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ─── 8. returnForReview ───────────────────────────────────────────────────

/**
 * @desc    Organization Admin reviews RECYCLE_RECOMMENDED and returns it for maintenance review.
 *          Asset: RECYCLE_RECOMMENDED → UNDER_INSPECTION
 *          Request: RECYCLE_RECOMMENDED → RETURNED_FOR_REVIEW
 * @route   POST /api/maintenance/:id/retire/return-review
 * @access  Private — ORGANIZATION_ADMIN only
 */
export const returnForReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { reviewRemarks } = req.body;

    const request = await MaintenanceRequest.findById(id).populate('asset');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Maintenance request not found' });
    }

    if (!isSameOrg(req.user.organization, request.organization)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: This request belongs to another organization',
      });
    }

    if (request.status !== MAINTENANCE_REQUEST_STATUS.RECYCLE_RECOMMENDED) {
      return res.status(400).json({
        success: false,
        message: `Cannot return request for review: Request is in '${request.status}' status. Must be RECYCLE_RECOMMENDED.`,
      });
    }

    const asset = request.asset;
    if (!asset.canTransitionTo(ASSET_STATUS.UNDER_INSPECTION)) {
      return res.status(400).json({
        success: false,
        message: `Asset '${asset.assetId}' cannot transition from '${asset.status}' to UNDER_INSPECTION.`,
      });
    }

    const now = new Date();
    const prevStatus = asset.status;

    // Update request
    request.status = MAINTENANCE_REQUEST_STATUS.RETURNED_FOR_REVIEW;
    request.reviewRemarks = reviewRemarks?.trim() || 'Organization requested reconsideration.';
    request.reviewedBy = req.user._id;
    request.reviewedAt = now;
    await request.save();

    // Update asset back to UNDER_INSPECTION
    asset.status = ASSET_STATUS.UNDER_INSPECTION;
    await asset.save();

    // Audit log
    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.RECYCLE_RETURNED_FOR_REVIEW,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: prevStatus,
      newStatus: ASSET_STATUS.UNDER_INSPECTION,
      remarks: `Organization Admin returned recycling recommendation for review: ${reviewRemarks?.trim() || ''}`,
      metadata: {
        requestId: request.requestId,
        reviewRemarks: reviewRemarks?.trim() || '',
      },
    });

    return res.status(200).json({
      success: true,
      message: `Recycling recommendation returned to maintenance team for further review.`,
      request,
      asset,
    });
  } catch (error) {
    console.error('[Return For Review Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ─── 9. backfillOrganization (Migration helper) ───────────────────────────

/**
 * @desc    One-time migration endpoint — backfills `organization` field on existing assets
 *          by copying it from the `createdBy` user's organization field.
 *          Run once after Phase 2 deployment to ensure org scoping works on old data.
 * @route   POST /api/maintenance/admin/backfill-org
 * @access  Private — ADMIN only
 */
export const backfillOrganization = async (req, res) => {
  try {
    const assetsWithoutOrg = await Asset.find({
      $or: [{ organization: null }, { organization: '' }, { organization: { $exists: false } }],
    }).populate('createdBy', 'organization');

    let updated = 0;
    let skipped = 0;

    for (const asset of assetsWithoutOrg) {
      const org = asset.createdBy?.organization;
      if (org) {
        asset.organization = org;
        await asset.save({ validateBeforeSave: false });
        updated++;
      } else {
        skipped++;
      }
    }

    return res.status(200).json({
      success: true,
      message: `Backfill complete. ${updated} assets updated, ${skipped} skipped (no user org found).`,
      updated,
      skipped,
    });
  } catch (error) {
    console.error('[Backfill Organization Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};
