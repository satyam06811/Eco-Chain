import mongoose from 'mongoose';
import RecyclingRequest, { RECYCLING_REQUEST_STATUS } from '../models/RecyclingRequest.js';
import Asset from '../models/Asset.js';
import Recycler from '../models/Recycler.js';
import AuditLog from '../models/AuditLog.js';
import { AUDIT_ACTION, ASSET_STATUS, RECYCLER_VERIFICATION_STATUS } from '../models/enums.js';

/**
 * Helper: resolve the recycler company for the currently authenticated RECYCLER user.
 *
 * Priority:
 *   1. req.user.recyclerCompany (explicit company ref — supports multi-user-per-company, Phase 4+)
 *   2. Recycler.findOne({ user: req.user._id }) (legacy one-to-one fallback)
 *
 * This keeps Phase 3 working today while being forward-compatible with Phase 4
 * where one company may have multiple RECYCLER admin + collector users.
 */
const resolveRecyclerCompany = async (user) => {
  if (user.recyclerCompany) {
    return await Recycler.findById(user.recyclerCompany);
  }
  // Legacy fallback: find by user ref on Recycler document
  return await Recycler.findOne({ user: user._id });
};

/**
 * Generate a unique Recycling Request ID: RR-YYYYMM-XXXX
 */
const generateRequestId = async () => {
  const now = new Date();
  const prefix = `RR-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-`;
  const count = await RecyclingRequest.countDocuments({
    requestId: { $regex: `^${prefix}` },
  });
  return `${prefix}${String(count + 1).padStart(4, '0')}`;
};

// ─── ORGANIZATION ADMIN ENDPOINTS ────────────────────────────────────────────

/**
 * @desc    Create a recycling request for a RETIRED asset
 * @route   POST /api/recycling-requests
 * @access  ADMIN
 *
 * Validations:
 *   1. Asset belongs to req.user.organization
 *   2. Asset status is RETIRED
 *   3. Recycler is VERIFIED
 *   4. Recycler.serviceAvailable is true
 *   5. No existing PENDING request for this asset (duplicate prevention)
 */
export const createRequest = async (req, res) => {
  try {
    const { assetId, recyclerId, notes } = req.body;

    if (!assetId || !recyclerId) {
      return res.status(400).json({
        success: false,
        message: 'assetId and recyclerId are required',
      });
    }

    // 1. Load asset
    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }

    // 2. Org scoping — asset must belong to requester's organization
    const assetOrgId = asset.organization?._id ? asset.organization._id.toString() : asset.organization?.toString();
    const userOrgId = req.user.organization?._id ? req.user.organization._id.toString() : req.user.organization?.toString();

    if (
      assetOrgId &&
      userOrgId &&
      assetOrgId !== userOrgId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Asset does not belong to your organization',
      });
    }

    // 3. Asset must be RETIRED
    if (asset.status !== ASSET_STATUS.RETIRED) {
      return res.status(400).json({
        success: false,
        message: `Recycling requests can only be created for RETIRED assets. Current status: ${asset.status}`,
      });
    }

    // 4. Load recycler
    let recycler = null;
    const rawRecyclerInput = typeof recyclerId === 'object' ? (recyclerId.recyclerId || recyclerId._id) : recyclerId;
    const strRecyclerId = String(rawRecyclerInput);
    if (strRecyclerId.match(/^[0-9a-fA-F]{24}$/)) {
      recycler = await Recycler.findById(strRecyclerId);
    }
    if (!recycler) {
      recycler = await Recycler.findOne({ recyclerId: strRecyclerId.toUpperCase() });
    }
    if (!recycler) {
      return res.status(404).json({ success: false, message: 'Recycler company not found' });
    }

    // 5. Recycler must be VERIFIED
    if (recycler.verificationStatus !== RECYCLER_VERIFICATION_STATUS.VERIFIED) {
      return res.status(400).json({
        success: false,
        message: `Only VERIFIED recyclers may be selected. This recycler is ${recycler.verificationStatus}.`,
      });
    }

    // 6. Recycler must be accepting requests
    if (!recycler.serviceAvailable) {
      return res.status(400).json({
        success: false,
        message: `${recycler.companyName} is not currently accepting new recycling requests.`,
      });
    }

    // 7. Duplicate active request check — one PENDING request per asset at a time
    const existingActive = await RecyclingRequest.findOne({
      asset: asset._id,
      status: RECYCLING_REQUEST_STATUS.PENDING,
    });
    if (existingActive) {
      return res.status(409).json({
        success: false,
        message: `A PENDING recycling request (${existingActive.requestId}) already exists for this asset. Cancel it before creating a new one.`,
        existingRequestId: existingActive.requestId,
      });
    }

    // Create the request
    const requestId = await generateRequestId();
    const newRequest = await RecyclingRequest.create({
      requestId,
      asset: asset._id,
      organization: req.user.organization || asset.organization,
      requestedBy: req.user._id,
      recycler: recycler._id,
      status: RECYCLING_REQUEST_STATUS.PENDING,
      notes: notes?.trim() || '',
    });

    // Audit log — primary Phase 3 event (no separate RECYCLER_SELECTED per user correction)
    await AuditLog.create({
      asset: asset._id,
      recycler: recycler._id,
      action: AUDIT_ACTION.RECYCLING_REQUEST_CREATED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: asset.status,
      newStatus: asset.status, // Asset stays RETIRED
      remarks: `Recycling request ${requestId} created for asset ${asset.assetId} → Recycler: ${recycler.companyName}`,
      metadata: {
        recyclingRequestId: newRequest._id,
        requestId,
        recyclerId: recycler._id,
        recyclerName: recycler.companyName,
        assetId: asset.assetId,
        organization: req.user.organization,
      },
    });

    const populated = await RecyclingRequest.findById(newRequest._id)
      .populate('asset', 'assetId name type brand model status')
      .populate('organization', 'name organizationId')
      .populate('recycler', 'recyclerId companyName licenseNumber city state verificationStatus')
      .populate('requestedBy', 'name email organization');

    return res.status(201).json({
      success: true,
      message: `Recycling request ${requestId} created and sent to ${recycler.companyName}`,
      request: populated,
    });
  } catch (error) {
    console.error('[Create Recycling Request Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error creating recycling request',
    });
  }
};

