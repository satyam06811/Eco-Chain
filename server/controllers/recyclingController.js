/**
 * recyclingController.js — Phase 5
 *
 * Implements the Recycler physical receipt, processing, and automatic digital certification workflow.
 */

import mongoose from 'mongoose';
import QRCode from 'qrcode';
import Asset from '../models/Asset.js';
import RecyclingRecord from '../models/RecyclingRecord.js';
import Certificate from '../models/Certificate.js';
import Recycler from '../models/Recycler.js';
import Organization from '../models/Organization.js';
import RecyclingRequest from '../models/RecyclingRequest.js';
import CollectorAssignment from '../models/CollectorAssignment.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import AuditLog from '../models/AuditLog.js';
import { ASSET_STATUS, AUDIT_ACTION, ASSIGNMENT_STATUS } from '../models/enums.js';
import { generateCertificateSignature } from '../utils/signatureUtils.js';
import { generateCertificatePDF } from '../utils/pdfGenerator.js';
import { emitRealtimeEvent } from '../utils/realtime.js';

/**
 * Generate unique Recycling Record ID
 */
const generateRecordId = async () => {
  const year = new Date().getFullYear();
  const prefix = `REC-${year}-`;
  const count = await RecyclingRecord.countDocuments({
    recordId: { $regex: `^${prefix}` },
  });
  let n = count + 1;
  let id = `${prefix}${String(n).padStart(4, '0')}`;
  while (await RecyclingRecord.exists({ recordId: id })) {
    n++;
    id = `${prefix}${String(n).padStart(4, '0')}`;
  }
  return id;
};

/**
 * Generate unique Certificate ID (e.g. CERT-20260818-0001)
 */
const generateUniqueCertificateId = async () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `CERT-${dateStr}-`;
  const count = await Certificate.countDocuments({
    certificateNumber: { $regex: `^${prefix}` },
  });
  let n = count + 1;
  let id = `${prefix}${String(n).padStart(4, '0')}`;
  while (await Certificate.exists({ certificateNumber: id })) {
    n++;
    id = `${prefix}${String(n).padStart(4, '0')}`;
  }
  return id;
};

/**
 * Resolve the Recycler Company for the currently authenticated RECYCLER user.
 */
const resolveRecyclerCompany = async (user) => {
  if (user.recyclerCompany) {
    return Recycler.findById(user.recyclerCompany);
  }
  return Recycler.findOne({ user: user._id });
};

// ── RECYCLER ADMIN: Confirm Receipt ──────────────────────────────────────────

/**
 * @desc    Confirm physical receipt of an asset from the collector at the recycler facility
 * @route   POST /api/recycling/:assetId/receipt
 * @access  RECYCLER_ADMIN
 */
