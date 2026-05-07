const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { File, ShareLink } = require('../models/File');
const User = require('../models/User');
const SystemSettings = require('../models/SystemSettings');
const ActivityLog = require('../models/ActivityLog');

const uploadFile = async (req, res) => {
  let filePath = null;
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { encryptedKey, iv, originalName, mimeType, nameIv, mimeIv, keyIv } = req.body;

    if (!encryptedKey || !iv || !originalName || !mimeType || !nameIv || !mimeIv) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        error: 'Missing required encryption metadata: encryptedKey, iv, originalName, mimeType, nameIv, mimeIv',
      });
    }

    filePath = req.file.path;
    const fileSize = req.file.size;

    const [user, settings] = await Promise.all([
      User.findById(req.userId),
      SystemSettings.getGlobal(),
    ]);

    if (!user) {
      fs.unlinkSync(filePath);
      return res.status(404).json({ error: 'User not found' });
    }

    if (fileSize > settings.maxFileSize) {
      fs.unlinkSync(filePath);
      return res.status(413).json({ error: `Fayl hajmi ${Math.round(settings.maxFileSize / 1024 / 1024)} MB dan oshmasligi kerak` });
    }

    if (user.storageUsed + fileSize > user.storageLimit) {
      fs.unlinkSync(filePath);
      return res.status(413).json({ error: 'Storage limit exceeded' });
    }

    // Compute checksum of encrypted content
    const fileBuffer = fs.readFileSync(filePath);
    const checksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');

    const fileDoc = new File({
      userId: req.userId,
      originalName,
      fileSize,
      mimeType,
      storagePath: req.file.filename,
      encryptedKey,
      iv,
      nameIv,
      mimeIv,
      keyIv: keyIv || null,
      checksum,
    });

    await fileDoc.save();

    await User.findByIdAndUpdate(req.userId, { $inc: { storageUsed: fileSize } });
    ActivityLog.log(req.userId, 'upload', { fileId: fileDoc._id, fileSize }, req.ip);

    res.status(201).json({
      message: 'File uploaded successfully',
      file: {
        id: fileDoc._id,
        originalName: fileDoc.originalName,
        fileSize: fileDoc.fileSize,
        mimeType: fileDoc.mimeType,
        encryptedKey: fileDoc.encryptedKey,
        iv: fileDoc.iv,
        nameIv: fileDoc.nameIv,
        mimeIv: fileDoc.mimeIv,
        keyIv: fileDoc.keyIv,
        createdAt: fileDoc.createdAt,
      },
    });
  } catch (err) {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    console.error('Upload error:', err);
    res.status(500).json({ error: 'File upload failed' });
  }
};

const listFiles = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (page - 1) * limit;

    const [files, total] = await Promise.all([
      File.find({ userId: req.userId, isDeleted: false })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('-storagePath -__v'),
      File.countDocuments({ userId: req.userId, isDeleted: false }),
    ]);

    res.json({
      files,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('List files error:', err);
    res.status(500).json({ error: 'Failed to list files' });
  }
};

const downloadFile = async (req, res) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      userId: req.userId,
      isDeleted: false,
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const filePath = path.resolve(uploadDir, file.storagePath);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File data not found on server' });
    }

    // Verify checksum before sending
    if (file.checksum) {
      const fileBuffer = fs.readFileSync(filePath);
      const computedChecksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      if (computedChecksum !== file.checksum) {
        return res.status(500).json({ error: 'File integrity check failed' });
      }
    }

    // Send encrypted metadata in headers so client can decrypt
    res.setHeader('X-Encrypted-Key', file.encryptedKey);
    res.setHeader('X-IV', file.iv);
    res.setHeader('X-Name-IV', file.nameIv);
    res.setHeader('X-Mime-IV', file.mimeIv);
    res.setHeader('X-File-Size', file.fileSize);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', file.fileSize);

    ActivityLog.log(req.userId, 'download', { fileId: req.params.id }, req.ip);
    const readStream = fs.createReadStream(filePath);
    readStream.pipe(res);
  } catch (err) {
    console.error('Download error:', err);
    res.status(500).json({ error: 'File download failed' });
  }
};

