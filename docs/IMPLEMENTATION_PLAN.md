# Pocket implementation plan

## Requirements and decisions

Build a minimal English SPA to replace a loyalty-card wallet. Primary device: iPhone. Accounts synchronize multiple devices. Add cards through camera, photo/screenshot, or manual entry. Open a card in one tap. Share independent copies as links. A single Docker container runs behind an existing HTTPS reverse proxy.

**Architecture:** React + TypeScript + Vite; IndexedDB through `idb`; locally bundled ZXing-C++ WASM decoder in a worker; BWIPP/bwip-js SVG encoding; Node 24 + Express + SQLite. No paid services, external fonts, analytics, CDN dependencies, or third-party login setup. Convex/WorkOS remain possible future substitutions, but are not required for this deployment.

## 1. Card model and barcode fidelity

- UUID, card name, exact string payload, format, color, favorite and notes.
- Strings throughout: leading zeros never pass through numeric conversion.
- Explicit validation of supported formats, lengths, checksums and encoder compatibility.
- Preserve symbology when importing images. Normalize only documented equivalent variants; retain UPC-E compact digits from decoder metadata.
- Never treat a QR-only decoder as a general loyalty-card scanner.
- Render crisp black SVG on white with quiet zones; display the readable value separately.
- Preserve GS1-128 as a distinct format; reject other unsupported structured/binary/GS1 formats instead of silently changing their meaning.
- Validate with independent encoder/decoder round trips, including the SVG actually used by the app.

## 2. Wallet and interaction design

- Cream background, restrained typography, ink-green controls, pastel card surfaces.
- Empty state gives a clear first-card action; no fake cards appear in a real user's collection.
- Favorites sort first; search covers name, notes and code.
- One tap from the grid opens checkout display. No network wait on this path.
- Enlarge rotates linear codes on portrait iPhones; matrix codes stay square.
- Screen wake lock is opportunistic. Brightness remains a user-controlled iOS setting.
- Accessible native dialogs, focus restoration, keyboard controls, contrast, reduced motion and safe areas.

## 3. Capture pipeline

- User initiates camera permission; prefer rear-facing 1080p capture.
- Throttle frames, downscale to a bounded working resolution, decode in a worker.
- Confirm two consecutive matching frames; offer selection if several codes are detected.
- Enumerate cameras after permission; expose torch only when supported.
- Stop tracks on success, close, camera changes and document hiding; ignore late photo results after close.
- Photos use browser image decoding, bounded dimensions and local canvas processing. Keep rotations, inversion and downscale retries enabled in ZXing.
- Present specific errors for denied permissions, unsupported image files, no code, invalid codes, and unsupported symbologies. Manual entry remains available.

## 4. Accounts and persistence

- Email/password registration and login. Passwords use salted scrypt hashes; session cookies are HttpOnly, SameSite=Strict, and Secure in production.
- Only hashed random session tokens are retained by the server; expire sessions after 30 days.
- Generate a one-use recovery code for password reset. Reset rotates the code and revokes existing sessions.
- Same-origin API, custom mutation header, origin validation, no CORS, rate limiting, bounded JSON/schema validation, CSP and no-store API responses.
- Account ID namespaces both local storage and server queries.
- Sign-out clears this account's local cards and outbox. Pending changes block sign-out until synced, avoiding accidental loss.

## 5. Offline and synchronization

- Save card and outbox mutation together in an IndexedDB transaction before networking.
- Coalesce local mutations by card; assign stable operation IDs for safe retries.
- Send at most 200 changes and approximately 900 kB per request; drain additional batches automatically.
- Server checks per-card base revision, applies accepted mutations transactionally, and records operation receipts.
- Persistent tombstones propagate deletion to devices that were offline.
- On stale edits, retain server state and save a separately named local conflict copy. A stale deletion does not destroy a newer remote edit.
- Preserve edits made while a request is in flight. Unsent batches keep their original base revisions.
- Use Web Locks where available to coordinate tabs and BroadcastChannel to refresh their views.
- Sync on reconnect, foreground return, explicit retry, local save, and every 20 seconds while visible. Do not depend on iOS background sync.
- Precache app shell, icons, JS, styles, worker and WASM. Exclude API responses and card data from CacheStorage.
- Updates wait for an explicit reload; show readiness only after service-worker setup.
- Request persistent storage, provide JSON export/import, and explain first-visit and iOS eviction limits.

## 6. Sharing and backups

- Versioned base64url JSON in URL fragment, not query string. Fragment data is not sent in HTTP requests.
- Validate size, schema, version and payload before displaying a shared card.
- Recipient explicitly imports a copy under a new ID; do not duplicate an existing format/value pair.
- Native share sheet when available; copy/selectable link fallback. Sharing a copy cannot be revoked.
- Versioned JSON backup with strict validation before an atomic import. Merge missing format/value pairs without overwriting cards.

## 7. Deployment

- Multistage Dockerfile, production-only runtime dependencies, non-root user, health check and SQLite volume.
- Compose binds to loopback for a host reverse proxy. Document same-network proxy alternative.
- Required public APP_ORIGIN, proxy-hop count and optional closed registration.
- Document SQLite backup/restore, updating the container and service worker, smoke checks, and developer commands.

## 8. Verification and acceptance

- TypeScript check and production build; dependency audit.
- API integration: authentication, isolation, origin rejection, schema rejection, idempotency, stale revisions, deletion and recovery/session revocation.
- Barcode tests: all supported formats, leading zeros, rotation, blur, reduced contrast, Unicode links, malformed links and rendered-output decoding.
- Chromium + iPhone-sized WebKit: create/open/edit/favorite/search/delete; offline reload + image decoding; reconnect and second-device sync; conflicts; link import/deduplication; backup import/export; sign-out cleanup; permission and input errors.
- Simulated live video validates capture/decode/track cleanup in Chromium. Physical camera focus remains a separate test.
- Axe accessibility checks and saved desktop/mobile screenshots.
- Verify production-only install and server health. Run actual Docker build/volume smoke test when a Docker engine is available; do not claim a container was tested without one.
- Physical iPhone acceptance: install to Home Screen, airplane-mode cold launch, first offline scan, camera permission/focus on real cards, screen lock/resume, and checkout-reader acceptance.
