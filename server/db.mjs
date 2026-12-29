import pg from "pg";
import { betterAuth } from "better-auth";
import nodemailer from "nodemailer";
const { DATABASE_URL, BETTER_AUTH_SECRET, APP_ORIGIN, SMTP_URL, MAIL_FROM } =
  process.env;
if (
  !DATABASE_URL ||
  !APP_ORIGIN ||
  !BETTER_AUTH_SECRET ||
  BETTER_AUTH_SECRET.length < 32
)
  throw Error("Configure DATABASE_URL, APP_ORIGIN e BETTER_AUTH_SECRET");
const url = new URL(DATABASE_URL);
if (!["localhost", "127.0.0.1"].includes(url.hostname))
  url.searchParams.set("sslmode", "verify-full");
export const db = new pg.Pool({
  connectionString: url.href,
  max: 5,
  connectionTimeoutMillis: 8000,
});
export const auth = betterAuth({
  database: db,
  baseURL: APP_ORIGIN,
  secret: BETTER_AUTH_SECRET,
  trustedOrigins: [APP_ORIGIN],
  session: { expiresIn: 28800, disableSessionRefresh: true },
  emailAndPassword: {
    enabled: true,
    disableSignUp: process.argv[1]?.endsWith("provision.mjs") !== true,
    minPasswordLength: 12,
    autoSignIn: false,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, token }) {
      if (!SMTP_URL || !MAIL_FROM) throw Error("Configure SMTP");
      await nodemailer
        .createTransport(SMTP_URL)
        .sendMail({
          from: MAIL_FROM,
          to: user.email,
          subject: "Recuperar senha Baxter Braids",
          text: APP_ORIGIN + "/admin/login#" + encodeURIComponent(token),
        });
    },
  },
});
