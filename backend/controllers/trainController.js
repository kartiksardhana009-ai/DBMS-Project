// ============================================================
//  controllers/trainController.js
//  CRUD for TRAIN, ROUTE, CLASS
// ============================================================

const pool = require('../db');

// ── GET /api/trains ──────────────────────────────────────────
exports.getAllTrains = async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT t.*, r.Stop_name,
              GROUP_CONCAT(CONCAT(c.Class_type,':',c.Fare) ORDER BY c.Fare) AS classes
       FROM TRAIN t
       JOIN ROUTE r ON t.Stop_no = r.Stop_no
       LEFT JOIN CLASS c ON t.Train_no = c.Train_no
       GROUP BY t.Train_no`
    );
    res.json(rows);
  } catch (err) {
    console.error('getAllTrains:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── GET /api/trains/search?source=&destination= ──────────────
exports.searchTrains = async (req, res) => {
  const { source, destination } = req.query;
  if (!source || !destination)
    return res.status(400).json({ error: 'source and destination required.' });

  try {
    const [rows] = await pool.execute(
      `SELECT t.*, r.Stop_name,
              GROUP_CONCAT(CONCAT(c.Class_type,':',c.Fare) ORDER BY c.Fare) AS classes
       FROM TRAIN t
       JOIN ROUTE r ON t.Stop_no = r.Stop_no
       LEFT JOIN CLASS c ON t.Train_no = c.Train_no
       WHERE LOWER(t.Source) LIKE LOWER(?) AND LOWER(t.Destination) LIKE LOWER(?)
       GROUP BY t.Train_no`,
      [`%${source}%`, `%${destination}%`]
    );
    res.json(rows);
  } catch (err) {
    console.error('searchTrains:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── GET /api/trains/:train_no ────────────────────────────────
exports.getTrainById = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT t.*, r.Stop_name FROM TRAIN t
       JOIN ROUTE r ON t.Stop_no = r.Stop_no
       WHERE t.Train_no = ?`,
      [req.params.train_no]
    );
    if (!rows.length) return res.status(404).json({ error: 'Train not found.' });

    const [classes] = await pool.execute(
      'SELECT Class_type, Fare FROM CLASS WHERE Train_no = ?',
      [req.params.train_no]
    );
    res.json({ ...rows[0], classes });
  } catch (err) {
    console.error('getTrainById:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── POST /api/trains  (admin) ────────────────────────────────
exports.addTrain = async (req, res) => {
  const { train_no, train_name, source, destination,
          arr_time, dep_time, distance, seat_available, stop_no } = req.body;

  if (!train_no || !train_name || !source || !destination ||
      !arr_time  || !dep_time  || !distance || !seat_available || !stop_no)
    return res.status(400).json({ error: 'All train fields required.' });

  try {
    await pool.execute(
      `INSERT INTO TRAIN
       (Train_no,Train_name,Source,Destination,Arr_time,Dep_time,Distance,Seat_available,Stop_no)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [train_no, train_name, source, destination,
       arr_time, dep_time, distance, seat_available, stop_no]
    );
    res.status(201).json({ message: 'Train added successfully.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ error: 'Train number already exists.' });
    console.error('addTrain:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── PUT /api/trains/:train_no  (admin) ───────────────────────
exports.updateTrain = async (req, res) => {
  const { train_name, source, destination,
          arr_time, dep_time, distance, seat_available, stop_no } = req.body;
  try {
    const [result] = await pool.execute(
      `UPDATE TRAIN SET Train_name=?,Source=?,Destination=?,Arr_time=?,Dep_time=?,
       Distance=?,Seat_available=?,Stop_no=? WHERE Train_no=?`,
      [train_name, source, destination, arr_time, dep_time,
       distance, seat_available, stop_no, req.params.train_no]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Train not found.' });
    res.json({ message: 'Train updated.' });
  } catch (err) {
    console.error('updateTrain:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── DELETE /api/trains/:train_no  (admin) ───────────────────
exports.deleteTrain = async (req, res) => {
  try {
    const [result] = await pool.execute(
      'DELETE FROM TRAIN WHERE Train_no=?', [req.params.train_no]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Train not found.' });
    res.json({ message: 'Train deleted.' });
  } catch (err) {
    console.error('deleteTrain:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── ROUTE CRUD ───────────────────────────────────────────────

exports.getAllRoutes = async (_req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM ROUTE ORDER BY Stop_no');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
};

exports.addRoute = async (req, res) => {
  const { stop_name } = req.body;
  if (!stop_name) return res.status(400).json({ error: 'Stop name required.' });
  try {
    const [result] = await pool.execute(
      'INSERT INTO ROUTE (Stop_name) VALUES (?)', [stop_name]
    );
    res.status(201).json({ message: 'Route added.', stop_no: result.insertId });
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
};

exports.updateRoute = async (req, res) => {
  const { stop_name } = req.body;
  try {
    await pool.execute('UPDATE ROUTE SET Stop_name=? WHERE Stop_no=?',
      [stop_name, req.params.stop_no]);
    res.json({ message: 'Route updated.' });
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
};

exports.deleteRoute = async (req, res) => {
  try {
    await pool.execute('DELETE FROM ROUTE WHERE Stop_no=?', [req.params.stop_no]);
    res.json({ message: 'Route deleted.' });
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
};

// ── CLASS CRUD ───────────────────────────────────────────────

exports.getClasses = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM CLASS WHERE Train_no=?', [req.params.train_no]
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
};

exports.addClass = async (req, res) => {
  const { train_no, class_type, fare } = req.body;
  if (!train_no || !class_type || !fare)
    return res.status(400).json({ error: 'All class fields required.' });
  try {
    await pool.execute(
      'INSERT INTO CLASS (Train_no,Class_type,Fare) VALUES (?,?,?)',
      [train_no, class_type, fare]
    );
    res.status(201).json({ message: 'Class added.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ error: 'Class already exists for this train.' });
    res.status(500).json({ error: 'Server error.' });
  }
};

exports.updateClass = async (req, res) => {
  const { fare } = req.body;
  const { train_no, class_type } = req.params;
  try {
    await pool.execute(
      'UPDATE CLASS SET Fare=? WHERE Train_no=? AND Class_type=?',
      [fare, train_no, class_type]
    );
    res.json({ message: 'Fare updated.' });
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
};

exports.deleteClass = async (req, res) => {
  const { train_no, class_type } = req.params;
  try {
    await pool.execute(
      'DELETE FROM CLASS WHERE Train_no=? AND Class_type=?', [train_no, class_type]
    );
    res.json({ message: 'Class removed.' });
  } catch (err) { res.status(500).json({ error: 'Server error.' }); }
};
