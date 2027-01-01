// Checks the SMTP settings by sending one message: npm run auth:test-email -- you@example.com
import nodemailer from "nodemailer";

const to = process.argv[2]?.trim();
if (!to) {
  console.error("Usage: npm run auth:test-email -- <email>");
  process.exit(1);
}
if (!process.env.SMTP_URL) {
  console.error("SMTP_URL is not set in .env.local, so no email can be sent.");
  process.exit(1);
}

try {
  await nodemailer.createTransport(process.env.SMTP_URL).sendMail({
    from: process.env.MAIL_FROM ?? "Revline <no-reply@revline.local>",
    to,
    subject: "Revline email is working",
    text: "Activation and password reset emails will now be delivered.",
  });
  console.log(`Sent to ${to}. Check the inbox, and the spam folder.`);
} catch (error) {
  console.error(`Not sent: ${error.message}`);
  process.exit(1);
}
