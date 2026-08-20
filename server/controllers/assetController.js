import Asset from '../models/Asset.js';
import AuditLog from '../models/AuditLog.js';
import CollectionRecord from '../models/CollectionRecord.js';
import HandoverRecord from '../models/HandoverRecord.js';
import Recycler from '../models/Recycler.js';
import Certificate from '../models/Certificate.js';
import CollectorAssignment from '../models/CollectorAssignment.js';
import generateAssetQRCode from '../utils/qrGenerator.js';
import {
  ASSET_TYPE,
  ASSET_TYPE_VALUES,
  ASSET_CONDITION_VALUES,
  ASSET_STATUS_VALUES,
  ASSET_STATUS,
  AUDIT_ACTION,
  COLLECTION_STATUS,
  USER_ROLE,
} from '../models/enums.js';

const getTypePrefix = (type) => {
  switch (type?.toUpperCase()) {
    case 'COMPUTER':
    case 'DESKTOP':
      return 'COMP';
    case 'LAPTOP':
      return 'LAP';
    case 'PRINTER':
      return 'PRI';
    case 'PROJECTOR':
      return 'PROJ';
    case 'UPS':
      return 'UPS';
    case 'BATTERY':
      return 'BAT';
    case 'MONITOR':
      return 'MON';
    case 'SERVER':
      return 'SRV';
    case 'NETWORKING':
      return 'NET';
    case 'SMARTPHONE':
      return 'MOB';
    case 'PCB':
      return 'PCB';
    default:
      return 'AST';
  }
};

const generateUniqueAssetId = async (type) => {
  const prefix = getTypePrefix(type);
  const regex = new RegExp(`^${prefix}-\\d+$`, 'i');

  const matchingAssets = await Asset.find({ assetId: regex }).select('assetId').lean();

  let maxNum = 0;
  for (const item of matchingAssets) {
    if (item.assetId) {
      const parts = item.assetId.split('-');
      if (parts.length === 2) {
        const num = parseInt(parts[1], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    }
  }

  let nextNum = maxNum + 1;
  let candidateId = `${prefix}-${String(nextNum).padStart(3, '0')}`;

  while (await Asset.exists({ assetId: candidateId })) {
    nextNum++;
    candidateId = `${prefix}-${String(nextNum).padStart(3, '0')}`;
  }

  return candidateId;
};

const generateUniqueCollectionId = async () => {
  const year = new Date().getFullYear();
  const count = await CollectionRecord.countDocuments();
  let nextNum = count + 1;
  let candidateId = `COL-${year}-${String(nextNum).padStart(4, '0')}`;

  while (await CollectionRecord.exists({ collectionId: candidateId })) {
    nextNum++;
    candidateId = `COL-${year}-${String(nextNum).padStart(4, '0')}`;
  }

  return candidateId;
};

const generateUniqueHandoverId = async () => {
  const year = new Date().getFullYear();
  const count = await HandoverRecord.countDocuments();
  let nextNum = count + 1;
  let candidateId = `HND-${year}-${String(nextNum).padStart(4, '0')}`;

  while (await HandoverRecord.exists({ handoverId: candidateId })) {
    nextNum++;
    candidateId = `HND-${year}-${String(nextNum).padStart(4, '0')}`;
  }

  return candidateId;
};

const generateUniqueCertificateNumber = async () => {
  const year = new Date().getFullYear();
  const count = await Certificate.countDocuments();
  let nextNum = count + 1;
  let candidateId = `CERT-${year}-${String(nextNum).padStart(4, '0')}`;

  while (await Certificate.exists({ certificateNumber: candidateId })) {
    nextNum++;
    candidateId = `CERT-${year}-${String(nextNum).padStart(4, '0')}`;
  }

  return candidateId;
};

const ensureAssetQRCode = async (asset) => {
  const isLocal = !asset.qrUrl || asset.qrUrl.includes('localhost:5173') || asset.qrUrl.includes('127.0.0.1:5173');
  if (!asset.qrCode || !asset.qrUrl || asset.qrCode === asset.assetId || isLocal) {
    try {
      const qrResult = await generateAssetQRCode(asset.assetId);
      asset.qrUrl = qrResult.qrUrl;
      asset.qrCode = qrResult.qrCode;
      await asset.save({ validateBeforeSave: false });
    } catch (e) {
      console.warn(`[QR Backfill Warning for ${asset.assetId}]:`, e.message);
    }
  }
  return asset;
};

export const createAsset = async (req, res) => {
  try {
    const {
      name,
      type,
      brand,
      model,
      serialNumber,
      department,
      location,
      purchaseDate,
      condition,
    } = req.body;

    const missingFields = [];
    if (!name?.trim()) missingFields.push('name');
    if (!type?.trim()) missingFields.push('type');
    if (!brand?.trim()) missingFields.push('brand');
    if (!model?.trim()) missingFields.push('model');
    if (!serialNumber?.trim()) missingFields.push('serialNumber');
    if (!department?.trim()) missingFields.push('department');
    if (!location?.trim()) missingFields.push('location');
    if (!purchaseDate) missingFields.push('purchaseDate');
    if (!condition?.trim()) missingFields.push('condition');

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`,
      });
    }

    const formattedType = type.toUpperCase();
    if (!ASSET_TYPE_VALUES.includes(formattedType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid asset type '${type}'. Allowed types: [${ASSET_TYPE_VALUES.join(', ')}]`,
      });
    }

    const formattedCondition = condition.toUpperCase();
    if (!ASSET_CONDITION_VALUES.includes(formattedCondition)) {
      return res.status(400).json({
        success: false,
        message: `Invalid condition '${condition}'. Allowed conditions: [${ASSET_CONDITION_VALUES.join(', ')}]`,
      });
    }

    const parsedDate = new Date(purchaseDate);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid purchase date format provided',
      });
    }

    const formattedSerial = serialNumber.trim().toUpperCase();
    const existingSerial = await Asset.findOne({ serialNumber: formattedSerial });
    if (existingSerial) {
      return res.status(400).json({
        success: false,
        message: `An asset with serial number '${formattedSerial}' already exists (Asset ID: ${existingSerial.assetId})`,
      });
    }

    if (!req.user.organization) {
      return res.status(400).json({
        success: false,
        message: 'Your user account is not linked to an organization. Cannot register asset.',
      });
    }

    const assetId = await generateUniqueAssetId(formattedType);
    const qrResult = await generateAssetQRCode(assetId);

    const newAsset = await Asset.create({
      assetId,
      name: name.trim(),
      type: formattedType,
      brand: brand.trim(),
      model: model.trim(),
      serialNumber: formattedSerial,
      department: department.trim(),
      location: location.trim(),
      purchaseDate: parsedDate,
      condition: formattedCondition,
      status: ASSET_STATUS.ACTIVE,
      qrUrl: qrResult.qrUrl,
      qrCode: qrResult.qrCode,
      createdBy: req.user._id,
      organization: req.user.organization,
    });

    await AuditLog.create({
      asset: newAsset._id,
      action: AUDIT_ACTION.ASSET_CREATED,
      performedBy: req.user._id,
      performedByRole: req.user.role || 'ADMIN',
      newStatus: ASSET_STATUS.ACTIVE,
      remarks: `Asset ${newAsset.assetId} (${newAsset.name}) registered in system`,
      metadata: {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        department: newAsset.department,
        location: newAsset.location,
        purchaseDate: newAsset.purchaseDate,
      },
    });

    return res.status(201).json({
      success: true,
      message: `Asset '${newAsset.name}' registered successfully with ID ${newAsset.assetId}`,
      asset: newAsset,
    });
  } catch (error) {
    console.error('[Create Asset Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error while registering asset',
    });
  }
};

