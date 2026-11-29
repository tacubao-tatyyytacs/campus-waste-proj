const Report = require('../models/Report');

const CATEGORIES = ['recyclable', 'biodegradable'];

exports.createReport = async (req, res) => {
  const { location, category, description } = req.body || {};

  if (!location || typeof location.name !== 'string' || !location.name.trim()) {
    return res.status(400).json({ error: 'Location name is required.' });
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