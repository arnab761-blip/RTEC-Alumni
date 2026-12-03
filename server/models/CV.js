import mongoose from 'mongoose';

const CVSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, default: '' },
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    regNo: { type: String, default: '', trim: true },
    fullName: { type: String, required: true, trim: true },
    batch: { type: String, default: '' },
    department: { type: String, default: '' },
    deptBn: { type: String, default: '' },
    avatar: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    portfolioUrl: { type: String, default: '' },
    cvFileUrl: { type: String, default: '' },
    cvFileName: { type: String, default: '' },
    cvFileSize: { type: Number, default: 0 },
    cvPublicId: { type: String, default: '' },
    externalLink: { type: String, default: '' },
    targetRoles: { type: [String], default: [] },
    experienceLevel: { type: String, default: 'Fresher (0-1 yr)' },
    skills: { type: [String], default: [] },
    availability: { type: String, default: 'Immediately Available' },
    preferredLocation: { type: String, default: 'Dhaka' },
    summary: { type: String, default: '' },
    isVerified: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const CV = mongoose.model('CV', CVSchema);
