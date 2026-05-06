const User = require('../models/User');

const requireAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user || !user.isAdmin) {
      return res.status(403).json({ error: 'Admin huquqi talab etiladi' });
    }
    next();
  } catch (err) {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

module.exports = { requireAdmin };
