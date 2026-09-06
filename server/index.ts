import express from "express";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import bwipjs from "bwip-js/node";
import { cardSchema, valueError, barcodeTypes } from "../shared/card.ts";
const production = process.env.NODE_ENV === "production";
const origin = process.env.APP_ORIGIN || "http://localhost:5173";
if (production && !process.env.APP_ORIGIN)
  throw new Error("APP_ORIGIN is required in production.");
const secure = process.env.COOKIE_SECURE !== "false" && production;
const dbPath = process.env.DB_PATH || "data/pocket.sqlite";
mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL,recovery TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS cards(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,id TEXT NOT NULL,body TEXT NOT NULL,rev INTEGER NOT NULL,deleted INTEGER NOT NULL,PRIMARY KEY(user_id,id));
CREATE TABLE IF NOT EXISTS operations(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,id TEXT NOT NULL,PRIMARY KEY(user_id,id));`);
const app = express();
app.disable("x-powered-by");
if (process.env.TRUST_PROXY)
  app.set("trust proxy", Number(process.env.TRUST_PROXY));
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "blob:", "data:"],
        connectSrc: ["'self'"],
        workerSrc: ["'self'", "blob:"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: secure ? [] : null,
      },
    },
    strictTransportSecurity: secure ? undefined : false,
  }),
);
app.use(express.json({ limit: "1mb" }), cookieParser());
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    !["GET", "HEAD"].includes(req.method) &&
    (req.headers["x-pocket-client"] !== "1" ||
      (req.headers.origin && req.headers.origin !== origin))
  ) {
    res.status(403).json({ error: "Request origin is not allowed." });
    return;
  }
  next();
});
app.use(
  "/api",
  rateLimit({
    windowMs: 60000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests. Try again in a minute." },
  }),
);
const authLimit = rateLimit({
  windowMs: 15 * 60000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Try again in 15 minutes." },
});
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const derive = promisify(scrypt);
async function hash(secret: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await derive(secret, salt, 64)) as Buffer;
  return `${salt}:${key.toString("hex")}`;
}
async function verify(secret: string, stored: string) {
  const [salt, hex] = stored.split(":");
  const key = (await derive(secret, salt, 64)) as Buffer;
  return timingSafeEqual(key, Buffer.from(hex, "hex"));
}
const cookieOptions = {
  httpOnly: true,
  secure,
  sameSite: "strict" as const,
  path: "/api",
  maxAge: 30 * 86400000,
};
function session(res: express.Response, userId: string) {
  const token = randomBytes(32).toString("hex");
  db.prepare("DELETE FROM sessions WHERE expires < ?").run(Date.now());
  db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
    digest(token),
    userId,
    Date.now() + cookieOptions.maxAge,
  );
  res.cookie("pocket_session", token, cookieOptions);
}
function user(req: express.Request) {
  if (typeof req.cookies.pocket_session !== "string") return undefined;
  return db
    .prepare(
      "SELECT users.id,users.email FROM sessions JOIN users ON users.id=sessions.user_id WHERE token=? AND expires>?",
    )
    .get(digest(req.cookies.pocket_session), Date.now()) as
    { id: string; email: string } | undefined;
}
app.get("/api/health", (_req, res) => {
  db.prepare("SELECT 1").get();
  res.json({ ok: true });
});
const credentials = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((s) => s.toLowerCase()),
  password: z.string().min(12).max(256),
});
app.post("/api/register", authLimit, async (req, res) => {
  if (process.env.ALLOW_REGISTRATION === "false") {
    res.status(403).json({ error: "Registration is disabled on this server." });
    return;
  }
  const { email, password } = credentials.parse(req.body);
  const passwordHash = await hash(password);
  const recovery = randomBytes(24).toString("hex");
  const id = randomUUID();
  try {
    db.prepare("INSERT INTO users VALUES(?,?,?,?)").run(
      id,
      email,
      passwordHash,
      digest(recovery),
    );
  } catch (error) {
    if (db.prepare("SELECT id FROM users WHERE email=?").get(email)) {
      res
        .status(409)
        .json({ error: "An account with that email already exists." });
      return;
    }
    throw error;
  }
  session(res, id);
  res.status(201).json({ user: { id, email }, recovery });
});
const dummyHash = await hash(randomBytes(32).toString("hex"));
app.post("/api/login", authLimit, async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const account = db.prepare("SELECT * FROM users WHERE email=?").get(email) as
    { id: string; email: string; password: string } | undefined;
  const valid = await verify(password, account?.password || dummyHash);
  if (!account || !valid) {
    res.status(401).json({ error: "Email or password is incorrect." });
    return;
  }
  session(res, account.id);
  res.json({ user: { id: account.id, email: account.email } });
});
app.post("/api/recover", authLimit, async (req, res) => {
  const { email, password, recovery } = credentials
    .extend({ recovery: z.string().regex(/^[a-f0-9]{48}$/) })
    .parse(req.body);
  const account = db
    .prepare("SELECT id,recovery FROM users WHERE email=?")
    .get(email) as { id: string; recovery: string } | undefined;
  if (
    !account ||
    !timingSafeEqual(
      Buffer.from(digest(recovery)),
      Buffer.from(account.recovery),
    )
  ) {
    res.status(401).json({ error: "Email or recovery code is incorrect." });
    return;
  }
  const passwordHash = await hash(password);
  const nextRecovery = randomBytes(24).toString("hex");
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("UPDATE users SET password=?,recovery=? WHERE id=?").run(
      passwordHash,
      digest(nextRecovery),
      account.id,
    );
    db.prepare("DELETE FROM sessions WHERE user_id=?").run(account.id);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  session(res, account.id);
  res.json({ user: { id: account.id, email }, recovery: nextRecovery });
});
app.get("/api/me", (req, res) => {
  const account = user(req);
  if (!account) {
    res.status(401).json({ error: "Sign in to sync." });
    return;
  }
  res.json({ user: account });
});
app.post("/api/logout", (req, res) => {
  if (req.cookies.pocket_session)
    db.prepare("DELETE FROM sessions WHERE token=?").run(
      digest(req.cookies.pocket_session),
    );
  res.clearCookie("pocket_session", { ...cookieOptions, maxAge: undefined });
  res.json({ ok: true });
});
const changeSchema = z.object({
  id: z.string().uuid(),
  card: cardSchema,
  baseRev: z.number().int().nonnegative(),
  opId: z.string().uuid(),
  deleted: z.boolean(),
});
app.post("/api/sync", (req, res) => {
  const account = user(req);
  if (!account) {
    res.status(401).json({
      error: "Sign in again to sync. Saved cards are available offline.",
    });
    return;
  }
  const { changes, userId } = z
    .object({
      userId: z.string().uuid(),
      changes: z.array(changeSchema).max(200),
    })
    .parse(req.body);
  if (userId !== account.id) {
    res.status(401).json({
      error: "Your session changed. Sign in again before syncing this account.",
    });
    return;
  }
  for (const change of changes) {
    if (change.id !== change.card.id) {
      res.status(400).json({ error: "Card ID does not match its contents." });
      return;
    }
    const error = valueError(change.card.format, change.card.value);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    try {
      bwipjs.toSVG({
        bcid: barcodeTypes[change.card.format],
        text: change.card.value,
      });
    } catch {
      res.status(400).json({
        error: "This value cannot be encoded in the selected format.",
      });
      return;
    }
  }
  const conflicts: string[] = [];
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const c of changes) {
      if (
        db
          .prepare("SELECT id FROM operations WHERE user_id=? AND id=?")
          .get(account.id, c.opId)
      )
        continue;
      const current = db
        .prepare("SELECT rev FROM cards WHERE user_id=? AND id=?")
        .get(account.id, c.id) as { rev: number } | undefined;
      if ((current?.rev || 0) !== c.baseRev) {
        conflicts.push(c.opId);
        continue;
      }
      db.prepare(
        "INSERT INTO cards VALUES(?,?,?,?,?) ON CONFLICT(user_id,id) DO UPDATE SET body=excluded.body,rev=excluded.rev,deleted=excluded.deleted",
      ).run(
        account.id,
        c.id,
        JSON.stringify(c.card),
        (current?.rev || 0) + 1,
        c.deleted ? 1 : 0,
      );
      db.prepare("INSERT INTO operations VALUES(?,?)").run(account.id, c.opId);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  const records = db
    .prepare("SELECT id,body,rev,deleted FROM cards WHERE user_id=?")
    .all(account.id)
    .map((r) => ({
      id: r.id,
      card: JSON.parse(r.body as string),
      rev: r.rev,
      deleted: !!r.deleted,
    }));
  res.json({ records, conflicts });
});
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});
app.use(compression());
app.use(
  express.static("dist", {
    index: false,
    setHeaders: (res, file) => {
      res.setHeader(
        "Cache-Control",
        file.includes("/assets/")
          ? "public, max-age=31536000, immutable"
          : "no-cache",
      );
    },
  }),
);
app.get("/{*path}", (_req, res) => {
  res.set("Cache-Control", "no-cache");
  res.sendFile(path.resolve("dist/index.html"));
});
app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (error instanceof z.ZodError) {
      res
        .status(400)
        .json({ error: error.issues.map((i) => i.message).join(" ") });
      return;
    }
    if (error instanceof SyntaxError) {
      res.status(400).json({ error: "Invalid JSON." });
      return;
    }
    console.error(error);
    res
      .status(500)
      .json({ error: "The server could not complete this request." });
  },
);
const server = app.listen(Number(process.env.PORT || 3001), "0.0.0.0", () =>
  console.log(`Pocket listening on ${process.env.PORT || 3001}`),
);
process.on("SIGTERM", () =>
  server.close(() => {
    db.close();
    process.exit(0);
  }),
);
