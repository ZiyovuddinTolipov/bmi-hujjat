const User = require('../models/User');
const { File } = require('../models/File');
const SystemSettings = require('../models/SystemSettings');

const getStats = async (req, res) => {
  try {
    const [totalUsers, activeUsers, totalFiles, storageAgg] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      File.countDocuments({ isDeleted: false }),
      User.aggregate([{ $group: { _id: null, total: { $sum: '$storageUsed' } } }]),
    ]);

    res.json({
      totalUsers,
      activeUsers,
      totalFiles,
      totalStorageUsed: storageAgg[0]?.total || 0,
    });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const getUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [users, total, fileCounts] = await Promise.all([
      User.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(),
      File.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$userId', count: { $sum: 1 } } },
      ]),
    ]);

    const fileCountMap = {};
    fileCounts.forEach((f) => { fileCountMap[f._id.toString()] = f.count; });

    const usersWithCounts = users.map((u) => ({
      ...u,
      fileCount: fileCountMap[u._id.toString()] || 0,
    }));

    res.json({ users: usersWithCounts, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.userId) return res.status(400).json({ error: 'O\'zingizni o\'chira olmaysiz' });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });

    await File.updateMany({ userId: id }, { isDeleted: true, deletedAt: new Date() });
    await User.findByIdAndDelete(id);

    res.json({ message: 'Foydalanuvchi o\'chirildi' });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const toggleUserActive = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.userId) return res.status(400).json({ error: 'O\'zingizni o\'zgartira olmaysiz' });

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });

    user.isActive = !user.isActive;
    await user.save();

    res.json({ message: `Foydalanuvchi ${user.isActive ? 'faollashtirildi' : 'bloklandi'}`, isActive: user.isActive });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const setUserStorageLimit = async (req, res) => {
  try {
    const { id } = req.params;
    const { storageLimit } = req.body;

    if (!storageLimit || storageLimit < 0) {
      return res.status(400).json({ error: 'Noto\'g\'ri limit qiymati' });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { storageLimit: parseInt(storageLimit) },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });

    res.json({ message: 'Limit yangilandi', storageLimit: user.storageLimit });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const getFiles = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [files, total] = await Promise.all([
      File.find({ isDeleted: false }).sort({ createdAt: -1 }).skip(skip).limit(limit)
        .populate('userId', 'email').lean(),
      File.countDocuments({ isDeleted: false }),
    ]);

    res.json({ files, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const getSettings = async (req, res) => {
  try {
    const settings = await SystemSettings.getGlobal();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const updateSettings = async (req, res) => {
  try {
    const { defaultStorageLimit, maxFileSize } = req.body;
    const update = {};

    if (defaultStorageLimit !== undefined) {
      if (defaultStorageLimit < 1024 * 1024) return res.status(400).json({ error: 'Minimum 1 MB bo\'lishi kerak' });
      update.defaultStorageLimit = parseInt(defaultStorageLimit);
    }
    if (maxFileSize !== undefined) {
      if (maxFileSize < 1024 * 1024) return res.status(400).json({ error: 'Minimum 1 MB bo\'lishi kerak' });
      update.maxFileSize = parseInt(maxFileSize);
    }

    const settings = await SystemSettings.findOneAndUpdate(
      { key: 'global' },
      update,
      { new: true, upsert: true }
    );

    res.json({ message: 'Sozlamalar saqlandi', settings });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

module.exports = {
  getStats, getUsers, deleteUser, toggleUserActive,
  setUserStorageLimit, getFiles, getSettings, updateSettings,
};
