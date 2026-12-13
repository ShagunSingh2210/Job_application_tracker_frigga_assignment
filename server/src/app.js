const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();

// Security headers on every response.
app.use(helmet());

// Only the React app's origin may call this API from a browser.
// When CLIENT_URL is unset, cross-origin requests are refused (same-origin still works).
app.use(cors({ origin: process.env.CLIENT_URL || false }));

// Request logging, silenced during automated tests to keep output readable.
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Parse JSON request bodies into req.body.
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

module.exports = app;
