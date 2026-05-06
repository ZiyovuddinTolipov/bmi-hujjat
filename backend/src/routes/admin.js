const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const {
  getStats, getUsers, deleteUser, toggleUserActive,
  setUserStorageLimit, getFiles, getSettings, updateSettings,
  getActivity, getAlerts, getSystemStatus, adminDeleteFile, sendEmailToUser,
} = require('../controllers/adminController');
const { adminGetPlans, adminCreatePlan, adminUpdatePlan, adminDeletePlan, assignPlanToUser } = require('../controllers/planController');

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

router.get('/plans', adminGetPlans);
router.post('/plans', adminCreatePlan);
router.patch('/plans/:id', adminUpdatePlan);
router.delete('/plans/:id', adminDeletePlan);
router.patch('/users/:userId/plan', assignPlanToUser);

module.exports = router;
