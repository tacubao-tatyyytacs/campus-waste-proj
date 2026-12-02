const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const { createReport, listLocations, listMyReports } = require('../controllers/reportController');
const workflow = require('../controllers/workflowController');
const { uploadPhoto, showPhoto } = require('../controllers/photoController');
const { updateOwnReport, deleteOwnReport } = require('../controllers/ownReportController');

const router = express.Router();
const photoBody = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' });

router.get('/locations', authenticate, listLocations);
router.get('/mine', authenticate, listMyReports);
router.post('/', authenticate, createReport);

router.get('/', authenticate, requireRole('admin', 'maintenance'), workflow.listReports);
router.patch('/:id/assignment', authenticate, requireRole('admin'), workflow.assignReport);
router.patch('/:id/status', authenticate, requireRole('admin', 'maintenance'), workflow.updateStatus);

router.post('/:id/photo', authenticate, photoBody, uploadPhoto);
router.get('/:id/photo', authenticate, showPhoto);

router.get('/:id', authenticate, workflow.getReport);
router.patch('/:id', authenticate, updateOwnReport);
router.delete('/:id', authenticate, deleteOwnReport);

module.exports = router;