const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const applicationRoutes = require('./routes/applicationRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security headers on every response.
app.use(helmet());

// Only the React app's origin may call this API from a browser.
// When CLIENT_URL is unset, cross-origin requests are refused (same-origin still works).
app.use(cors({ origin: process.env.CLIENT_URL || false }));

// Request logging, switched off during automated tests to keep their output readable.
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Parse JSON request bodies into req.body. Small limit: an application is a few hundred bytes.
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/applications', applicationRoutes);

// These two must come last: notFound catches unmatched routes, errorHandler catches all errors.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
