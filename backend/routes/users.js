const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');

const { listUsers, changeRole } = require('../controllers/userController');

const router = express.Router();

router.get('/', authenticate, requireRole('admin'), listUsers);
router.patch('/:id/role', authenticate, requireRole('admin'), changeRole);

router.get('/me', authenticate, (req, res) => {
  res.json(req.user);
});

module.exports = router;