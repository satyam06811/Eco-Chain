import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Recycler from './models/Recycler.js';

dotenv.config();

const createMockUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ewastetrack');
    console.log('Connected to MongoDB');

    const passwordHash = await bcrypt.hash('123456', 10);

    let orgAdmin = await User.findOne({ role: 'ADMIN' });
    if (!orgAdmin) {
      orgAdmin = await User.create({
        name: 'Org Admin',
        email: 'admin@org.com',
        password: passwordHash,
        role: 'ADMIN',
        organization: 'Test Org',
        department: 'IT',
      });
      console.log('Created Org Admin: admin@org.com / 123456');
    }

    let recyclerAdmin = await User.findOne({ role: 'RECYCLER' });
    if (!recyclerAdmin) {
      recyclerAdmin = await User.create({
        name: 'Recycler Admin',
        email: 'recycler@org.com',
        password: passwordHash,
        role: 'RECYCLER',
        organization: 'Test Recycler',
      });
      console.log('Created Recycler Admin: recycler@org.com / 123456');
    }

    let collector = await User.findOne({ role: 'COLLECTOR' });
    if (!collector) {
      collector = await User.create({
        name: 'Test Collector',
        email: 'collector@org.com',
        password: passwordHash,
        role: 'COLLECTOR',
        organization: 'Test Recycler',
      });
      console.log('Created Collector: collector@org.com / 123456');
    }

    let recyclerCompany = await Recycler.findOne();
    if (!recyclerCompany) {
      recyclerCompany = await Recycler.create({
        companyName: 'Test Recycler Co',
        licenseNumber: 'LIC-001',
        verificationStatus: 'VERIFIED',
        admin: recyclerAdmin._id,
      });
      console.log('Created Recycler Company');
    }

    recyclerAdmin.recyclerCompany = recyclerCompany._id;
    await recyclerAdmin.save();

    collector.recyclerCompany = recyclerCompany._id;
    await collector.save();

    console.log('✅ Mock users and recycler created.');
    process.exit(0);
  } catch (error) {
    console.error('Error creating mock users:', error);
    process.exit(1);
  }
};

createMockUsers();
