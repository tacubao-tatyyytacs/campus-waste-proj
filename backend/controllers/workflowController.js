const Report = require('../models/Report');
const { logEvent } = require('../utils/logEvent');
const User = require('../models/user');
const { NEXT_STATUS, STATUSES } = require('../utils/status');
const { buildSearch } = require('../utils/search');

const isId = (value) => typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);
const notFound = (res) => res.status(404).json({ error: 'Report not found.' });

function visibleTo(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'maintenance') return { assignedTo: user._id };
  return { reporter: user._id };
}

exports.visibleTo = visibleTo;

exports.listReports = async (req, res) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    return res.status(400).json({ error: 'Page must be 1 or more, and limit must be from 1 to 50.' });
  }

  const search = buildSearch(req.query.search);
  if (search.error) return res.status(400).json({ error: search.error });

  const filter = { ...visibleTo(req.user), ...search.filter };
  const { status } = req.query;
  if (status !== undefined) {
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Unknown status.' });
    }
    filter.status = status;
  }

  const data = await Report.find(filter)
    .select('-statusHistory')
    .populate('reporter', 'name')
    .populate('assignedTo', 'name')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  const total = await Report.countDocuments(filter);

  res.json({ data, pagination: { page, limit, total } });
};

exports.getReport = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });

  const report = await Report.findOne({ ...visibleTo(req.user), _id: req.params.id })
    .populate('reporter', 'name')
    .populate('assignedTo', 'name')
    .populate('statusHistory.changedBy', 'name');
  if (!report) return notFound(res);

  res.json(report);
};

exports.assignReport = async (req, res) => {
  const { staffId } = req.body || {};
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });
  if (!isId(staffId)) return res.status(400).json({ error: 'Choose a maintenance staff member.' });

  const staff = await User.findOne({ _id: staffId, role: 'maintenance' });
  if (!staff) return res.status(400).json({ error: 'That account is not maintenance staff.' });

  const report = await Report.findById(req.params.id);
  if (!report) return notFound(res);
  if (report.status === 'Resolved') {
    return res.status(409).json({ error: 'A resolved report cannot be reassigned.' });
  }

  report.assignedTo = staff._id;
  report.assignedAt = new Date();
  await report.save();

  logEvent(req, 'report_assigned', `${report.location.name} report to ${staff.email}`);
  res.json({ message: 'Report assigned.', assignedTo: { id: staff._id, name: staff.name } });
};

exports.updateStatus = async (req, res) => {
  const { status, note = '' } = req.body || {};
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid report ID.' });
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Unknown status.' });
  if (typeof note !== 'string' || note.length > 500) {
    return res.status(400).json({ error: 'The note must be text of 500 characters or fewer.' });
  }
  if (status === 'Resolved' && !note.trim()) {
    return res.status(400).json({ error: 'A note is required to resolve a report.' });
  }

  const allowed = { ...visibleTo(req.user), _id: req.params.id };
  const report = await Report.findOne(allowed);
  if (!report) return notFound(res);
  if (NEXT_STATUS[report.status] !== status) {
    return res.status(409).json({ error: `A ${report.status} report cannot be changed to ${status}.` });
  }

  const previous = report.status;
  const updated = await Report.findOneAndUpdate(
    { ...allowed, status: report.status },
    {
      $set: { status },
      $push: {
        statusHistory: {
          fromStatus: report.status,
          toStatus: status,
          changedBy: req.user._id,
          changedAt: new Date(),
          note: note.trim(),
        },
      },
    },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) {
    return res.status(409).json({ error: 'The report changed meanwhile. Reload and try again.' });
  }

  logEvent(req, 'status_changed', `${updated.location.name} report: ${previous} to ${status}`);
  res.json(updated);
};
