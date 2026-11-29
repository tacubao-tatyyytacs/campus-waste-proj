// Account management for admins.
const User = require('../models/user');

const ROLES = ['user', 'maintenance', 'admin'];

// GET /api/users
exports.listUsers = async (req, res) => {
  const users = await User.find().select('name email role createdAt').sort({ name: 1 });
  res.json(users);
};

// PATCH /api/users/:id/role  body: { "role": "maintenance" }
exports.changeRole = async (req, res) => {
  const { role } = req.body || {};
  const { id } = req.params;

  if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ error: 'Invalid user ID.' });
  if (!ROLES.includes(role)) {
    return res.status(400).json({ error: 'Role must be user, maintenance, or admin.' });
  }
  // Prevents the last admin from locking everyone out by accident.
  if (id.toLowerCase() === String(req.user._id)) {
    return res.status(409).json({ error: 'You cannot change your own role.' });
  }

  const user = await User.findByIdAndUpdate(id, { role }, { returnDocument: 'after', runValidators: true })
    .select('name email role');
  if (!user) return res.status(404).json({ error: 'User not found.' });

  res.json(user);
};
