// Test-only transport switch: simulates an unreachable origin without relying on
// WebKit's offline emulation, which can reject navigation before SW dispatch.
import { createServer, request } from "node:http";
import { spawn } from "node:child_process";
const backend = spawn(
  process.execPath,
  ["--import", "tsx", "server/index.ts"],
  {
    env: {
      ...process.env,
      NODE_ENV: "production",
      COOKIE_SECURE: "false",
      APP_ORIGIN: "http://localhost:4173",
      PORT: "4175",
      DB_PATH: "test-results/browser.sqlite",
    },
    stdio: "inherit",
  },
);
let disconnected = false;
let dropSync = false;
const disconnectedSessions = new Set<string>();
const proxy = createServer((incoming, outgoing) => {
  if (incoming.url === "/__test/network" && incoming.method === "POST") {
    let body = "";
    incoming.on("data", (chunk) => (body += chunk));
    incoming.on("end", () => {
      const control = JSON.parse(body);
      if (control.session) {
        if (control.offline) disconnectedSessions.add(control.session);
        else disconnectedSessions.delete(control.session);
      } else disconnected = control.offline;
      outgoing.end("ok");
    });
    return;
  }
  if (incoming.url === "/__test/drop-sync" && incoming.method === "POST") {
    dropSync = true;
    outgoing.end("ok");
    return;
  }
  if (
    disconnected ||
    [...disconnectedSessions].some((session) =>
      incoming.headers.cookie?.includes(`pocket_session=${session}`),
    )
  ) {
    incoming.socket.destroy();
    return;
  }
  const upstream = request(
    {
      hostname: "127.0.0.1",
      port: 4175,
      path: incoming.url,
      method: incoming.method,
      headers: incoming.headers,
    },
    (response) => {
      if (dropSync && incoming.url === "/api/sync") {
        dropSync = false;
        response.resume();
        response.on("end", () => {
          outgoing.writeHead(503, { "Content-Type": "application/json" });
          outgoing.end(
            JSON.stringify({
              error:
                "The connection interrupted the sync acknowledgement. Please retry.",
            }),
          );
        });
        return;
      }
      outgoing.writeHead(response.statusCode || 500, response.headers);
      response.pipe(outgoing);
    },
  );
  upstream.on("error", () => {
    outgoing.writeHead(503);
    outgoing.end();
  });
  incoming.pipe(upstream);
});
proxy.listen(4173, "0.0.0.0");
process.on("SIGTERM", () => {
  backend.kill("SIGTERM");
  proxy.close();
});
