const { body, param, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const registerValidators = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number'),
  handleValidationErrors,
];

const loginValidators = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors,
];

const shareValidators = [
  body('expiresIn')
    .optional()
    .isInt({ min: 1, max: 30 * 24 * 60 })
    .withMessage('expiresIn must be between 1 and 43200 minutes'),
  body('password').optional().isLength({ min: 4 }).withMessage('Share password must be at least 4 characters'),
  body('maxDownloads').optional().isInt({ min: 1 }).withMessage('maxDownloads must be a positive integer'),
  handleValidationErrors,
];

const fileIdValidator = [
  param('id').isMongoId().withMessage('Invalid file ID'),
  handleValidationErrors,
];

const changePasswordValidators = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters')
    .matches(/[A-Z]/)
    .withMessage('New password must contain at least one uppercase letter')
    .matches(/[a-z]/)
    .withMessage('New password must contain at least one lowercase letter')
    .matches(/[0-9]/)
    .withMessage('New password must contain at least one number'),
  handleValidationErrors,
];

module.exports = {
  registerValidators,
  loginValidators,
  shareValidators,
  fileIdValidator,
  changePasswordValidators,
  handleValidationErrors,
};
