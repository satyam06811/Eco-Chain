import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { USER_ROLE_VALUES, USER_STATUS_VALUES, USER_ROLE, USER_STATUS } from './enums.js';

/**
 * User Schema
 * Represents actors operating within the E-Waste Chain-of-Custody system.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [5, 'Password must be at least 5 characters long'],
      select: false, // Prevents password from being returned in queries by default
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLE_VALUES,
        message: 'Invalid role: {VALUE}',
      },
      default: USER_ROLE.MAINTENANCE_STAFF,
      required: true,
    },
    department: {
      type: String,
      trim: true,
      default: 'General',
    },
    staffId: {
      type: String,
      trim: true,
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      default: null,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    /**
     * recyclerCompany — Phase 3 scalability field.
     * For RECYCLER role users, references the Recycler company document they belong to.
     * Supports future multi-user-per-recycler model (multiple admins, collectors).
     * Populated at user creation / assignment; optional for non-RECYCLER users.
     */
    recyclerCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recycler',
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: USER_STATUS_VALUES,
        message: 'Invalid user status: {VALUE}',
      },
      default: USER_STATUS.ACTIVE,
    },
    lastLogin: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.password;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

// Pre-save hook: Hash password with bcrypt before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Instance method: Compare entered password with hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Indexes
userSchema.index({ role: 1, status: 1 });
userSchema.index({ organization: 1 });

const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User;