const deleteFile = async (req, res) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      userId: req.userId,
      isDeleted: false,
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Soft delete
    file.isDeleted = true;
    file.deletedAt = new Date();
    await file.save();

    // Also delete the physical file
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const filePath = path.resolve(uploadDir, file.storagePath);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Update user storage
    await User.findByIdAndUpdate(req.userId, {
      $inc: { storageUsed: -file.fileSize },
    });

    await ShareLink.deleteMany({ fileId: file._id });
    ActivityLog.log(req.userId, 'delete', { fileId: req.params.id, fileSize: file.fileSize }, req.ip);

    res.json({ message: 'File deleted successfully' });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ error: 'File deletion failed' });
  }
};

const createShareLink = async (req, res) => {
  try {
    const { expiresIn = 60 * 24, password, maxDownloads } = req.body;

    const file = await File.findOne({
      _id: req.params.id,
      userId: req.userId,
      isDeleted: false,
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    const token = uuidv4() + '-' + crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + expiresIn * 60 * 1000);

    let passwordHash = undefined;
    if (password) {
      passwordHash = await bcrypt.hash(password, 10);
    }

    const shareLink = new ShareLink({
      fileId: file._id,
      token,
      expiresAt,
      passwordHash,
      maxDownloads: maxDownloads || null,
      createdBy: req.userId,
    });

    await shareLink.save();
    ActivityLog.log(req.userId, 'share', { fileId: req.params.id, token }, req.ip);

    res.status(201).json({
      message: 'Share link created',
      shareLink: {
        id: shareLink._id,
        token: shareLink.token,
        expiresAt: shareLink.expiresAt,
        hasPassword: !!password,
        maxDownloads: shareLink.maxDownloads,
        downloadCount: shareLink.downloadCount,
        url: `${process.env.FRONTEND_URL}/share/${token}`,
      },
    });
  } catch (err) {
    console.error('Create share link error:', err);
    res.status(500).json({ error: 'Failed to create share link' });
  }
};

const getSharedFile = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.query;

    const shareLink = await ShareLink.findOne({ token }).select('+passwordHash');

    if (!shareLink) {
      return res.status(404).json({ error: 'Share link not found or expired' });
    }

    if (new Date() > shareLink.expiresAt) {
      return res.status(410).json({ error: 'Share link has expired' });
    }

    if (shareLink.maxDownloads && shareLink.downloadCount >= shareLink.maxDownloads) {
      return res.status(410).json({ error: 'Download limit reached' });
    }

    if (shareLink.passwordHash) {
      if (!password) {
        return res.status(401).json({ error: 'Password required', requiresPassword: true });
      }
      const isValid = await bcrypt.compare(password, shareLink.passwordHash);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid share password' });
      }
    }

    const file = await File.findOne({ _id: shareLink.fileId, isDeleted: false });
    if (!file) {
      return res.status(404).json({ error: 'File no longer available' });
    }

    // Return metadata for the client to prepare decryption — key lives in URL hash, not here
    if (req.query.info === 'true') {
      return res.json({
        file: {
          originalName: file.originalName,
          fileSize: file.fileSize,
          mimeType: file.mimeType,
          nameIv: file.nameIv,
          mimeIv: file.mimeIv,
          iv: file.iv,
        },
      });
    }

    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const filePath = path.resolve(uploadDir, file.storagePath);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File data not found' });
    }

    // Increment download count
    await ShareLink.findByIdAndUpdate(shareLink._id, {
      $inc: { downloadCount: 1 },
    });

    res.setHeader('X-IV', file.iv);
    res.setHeader('X-Name-IV', file.nameIv);
    res.setHeader('X-Mime-IV', file.mimeIv);
    res.setHeader('X-File-Size', file.fileSize);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', file.fileSize);

    const readStream = fs.createReadStream(filePath);
    readStream.pipe(res);
  } catch (err) {
    console.error('Get shared file error:', err);
    res.status(500).json({ error: 'Failed to retrieve shared file' });
  }
};

const getAllFileKeys = async (req, res) => {
  try {
    const files = await File.find({ userId: req.userId, isDeleted: false })
      .select('_id encryptedKey keyIv')
      .lean();
    res.json(files);
  } catch (err) {
    console.error('Get file keys error:', err);
    res.status(500).json({ error: 'Failed to fetch file keys' });
  }
};

module.exports = {
  uploadFile,
  listFiles,
  downloadFile,
  deleteFile,
  createShareLink,
  getSharedFile,
  getAllFileKeys,
};
