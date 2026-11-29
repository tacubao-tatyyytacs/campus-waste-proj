const Report = require('../models/Report');
const LOCATIONS = require('../utils/locations');

const CATEGORIES = ['recyclable', 'biodegradable'];

// Sends the location choices to the report form.
exports.listLocations = (req, res) => res.json(LOCATIONS);

// Lists only the logged-in person's reports, one page at a time.
exports.listMyReports = async (req, res) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    return res.status(400).json({ error: 'Page must be 1 or more, and limit must be from 1 to 50.' });
  }

  // The owner comes from the login token, never from the browser.
  const mine = { reporter: req.user._id };

  const data = await Report.find(mine)
    .select('location category description status createdAt')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  const total = await Report.countDocuments(mine);

  const counts = {};
  for (const status of ['Reported', 'Verified', 'Collected', 'Resolved']) {
    counts[status] = await Report.countDocuments({ ...mine, status });
  }

  res.json({ data, pagination: { page, limit, total }, counts });
};

exports.createReport = async (req, res) => {
  const { location, category, description } = req.body || {};

  if (!location || typeof location.name !== 'string' || !location.name.trim()) {
    return res.status(400).json({ error: 'Location name is required.' });
  }
  // Only accept a location from our list.
  if (!LOCATIONS.some((item) => item.name === location.name)) {
    return res.status(400).json({ error: 'Please choose a location from the list.' });
  }
  if (!CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Category must be recyclable or biodegradable.' });
  }
  if (typeof description !== 'string' || !description.trim()) {
    return res.status(400).json({ error: 'Description is required.' });
  }
  if (description.length > 500) {
    return res.status(400).json({ error: 'Description must be 500 characters or fewer.' });
  }

  const report = await Report.create({
    reporter: req.user._id,
    location: { name: location.name, lat: location.lat, lng: location.lng },
    category,
    description,
    statusHistory: [
      { fromStatus: null, toStatus: 'Reported', changedBy: req.user._id },
    ],
  });

  res.status(201).json(report);
};