const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  action: {
    type: String,
    enum: ['login', 'logout', 'upload', 'download', 'delete', 'share'],
    required: true,
    index: true,
  },
  meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  ip: { type: String },
}, { timestamps: true });

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ userId: 1, createdAt: -1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

ActivityLog.log = function (userId, action, meta = {}, ip = '') {
  return this.create({ userId, action, meta, ip }).catch(() => {});
};

module.exports = ActivityLog;
