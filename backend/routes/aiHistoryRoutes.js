const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const aiHistory = require('../controllers/aiHistoryController');

router.get('/', requireAuth, asyncHandler(aiHistory.list));

module.exports = router;
