// routes/trainRoutes.js
// ⚠️  IMPORTANT: static paths MUST come before dynamic /:param routes
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/trainController');
const { authenticate, adminOnly } = require('../middleware/auth');

// ── Static paths first (avoid /:train_no swallowing them) ────
router.get ('/search',  ctrl.searchTrains);
router.get ('/routes',  ctrl.getAllRoutes);

// ROUTE sub-resource (static prefix 'routes' before /:train_no)
router.post  ('/routes/add',        authenticate, adminOnly, ctrl.addRoute);
router.put   ('/routes/:stop_no',   authenticate, adminOnly, ctrl.updateRoute);
router.delete('/routes/:stop_no',   authenticate, adminOnly, ctrl.deleteRoute);

// CLASS sub-resource (static prefix 'class' before /:train_no)
router.post  ('/class/add',                   authenticate, adminOnly, ctrl.addClass);
router.put   ('/class/:train_no/:class_type', authenticate, adminOnly, ctrl.updateClass);
router.delete('/class/:train_no/:class_type', authenticate, adminOnly, ctrl.deleteClass);

// ── Root + dynamic /:train_no routes ─────────────────────────
router.get ('/',             ctrl.getAllTrains);
router.post('/',             authenticate, adminOnly, ctrl.addTrain);

router.get   ('/:train_no',          ctrl.getTrainById);
router.get   ('/:train_no/classes',  ctrl.getClasses);
router.put   ('/:train_no',          authenticate, adminOnly, ctrl.updateTrain);
router.delete('/:train_no',          authenticate, adminOnly, ctrl.deleteTrain);

module.exports = router;
