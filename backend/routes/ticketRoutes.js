// routes/ticketRoutes.js
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/ticketController');
const { authenticate, adminOnly } = require('../middleware/auth');

// ── Static/named routes FIRST (before dynamic /:pnr) ─────────

router.get  ('/my',          authenticate,            ctrl.myTickets);
router.get  ('/all',         authenticate, adminOnly, ctrl.getAllTickets);

// Book ticket — support BOTH /book and / (root) so frontend
// URL /api/tickets/book AND /api/tickets/ both work correctly
router.post ('/book',        authenticate,            ctrl.bookTicket);
router.post ('/',            authenticate,            ctrl.bookTicket);

// ── Dynamic /:pnr routes LAST ─────────────────────────────────
router.get  ('/:pnr',        authenticate,            ctrl.getTicketByPNR);
router.patch('/:pnr/cancel', authenticate,            ctrl.cancelTicket);

module.exports = router;
