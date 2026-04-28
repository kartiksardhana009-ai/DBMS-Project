// routes/paymentRoutes.js
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/paymentController');
const { authenticate, adminOnly } = require('../middleware/auth');

router.post('/',          authenticate,            ctrl.makePayment);
router.get ('/all',       authenticate, adminOnly, ctrl.getAllPayments);
router.get ('/:pnr',      authenticate,            ctrl.getPaymentByPNR);

module.exports = router;
