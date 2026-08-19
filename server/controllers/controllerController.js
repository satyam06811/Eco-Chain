import User from '../models/User.js';
import Recycler from '../models/Recycler.js';
import Organization from '../models/Organization.js';
import generateToken from '../utils/generateToken.js';
import { USER_ROLE } from '../models/enums.js';

export const controllerLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // We expect the CONTROLLER to exist in the database (seeded via script)
    const user = await User.findOne({ email: email.toLowerCase(), role: USER_ROLE.CONTROLLER }).select('+password');
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id, user.role);
    return res.status(200).json({
      success: true,
      message: 'Controller authentication successful',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const orgsCount = await Organization.countDocuments();
    const recyclersCount = await Recycler.countDocuments();
    const pendingRecyclers = await Recycler.countDocuments({ verificationStatus: 'PENDING' });
    const usersCount = await User.countDocuments({ role: { $ne: USER_ROLE.CONTROLLER } });

    res.status(200).json({
      success: true,
      data: {
        organizations: orgsCount,
        recyclersTotal: recyclersCount,
        recyclersPending: pendingRecyclers,
        totalUsers: usersCount,
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getOrganizations = async (req, res) => {
  try {
    const orgs = await Organization.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: orgs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getRecyclers = async (req, res) => {
  try {
    const recyclers = await Recycler.find().sort({ createdAt: -1 }).populate('user', 'name email');
    res.status(200).json({ success: true, data: recyclers });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const verifyRecycler = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // e.g., 'VERIFIED', 'REJECTED'

    if (!['VERIFIED', 'REJECTED', 'SUSPENDED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    let recycler = null;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      recycler = await Recycler.findById(id);
    }
    if (!recycler) {
      recycler = await Recycler.findOne({ recyclerId: id.toUpperCase() });
    }
    if (!recycler) return res.status(404).json({ success: false, message: 'Recycler not found' });

    recycler.verificationStatus = status;
    if (status === 'VERIFIED') {
      recycler.verificationDate = new Date();
      if (!recycler.licenseNumber || recycler.licenseNumber.startsWith('PEND-') || recycler.licenseNumber.includes('PENDING')) {
        recycler.licenseNumber = `CPCB-VERIFIED-${recycler.recyclerId || Date.now().toString().slice(-4)}`;
      }
    }
    await recycler.save();

    res.status(200).json({ success: true, message: `Recycler marked as ${status}`, data: recycler });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getUsers = async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: USER_ROLE.CONTROLLER } })
      .select('-password')
      .populate('organization', 'name organizationId')
      .populate('recyclerCompany', 'companyName recyclerId')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