export const getAssets = async (req, res) => {
  try {
    const { search, type, status, department, page = 1, limit = 50 } = req.query;

    const query = {};

    // Phase 2: Strict Organization multi-tenancy scoping
    if (req.user.organization) {
      query.organization = req.user.organization;
    }

    if (type && type !== 'ALL') {
      query.type = type.toUpperCase();
    }

    if (status && status !== 'ALL') {
      query.status = status.toUpperCase();
    }

    if (department && department !== 'ALL') {
      query.department = { $regex: department, $options: 'i' };
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { assetId: searchRegex },
        { name: searchRegex },
        { serialNumber: searchRegex },
        { brand: searchRegex },
        { model: searchRegex },
        { location: searchRegex },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const total = await Asset.countDocuments(query);
    const assets = await Asset.find(query)
      .populate('createdBy', 'name email department')
      .populate('retirementDetails.retiredBy', 'name email role')
      .populate('collectionDetails.collectedBy', 'name email role')
      .populate('handoverDetails.recycler', 'companyName licenseNumber city state')
      .populate('handoverDetails.handedOverBy', 'name email role')
      .populate('receiptDetails.receivedBy', 'name email role')
      .populate('receiptDetails.recycler', 'companyName licenseNumber city state')
      .populate('recyclingDetails.recycledBy', 'name email role')
      .populate('certificateDetails.uploadedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    for (const asset of assets) {
      await ensureAssetQRCode(asset);
    }

    return res.status(200).json({
      success: true,
      count: assets.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      assets,
    });
  } catch (error) {
    console.error('[Get Assets Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error retrieving assets',
    });
  }
};

