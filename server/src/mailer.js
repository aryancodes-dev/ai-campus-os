// src/mailer.js — sends the Gmail OTP, honestly.
// How it works:
// - If SMTP is configured (SMTP_HOST + SMTP_USER + SMTP_PASS in .env),
//   the OTP is sent as a real Gmail email from SMTP_FROM.
// - If SMTP is NOT configured, nothing is sent and nothing is faked:
//   sendOtpEmail() returns { sent: false, reason: 'not-configured' }
//   and the caller logs the code to the server console only.
// - The OTP code is NEVER returned in an API response in production.
//   DEV_OTP_VISIBLE=true returns it only for local testing, never on Render.
const nodemailer = require('nodemailer');

function emailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transporter = null;
function getTransporter() {
  if (!emailConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 465),
      secure: Number(process.env.SMTP_PORT || 465) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

// Sends the OTP email. Returns { sent: true } or { sent: false, reason }.
// A failure to send is reported — never silently pretended.
async function sendOtpEmail(to, code) {
  const transport = getTransporter();
  if (!transport) return { sent: false, reason: 'not-configured' };
  try {
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject: 'Your AI Campus OS login code: ' + code,
      text:
        'Hello,\n\n' +
        'Your AI Campus OS login code is: ' + code + '\n\n' +
        'It is valid for 10 minutes and can be used only once. ' +
        'If you did not ask for this code, ignore this email.\n\n' +
        '— AI Campus OS',
      html:
        '<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;">' +
        '<h2 style="color:#4f46e5;">Your AI Campus OS login code</h2>' +
        '<p style="font-size:28px;font-weight:bold;letter-spacing:6px;">' + code + '</p>' +
        '<p>It is valid for <b>10 minutes</b> and can be used only once. If you did not ask for this code, ignore this email.</p>' +
        '<p style="color:#667085;font-size:13px;">— AI Campus OS</p></div>',
    });
    return { sent: true };
  } catch (err) {
    console.error('[mailer] failed to send OTP email:', err.message);
    return { sent: false, reason: 'send-failed' };
  }
}

module.exports = { emailConfigured, sendOtpEmail };
