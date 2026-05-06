const os = require('os');
const fs = require('fs');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const { File } = require('../models/File');
const SystemSettings = require('../models/SystemSettings');
const ActivityLog = require('../models/ActivityLog');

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

const getActivity = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 30;
    const skip = (page - 1) * limit;
    const action = req.query.action;

    const filter = action ? { action } : {};

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'email')
        .lean(),
      ActivityLog.countDocuments(filter),
    ]);

    res.json({ logs, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const getAlerts = async (req, res) => {
  try {
    const users = await User.find({ isActive: true }).lean();
    const alerts = [];

    users.forEach((u) => {
      const pct = u.storageLimit > 0 ? (u.storageUsed / u.storageLimit) * 100 : 0;
      if (pct >= 90) {
        alerts.push({
          type: pct >= 100 ? 'full' : 'warning',
          user: { _id: u._id, email: u.email, storageUsed: u.storageUsed, storageLimit: u.storageLimit },
          percent: Math.round(pct),
        });
      }
    });

    alerts.sort((a, b) => b.percent - a.percent);
    res.json({ alerts });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const getSystemStatus = async (req, res) => {
  try {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    let disk = null;
    try {
      const stat = fs.statfsSync(uploadDir);
      disk = {
        total: stat.blocks * stat.bsize,
        free: stat.bfree * stat.bsize,
        used: (stat.blocks - stat.bfree) * stat.bsize,
      };
    } catch { disk = null; }

    res.json({
      uptime: Math.floor(process.uptime()),
      memTotal: os.totalmem(),
      memFree: os.freemem(),
      memUsed: os.totalmem() - os.freemem(),
      cpuCount: os.cpus().length,
      platform: os.platform(),
      nodeVersion: process.version,
      disk,
      emailConfigured: !!(process.env.SMTP_HOST && process.env.SMTP_USER),
    });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const adminDeleteFile = async (req, res) => {
  try {
    const file = await File.findOne({ _id: req.params.id, isDeleted: false });
    if (!file) return res.status(404).json({ error: 'Fayl topilmadi' });

    file.isDeleted = true;
    file.deletedAt = new Date();
    await file.save();

    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const filePath = require('path').resolve(uploadDir, file.storagePath);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await User.findByIdAndUpdate(file.userId, { $inc: { storageUsed: -file.fileSize } });

    res.json({ message: 'Fayl o\'chirildi' });
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

const sendEmailToUser = async (req, res) => {
  try {
    const { userId, subject, message } = req.body;
    if (!subject || !message) return res.status(400).json({ error: 'Subject va message kerak' });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });

    if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
      return res.status(503).json({ error: 'Email konfiguratsiyasi yo\'q. SMTP_HOST, SMTP_USER, SMTP_PASS env varlarini o\'rnating.' });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: user.email,
      subject,
      text: message,
      html: `<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px"><h2 style="color:#6366f1">Fayllar xizmati</h2><p>${message.replace(/\n/g, '<br>')}</p><hr style="border:none;border-top:1px solid #eee"><p style="color:#999;font-size:12px">Bu xabar admin tomonidan yuborildi.</p></div>`,
    });

    res.json({ message: 'Email yuborildi' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Email yuborib bo\'lmadi' });
  }
};

module.exports = {
  getStats, getUsers, deleteUser, toggleUserActive,
  setUserStorageLimit, getFiles, getSettings, updateSettings,
  getActivity, getAlerts, getSystemStatus, adminDeleteFile, sendEmailToUser,
};
