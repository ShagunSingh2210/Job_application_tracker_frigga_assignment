const mongoose = require('mongoose');

/**
 * Opens the Mongoose connection to MongoDB.
 * Fails fast with a helpful message when the connection string is missing,
 * and gives up after 10 seconds instead of hanging when the database is unreachable.
 *
 * @param {string | undefined} uri - MongoDB connection string (MONGO_URI).
 * @returns {Promise<typeof mongoose>} The connected Mongoose instance.
 */
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGO_URI is not set. Copy server/.env.example to server/.env and fill it in.');
  }
  return mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
}

module.exports = connectDB;
