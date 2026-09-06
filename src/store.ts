import { openDB, type DBSchema } from "idb";
import type { Card, Change, RecordData } from "../shared/card";
export type User = { id: string; email: string };
interface PocketDB extends DBSchema {
  cards: {
    key: string;
    value: RecordData & { key: string; userId: string };
    indexes: { userId: string };
  };
  queue: {
    key: string;
    value: Change & { key: string; userId: string };
    indexes: { userId: string };
  };
  meta: { key: string; value: User | string };
}
const db = openDB<PocketDB>("pocket", 1, {
  upgrade(db) {
    for (const name of ["cards", "queue"] as const) {
      const s = db.createObjectStore(name, { keyPath: "key" });
      s.createIndex("userId", "userId");
    }
    db.createObjectStore("meta");
  },
});
const channel =
  typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("pocket")
    : null;
const listeners = new Set<() => void>();
export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
function emit() {
  listeners.forEach((f) => f());
  channel?.postMessage("changed");
}
channel?.addEventListener("message", () => listeners.forEach((f) => f()));
export const getUser = async () =>
  (await (await db).get("meta", "user")) as User | undefined;
export async function setUser(user: User) {
  await (await db).put("meta", user, "user");
  emit();
}
export async function listCards(userId: string) {
  return (await (await db).getAllFromIndex("cards", "userId", userId))
    .filter((r) => !r.deleted)
    .map((r) => r.card);
}
export const pendingCount = async (userId: string) =>
  (await db).countFromIndex("queue", "userId", userId);
export async function saveCard(userId: string, card: Card, deleted = false) {
  const database = await db;
  const tx = database.transaction(["cards", "queue"], "readwrite");
  const key = `${userId}:${card.id}`;
  const old = await tx.objectStore("cards").get(key);
  const queued = await tx.objectStore("queue").get(key);
  const record = {
    key,
    userId,
    id: card.id,
    card,
    rev: old?.rev || 0,
    deleted,
  };
  await tx.objectStore("cards").put(record);
  await tx.objectStore("queue").put({
    ...record,
    baseRev: queued?.baseRev ?? record.rev,
    opId: crypto.randomUUID(),
  });
  await tx.done;
  emit();
}
export async function clearUser(userId: string) {
  const database = await db;
  const tx = database.transaction(["cards", "queue", "meta"], "readwrite");
  for (const name of ["cards", "queue"] as const) {
    const keys = await tx.objectStore(name).index("userId").getAllKeys(userId);
    for (const key of keys) await tx.objectStore(name).delete(key);
  }
  await tx.objectStore("meta").delete("user");
  await tx.done;
  emit();
}
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
export async function api<T>(url: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${url}`, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-Pocket-Client": "1" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(
      "Cannot reach the server. Your saved cards still work offline.",
    );
  }
  const result = await response.json().catch(() => {
    throw new Error(
      "The server returned an unexpected response. Try syncing again later.",
    );
  });
  if (!response.ok)
    throw new ApiError(result.error || "Request failed.", response.status);
  return result;
}
let inFlight: Promise<number> | undefined;
export function sync(user: User): Promise<number> {
  if (inFlight) return inFlight;
  const run = async () => {
    if ((await getUser())?.id !== user.id) return 0;
    const database = await db;
    const queuedChanges = await database.getAllFromIndex(
      "queue",
      "userId",
      user.id,
    );
    const changes: typeof queuedChanges = [];
    let bodyBytes = 128;
    for (const change of queuedChanges) {
      const size = new TextEncoder().encode(JSON.stringify(change)).byteLength;
      if (changes.length >= 200 || bodyBytes + size > 900_000) break;
      changes.push(change);
      bodyBytes += size + 1;
    }
    const { records, conflicts } = await api<{
      records: RecordData[];
      conflicts: string[];
    }>("sync", { userId: user.id, changes });
    if ((await getUser())?.id !== user.id) return 0;
    const tx = database.transaction(["cards", "queue"], "readwrite");
    let conflictCount = 0;
    for (const r of records) {
      const key = `${user.id}:${r.id}`;
      const queue = tx.objectStore("queue");
      const queued = await queue.get(key);
      const sent = changes.find((c) => c.id === r.id);
      if (queued) {
        if (!sent) continue; // A later batch must retain its original revision for conflict detection.
        const conflict =
          conflicts.includes(sent.opId) || r.rev > sent.baseRev + 1;
        if (conflict) {
          conflictCount++;
          if (!queued.deleted) {
            const copy: Card = {
              ...queued.card,
              id: crypto.randomUUID(),
              name: `${queued.card.name.slice(0, 64)} (conflict copy)`,
            };
            const copyRecord = {
              key: `${user.id}:${copy.id}`,
              userId: user.id,
              id: copy.id,
              card: copy,
              rev: 0,
              deleted: false,
            };
            await tx.objectStore("cards").put(copyRecord);
            await queue.put({
              ...copyRecord,
              baseRev: 0,
              opId: crypto.randomUUID(),
            });
          }
          await queue.delete(key);
        } else if (queued.opId === sent.opId) await queue.delete(key);
        else {
          await queue.put({ ...queued, baseRev: r.rev, rev: r.rev });
          await tx.objectStore("cards").put({
            key,
            userId: user.id,
            id: r.id,
            card: queued.card,
            rev: r.rev,
            deleted: queued.deleted,
          });
          continue;
        }
      }
      await tx.objectStore("cards").put({ ...r, key, userId: user.id });
    }
    await tx.done;
    emit();
    return conflictCount;
  };
  const execute = () =>
    navigator.locks ? navigator.locks.request("pocket-sync", run) : run();
  inFlight = execute().finally(() => {
    inFlight = undefined;
  });
  return inFlight;
}

/** Import a validated backup as one durable transaction, including its outbox. */
export async function saveCards(userId: string, cards: Card[]) {
  const database = await db;
  const tx = database.transaction(["cards", "queue"], "readwrite");
  for (const card of cards) {
    const key = `${userId}:${card.id}`;
    const record = { key, userId, id: card.id, card, rev: 0, deleted: false };
    await tx.objectStore("cards").put(record);
    await tx
      .objectStore("queue")
      .put({ ...record, baseRev: 0, opId: crypto.randomUUID() });
  }
  await tx.done;
  emit();
}
