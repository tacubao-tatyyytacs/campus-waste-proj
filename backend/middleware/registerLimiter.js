const { logEvent } = require('../utils/logEvent');
const WINDOW_MS = 60 * 60 * 1000;
const MAX_ATTEMPTS = 20;
const MAX_CREATED = 5;

const records = new Map();

function recordFor(ip, now) {
  let record = records.get(ip);
  if (!record || record.resetAt <= now) {
    record = { attempts: 0, created: 0, resetAt: now + WINDOW_MS };
    records.set(ip, record);
  }
  return record;
}

function removeExpired(now) {
  for (const [key, record] of records) {
    if (record.resetAt <= now) records.delete(key);
  }
}

module.exports = (req, res, next) => {
  const now = Date.now();
  if (records.size > 1000) removeExpired(now);

  const record = recordFor(req.ip, now);

  if (record.attempts >= MAX_ATTEMPTS || record.created >= MAX_CREATED) {
    const seconds = Math.ceil((record.resetAt - now) / 1000);
    logEvent(req, 'register_blocked', '');
    res.set('Retry-After', String(seconds));
    return res.status(429).json({
      error: `Too many registrations from this address. Try again in ${Math.ceil(seconds / 60)} minute(s).`,
    });
  }

  record.attempts += 1;

  res.on('finish', () => {
    if (res.statusCode === 201) record.created += 1;
  });

  next();
};
