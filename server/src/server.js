// Load server/.env into process.env before anything reads it.
require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;

/**
 * Connects to the database first, then starts accepting HTTP requests.
 * Exits the process if the database is unreachable, so the API never runs half-working.
 *
 * @returns {Promise<void>}
 */
async function start() {
  try {
    await connectDB(process.env.MONGO_URI);
    app.listen(PORT, () => {
      console.info(`API listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start the server:', error.message);
    process.exit(1);
  }
}

start();
