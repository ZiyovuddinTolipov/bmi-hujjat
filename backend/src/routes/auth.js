const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  register,
  login,
  logout,
  refreshTokenHandler,
  getMe,
  changePassword,
} = require('../controllers/authController');
const {
  registerValidators,
  loginValidators,
  changePasswordValidators,
} = require('../utils/validators');

router.post('/register', authLimiter, registerValidators, register);
router.post('/login', authLimiter, loginValidators, login);
router.post('/logout', authenticate, logout);
router.post('/refresh', authLimiter, refreshTokenHandler);
router.get('/me', authenticate, getMe);
router.put('/password', authenticate, changePasswordValidators, changePassword);

module.exports = router;
