import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
let process: ChildProcess;
let dir: string;
const origin = "http://localhost:4189";
async function req(route: string, body?: unknown, cookie = "") {
  if (
    route === "sync" &&
    cookie &&
    body &&
    typeof body === "object" &&
    !("userId" in body)
  )
    body = {
      ...body,
      userId: (await req("me", undefined, cookie)).data.user?.id,
    };
  const response = await fetch(origin + "/api/" + route, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Pocket-Client": "1",
      Cookie: cookie,
      Origin: origin,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: response.status,
    data: await response.json(),
    cookie: response.headers.get("set-cookie")?.split(";")[0] || "",
  };
}
before(async () => {
  dir = await mkdtemp(tmpdir() + "/pocket-test-");
  process = spawn("node", ["--import", "tsx", "server/index.ts"], {
    env: {
      ...globalThis.process.env,
      PORT: "4189",
      APP_ORIGIN: origin,
      DB_PATH: dir + "/test.sqlite",
    },
    stdio: "pipe",
  });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await req("health")).status === 200) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("Server did not start");
});
after(async () => {
  process?.kill("SIGTERM");
  await new Promise((r) => process.once("exit", r));
  await rm(dir, { recursive: true, force: true });
});
test("authentication, isolation, idempotency, conflict, deletion, and recovery", async () => {
  const email = "one@example.com",
    password = "correct horse battery staple";
  const first = await req("register", { email, password });
  assert.equal(first.status, 201);
  assert.equal(first.data.recovery.length, 48);
  const second = await req("register", { email: "two@example.com", password });
  assert.equal(second.status, 201);
  assert.equal(
    (await req("login", { email, password: "incorrect-password" })).status,
    401,
  );
  assert.equal(
    (await req("me", undefined, first.cookie)).data.user.email,
    email,
  );
  assert.equal((await req("sync", { changes: [] })).status, 401);
  assert.equal(
    (
      await req(
        "sync",
        { changes: [], userId: first.data.user.id },
        second.cookie,
      )
    ).status,
    401,
  );
  const card = {
    id: randomUUID(),
    name: "Tesco",
    value: "001234567890",
    format: "Code128",
    color: "sage",
    favorite: true,
    notes: "",
  };
  const change = {
    id: card.id,
    card,
    opId: randomUUID(),
    baseRev: 0,
    deleted: false,
  };
  const saved = await req("sync", { changes: [change] }, first.cookie);
  assert.equal(saved.data.records[0].rev, 1);
  assert.equal(saved.data.records[0].card.value, "001234567890");
  assert.equal(
    (await req("sync", { changes: [change] }, first.cookie)).data.records[0]
      .rev,
    1,
  );
  assert.equal(
    (await req("sync", { changes: [] }, second.cookie)).data.records.length,
    0,
  );
  const conflict = {
    ...change,
    opId: randomUUID(),
    card: { ...card, name: "Old device" },
  };
  assert.deepEqual(
    (await req("sync", { changes: [conflict] }, first.cookie)).data.conflicts,
    [conflict.opId],
  );
  const deleted = await req(
    "sync",
    { changes: [{ ...change, baseRev: 1, opId: randomUUID(), deleted: true }] },
    first.cookie,
  );
  assert.equal(deleted.data.records[0].deleted, true);
  assert.equal(deleted.data.records[0].rev, 2);
  const invalid = {
    ...change,
    card: { ...card, value: "123", format: "EAN13" },
  };
  assert.equal(
    (await req("sync", { changes: [invalid] }, first.cookie)).status,
    400,
  );
  const forbidden = await fetch(origin + "/api/logout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://evil.example",
      "X-Pocket-Client": "1",
      Cookie: first.cookie,
    },
    body: "{}",
  });
  assert.equal(forbidden.status, 403);
  const recovered = await req("recover", {
    email,
    password: "brand new password 123",
    recovery: first.data.recovery,
  });
  assert.equal(recovered.status, 200);
  assert.equal((await req("me", undefined, first.cookie)).status, 401);
  assert.equal(
    (await req("recover", { email, password, recovery: first.data.recovery }))
      .status,
    401,
  );
  assert.equal(
    (await req("sync", { changes: [] }, recovered.cookie)).data.records.length,
    1,
  );
  assert.equal((await req("logout", {}, recovered.cookie)).status, 200);
  assert.equal((await req("me", undefined, recovered.cookie)).status, 401);
});
