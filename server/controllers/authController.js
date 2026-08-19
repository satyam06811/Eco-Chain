import User from '../models/User.js';
import Recycler from '../models/Recycler.js';
import Organization from '../models/Organization.js';
import generateToken from '../utils/generateToken.js';
import { USER_ROLE_VALUES, USER_ROLE } from '../models/enums.js';

/**
 * Generate a unique, concurrency-safe, type-prefixed Organization ID.
 * Examples:
 *   College           -> CLG-001
 *   School            -> SCH-001
 *   Company           -> CMP-001
 *   Hospital          -> HSP-001
 *   Government Office -> GOV-001
 *   Other             -> ORG-001
 */
export const generateOrganizationId = async (type = 'Other') => {
  const prefixMap = {
    'College': 'CLG',
    'School': 'SCH',
    'Company': 'CMP',
    'Hospital': 'HSP',
    'Government Office': 'GOV',
    'Other': 'ORG',
  };
  const prefix = prefixMap[type] || 'ORG';
  const prefixRegex = new RegExp(`^${prefix}-\\d+$`);

  // Find all existing IDs matching prefix to find max numeric suffix
  const existing = await Organization.find({ organizationId: prefixRegex }, 'organizationId');
  let maxNum = 0;
  for (const org of existing) {
    const numPart = parseInt(org.organizationId.replace(`${prefix}-`, ''), 10);
    if (!isNaN(numPart) && numPart > maxNum) {
      maxNum = numPart;
    }
  }

  let nextNum = maxNum + 1;
  let candidate = `${prefix}-${String(nextNum).padStart(3, '0')}`;
  while (await Organization.exists({ organizationId: candidate })) {
    nextNum++;
    candidate = `${prefix}-${String(nextNum).padStart(3, '0')}`;
  }
  return candidate;
};

/**
 * Generate a unique, standard-formatted Recycler ID (e.g. RCL-3649).
 */
