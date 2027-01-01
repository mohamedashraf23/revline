// Promotes an existing account: npm run auth:make-admin -- someone@example.com
import { DatabaseSync } from "node:sqlite";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run auth:make-admin -- <email>");
  process.exit(1);
}

const database = new DatabaseSync(process.env.AUTH_DATABASE_PATH ?? "./auth.db");
database.exec("PRAGMA busy_timeout = 5000");
const { changes } = database.prepare("UPDATE user SET role = 'admin' WHERE email = ?").run(email);
database.close();

if (!changes) {
  console.error(`No account uses ${email}. Register it first.`);
  process.exit(1);
}
console.log(`${email} is now an admin.`);
