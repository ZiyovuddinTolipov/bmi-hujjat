const mongoose = require('mongoose');

const systemSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'global', unique: true },
  defaultStorageLimit: { type: Number, default: 10 * 1024 * 1024 * 1024 }, // 10 GB
  maxFileSize: { type: Number, default: 100 * 1024 * 1024 }, // 100 MB
}, { timestamps: true });

const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema);

SystemSettings.getGlobal = async function () {
  let settings = await this.findOne({ key: 'global' });
  if (!settings) settings = await this.create({ key: 'global' });
  return settings;
};

module.exports = SystemSettings;
