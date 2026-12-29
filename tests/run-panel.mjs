import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { once } from "node:events";
process.env.NODE_ENV = "test";
const server = spawn(process.execPath, ["--experimental-strip-types", "server/demo.mjs"], {
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  const lines = createInterface({ input: server.stdout });
  const ready = new Promise((resolve) =>
    lines.on("line", (line) => {
      if (line.startsWith("http://127.0.0.1:5186/admin/login "))
        resolve([line]);
    }),
  );
  const stopped = once(server, "exit").then(() => {
    throw Error("A demonstração de teste não iniciou.");
  });
  const [line] = await Promise.race([ready, stopped]);
  process.env.DEMO_PASSWORD = line.split(" ").at(-1);
  if (process.argv.includes("--visual")) {
    await import("./visual.mjs");
  } else if (process.argv.includes("--loading")) {
    await import("./loading.mjs");
  } else {
    await import("./integration.mjs");
    await import("./panel.mjs");
  }
} finally {
  server.kill();
}
