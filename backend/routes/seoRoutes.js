const router = require('express').Router();
const { asyncHandler } = require('../config/helpers');
const seo = require('../controllers/seoController');

// publik – dibuka mesin pencari lewat https://<website>/sitemap.xml (diteruskan oleh frontend/vercel.json)
router.get('/sitemap.xml', asyncHandler(seo.sitemap));

module.exports = router;
