const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    displayName: { type: String, required: true },
    storageLimit: { type: Number, required: true },
    maxFileSize: { type: Number, required: true },
    price: { type: Number, default: 0 },
    currency: { type: String, default: 'USD' },
    billingPeriod: { type: String, enum: ['month', 'year', 'lifetime', 'free'], default: 'free' },
    features: [{ type: String }],
    isActive: { type: Boolean, default: true },
    isDefault: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    badge: { type: String, default: '' },
  },
  { timestamps: true }
);

const Plan = mongoose.model('Plan', planSchema);

module.exports = Plan;
