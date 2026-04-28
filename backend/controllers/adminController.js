// ============================================================
//  controllers/adminController.js
//  Admin-only operations: user management, stats dashboard
// ============================================================

const pool = require('../db');

// ── GET /api/admin/stats ──────────────────────────────────────
exports.getStats = async (_req, res) => {
  try {
    const [[trains]]   = await pool.execute('SELECT COUNT(*) AS cnt FROM TRAIN');
    const [[users]]    = await pool.execute('SELECT COUNT(*) AS cnt FROM USER WHERE Role="user"');
    const [[bookings]] = await pool.execute('SELECT COUNT(*) AS cnt FROM TICKET');
    const [[confirmed]]= await pool.execute('SELECT COUNT(*) AS cnt FROM TICKET WHERE Status="Confirmed"');
    const [[cancelled]]= await pool.execute('SELECT COUNT(*) AS cnt FROM TICKET WHERE Status="Cancelled"');
    const [[revenue]]  = await pool.execute("SELECT COALESCE(SUM(Amount),0) AS total FROM PAYMENT WHERE Status='Success'");
    const [[routes]]   = await pool.execute('SELECT COUNT(*) AS cnt FROM ROUTE');
    const [[classes]]  = await pool.execute('SELECT COUNT(*) AS cnt FROM CLASS');

    res.json({
      trains:    trains.cnt,
      users:     users.cnt,
      routes:    routes.cnt,
      classes:   classes.cnt,
      bookings:  bookings.cnt,
      confirmed: confirmed.cnt,
      cancelled: cancelled.cnt,
      revenue:   parseFloat(revenue.total).toFixed(2),
    });
  } catch (err) {
    console.error('getStats:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── GET /api/admin/users ──────────────────────────────────────
exports.getAllUsers = async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT u.Username, u.F_Name, u.L_Name, u.City, u.State, u.PinCode, u.Role,
              GROUP_CONCAT(m.Mobile_no) AS mobiles,
              COUNT(t.PNR_No) AS ticket_count
       FROM USER u
       LEFT JOIN USER_MOBILE m ON u.Username = m.Username
       LEFT JOIN TICKET      t ON u.Username = t.Username
       GROUP BY u.Username
       ORDER BY u.Role DESC, u.Username`
    );
    res.json(rows);
  } catch (err) {
    console.error('getAllUsers:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── GET /api/admin/users/:username ───────────────────────────
exports.getUserDetail = async (req, res) => {
  try {
    const [users] = await pool.execute(
      `SELECT u.Username, u.F_Name, u.L_Name, u.City, u.State, u.PinCode, u.Role,
              GROUP_CONCAT(m.Mobile_no) AS mobiles
       FROM USER u
       LEFT JOIN USER_MOBILE m ON u.Username = m.Username
       WHERE u.Username = ?
       GROUP BY u.Username`,
      [req.params.username]
    );
    if (!users.length) return res.status(404).json({ error: 'User not found.' });

    const [tickets] = await pool.execute(
      `SELECT t.PNR_No, t.Passenger_name, t.Class_type, t.Seat_no, t.Journey_date,
              t.Status, tr.Train_name, p.Amount, p.Status AS Payment_Status
       FROM TICKET t
       JOIN TRAIN tr ON t.Train_no = tr.Train_no
       LEFT JOIN PAYMENT p ON t.PNR_No = p.PNR_No
       WHERE t.Username = ?
       ORDER BY t.Date_time DESC`,
      [req.params.username]
    );

    res.json({ ...users[0], tickets });
  } catch (err) {
    console.error('getUserDetail:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── PATCH /api/admin/users/:username/role ─────────────────────
exports.changeUserRole = async (req, res) => {
  const { role } = req.body;
  if (!['user','admin'].includes(role))
    return res.status(400).json({ error: 'Role must be "user" or "admin".' });

  // Prevent admin from demoting themselves
  if (req.params.username === req.user.username)
    return res.status(400).json({ error: 'Cannot change your own role.' });

  try {
    const [result] = await pool.execute(
      'UPDATE USER SET Role=? WHERE Username=?', [role, req.params.username]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'User not found.' });
    res.json({ message: `Role updated to "${role}".` });
  } catch (err) {
    console.error('changeUserRole:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── DELETE /api/admin/users/:username ────────────────────────
exports.deleteUser = async (req, res) => {
  if (req.params.username === req.user.username)
    return res.status(400).json({ error: 'Cannot delete your own account.' });

  try {
    const [result] = await pool.execute(
      'DELETE FROM USER WHERE Username=? AND Role != "admin"',
      [req.params.username]
    );
    if (!result.affectedRows)
      return res.status(400).json({ error: 'User not found or cannot delete admin.' });
    res.json({ message: 'User deleted.' });
  } catch (err) {
    console.error('deleteUser:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── GET /api/admin/report ─────────────────────────────────────
// Revenue report by train
exports.revenueReport = async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT tr.Train_no, tr.Train_name, tr.Source, tr.Destination,
              COUNT(t.PNR_No)        AS total_bookings,
              SUM(p.Amount)          AS total_revenue,
              AVG(p.Amount)          AS avg_fare,
              SUM(CASE WHEN t.Status='Cancelled' THEN 1 ELSE 0 END) AS cancellations
       FROM TRAIN tr
       LEFT JOIN TICKET  t ON tr.Train_no = t.Train_no
       LEFT JOIN PAYMENT p ON t.PNR_No    = p.PNR_No AND p.Status='Success'
       GROUP BY tr.Train_no
       ORDER BY total_revenue DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('revenueReport:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};
