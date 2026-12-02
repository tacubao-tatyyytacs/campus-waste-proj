const Category = require('../models/Category');

module.exports = async function seedCategories() {
  for (const name of ['recyclable', 'biodegradable']) {
    await Category.updateOne({ name }, { $setOnInsert: { active: true } }, { upsert: true });
  }
};