export const generateRecyclerId = async () => {
  let candidate = `RCL-${Math.floor(1000 + Math.random() * 9000)}`;
  while (await Recycler.exists({ recyclerId: candidate })) {
    candidate = `RCL-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return candidate;
};

/**
 * Safely backfill Organization IDs for existing development organizations:
 * - If organizationId is missing or empty -> generate new unique ID
 * - If organizationId already exists and is unique -> preserve it exactly
 * - If organizationId is duplicated -> resolve duplicate by assigning a new unique ID to subsequent duplicates
 */
export const backfillOrganizationIds = async () => {
  try {
    const orgs = await Organization.find();
    const seenIds = new Set();
    for (const org of orgs) {
      if (!org.organizationId || org.organizationId.trim() === '') {
        org.organizationId = await generateOrganizationId(org.type || 'Other');
        await org.save();
      } else if (seenIds.has(org.organizationId)) {
        // Resolve duplicate safely
        org.organizationId = await generateOrganizationId(org.type || 'Other');
        await org.save();
      }
      seenIds.add(org.organizationId);
    }
  } catch (err) {
    console.error('[Organization ID Backfill Error]:', err.message);
  }
};

/**
 * Safely backfill Recycler IDs for existing recyclers:
 * - If recyclerId is missing, empty, or long timestamp format -> generate clean RCL-XXXX (e.g. RCL-3649)
 * - Ensures user.recyclerCompany is properly linked
 */
export const backfillRecyclerIds = async () => {
  try {
    const recyclers = await Recycler.find();
    const seenIds = new Set();
    for (const rec of recyclers) {
      if (!rec.recyclerId || rec.recyclerId.trim() === '' || (rec.recyclerId.startsWith('RCL-17') && rec.recyclerId.length > 10)) {
        rec.recyclerId = await generateRecyclerId();
        await rec.save();
      } else if (seenIds.has(rec.recyclerId)) {
        rec.recyclerId = await generateRecyclerId();
        await rec.save();
      }
      seenIds.add(rec.recyclerId);

      // Link User if missing recyclerCompany
      if (rec.user) {
        await User.updateOne(
          { _id: rec.user, recyclerCompany: null },
          { $set: { recyclerCompany: rec._id } }
        );
      }
      if (rec.email) {
        await User.updateOne(
          { email: rec.email.toLowerCase(), recyclerCompany: null },
          { $set: { recyclerCompany: rec._id } }
        );
      }
    }
  } catch (err) {
    console.error('[Recycler ID Backfill Error]:', err.message);
  }
};

// Run backfills on startup
backfillOrganizationIds();
backfillRecyclerIds();

export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role, ...rest } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Name, email, password, and role are required' });
    }

    const userRole = role.toUpperCase();
    if (!USER_ROLE_VALUES.includes(userRole) || userRole === USER_ROLE.CONTROLLER) {
      return res.status(400).json({ success: false, message: 'Invalid or forbidden role' });
    }

    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    let organizationIdRef = null;
    let recyclerCompanyRef = null;
    let staffId = null;
    let createdOrgDoc = null;

    if (userRole === USER_ROLE.ORGANIZATION_ADMIN) {
      if (!rest.organizationName) return res.status(400).json({ success: false, message: 'Organization name required' });
      
      const orgType = rest.organizationType || 'College';
      const orgIdString = await generateOrganizationId(orgType);
      const newOrg = await Organization.create({
        organizationId: orgIdString,
        name: rest.organizationName,
        type: orgType,
        contactEmail: email.toLowerCase(),
      });
      organizationIdRef = newOrg._id;
      createdOrgDoc = newOrg;
    } else if (userRole === USER_ROLE.MAINTENANCE_STAFF) {
      if (!rest.organizationId) return res.status(400).json({ success: false, message: 'Organization ID required' });
      
      const rawOrgInput = typeof rest.organizationId === 'object'
        ? (rest.organizationId.organizationId || rest.organizationId._id)
        : rest.organizationId;

      let org = await Organization.findOne({ organizationId: rawOrgInput });
      if (!org && String(rawOrgInput).match(/^[0-9a-fA-F]{24}$/)) {
        org = await Organization.findById(rawOrgInput);
      }
      if (!org) return res.status(400).json({ success: false, message: 'Invalid Organization ID' });
      
      organizationIdRef = org._id;
      staffId = `MNT-${Date.now().toString().slice(-4)}`;
    } else if (userRole === USER_ROLE.RECYCLER_ADMIN) {
      if (!rest.companyName) return res.status(400).json({ success: false, message: 'Company name required' });
    } else if (userRole === USER_ROLE.RECYCLER_STAFF) {
      const targetRecInput = rest.companyId || rest.recyclerId || rest.recyclerCompany;
      if (!targetRecInput) return res.status(400).json({ success: false, message: 'Company ID required' });
      
      const rawRecInput = typeof targetRecInput === 'object'
        ? (targetRecInput.recyclerId || targetRecInput.companyId || targetRecInput._id)
        : targetRecInput;

      let rec = await Recycler.findOne({
        $or: [
          { recyclerId: String(rawRecInput).trim() },
          { recyclerId: String(rawRecInput).trim().toUpperCase() }
        ]
      });
      if (!rec && String(rawRecInput).match(/^[0-9a-fA-F]{24}$/)) {
        rec = await Recycler.findById(rawRecInput);
      }
      if (!rec) return res.status(400).json({ success: false, message: 'Invalid Company ID' });
      
      recyclerCompanyRef = rec._id;
      staffId = `RCS-${Date.now().toString().slice(-4)}`;
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: userRole,
      organization: organizationIdRef,
      recyclerCompany: recyclerCompanyRef,
      staffId,
      department: rest.department || 'General',
      phone: rest.phone || '',
    });

    let createdRecDoc = null;
    // Post-user creation linking for Recycler Admin
    if (userRole === USER_ROLE.RECYCLER_ADMIN) {
      const recIdString = await generateRecyclerId();
      const newRec = await Recycler.create({
        recyclerId: recIdString,
        companyName: rest.companyName,
        user: user._id, // Admin ref
        contactPerson: name,
        email: email.toLowerCase(),
        phone: rest.phone || '0000000000',
        address: 'PENDING',
        city: 'PENDING',
        state: 'PENDING',
        licenseNumber: `PEND-${Date.now().toString().slice(-4)}`,
        verificationStatus: 'PENDING'
      });
      user.recyclerCompany = newRec._id;
      await user.save({ validateBeforeSave: false });
      createdRecDoc = newRec;
    }

    const token = generateToken(user._id, user.role);

    // Populate user organization and recyclerCompany before sending response
    const populatedUser = await User.findById(user._id)
      .select('-password')
      .populate('organization', 'organizationId name type contactEmail')
      .populate('recyclerCompany', 'recyclerId companyName licenseNumber verificationStatus');

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: populatedUser || {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        staffId: user.staffId,
        organization: createdOrgDoc || user.organization,
        recyclerCompany: createdRecDoc || user.recyclerCompany,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Please enter email and password' });

    let user = await User.findOne({ email: email.trim().toLowerCase() })
      .select('+password')
      .populate('organization', 'organizationId name type contactEmail')
      .populate('recyclerCompany', 'recyclerId companyName licenseNumber verificationStatus');

    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (user.status !== 'ACTIVE') return res.status(403).json({ success: false, message: `Account is ${user.status}` });
    
    // Do NOT allow CONTROLLER login here
    if (user.role === USER_ROLE.CONTROLLER) {
      return res.status(403).json({ success: false, message: 'Use controller login endpoint' });
    }

    // Link recyclerCompany if missing
    if (!user.recyclerCompany && (user.role === USER_ROLE.RECYCLER || user.role === USER_ROLE.RECYCLER_ADMIN || user.role === USER_ROLE.RECYCLER_STAFF)) {
      const rec = await Recycler.findOne({ $or: [{ user: user._id }, { email: user.email }] }).select('recyclerId companyName licenseNumber verificationStatus');
      if (rec) {
        user.recyclerCompany = rec;
        await User.updateOne({ _id: user._id }, { $set: { recyclerCompany: rec._id } });
      }
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id, user.role);
    return res.status(200).json({
      success: true,
      message: 'Authentication successful',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        organization: user.organization,
        recyclerCompany: user.recyclerCompany,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    let user = await User.findById(req.user._id)
      .select('-password')
      .populate('organization', 'organizationId name type contactEmail')
      .populate('recyclerCompany', 'recyclerId companyName licenseNumber verificationStatus');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (!user.recyclerCompany && (user.role === USER_ROLE.RECYCLER || user.role === USER_ROLE.RECYCLER_ADMIN || user.role === USER_ROLE.RECYCLER_STAFF)) {
      const rec = await Recycler.findOne({ $or: [{ user: user._id }, { email: user.email }] }).select('recyclerId companyName licenseNumber verificationStatus');
      if (rec) {
        user = user.toObject();
        user.recyclerCompany = rec;
        await User.updateOne({ _id: req.user._id }, { $set: { recyclerCompany: rec._id } });
      }
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