export const confirmReceipt = async (req, res) => {
  try {
    const { assetId } = req.params;
    const { receiptNotes } = req.body;

    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({ success: false, message: 'Not associated with a Recycler Company' });
    }

    const assetQuery = mongoose.Types.ObjectId.isValid(assetId)
      ? { $or: [{ _id: assetId }, { assetId }] }
      : { assetId };
    const asset = await Asset.findOne(assetQuery);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });

    if (asset.status !== ASSET_STATUS.HANDED_OVER) {
      return res.status(400).json({
        success: false,
        message: `Cannot receive asset in status '${asset.status}'. Must be HANDED_OVER from collector delivery.`,
      });
    }

    // Verify collector assignment delivery or handover to this company
    const assignment = await CollectorAssignment.findOne({
      asset: asset._id,
      status: 'DELIVERED',
    }).sort({ deliveredAt: -1 });

    const handoverRecyclerId = asset.handoverDetails?.recycler?.toString();
    const assignmentRecyclerId = assignment?.recyclerCompany?.toString();
    const currentCompanyId = recyclerCompany._id.toString();

    if (
      (!assignmentRecyclerId || assignmentRecyclerId !== currentCompanyId) &&
      (!handoverRecyclerId || handoverRecyclerId !== currentCompanyId)
    ) {
      return res.status(403).json({
        success: false,
        message: 'This asset was not delivered to your recycler company.',
      });
    }

    // Check if receipt already confirmed
    const existingActiveRecord = await RecyclingRecord.findOne({
      asset: asset._id,
      status: { $in: ['RECEIVED', 'RECYCLING_IN_PROGRESS', 'RECYCLED', 'CERTIFIED'] },
    });
    if (existingActiveRecord) {
      return res.status(400).json({
        success: false,
        message: 'Receipt has already been confirmed for this asset.',
      });
    }

    // Update Asset status to RECEIVED
    asset.status = ASSET_STATUS.RECEIVED;
    asset.receiptDetails = {
      receivedAt: new Date(),
      receivedBy: req.user._id,
      recycler: recyclerCompany._id,
      remarks: receiptNotes,
    };
    await asset.save();

    // Resolve recycling request reference if available
    let reqId = assignment?.recyclingRequest;
    if (!reqId) {
      const foundReq = await RecyclingRequest.findOne({ asset: asset._id, recycler: recyclerCompany._id });
      reqId = foundReq?._id || undefined;
    }

    // Create or update RecyclingRecord
    const recordId = await generateRecordId();
    const recyclingRecord = await RecyclingRecord.create({
      recordId,
      asset: asset._id,
      recyclingRequest: reqId,
      recyclerCompany: recyclerCompany._id,
      receivedBy: req.user._id,
      receivedAt: new Date(),
      receiptNotes,
      status: 'RECEIVED',
    });

    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.ASSET_RECEIVED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.HANDED_OVER,
      newStatus: ASSET_STATUS.RECEIVED,
      remarks: receiptNotes || `Asset physical receipt confirmed at ${recyclerCompany.companyName} by ${req.user.name}`,
      metadata: {
        recyclerCompany: recyclerCompany.companyName,
        recyclingRecord: recyclingRecord._id,
      },
    });

    // Real-time synchronization
    const orgId = asset.organization?._id || asset.organization;
    emitRealtimeEvent(`org_${orgId}`, 'ASSET_RECEIVED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.RECEIVED,
      recycler: recyclerCompany.companyName,
      receivedAt: new Date(),
    });
    emitRealtimeEvent(`org_${orgId}`, 'ASSET_STATUS_CHANGED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.RECEIVED,
    });
    emitRealtimeEvent(`recycler_${recyclerCompany._id}`, 'ASSET_RECEIVED', {
      assetId: asset._id,
      recordId: recyclingRecord.recordId,
      status: ASSET_STATUS.RECEIVED,
    });

    return res.status(200).json({
      success: true,
      message: 'Asset physical receipt confirmed successfully at recycler facility.',
      recyclingRecord,
      asset,
    });
  } catch (error) {
    console.error('[confirmReceipt Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── RECYCLER ADMIN: Report Discrepancy ───────────────────────────────────────

/**
 * @desc    Report discrepancy during physical receipt
 * @route   POST /api/recycling/:assetId/discrepancy
 * @access  RECYCLER_ADMIN
 */
export const reportDiscrepancy = async (req, res) => {
  try {
    const { assetId } = req.params;
    const { reason } = req.body;

    if (!reason?.trim()) {
      return res.status(400).json({ success: false, message: 'Discrepancy reason is required' });
    }

    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({ success: false, message: 'Not associated with a Recycler Company' });
    }

    const assetQuery = mongoose.Types.ObjectId.isValid(assetId)
      ? { $or: [{ _id: assetId }, { assetId }] }
      : { assetId };
    const asset = await Asset.findOne(assetQuery);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });

    if (asset.status !== ASSET_STATUS.HANDED_OVER) {
      return res.status(400).json({
        success: false,
        message: `Cannot report receipt discrepancy for asset in status '${asset.status}'.`,
      });
    }

    const assignment = await CollectorAssignment.findOne({
      asset: asset._id,
      status: 'DELIVERED',
    }).sort({ deliveredAt: -1 });

    if (!assignment || String(assignment.recyclerCompany) !== String(recyclerCompany._id)) {
      return res.status(403).json({
        success: false,
        message: 'This asset was not delivered to your recycler company.',
      });
    }

    const recordId = await generateRecordId();
    const recyclingRecord = await RecyclingRecord.create({
      recordId,
      asset: asset._id,
      recyclingRequest: assignment.recyclingRequest,
      recyclerCompany: recyclerCompany._id,
      discrepancyReason: reason.trim(),
      discrepancyReportedAt: new Date(),
      status: 'DISCREPANCY',
    });

    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.RECEIPT_DISCREPANCY,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.HANDED_OVER,
      newStatus: ASSET_STATUS.HANDED_OVER,
      remarks: `Receipt discrepancy reported: ${reason}`,
      metadata: {
        recyclerCompany: recyclerCompany.companyName,
        recyclingRecord: recyclingRecord._id,
      },
    });

    const orgId = asset.organization?._id || asset.organization;
    emitRealtimeEvent(`org_${orgId}`, 'RECEIPT_DISCREPANCY', {
      assetId: asset._id,
      reason,
    });

    return res.status(200).json({
      success: true,
      message: 'Discrepancy reported successfully.',
      recyclingRecord,
    });
  } catch (error) {
    console.error('[reportDiscrepancy Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── RECYCLER ADMIN: Start Recycling ──────────────────────────────────────────

/**
 * @desc    Start recycling process
 * @route   POST /api/recycling/:assetId/start
 * @access  RECYCLER_ADMIN
 */
export const startRecycling = async (req, res) => {
  try {
    const { assetId } = req.params;

    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({ success: false, message: 'Not associated with a Recycler Company' });
    }

    const assetQuery = mongoose.Types.ObjectId.isValid(assetId)
      ? { $or: [{ _id: assetId }, { assetId }] }
      : { assetId };
    const asset = await Asset.findOne(assetQuery);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });

    if (asset.status !== ASSET_STATUS.RECEIVED) {
      return res.status(400).json({
        success: false,
        message: `Cannot start recycling for asset in status '${asset.status}'. Must be RECEIVED.`,
      });
    }

    const record = await RecyclingRecord.findOne({
      asset: asset._id,
      status: 'RECEIVED',
    }).sort({ createdAt: -1 });

    if (!record || String(record.recyclerCompany) !== String(recyclerCompany._id)) {
      return res.status(403).json({
        success: false,
        message: 'No matching receipt record found for your company.',
      });
    }

    // Update Asset
    asset.status = ASSET_STATUS.RECYCLING_IN_PROGRESS;
    await asset.save();

    // Update Record
    record.status = 'RECYCLING_IN_PROGRESS';
    record.startedBy = req.user._id;
    record.startedAt = new Date();
    await record.save();

    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.RECYCLING_STARTED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.RECEIVED,
      newStatus: ASSET_STATUS.RECYCLING_IN_PROGRESS,
      remarks: `Recycling processing started at ${recyclerCompany.companyName}`,
      metadata: { recordId: record.recordId },
    });

    const orgId = asset.organization?._id || asset.organization;
    emitRealtimeEvent(`org_${orgId}`, 'RECYCLING_STARTED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.RECYCLING_IN_PROGRESS,
    });
    emitRealtimeEvent(`org_${orgId}`, 'ASSET_STATUS_CHANGED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.RECYCLING_IN_PROGRESS,
    });

    return res.status(200).json({
      success: true,
      message: 'Recycling process started successfully.',
      recyclingRecord: record,
      asset,
    });
  } catch (error) {
    console.error('[startRecycling Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── RECYCLER ADMIN: Complete Recycling ───────────────────────────────────────

/**
 * @desc    Complete recycling process
 * @route   POST /api/recycling/:assetId/complete
 * @access  RECYCLER_ADMIN
 */
export const completeRecycling = async (req, res) => {
  try {
    const { assetId } = req.params;
    const {
      recyclingMethod = 'Mechanical Shredding & Metal/Plastic Separation',
      materialCategory = 'E-Waste (PCB, Ferrous & Non-Ferrous Metals, Polymers)',
      outcome = 'Raw Material Fractionation & Safe Hazardous Residue Neutralization',
      remarks = 'Recycling completed in compliance with safe e-waste treatment procedures.',
    } = req.body;

    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({ success: false, message: 'Not associated with a Recycler Company' });
    }

    const assetQuery = mongoose.Types.ObjectId.isValid(assetId)
      ? { $or: [{ _id: assetId }, { assetId }] }
      : { assetId };
    const asset = await Asset.findOne(assetQuery);
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found' });

    if (asset.status !== ASSET_STATUS.RECYCLING_IN_PROGRESS) {
      return res.status(400).json({
        success: false,
        message: `Cannot complete recycling for asset in status '${asset.status}'. Must be RECYCLING_IN_PROGRESS.`,
      });
    }

    const record = await RecyclingRecord.findOne({
      asset: asset._id,
      status: 'RECYCLING_IN_PROGRESS',
    }).sort({ createdAt: -1 });

    if (!record || String(record.recyclerCompany) !== String(recyclerCompany._id)) {
      return res.status(403).json({
        success: false,
        message: 'No matching in-progress record found for your company.',
      });
    }

    const completedAt = new Date();

    // Update Asset
    asset.status = ASSET_STATUS.RECYCLED;
    asset.recyclingDetails = {
      recycledAt: completedAt,
      recycledBy: req.user._id,
      recyclingMethod,
      materialCategory,
      outcome,
      remarks,
    };
    await asset.save();

    // Update Record
    record.status = 'RECYCLED';
    record.completedBy = req.user._id;
    record.completedAt = completedAt;
    record.recyclingMethod = recyclingMethod;
    record.materialCategory = materialCategory;
    record.outcome = outcome;
    record.remarks = remarks;
    await record.save();

    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.RECYCLING_COMPLETED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.RECYCLING_IN_PROGRESS,
      newStatus: ASSET_STATUS.RECYCLED,
      remarks: remarks || 'Recycling process completed successfully.',
      metadata: {
        recordId: record.recordId,
        recyclingMethod,
        materialCategory,
      },
    });

    const orgId = asset.organization?._id || asset.organization;
    emitRealtimeEvent(`org_${orgId}`, 'RECYCLING_COMPLETED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.RECYCLED,
      completedAt,
    });
    emitRealtimeEvent(`org_${orgId}`, 'ASSET_STATUS_CHANGED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.RECYCLED,
    });

    return res.status(200).json({
      success: true,
      message: 'Recycling process completed successfully. Asset is ready for digital certificate generation.',
      recyclingRecord: record,
      asset,
    });
  } catch (error) {
    console.error('[completeRecycling Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

// ── RECYCLER ADMIN: Automatic Digital Certificate Generation ─────────────────

/**
 * @desc    Validate full chain-of-custody and automatically generate Digital Recycling Certificate
 * @route   POST /api/recycling/:assetId/generate-certificate
 * @access  RECYCLER_ADMIN
 */
export const generateCertificate = async (req, res) => {
  try {
    const { assetId } = req.params;
    const { remarks } = req.body || {};

    const recyclerCompany = await resolveRecyclerCompany(req.user);
    if (!recyclerCompany) {
      return res.status(403).json({
        success: false,
        message: 'Not associated with a Recycler Company.',
      });
    }

    const assetQuery = mongoose.Types.ObjectId.isValid(assetId)
      ? { $or: [{ _id: assetId }, { assetId }] }
      : { assetId };
    const asset = await Asset.findOne(assetQuery).populate('organization');
    if (!asset) return res.status(404).json({ success: false, message: 'Asset not found.' });

    // ── 1. AUTHORITATIVE WORKFLOW & CHAIN-OF-CUSTODY PRECONDITION CHECKS ──

    // 1.1 Asset Status Check
    if (asset.status !== ASSET_STATUS.RECYCLED && asset.status !== ASSET_STATUS.CERTIFIED) {
      return res.status(400).json({
        success: false,
        message: `Certificate cannot be generated because asset is not in status RECYCLED. Current status is '${asset.status}'.`,
      });
    }

    // 1.2 Recycling Record Verification
    const record = await RecyclingRecord.findOne({
      asset: asset._id,
      status: 'RECYCLED',
    }).sort({ createdAt: -1 });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'Certificate cannot be generated because recycling has not been marked completed.',
      });
    }

    // 1.3 Recycler Company Ownership
    if (String(record.recyclerCompany) !== String(recyclerCompany._id)) {
      return res.status(403).json({
        success: false,
        message: 'This asset was not processed by your recycler company.',
      });
    }

    // 1.4 No Unresolved Discrepancies
    if (record.status === 'DISCREPANCY') {
      return res.status(400).json({
        success: false,
        message: 'Certificate cannot be generated because there is an unresolved discrepancy on this record.',
      });
    }

    // 1.5 Recycling Request Verification (Authoritative Chain)
    let recyclingRequest = null;
    
    // Priority 1: Authoritative link from RecyclingRecord
    if (record.recyclingRequest) {
      recyclingRequest = await RecyclingRequest.findById(record.recyclingRequest);
    }
    
    // Priority 2: Authoritative link from CollectorAssignment for this asset
    if (!recyclingRequest) {
      const assignmentDoc = await CollectorAssignment.findOne({
        asset: asset._id,
      }).sort({ createdAt: -1 });
      
      if (assignmentDoc && assignmentDoc.recyclingRequest) {
        recyclingRequest = await RecyclingRequest.findById(assignmentDoc.recyclingRequest);
      }
    }
    
    // Priority 3: Search for ACCEPTED recycling request linked to this asset and recycler
    if (!recyclingRequest) {
      recyclingRequest = await RecyclingRequest.findOne({
        asset: asset._id,
        $or: [
          { recycler: recyclerCompany._id },
          { recycler: req.user._id },
          { recycler: recyclerCompany.user },
        ],
        status: 'ACCEPTED',
      });
    }

    // Priority 4: Search for ANY accepted recycling request for this asset
    if (!recyclingRequest) {
      recyclingRequest = await RecyclingRequest.findOne({
        asset: asset._id,
        status: 'ACCEPTED',
      });
    }

    // Validate that an ACCEPTED request truly exists
    if (!recyclingRequest || (recyclingRequest.status !== 'ACCEPTED' && recyclingRequest.status !== RECYCLING_REQUEST_STATUS.ACCEPTED)) {
      return res.status(400).json({
        success: false,
        message: 'Certificate cannot be generated because no accepted recycling request exists for this asset.',
      });
    }

    // Safely ensure record has the authoritative recyclingRequest reference
    if (!record.recyclingRequest || String(record.recyclingRequest) !== String(recyclingRequest._id)) {
      record.recyclingRequest = recyclingRequest._id;
      await record.save();
    }

    // 1.6 Collector Assignment & Delivery Verification
    const assignment = await CollectorAssignment.findOne({
      asset: asset._id,
      $or: [
        { status: 'DELIVERED' },
        { status: ASSIGNMENT_STATUS.DELIVERED },
        { deliveredAt: { $ne: null } },
      ],
    }).sort({ deliveredAt: -1, createdAt: -1 });

    if (!assignment && !record.receivedAt) {
      return res.status(400).json({
        success: false,
        message: 'Certificate cannot be generated because collector delivery to recycler facility has not been completed.',
      });
    }

    // 1.7 Recycler Receipt Confirmation Verification
    if (!record.receivedAt) {
      return res.status(400).json({
        success: false,
        message: 'Certificate cannot be generated because Recycler Receipt has not been confirmed.',
      });
    }

    // 1.8 Recycling Start & Completion Verification
    if (!record.startedAt || !record.completedAt) {
      return res.status(400).json({
        success: false,
        message: 'Certificate cannot be generated because recycling process was not recorded as started and completed.',
      });
    }

    // ── 2. DUPLICATE CERTIFICATE PROTECTION ──
    const existingCert = await Certificate.findOne({
      recyclingRecord: record._id,
      certificateStatus: 'ACTIVE',
    })
      .populate('asset')
      .populate('organization')
      .populate('recycler');

    if (existingCert) {
      return res.status(200).json({
        success: true,
        message: 'Certificate already exists for this recycling record.',
        certificate: existingCert,
      });
    }

    // ── 3. AUTOMATIC CERTIFICATE GENERATION ──
    const certificateNumber = await generateUniqueCertificateId();
    const issuedAt = new Date();
    const clientBase = (process.env.CLIENT_URL || 'https://eco-chain-custody.vercel.app').replace(/\/$/, '');
    const verificationUrl = `${clientBase}/verify/${certificateNumber}`;

    // 3.1 Organization Details
    const org = asset.organization;
    const orgName = org?.name || 'Organization';
    const orgIdCode = org?.organizationId || org?._id || 'ORG-REF';

    // 3.2 Digital Signature / Cryptographic Hash (HMAC-SHA256)
    const digitalSignature = generateCertificateSignature({
      certificateNumber,
      assetId: asset.assetId,
      organizationId: orgIdCode,
      recyclerId: recyclerCompany.recyclerId || recyclerCompany._id,
      completedAt: record.completedAt,
      issuedAt,
    });

    // 3.3 Certification Statement
    const statement = `This is to certify that the asset ${asset.name} (${asset.assetId}), provided by ${orgName}, has been successfully recycled by ${recyclerCompany.companyName} through the E-WasteTrack digital chain-of-custody process.`;

    // 3.4 Generate QR Code Data URL for UI view
    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
      margin: 1,
      color: { dark: '#064e3b', light: '#ffffff' },
    });

    // 3.5 Generate Official PDF File
    const pdfResult = await generateCertificatePDF({
      certificateNumber,
      asset,
      organization: org,
      recycler: recyclerCompany,
      recyclingRecord: record,
      issuedAt,
      completedAt: record.completedAt,
      digitalSignature,
      verificationUrl,
    });

    // 3.6 Create Certificate Record
    const certificate = await Certificate.create({
      certificateNumber,
      asset: asset._id,
      organization: org._id || org,
      recycler: recyclerCompany._id,
      recyclerCompany: recyclerCompany._id,
      recyclingRequest: recyclingRequest._id,
      recyclingRecord: record._id,
      certificateDate: issuedAt,
      issuedAt,
      completedAt: record.completedAt,
      issuedBy: req.user._id,
      uploadedBy: req.user._id,
      statement,
      digitalSignature,
      signatureTimestamp: issuedAt,
      signingAlgorithm: 'HMAC-SHA256',
      authorizedBy: recyclerCompany.companyName,
      certificateUrl: `/api/certificates/${certificateNumber}/download`,
      certificateFileType: 'PDF',
      certificateStatus: 'ACTIVE',
      qrCode: qrDataUrl,
      verificationUrl,
      remarks: remarks || `Digital certificate generated automatically for ${asset.assetId}.`,
    });

    // 3.7 Link Certificate to Recycling Record
    record.certificate = certificate._id;
    await record.save();

    // 3.8 Transition Asset to final state: CERTIFIED
    asset.status = ASSET_STATUS.CERTIFIED;
    asset.certificateDetails = {
      certificate: certificate._id,
      certificateNumber: certificate.certificateNumber,
      certificateDate: certificate.certificateDate,
      certificateUrl: certificate.certificateUrl,
      certificateFileType: certificate.certificateFileType,
      issuedAt,
      digitalSignature,
      authorizedBy: recyclerCompany.companyName,
      remarks: certificate.remarks,
    };
    await asset.save();

    // 3.9 Audit Trail
    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.CERTIFICATE_GENERATED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.RECYCLED,
      newStatus: ASSET_STATUS.CERTIFIED,
      remarks: `Digital Certificate ${certificate.certificateNumber} generated with cryptographic signature`,
      metadata: {
        certificateId: certificate._id,
        certificateNumber: certificate.certificateNumber,
        digitalSignature,
      },
    });

    await AuditLog.create({
      asset: asset._id,
      action: AUDIT_ACTION.ASSET_CERTIFIED,
      performedBy: req.user._id,
      performedByRole: req.user.role,
      previousStatus: ASSET_STATUS.RECYCLED,
      newStatus: ASSET_STATUS.CERTIFIED,
      remarks: `Asset lifecycle completed and officially certified.`,
      metadata: {
        certificateId: certificate._id,
        certificateNumber: certificate.certificateNumber,
      },
    });

    // 3.10 Scoped Real-Time Synchronization
    const targetOrgId = org._id || org;
    emitRealtimeEvent(`org_${targetOrgId}`, 'CERTIFICATE_GENERATED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      certificateNumber: certificate.certificateNumber,
      certificateId: certificate._id,
      status: ASSET_STATUS.CERTIFIED,
    });
    emitRealtimeEvent(`org_${targetOrgId}`, 'ASSET_CERTIFIED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      certificateNumber: certificate.certificateNumber,
      certificateId: certificate._id,
      status: ASSET_STATUS.CERTIFIED,
    });
    emitRealtimeEvent(`org_${targetOrgId}`, 'ASSET_STATUS_CHANGED', {
      assetId: asset._id,
      assetCode: asset.assetId,
      status: ASSET_STATUS.CERTIFIED,
    });
    emitRealtimeEvent(`recycler_${recyclerCompany._id}`, 'ASSET_CERTIFIED', {
      assetId: asset._id,
      certificateNumber: certificate.certificateNumber,
      status: ASSET_STATUS.CERTIFIED,
    });

    const populatedCert = await Certificate.findById(certificate._id)
      .populate('asset')
      .populate('organization')
      .populate('recycler');

    return res.status(201).json({
      success: true,
      message: `Digital Recycling Certificate ${certificate.certificateNumber} generated successfully.`,
      certificate: populatedCert,
      asset,
    });
  } catch (error) {
    console.error('[generateCertificate Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};
