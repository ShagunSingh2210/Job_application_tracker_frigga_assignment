const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const { Application } = require('../src/models/Application');

/**
 * Returns a date the given number of days before today, at midnight UTC,
 * which matches how dates picked in the form are stored.
 *
 * @param {number} days - How many days ago.
 * @returns {Date}
 */
function daysAgo(days) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - days);
  return date;
}

const SAMPLE_APPLICATIONS = [
  { company: 'Northwind Analytics', role: 'Senior data scientist', status: 'Interview', appliedDate: daysAgo(18), jobUrl: 'https://careers.northwind-analytics.example/jobs/ds-412', notes: 'Second round is a take-home on churn modelling.' },
  { company: 'Larkspur Health', role: 'Machine learning engineer', status: 'Applied', appliedDate: daysAgo(6), jobUrl: 'https://larkspurhealth.example/careers/mle', notes: 'Referred by a former colleague.' },
  { company: 'Bramble & Finch', role: 'Full-stack developer (MERN)', status: 'Offer', appliedDate: daysAgo(34), jobUrl: 'https://jobs.bramblefinch.example/fsd', notes: 'Offer valid until the end of the month.' },
  { company: 'Tidewater Logistics', role: 'Data engineer', status: 'Rejected', appliedDate: daysAgo(41), notes: 'Position filled internally.' },
  { company: 'Quillon Labs', role: 'Applied AI engineer', status: 'Wishlist', jobUrl: 'https://quillonlabs.example/jobs/applied-ai' },
  { company: 'Meridian Bank', role: 'Quantitative analyst', status: 'Applied', appliedDate: daysAgo(3) },
  { company: 'Orchard Street Media', role: 'Analytics engineer', status: 'Interview', appliedDate: daysAgo(12), notes: 'Panel interview booked for next Tuesday.' },
  { company: 'Cobalt Robotics Group', role: 'Computer vision engineer', status: 'Applied', appliedDate: daysAgo(9), jobUrl: 'https://cobaltrobotics.example/careers/cv' },
  { company: 'Fernhill Energy', role: 'Junior backend developer', status: 'Rejected', appliedDate: daysAgo(27) },
  { company: 'Atlas Learning', role: 'Data scientist, product', status: 'Wishlist', notes: 'Opens applications in January.' },
  { company: 'Kestrel Insurance', role: 'MLOps engineer', status: 'Applied', appliedDate: daysAgo(1) },
  { company: 'Silverline Retail', role: 'Business intelligence developer', status: 'Interview', appliedDate: daysAgo(15), jobUrl: 'https://silverline.example/jobs/bi-dev' },
];

/**
 * Replaces every application in the database with the sample data above.
 * Refuses to run in production so real data can never be wiped by accident.
 *
 * @returns {Promise<void>}
 */
async function seed() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to seed: NODE_ENV is production.');
    process.exitCode = 1;
    return;
  }

  await connectDB(process.env.MONGO_URI);
  try {
    const { deletedCount } = await Application.deleteMany({});
    const inserted = await Application.insertMany(SAMPLE_APPLICATIONS);
    console.info(`Removed ${deletedCount} existing applications and inserted ${inserted.length} sample applications.`);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error(`Seeding failed: ${error.message}`);
  process.exitCode = 1;
});
