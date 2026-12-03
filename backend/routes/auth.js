const express = require('express');
const { register, login } = require('../controllers/authController');
const loginLimiter = require('../middleware/loginLimiter');
const registerLimiter = require('../middleware/registerLimiter');

const router = express.Router();

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);

module.exports = router;