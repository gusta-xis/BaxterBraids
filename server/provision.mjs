import { auth, db } from "./db.mjs";
import { randomBytes } from "node:crypto";
const [email, name] = process.argv.slice(2);
if (!email || !name) throw Error("Informe e-mail e nome");
try {
  const password = randomBytes(24).toString("base64url");
  const { user } = await auth.api.signUpEmail({
    body: { name, email, password },
  });
  await db.query("INSERT INTO profiles(id,role) VALUES ($1,'admin')", [
    user.id,
  ]);
  console.log("Senha inicial para troca no primeiro acesso", password);
} finally {
  await db.end();
}
