import nodemailer, { Transporter } from 'nodemailer';

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
  }

  return transporter;
}

export async function sendEmailReminder(
  to: string,
  subject: string,
  text: string
): Promise<boolean> {
  const transport = getTransporter();
  if (!transport) {
    console.warn(
      `GMAIL_USER/GMAIL_APP_PASSWORD not configured; skipping email reminder to ${to}.`
    );
    return false;
  }

  try {
    await transport.sendMail({
      from: process.env.GMAIL_USER,
      to,
      subject,
      text,
    });
    return true;
  } catch (error) {
    console.error(`Failed to send email reminder to ${to}:`, error);
    return false;
  }
}
