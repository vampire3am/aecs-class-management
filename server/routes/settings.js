const express = require('express');
const router = express.Router();
const { db, setSetting } = require('../db');

// GET /api/settings
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM settings').all();
  const settingsObj = {};
  rows.forEach(r => {
    try {
      settingsObj[r.key] = JSON.parse(r.value);
    } catch (e) {
      settingsObj[r.key] = r.value;
    }
  });
  res.json({
    raw: rows,
    settings: settingsObj
  });
});

// POST /api/settings
router.post('/', (req, res) => {
  const { settings } = req.body;
  if (!settings || typeof settings !== 'object') {
    return res.status(400).json({ error: 'Settings object is required' });
  }

  const transaction = db.transaction(() => {
    Object.keys(settings).forEach(key => {
      let val = settings[key];
      if (typeof val === 'object') {
        val = JSON.stringify(val);
      } else {
        val = String(val);
      }
      setSetting(key, val);
    });
  });

  transaction();
  res.json({ success: true, message: 'Settings saved successfully' });
});

module.exports = router;
