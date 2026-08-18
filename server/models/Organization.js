import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    organizationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
      enum: ['College', 'School', 'Company', 'Hospital', 'Government Office', 'Other'],
      default: 'Other',
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    contactPhone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
organizationSchema.index({ organizationId: 1 });

const Organization = mongoose.models.Organization || mongoose.model('Organization', organizationSchema);

export default Organization;
