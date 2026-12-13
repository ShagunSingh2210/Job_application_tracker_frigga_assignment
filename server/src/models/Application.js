const mongoose = require('mongoose');

/** The stages an application moves through, in pipeline order. */
const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

const TEXT_MAX_LENGTH = 100;
const NOTES_MAX_LENGTH = 1000;

// Dates arrive as "YYYY-MM-DD" and are stored as midnight UTC. A user east of UTC
// (for example in India) picking today's date can be a few hours "ahead" of the server,
// so one day of tolerance keeps today valid everywhere.
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Checks that a date is not later than now (allowing one day for time zones).
 *
 * @param {Date | null | undefined} value - The applied date.
 * @returns {boolean} True when empty or not in the future.
 */
function isNotInFuture(value) {
  if (!value) {
    return true;
  }
  return value.getTime() <= Date.now() + ONE_DAY_MS;
}

/**
 * Checks that a string is an absolute http or https URL.
 *
 * @param {string | null | undefined} value - The job posting link.
 * @returns {boolean} True when empty or a valid http(s) URL.
 */
function isHttpUrl(value) {
  if (!value) {
    return true;
  }
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [TEXT_MAX_LENGTH, `Company must be ${TEXT_MAX_LENGTH} characters or fewer`],
      cast: 'Company must be text',
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [TEXT_MAX_LENGTH, `Role must be ${TEXT_MAX_LENGTH} characters or fewer`],
      cast: 'Role must be text',
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: `Status must be one of: ${STATUSES.join(', ')}`,
      },
      default: 'Wishlist',
      index: true,
      cast: 'Status must be text',
    },
    appliedDate: {
      type: Date,
      cast: 'Applied date must be a valid date',
      validate: {
        validator: isNotInFuture,
        message: 'Applied date cannot be in the future',
      },
    },
    jobUrl: {
      type: String,
      trim: true,
      cast: 'Job URL must be text',
      validate: {
        validator: isHttpUrl,
        message: 'Job URL must be a valid link starting with http:// or https://',
      },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [NOTES_MAX_LENGTH, `Notes must be ${NOTES_MAX_LENGTH} characters or fewer`],
      cast: 'Notes must be text',
    },
  },
  {
    // Adds createdAt and updatedAt, maintained automatically by Mongoose.
    timestamps: true,
    // Leaves out Mongoose's internal "__v" version field.
    versionKey: false,
  },
);

const Application = mongoose.model('Application', applicationSchema);

module.exports = { Application, STATUSES };
