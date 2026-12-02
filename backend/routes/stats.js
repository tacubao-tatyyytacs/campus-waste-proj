const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const { getStats } = require('../controllers/statsController');

const router = express.Router();

router.get('/', authenticate, requireRole('admin'), getStats);

module.exports = router;
