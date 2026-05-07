const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { uploadLimiter, shareLimiter } = require('../middleware/rateLimiter');
const {
  uploadFile,
  listFiles,
  downloadFile,
  deleteFile,
  createShareLink,
  getAllFileKeys,
} = require('../controllers/fileController');
const { fileIdValidator, shareValidators } = require('../utils/validators');

const uploadDir = process.env.UPLOAD_DIR || './uploads';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = uuidv4() + '.enc';
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 100 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    // Accept all files since they are already encrypted blobs
    cb(null, true);
  },
});

router.get('/', authenticate, listFiles);
router.get('/keys', authenticate, getAllFileKeys);
router.post('/upload', authenticate, uploadLimiter, upload.single('file'), uploadFile);
router.get('/:id/download', authenticate, fileIdValidator, downloadFile);
router.delete('/:id', authenticate, fileIdValidator, deleteFile);
router.post('/:id/share', authenticate, shareLimiter, fileIdValidator, shareValidators, createShareLink);

module.exports = router;
