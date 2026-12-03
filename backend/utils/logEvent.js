const SystemLog = require('../models/SystemLog');

const ACTIONS = [
  'login_success',
  'login_failed',
  'login_blocked',
  'register',
  'register_blocked',
  'role_changed',
  'category_added',
  'category_toggled',
  'report_created',
  'report_edited',
  'report_deleted',
  'report_assigned',
  'status_changed',
  'photo_uploaded',
];

function logEvent(req, action, details, actorId) {
  try {
    const actor = actorId || (req.user && req.user._id) || null;
    SystemLog.create({
      action,
      actor,
      details: String(details || '').slice(0, 300),
      ip: String(req.ip || '').slice(0, 64),
    }).catch((error) => console.error('Could not write the log:', error.message));
  } catch (error) {
    console.error('Could not write the log:', error.message);
  }
}

module.exports = { logEvent, ACTIONS };
