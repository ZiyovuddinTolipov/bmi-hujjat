const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const {
  getStats, getUsers, deleteUser, toggleUserActive,
  setUserStorageLimit, getFiles, getSettings, updateSettings,
} = require('../controllers/adminController');

router.use(authenticate, requireAdmin);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.delete('/users/:id', deleteUser);
router.patch('/users/:id/toggle', toggleUserActive);
router.patch('/users/:id/storage-limit', setUserStorageLimit);
router.get('/files', getFiles);
router.get('/settings', getSettings);
router.patch('/settings', updateSettings);

module.exports = router;
