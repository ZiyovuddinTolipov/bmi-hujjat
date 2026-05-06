const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const {
  getStats, getUsers, deleteUser, toggleUserActive,
  setUserStorageLimit, getFiles, getSettings, updateSettings,
  getActivity, getAlerts, getSystemStatus, adminDeleteFile, sendEmailToUser,
} = require('../controllers/adminController');

router.use(authenticate, requireAdmin);

router.get('/stats', getStats);
router.get('/users', getUsers);
router.delete('/users/:id', deleteUser);
router.patch('/users/:id/toggle', toggleUserActive);
router.patch('/users/:id/storage-limit', setUserStorageLimit);
router.post('/users/email', sendEmailToUser);

router.get('/files', getFiles);
router.delete('/files/:id', adminDeleteFile);

router.get('/activity', getActivity);
router.get('/alerts', getAlerts);
router.get('/system', getSystemStatus);

router.get('/settings', getSettings);
router.patch('/settings', updateSettings);

module.exports = router;
