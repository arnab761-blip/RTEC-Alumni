import mongoose from 'mongoose';

const CompanyReviewSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, default: '' },
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    ownerHash: { type: String, default: '' },
    companyName: { type: String, required: true, trim: true },
    companySlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    companyType: { type: String, default: 'Composite Mill' },
    location: { type: String, default: '' },
    reviewerRole: { type: String, default: '' },
    reviewerDept: { type: String, default: '' },
    employmentStatus: { type: String, default: 'Current Employee' },
    ratings: {
      overall: { type: Number, required: true, min: 1, max: 5 },
      workCulture: { type: Number, default: 3, min: 1, max: 5 },
      salaryBenefits: { type: Number, default: 3, min: 1, max: 5 },
      learningGrowth: { type: Number, default: 3, min: 1, max: 5 },
      workLifeBalance: { type: Number, default: 3, min: 1, max: 5 }
    },
    pros: { type: String, default: '' },
    cons: { type: String, default: '' },
    adviceForJuniors: { type: String, default: '' },
    fresherSalaryRange: { type: String, default: '' },
    wouldRecommend: { type: Boolean, default: true },
    isAnonymous: { type: Boolean, default: false },
    showBatchWhenAnonymous: { type: Boolean, default: true },
    authorName: { type: String, default: '' },
    authorBatch: { type: String, default: '' },
    authorStatus: { type: String, default: 'alumni' },
    authorAvatar: { type: String, default: '' },
    isVerified: { type: Boolean, default: true },
    helpfulVotes: { type: [String], default: [] },
    helpfulCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export const CompanyReview = mongoose.model('CompanyReview', CompanyReviewSchema);
