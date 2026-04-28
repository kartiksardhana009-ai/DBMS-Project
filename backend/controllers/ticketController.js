// ============================================================
//  controllers/ticketController.js
//  Book ticket, auto-generate PNR, view, cancel
// ============================================================

const pool = require('../db');

// ── Helpers ──────────────────────────────────────────────────

/** Generate unique PNR: PNR + timestamp + 3 random digits */
const generatePNR = () => {
  const ts  = Date.now().toString().slice(-8);
  const rnd = Math.floor(Math.random() * 900 + 100);
  return `PNR${ts}${rnd}`;
};

/** Generate seat number: [A-E] + coach(1-10) + '-' + seat(1-72) */
const generateSeat = () => {
  const coaches = ['A','B','C','D','E'];
  const coach   = coaches[Math.floor(Math.random() * coaches.length)];
  const coachNo = Math.ceil(Math.random() * 10);
  const seat    = Math.ceil(Math.random() * 72);
  return `${coach}${coachNo}-${seat}`;
};

// ── POST /api/tickets/book ────────────────────────────────────
exports.bookTicket = async (req, res) => {
  const { passenger_id, passenger_name, class_type, journey_date, train_no } = req.body;
  const username = req.user.username;

  if (!passenger_id || !passenger_name || !class_type || !journey_date || !train_no)
    return res.status(400).json({ error: 'All booking fields are required.' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1) Check train exists + seats available
    const [trains] = await conn.execute(
      'SELECT Seat_available FROM TRAIN WHERE Train_no=? FOR UPDATE',
      [train_no]
    );
    if (!trains.length)
      return res.status(404).json({ error: 'Train not found.' });
    if (trains[0].Seat_available < 1)
      return res.status(409).json({ error: 'No seats available. Please try another train.' });

    // 2) Check class exists and get fare
    const [classes] = await conn.execute(
      'SELECT Fare FROM CLASS WHERE Train_no=? AND Class_type=?',
      [train_no, class_type]
    );
    if (!classes.length)
      return res.status(404).json({ error: 'Selected class not available on this train.' });

    const fare  = classes[0].Fare;
    const pnr   = generatePNR();
    const seat  = generateSeat();
    const now   = new Date();

    // 3) Insert ticket
    await conn.execute(
      `INSERT INTO TICKET
       (PNR_No,Passenger_id,Passenger_name,Seat_no,Class_type,Date_time,Journey_date,Username,Train_no,Status)
       VALUES (?,?,?,?,?,?,?   ,?,?       ,'Confirmed')`,
      [pnr, passenger_id, passenger_name, seat, class_type, now, journey_date, username, train_no]
    );

    // 4) Decrement available seats
    await conn.execute(
      'UPDATE TRAIN SET Seat_available = Seat_available - 1 WHERE Train_no=?',
      [train_no]
    );

    await conn.commit();

    res.status(201).json({
      message:  'Ticket booked successfully!',
      pnr_no:   pnr,
      seat_no:  seat,
      fare,
      class_type,
      journey_date,
    });
  } catch (err) {
    await conn.rollback();
    console.error('bookTicket:', err);
    res.status(500).json({ error: 'Booking failed. Please try again.' });
  } finally {
    conn.release();
  }
};

// ── GET /api/tickets/my ───────────────────────────────────────
exports.myTickets = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT t.*, tr.Train_name, tr.Source, tr.Destination,
              tr.Dep_time, tr.Arr_time,
              p.Transaction_ID, p.Amount, p.Payment_time, p.Status AS Payment_Status
       FROM TICKET t
       JOIN TRAIN tr ON t.Train_no = tr.Train_no
       LEFT JOIN PAYMENT p ON t.PNR_No = p.PNR_No
       WHERE t.Username = ?
       ORDER BY t.Date_time DESC`,
      [req.user.username]
    );
    res.json(rows);
  } catch (err) {
    console.error('myTickets:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── GET /api/tickets/:pnr ─────────────────────────────────────
exports.getTicketByPNR = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT t.*, tr.Train_name, tr.Source, tr.Destination,
              tr.Dep_time, tr.Arr_time, r.Stop_name,
              u.F_Name, u.L_Name,
              p.Transaction_ID, p.Amount, p.Bank, p.Status AS Payment_Status
       FROM TICKET t
       JOIN TRAIN tr ON t.Train_no  = tr.Train_no
       JOIN ROUTE r  ON tr.Stop_no  = r.Stop_no
       JOIN USER  u  ON t.Username  = u.Username
       LEFT JOIN PAYMENT p ON t.PNR_No = p.PNR_No
       WHERE t.PNR_No = ?`,
      [req.params.pnr]
    );
    if (!rows.length) return res.status(404).json({ error: 'PNR not found.' });
    // Allow user to see only their own tickets (admin sees all)
    if (req.user.role !== 'admin' && rows[0].Username !== req.user.username)
      return res.status(403).json({ error: 'Forbidden.' });
    res.json(rows[0]);
  } catch (err) {
    console.error('getTicketByPNR:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── PATCH /api/tickets/:pnr/cancel ───────────────────────────
exports.cancelTicket = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      'SELECT * FROM TICKET WHERE PNR_No=? FOR UPDATE', [req.params.pnr]
    );
    if (!rows.length) return res.status(404).json({ error: 'PNR not found.' });
    const ticket = rows[0];

    if (req.user.role !== 'admin' && ticket.Username !== req.user.username)
      return res.status(403).json({ error: 'Forbidden.' });

    if (ticket.Status === 'Cancelled')
      return res.status(409).json({ error: 'Ticket already cancelled.' });

    await conn.execute(
      "UPDATE TICKET SET Status='Cancelled' WHERE PNR_No=?", [req.params.pnr]
    );
    await conn.execute(
      'UPDATE TRAIN SET Seat_available = Seat_available + 1 WHERE Train_no=?',
      [ticket.Train_no]
    );

    // Refund payment if exists
    await conn.execute(
      "UPDATE PAYMENT SET Status='Refunded' WHERE PNR_No=?", [req.params.pnr]
    );

    await conn.commit();
    res.json({ message: 'Ticket cancelled. Refund initiated.' });
  } catch (err) {
    await conn.rollback();
    console.error('cancelTicket:', err);
    res.status(500).json({ error: 'Server error.' });
  } finally {
    conn.release();
  }
};

// ── GET /api/tickets  (admin — all bookings) ─────────────────
exports.getAllTickets = async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT * FROM v_booking_summary ORDER BY Journey_date DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('getAllTickets:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};
