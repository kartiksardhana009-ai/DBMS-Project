// ============================================================
//  controllers/paymentController.js
// ============================================================

const pool = require('../db');

/** Simple TXN ID generator */
const generateTxn = () =>
  'TXN' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 100);

// ── POST /api/payments ────────────────────────────────────────
exports.makePayment = async (req, res) => {
  const { pnr_no, amount, bank, card_no } = req.body;

  if (!pnr_no || !amount || !bank || !card_no)
    return res.status(400).json({ error: 'All payment fields are required.' });

  if (!/^\d{16}$/.test(card_no))
    return res.status(400).json({ error: 'Card number must be 16 digits.' });

  try {
    // Verify PNR belongs to user (unless admin)
    const [tickets] = await pool.execute(
      'SELECT Username, Status FROM TICKET WHERE PNR_No=?', [pnr_no]
    );
    if (!tickets.length)
      return res.status(404).json({ error: 'PNR not found.' });
    if (req.user.role !== 'admin' && tickets[0].Username !== req.user.username)
      return res.status(403).json({ error: 'Forbidden.' });
    if (tickets[0].Status === 'Cancelled')
      return res.status(409).json({ error: 'Cannot pay for a cancelled ticket.' });

    // Check no duplicate payment
    const [existing] = await pool.execute(
      "SELECT Transaction_ID FROM PAYMENT WHERE PNR_No=? AND Status='Success'", [pnr_no]
    );
    if (existing.length)
      return res.status(409).json({ error: 'Payment already completed for this PNR.' });

    const txn = generateTxn();
    // Mask card (store last 4 digits prefixed with zeros for column length)
    const maskedCard = '0'.repeat(12) + card_no.slice(-4);

    await pool.execute(
      `INSERT INTO PAYMENT (Transaction_ID,Amount,Bank,Card_no,PNR_No,Status)
       VALUES (?,?,?,?,?,'Success')`,
      [txn, amount, bank, maskedCard, pnr_no]
    );

    res.status(201).json({
      message:        'Payment successful! 🎉',
      transaction_id: txn,
      amount,
      bank,
      pnr_no,
    });
  } catch (err) {
    console.error('makePayment:', err);
    res.status(500).json({ error: 'Payment processing failed.' });
  }
};

// ── GET /api/payments/:pnr ────────────────────────────────────
exports.getPaymentByPNR = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM PAYMENT WHERE PNR_No=?', [req.params.pnr]
    );
    if (!rows.length) return res.status(404).json({ error: 'No payment record found.' });
    res.json(rows[0]);
  } catch (err) {
    console.error('getPaymentByPNR:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── GET /api/payments  (admin) ────────────────────────────────
exports.getAllPayments = async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT p.*, t.Passenger_name, t.Username, t.Journey_date,
              tr.Train_name, tr.Source, tr.Destination
       FROM PAYMENT p
       JOIN TICKET t  ON p.PNR_No   = t.PNR_No
       JOIN TRAIN  tr ON t.Train_no  = tr.Train_no
       ORDER BY p.Payment_time DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('getAllPayments:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};
