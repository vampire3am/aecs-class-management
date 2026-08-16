const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const { db, getSetting } = require('../db');

// GET /api/emails
router.get('/', (req, res) => {
  const { search, limit = 50 } = req.query;
  let query = 'SELECT id, recipient, subject, status, error_message, receipt_no, enrollment_id, sent_at FROM email_logs';
  const params = [];

  if (search) {
    query += ' WHERE recipient LIKE ? OR subject LIKE ? OR receipt_no LIKE ?';
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY sent_at DESC LIMIT ?';
  params.push(parseInt(limit, 10));

  const logs = db.prepare(query).all(...params);
  res.json(logs);
});

// GET /api/emails/:id
router.get('/:id', (req, res) => {
  const log = db.prepare('SELECT * FROM email_logs WHERE id = ?').get(req.params.id);
  if (!log) return res.status(404).json({ error: 'Email log not found' });
  res.json(log);
});

// POST /api/emails/test
router.post('/test', async (req, res) => {
  const { test_email } = req.body;
  if (!test_email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(test_email)) {
    return res.status(400).json({ error: 'Valid test recipient email address is required' });
  }

  const smtpHost = getSetting('SMTP Host', '').trim();
  const senderEmail = getSetting('Sender Email Address', 'info@aecs.edu.np');
  const senderName = getSetting('Email Sender Name', 'AECS Admissions & Accounts');
  const companyName = getSetting('Company Name', 'Abroad Education Consultancy Services Pvt. Ltd.');

  const subject = `[Test Email] AECS Class Management System Test – ${new Date().toLocaleTimeString()}`;
  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <div style="background: #1F4E78; color: #fff; padding: 15px 20px; border-radius: 6px 6px 0 0;">
        <h2 style="margin: 0; font-size: 18px;">${companyName}</h2>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #D9EAF7;">Email Configuration Test</p>
      </div>
      <div style="padding: 20px;">
        <p>Hello,</p>
        <p>This is a test email dispatched from your <strong>AECS Class Management System (2083/84)</strong>.</p>
        <p style="color: #166534; font-weight: bold;">✓ SMTP and Email Outbox dispatcher are operational.</p>
        <p style="font-size: 12px; color: #64748b; margin-top: 30px;">Sent at: ${new Date().toISOString()}</p>
      </div>
    </div>
  `;
  const plainBody = `Hello,\n\nThis is a test email from AECS Class Management System.\nSMTP and Email Outbox are operational.\n\n${companyName}`;

  let status = 'SENT';
  let errorMessage = null;

  if (smtpHost) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: parseInt(getSetting('SMTP Port', '587'), 10),
        secure: getSetting('SMTP Secure', 'false') === 'true',
        auth: {
          user: getSetting('SMTP User', ''),
          pass: getSetting('SMTP Pass', '')
        }
      });

      await transporter.sendMail({
        from: `"${senderName}" <${senderEmail}>`,
        to: test_email,
        subject,
        text: plainBody,
        html: htmlBody
      });
    } catch (err) {
      status = 'FAILED';
      errorMessage = err.message;
    }
  }

  db.prepare(`
    INSERT INTO email_logs (recipient, subject, html_body, plain_body, status, error_message, sent_at)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).run(test_email, subject, htmlBody, plainBody, status, errorMessage);

  if (status === 'FAILED') {
    return res.status(500).json({ error: `Failed to send SMTP email: ${errorMessage}`, status });
  }

  res.json({
    success: true,
    message: smtpHost
      ? `Live test email delivered via SMTP (${smtpHost}) to ${test_email}`
      : `Test email logged in virtual outbox for ${test_email} (configure SMTP in Settings for live relay)`,
    status
  });
});

module.exports = router;
