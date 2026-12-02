require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const seedAdmin = require('./utils/seedAdmin');
const seedCategories = require('./utils/seedCategories');

const PORT = process.env.PORT || 3000;

connectDB()
  .then(seedAdmin)
  .then(seedCategories)
  .then(() => {
    app.listen(PORT, (error) => {
      if (error) {
        console.error('Could not start the server:', error.message);
        process.exit(1);
      }
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Startup failed:', err.message);
    process.exit(1);
  });