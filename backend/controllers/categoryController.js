const Category = require('../models/Category');
const { logEvent } = require('../utils/logEvent');

const isId = (value) => /^[a-f0-9]{24}$/i.test(value);
const shape = (category) => ({ _id: category._id, name: category.name, active: category.active });

exports.listCategories = async (req, res) => {
  const all = req.user.role === 'admin' && req.query.all === 'true';
  const data = await Category.find(all ? {} : { active: true }).select('name active').sort({ name: 1 });
  res.json(data);
};

exports.createCategory = async (req, res) => {
  const raw = req.body && req.body.name;
  if (typeof raw !== 'string') return res.status(400).json({ error: 'Category name is required.' });

  const name = raw.trim().replace(/\s+/g, ' ').toLowerCase();
  if (!/^[a-z0-9][a-z0-9 -]{1,29}$/.test(name)) {
    return res.status(400).json({ error: 'Use 2 to 30 letters, numbers, spaces, or hyphens.' });
  }
  if (await Category.findOne({ name })) {
    return res.status(409).json({ error: 'That category already exists.' });
  }

  const category = await Category.create({ name });
  logEvent(req, 'category_added', category.name);
  res.status(201).json(shape(category));
};

exports.setActive = async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ error: 'Invalid category ID.' });
  const { active } = req.body || {};
  if (typeof active !== 'boolean') return res.status(400).json({ error: 'Active must be true or false.' });

  if (!active) {
    const others = await Category.countDocuments({ active: true, _id: { $ne: req.params.id } });
    if (others === 0) {
      return res.status(409).json({ error: 'At least one category must stay available.' });
    }
  }

  const category = await Category.findByIdAndUpdate(req.params.id, { active }, { returnDocument: 'after' });
  if (!category) return res.status(404).json({ error: 'Category not found.' });

  logEvent(req, 'category_toggled', `${category.name} is now ${active ? 'available' : 'turned off'}`);
  res.json(shape(category));
};
