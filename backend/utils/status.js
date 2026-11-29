const NEXT_STATUS = {
  Reported: 'Verified',
  Verified: 'Collected',
  Collected: 'Resolved',
};

module.exports = { NEXT_STATUS, STATUSES: ['Reported', 'Verified', 'Collected', 'Resolved'] };
