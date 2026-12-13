const path = require('path');

// Load server/.env into process.env before any other module reads it.
// An absolute path means this works no matter which folder the command is run from.
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const app = require('./app');
const connectDB = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;

/**
 * Prints one readable line for a startup failure and stops the process with exit code 1.
 *
 * @param {string} message - What went wrong, in plain words.
 * @returns {never}
 */
function exitWithError(message) {
  console.error(`Startup failed: ${message}`);
  process.exit(1);
}

/**
 * Starts the HTTP server and reports a busy port clearly instead of crashing with a stack trace.
 *
 * @returns {void}
 */
function listen() {
  const server = app.listen(PORT);

  server.on('listening', () => {
    console.info(`API listening on http://localhost:${PORT}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      exitWithError(`port ${PORT} is already in use. Stop the other process or set a different PORT in server/.env.`);
    }
    exitWithError(error.message);
  });
}

/**
 * Connects to the database first, then starts accepting HTTP requests,
 * so the API never runs without its database.
 *
 * @returns {Promise<void>}
 */
async function start() {
  try {
    await connectDB(process.env.MONGO_URI);
    console.info('Connected to MongoDB');
  } catch (error) {
    exitWithError(`could not connect to MongoDB. ${error.message}`);
  }
  listen();
}

start();