export const getAssetById = async (req, res) => {
  try {
    const { id } = req.params;

    let asset;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      asset = await Asset.findById(id)
        .populate('createdBy', 'name email department role')
        .populate('organization', 'organizationId name type contactEmail')
        .populate('retirementDetails.retiredBy', 'name email role')
        .populate('maintenanceDetails.currentRequest')
        .populate('maintenanceDetails.problemReportedBy', 'name email role')
        .populate('collectionDetails.collectedBy', 'name email role')
        .populate('collectionDetails.collectionRecord')
        .populate('handoverDetails.recycler', 'recyclerId companyName licenseNumber contactPerson email phone city state verificationStatus')
        .populate('handoverDetails.handedOverBy', 'name email role')
        .populate('receiptDetails.receivedBy', 'name email role')
        .populate('receiptDetails.recycler', 'recyclerId companyName licenseNumber contactPerson email phone city state')
        .populate('recyclingDetails.recycledBy', 'name email role')
        .populate('certificateDetails.uploadedBy', 'name email role');
    } else {
      asset = await Asset.findOne({ assetId: id.toUpperCase() })
        .populate('createdBy', 'name email department role')
        .populate('organization', 'organizationId name type contactEmail')
        .populate('retirementDetails.retiredBy', 'name email role')
        .populate('maintenanceDetails.currentRequest')
        .populate('maintenanceDetails.problemReportedBy', 'name email role')
        .populate('collectionDetails.collectedBy', 'name email role')
        .populate('collectionDetails.collectionRecord')
        .populate('handoverDetails.recycler', 'recyclerId companyName licenseNumber contactPerson email phone city state verificationStatus')
        .populate('handoverDetails.handedOverBy', 'name email role')
        .populate('receiptDetails.receivedBy', 'name email role')
        .populate('receiptDetails.recycler', 'recyclerId companyName licenseNumber contactPerson email phone city state')
        .populate('recyclingDetails.recycledBy', 'name email role')
        .populate('certificateDetails.uploadedBy', 'name email role');
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: `Asset not found for identifier '${id}'`,
      });
    }

    // Organization scoping check
    const userOrgId = req.user.organization?._id ? req.user.organization._id.toString() : req.user.organization?.toString();
    const assetOrgId = asset.organization?._id ? asset.organization._id.toString() : asset.organization?.toString();

    if (
      assetOrgId &&
      userOrgId &&
      assetOrgId !== userOrgId
    ) {
      // Allow RECYCLER and CONTROLLER to view assigned asset details
      if (req.user.role === USER_ROLE.ORGANIZATION_ADMIN || req.user.role === USER_ROLE.MAINTENANCE_STAFF) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: asset belongs to a different organization',
        });
      }
    }

    // Retrieve associated audit history
    const auditLogs = await AuditLog.find({ asset: asset._id })
      .populate('performedBy', 'name email role')
      .populate('recycler', 'recyclerId companyName')
      .sort({ timestamp: 1 });

    return res.status(200).json({
      success: true,
      asset,
      auditLogs,
    });
  } catch (error) {
    console.error('[Get Asset By Id Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error retrieving asset details',
    });
  }
};

/**
 * @desc    Get complete chronological audit trail for a specific asset (Phase 11)
 * @route   GET /api/assets/:id/audit
 * @access  Private
 */
export const getAssetAuditTrail = async (req, res) => {
  try {
    const { id } = req.params;

    let asset = await Asset.findById(id);
    if (!asset) {
      asset = await Asset.findOne({ assetId: id.toUpperCase() });
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    const auditLogs = await AuditLog.find({ asset: asset._id })
      .populate('performedBy', 'name email role department')
      .populate('recycler', 'companyName licenseNumber city state')
      .sort({ timestamp: 1 });

    return res.status(200).json({
      success: true,
      count: auditLogs.length,
      asset: {
        assetId: asset.assetId,
        name: asset.name,
        type: asset.type,
        status: asset.status,
      },
      auditLogs,
    });
  } catch (error) {
    console.error('[Get Asset Audit Trail Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching asset audit trail',
    });
  }
};