/**
 * @desc    Get all recycling requests for the current Organization Admin's organization
 * @route   GET /api/recycling-requests
 * @access  ADMIN
 */
export const getOrgRequests = async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const query = { organization: req.user.organization };
    if (status && status !== 'ALL') {
      query.status = status.toUpperCase();
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const total = await RecyclingRequest.countDocuments(query);
    const requests = await RecyclingRequest.find(query)
      .populate('asset', 'assetId name type brand model status department')
      .populate('organization', 'name organizationId')
      .populate('recycler', 'recyclerId companyName licenseNumber city state verificationStatus serviceAvailable')
      .populate('requestedBy', 'name email')
      .populate('decidedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      count: requests.length,
      total,
      page: pageNum,
      requests,
    });
  } catch (error) {
    console.error('[Get Org Requests Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching recycling requests',
    });
  }
};

/**
 * @desc    Get single recycling request by ID
 * @route   GET /api/recycling-requests/:id
 * @access  ADMIN (own org) | RECYCLER (own company)
 */
export const getRequestById = async (req, res) => {
  try {
    const isObjectId = mongoose.Types.ObjectId.isValid(req.params.id);
    const query = isObjectId
      ? { _id: req.params.id }
      : { requestId: req.params.id.toUpperCase() };

    const request = await RecyclingRequest.findOne(query)
      .populate('asset', 'assetId name type brand model status department location condition serialNumber purchaseDate')
      .populate('organization', 'name organizationId')
      .populate('recycler', 'recyclerId companyName licenseNumber city state verificationStatus serviceAvailable acceptedCategories contactPerson email phone')
      .populate('requestedBy', 'name email organization')
      .populate('decidedBy', 'name email')
      .populate('cancelledBy', 'name email');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Recycling request not found' });
    }

    // Authorization check
    if (req.user.role === 'ORGANIZATION_ADMIN') {
      const reqOrgId = request.organization?._id?.toString() || request.organization?.toString();
      const userOrgId = req.user.organization?._id?.toString() || req.user.organization?.toString();
      if (reqOrgId && userOrgId && reqOrgId !== userOrgId) {
        return res.status(403).json({ success: false, message: 'Access denied: not your organization' });
      }
    } else if (req.user.role === 'RECYCLER_ADMIN') {
      const company = await resolveRecyclerCompany(req.user);
      const reqRecyclerId = request.recycler?._id?.toString() || request.recycler?.toString();
      if (!company || company._id.toString() !== reqRecyclerId) {
        return res.status(403).json({ success: false, message: 'Access denied: request is not for your recycler company' });
      }
    }

    return res.status(200).json({ success: true, request });
  } catch (error) {
    console.error('[Get Request By Id Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching request',
    });
  }
};

