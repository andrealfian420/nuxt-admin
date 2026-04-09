import nodemailer from 'nodemailer';

const APP_NAME = process.env.APP_NAME || 'Nuxt Admin';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';
const SMTP_FROM =
  process.env.SMTP_FROM || `"${APP_NAME}" <noreply@example.com>`;

const createTransport = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

// ─── Email Senders ───────────────────────────────────────────────────────────

/**
 * Send a verification email to a newly registered user.
 * @param {{ name: string, email: string }} user
 * @param {string} token
 */
export const sendVerificationEmail = async (user, token) => {
  const verifyUrl = `${APP_URL}/api/auth/verify-email?token=${token}`;
  const transporter = createTransport();

  await transporter.sendMail({
    from: SMTP_FROM,
    to: user.email,
    subject: `Verify Your Email — ${APP_NAME}`,
    html: verificationEmailTemplate({ name: user.name, verifyUrl }),
  });
};

/**
 * Send a password reset email.
 * @param {{ name: string, email: string }} user
 * @param {string} token
 */
export const sendPasswordResetEmail = async (user, token) => {
  const resetUrl = `${APP_URL}/admin/reset-password?token=${token}`;
  const transporter = createTransport();

  await transporter.sendMail({
    from: SMTP_FROM,
    to: user.email,
    subject: `Reset Password — ${APP_NAME}`,
    html: passwordResetEmailTemplate({ name: user.name, resetUrl }),
  });
};

// ─── Email Templates ─────────────────────────────────────────────────────────

const baseTemplate = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${APP_NAME}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0"
          style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:#4f46e5;padding:24px 40px;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;">${APP_NAME}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 40px;">
              ${content}
            </td>
          </tr>
          <tr>
            <td style="background:#f9fafb;padding:16px 40px;border-top:1px solid #e5e7eb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                This is an automated email, please do not reply.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const verificationEmailTemplate = ({ name, verifyUrl }) =>
  baseTemplate(`
    <p style="color:#374151;font-size:16px;">Hello, <strong>${name}</strong>!</p>
    <p style="color:#6b7280;font-size:15px;line-height:1.6;">
      Thank you for registering. Click the button below to verify your email address
      and activate your account.
    </p>
    <div style="margin:32px 0;">
      <a href="${verifyUrl}"
        style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;
               padding:14px 28px;border-radius:6px;font-size:15px;font-weight:bold;">
        Verify Email
      </a>
    </div>
    <p style="color:#9ca3af;font-size:13px;">
      This link is valid for <strong>24 hours</strong>.<br/>
      If you did not register at ${APP_NAME}, please ignore this email.
    </p>
  `);

const passwordResetEmailTemplate = ({ name, resetUrl }) =>
  baseTemplate(`
    <p style="color:#374151;font-size:16px;">Hello, <strong>${name}</strong>!</p>
    <p style="color:#6b7280;font-size:15px;line-height:1.6;">
      We received a request to reset your account password.
      Click the button below to create a new password.
    </p>
    <div style="margin:32px 0;">
      <a href="${resetUrl}"
        style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;
               padding:14px 28px;border-radius:6px;font-size:15px;font-weight:bold;">
        Reset Password
      </a>
    </div>
    <p style="color:#9ca3af;font-size:13px;">
      This link is valid for <strong>1 hour</strong>.<br/>
      If you did not request a password reset, please ignore this email. Your account remains safe.
    </p>
  `);
