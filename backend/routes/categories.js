const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const { listCategories, createCategory, setActive } = require('../controllers/categoryController');

const router = express.Router();

router.get('/', authenticate, listCategories);
router.post('/', authenticate, requireRole('admin'), createCategory);
router.patch('/:id', authenticate, requireRole('admin'), setActive);

module.exports = router;
