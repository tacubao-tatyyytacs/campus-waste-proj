const express = require('express');
const { authenticate } = require('../middleware/auth');
const { createReport } = require('../controllers/reportController');

const router = express.Router();

router.post('/', authenticate, createReport);

module.exports = router;