export const retireAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { retirementDate, reason, remarks } = req.body;

    let asset = await Asset.findById(id);
    if (!asset) {
      asset = await Asset.findOne({ assetId: id.toUpperCase() });
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    // Phase 2: ACTIVE → RETIRED direct path is removed.
    // Retirement MUST go through the maintenance workflow:
    //   ACTIVE → MAINTENANCE_PENDING → UNDER_INSPECTION →
    //   RECYCLE_RECOMMENDED → RETIREMENT_PENDING → RETIRED
    //
    // This endpoint is now only callable from the maintenance controller
    // (approveRetirement), which sets RETIREMENT_PENDING before calling retire.
    // Direct API calls to retire an ACTIVE asset are rejected.
    if (asset.status !== ASSET_STATUS.RETIREMENT_PENDING) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition! Asset '${asset.assetId}' is currently '${asset.status}'. Direct retirement is not allowed. Assets must go through the maintenance workflow (ACTIVE → MAINTENANCE_PENDING → ... → RETIREMENT_PENDING) before they can be retired. Use POST /api/maintenance/report/:assetId to start the workflow.`,
      });
    }

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Retirement reason is required',
      });
    }

    const parsedDate = retirementDate ? new Date(retirementDate) : new Date();

    asset.status = ASSET_STATUS.RETIRED;
    asset.retirementDetails = {
      retiredAt: parsedDate,
      retiredBy: req.user._id,
      reason: reason.trim(),
      remarks: remarks?.trim() || '',
    };

    const updatedAsset = await asset.save();

    await AuditLog.create({
      asset: updatedAsset._id,
      action: AUDIT_ACTION.ASSET_RETIRED,
      performedBy: req.user._id,
      performedByRole: req.user.role || 'ADMIN',
      previousStatus: ASSET_STATUS.ACTIVE,
      newStatus: ASSET_STATUS.RETIRED,
      remarks: remarks?.trim() || `Asset retired due to: ${reason}`,
      metadata: {
        reason: reason.trim(),
        retirementDate: parsedDate,
        remarks: remarks?.trim() || '',
      },
    });

    return res.status(200).json({
      success: true,
      message: `Asset ${updatedAsset.assetId} successfully RETIRED`,
      asset: updatedAsset,
    });
  } catch (error) {
    console.error('[Retire Asset Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error retiring asset',
    });
  }
};

export const collectAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { collectionDate, storageLocation, conditionAtCollection, remarks } = req.body;

    let asset = await Asset.findById(id);
    if (!asset) {
      asset = await Asset.findOne({ assetId: id.toUpperCase() });
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    if (asset.status !== ASSET_STATUS.RETIRED) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition! Asset '${asset.assetId}' is currently in '${asset.status}' status. Only RETIRED assets can be COLLECTED.`,
      });
    }

    if (!storageLocation || !storageLocation.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Storage location is required for asset collection',
      });
    }

    if (!conditionAtCollection || !conditionAtCollection.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Condition at collection is required',
      });
    }

    const parsedDate = collectionDate ? new Date(collectionDate) : new Date();
    const collectionId = await generateUniqueCollectionId();

    const collectionRecord = await CollectionRecord.create({
      collectionId,
      assets: [asset._id],
      department: asset.department,
      pickupLocation: asset.location,
      collectedBy: req.user._id,
      collectionDate: parsedDate,
      status: 'COLLECTED',
      remarks: remarks?.trim() || `Collection of retired asset ${asset.assetId}`,
    });

    const formattedCondition = conditionAtCollection.toUpperCase();

    asset.status = ASSET_STATUS.COLLECTED;
    asset.location = storageLocation.trim();
    if (ASSET_CONDITION_VALUES.includes(formattedCondition)) {
      asset.condition = formattedCondition;
    }
    asset.collectionDetails = {
      collectedAt: parsedDate,
      collectedBy: req.user._id,
      collectionRecord: collectionRecord._id,
      collectionId,
      storageLocation: storageLocation.trim(),
      conditionAtCollection: formattedCondition,
      remarks: remarks?.trim() || '',
    };

    const updatedAsset = await asset.save();

    await AuditLog.create({
      asset: updatedAsset._id,
      action: AUDIT_ACTION.ASSET_COLLECTED,
      performedBy: req.user._id,
      performedByRole: req.user.role || 'MAINTENANCE',
      previousStatus: ASSET_STATUS.RETIRED,
      newStatus: ASSET_STATUS.COLLECTED,
      remarks: remarks?.trim() || `Asset collected and moved to ${storageLocation}`,
      metadata: {
        collectionId,
        storageLocation: storageLocation.trim(),
        conditionAtCollection: formattedCondition,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Asset ${updatedAsset.assetId} successfully COLLECTED`,
      asset: updatedAsset,
      collectionRecord,
    });
  } catch (error) {
    console.error('[Collect Asset Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error collecting asset',
    });
  }
};

export const handoverAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      recyclerId,
      handoverDate,
      receivedByName,
      proofFile,
      proofFileType,
      remarks,
    } = req.body;

    let asset = await Asset.findById(id);
    if (!asset) {
      asset = await Asset.findOne({ assetId: id.toUpperCase() });
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    if (asset.status !== ASSET_STATUS.COLLECTED) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition! Asset '${asset.assetId}' is currently in '${asset.status}' status. Only assets in COLLECTED status can be handed over to a recycler.`,
      });
    }

    if (!recyclerId) {
      return res.status(400).json({
        success: false,
        message: 'Verified Recycler facility selection is required',
      });
    }

    const recycler = await Recycler.findById(recyclerId);
    if (!recycler) {
      return res.status(400).json({
        success: false,
        message: 'Selected Recycler facility record was not found in system',
      });
    }

    if (recycler.verificationStatus !== 'VERIFIED') {
      return res.status(400).json({
        success: false,
        message: `Handover rejected! Recycler '${recycler.companyName}' has verification status '${recycler.verificationStatus}'. Only VERIFIED recyclers can receive e-waste assets.`,
      });
    }

    if (!proofFile || !proofFile.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Handover proof document/file (PDF or Image) is required',
      });
    }

    const allowedTypes = ['PDF', 'JPG', 'JPEG', 'PNG'];
    const formattedFileType = proofFileType ? proofFileType.toUpperCase() : 'PNG';
    if (!allowedTypes.includes(formattedFileType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid proof file type '${proofFileType}'. Allowed types: [PDF, JPG, JPEG, PNG]`,
      });
    }

    const parsedDate = handoverDate ? new Date(handoverDate) : new Date();

    const handoverId = await generateUniqueHandoverId();

    const handoverRecord = await HandoverRecord.create({
      handoverId,
      asset: asset._id,
      recycler: recycler._id,
      handoverDate: parsedDate,
      handedOverBy: req.user._id,
      receivedByName: receivedByName?.trim() || '',
      proofFile,
      proofFileType: formattedFileType,
      remarks: remarks?.trim() || `Handover of asset ${asset.assetId} to ${recycler.companyName}`,
    });

    asset.status = ASSET_STATUS.HANDED_OVER;
    asset.handoverDetails = {
      handoverDate: parsedDate,
      recycler: recycler._id,
      handedOverBy: req.user._id,
      receivedByName: receivedByName?.trim() || '',
      proofFile,
      proofFileType: formattedFileType,
      remarks: remarks?.trim() || '',
    };

    const updatedAsset = await asset.save();

    await AuditLog.create({
      asset: updatedAsset._id,
      recycler: recycler._id,
      action: AUDIT_ACTION.ASSET_HANDED_OVER,
      performedBy: req.user._id,
      performedByRole: req.user.role || 'MAINTENANCE',
      previousStatus: ASSET_STATUS.COLLECTED,
      newStatus: ASSET_STATUS.HANDED_OVER,
      remarks: remarks?.trim() || `Asset handed over to verified recycler ${recycler.companyName}`,
      metadata: {
        handoverId,
        recyclerCompanyName: recycler.companyName,
        handoverDate: parsedDate,
        proofFileType: formattedFileType,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Asset ${updatedAsset.assetId} successfully HANDED OVER to verified recycler ${recycler.companyName}`,
      asset: updatedAsset,
      handoverRecord,
    });
  } catch (error) {
    console.error('[Handover Asset Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error processing asset handover',
    });
  }
};

