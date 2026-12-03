const SystemLog = require('../models/SystemLog');
const { ACTIONS } = require('../utils/logEvent');

exports.listLogs = async (req, res) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);
  if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    return res.status(400).json({ error: 'Page must be 1 or more, and limit must be from 1 to 50.' });
  }

  const filter = {};
  const { action } = req.query;
  if (action !== undefined) {
    if (!ACTIONS.includes(action)) return res.status(400).json({ error: 'Unknown action.' });
    filter.action = action;
  }

  const data = await SystemLog.find(filter)
    .populate('actor', 'name email')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  const total = await SystemLog.countDocuments(filter);

  res.json({ data, pagination: { page, limit, total } });
};
