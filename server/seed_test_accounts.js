import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Organization from './models/Organization.js';
import User from './models/User.js';
import Recycler from './models/Recycler.js';
import { generateOrganizationId } from './controllers/authController.js';
import { USER_ROLE, USER_STATUS } from './models/enums.js';

dotenv.config();

const seedTestAccounts = async () => {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/ewaste_custody';
    await mongoose.connect(uri);
    console.log('Connected to DB');

    // 1. Seed or ensure ABC College
    let abcOrg = await Organization.findOne({ name: 'ABC College' });
    if (!abcOrg) {
      abcOrg = await Organization.create({
        organizationId: await generateOrganizationId('College'),
        name: 'ABC College',
        type: 'College',
        contactEmail: 'admin@testorg.com',
      });
      console.log('Created ABC College:', abcOrg.organizationId);
    }

    // 2. Seed or ensure admin@testorg.com
    let abcAdmin = await User.findOne({ email: 'admin@testorg.com' });
    if (!abcAdmin) {
      abcAdmin = await User.create({
        name: 'ABC Admin',
        email: 'admin@testorg.com',
        password: 'password123',
        role: USER_ROLE.ORGANIZATION_ADMIN,
        organization: abcOrg._id,
        status: USER_STATUS.ACTIVE,
      });
      console.log('Created ABC Admin: admin@testorg.com / password123');
    } else {
      abcAdmin.password = 'password123';
      abcAdmin.organization = abcOrg._id;
      await abcAdmin.save();
    }

    // 3. Seed or ensure mnt@testorg.com
    let abcMnt = await User.findOne({ email: 'mnt@testorg.com' });
    if (!abcMnt) {
      abcMnt = await User.create({
        name: 'ABC Maintenance Staff',
        email: 'mnt@testorg.com',
        password: 'password123',
        role: USER_ROLE.MAINTENANCE_STAFF,
        organization: abcOrg._id,
        staffId: 'MNT-001',
        status: USER_STATUS.ACTIVE,
      });
      console.log('Created ABC Maintenance Staff: mnt@testorg.com / password123');
    } else {
      abcMnt.password = 'password123';
      abcMnt.organization = abcOrg._id;
      await abcMnt.save();
    }

    // 4. Seed or ensure admin@testrec.com & GreenRecycle
    let recAdmin = await User.findOne({ email: 'admin@testrec.com' });
    let recCompany = await Recycler.findOne({ companyName: 'GreenRecycle Ltd' });

    if (!recCompany) {
      recCompany = await Recycler.create({
        recyclerId: `RCL-${Date.now().toString().slice(-4)}`,
        companyName: 'GreenRecycle Ltd',
        contactPerson: 'GreenRecycle Admin',
        email: 'admin@testrec.com',
        phone: '9876543210',
        address: 'Plot 42, Eco Zone',
        city: 'Mumbai',
        state: 'Maharashtra',
        licenseNumber: 'CPCB-MAH-2024-001',
        verificationStatus: 'VERIFIED',
      });
      console.log('Created GreenRecycle Ltd:', recCompany.recyclerId);
    }

    if (!recAdmin) {
      recAdmin = await User.create({
        name: 'GreenRecycle Admin',
        email: 'admin@testrec.com',
        password: 'password123',
        role: USER_ROLE.RECYCLER_ADMIN,
        recyclerCompany: recCompany._id,
        status: USER_STATUS.ACTIVE,
      });
      console.log('Created Recycler Admin: admin@testrec.com / password123');
    } else {
      recAdmin.password = 'password123';
      recAdmin.recyclerCompany = recCompany._id;
      await recAdmin.save();
    }

    console.log('✅ Test accounts seeded/verified successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding test accounts:', err);
    process.exit(1);
  }
};

seedTestAccounts();
