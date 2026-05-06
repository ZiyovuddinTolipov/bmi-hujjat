const User = require('../models/User');
const { File } = require('../models/File');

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

    const [users, total] = await Promise.all([
      User.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(),
    ]);

    res.json({ users, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (id === req.userId) {
      return res.status(400).json({ error: 'O\'zingizni o\'chira olmaysiz' });
    }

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

    if (id === req.userId) {
      return res.status(400).json({ error: 'O\'zingizni o\'zgartira olmaysiz' });
    }

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });

    user.isActive = !user.isActive;
    await user.save();

    res.json({ message: `Foydalanuvchi ${user.isActive ? 'faollashtirildi' : 'bloklandi'}`, isActive: user.isActive });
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

module.exports = { getStats, getUsers, deleteUser, toggleUserActive, getFiles };
