const crypto = require('crypto');
const { logEvent } = require('../utils/logEvent');
const fs = require('fs/promises');
const path = require('path');
const Report = require('../models/Report');
const { visibleTo } = require('./workflowController');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const isId = (value) => /^[a-f0-9]{24}$/i.test(value);

function extensionFor(file) {
  if (file.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return '.jpg';
  if (file.subarray(0, 8).equals(PNG_SIGNATURE)) return '.png';
  if (file.toString('latin1', 0, 4) === 'RIFF' && file.toString('latin1', 8, 12) === 'WEBP') return '.webp';
  return null;
}

exports.removePhotoFile = (name) => fs.rm(path.join(UPLOAD_DIR, path.basename(name)), { force: true });

exports.uploadPhoto = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });

  const extension = Buffer.isBuffer(req.body) && extensionFor(req.body);
  if (!extension) {
    return res.status(400).json({ error: 'The photo must be a JPG, PNG, or WebP image.' });
  }

  const own = { _id: req.params.id, reporter: req.user._id };
  const report = await Report.findOne(own);
  if (!report) return res.status(404).json({ error: 'Report not found.' });
  if (report.status !== 'Reported' || report.photoUrl) {
    return res.status(409).json({ error: 'A photo can only be added once, before the report is verified.' });
  }

  const fileName = crypto.randomUUID() + extension;
  const filePath = path.join(UPLOAD_DIR, fileName);
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(filePath, req.body, { flag: 'wx' });

  let updated = null;
  try {
    updated = await Report.findOneAndUpdate(
      { ...own, status: 'Reported', photoUrl: null },
      { $set: { photoUrl: fileName } },
      { returnDocument: 'after' }
    );
  } finally {
    if (!updated) await fs.rm(filePath, { force: true });
  }
  if (!updated) {
    return res.status(409).json({ error: 'The report changed meanwhile. The photo was not saved.' });
  }

  logEvent(req, 'photo_uploaded', `${updated.location.name} report`);
  res.status(201).json({ message: 'Photo saved.' });
};

exports.showPhoto = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });

  const report = await Report.findOne({ ...visibleTo(req.user), _id: req.params.id });
  if (!report || !report.photoUrl) return res.status(404).json({ error: 'Photo not found.' });

  res.sendFile(path.basename(report.photoUrl), { root: UPLOAD_DIR }, (error) => {
    if (error && !res.headersSent) res.status(404).json({ error: 'Photo not found.' });
  });
};
