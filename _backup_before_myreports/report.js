const express = require('express');
const { authenticate } = require('../middleware/auth');
const { createReport, listLocations } = require('../controllers/reportController');

const router = express.Router();

router.get('/locations', authenticate, listLocations);
router.post('/', authenticate, createReport);

module.exports = router;