const { logEvent } = require('../utils/logEvent');
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_ACCOUNT = 5;
const MAX_PER_ADDRESS = 50;

const attempts = new Map();

function entryFor(key, now) {
  let entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    attempts.set(key, entry);
  }
  return entry;
}

function removeExpired(now) {
  for (const [key, entry] of attempts) {
    if (entry.resetAt <= now) attempts.delete(key);
  }
}

module.exports = (req, res, next) => {
  const now = Date.now();
  if (attempts.size > 1000) removeExpired(now);

  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const accountKey = `account:${req.ip}:${email}`;
  const account = entryFor(accountKey, now);
  const address = entryFor(`address:${req.ip}`, now);

  const blocked = [
    account.count >= MAX_PER_ACCOUNT && account,
    address.count >= MAX_PER_ADDRESS && address,
  ].filter(Boolean);

  if (blocked.length) {
    const seconds = Math.ceil((Math.max(...blocked.map((entry) => entry.resetAt)) - now) / 1000);
    logEvent(req, 'login_blocked', email.slice(0, 100));
    res.set('Retry-After', String(seconds));
    return res.status(429).json({
      error: `Too many login attempts. Try again in ${Math.ceil(seconds / 60)} minute(s).`,
    });
  }

  account.count += 1;
  address.count += 1;

  res.on('finish', () => {
    if (res.statusCode === 401) return;
    address.count -= 1;
    if (res.statusCode === 200) {
      attempts.delete(accountKey);
    } else {
      account.count -= 1;
    }
  });

  next();
};