export const confirmReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const { remarks, confirmationDate } = req.body;

    let asset = await Asset.findById(id);
    if (!asset) {
      asset = await Asset.findOne({ assetId: id.toUpperCase() });
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    if (asset.status !== ASSET_STATUS.HANDED_OVER) {
      return res.status(400).json({
        success: false,
        message: `Cannot confirm receipt! Asset '${asset.assetId}' is currently in '${asset.status}' status. Only assets in HANDED_OVER status can be confirmed by a recycler.`,
      });
    }

    if (req.user.role === USER_ROLE.RECYCLER_ADMIN) {
      const userRecycler = await Recycler.findOne({
        $or: [{ _id: req.user.recyclerCompany }, { user: req.user._id }, { email: req.user.email }],
      });

      const assignedRecyclerId = asset.handoverDetails?.recycler?.toString();

      if (userRecycler && assignedRecyclerId && assignedRecyclerId !== userRecycler._id.toString()) {
        return res.status(403).json({
          success: false,
          message: `Unauthorized! Asset '${asset.assetId}' was handed over to another recycler facility and cannot be confirmed by your account.`,
        });
      }
    }

    const parsedDate = confirmationDate ? new Date(confirmationDate) : new Date();

    asset.status = ASSET_STATUS.RECEIVED;
    asset.receiptDetails = {
      receivedAt: parsedDate,
      receivedBy: req.user._id,
      recycler: asset.handoverDetails?.recycler,
      remarks: remarks?.trim() || '',
    };

    const updatedAsset = await asset.save();

    await AuditLog.create({
      asset: updatedAsset._id,
      recycler: asset.handoverDetails?.recycler,
      action: AUDIT_ACTION.ASSET_RECEIVED,
      performedBy: req.user._id,
      performedByRole: req.user.role || 'RECYCLER',
      previousStatus: ASSET_STATUS.HANDED_OVER,
      newStatus: ASSET_STATUS.RECEIVED,
      remarks: remarks?.trim() || `Receipt confirmed by verified recycler`,
      metadata: {
        confirmationDate: parsedDate,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Receipt confirmed for asset ${updatedAsset.assetId}. Status updated to RECEIVED.`,
      asset: updatedAsset,
    });
  } catch (error) {
    console.error('[Confirm Receipt Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error confirming asset receipt',
    });
  }
};

export const recycleAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { recyclingDate, recyclingMethod, materialCategory, remarks } = req.body;

    let asset = await Asset.findById(id);
    if (!asset) {
      asset = await Asset.findOne({ assetId: id.toUpperCase() });
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    if (asset.status !== ASSET_STATUS.RECEIVED) {
      return res.status(400).json({
        success: false,
        message: `Cannot mark as recycled! Asset '${asset.assetId}' is currently in '${asset.status}' status. Only assets in RECEIVED status can be marked as RECYCLED.`,
      });
    }

    if (req.user.role === USER_ROLE.RECYCLER_ADMIN) {
      const userRecycler = await Recycler.findOne({
        $or: [{ _id: req.user.recyclerCompany }, { user: req.user._id }, { email: req.user.email }],
      });

      const assignedRecyclerId = asset.handoverDetails?.recycler?.toString();

      if (userRecycler && assignedRecyclerId && assignedRecyclerId !== userRecycler._id.toString()) {
        return res.status(403).json({
          success: false,
          message: `Unauthorized! Asset '${asset.assetId}' is assigned to another recycler facility and cannot be recycled by your account.`,
        });
      }
    }

    const parsedDate = recyclingDate ? new Date(recyclingDate) : new Date();

    asset.status = ASSET_STATUS.RECYCLED;
    asset.recyclingDetails = {
      recycledAt: parsedDate,
      recycledBy: req.user._id,
      recyclingMethod: recyclingMethod?.trim() || 'Hydrometallurgical & Smelting',
      materialCategory: materialCategory?.trim() || 'Precious Metals & PCBs',
      remarks: remarks?.trim() || '',
    };

    const updatedAsset = await asset.save();

    await AuditLog.create({
      asset: updatedAsset._id,
      recycler: asset.handoverDetails?.recycler,
      action: AUDIT_ACTION.ASSET_RECYCLED,
      performedBy: req.user._id,
      performedByRole: req.user.role || 'RECYCLER',
      previousStatus: ASSET_STATUS.RECEIVED,
      newStatus: ASSET_STATUS.RECYCLED,
      remarks: remarks?.trim() || `Hardware recycling completed via ${recyclingMethod || 'standard process'}`,
      metadata: {
        recyclingMethod: recyclingMethod?.trim() || '',
        materialCategory: materialCategory?.trim() || '',
        recycledAt: parsedDate,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Asset ${updatedAsset.assetId} successfully marked as RECYCLED`,
      asset: updatedAsset,
    });
  } catch (error) {
    console.error('[Recycle Asset Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error processing asset recycling',
    });
  }
};

