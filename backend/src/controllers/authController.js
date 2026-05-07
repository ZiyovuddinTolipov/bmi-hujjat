const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Plan = require('../models/Plan');
const SystemSettings = require('../models/SystemSettings');
const ActivityLog = require('../models/ActivityLog');
const { generateTokens } = require('../middleware/auth');

const BCRYPT_ROUNDS = 12;

const register = async (req, res) => {
  try {
    const { email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const keySalt = require('crypto').randomBytes(32).toString('base64');

    const [passwordHash, freePlan] = await Promise.all([
      bcrypt.hash(password, BCRYPT_ROUNDS),
      Plan.findOne({ name: 'free' }),
    ]);

    const storageLimit = freePlan ? freePlan.storageLimit : 5 * 1024 * 1024 * 1024;

    const user = new User({
      email,
      passwordHash,
      storageLimit,
      planId: freePlan?._id || null,
      planName: 'free',
      keySalt,
    });

    await user.save();

    const { accessToken, refreshToken } = generateTokens(user._id);

    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await User.findByIdAndUpdate(user._id, { refreshToken: refreshHash, lastLoginAt: new Date() });

    res.status(201).json({
      message: 'Account created successfully',
      user: {
        id: user._id,
        email: user.email,
        storageUsed: user.storageUsed,
        storageLimit: user.storageLimit,
        isAdmin: user.isAdmin,
        planName: user.planName,
        createdAt: user.createdAt,
      },
      keySalt,
      accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash +refreshToken +keySalt');
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(user._id);

    const refreshHash = await bcrypt.hash(refreshToken, 10);
    await User.findByIdAndUpdate(user._id, { refreshToken: refreshHash, lastLoginAt: new Date() });
    ActivityLog.log(user._id, 'login', { email: user.email }, req.ip);

    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        email: user.email,
        storageUsed: user.storageUsed,
        storageLimit: user.storageLimit,
        isAdmin: user.isAdmin,
        planName: user.planName,
        createdAt: user.createdAt,
        lastLoginAt: new Date(),
      },
      keySalt: user.keySalt,
      accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
};

const logout = async (req, res) => {
  try {
    ActivityLog.log(req.userId, 'logout', {}, req.ip);
    await User.findByIdAndUpdate(req.userId, { refreshToken: null });
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Logout failed' });
  }
};

const refreshTokenHandler = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token required' });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    if (decoded.type !== 'refresh') {
      return res.status(401).json({ error: 'Invalid token type' });
    }

    const user = await User.findById(decoded.userId).select('+refreshToken');
    if (!user || !user.isActive || !user.refreshToken) {
      return res.status(401).json({ error: 'Session invalidated' });
    }

    const isValid = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!isValid) {
      return res.status(401).json({ error: 'Token mismatch' });
    }

    const tokens = generateTokens(user._id);

    const refreshHash = await bcrypt.hash(tokens.refreshToken, 10);
    await User.findByIdAndUpdate(user._id, { refreshToken: refreshHash });

    res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (err) {
    console.error('Refresh token error:', err);
    res.status(500).json({ error: 'Token refresh failed' });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        email: user.email,
        storageUsed: user.storageUsed,
        storageLimit: user.storageLimit,
        isAdmin: user.isAdmin,
        planName: user.planName,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (err) {
    console.error('Get me error:', err);
    res.status(500).json({ error: 'Failed to fetch user data' });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, newKeySalt, reEncryptedKeys } = req.body;

    const user = await User.findById(req.userId).select('+passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) return res.status(401).json({ error: 'Current password is incorrect' });

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    const userUpdate = { passwordHash: newHash, refreshToken: null };
    if (newKeySalt) userUpdate.keySalt = newKeySalt;
    await User.findByIdAndUpdate(user._id, userUpdate);

    if (reEncryptedKeys && reEncryptedKeys.length > 0) {
      const { File } = require('../models/File');
      const bulkOps = reEncryptedKeys.map(({ fileId, encryptedKey, keyIv }) => ({
        updateOne: {
          filter: { _id: fileId, userId: req.userId },
          update: { encryptedKey, keyIv },
        },
      }));
      await File.bulkWrite(bulkOps);
    }

    res.json({ message: 'Password changed successfully. Please log in again.' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Password change failed' });
  }
};

module.exports = { register, login, logout, refreshTokenHandler, getMe, changePassword };
