import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  Check,
  Cloud,
  CloudOff,
  Plus,
  Search,
  Settings,
  Star,
  Wallet,
  WifiOff,
  RefreshCw,
  LogOut,
  Upload,
  Download,
  ShieldCheck,
  ChevronRight,
  ScanLine,
} from "lucide-react";
import { z } from "zod";
import { cardSchema, parseShare, type Card, type Format } from "../shared/card";
import {
  api,
  ApiError,
  getUser,
  setUser,
  listCards,
  pendingCount,
  saveCard,
  saveCards,
  clearUser,
  subscribe,
  sync,
  type User,
} from "./store";
import {
  Modal,
  Auth,
  CardView,
  CardEditor,
  AddCard,
  Barcode,
  ErrorText,
  Recovery,
  downloadJson,
} from "./components";
import { barcodeSvg } from "./barcode";
type View =
  | { type: "add" }
  | { type: "edit"; card?: Card; scanned?: { value: string; format: Format } }
  | { type: "card"; id: string }
  | { type: "settings" }
  | { type: "auth" }
  | null;
export default function App() {
  const [user, setCurrentUser] = useState<User>();
  const [loaded, setLoaded] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const [pending, setPending] = useState(0);
  const [view, setView] = useState<View>(null);
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [sessionExpired, setSessionExpired] = useState(false);
  const [ready, setReady] = useState(false);
  const [update, setUpdate] = useState<ServiceWorkerRegistration>();
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [recovery, setRecovery] = useState("");
  const [shared, setShared] = useState<Card>();
  const [sharedError, setSharedError] = useState("");
  const [working, setWorking] = useState(false);
  const [install, setInstall] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const importRef = useRef<HTMLInputElement>(null);
  const userRef = useRef(user);
  userRef.current = user;
  const notify = useCallback((message: string) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 5000);
  }, []);
  const refresh = useCallback(async () => {
    try {
      const u = await getUser();
      setCurrentUser(u);
      if (u) {
        const [cards, count] = await Promise.all([
          listCards(u.id),
          pendingCount(u.id),
        ]);
        setCards(cards);
        setPending(count);
      } else {
        setCards([]);
        setPending(0);
      }
    } catch {
      setError(
        "Device storage is unavailable. Enable website storage to use Pocket.",
      );
    } finally {
      setLoaded(true);
    }
  }, []);
  useEffect(() => {
    void refresh();
    return subscribe(() => void refresh());
  }, [refresh]);
  const doSync = useCallback(async () => {
    const u = userRef.current;
    if (!u || !navigator.onLine) return;
    setSyncing(true);
    try {
      let count = 0;
      for (let batch = 0; batch < 10; batch++) {
        count += await sync(u);
        if (!(await pendingCount(u.id))) break;
      }
      if (userRef.current?.id !== u.id) return;
      setSyncError("");
      setSessionExpired(false);
      if (count)
        notify(
          "Sync conflict: the server version was kept. Local edits were saved as conflict copies.",
        );
      await refresh();
    } catch (e) {
      if (userRef.current?.id !== u.id) return;
      setSyncError((e as Error).message);
      if (e instanceof ApiError && e.status === 401) setSessionExpired(true);
    } finally {
      setSyncing(false);
    }
  }, [notify, refresh]);
  useEffect(() => {
    const connected = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) void doSync();
    };
    const visible = () => {
      if (!document.hidden) void doSync();
    };
    window.addEventListener("online", connected);
    window.addEventListener("offline", connected);
    document.addEventListener("visibilitychange", visible);
    const timer = setInterval(visible, 20000);
    void doSync();
    return () => {
      window.removeEventListener("online", connected);
      window.removeEventListener("offline", connected);
      document.removeEventListener("visibilitychange", visible);
      clearInterval(timer);
    };
  }, [doSync, user?.id]);
  useEffect(() => {
    const read = () => {
      if (!location.hash.startsWith("#import=")) return;
      try {
        setShared(parseShare(location.hash));
        setSharedError("");
      } catch {
        setSharedError(
          "This card link is damaged or unsupported. Ask the sender for a new link.",
        );
      }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !import.meta.env.PROD) return;
    let active = true;
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        if (reg.waiting) setUpdate(reg);
        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          installing?.addEventListener("statechange", () => {
            if (
              installing.state === "installed" &&
              navigator.serviceWorker.controller &&
              active
            )
              setUpdate(reg);
          });
        });
        return navigator.serviceWorker.ready;
      })
      .then(() => {
        if (active) setReady(true);
      })
      .catch(() => {
        if (active)
          setError("Offline setup failed. Reconnect and reload to try again.");
      });
    return () => {
      active = false;
    };
  }, []);
  async function signedIn(u: User, code?: string) {
    if (user && user.id !== u.id) {
      throw new Error(
        "Sign out of the current account before switching accounts.",
      );
    }
    await setUser(u);
    setCurrentUser(u);
    userRef.current = u;
    setView(null);
    setSessionExpired(false);
    if (code) setRecovery(code);
    if (location.hash.startsWith("#import=")) {
      try {
        setShared(parseShare(location.hash));
      } catch {
        setSharedError("This card link is invalid.");
      }
    }
    try {
      await navigator.storage?.persist?.();
    } catch {}
    void doSync();
  }
  async function save(card: Card, deleted = false) {
    if (!user) throw new Error("Sign in to save cards.");
    await saveCard(user.id, card, deleted);
    await refresh();
    void doSync();
  }
  async function action(fn: () => Promise<void>) {
    try {
      setError("");
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function signOut() {
    if (!user) return;
    setWorking(true);
    try {
      if (pending)
        throw new Error(
          "Sync pending changes or export a backup before signing out. Reconnect to sync first.",
        );
      await api("logout", {});
      await clearUser(user.id);
      setCurrentUser(undefined);
      userRef.current = undefined;
      setCards([]);
      setView(null);
      setSyncError("");
      setSessionExpired(false);
      notify("Signed out. Local account data cleared.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }
  async function restore(file?: File) {
    if (!file || !user) return;
    setWorking(true);
    try {
      if (file.size > 5 * 1024 * 1024)
        throw new Error("Backup is too large (maximum 5 MB).");
      const data = z
        .object({ version: z.literal(1), cards: z.array(cardSchema).max(1000) })
        .parse(JSON.parse(await file.text()));
      for (const card of data.cards) barcodeSvg(card);
      const imported: Card[] = [];
      const known = new Set(cards.map((c) => c.format + ":" + c.value));
      for (const card of data.cards) {
        if (known.has(card.format + ":" + card.value)) continue;
        imported.push({ ...card, id: crypto.randomUUID() });
        known.add(card.format + ":" + card.value);
      }
      await saveCards(user.id, imported);
      const count = imported.length;
      notify(
        `Imported ${count} card${count === 1 ? "" : "s"}. Existing cards were kept.`,
      );
      await refresh();
      void doSync();
    } catch (e) {
      setError(
        e instanceof z.ZodError
          ? "This is not a valid Pocket backup."
          : (e as Error).message,
      );
    } finally {
      setWorking(false);
    }
  }
  function closeShared() {
    setShared(undefined);
    setSharedError("");
    history.replaceState(null, "", location.pathname + location.search);
  }
  const filtered = cards
    .filter(
      (c) =>
        (!favorites || c.favorite) &&
        `${c.name} ${c.notes} ${c.value}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name),
    );
  const selected =
    view?.type === "card" ? cards.find((c) => c.id === view.id) : undefined;
  useEffect(() => {
    setView(null);
  }, [user?.id]);
  const status = !online
    ? "Offline"
    : syncing
      ? "Syncing cards…"
      : sessionExpired
        ? "Sign in to sync"
        : syncError
          ? "Sync failed"
          : pending
            ? `${pending} change${pending === 1 ? "" : "s"} waiting`
            : "All cards synced";
  if (!loaded)
    return (
      <div className="loading">
        <Wallet />
        <span>Loading…</span>
      </div>
    );
  return (
    <>
      <header className="header">
        <a
          className="brand"
          href="/"
          onClick={(e) => {
            e.preventDefault();
            setQuery("");
            setFavorites(false);
            setView(null);
          }}
        >
          <span className="brand-icon">
            <Wallet size={21} />
          </span>
          Pocket<span className="brand-dot">.</span>
        </a>
        <div className="header-right">
          {user ? (
            <>
              <button
                className={`sync-status ${!online || syncError ? "warning" : ""}`}
                onClick={() =>
                  sessionExpired ? setView({ type: "auth" }) : void doSync()
                }
                title={syncError || status}
              >
                {!online ? (
                  <CloudOff size={16} />
                ) : syncing ? (
                  <RefreshCw size={16} className="spin" />
                ) : (
                  <Cloud size={16} />
                )}
                <span>{status}</span>
              </button>
              <button
                className="avatar"
                aria-label="Open settings"
                onClick={() => {
                  setError("");
                  setView({ type: "settings" });
                }}
              >
                {user.email[0].toUpperCase()}
              </button>
            </>
          ) : null}
        </div>
      </header>
      <main>
        {!user ? (
          <div className="welcome">
            <section className="welcome-story">
              <h1>
                Loyalty cards
                <br />
                <span>on your phone</span>
              </h1>
              <p>
                Save your loyalty cards and show their barcodes at checkout,
                even offline.
              </p>
              <div className="card-stack" aria-hidden="true">
                <div className="illustration-card lavender">
                  <span>LOYALTY CARD</span>
                  <strong>Store card</strong>
                  <span className="fake-bars" />
                </div>
                <div className="illustration-card sage">
                  <Wallet size={27} />
                  <strong>Membership card</strong>
                  <span className="illustration-bottom">
                    POCKET <ScanLine size={26} />
                  </span>
                </div>
              </div>
              <div className="welcome-benefits">
                <span>
                  <WifiOff size={17} />
                  Works offline
                </span>
                <span>
                  <ScanLine size={17} />
                  Scan barcodes
                </span>
                <span>
                  <ShieldCheck size={17} />
                  Export backups
                </span>
              </div>
            </section>
            <Auth onDone={signedIn} />
          </div>
        ) : (
          <>
            <section className="wallet-heading">
              <div>
                <h1>Your cards</h1>
              </div>
              <button
                className="primary desktop-add"
                onClick={() => setView({ type: "add" })}
              >
                <Plus size={19} />
                Add a card
              </button>
            </section>
            <div className="wallet-toolbar">
              <div className="tabs">
                <button
                  className={!favorites ? "active" : ""}
                  onClick={() => setFavorites(false)}
                >
                  All cards <span>{cards.length}</span>
                </button>
                <button
                  className={favorites ? "active" : ""}
                  onClick={() => setFavorites(true)}
                >
                  <Star size={15} />
                  Favorites{" "}
                  <span>{cards.filter((c) => c.favorite).length}</span>
                </button>
              </div>
              <div className="search">
                <Search size={18} />
                <input
                  aria-label="Search cards"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Find a card…"
                />
                {query && (
                  <button
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
            {!online && (
              <div className="offline-banner">
                <WifiOff size={17} />
                <span>
                  Saved cards are available offline. Changes will sync when you
                  reconnect.
                </span>
              </div>
            )}
            {syncError && online && (
              <div className="offline-banner">
                <CloudOff size={17} />
                <span>{syncError}</span>
                <button
                  className="text-button"
                  onClick={() =>
                    sessionExpired ? setView({ type: "auth" }) : void doSync()
                  }
                >
                  {sessionExpired ? "Sign in" : "Retry"}
                </button>
              </div>
            )}
            {filtered.length ? (
              <div className="card-grid">
                {filtered.map((card) => (
                  <article
                    className={`wallet-card ${card.color}`}
                    key={card.id}
                  >
                    <button
                      className="card-open"
                      aria-label={`Open ${card.name}`}
                      onClick={() => setView({ type: "card", id: card.id })}
                    >
                      <div className="card-top">
                        <span className="merchant-mark">
                          {card.name.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="member-label">LOYALTY CARD</span>
                      </div>
                      <h2>{card.name}</h2>
                      <div className="card-bottom">
                        <span>
                          {card.value.length > 18
                            ? "•••• " + card.value.slice(-6)
                            : card.value}
                        </span>
                        <ScanLine size={25} />
                      </div>
                    </button>
                    <button
                      className="favorite-button"
                      aria-label={`${card.favorite ? "Unfavorite" : "Favorite"} ${card.name}`}
                      aria-pressed={card.favorite}
                      onClick={() =>
                        void action(() =>
                          save({ ...card, favorite: !card.favorite }),
                        )
                      }
                    >
                      <Star
                        size={18}
                        fill={card.favorite ? "currentColor" : "none"}
                      />
                    </button>
                  </article>
                ))}
                {!query && !favorites && (
                  <button
                    className="add-tile"
                    onClick={() => setView({ type: "add" })}
                  >
                    <span>
                      <Plus size={25} />
                    </span>
                    <strong>Add another card</strong>
                  </button>
                )}
              </div>
            ) : (
              <div className="empty">
                <span className="empty-icon">
                  {query ? (
                    <Search size={34} />
                  ) : favorites ? (
                    <Star size={34} />
                  ) : (
                    <Wallet size={34} />
                  )}
                </span>
                <h2>
                  {query
                    ? "No cards found"
                    : favorites
                      ? "No favorites yet"
                      : "No cards yet"}
                </h2>
                <p>
                  {query
                    ? "Try a different name or card number."
                    : favorites
                      ? "Tap the star on a card to keep it at the top."
                      : "Scan a card, import a photo, or enter a number."}
                </p>
                {!query && !favorites && (
                  <button
                    className="primary"
                    onClick={() => setView({ type: "add" })}
                  >
                    <Plus size={18} />
                    Add your first card
                  </button>
                )}
              </div>
            )}
            <div className="wallet-footer">
              <span>
                {ready ? <Check size={15} /> : <ArrowDownToLine size={15} />}{" "}
                {ready
                  ? "Available offline"
                  : import.meta.env.DEV
                    ? "Development preview · offline mode available in production"
                    : "Preparing offline access…"}
              </span>
              <button className="text-button" onClick={() => setInstall(true)}>
                Add to Home Screen <ArrowRight size={15} />
              </button>
            </div>
            <button
              className="primary mobile-add"
              onClick={() => setView({ type: "add" })}
            >
              <Plus size={20} />
              Add a card
            </button>
          </>
        )}
        {error && view?.type !== "settings" && <ErrorText error={error} />}
      </main>
      <footer className="site-footer">
        <span>POCKET</span>
      </footer>
      {view?.type === "add" && (
        <AddCard
          onClose={() => setView(null)}
          onManual={() => setView({ type: "edit" })}
          onDetected={(scanned) => setView({ type: "edit", scanned })}
        />
      )}
      {view?.type === "edit" && (
        <CardEditor
          existing={view.card}
          scanned={view.scanned}
          onClose={() => setView(null)}
          onSave={async (card) => {
            await save(card);
            setView({ type: "card", id: card.id });
            notify("Card saved");
          }}
        />
      )}
      {selected && (
        <CardView
          card={selected}
          onClose={() => setView(null)}
          onEdit={() => setView({ type: "edit", card: selected })}
          onDelete={() =>
            void action(async () => {
              await save(selected, true);
              setView(null);
              notify("Card deleted");
            })
          }
          onFavorite={() =>
            void action(() =>
              save({ ...selected, favorite: !selected.favorite }),
            )
          }
          notify={notify}
        />
      )}
      {view?.type === "auth" && (
        <Modal title="Sign in to sync" onClose={() => setView(null)}>
          <Auth initialEmail={user?.email} onDone={signedIn} />
        </Modal>
      )}
      {view?.type === "settings" && user && (
        <Modal title="Settings" onClose={() => setView(null)}>
          <div className="account-row">
            <span className="avatar">{user.email[0].toUpperCase()}</span>
            <div>
              <strong>{user.email}</strong>
            </div>
          </div>
          <div className="settings-section">
            <h3>Sync and offline access</h3>
            <div className="setting-row">
              <Cloud size={19} />
              <div>
                <strong>{status}</strong>
                <small>
                  {pending
                    ? `${pending} pending changes on this device`
                    : "Your cards are saved on this device"}
                </small>
              </div>
              <button
                className="icon-button"
                aria-label="Sync now"
                disabled={syncing || !online}
                onClick={() => void doSync()}
              >
                <RefreshCw size={18} className={syncing ? "spin" : ""} />
              </button>
            </div>
            <button
              className="setting-row"
              onClick={() => {
                setView(null);
                setInstall(true);
              }}
            >
              <ArrowDownToLine size={19} />
              <div>
                <strong>Add to Home Screen</strong>
                <small>Open Pocket like an iPhone app</small>
              </div>
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="settings-section">
            <h3>Backups</h3>
            <p className="field-help">
              Backups contain your card numbers. Store them somewhere private.
              Browser storage can be cleared by your device.
            </p>
            <button
              className="setting-row"
              onClick={() => {
                downloadJson(
                  { version: 1, exportedAt: new Date().toISOString(), cards },
                  "pocket-backup.json",
                );
                notify("Backup downloaded");
              }}
            >
              <Download size={19} />
              <div>
                <strong>Export backup</strong>
                <small>Save all {cards.length} cards as a JSON file</small>
              </div>
              <ChevronRight size={18} />
            </button>
            <button
              className="setting-row"
              disabled={working}
              onClick={() => importRef.current?.click()}
            >
              <Upload size={19} />
              <div>
                <strong>{working ? "Importing…" : "Import backup"}</strong>
                <small>Add missing cards without replacing existing ones</small>
              </div>
              <ChevronRight size={18} />
            </button>
            <input
              className="sr-only"
              type="file"
              accept="application/json,.json"
              aria-label="Import backup file"
              ref={importRef}
              onChange={(e) => {
                void restore(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          <ErrorText error={error} />
          <button
            className="setting-row signout"
            onClick={() => void signOut()}
            disabled={working || syncing}
          >
            <LogOut size={19} />
            <div>
              <strong>Sign out</strong>
              <small>Removes this account’s cards from this device</small>
            </div>
          </button>
        </Modal>
      )}
      {(shared || sharedError) && (
        <Modal title="Import shared card" onClose={closeShared}>
          {shared ? (
            <>
              <p className="muted">
                Someone shared a copy of their card with you.
              </p>
              <div className={`shared-preview ${shared.color}`}>
                <h2>{shared.name}</h2>
                <Barcode card={shared} />
                <p className="card-number">{shared.value}</p>
              </div>
              <p className="field-help">
                Importing creates your own copy. Changes won’t affect the
                sender’s card.
              </p>
              <button
                className="primary full"
                onClick={() => {
                  if (!user) {
                    setShared(undefined);
                    notify("Sign in or create an account to finish importing.");
                    return;
                  }
                  void action(async () => {
                    const existing = cards.find(
                      (c) =>
                        c.format === shared.format && c.value === shared.value,
                    );
                    if (existing) {
                      closeShared();
                      setView({ type: "card", id: existing.id });
                      notify("This card is already saved");
                      return;
                    }
                    await save({
                      ...shared,
                      id: crypto.randomUUID(),
                      favorite: false,
                    });
                    closeShared();
                    notify("Shared card added");
                  });
                }}
              >
                {user ? "Import this card" : "Sign in to import"}
                <ArrowRight size={18} />
              </button>
            </>
          ) : (
            <ErrorText error={sharedError} />
          )}
        </Modal>
      )}
      {recovery && <Recovery code={recovery} onClose={() => setRecovery("")} />}
      {install && (
        <Modal title="Add to Home Screen" onClose={() => setInstall(false)}>
          <div className="install-icon">
            <Wallet size={34} />
          </div>
          <p>On your iPhone, open Pocket in Safari:</p>
          <ol className="install-steps">
            <li>
              Tap Safari’s <strong>Share</strong> button.
            </li>
            <li>
              Choose <strong>Add to Home Screen</strong>.
            </li>
            <li>Open Pocket from its new icon and sign in if asked.</li>
            <li>
              Wait for <strong>Available offline</strong> before going offline.
            </li>
          </ol>
          <p className="field-help">
            Your first visit and sign-in need internet. After setup, viewing,
            adding and editing cards work offline. Sync runs when Pocket is open
            and connected.
          </p>
        </Modal>
      )}
      {update && (
        <div className="update-banner">
          <span>An update is available.</span>
          <button
            onClick={() => {
              navigator.serviceWorker.addEventListener(
                "controllerchange",
                () => location.reload(),
                { once: true },
              );
              update.waiting?.postMessage("ACTIVATE");
            }}
          >
            Reload to update
          </button>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
        </div>
      )}
    </>
  );
}