export const uploadCertificate = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      certificateNumber,
      certificateDate,
      certificateFile,
      certificateFileType,
      remarks,
    } = req.body;

    let asset = await Asset.findById(id);
    if (!asset) {
      asset = await Asset.findOne({ assetId: id.toUpperCase() });
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    if (asset.status !== ASSET_STATUS.RECYCLED) {
      return res.status(400).json({
        success: false,
        message: `Cannot upload certificate! Asset '${asset.assetId}' is currently in '${asset.status}' status. Only assets in RECYCLED status can receive a final certificate.`,
      });
    }

    if (req.user.role === USER_ROLE.RECYCLER_ADMIN) {
      const userRecycler = await Recycler.findOne({
        $or: [{ _id: req.user.recyclerCompany }, { user: req.user._id }, { email: req.user.email }],
      });

      const assignedRecyclerId = asset.handoverDetails?.recycler?.toString();

      if (userRecycler && assignedRecyclerId && assignedRecyclerId !== userRecycler._id.toString()) {
        return res.status(403).json({
          success: false,
          message: `Unauthorized! Asset '${asset.assetId}' is assigned to another recycler facility.`,
        });
      }
    }

    if (!certificateFile || !certificateFile.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Recycling Certificate document file (PDF or Image) is required',
      });
    }

    const allowedTypes = ['PDF', 'JPG', 'JPEG', 'PNG'];
    const formattedFileType = certificateFileType ? certificateFileType.toUpperCase() : 'PDF';
    if (!allowedTypes.includes(formattedFileType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid certificate file type '${certificateFileType}'. Allowed types: [PDF, JPG, JPEG, PNG]`,
      });
    }

    const certNo = certificateNumber?.trim() || (await generateUniqueCertificateNumber());
    const parsedDate = certificateDate ? new Date(certificateDate) : new Date();

    const recyclerId = asset.handoverDetails?.recycler || req.user._id;

    const certDoc = await Certificate.create({
      certificateNumber: certNo,
      asset: asset._id,
      recycler: recyclerId,
      certificateDate: parsedDate,
      certificateUrl: certificateFile,
      certificateFileType: formattedFileType,
      uploadedBy: req.user._id,
      remarks: remarks?.trim() || `Official Recycling Certificate for ${asset.assetId}`,
    });

    asset.status = ASSET_STATUS.CERTIFIED;
    asset.certificateDetails = {
      certificate: certDoc._id,
      certificateNumber: certNo,
      certificateDate: parsedDate,
      certificateUrl: certificateFile,
      certificateFileType: formattedFileType,
      issuedAt: new Date(),
      uploadedBy: req.user._id,
      remarks: remarks?.trim() || '',
    };

    const updatedAsset = await asset.save();

    await AuditLog.create({
      asset: updatedAsset._id,
      recycler: recyclerId,
      action: AUDIT_ACTION.CERTIFICATE_UPLOADED,
      performedBy: req.user._id,
      performedByRole: req.user.role || 'RECYCLER',
      previousStatus: ASSET_STATUS.RECYCLED,
      newStatus: ASSET_STATUS.CERTIFIED,
      remarks: remarks?.trim() || `Official CPCB Recycling Certificate '${certNo}' uploaded`,
      metadata: {
        certificateNumber: certNo,
        certificateDate: parsedDate,
        certificateFileType: formattedFileType,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Official Recycling Certificate '${certNo}' uploaded. Asset status updated to CERTIFIED.`,
      asset: updatedAsset,
      certificate: certDoc,
    });
  } catch (error) {
    console.error('[Upload Certificate Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error uploading recycling certificate',
    });
  }
};

