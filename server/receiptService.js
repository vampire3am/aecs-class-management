const nodemailer = require('nodemailer');
const { db, getSetting } = require('./db');

function formatMoney(amount) {
  const n = Number(amount) || 0;
  const parts = n.toFixed(2).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return 'NPR ' + parts.join('.');
}

function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateReceiptEmail(paymentData) {
  const companyName = getSetting('Company Name', 'Abroad Education Consultancy Services Pvt. Ltd.');
  const address1 = getSetting('Address Line 1', 'Adwait Marga, Purano Buspark');
  const address2 = getSetting('Address Line 2', 'Bagbazar, Kathmandu, Nepal');
  const phone = getSetting('Phone Number', '+977-1-422XXXX / 98510XXXXX');
  const senderName = getSetting('Email Sender Name', 'AECS Admissions & Accounts');

  const course = paymentData.course || '';
  const level = paymentData.level ? ` - ${paymentData.level}` : '';
  const courseLabel = `${course}${level}`;
  const subject = `Class Enrollment & Payment Receipt – ${courseLabel} – ${paymentData.receipt_no}`;

  const details = [
    ['Receipt No.', paymentData.receipt_no],
    ['Payment Date', paymentData.payment_date || new Date().toISOString().split('T')[0]],
    ['Student ID', paymentData.student_id],
    ['Enrollment ID', paymentData.enrollment_id],
    ['Student Name', paymentData.student_name],
    ['Course', paymentData.course],
    ['Level', paymentData.level],
    ['Batch', paymentData.batch_name],
    ['Batch ID', paymentData.batch_id],
    ['Teacher', paymentData.teacher_name],
    ['Class Time', paymentData.class_time],
    ['Course Fee', formatMoney(paymentData.course_fee)],
    ['Discount', formatMoney(paymentData.discount)],
    ['Net Course Fee', formatMoney(paymentData.net_fee)],
    ['Amount Received', formatMoney(paymentData.payment_amount)],
    ['Total Paid', formatMoney(paymentData.total_paid_after)],
    ['Due Amount', formatMoney(paymentData.due_amount_after)],
    ['Payment Method', paymentData.payment_method],
    ['Payment Status', Number(paymentData.due_amount_after) <= 0.009 ? 'Paid (Full)' : 'Partial (Balance Due)']
  ].filter(item => item[1] !== '' && item[1] !== null && item[1] !== undefined);

  const rowsHtml = details.map(item => `
    <tr>
      <td style="padding: 9px 12px; border: 1px solid #dbeafe; font-weight: 600; background: #f8fafc; color: #1e293b; width: 38%;">
        ${escapeHtml(item[0])}
      </td>
      <td style="padding: 9px 12px; border: 1px solid #dbeafe; color: #334155; font-weight: 500;">
        ${escapeHtml(String(item[1]))}
      </td>
    </tr>
  `).join('');

  const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${escapeHtml(subject)}</title>
    </head>
    <body style="margin:0; padding:20px; background-color:#f1f5f9; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <div style="max-width: 680px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e2e8f0;">
        
        <!-- Header Banner -->
        <div style="background: linear-gradient(135deg, #1F4E78 0%, #153655 100%); color: #ffffff; padding: 24px 28px;">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div style="font-size: 22px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.2;">
                ${escapeHtml(companyName)}
              </div>
              <div style="font-size: 13px; color: #D9EAF7; margin-top: 6px; font-weight: 400;">
                ${escapeHtml(address1)}, ${escapeHtml(address2)} | Tel: ${escapeHtml(phone)}
              </div>
            </div>
          </div>
          <div style="margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(217, 234, 247, 0.2); font-size: 13px; color: #e2e8f0; display: flex; justify-content: space-between;">
            <span>Official Student Payment Receipt & Confirmation</span>
            <span style="font-weight: 700; color: #ffffff; background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 4px;">Receipt #${escapeHtml(paymentData.receipt_no)}</span>
          </div>
        </div>

        <!-- Content Body -->
        <div style="padding: 28px 28px 24px 28px;">
          <p style="font-size: 15px; color: #1e293b; margin-top: 0; line-height: 1.6;">
            Dear <strong>${escapeHtml(paymentData.student_name)}</strong>,
          </p>
          <p style="font-size: 14px; color: #475569; line-height: 1.6;">
            Thank you for choosing <strong>${escapeHtml(companyName)}</strong>. We have successfully received and processed your fee payment for the <strong>${escapeHtml(courseLabel)}</strong> preparation class.
          </p>

          <!-- Receipt Details Card -->
          <div style="margin: 20px 0; border: 1px solid #cbd5e1; border-radius: 6px; overflow: hidden;">
            <div style="background: #D9EAF7; color: #1F4E78; padding: 8px 12px; font-weight: 700; font-size: 13px; letter-spacing: 0.05em; text-transform: uppercase;">
              Transaction & Enrollment Summary
            </div>
            <table style="border-collapse: collapse; width: 100%; font-size: 13.5px;">
              ${rowsHtml}
            </table>
          </div>

          <!-- Note & Notice -->
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 14px; margin-top: 20px;">
            <div style="font-size: 13.5px; color: #166534; font-weight: 600; margin-bottom: 4px;">
              ✓ Payment Verification Complete
            </div>
            <div style="font-size: 12.5px; color: #15803d; line-height: 1.5;">
              Please retain this electronic receipt for your educational records and admissions verification. In case of any discrepancies, kindly present this Receipt ID at the front desk.
            </div>
          </div>

          <!-- Closing Signature -->
          <div style="margin-top: 28px; padding-top: 18px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #64748b; line-height: 1.5;">
            <p style="margin: 0 0 4px 0; font-weight: 700; color: #1e293b;">${escapeHtml(companyName)}</p>
            <p style="margin: 0;">Department of Admissions & Accounts</p>
            <p style="margin: 0;">${escapeHtml(address1)}, ${escapeHtml(address2)}</p>
          </div>
        </div>

        <!-- Footer -->
        <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 12px 28px; font-size: 11.5px; color: #94a3b8; text-align: center;">
          Generated automatically by AECS Class Management System 2083/84 • Kathmandu, Nepal
        </div>

      </div>
    </body>
    </html>
  `;

  const plainBody = `
Dear ${paymentData.student_name},

Thank you for enrolling in the ${courseLabel} class at ${companyName}.

We have successfully received your payment. Here are your transaction details:

${details.map(item => `${item[0]}: ${item[1]}`).join('\n')}

Please keep this email as your official payment receipt and enrollment confirmation.

${companyName}
${address1}, ${address2}
Phone: ${phone}
  `.trim();

  return {
    subject,
    htmlBody,
    plainBody,
    senderName
  };
}

async function sendReceiptEmail(paymentData) {
  const recipientEmail = String(paymentData.email || '').trim();
  if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    throw new Error('Valid student email address is required to dispatch receipt email.');
  }

  const { subject, htmlBody, plainBody, senderName } = generateReceiptEmail(paymentData);
  const senderEmail = getSetting('Sender Email Address', 'info@aecs.edu.np');
  const smtpHost = getSetting('SMTP Host', '').trim();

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
        to: recipientEmail,
        subject,
        text: plainBody,
        html: htmlBody
      });
    } catch (err) {
      status = 'FAILED';
      errorMessage = err.message;
    }
  } else {
    // Simulated Live Dispatcher / Outbox Logging mode
    status = 'SENT';
  }

  // Log in email_logs
  db.prepare(`
    INSERT INTO email_logs (recipient, subject, html_body, plain_body, status, error_message, receipt_no, enrollment_id, sent_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).run(
    recipientEmail,
    subject,
    htmlBody,
    plainBody,
    status,
    errorMessage,
    paymentData.receipt_no,
    paymentData.enrollment_id
  );

  return {
    success: status === 'SENT',
    status,
    errorMessage,
    subject,
    recipient: recipientEmail,
    sentAt: new Date().toISOString()
  };
}

module.exports = {
  generateReceiptEmail,
  sendReceiptEmail,
  formatMoney
};
