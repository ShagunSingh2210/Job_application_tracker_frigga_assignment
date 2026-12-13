// Runs before every test file (see "setupFilesAfterEnv" in package.json).
// Set first, before app.js is loaded, so request logging stays off during tests.
process.env.NODE_ENV = 'test';

const os = require('os');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// The first run downloads a MongoDB binary, which can take a few minutes.
const STARTUP_TIMEOUT_MS = 10 * 60 * 1000;

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  // The MongoDB driver normally loads Node's "os" module with a dynamic import(), which
  // Jest's CommonJS sandbox does not support. Handing it the module directly avoids that.
  await mongoose.connect(mongoServer.getUri(), { runtimeAdapters: { os } });
}, STARTUP_TIMEOUT_MS);

// Every test starts from an empty database, so tests never depend on each other.
afterEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
