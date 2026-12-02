const Report = require('../models/Report');
const LOCATIONS = require('../utils/locations');
const { STATUSES } = require('../utils/status');

const DAY_MS = 24 * 60 * 60 * 1000;

exports.getStats = async (req, res) => {
  const [statusRows, locationRows, categoryRows, unassignedOpen, last30Days] = await Promise.all([
    Report.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Report.aggregate([
      {
        $group: {
          _id: '$location.name',
          total: { $sum: 1 },
          open: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 0, 1] } },
        },
      },
    ]),
    Report.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    Report.countDocuments({ assignedTo: null, status: { $ne: 'Resolved' } }),
    Report.countDocuments({ createdAt: { $gte: new Date(Date.now() - 30 * DAY_MS) } }),
  ]);

  const byStatus = {};
  STATUSES.forEach((status) => { byStatus[status] = 0; });
  statusRows.forEach((row) => { if (row._id in byStatus) byStatus[row._id] = row.count; });

  const found = new Map(locationRows.map((row) => [row._id, row]));
  const names = [...LOCATIONS.map((item) => item.name), ...[...found.keys()].filter((name) => !LOCATIONS.some((item) => item.name === name))];
  const byLocation = names
    .map((name) => ({ name, total: found.get(name)?.total || 0, open: found.get(name)?.open || 0 }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

  const byCategory = categoryRows
    .map((row) => ({ name: row._id, count: row.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
  res.json({ total, byStatus, byLocation, byCategory, unassignedOpen, last30Days });
};
