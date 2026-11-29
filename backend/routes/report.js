const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const { createReport, listLocations, listMyReports } = require('../controllers/reportController');
const workflow = require('../controllers/workflowController');

const router = express.Router();

router.get('/locations', authenticate, listLocations);
router.get('/mine', authenticate, listMyReports);
router.post('/', authenticate, createReport);

router.get('/', authenticate, requireRole('admin', 'maintenance'), workflow.listReports);
router.patch('/:id/assignment', authenticate, requireRole('admin'), workflow.assignReport);
router.patch('/:id/status', authenticate, requireRole('admin', 'maintenance'), workflow.updateStatus);

router.get('/:id', authenticate, workflow.getReport);

module.exports = router;