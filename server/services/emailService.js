// server/services/emailService.js
const nodemailer = require("nodemailer");

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  return transporter;
}

async function sendEmail({ to, subject, text, html }) {
  const transport = getTransporter();
  const fromName = process.env.FROM_NAME || "CampusGig";
  const fromEmail = process.env.FROM_EMAIL || process.env.SMTP_USER || "noreply@campusgig.in";

  if (!transport) {
    console.warn(
      `⚠️  SMTP not configured in .env. Email to ${to} ("${subject}") was skipped in dev mode.`
    );
    return { delivered: false, skipped: true };
  }

  const info = await transport.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, messageId: info.messageId };
}

async function sendVerificationOTP(email, name, otp) {
  const subject = "Verify your CampusGig account — Email OTP";
  const text = `Hi ${name},\n\nYour CampusGig verification OTP is: ${otp}\n\nThis code expires in 10 minutes. Never share it with anyone.\n\n— CampusGig Team`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#F4F7FB;border-radius:12px;">
      <div style="background:#142C4D;color:#ffffff;padding:20px 24px;border-radius:10px 10px 0 0;">
        <h2 style="margin:0;font-size:20px;">CampusGig</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#c5d5e9;">Your Campus. Your Skills. Your Earnings.</p>
      </div>
      <div style="background:#ffffff;padding:24px;border-radius:0 0 10px 10px;color:#142C4D;">
        <p style="margin-top:0;">Hi <strong>${name}</strong>,</p>
        <p>Use the verification code below to activate your CampusGig account:</p>
        <div style="margin:20px 0;padding:16px;background:#F4F7FB;border:1px dashed #2878D0;border-radius:8px;text-align:center;">
          <span style="font-size:28px;font-weight:800;letter-spacing:6px;color:#142C4D;">${otp}</span>
        </div>
        <p style="font-size:13px;color:#64748B;">This OTP expires in <strong>10 minutes</strong>. If you didn't request this, you can safely ignore this email.</p>
      </div>
    </div>
  `;

  return sendEmail({ to: email, subject, text, html });
}

async function sendPasswordResetEmail(email, name, resetUrl) {
  const subject = "Reset your CampusGig password";
  const text = `Hi ${name},\n\nYou requested a password reset. Click the link below (valid for 30 minutes):\n${resetUrl}\n\nIf you did not request this, please ignore this email.\n\n— CampusGig Team`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#F4F7FB;border-radius:12px;">
      <div style="background:#142C4D;color:#ffffff;padding:20px 24px;border-radius:10px 10px 0 0;">
        <h2 style="margin:0;font-size:20px;">CampusGig Password Reset</h2>
      </div>
      <div style="background:#ffffff;padding:24px;border-radius:0 0 10px 10px;color:#142C4D;">
        <p style="margin-top:0;">Hi <strong>${name}</strong>,</p>
        <p>Click the button below to reset your password. This link expires in <strong>30 minutes</strong>.</p>
        <p style="margin:24px 0;text-align:center;">
          <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#2878D0;color:#ffffff;text-decoration:none;font-weight:600;border-radius:8px;">Reset Password</a>
        </p>
        <p style="font-size:12px;color:#64748B;word-break:break-all;">Or copy this link: ${resetUrl}</p>
      </div>
    </div>
  `;

  return sendEmail({ to: email, subject, text, html });
}

module.exports = {
  sendEmail,
  sendVerificationOTP,
  sendPasswordResetEmail,
};
