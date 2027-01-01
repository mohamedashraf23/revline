import nodemailer from "nodemailer";

interface Mail {
  to: string;
  subject: string;
  text: string;
}

const smtpUrl = process.env.SMTP_URL;
const from = process.env.MAIL_FROM ?? "Revline <no-reply@revline.local>";
const transport = smtpUrl ? nodemailer.createTransport(smtpUrl) : null;

/**
 * Never awaited by the auth endpoints: waiting on SMTP only when an address
 * exists would let response time reveal which emails are registered.
 */
export function sendMail(mail: Mail): void {
  if (!transport) {
    // Links are credentials, so they only reach the log outside production.
    if (process.env.NODE_ENV === "production") {
      console.error(`[mail] SMTP_URL is not set; "${mail.subject}" was not sent`);
    } else {
      console.info(`[mail] to=${mail.to} subject="${mail.subject}"\n${mail.text}`);
    }
    return;
  }
  transport.sendMail({ from, ...mail }).catch((error: unknown) => {
    console.error(`[mail] "${mail.subject}" failed`, error);
  });
}
