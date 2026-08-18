/**
 * handoverController.js — Phase 4
 *
 * Implements the Collector Assignment & Physical Pickup/Transport/Delivery workflow.
 *
 * Actors:
 *   RECYCLER (Recycler Admin) — assigns collector, schedules pickup, views company assignments
 *   COLLECTOR                 — acknowledges, starts pickup, confirms collection/transit/delivery
 *   ADMIN (org)               — read-only visibility via asset details (not this controller)
 *
 * Asset status transitions (only 2 in Phase 4):
 *   confirmCollection → Asset.status = COLLECTED
 *   confirmDelivery   → Asset.status = HANDED_OVER
 *
 * IN_TRANSIT is tracked only on CollectorAssignment.status, NOT on Asset.status.
 *
 * Phase 4 boundary:
 *   Phase 4 ends at DELIVERED / HANDED_OVER.
 *   Asset must NOT become RECYCLED or CERTIFIED in this phase.
 */

import CollectorAssignment from '../models/CollectorAssignment.js';
import RecyclingRequest, { RECYCLING_REQUEST_STATUS } from '../models/RecyclingRequest.js';
import Asset from '../models/Asset.js';
import User from '../models/User.js';
import Recycler from '../models/Recycler.js';
import AuditLog from '../models/AuditLog.js';
import {
  ASSIGNMENT_STATUS,
  ASSET_STATUS,
  AUDIT_ACTION,
  USER_ROLE,
  USER_STATUS,
} from '../models/enums.js';
import { emitRealtimeEvent } from '../utils/realtime.js';

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Generate a unique assignment ID: ASSIGN-YYYY-XXXX
 */
const generateAssignmentId = async () => {
  const year = new Date().getFullYear();
  const prefix = `ASSIGN-${year}-`;
  const count = await CollectorAssignment.countDocuments({
    assignmentId: { $regex: `^${prefix}` },
  });
  let n = count + 1;
  let id = `${prefix}${String(n).padStart(4, '0')}`;
  while (await CollectorAssignment.exists({ assignmentId: id })) {
    n++;
    id = `${prefix}${String(n).padStart(4, '0')}`;
  }
  return id;
};

/**
 * Resolve the Recycler Company for the currently authenticated RECYCLER user.
 * Priority: user.recyclerCompany ref → Recycler.findOne({ user })
 */
const resolveRecyclerCompany = async (user) => {
  if (user.recyclerCompany) {
    return Recycler.findById(user.recyclerCompany);
  }
  return Recycler.findOne({ user: user._id });
};

// ── RECYCLER ADMIN: Assign Collector ────────────────────────────────────────

/**
 * @desc    Assign a collector to an ACCEPTED recycling request
 * @route   POST /api/handover/:requestId/assign
 * @access  RECYCLER
 *
 * Validations:
 *   1. Request is ACCEPTED and belongs to this recycler company
 *   2. No existing active (non-DELIVERED) assignment for this asset
 *   3. Collector belongs to the same recycler company
 *   4. Collector account is ACTIVE
 */
