import Recycler from '../models/Recycler.js';
import AuditLog from '../models/AuditLog.js';
import { RECYCLER_VERIFICATION_STATUS, AUDIT_ACTION } from '../models/enums.js';

/**
 * @desc    Create a new Recycler facility (ADMIN only)
 * @route   POST /api/recyclers
 * @access  Private / ADMIN
 */
export const createRecycler = async (req, res) => {
  try {
    const {
      companyName,
      recyclerId,
      licenseNumber,
      contactPerson,
      email,
      phone,
      address,
      city,
      state,
      documents,
      remarks,
    } = req.body;

    // Validate Required Fields
    const missingFields = [];
    if (!companyName?.trim()) missingFields.push('companyName');
    if (!licenseNumber?.trim()) missingFields.push('licenseNumber');
    if (!contactPerson?.trim()) missingFields.push('contactPerson');
    if (!email?.trim()) missingFields.push('email');
    if (!phone?.trim()) missingFields.push('phone');
    if (!address?.trim()) missingFields.push('address');
    if (!city?.trim()) missingFields.push('city');
    if (!state?.trim()) missingFields.push('state');

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`,
      });
    }

    // Check for duplicate License Number
    const formattedLicense = licenseNumber.trim().toUpperCase();
    const existingLicense = await Recycler.findOne({ licenseNumber: formattedLicense });
    if (existingLicense) {
      return res.status(400).json({
        success: false,
        message: `A recycler facility with license number '${formattedLicense}' already exists (${existingLicense.companyName})`,
      });
    }

    // Create Recycler
    const newRecycler = await Recycler.create({
      companyName: companyName.trim(),
      recyclerId: recyclerId ? recyclerId.trim() : `RCL-${Date.now()}`,
      licenseNumber: formattedLicense,
      contactPerson: contactPerson.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      verificationStatus: RECYCLER_VERIFICATION_STATUS.PENDING,
      documents: Array.isArray(documents) ? documents : [],
      remarks: remarks?.trim() || '',
    });

    // Create Audit Log: RECYCLER_CREATED
    await AuditLog.create({
      recycler: newRecycler._id,
      action: AUDIT_ACTION.RECYCLER_CREATED,
      performedBy: req.user._id,
      remarks: `Recycler '${newRecycler.companyName}' registered (License: ${newRecycler.licenseNumber})`,
      metadata: {
        recyclerId: newRecycler._id,
        licenseNumber: newRecycler.licenseNumber,
        companyName: newRecycler.companyName,
      },
    });

    return res.status(201).json({
      success: true,
      message: `Recycler '${newRecycler.companyName}' registered successfully`,
      recycler: newRecycler,
    });
  } catch (error) {
    console.error('[Create Recycler Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error while registering recycler',
    });
  }
};

/**
 * @desc    Get all recyclers with filters (status, search, category, serviceAvailable) & pagination
 * @route   GET /api/recyclers
 * @access  Private
 */
export const getRecyclers = async (req, res) => {
  try {
    const { search, status, category, serviceAvailable, page = 1, limit = 50 } = req.query;

    const query = {};

    if (status && status !== 'ALL') {
      query.verificationStatus = status.toUpperCase();
    }

    // Phase 3: filter by accepted e-waste category
    if (category && category !== 'ALL') {
      query.acceptedCategories = category.toUpperCase();
    }

    // Phase 3: filter by service availability
    if (serviceAvailable === 'true') {
      query.serviceAvailable = true;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { companyName: searchRegex },
        { licenseNumber: searchRegex },
        { contactPerson: searchRegex },
        { city: searchRegex },
        { state: searchRegex },
        { email: searchRegex },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const total = await Recycler.countDocuments(query);
    const recyclers = await Recycler.find(query)
      .populate('verifiedBy', 'name email role')
      .sort({ verificationStatus: 1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      count: recyclers.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      recyclers,
    });
  } catch (error) {
    console.error('[Get Recyclers Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error retrieving recyclers',
    });
  }
};

/**
 * @desc    Get single recycler details by ID
 * @route   GET /api/recyclers/:id
 * @access  Private
 */
export const getRecyclerById = async (req, res) => {
  try {
    const { id } = req.params;

    const recycler = await Recycler.findById(id).populate('verifiedBy', 'name email role');
    if (!recycler) {
      return res.status(404).json({
        success: false,
        message: 'Recycler facility not found',
      });
    }

    return res.status(200).json({
      success: true,
      recycler,
    });
  } catch (error) {
    console.error('[Get Recycler By Id Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error fetching recycler details',
    });
  }
};

/**
 * @desc    Update recycler facility details (ADMIN only)
 * @route   PUT /api/recyclers/:id
 * @access  Private / ADMIN
 */
export const updateRecycler = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      companyName,
      licenseNumber,
      contactPerson,
      email,
      phone,
      address,
      city,
      state,
      documents,
      remarks,
      acceptedCategories,
      serviceAvailable,
    } = req.body;

    const recycler = await Recycler.findById(id);
    if (!recycler) {
      return res.status(404).json({
        success: false,
        message: 'Recycler facility not found',
      });
    }

    // License duplicate check
    if (licenseNumber && licenseNumber.trim().toUpperCase() !== recycler.licenseNumber) {
      const formattedLicense = licenseNumber.trim().toUpperCase();
      const existingLicense = await Recycler.findOne({
        licenseNumber: formattedLicense,
        _id: { $ne: recycler._id },
      });
      if (existingLicense) {
        return res.status(400).json({
          success: false,
          message: `License number '${formattedLicense}' is already assigned to ${existingLicense.companyName}`,
        });
      }
      recycler.licenseNumber = formattedLicense;
    }

    if (companyName) recycler.companyName = companyName.trim();
    if (contactPerson) recycler.contactPerson = contactPerson.trim();
    if (email) recycler.email = email.trim().toLowerCase();
    if (phone) recycler.phone = phone.trim();
    if (address) recycler.address = address.trim();
    if (city) recycler.city = city.trim();
    if (state) recycler.state = state.trim();
    if (Array.isArray(documents)) recycler.documents = documents;
    if (remarks !== undefined) recycler.remarks = remarks.trim();
    // Phase 3 fields
    if (Array.isArray(acceptedCategories)) recycler.acceptedCategories = acceptedCategories;
    if (serviceAvailable !== undefined) recycler.serviceAvailable = Boolean(serviceAvailable);

    const updatedRecycler = await recycler.save();

    return res.status(200).json({
      success: true,
      message: `Recycler '${updatedRecycler.companyName}' updated successfully`,
      recycler: updatedRecycler,
    });
  } catch (error) {
    console.error('[Update Recycler Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error updating recycler',
    });
  }
};

/**
 * @desc    Verify or Reject a Recycler (ADMIN only)
 * @route   PATCH /api/recyclers/:id/verify
 * @access  Private / ADMIN
 */
export const verifyRecycler = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remarks } = req.body;

    const recycler = await Recycler.findById(id);
    if (!recycler) {
      return res.status(404).json({
        success: false,
        message: 'Recycler facility not found',
      });
    }

    const targetStatus = status ? status.toUpperCase() : 'VERIFIED';
    if (!['VERIFIED', 'REJECTED'].includes(targetStatus)) {
      return res.status(400).json({
        success: false,
        message: "Status must be either 'VERIFIED' or 'REJECTED'",
      });
    }

    recycler.verificationStatus = targetStatus;
    recycler.verificationDate = new Date();
    recycler.verifiedBy = req.user._id;
    if (targetStatus === 'VERIFIED') {
      if (!recycler.licenseNumber || recycler.licenseNumber.startsWith('PEND-') || recycler.licenseNumber.includes('PENDING')) {
        recycler.licenseNumber = `CPCB-VERIFIED-${recycler.recyclerId || Date.now().toString().slice(-4)}`;
      }
    }
    if (remarks) recycler.remarks = remarks.trim();

    const updatedRecycler = await recycler.save();

    // Mandatory Audit Log: RECYCLER_VERIFIED or RECYCLER_REJECTED
    const auditAction =
      targetStatus === 'VERIFIED'
        ? AUDIT_ACTION.RECYCLER_VERIFIED
        : AUDIT_ACTION.RECYCLER_REJECTED;

    await AuditLog.create({
      recycler: updatedRecycler._id,
      action: auditAction,
      performedBy: req.user._id,
      remarks: remarks?.trim() || `Recycler verification status set to ${targetStatus}`,
      metadata: {
        recyclerId: updatedRecycler._id,
        licenseNumber: updatedRecycler.licenseNumber,
        verificationStatus: targetStatus,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Recycler '${updatedRecycler.companyName}' is now ${targetStatus}`,
      recycler: updatedRecycler,
    });
  } catch (error) {
    console.error('[Verify Recycler Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error verifying recycler',
    });
  }
};

