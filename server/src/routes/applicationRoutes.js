const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validateObjectId = require('../middleware/validateObjectId');
const {
  listApplications,
  getStats,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
} = require('../controllers/applicationController');

const router = express.Router();

router.get('/', asyncHandler(listApplications));
router.post('/', asyncHandler(createApplication));

// Must come before "/:id": otherwise Express would treat "stats" as an id.
router.get('/stats', asyncHandler(getStats));

router.get('/:id', validateObjectId, asyncHandler(getApplication));
router.patch('/:id', validateObjectId, asyncHandler(updateApplication));
router.delete('/:id', validateObjectId, asyncHandler(deleteApplication));

module.exports = router;
