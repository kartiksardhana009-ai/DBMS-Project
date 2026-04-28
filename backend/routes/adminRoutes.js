// routes/adminRoutes.js
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/adminController');
const { authenticate, adminOnly } = require('../middleware/auth');

// All admin routes require auth + admin role
router.use(authenticate, adminOnly);

router.get  ('/stats',                   ctrl.getStats);
router.get  ('/users',                   ctrl.getAllUsers);
router.get  ('/users/:username',         ctrl.getUserDetail);
router.patch('/users/:username/role',    ctrl.changeUserRole);
router.delete('/users/:username',        ctrl.deleteUser);
router.get  ('/report/revenue',          ctrl.revenueReport);

module.exports = router;