export const assignCollector = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { collectorId, scheduledPickupAt, pickupLocation, notes } = req.body;

    if (!collectorId) {
      return res.status(400).json({ success: false, message: 'collectorId is required' });
    }

    // Resolve Recycler Company
    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({ success: false, message: 'You are not associated with a Recycler Company' });
    }

    // Load request
    const request = await RecyclingRequest.findById(requestId).populate('asset');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Recycling request not found' });
    }

    // Request must belong to this recycler company
    if (String(request.recycler) !== String(recyclerCompany._id)) {
      return res.status(403).json({ success: false, message: 'This request does not belong to your recycler company' });
    }

    // Request must be ACCEPTED
    if (request.status !== RECYCLING_REQUEST_STATUS.ACCEPTED) {
      return res.status(400).json({
        success: false,
        message: `Request must be ACCEPTED to assign a collector. Current status: ${request.status}`,
      });
    }

    // Check no active assignment already exists for this asset
    const existingActive = await CollectorAssignment.findOne({
      asset: request.asset._id,
      status: { $nin: [ASSIGNMENT_STATUS.DELIVERED] },
    });
    if (existingActive) {
      return res.status(400).json({
        success: false,
        message: `An active assignment already exists for this asset (${existingActive.assignmentId}). Cancel or complete it first.`,
      });
    }

    // Load collector
    const collector = await User.findById(collectorId);
    if (!collector) {
      return res.status(404).json({ success: false, message: 'Collector user not found' });
    }

    // Collector must have RECYCLER_STAFF role
    if (collector.role !== USER_ROLE.RECYCLER_STAFF) {
      return res.status(400).json({
        success: false,
        message: `User '${collector.name}' has role '${collector.role}'. Only RECYCLER_STAFF users can be assigned.`,
      });
    }

    // Collector must be ACTIVE
    if (collector.status !== USER_STATUS.ACTIVE) {
      return res.status(400).json({
        success: false,
        message: `Collector '${collector.name}' account is ${collector.status}. Only ACTIVE collectors can be assigned.`,
      });
    }

    // Collector must belong to the same recycler company
    if (!collector.recyclerCompany || String(collector.recyclerCompany) !== String(recyclerCompany._id)) {
      return res.status(403).json({
        success: false,
        message: `Collector '${collector.name}' does not belong to your recycler company. You can only assign collectors from your own company.`,
      });
    }

    const assignmentId = await generateAssignmentId();
    const asset = request.asset;

    const assignment = await CollectorAssignment.create({
      assignmentId,
      recyclingRequest: request._id,
      asset: asset._id,
      organization: request.organization,
      recyclerCompany: recyclerCompany._id,
      collector: collector._id,
      assignedBy: req.user._id,
      assignedAt: new Date(),
      scheduledPickupAt: scheduledPickupAt ? new Date(scheduledPickupAt) : undefined,
      pickupLocation: pickupLocation?.trim() || asset.location || '',
      collectorNotes: notes?.trim() || '',
      status: scheduledPickupAt
        ? ASSIGNMENT_STATUS.PICKUP_SCHEDULED
        : ASSIGNMENT_STATUS.COLLECTOR_ASSIGNED,
    });

    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.COLLECTOR_ASSIGNED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.RETIRED,
      newStatus: ASSET_STATUS.RETIRED,
      remarks: `Collector ${collector.name} assigned to asset ${asset.assetId} by ${req.user.name}`,
      metadata: {
        assignmentId,
        collectorId: collector._id,
        collectorName: collector.name,
        recyclerCompany: recyclerCompany.companyName,
        scheduledPickupAt: assignment.scheduledPickupAt,
      },
    });

    const populated = await assignment.populate([
      { path: 'collector', select: 'name email phone' },
      { path: 'assignedBy', select: 'name' },
      { path: 'recyclerCompany', select: 'companyName' },
      { path: 'asset', select: 'assetId name type' },
    ]);

    return res.status(201).json({
      success: true,
      message: `Collector '${collector.name}' assigned to asset ${asset.assetId}`,
      assignment: populated,
    });
  } catch (error) {
    console.error('[assignCollector Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── RECYCLER ADMIN: Schedule or Reschedule Pickup ────────────────────────────

/**
 * @desc    Schedule or update the pickup date for an assignment
 * @route   POST /api/handover/:id/schedule
 * @access  RECYCLER
 */
export const schedulePickup = async (req, res) => {
  try {
    const { id } = req.params;
    const { scheduledPickupAt, pickupLocation } = req.body;

    if (!scheduledPickupAt) {
      return res.status(400).json({ success: false, message: 'scheduledPickupAt is required' });
    }

    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({ success: false, message: 'Not associated with a Recycler Company' });
    }

    const assignment = await CollectorAssignment.findById(id).populate('collector', 'name');
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    if (String(assignment.recyclerCompany) !== String(recyclerCompany._id)) {
      return res.status(403).json({ success: false, message: 'Assignment does not belong to your company' });
    }

    const lockStatuses = [ASSIGNMENT_STATUS.PICKUP_STARTED, ASSIGNMENT_STATUS.COLLECTED, ASSIGNMENT_STATUS.IN_TRANSIT, ASSIGNMENT_STATUS.DELIVERED];
    if (lockStatuses.includes(assignment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot reschedule pickup — assignment is already in '${assignment.status}' status`,
      });
    }

    const previousStatus = assignment.status;
    assignment.scheduledPickupAt = new Date(scheduledPickupAt);
    if (pickupLocation?.trim()) assignment.pickupLocation = pickupLocation.trim();
    assignment.status = ASSIGNMENT_STATUS.PICKUP_SCHEDULED;

    await assignment.save();

    await AuditLog.create({
      asset: assignment.asset,
      action: AUDIT_ACTION.PICKUP_SCHEDULED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: previousStatus,
      newStatus: ASSIGNMENT_STATUS.PICKUP_SCHEDULED,
      remarks: `Pickup scheduled for ${new Date(scheduledPickupAt).toLocaleString()}`,
      metadata: { assignmentId: assignment.assignmentId, scheduledPickupAt },
    });

    return res.status(200).json({
      success: true,
      message: `Pickup scheduled for ${new Date(scheduledPickupAt).toLocaleString()}`,
      assignment,
    });
  } catch (error) {
    console.error('[schedulePickup Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── RECYCLER ADMIN: Reassign Collector ──────────────────────────────────────

/**
 * @desc    Reassign a different collector to an assignment (before PICKUP_STARTED)
 * @route   POST /api/handover/:id/reassign
 * @access  RECYCLER
 */
export const reassignCollector = async (req, res) => {
  try {
    const { id } = req.params;
    const { collectorId, reason } = req.body;

    if (!collectorId) {
      return res.status(400).json({ success: false, message: 'collectorId is required' });
    }

    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({ success: false, message: 'Not associated with a Recycler Company' });
    }

    const assignment = await CollectorAssignment.findById(id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    if (String(assignment.recyclerCompany) !== String(recyclerCompany._id)) {
      return res.status(403).json({ success: false, message: 'Assignment does not belong to your company' });
    }

    // Reassignment locked after PICKUP_STARTED
    const allowedStatuses = [ASSIGNMENT_STATUS.COLLECTOR_ASSIGNED, ASSIGNMENT_STATUS.PICKUP_SCHEDULED];
    if (!allowedStatuses.includes(assignment.status)) {
      return res.status(400).json({
        success: false,
        message: `Reassignment is not allowed after pickup has started. Current status: ${assignment.status}`,
      });
    }

    const newCollector = await User.findById(collectorId);
    if (!newCollector) return res.status(404).json({ success: false, message: 'New collector not found' });
    if (newCollector.role !== USER_ROLE.RECYCLER_STAFF) {
      return res.status(400).json({
        success: false,
        message: `User '${newCollector.name}' is not a RECYCLER_STAFF.`,
      });
    }
    if (newCollector.status !== USER_STATUS.ACTIVE) {
      return res.status(400).json({ success: false, message: `Collector '${newCollector.name}' is not ACTIVE` });
    }
    if (!newCollector.recyclerCompany || String(newCollector.recyclerCompany) !== String(recyclerCompany._id)) {
      return res.status(403).json({ success: false, message: 'New collector does not belong to your company' });
    }

    const previousCollectorId = assignment.collector;
    assignment.previousCollector = previousCollectorId;
    assignment.collector = newCollector._id;
    assignment.reassignedAt = new Date();
    assignment.reassignedBy = req.user._id;

    await assignment.save();

    await AuditLog.create({
      asset: assignment.asset,
      action: AUDIT_ACTION.COLLECTOR_REASSIGNED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: assignment.status,
      newStatus: assignment.status,
      remarks: reason?.trim() || `Collector reassigned to ${newCollector.name}`,
      metadata: {
        assignmentId: assignment.assignmentId,
        previousCollectorId,
        newCollectorId: newCollector._id,
        newCollectorName: newCollector.name,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Assignment reassigned to collector '${newCollector.name}'`,
      assignment,
    });
  } catch (error) {
    console.error('[reassignCollector Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── RECYCLER ADMIN: Get Company Assignments ──────────────────────────────────

/**
 * @desc    List all assignments for the authenticated recycler company
 * @route   GET /api/handover/recycler
 * @access  RECYCLER
 */
export const getRecyclerAssignments = async (req, res) => {
  try {
    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({ success: false, message: 'Not associated with a Recycler Company' });
    }

    const { status } = req.query;
    const filter = { recyclerCompany: recyclerCompany._id };
    if (status && status !== 'ALL') filter.status = status;

    const assignments = await CollectorAssignment.find(filter)
      .populate('asset', 'assetId name type brand model serialNumber status department location')
      .populate('organization', 'organizationId name type')
      .populate('collector', 'name email phone staffId')
      .populate('recyclerCompany', 'recyclerId companyName address city phone licenseNumber')
      .populate('recyclingRequest', 'requestId status notes')
      .sort({ createdAt: -1 });

    const stats = {
      total: assignments.length,
      assigned: assignments.filter((a) => a.status === ASSIGNMENT_STATUS.COLLECTOR_ASSIGNED).length,
      scheduled: assignments.filter((a) => a.status === ASSIGNMENT_STATUS.PICKUP_SCHEDULED).length,
      started: assignments.filter((a) => a.status === ASSIGNMENT_STATUS.PICKUP_STARTED).length,
      collected: assignments.filter((a) => a.status === ASSIGNMENT_STATUS.COLLECTED).length,
      inTransit: assignments.filter((a) => a.status === ASSIGNMENT_STATUS.IN_TRANSIT).length,
      delivered: assignments.filter((a) => a.status === ASSIGNMENT_STATUS.DELIVERED).length,
    };

    return res.status(200).json({ success: true, assignments, stats });
  } catch (error) {
    console.error('[getRecyclerAssignments Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── COLLECTOR: Get Own Assignments ───────────────────────────────────────────

/**
 * @desc    List assignments assigned specifically to this collector
 * @route   GET /api/handover/collector/my
 * @access  COLLECTOR
 */
export const getCollectorAssignments = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { collector: req.user._id };
    if (status && status !== 'ALL') filter.status = status;

    const assignments = await CollectorAssignment.find(filter)
      .populate('asset', 'assetId name type brand model location department status serialNumber')
      .populate('organization', 'organizationId name type')
      .populate('recyclerCompany', 'recyclerId companyName address city phone')
      .populate('recyclingRequest', 'requestId organization notes')
      .sort({ createdAt: -1 });

    const stats = {
      total: assignments.length,
      active: assignments.filter((a) =>
        [ASSIGNMENT_STATUS.COLLECTOR_ASSIGNED, ASSIGNMENT_STATUS.PICKUP_SCHEDULED, ASSIGNMENT_STATUS.PICKUP_STARTED].includes(a.status)
      ).length,
      collected: assignments.filter((a) => a.status === ASSIGNMENT_STATUS.COLLECTED).length,
      inTransit: assignments.filter((a) => a.status === ASSIGNMENT_STATUS.IN_TRANSIT).length,
      delivered: assignments.filter((a) => a.status === ASSIGNMENT_STATUS.DELIVERED).length,
    };

    return res.status(200).json({ success: true, assignments, stats });
  } catch (error) {
    console.error('[getCollectorAssignments Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── SHARED: Get Single Assignment ────────────────────────────────────────────

/**
 * @desc    Get a single assignment with ownership validation
 * @route   GET /api/handover/:id
 * @access  RECYCLER | COLLECTOR
 */
export const getAssignmentById = async (req, res) => {
  try {
    const { id } = req.params;

    const assignment = await CollectorAssignment.findById(id)
      .populate('asset', 'assetId name type brand model location department status serialNumber')
      .populate('organization', 'organizationId name type contactEmail')
      .populate('collector', 'name email phone staffId')
      .populate('assignedBy', 'name')
      .populate('recyclerCompany', 'recyclerId companyName address city phone licenseNumber')
      .populate('recyclingRequest', 'requestId status notes organization');

    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    // Role-based ownership check
    if (req.user.role === USER_ROLE.RECYCLER_ADMIN) {
      const recyclerCompany = await resolveRecyclerCompany(req.user);
      if (!recyclerCompany || String(assignment.recyclerCompany._id) !== String(recyclerCompany._id)) {
        return res.status(403).json({ success: false, message: 'Assignment does not belong to your company' });
      }
    } else if (req.user.role === USER_ROLE.RECYCLER_STAFF) {
      if (String(assignment.collector._id) !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: 'You are not assigned to this job' });
      }
    } else if (req.user.role === USER_ROLE.ORGANIZATION_ADMIN) {
      if (assignment.organization && req.user.organization && String(assignment.organization) !== String(req.user.organization)) {
        return res.status(403).json({ success: false, message: 'Access denied: assignment does not belong to your organization' });
      }
    }

    return res.status(200).json({ success: true, assignment });
  } catch (error) {
    console.error('[getAssignmentById Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── COLLECTOR: Acknowledge Assignment ────────────────────────────────────────

/**
 * @desc    Collector acknowledges the assignment
 * @route   POST /api/handover/:id/acknowledge
 * @access  COLLECTOR
 */
export const acknowledgeAssignment = async (req, res) => {
  try {
    const assignment = await _loadAndValidateCollectorOwnership(req);
    if (assignment.error) return res.status(assignment.status).json({ success: false, message: assignment.error });

    if (assignment.acknowledgedAt) {
      return res.status(400).json({ success: false, message: 'Assignment already acknowledged' });
    }

    assignment.acknowledgedAt = new Date();
    await assignment.save();

    await AuditLog.create({
      asset: assignment.asset,
      action: AUDIT_ACTION.ASSIGNMENT_ACKNOWLEDGED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: assignment.status,
      newStatus: assignment.status,
      remarks: `Collector ${req.user.name} acknowledged assignment ${assignment.assignmentId}`,
      metadata: { assignmentId: assignment.assignmentId },
    });

    return res.status(200).json({ success: true, message: 'Assignment acknowledged', assignment });
  } catch (error) {
    console.error('[acknowledgeAssignment Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── COLLECTOR: Start Pickup ──────────────────────────────────────────────────

/**
 * @desc    Collector starts the pickup journey
 * @route   POST /api/handover/:id/start-pickup
 * @access  COLLECTOR
 */
export const startPickup = async (req, res) => {
  try {
    const assignment = await _loadAndValidateCollectorOwnership(req);
    if (assignment.error) return res.status(assignment.status).json({ success: false, message: assignment.error });

    if (!assignment.canTransitionTo(ASSIGNMENT_STATUS.PICKUP_STARTED)) {
      return res.status(400).json({
        success: false,
        message: `Cannot start pickup from status '${assignment.status}'`,
      });
    }

    assignment.status = ASSIGNMENT_STATUS.PICKUP_STARTED;
    assignment.pickupStartedAt = new Date();
    await assignment.save();

    await AuditLog.create({
      asset: assignment.asset,
      action: AUDIT_ACTION.PICKUP_STARTED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.RETIRED,
      newStatus: ASSET_STATUS.RETIRED,
      remarks: `Collector ${req.user.name} started pickup for asset`,
      metadata: { assignmentId: assignment.assignmentId },
    });

    return res.status(200).json({ success: true, message: 'Pickup started', assignment });
  } catch (error) {
    console.error('[startPickup Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── COLLECTOR: Confirm Collection (physical pickup from org) ─────────────────

/**
 * @desc    Collector confirms physical collection from organization
 * @route   POST /api/handover/:id/confirm-collection
 * @access  COLLECTOR
 *
 * Asset transition: RETIRED → COLLECTED
 */
export const confirmCollection = async (req, res) => {
  try {
    const { serialNumber, notes, pickupProof, pickupProofType } = req.body;

    const assignment = await _loadAndValidateCollectorOwnership(req);
    if (assignment.error) return res.status(assignment.status).json({ success: false, message: assignment.error });

    if (!assignment.canTransitionTo(ASSIGNMENT_STATUS.COLLECTED)) {
      return res.status(400).json({
        success: false,
        message: `Cannot confirm collection from status '${assignment.status}'. Must be in PICKUP_STARTED.`,
      });
    }

    if (!serialNumber || typeof serialNumber !== 'string' || !serialNumber.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Physical serial number verification is required before confirming collection.',
      });
    }

    // Load authoritative asset directly from assignment (ignore any client-provided asset ID)
    const asset = await Asset.findById(assignment.asset);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });

    // Normalize and compare
    const expectedSerial = (asset.serialNumber || '').trim().toUpperCase();
    const submittedSerial = serialNumber.trim().toUpperCase();

    if (expectedSerial !== submittedSerial) {
      return res.status(400).json({
        success: false,
        message: 'Serial number does not match the assigned asset.',
      });
    }

    if (asset.status !== ASSET_STATUS.RETIRED) {
      return res.status(400).json({
        success: false,
        message: `Asset is in '${asset.status}' status. Expected RETIRED for collection.`,
      });
    }

    // Transition asset: RETIRED → COLLECTED
    asset.status = ASSET_STATUS.COLLECTED;
    asset.collectionDetails = {
      collectedAt: new Date(),
      collectedBy: req.user._id,
      storageLocation: assignment.pickupLocation || asset.location,
      conditionAtCollection: asset.condition,
      remarks: notes?.trim() || `Collected by ${req.user.name} via verified physical serial number`,
    };
    await asset.save();

    // Update assignment
    assignment.status = ASSIGNMENT_STATUS.COLLECTED;
    assignment.collectedAt = new Date();
    if (notes?.trim()) assignment.collectorNotes = notes.trim();
    if (pickupProof) {
      assignment.pickupProof = pickupProof;
      if (pickupProofType) assignment.pickupProofType = pickupProofType.toUpperCase();
    }
    await assignment.save();

    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.ASSET_COLLECTED_BY_COLLECTOR,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.RETIRED,
      newStatus: ASSET_STATUS.COLLECTED,
      remarks: notes?.trim() || `Asset physically collected by collector ${req.user.name} (Serial number ${asset.serialNumber} verified)`,
      metadata: {
        assignmentId: assignment.assignmentId,
        pickupLocation: assignment.pickupLocation,
        hasProof: !!pickupProof,
        serialVerified: true,
      },
    });

    const orgId = asset.organization?._id || asset.organization;
    emitRealtimeEvent(`org_${orgId}`, 'ASSET_COLLECTED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.COLLECTED,
      collector: req.user.name,
      collectedAt: new Date(),
    });
    emitRealtimeEvent(`org_${orgId}`, 'ASSET_STATUS_CHANGED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.COLLECTED,
    });
    emitRealtimeEvent(`recycler_${assignment.recyclerCompany}`, 'ASSET_COLLECTED', {
      assetId: asset._id,
      assignmentId: assignment.assignmentId,
      status: ASSET_STATUS.COLLECTED,
    });

    return res.status(200).json({
      success: true,
      message: `Asset ${asset.assetId} collected and serial number verified. Asset status is now COLLECTED.`,
      assignment,
      asset: { assetId: asset.assetId, status: asset.status },
    });
  } catch (error) {
    console.error('[confirmCollection Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── COLLECTOR: Start Transit ─────────────────────────────────────────────────

/**
 * @desc    Collector confirms asset is in transit to recycler facility
 * @route   POST /api/handover/:id/start-transit
 * @access  COLLECTOR
 *
 * NOTE: Asset.status remains COLLECTED. IN_TRANSIT is only on CollectorAssignment.
 */
export const startTransit = async (req, res) => {
  try {
    const { notes } = req.body;

    const assignment = await _loadAndValidateCollectorOwnership(req);
    if (assignment.error) return res.status(assignment.status).json({ success: false, message: assignment.error });

    if (!assignment.canTransitionTo(ASSIGNMENT_STATUS.IN_TRANSIT)) {
      return res.status(400).json({
        success: false,
        message: `Cannot start transit from status '${assignment.status}'. Must be in COLLECTED.`,
      });
    }

    assignment.status = ASSIGNMENT_STATUS.IN_TRANSIT;
    assignment.transitStartedAt = new Date();
    if (notes?.trim()) assignment.collectorNotes = notes.trim();
    await assignment.save();

    await AuditLog.create({
      asset: assignment.asset,
      action: AUDIT_ACTION.TRANSIT_STARTED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.COLLECTED,
      newStatus: ASSET_STATUS.COLLECTED, // Asset status unchanged — only assignment tracks IN_TRANSIT
      remarks: notes?.trim() || `Asset in transit to recycler facility by collector ${req.user.name}`,
      metadata: { assignmentId: assignment.assignmentId },
    });

    return res.status(200).json({
      success: true,
      message: 'Transit started. Asset is en-route to recycler facility.',
      assignment,
    });
  } catch (error) {
    console.error('[startTransit Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── COLLECTOR: Confirm Delivery ──────────────────────────────────────────────

/**
 * @desc    Collector confirms delivery at recycler facility
 * @route   POST /api/handover/:id/confirm-delivery
 * @access  COLLECTOR
 *
 * Asset transition: COLLECTED → HANDED_OVER
 * Phase 4 ends here. Asset must NOT become RECYCLED or CERTIFIED.
 */
export const confirmDelivery = async (req, res) => {
  try {
    const { notes, deliveryProof, deliveryProofType, deliveryLocation } = req.body;

    const assignment = await _loadAndValidateCollectorOwnership(req);
    if (assignment.error) return res.status(assignment.status).json({ success: false, message: assignment.error });

    if (!assignment.canTransitionTo(ASSIGNMENT_STATUS.DELIVERED)) {
      return res.status(400).json({
        success: false,
        message: `Cannot confirm delivery from status '${assignment.status}'. Must be IN_TRANSIT.`,
      });
    }

    // Transition asset: COLLECTED → HANDED_OVER
    const asset = await Asset.findById(assignment.asset);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });
    if (asset.status !== ASSET_STATUS.COLLECTED) {
      return res.status(400).json({
        success: false,
        message: `Asset is in '${asset.status}' status. Expected COLLECTED for delivery confirmation.`,
      });
    }

    const recycler = await Recycler.findById(assignment.recyclerCompany).select('companyName');

    asset.status = ASSET_STATUS.HANDED_OVER;
    asset.handoverDetails = {
      handoverDate: new Date(),
      recycler: assignment.recyclerCompany,
      handedOverBy: req.user._id,
      receivedByName: recycler?.companyName || 'Recycler Facility',
      remarks: notes?.trim() || `Delivered to recycler facility by collector ${req.user.name}`,
    };
    if (deliveryProof) {
      asset.handoverDetails.proofFile = deliveryProof;
      asset.handoverDetails.proofFileType = deliveryProofType?.toUpperCase() || 'PNG';
    }
    await asset.save();

    // Update assignment
    assignment.status = ASSIGNMENT_STATUS.DELIVERED;
    assignment.deliveredAt = new Date();
    if (deliveryLocation?.trim()) assignment.deliveryLocation = deliveryLocation.trim();
    if (notes?.trim()) assignment.collectorNotes = (assignment.collectorNotes || '') + '\n[Delivery] ' + notes.trim();
    if (deliveryProof) {
      assignment.deliveryProof = deliveryProof;
      if (deliveryProofType) assignment.deliveryProofType = deliveryProofType.toUpperCase();
    }
    await assignment.save();

    await AuditLog.create({
      asset: asset._id,
      recycler: assignment.recyclerCompany,
      action: AUDIT_ACTION.ASSET_DELIVERED_TO_RECYCLER,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.COLLECTED,
      newStatus: ASSET_STATUS.HANDED_OVER,
      remarks: notes?.trim() || `Asset delivered to ${recycler?.companyName || 'recycler facility'} by ${req.user.name}`,
      metadata: {
        assignmentId: assignment.assignmentId,
        deliveryLocation: assignment.deliveryLocation,
        hasProof: !!deliveryProof,
        recyclerCompany: recycler?.companyName,
      },
    });

    const orgId = asset.organization?._id || asset.organization;
    emitRealtimeEvent(`org_${orgId}`, 'ASSET_DELIVERED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.HANDED_OVER,
      deliveredAt: new Date(),
      recycler: recycler?.companyName || 'Recycler Facility',
    });
    emitRealtimeEvent(`org_${orgId}`, 'ASSET_STATUS_CHANGED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.HANDED_OVER,
    });
    emitRealtimeEvent(`recycler_${assignment.recyclerCompany}`, 'ASSET_DELIVERED', {
      assetId: asset._id,
      assignmentId: assignment.assignmentId,
      status: ASSET_STATUS.HANDED_OVER,
    });

    return res.status(200).json({
      success: true,
      message: `Asset ${asset.assetId} delivered to recycler facility. Asset status is now HANDED_OVER. Phase 4 complete.`,
      assignment,
      asset: { assetId: asset.assetId, status: asset.status },
    });
  } catch (error) {
    console.error('[confirmDelivery Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── RECYCLER ADMIN: Get Company Collectors ───────────────────────────────────

/**
 * @desc    List all COLLECTOR users belonging to this recycler company
 * @route   GET /api/handover/recycler/collectors
 * @access  RECYCLER
 */
export const getCompanyCollectors = async (req, res) => {
  try {
    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({ success: false, message: 'Not associated with a Recycler Company' });
    }

    const collectors = await User.find({
      role: USER_ROLE.RECYCLER_STAFF,
      recyclerCompany: recyclerCompany._id,
    }).select('name email phone status createdAt');

    // Attach active assignment count for each collector
    const withCounts = await Promise.all(
      collectors.map(async (c) => {
        const activeCount = await CollectorAssignment.countDocuments({
          collector: c._id,
          status: { $nin: [ASSIGNMENT_STATUS.DELIVERED] },
        });
        return { ...c.toObject(), activeAssignments: activeCount };
      })
    );

    return res.status(200).json({
      success: true,
      collectors: withCounts,
      recyclerCompany: { _id: recyclerCompany._id, companyName: recyclerCompany.companyName },
    });
  } catch (error) {
    console.error('[getCompanyCollectors Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

/**
 * @desc    Get the latest collector assignment for an asset (supports Organization Admin tracking)
 * @route   GET /api/handover/asset/:assetId
 * @access  ORGANIZATION_ADMIN | RECYCLER_ADMIN | RECYCLER_STAFF
 */
export const getAssignmentByAssetId = async (req, res) => {
  try {
    const { assetId } = req.params;
    let asset;
    if (assetId.match(/^[0-9a-fA-F]{24}$/)) {
      asset = await Asset.findById(assetId);
    } else {
      asset = await Asset.findOne({ assetId: assetId.toUpperCase() });
    }
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });

    // Multi-tenancy check
    if (req.user.role === USER_ROLE.ORGANIZATION_ADMIN) {
      if (asset.organization && req.user.organization && asset.organization.toString() !== req.user.organization.toString()) {
        return res.status(403).json({ success: false, message: 'Access denied: not your organization asset' });
      }
    }

    const assignment = await CollectorAssignment.findOne({ asset: asset._id })
      .sort({ createdAt: -1 })
      .populate('asset', 'assetId name type brand model location department status')
      .populate('collector', 'name email phone staffId')
      .populate('assignedBy', 'name email')
      .populate('recyclerCompany', 'recyclerId companyName address city state phone licenseNumber')
      .populate('recyclingRequest', 'requestId status notes');

    return res.status(200).json({ success: true, assignment });
  } catch (error) {
    console.error('[getAssignmentByAssetId Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── Private helper ─────────────────────────────────────────────────────────

/**
 * Load a CollectorAssignment and validate the authenticated COLLECTOR owns it.
 * Returns the assignment object or { error, status } for error cases.
 */
const _loadAndValidateCollectorOwnership = async (req) => {
  const { id } = req.params;
  const assignment = await CollectorAssignment.findById(id);
  if (!assignment) return { error: 'Assignment not found', status: 404 };

  if (req.user.role === USER_ROLE.RECYCLER_STAFF) {
    if (String(assignment.collector) !== String(req.user._id)) {
      return { error: 'You are not assigned to this job', status: 403 };
    }
    // Also validate same recycler company
    if (!req.user.recyclerCompany || String(req.user.recyclerCompany) !== String(assignment.recyclerCompany)) {
      return { error: 'Assignment does not belong to your company', status: 403 };
    }
  }

  return assignment;
};
