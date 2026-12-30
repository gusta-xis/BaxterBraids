import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
// Executado somente pelo operador local. Não é uma rota da aplicação.
import pg from "pg";
import { betterAuth } from "better-auth";
if (process.env.VERCEL || !process.stdin.isTTY || !process.env.PROVISION_DATABASE_URL)
  throw Error("Use PROVISION_DATABASE_URL somente em um terminal privado local.");
const url = new URL(process.env.PROVISION_DATABASE_URL);
if (!["localhost", "127.0.0.1"].includes(url.hostname))
  url.searchParams.set("sslmode", "verify-full");
const db = new pg.Pool({ connectionString: url.href, max: 1 });
const auth = betterAuth({
  database: db,
  secret: randomBytes(48).toString("hex"),
  baseURL: "http://localhost",
  emailAndPassword: { enabled: true, autoSignIn: false, minPasswordLength: 12 },
});
const [email, name] = process.argv.slice(2);
if (!email || !name) throw Error("Informe e-mail e nome");
try {
  const prompt = createInterface({
    input: process.stdin,
    output: new Writable({ write(_chunk, _encoding, done) { done(); } }),
    terminal: true,
    historySize: 0,
  });
  let password;
  try {
    process.stderr.write("Senha inicial (mínimo de 12 caracteres, entrada oculta) ");
    password = await prompt.question("");
    process.stderr.write("\nConfirme a senha ");
    if (password.length < 12 || password !== await prompt.question(""))
      throw Error("A senha é curta ou as entradas diferem.");
  } finally {
    prompt.close();
    process.stderr.write("\n");
  }
  const { user } = await auth.api.signUpEmail({
    body: { name, email, password },
  });
  await db.query("INSERT INTO profiles(id,role) VALUES ($1,'admin')", [
    user.id,
  ]);
  console.log("Conta administrativa criada.");
} finally {
  await db.end();
}
