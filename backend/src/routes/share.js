const express = require('express');
const router = express.Router();
const { generalLimiter } = require('../middleware/rateLimiter');
const { getSharedFile } = require('../controllers/fileController');

router.get('/:token', generalLimiter, getSharedFile);

module.exports = router;