/**
 * @desc    Cancel a PENDING recycling request (Organization Admin only)
 * @route   DELETE /api/recycling-requests/:id
 * @access  ADMIN
 *
 * Correction #3: Only PENDING → CANCELLED allowed.
 * Asset status remains RETIRED — not changed on cancellation.
 */
export const cancelRequest = async (req, res) => {
  try {
    const { cancellationReason } = req.body;

    const request = await RecyclingRequest.findById(req.params.id)
      .populate('asset', 'assetId name status organization')
      .populate('recycler', 'companyName');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Recycling request not found' });
    }

    // Org scoping
    if (
      request.organization &&
      req.user.organization &&
      request.organization.toString() !== req.user.organization.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Access denied: not your organization' });
    }

    // Only PENDING can be cancelled
    if (request.status !== RECYCLING_REQUEST_STATUS.PENDING) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a ${request.status} request. Only PENDING requests may be cancelled.`,
      });
    }

    request.status = RECYCLING_REQUEST_STATUS.CANCELLED;
    request.cancelledAt = new Date();
    request.cancelledBy = req.user._id;
    request.cancellationReason = cancellationReason?.trim() || '';
    await request.save();

    // Asset status does NOT change — remains RETIRED (correction #1)
    await AuditLog.create({
      asset: request.asset._id,
      recycler: request.recycler._id,
      action: AUDIT_ACTION.RECYCLING_REQUEST_CANCELLED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: request.asset.status,
      newStatus: request.asset.status,
      remarks: `Recycling request ${request.requestId} cancelled by organization. Asset remains RETIRED.`,
      metadata: {
        recyclingRequestId: request._id,
        requestId: request.requestId,
        cancellationReason: cancellationReason?.trim() || '',
      },
    });

    return res.status(200).json({
      success: true,
      message: `Recycling request ${request.requestId} cancelled. Asset remains RETIRED.`,
      request,
    });
  } catch (error) {
    console.error('[Cancel Request Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error cancelling request',
    });
  }
};

// ─── RECYCLER ADMIN ENDPOINTS ─────────────────────────────────────────────────

/**
 * @desc    Get all incoming recycling requests for the RECYCLER user's company
 * @route   GET /api/recycling-requests/recycler/incoming
 * @access  RECYCLER
 *
 * Correction #4: Uses resolveRecyclerCompany() which supports both
 *   req.user.recyclerCompany (multi-user future) and Recycler.findOne({ user })
 */
export const getIncomingRequests = async (req, res) => {
  try {
    const company = await resolveRecyclerCompany(req.user);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'No recycler company linked to your account. Contact the platform admin.',
      });
    }

    const { status, page = 1, limit = 50 } = req.query;
    const query = { recycler: company._id };
    if (status && status !== 'ALL') {
      query.status = status.toUpperCase();
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const total = await RecyclingRequest.countDocuments(query);
    const requests = await RecyclingRequest.find(query)
      .populate('asset', 'assetId name type brand model status department location condition')
      .populate('organization', 'name organizationId')
      .populate('requestedBy', 'name email organization')
      .populate('decidedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const stats = {
      pending: await RecyclingRequest.countDocuments({ recycler: company._id, status: 'PENDING' }),
      accepted: await RecyclingRequest.countDocuments({ recycler: company._id, status: 'ACCEPTED' }),
      rejected: await RecyclingRequest.countDocuments({ recycler: company._id, status: 'REJECTED' }),
      total: await RecyclingRequest.countDocuments({ recycler: company._id }),
    };

    return res.status(200).json({
      success: true,
      company: { _id: company._id, companyName: company.companyName, licenseNumber: company.licenseNumber },
      count: requests.length,
      total,
      page: pageNum,
      stats,
      requests,
    });
  } catch (error) {
    console.error('[Get Incoming Requests Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching incoming requests',
    });
  }
};

/**
 * @desc    Accept a recycling request
 * @route   POST /api/recycling-requests/:id/accept
 * @access  RECYCLER
 *
 * Correction #1: Asset status stays RETIRED — only request.status → ACCEPTED.
 * Phase 4 will handle the collector assignment + COLLECTED transition.
 */
export const acceptRequest = async (req, res) => {
  try {
    const company = await resolveRecyclerCompany(req.user);
    if (!company) {
      return res.status(403).json({
        success: false,
        message: 'No recycler company linked to your account.',
      });
    }

    const request = await RecyclingRequest.findById(req.params.id)
      .populate('asset', 'assetId name type status organization');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Recycling request not found' });
    }

    // Authorization: request must belong to this recycler company
    if (request.recycler.toString() !== company._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: this request is not addressed to your recycler company',
      });
    }

    // Only PENDING can be accepted
    if (request.status !== RECYCLING_REQUEST_STATUS.PENDING) {
      return res.status(400).json({
        success: false,
        message: `Cannot accept a ${request.status} request. Only PENDING requests may be accepted.`,
      });
    }

    // Update request — asset stays RETIRED (correction #1)
    request.status = RECYCLING_REQUEST_STATUS.ACCEPTED;
    request.decidedAt = new Date();
    request.decidedBy = req.user._id;
    await request.save();

    await AuditLog.create({
      asset: request.asset._id,
      recycler: company._id,
      action: AUDIT_ACTION.RECYCLING_REQUEST_ACCEPTED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: request.asset.status,
      newStatus: request.asset.status, // Still RETIRED — Phase 4 handles transition
      remarks: `Recycling request ${request.requestId} ACCEPTED by ${company.companyName}. Asset remains RETIRED pending Phase 4 collector assignment.`,
      metadata: {
        recyclingRequestId: request._id,
        requestId: request.requestId,
        recyclerId: company._id,
        recyclerName: company.companyName,
        assetId: request.asset.assetId,
      },
    });

    const populated = await RecyclingRequest.findById(request._id)
      .populate('asset', 'assetId name type brand model status department')
      .populate('organization', 'name organizationId')
      .populate('recycler', 'companyName licenseNumber city state')
      .populate('requestedBy', 'name email organization')
      .populate('decidedBy', 'name email');

    return res.status(200).json({
      success: true,
      message: `Recycling request ${request.requestId} accepted. Asset remains RETIRED until Phase 4 collector pickup.`,
      request: populated,
    });
  } catch (error) {
    console.error('[Accept Request Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error accepting request',
    });
  }
};

/**
 * @desc    Reject a recycling request (with mandatory reason)
 * @route   POST /api/recycling-requests/:id/reject
 * @access  RECYCLER
 *
 * Asset stays RETIRED on rejection. Organization may create a new request to another recycler.
 */
export const rejectRequest = async (req, res) => {
  try {
    const { rejectionReason } = req.body;

    if (!rejectionReason?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'rejectionReason is required when rejecting a request',
      });
    }

    const company = await resolveRecyclerCompany(req.user);
    if (!company) {
      return res.status(403).json({
        success: false,
        message: 'No recycler company linked to your account.',
      });
    }

    const request = await RecyclingRequest.findById(req.params.id)
      .populate('asset', 'assetId name type status organization');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Recycling request not found' });
    }

    // Authorization
    if (request.recycler.toString() !== company._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: this request is not addressed to your recycler company',
      });
    }

    // Only PENDING can be rejected
    if (request.status !== RECYCLING_REQUEST_STATUS.PENDING) {
      return res.status(400).json({
        success: false,
        message: `Cannot reject a ${request.status} request. Only PENDING requests may be rejected.`,
      });
    }

    request.status = RECYCLING_REQUEST_STATUS.REJECTED;
    request.decidedAt = new Date();
    request.decidedBy = req.user._id;
    request.rejectionReason = rejectionReason.trim();
    await request.save();

    // Asset stays RETIRED — org can select another recycler
    await AuditLog.create({
      asset: request.asset._id,
      recycler: company._id,
      action: AUDIT_ACTION.RECYCLING_REQUEST_REJECTED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: request.asset.status,
      newStatus: request.asset.status,
      remarks: `Recycling request ${request.requestId} REJECTED by ${company.companyName}. Reason: ${rejectionReason.trim()}`,
      metadata: {
        recyclingRequestId: request._id,
        requestId: request.requestId,
        recyclerId: company._id,
        rejectionReason: rejectionReason.trim(),
        assetId: request.asset.assetId,
      },
    });

    const populated = await RecyclingRequest.findById(request._id)
      .populate('asset', 'assetId name type brand model status department')
      .populate('organization', 'name organizationId')
      .populate('recycler', 'recyclerId companyName licenseNumber city state')
      .populate('requestedBy', 'name email organization')
      .populate('decidedBy', 'name email');

    return res.status(200).json({
      success: true,
      message: `Request ${request.requestId} rejected. Organization may select another recycler.`,
      request: populated,
    });
  } catch (error) {
    console.error('[Reject Request Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error rejecting request',
    });
  }
};
