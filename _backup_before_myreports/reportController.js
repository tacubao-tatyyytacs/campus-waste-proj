const Report = require('../models/Report');
const LOCATIONS = require('../utils/locations');

const CATEGORIES = ['recyclable', 'biodegradable'];

// Sends the location choices to the report form.
exports.listLocations = (req, res) => res.json(LOCATIONS);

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