export const getRecyclerHandovers = async (req, res) => {
  try {
    const { status, search } = req.query;

    let userRecycler = null;
    if (req.user.role === USER_ROLE.RECYCLER_ADMIN) {
      if (req.user.recyclerCompany) {
        userRecycler = await Recycler.findById(req.user.recyclerCompany);
      }
      if (!userRecycler) {
        userRecycler = await Recycler.findOne({
          $or: [{ user: req.user._id }, { email: req.user.email }],
        });
      }
    }

    if (!userRecycler && req.user.role === USER_ROLE.RECYCLER_ADMIN) {
      return res.status(403).json({
        success: false,
        message: 'No Recycler Company associated with your account',
      });
    }

    // Find all delivered assignment asset IDs for this recycler company
    let assignmentAssetIds = [];
    if (userRecycler) {
      const deliveredAssignments = await CollectorAssignment.find({
        recyclerCompany: userRecycler._id,
        status: 'DELIVERED',
      }).select('asset');
      assignmentAssetIds = deliveredAssignments.map((a) => a.asset);
    }

    let query = {};
    if (userRecycler) {
      query.$or = [
        { 'handoverDetails.recycler': userRecycler._id },
        { 'receiptDetails.recycler': userRecycler._id },
        { _id: { $in: assignmentAssetIds } },
      ];
    }

    if (status && status !== 'ALL') {
      query.status = status.toUpperCase();
    } else {
      query.status = { $in: ['HANDED_OVER', 'RECEIVED', 'RECYCLING_IN_PROGRESS', 'RECYCLED', 'CERTIFIED'] };
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      const searchConditions = [
        { assetId: searchRegex },
        { name: searchRegex },
        { serialNumber: searchRegex },
        { brand: searchRegex },
        { model: searchRegex },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchConditions }];
        delete query.$or;
      } else {
        query.$or = searchConditions;
      }
    }

    const assets = await Asset.find(query)
      .populate('createdBy', 'name email department')
      .populate('organization', 'organizationId name type')
      .populate('handoverDetails.recycler', 'recyclerId companyName licenseNumber city state')
      .populate('handoverDetails.handedOverBy', 'name email role')
      .populate('receiptDetails.receivedBy', 'name email role')
      .populate('receiptDetails.recycler', 'recyclerId companyName licenseNumber city state')
      .populate('recyclingDetails.recycledBy', 'name email role')
      .populate('certificateDetails.uploadedBy', 'name email role')
      .sort({ updatedAt: -1 });

    const pendingAssets = assets.filter((a) => a.status === 'HANDED_OVER');
    const receivedAssets = assets.filter((a) => a.status === 'RECEIVED');
    const recyclingAssets = assets.filter((a) => a.status === 'RECYCLING_IN_PROGRESS');
    const recycledAssets = assets.filter((a) => a.status === 'RECYCLED');
    const certifiedAssets = assets.filter((a) => a.status === 'CERTIFIED');

    return res.status(200).json({
      success: true,
      recyclerCompany: userRecycler,
      pendingCount: pendingAssets.length,
      receivedCount: receivedAssets.length,
      recyclingCount: recyclingAssets.length,
      recycledCount: recycledAssets.length,
      certifiedCount: certifiedAssets.length,
      totalCount: assets.length,
      // Canonical response arrays
      pendingAssets,
      receivedAssets,
      recyclingAssets,
      recycledAssets,
      certifiedAssets,
      // Compatibility aliases
      pending: pendingAssets,
      received: receivedAssets,
      recycling: recyclingAssets,
      recycled: recycledAssets,
      certified: certifiedAssets,
      assets,
    });
  } catch (error) {
    console.error('[Get Recycler Handovers Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching recycler handovers',
    });
  }
};

