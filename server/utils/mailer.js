const nodemailer = require('nodemailer');
let transport = null;
const configured = () => !!process.env.SMTP_HOST;
const getTransport = () => transport || (transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure: Number(process.env.SMTP_PORT) === 465,
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined }));

// Sends a real email when SMTP is configured. In development without SMTP the message (with its link) is printed to this terminal.
exports.sendMail = async ({ to, subject, text, html }) => {
  if (!configured()) {
    if (process.env.NODE_ENV !== 'production') console.log(`\n[DEV EMAIL - SMTP not configured]\nTo: ${to}\nSubject: ${subject}\n${text}\n`);
    else console.error('SMTP is not configured; email was not sent');
    return { sent: false };
  }
  try {
    await getTransport().sendMail({ from: process.env.MAIL_FROM || `NagarSetu <${process.env.SMTP_USER}>`, to, subject, text, html });
    return { sent: true };
  } catch (e) { console.error('Email failed:', e.message); return { sent: false }; }
};
