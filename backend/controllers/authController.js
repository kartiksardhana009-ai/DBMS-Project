// ============================================================
//  controllers/authController.js
//  Handles register, login, add-mobile
// ============================================================

const pool   = require('../db');
const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');

const SALT_ROUNDS = 10;

// ── Helper: sign JWT ─────────────────────────────────────────
const signToken = (username, role) =>
  jwt.sign({ username, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// ── POST /api/auth/register ──────────────────────────────────
exports.register = async (req, res) => {
  const { username, f_name, l_name, city, state, pincode, password, mobile } = req.body;

  if (!username || !f_name || !l_name || !city || !state || !pincode || !password || !mobile)
    return res.status(400).json({ error: 'All fields are required.' });

  if (!/^\d{6}$/.test(pincode))
    return res.status(400).json({ error: 'PinCode must be 6 digits.' });

  if (!/^\d{10}$/.test(mobile))
    return res.status(400).json({ error: 'Mobile must be 10 digits.' });

  try {
    // Check duplicate username
    const [existing] = await pool.execute(
      'SELECT Username FROM USER WHERE Username = ?', [username]
    );
    if (existing.length)
      return res.status(409).json({ error: 'Username already taken.' });

    const hash = await bcrypt.hash(password, SALT_ROUNDS);

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(
        `INSERT INTO USER (Username,F_Name,L_Name,City,State,PinCode,Password,Role)
         VALUES (?,?,?,?,?,?,?,'user')`,
        [username, f_name, l_name, city, state, pincode, hash]
      );
      await conn.execute(
        'INSERT INTO USER_MOBILE (Username,Mobile_no) VALUES (?,?)',
        [username, mobile]
      );
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }

    const token = signToken(username, 'user');
    res.status(201).json({ message: 'Registration successful!', token, username, role: 'user' });
  } catch (err) {
    console.error('register:', err);
    res.status(500).json({ error: 'Server error during registration.' });
  }
};

// ── POST /api/auth/login ─────────────────────────────────────
exports.login = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: 'Username and password required.' });

  try {
    const [rows] = await pool.execute(
      'SELECT Username, Password, Role, F_Name, L_Name FROM USER WHERE Username = ?',
      [username]
    );
    if (!rows.length)
      return res.status(401).json({ error: 'Invalid credentials.' });

    const user = rows[0];
    const match = await bcrypt.compare(password, user.Password);
    if (!match)
      return res.status(401).json({ error: 'Invalid credentials.' });

    const token = signToken(user.Username, user.Role);
    res.json({
      message: 'Login successful!',
      token,
      username: user.Username,
      fullName: `${user.F_Name} ${user.L_Name}`,
      role: user.Role,
    });
  } catch (err) {
    console.error('login:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
};

// ── GET /api/auth/profile ────────────────────────────────────
exports.profile = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT u.Username, u.F_Name, u.L_Name, u.City, u.State, u.PinCode,
              GROUP_CONCAT(m.Mobile_no) AS mobiles
       FROM USER u
       LEFT JOIN USER_MOBILE m ON u.Username = m.Username
       WHERE u.Username = ?
       GROUP BY u.Username`,
      [req.user.username]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found.' });
    res.json(rows[0]);
  } catch (err) {
    console.error('profile:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── POST /api/auth/add-mobile ────────────────────────────────
exports.addMobile = async (req, res) => {
  const { mobile } = req.body;
  if (!mobile || !/^\d{10}$/.test(mobile))
    return res.status(400).json({ error: 'Valid 10-digit mobile required.' });

  try {
    await pool.execute(
      'INSERT IGNORE INTO USER_MOBILE (Username, Mobile_no) VALUES (?,?)',
      [req.user.username, mobile]
    );
    res.json({ message: 'Mobile number added.' });
  } catch (err) {
    console.error('addMobile:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};

// ── DELETE /api/auth/mobile/:mobile ─────────────────────────
exports.deleteMobile = async (req, res) => {
  const { mobile } = req.params;
  try {
    await pool.execute(
      'DELETE FROM USER_MOBILE WHERE Username=? AND Mobile_no=?',
      [req.user.username, mobile]
    );
    res.json({ message: 'Mobile removed.' });
  } catch (err) {
    console.error('deleteMobile:', err);
    res.status(500).json({ error: 'Server error.' });
  }
};
