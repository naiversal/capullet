const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const { requireAuth } = require('../middlewares/authMiddleware');
const report = require('../controllers/reportController');

// requireAuth dipasang per route (bukan router.use): router ini dipasang di /api, jadi router.use akan
// membuat alamat API yang tidak dikenal dibalas 401 "Sesi berakhir" (admin ter-logout) alih-alih 404.
router.get('/dashboard', requireAuth, asyncHandler(report.dashboard));
router.get('/reports/sales', requireAuth, asyncHandler(report.sales));
router.get('/reports/purchases', requireAuth, asyncHandler(report.purchases));
router.get('/reports/products', requireAuth, asyncHandler(report.products));

module.exports = router;
