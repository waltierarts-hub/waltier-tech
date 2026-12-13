import nodemailer from 'nodemailer';

/* ------------------------------------------------------------------ */
/* Transporter                                                        */
/* ------------------------------------------------------------------ */

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
  port: Number(process.env.SMTP_PORT || 2525),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function isConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

/* ------------------------------------------------------------------ */
/* Order Confirmation Email                                           */
/* ------------------------------------------------------------------ */

export async function sendOrderConfirmation({
  to,
  orderId,
  customerName,
  total,
  paymentMethod,
  shiprocketAwb,
}: {
  to: string;
  orderId: string;
  customerName: string;
  total: number;
  paymentMethod: string;
  shiprocketAwb?: string;
}) {
  if (!isConfigured()) {
    console.warn('[email] SMTP not configured — skipping order confirmation');
    return { skipped: true, reason: 'SMTP not configured' };
  }

  const awbLine = shiprocketAwb
    ? `<p style="margin:8px 0;"><strong>Shiprocket AWB:</strong> <a href="https://shiprocket.in/tracking?awb=${shiprocketAwb}" target="_blank">${shiprocketAwb}</a></p>`
    : '';

  await transporter.sendMail({
    from: `"WALTIER" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject: `Order Confirmed — ${orderId} | WALTIER`,
    html: `
      <div style="font-family: system-ui, sans-serif; background:#050507; color:#F5F3F3; padding:24px; border-radius:16px;">
        <h1 style="color:#FF1838; margin:0 0 16px;">WALTIER</h1>
        <h2 style="margin:0 0 12px;">Order Confirmed — ${orderId}</h2>
        <p>Namaste <strong>${customerName}</strong>,</p>
        <p>Aapka order successfully place ho gaya hai.</p>
        <table style="width:100%; margin:16px 0; border-collapse:collapse;">
          <tr><td style="padding:6px 0; color:#A5A1A5;">Order ID</td><td style="padding:6px 0; text-align:right; font-family:monospace;"><strong>${orderId}</strong></td></tr>
          <tr><td style="padding:6px 0; color:#A5A1A5;">Total</td><td style="padding:6px 0; text-align:right; font-weight:bold;">₹${total}</td></tr>
          <tr><td style="padding:6px 0; color:#A5A1A5;">Payment</td><td style="padding:6px 0; text-align:right;">${paymentMethod}</td></tr>
          ${awbLine}
        </table>
        <p style="color:#A5A1A5; font-size:14px;">Aap apne order ka status Track Order page se check kar sakte hain.</p>
        <p style="color:#A5A1A5; font-size:14px;">— WALTIER Studio</p>
      </div>
    `,
  });
  return { sent: true, to };
}

/* ------------------------------------------------------------------ */
/* Welcome Email                                                      */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Email Verification Email                                           */
/* ------------------------------------------------------------------ */

export async function sendEmailVerificationEmail({
  to,
  name,
  verifyUrl,
}: {
  to: string;
  name: string;
  verifyUrl: string;
}) {
  if (!isConfigured()) {
    console.warn('[email] SMTP not configured — skipping email verification');
    return { skipped: true, reason: 'SMTP not configured' };
  }

  await transporter.sendMail({
    from: `"WALTIER" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject: 'Verify your WALTIER account',
    html: `
      <div style="font-family: system-ui, sans-serif; background:#050507; color:#F5F3F3; padding:24px; border-radius:16px;">
        <h1 style="color:#FF1838; margin:0 0 16px;">WALTIER</h1>
        <h2 style="margin:0 0 12px;">Namaste ${name},</h2>
        <p>Aapka WALTIER Collector account almost ready hai. Bas email verify kar lein.</p>
        <p>
          <a href="${verifyUrl}" style="display:inline-block; background:#FF1838; color:#fff; padding:12px 24px; border-radius:8px; text-decoration:none; font-weight:bold; margin:12px 0;">
            Verify Email Address
          </a>
        </p>
        <p style="color:#A5A1A5; font-size:14px;">Link 15 minute mein expire ho jayega.</p>
        <p style="color:#A5A1A5; font-size:14px;">— WALTIER Studio</p>
      </div>
    `,
  });
  return { sent: true, to };
}

/* ------------------------------------------------------------------ */
/* Password Reset Email                                               */
/* ------------------------------------------------------------------ */

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: {
  to: string;
  name: string;
  resetUrl: string;
}) {
  if (!isConfigured()) {
    console.warn('[email] SMTP not configured — skipping password reset email');
    return { skipped: true, reason: 'SMTP not configured' };
  }

  await transporter.sendMail({
    from: `"WALTIER" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject: 'Reset your WALTIER password',
    html: `
      <div style="font-family: system-ui, sans-serif; background:#050507; color:#F5F3F3; padding:24px; border-radius:16px;">
        <h1 style="color:#FF1838; margin:0 0 16px;">WALTIER</h1>
        <h2 style="margin:0 0 12px;">Password Reset Request</h2>
        <p>Namaste ${name},</p>
        <p>Aapne apna WALTIER account password reset karne ki request ki hai.</p>
        <p>
          <a href="${resetUrl}" style="display:inline-block; background:#FF1838; color:#fff; padding:12px 24px; border-radius:8px; text-decoration:none; font-weight:bold; margin:12px 0;">
            Reset Password
          </a>
        </p>
        <p style="color:#A5A1A5; font-size:14px;">Link 15 minute mein expire ho jayega. Agar aapne ye request nahi ki hai toh is email ko nazar-andaz karein.</p>
        <p style="color:#A5A1A5; font-size:14px;">— WALTIER Studio</p>
      </div>
    `,
  });
  return { sent: true, to };
}

export async function sendWelcomeEmail({ to, name }: { to: string; name: string }) {
  if (!isConfigured()) {
    console.warn('[email] SMTP not configured — skipping welcome email');
    return { skipped: true, reason: 'SMTP not configured' };
  }

  await transporter.sendMail({
    from: `"WALTIER" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject: 'Welcome to WALTIER Collectors',
    html: `
      <div style="font-family: system-ui, sans-serif; background:#050507; color:#F5F3F3; padding:24px; border-radius:16px;">
        <h1 style="color:#FF1838; margin:0 0 16px;">WALTIER</h1>
        <h2 style="margin:0 0 12px;">Welcome, ${name}!</h2>
        <p>Aapka WALTIER Collector account ban gaya hai.</p>
        <p>Ab aap wishlist save kar sakte hain, orders track kar sakte hain, aur exclusive collections mein access pa sakte hain.</p>
        <p style="color:#A5A1A5; font-size:14px;">— WALTIER Studio</p>
      </div>
    `,
  });
  return { sent: true, to };
}
