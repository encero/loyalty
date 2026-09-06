// Verify the runtime from an isolated production-only dependency installation.
import { mkdtemp, cp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { spawn, execFileSync } from "node:child_process";
const directory = await mkdtemp(tmpdir() + "/pocket-runtime-");
let server;
try {
  for (const name of [
    "package.json",
    "package-lock.json",
    "server",
    "shared",
    "dist",
  ])
    await cp(name, `${directory}/${name}`, { recursive: true });
  execFileSync("npm", ["ci", "--omit=dev", "--ignore-scripts"], {
    cwd: directory,
    stdio: "inherit",
  });
  server = spawn(process.execPath, ["--import", "tsx", "server/index.ts"], {
    cwd: directory,
    env: {
      ...process.env,
      NODE_ENV: "production",
      COOKIE_SECURE: "false",
      APP_ORIGIN: "http://127.0.0.1:4191",
      PORT: "4191",
      DB_PATH: directory + "/data/pocket.sqlite",
    },
    stdio: "inherit",
  });
  let healthy = false;
  for (let i = 0; i < 100; i++) {
    try {
      healthy = (await fetch("http://127.0.0.1:4191/api/health")).ok;
      if (healthy) break;
    } catch (error) {
      if (i === 99) console.error(error);
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!healthy) throw new Error("Production-only server did not start");
  for (const route of ["/", "/sw.js", "/manifest.webmanifest"]) {
    const response = await fetch("http://127.0.0.1:4191" + route);
    if (!response.ok) throw new Error(`${route} returned ${response.status}`);
  }
  const response = await fetch("http://127.0.0.1:4191/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Pocket-Client": "1" },
    body: JSON.stringify({
      email: "smoke@example.com",
      password: "production smoke password",
    }),
  });
  if (response.status !== 201)
    throw new Error("Production-only registration failed");
  console.log("Production-only runtime smoke test passed.");
} finally {
  if (server) {
    const exited = new Promise((resolve) => server.once("exit", resolve));
    server.kill("SIGTERM");
    await exited;
  }
  await rm(directory, { recursive: true, force: true });
}
