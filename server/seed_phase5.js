import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Asset from './models/Asset.js';
import User from './models/User.js';
import Recycler from './models/Recycler.js';
import RecyclingRequest from './models/RecyclingRequest.js';
import CollectorAssignment from './models/CollectorAssignment.js';
import { ASSET_STATUS, USER_ROLE } from './models/enums.js';

dotenv.config();

const seedPhase5Data = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ewastetrack');
    console.log('Connected to MongoDB');

    const orgAdmin = await User.findOne({ role: USER_ROLE.ADMIN });
    const recyclerAdmin = await User.findOne({ role: USER_ROLE.RECYCLER });
    const collector = await User.findOne({ role: USER_ROLE.COLLECTOR });

    if (!orgAdmin || !recyclerAdmin || !collector) {
      console.log('Missing mock users.');
      process.exit(1);
    }

    let recyclerCompany = await Recycler.findOne({ admin: recyclerAdmin._id });
    if (!recyclerCompany) {
      recyclerCompany = await Recycler.findOne();
      recyclerCompany.admin = recyclerAdmin._id;
      await recyclerCompany.save();
    }

    // Assign recycler company to the recycler admin
    recyclerAdmin.recyclerCompany = recyclerCompany._id;
    await recyclerAdmin.save();

    // 1. Create a dummy asset in HANDED_OVER state
    const asset = await Asset.create({
      assetId: `TEST-P5-${Date.now()}`,
      name: 'Phase 5 Test Asset',
      type: 'LAPTOP',
      status: ASSET_STATUS.HANDED_OVER,
      organization: orgAdmin.organization || 'TEST ORG',
      brand: 'Dell',
      model: 'Latitude',
      serialNumber: `SN-${Date.now()}`,
      department: 'IT',
      createdBy: orgAdmin._id,
      purchaseDate: new Date('2020-01-01'),
      location: 'Headquarters',
    });

    // 2. Create Dummy Request and Assignment
    const reqObj = await RecyclingRequest.create({
      requestId: `REQ-P5-${Date.now()}`,
      asset: asset._id,
      organization: asset.organization,
      recyclerCompany: recyclerCompany._id,
      recycler: recyclerCompany._id,
      requestedBy: orgAdmin._id,
      status: 'ACCEPTED',
    });

    const assignment = await CollectorAssignment.create({
      assignmentId: `ASSIGN-P5-${Date.now()}`,
      recyclingRequest: reqObj._id,
      asset: asset._id,
      organization: asset.organization,
      recyclerCompany: recyclerCompany._id,
      collector: collector._id,
      assignedBy: recyclerAdmin._id,
      status: 'DELIVERED',
      deliveredAt: new Date(),
    });

    console.log(`✅ Seeded Asset ${asset.assetId} for Phase 5 testing.`);
    console.log(`Login as: ${recyclerAdmin.email} (pwd: 123456)`);
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedPhase5Data();