/**
 * @desc    Suspend or Reactivate a Recycler (ADMIN only)
 * @route   PATCH /api/recyclers/:id/suspend
 * @access  Private / ADMIN
 */
export const suspendRecycler = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, remarks } = req.body; // action: 'SUSPEND' or 'REACTIVATE'

    const recycler = await Recycler.findById(id);
    if (!recycler) {
      return res.status(404).json({
        success: false,
        message: 'Recycler facility not found',
      });
    }

    const isSuspend = action?.toUpperCase() === 'SUSPEND' || req.body.status === 'SUSPENDED';
    const targetStatus = isSuspend ? 'SUSPENDED' : 'VERIFIED';

    recycler.verificationStatus = targetStatus;
    if (remarks) recycler.remarks = remarks.trim();

    const updatedRecycler = await recycler.save();

    const auditAction = isSuspend ? AUDIT_ACTION.RECYCLER_SUSPENDED : AUDIT_ACTION.RECYCLER_VERIFIED;

    await AuditLog.create({
      recycler: updatedRecycler._id,
      action: auditAction,
      performedBy: req.user._id,
      remarks: remarks?.trim() || `Recycler license ${isSuspend ? 'SUSPENDED' : 'REACTIVATED'}`,
      metadata: {
        recyclerId: updatedRecycler._id,
        licenseNumber: updatedRecycler.licenseNumber,
        verificationStatus: targetStatus,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Recycler '${updatedRecycler.companyName}' status updated to ${targetStatus}`,
      recycler: updatedRecycler,
    });
  } catch (error) {
    console.error('[Suspend Recycler Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error updating recycler suspension status',
    });
  }
};
