const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    originalName: {
      type: String,
      required: true,
      // Stored encrypted (base64 encoded ciphertext)
    },
    fileSize: {
      type: Number,
      required: true,
      min: 0,
    },
    mimeType: {
      type: String,
      required: true,
      // Stored encrypted (base64 encoded ciphertext)
    },
    storagePath: {
      type: String,
      required: true,
    },
    encryptedKey: {
      type: String,
      required: true,
      // AES key encrypted with user's derived key, stored as base64
    },
    iv: {
      type: String,
      required: true,
      // Initialization vector as base64
    },
    nameIv: {
      type: String,
      required: true,
      // IV used to encrypt the filename
    },
    mimeIv: {
      type: String,
      required: true,
      // IV used to encrypt the mime type
    },
    keyIv: {
      type: String,
      // IV used when wrapping the file key — present only on new files
    },
    checksum: {
      type: String,
      // SHA-256 of the encrypted file for integrity check
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

fileSchema.index({ userId: 1, isDeleted: 1, createdAt: -1 });

const shareLinkSchema = new mongoose.Schema(
  {
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'File',
      required: true,
      index: true,
    },
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    passwordHash: {
      type: String,
      select: false,
      // Optional password protection for share link
    },
    downloadCount: {
      type: Number,
      default: 0,
    },
    maxDownloads: {
      type: Number,
      default: null, // null = unlimited
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Kept for legacy share links only — new shares put key in URL hash
    encryptedKey: {
      type: String,
    },
    iv: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

shareLinkSchema.index({ token: 1 });
shareLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const File = mongoose.model('File', fileSchema);
const ShareLink = mongoose.model('ShareLink', shareLinkSchema);

module.exports = { File, ShareLink };
