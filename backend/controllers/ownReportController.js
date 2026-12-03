const Report = require('../models/Report');
const { logEvent } = require('../utils/logEvent');
const Category = require('../models/Category');
const LOCATIONS = require('../utils/locations');
const { removePhotoFile } = require('./photoController');

const isId = (value) => /^[a-f0-9]{24}$/i.test(value);

exports.updateOwnReport = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });

  const { location, category, description } = req.body || {};
  if (!location || !LOCATIONS.some((item) => item.name === location.name)) {
    return res.status(400).json({ error: 'Please choose a location from the list.' });
  }
  if (typeof category !== 'string' || !(await Category.exists({ name: category, active: true }))) {
    return res.status(400).json({ error: 'Please choose an available category.' });
  }
  if (typeof description !== 'string' || !description.trim() || description.length > 500) {
    return res.status(400).json({ error: 'Description is required and must be 500 characters or fewer.' });
  }

  const own = { _id: req.params.id, reporter: req.user._id };
  const report = await Report.findOne(own);
  if (!report) return res.status(404).json({ error: 'Report not found.' });
  if (report.status !== 'Reported') {
    return res.status(409).json({ error: 'Only a report that has not been verified can be edited.' });
  }

  const updated = await Report.findOneAndUpdate(
    { ...own, status: 'Reported' },
    { $set: { 'location.name': location.name, category, description: description.trim() } },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) {
    return res.status(409).json({ error: 'The report changed meanwhile. Reload and try again.' });
  }

  logEvent(req, 'report_edited', `${updated.location.name} report`);
  res.json(updated);
};

exports.deleteOwnReport = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });

  const own = { _id: req.params.id, reporter: req.user._id };
  const report = await Report.findOne(own);
  if (!report) return res.status(404).json({ error: 'Report not found.' });
  if (report.status !== 'Reported') {
    return res.status(409).json({ error: 'Only a report that has not been verified can be deleted.' });
  }

  const deleted = await Report.findOneAndDelete({ ...own, status: 'Reported' });
  if (!deleted) {
    return res.status(409).json({ error: 'The report changed meanwhile. Reload and try again.' });
  }
  if (deleted.photoUrl) await removePhotoFile(deleted.photoUrl);

  logEvent(req, 'report_deleted', `${deleted.location.name} report`);
  res.json({ message: 'Report deleted.' });
};
