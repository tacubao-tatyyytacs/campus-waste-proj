const bcrypt = require('bcryptjs');
const { logEvent } = require('../utils/logEvent');
const jwt = require('jsonwebtoken');
const User = require('../models/user');

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );
}

exports.register = async (req, res) => {
  const { name, email, password } = req.body || {};

  if (![name, email, password].every((v) => typeof v === 'string' && v.trim())) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  if (Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Password is too long (72 bytes maximum).' });
  }

  const existing = await User.findOne({ email: email.trim().toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: 'Email is already registered.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await User.create({ name, email, passwordHash });
  logEvent(req, 'register', user.email, user._id);

  res.status(201).json({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};

  if (![email, password].every((v) => typeof v === 'string' && v.trim())) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));

  if (!passwordOk) {
    logEvent(req, 'login_failed', email.trim().toLowerCase().slice(0, 100));
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  logEvent(req, 'login_success', user.email, user._id);
  res.json({
    token: signToken(user),
    user: { id: user._id, name: user.name, role: user.role },
  });
};