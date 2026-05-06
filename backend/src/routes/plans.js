const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const {
  getPlans, adminGetPlans, adminCreatePlan, adminUpdatePlan,
  adminDeletePlan, assignPlanToUser,
} = require('../controllers/planController');

// Public: list active plans
router.get('/', getPlans);

// Admin-only
router.get('/admin', authenticate, requireAdmin, adminGetPlans);
router.post('/admin', authenticate, requireAdmin, adminCreatePlan);
router.patch('/admin/:id', authenticate, requireAdmin, adminUpdatePlan);
router.delete('/admin/:id', authenticate, requireAdmin, adminDeletePlan);
router.patch('/admin/assign/:userId', authenticate, requireAdmin, assignPlanToUser);

module.exports = router;
