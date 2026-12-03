const MAX_LENGTH = 100;

function buildSearch(raw) {
  if (raw === undefined) return { filter: {} };
  if (typeof raw !== 'string' || raw.length > MAX_LENGTH * 2) {
    return { error: `Search must be text of ${MAX_LENGTH} characters or fewer.` };
  }

  const text = raw.trim();
  if (text.length > MAX_LENGTH) {
    return { error: `Search must be text of ${MAX_LENGTH} characters or fewer.` };
  }
  if (text === '') return { filter: {} };

  const pattern = new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return {
    filter: {
      $or: [{ description: pattern }, { 'location.name': pattern }, { category: pattern }],
    },
  };
}

module.exports = { buildSearch };
