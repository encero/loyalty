import {
  useEffect,
  useRef,
  useState,
  useId,
  type ReactNode,
  type FormEvent,
} from "react";
import {
  X,
  Camera,
  ImagePlus,
  Keyboard,
  ArrowRight,
  ScanLine,
  RefreshCw,
  Flashlight,
  Check,
  Copy,
  Download,
  Share2,
  Star,
  Pencil,
  Trash2,
  WifiOff,
} from "lucide-react";
import type { ReadResult } from "zxing-wasm/reader";
import {
  colors,
  formats,
  formatLabels,
  shareLink,
  type Card,
  type Format,
} from "../shared/card";
import { barcodeSvg } from "./barcode";
import { decode, imageFileData, normalizeResult } from "./scanner";
import { api, type User } from "./store";
export function Modal({
  title,
  children,
  onClose,
  wide = false,
  className,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  className?: string;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={["modal", wide && "wide", className]
        .filter(Boolean)
        .join(" ")}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-inner">
        <div className="modal-heading">
          <h2 id={titleId}>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function ErrorText({ error }: { error: string }) {
  return error ? (
    <p className="error" role="alert">
      {error}
    </p>
  ) : null;
}
export function Auth({
  onDone,
  initialEmail = "",
}: {
  onDone: (user: User, recovery?: string) => Promise<void>;
  initialEmail?: string;
}) {
  const [mode, setMode] = useState<"login" | "register" | "recover">("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const result = await api<{ user: User; recovery?: string }>(mode, data);
      await onDone(result.user, result.recovery);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth">
      <h2>
        {mode === "login"
          ? "Sign in"
          : mode === "register"
            ? "Create account"
            : "Recover account"}
      </h2>
      {mode === "recover" && (
        <p className="muted">
          Use the recovery code saved when you created your account.
        </p>
      )}
      <form onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            name="email"
            defaultValue={initialEmail}
            readOnly={!!initialEmail}
            autoComplete="username"
            placeholder="you@example.com"
            required
            maxLength={254}
          />
        </label>
        {mode === "recover" && (
          <label>
            Recovery code
            <input
              name="recovery"
              autoComplete="off"
              required
              pattern="[a-f0-9]{48}"
              placeholder="Your 48-character recovery code"
            />
          </label>
        )}
        <label>
          {mode === "recover" ? "New password" : "Password"}
          <input
            type="password"
            name="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            minLength={12}
            maxLength={256}
            placeholder="At least 12 characters"
            required
          />
        </label>
        <ErrorText error={error} />
        <button className="primary full" disabled={busy}>
          {busy
            ? mode === "login"
              ? "Signing in…"
              : mode === "register"
                ? "Creating account…"
                : "Resetting password…"
            : mode === "login"
              ? "Sign in"
              : mode === "register"
                ? "Create account"
                : "Reset password"}
          <ArrowRight size={18} />
        </button>
      </form>
      <div className="auth-links">
        {!initialEmail && (
          <button
            className="text-button"
            onClick={() => {
              setMode(mode === "register" ? "login" : "register");
              setError("");
            }}
          >
            {mode === "register" ? "Sign in" : "Create account"}
          </button>
        )}
        {mode === "login" && (
          <button
            className="text-button subtle"
            onClick={() => setMode("recover")}
          >
            Forgot password?
          </button>
        )}
        {mode === "recover" && (
          <button className="text-button" onClick={() => setMode("login")}>
            Back to sign in
          </button>
        )}
      </div>
    </div>
  );
}
export function Barcode({ card }: { card: Card }) {
  try {
    return (
      <div
        className={`barcode ${["QRCode", "DataMatrix", "Aztec"].includes(card.format) ? "matrix" : ""}`}
        role="img"
        aria-label={`${formatLabels[card.format]} for ${card.name}`}
        dangerouslySetInnerHTML={{ __html: barcodeSvg(card) }}
      />
    );
  } catch (e) {
    return <ErrorText error={(e as Error).message} />;
  }
}
export function CardView({
  card,
  onClose,
  onEdit,
  onDelete,
  onFavorite,
  notify,
}: {
  card: Card;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onFavorite: () => void;
  notify: (s: string) => void;
}) {
  const [share, setShare] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [large, setLarge] = useState(false);
  const link = shareLink(card, location.origin);
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let closed = false;
    const request = () => {
      if (document.visibilityState === "visible")
        navigator.wakeLock
          ?.request("screen")
          .then((l) => {
            if (closed) void l.release();
            else lock = l;
          })
          .catch(() => {});
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      closed = true;
      void lock?.release();
      document.removeEventListener("visibilitychange", request);
    };
  }, []);
  async function shareCard() {
    setShare(true);
    if (navigator.share) {
      try {
        await navigator.share({ title: `${card.name} · Pocket`, url: link });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      notify("Card link copied");
    } catch {
      /* Selectable link remains available. */
    }
  }
  if (large)
    return (
      <Modal title="Ready to scan" onClose={() => setLarge(false)} wide>
        <div className="checkout-expanded">
          <div
            className={`checkout-code ${["QRCode", "DataMatrix", "Aztec"].includes(card.format) ? "square-code" : "linear-code"}`}
          >
            <Barcode card={card} />
            <p className="card-number">{card.value}</p>
            <p className="footnote">{card.name}</p>
          </div>
        </div>
      </Modal>
    );
  return (
    <Modal title={card.name} onClose={onClose} className="scan-modal">
      <div className={`scan-card ${card.color} ${large ? "expanded" : ""}`}>
        <div className="scan-card-top">
          <span className="eyebrow">{card.name}</span>
          <ScanLine size={22} />
        </div>
        <div className="barcode-paper">
          <Barcode card={card} />
          <p className="card-number">{card.value}</p>
        </div>
        <p className="scan-hint">
          {formatLabels[card.format]} · Show this code at checkout
        </p>
      </div>
      <button
        className="text-button full expand-button"
        onClick={() => setLarge(!large)}
      >
        {large ? "Normal size" : "Enlarge barcode"}
      </button>
      <div className="card-actions">
        <button onClick={onFavorite}>
          <Star size={19} fill={card.favorite ? "currentColor" : "none"} />
          {card.favorite ? "Favorited" : "Favorite"}
        </button>
        <button onClick={() => void shareCard()}>
          <Share2 size={19} />
          Share
        </button>
        <button onClick={onEdit}>
          <Pencil size={19} />
          Edit
        </button>
        <button onClick={() => setConfirm(true)}>
          <Trash2 size={19} />
          Delete
        </button>
      </div>
      {card.notes && <p className="notes">{card.notes}</p>}
      {share && (
        <div className="notice">
          <strong>Share a copy</strong>
          <p>
            Anyone with this link can import this card. Later changes won’t be
            shared.
          </p>
          <input
            aria-label="Card share link"
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
          <button
            className="text-button"
            onClick={() =>
              void navigator.clipboard
                .writeText(link)
                .then(() => notify("Card link copied"))
                .catch(() => notify("Select and copy the link above."))
            }
          >
            <Copy size={15} />
            Copy link
          </button>
        </div>
      )}
      {confirm && (
        <div className="notice danger">
          <p>Delete {card.name} from your account and synced devices?</p>
          <div className="inline-actions">
            <button className="danger-button" onClick={onDelete}>
              Delete card
            </button>
            <button className="secondary" onClick={() => setConfirm(false)}>
              Keep card
            </button>
          </div>
        </div>
      )}
      <p className="footnote">
        Increase screen brightness if the barcode won’t scan.
      </p>
    </Modal>
  );
}
export function CardEditor({
  existing,
  scanned,
  onClose,
  onSave,
}: {
  existing?: Card;
  scanned?: { value: string; format: Format };
  onClose: () => void;
  onSave: (card: Card) => Promise<void>;
}) {
  const [color, setColor] = useState<Card["color"]>(existing?.color || "sage");
  const [format, setFormat] = useState<Format>(
    existing?.format || scanned?.format || "Code128",
  );
  const [value, setValue] = useState(existing?.value || scanned?.value || "");
  const [name, setName] = useState(existing?.name || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const card: Card = {
      id: existing?.id || crypto.randomUUID(),
      name: name.trim(),
      value,
      format,
      color,
      favorite: existing?.favorite || false,
      notes: String(form.get("notes") || ""),
    };
    try {
      barcodeSvg(card);
      await onSave(card);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={existing ? "Edit card" : "Add a card"} onClose={onClose}>
      <form onSubmit={submit}>
        {scanned && (
          <div className="success">
            <Check size={17} /> Code detected · {formatLabels[scanned.format]}
          </div>
        )}
        <label>
          Card name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={80}
            placeholder="e.g. Tesco Clubcard"
            autoFocus
          />
        </label>
        <label>
          Barcode format
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as Format)}
          >
            {formats.map((f) => (
              <option key={f} value={f}>
                {formatLabels[f]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Card number or code
          <textarea
            rows={2}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            required
            maxLength={2048}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Enter the exact code, including leading zeros"
          />
        </label>
        <p className="field-help">
          Match the format on the original card. The number alone does not
          identify the format.
        </p>
        <fieldset>
          <legend>Card color</legend>
          <div className="swatches">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch ${c}`}
                aria-label={c}
                aria-pressed={color === c}
                onClick={() => setColor(c)}
              >
                {color === c && <Check size={18} />}
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          Notes <span className="optional">optional</span>
          <textarea
            name="notes"
            defaultValue={existing?.notes}
            maxLength={500}
            rows={2}
            placeholder="Add a note"
          />
        </label>
        <ErrorText error={error} />
        <button className="primary full" disabled={busy || !name.trim()}>
          {busy ? "Saving…" : existing ? "Save changes" : "Add card"}
          <ArrowRight size={18} />
        </button>
      </form>
    </Modal>
  );
}
export function AddCard({
  onClose,
  onManual,
  onDetected,
}: {
  onClose: () => void;
  onManual: () => void;
  onDetected: (result: { value: string; format: Format }) => void;
}) {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const [camera, setCamera] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<ReadResult[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [device, setDevice] = useState("");
  const [torch, setTorch] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const callback = useRef(onDetected);
  callback.current = onDetected;
  function choose(result: ReadResult) {
    try {
      onDetected(normalizeResult(result));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    if (!camera) return;
    let stopped = false;
    let timeout: ReturnType<typeof setTimeout>;
    let last = "";
    let consecutive = 0;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const stop = () => {
      stopped = true;
      clearTimeout(timeout);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error(
            "Camera access needs HTTPS and a supported browser. You can import a photo instead.",
          );
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: device
            ? {
                deviceId: { exact: device },
                width: { ideal: 1920 },
                height: { ideal: 1080 },
              }
            : {
                facingMode: { ideal: "environment" },
                width: { ideal: 1920 },
                height: { ideal: 1080 },
              },
        });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        setHasTorch("torch" in track.getCapabilities());
        setTorch(false);
        setDevices(
          (await navigator.mediaDevices.enumerateDevices()).filter(
            (d) => d.kind === "videoinput",
          ),
        );
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        async function frame() {
          if (stopped || !video.current) return;
          try {
            if (video.current.readyState >= 2) {
              const v = video.current;
              const scale = Math.min(1, 1600 / v.videoWidth);
              canvas.width = Math.round(v.videoWidth * scale);
              canvas.height = Math.round(v.videoHeight * scale);
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const results = await decode(
                ctx.getImageData(0, 0, canvas.width, canvas.height),
              );
              if (stopped) return;
              if (results.length > 1) {
                setResults(results);
                setCamera(false);
                return;
              }
              if (results.length === 1) {
                const result = normalizeResult(results[0]);
                const key = result.format + ":" + result.value;
                consecutive = key === last ? consecutive + 1 : 1;
                last = key;
                if (consecutive >= 2) {
                  stop();
                  callback.current(result);
                  return;
                }
              } else {
                last = "";
                consecutive = 0;
              }
            }
          } catch (e) {
            if (!stopped) setError((e as Error).message);
          }
          if (!stopped) timeout = setTimeout(() => void frame(), 220);
        }
        void frame();
      } catch (e) {
        if (!stopped) {
          const message =
            (e as Error).name === "NotAllowedError"
              ? "Camera permission was denied. Allow camera access in Safari settings, or import a photo."
              : (e as Error).message;
          setError(message);
          setCamera(false);
          stop();
        }
      }
    }
    void start();
    const visibility = () => {
      if (document.hidden) {
        stop();
        setCamera(false);
      }
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [camera, device]);
  async function importPhoto(file?: File) {
    if (!file) return;
    setCamera(false);
    setBusy(true);
    setError("");
    setResults([]);
    try {
      const results = await decode(await imageFileData(file));
      if (!alive.current) return;
      if (!results.length)
        throw new Error(
          "No barcode found. Crop around the code, keep its white border, and try a sharper image.",
        );
      if (results.length === 1) choose(results[0]);
      else setResults(results);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function toggleTorch() {
    try {
      const track = streamRef.current?.getVideoTracks()[0];
      await track?.applyConstraints({
        advanced: [{ torch: !torch } as MediaTrackConstraintSet],
      });
      setTorch(!torch);
    } catch {
      setError("The flashlight is not available on this camera.");
    }
  }
  return (
    <Modal title="Add a card" onClose={onClose}>
      {camera ? (
        <>
          <div className="camera-preview">
            <video ref={video} muted playsInline autoPlay />
            <div className="viewfinder" />
            <span>Keep the whole code in view</span>
          </div>
          {devices.length > 1 && (
            <label>
              Camera
              <select
                value={device}
                onChange={(e) => setDevice(e.target.value)}
              >
                <option value="">Rear camera (automatic)</option>
                {devices.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Camera ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="inline-actions">
            <button className="secondary" onClick={() => setCamera(false)}>
              Stop camera
            </button>
            {hasTorch && (
              <button className="secondary" onClick={() => void toggleTorch()}>
                <Flashlight size={16} />
                {torch ? "Light off" : "Light on"}
              </button>
            )}
          </div>
          <p className="field-help">
            Move farther away if the camera won’t focus.
          </p>
        </>
      ) : (
        <button
          className="add-option featured"
          onClick={() => {
            setError("");
            setResults([]);
            setCamera(true);
          }}
          disabled={busy}
        >
          <span className="option-icon">
            <Camera />
          </span>
          <span>
            <strong>Scan a card</strong>
            <small>Point your camera at the barcode</small>
          </span>
          <ArrowRight size={20} />
        </button>
      )}
      <button
        className="add-option"
        onClick={() => fileRef.current?.click()}
        disabled={busy}
      >
        <span className="option-icon">
          <ImagePlus />
        </span>
        <span>
          <strong>{busy ? "Reading image…" : "Import a photo"}</strong>
          <small>A card photo or an app screenshot</small>
        </span>
        {busy ? (
          <RefreshCw size={19} className="spin" />
        ) : (
          <ArrowRight size={20} />
        )}
      </button>
      <input
        className="sr-only"
        ref={fileRef}
        type="file"
        accept="image/*"
        aria-label="Import card image"
        onChange={(e) => {
          void importPhoto(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button className="add-option" onClick={onManual}>
        <span className="option-icon">
          <Keyboard />
        </span>
        <span>
          <strong>Enter manually</strong>
          <small>Type the number and choose its format</small>
        </span>
        <ArrowRight size={20} />
      </button>
      <ErrorText error={error} />
      {results.length > 1 && (
        <div className="notice">
          <strong>Choose the code for your card</strong>
          {results.map((r, i) => (
            <button className="result" key={i} onClick={() => choose(r)}>
              <span>{r.format}</span>
              <code>{r.text}</code>
              <ArrowRight size={16} />
            </button>
          ))}
        </div>
      )}
      <p className="footnote">
        <WifiOff size={14} /> Scanning happens on your device. Photos aren’t
        uploaded.
      </p>
    </Modal>
  );
}
export function downloadJson(value: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Recovery({
  code,
  onClose,
}: {
  code: string;
  onClose: () => void;
}) {
  return (
    <Modal title="Save your recovery code" onClose={onClose}>
      <p>
        Keep this code somewhere safe. It lets you reset your password without
        email delivery, and is shown only now.
      </p>
      <div className="notice">
        <code className="recovery-code">{code}</code>
      </div>
      <button
        className="primary full"
        onClick={() =>
          downloadJson({ recoveryCode: code }, "pocket-recovery.json")
        }
      >
        <Download size={18} />
        Download recovery code
      </button>
      <button className="text-button full" onClick={onClose}>
        I’ve saved it
      </button>
    </Modal>
  );
}
