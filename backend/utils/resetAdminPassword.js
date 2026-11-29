const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/user');

async function resetAdminPassword() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.');
  }
  if (password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters and at most 72 bytes.');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await User.updateOne({ email, role: 'admin' }, { $set: { passwordHash } });

  if (result.matchedCount === 0) {
    throw new Error('No admin account uses ADMIN_EMAIL. Nothing was changed.');
  }
  console.log('Admin password updated.');
}

resetAdminPassword()
  .catch((error) => {
    console.error('Password not updated:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
