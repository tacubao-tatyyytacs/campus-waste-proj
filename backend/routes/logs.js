const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const { listLogs } = require('../controllers/logController');

const router = express.Router();

router.get('/', authenticate, requireRole('admin'), listLogs);

module.exports = router;
