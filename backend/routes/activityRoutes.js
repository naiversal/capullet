const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const activity = require('../controllers/activityController');

router.get('/', requireAuth, asyncHandler(activity.list));

module.exports = router;
