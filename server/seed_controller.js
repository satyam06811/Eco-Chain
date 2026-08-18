import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import { USER_ROLE, USER_STATUS } from './models/enums.js';

dotenv.config();

const seedController = async () => {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ewaste_custody';
    await mongoose.connect(uri);
    console.log('Connected to DB');

    const controllerEmail = process.env.CONTROLLER_EMAIL;
    const controllerPassword = process.env.CONTROLLER_PASSWORD;

    if (!controllerEmail || !controllerPassword) {
      console.error('CONTROLLER_EMAIL and CONTROLLER_PASSWORD must be set in .env');
      process.exit(1);
    }

    let controller = await User.findOne({ role: USER_ROLE.CONTROLLER });
    
    if (!controller) {
      console.log('Creating Controller account...');
      controller = await User.create({
        name: 'System Controller',
        email: controllerEmail.toLowerCase(),
        password: controllerPassword,
        role: USER_ROLE.CONTROLLER,
        status: USER_STATUS.ACTIVE,
      });
      console.log('Controller account created safely.');
    } else {
      console.log('Controller account already exists.');
    }

    process.exit(0);
  } catch (error) {
    console.error('Error seeding controller:', error);
    process.exit(1);
  }
};

seedController();