export const getPublicAsset = async (req, res) => {
  try {
    const { assetId } = req.params;

    if (!assetId || !assetId.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Asset ID parameter is required',
      });
    }

    const searchId = assetId.trim().toUpperCase();
    let asset = await Asset.findOne({ assetId: searchId })
      .populate('handoverDetails.recycler', 'companyName licenseNumber city state')
      .populate('certificateDetails.uploadedBy', 'name email role');

    if (!asset && assetId.match(/^[0-9a-fA-F]{24}$/)) {
      asset = await Asset.findById(assetId)
        .populate('handoverDetails.recycler', 'companyName licenseNumber city state')
        .populate('certificateDetails.uploadedBy', 'name email role');
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: `No hardware asset found matching QR reference code '${assetId}'`,
      });
    }

    await ensureAssetQRCode(asset);

    return res.status(200).json({
      success: true,
      asset: {
        assetId: asset.assetId,
        name: asset.name,
        type: asset.type,
        brand: asset.brand,
        model: asset.model,
        serialNumber: asset.serialNumber,
        department: asset.department,
        location: asset.location,
        condition: asset.condition,
        status: asset.status,
        purchaseDate: asset.purchaseDate,
        createdAt: asset.createdAt,
        qrUrl: asset.qrUrl,
        qrCode: asset.qrCode,
        recycler: asset.handoverDetails?.recycler,
        certificate: asset.certificateDetails,
        recycling: asset.recyclingDetails,
      },
    });
  } catch (error) {
    console.error('[Get Public Asset Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving public asset verification data',
    });
  }
};

export const updateAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      type,
      brand,
      model,
      serialNumber,
      department,
      location,
      purchaseDate,
      condition,
      status,
    } = req.body;

    let asset = await Asset.findById(id);
    if (!asset) {
      asset = await Asset.findOne({ assetId: id.toUpperCase() });
    }

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    if (serialNumber && serialNumber.trim().toUpperCase() !== asset.serialNumber) {
      const formattedSerial = serialNumber.trim().toUpperCase();
      const existingSerial = await Asset.findOne({
        serialNumber: formattedSerial,
        _id: { $ne: asset._id },
      });

      if (existingSerial) {
        return res.status(400).json({
          success: false,
          message: `Serial number '${formattedSerial}' is already assigned to asset ${existingSerial.assetId}`,
        });
      }
      asset.serialNumber = formattedSerial;
    }

    if (name) asset.name = name.trim();
    if (type && ASSET_TYPE_VALUES.includes(type.toUpperCase())) {
      asset.type = type.toUpperCase();
    }
    if (brand) asset.brand = brand.trim();
    if (model) asset.model = model.trim();
    if (department) asset.department = department.trim();
    if (location) asset.location = location.trim();
    if (purchaseDate) {
      const parsedDate = new Date(purchaseDate);
      if (!isNaN(parsedDate.getTime())) {
        asset.purchaseDate = parsedDate;
      }
    }
    if (condition && ASSET_CONDITION_VALUES.includes(condition.toUpperCase())) {
      asset.condition = condition.toUpperCase();
    }
    // NOTE: Direct status mutation via generic update endpoint is strictly disallowed.
    // Status transitions must follow explicit workflow endpoints.

    await ensureAssetQRCode(asset);

    const updatedAsset = await asset.save();

    await AuditLog.create({
      asset: updatedAsset._id,
      action: AUDIT_ACTION.ASSET_UPDATED,
      performedBy: req.user._id,
      performedByRole: req.user.role || 'ADMIN',
      newStatus: updatedAsset.status,
      remarks: `Asset ${updatedAsset.assetId} updated by ${req.user.name}`,
    });

    return res.status(200).json({
      success: true,
      message: `Asset ${updatedAsset.assetId} updated successfully`,
      asset: updatedAsset,
    });
  } catch (error) {
    console.error('[Update Asset Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error updating asset',
    });
  }
};
