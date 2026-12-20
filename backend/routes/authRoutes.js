const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth, optionalAuth } = require('../middlewares/authMiddleware');
const auth = require('../controllers/authController');
const { loginLimiter, loginConnLimiter } = require('../middlewares/rateLimitMiddleware');

router.post('/login', loginConnLimiter, loginLimiter, asyncHandler(auth.login));
router.get('/me', requireAuth, asyncHandler(auth.me));
router.put('/password', requireAuth, asyncHandler(auth.changePassword));
router.post('/logout', optionalAuth, asyncHandler(auth.logout)); // mencabut token yang dipakai

module.exports = router;
