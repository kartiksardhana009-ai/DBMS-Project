// routes/authRoutes.js
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

router.post('/register',       ctrl.register);
router.post('/login',          ctrl.login);
router.get ('/profile',        authenticate, ctrl.profile);
router.post('/add-mobile',     authenticate, ctrl.addMobile);
router.delete('/mobile/:mobile', authenticate, ctrl.deleteMobile);

module.exports = router;
