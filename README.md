# Pocket

A small, self-hosted loyalty-card wallet. Built for quick checkout on iPhone, with accounts and offline use.

- One-tap barcode display, favorites, search and an enlarged checkout view.
- Camera scanning, photo/screenshot import and manual entry.
- 14 barcode formats; local ZXing-C++ WASM decoding, no photo uploads.
- Offline card viewing, creation, edits, favorites and deletion after initial setup.
- Accounts, automatic sync, conflict copies, recovery codes and JSON backups.
- Independent card copies shared as links, including offline link creation.
- Installable SPA/PWA; a single Docker container with persistent SQLite storage.

![Pocket wallet](docs/screenshots/wallet-desktop.png)

## Deploy with Docker

Requires Docker Engine + Compose and an existing HTTPS reverse proxy.

```sh
cp .env.example .env
# Edit APP_ORIGIN to your public URL, for example https://cards.example.com
# Use the origin only: no path or trailing slash.
docker compose up -d --build
```

Proxy the **entire origin**, including `/api`, `/assets`, `/sw.js` and `/manifest.webmanifest`, to `http://127.0.0.1:3001`. Keep the deployment at the domain root. `APP_ORIGIN` must exactly match the URL the browser uses. Do not cache `/api/*`, and preserve the application's cache/security headers.

The default Compose port binds to loopback. If your reverse proxy is another container, put both on its shared Docker network, remove `ports`, and route to `http://pocket:3001`. Do not use the proxy container's own `127.0.0.1` to reach Pocket.

Example Nginx location inside your existing TLS server:

```nginx
location / {
    proxy_pass http://127.0.0.1:3001;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
    client_max_body_size 1m;
}
```

Images and backups are decoded/imported locally; they are not uploaded as image files. API changes are sent as JSON.

Check the deployment:

```sh
docker compose ps
curl --fail http://127.0.0.1:3001/api/health
curl --fail https://cards.example.com/api/health
```

Then register in the browser and save your recovery code. Set `ALLOW_REGISTRATION=false` in `.env` after everyone who needs an account has registered, and rerun `docker compose up -d`.

### Configuration

| Variable             | Purpose                                           | Default               |
| -------------------- | ------------------------------------------------- | --------------------- |
| `APP_ORIGIN`         | Exact public HTTPS origin; required in production | none in production    |
| `PORT` in `.env`     | Host loopback port mapped by Compose              | `3001`                |
| `TRUST_PROXY`        | Number of trusted proxy hops; match your topology | `1` in Compose        |
| `ALLOW_REGISTRATION` | Set `false` to disable new accounts               | `true`                |
| `DB_PATH`            | SQLite file inside the container                  | `/data/pocket.sqlite` |
| `COOKIE_SECURE`      | Secure cookies; keep enabled for deployment       | enabled in production |

`COOKIE_SECURE=false` is only for direct HTTP localhost testing. It is intentionally not exposed in the production Compose configuration. Trust only the real proxy; keep the backend port private.

The image runs as the non-root `node` user. SQLite, its WAL files and operation receipts live in the `pocket-data` named volume. Use one application instance with that volume, not multiple replicas or a network filesystem. This design targets personal/household use, not large public multi-tenant service operation.

### Update

```sh
git pull
docker compose up -d --build
```

An open app announces an available update. Finish any form, then use **Reload to update**. Saved cards and pending mutations stay in IndexedDB. Updates do not force a reload while you are entering a card.

### Server backup and restore

Stop the app briefly so the database and WAL are consistent, then archive the data directory:

```sh
docker compose stop pocket
docker compose run --rm --no-deps --entrypoint tar pocket -C /data -czf - . > pocket-data.tgz
docker compose start pocket
```

To restore a backup **over the current database**, stop the app and restore the archive. This intentionally replaces server data; keep a current backup first.

```sh
docker compose stop pocket
docker compose run --rm --no-deps --entrypoint sh pocket -c 'rm -f /data/pocket.sqlite /data/pocket.sqlite-wal /data/pocket.sqlite-shm'
docker compose run --rm --no-deps -T --entrypoint tar pocket -C /data -xzf - < pocket-data.tgz
docker compose start pocket
```

After restoring an older server backup, export any device-only cards before clearing local data and signing in again. Restore can rewind server revisions, so treat it as recovery, not ordinary synchronization. Per-user JSON export in Settings is also available and merges missing cards on import.

## iPhone setup

1. Open the HTTPS URL in Safari, register/sign in, and add cards.
2. Safari **Share → Add to Home Screen**.
3. Open the installed Pocket icon. Sign in if the installed app has a separate session.
4. Wait for **Available offline**.
5. Try airplane mode: close/reopen Pocket and open a saved card.

Target: modern Safari/iOS 17+; automated WebKit testing is not physical iPhone certification. First visit and sign-in require internet. Viewing and editing saved cards does not require an active server session. Expired sessions prompt for sign-in when sync resumes; your local cards remain usable.

Sync runs when Pocket is open and connected, including on returning to the app and at 20-second intervals. iOS background sync is not required. Home Screen installation helps access and persistence, but browser/device storage can still be evicted. Keep a backup of cards that have not yet synced.

## Scanning

Supported: Code 128, GS1-128, EAN-13, EAN-8, UPC-A, UPC-E, Code 39, Code 93, ITF, Codabar, QR, Data Matrix, Aztec and PDF417.

The camera confirms the same code twice before accepting it. Keep the entire code and its white margins visible; move a little farther away if the rear camera will not focus. Use the camera selector when an iPhone's automatic lens choice is unhelpful. Torch is shown only where supported. A screenshot often works better than photographing a screen.

Scans retain their detected format. For manual entry, use the original format and exact value, including leading zeros. GS1-128 values use parenthesized application identifiers, such as `(91)634004…`; Pocket preserves that identifier even when only the following digits are printed as the loyalty number. Other GS1 formats, binary/structured data and unimplemented variants are rejected rather than rendered incorrectly. Rotating codes, coupons, points and official-store-app benefits are outside a static card wallet's capabilities.

See [scanning research and discovered integration traps](docs/SCANNING_RESEARCH.md). No actual customer cards were supplied; retailer examples in screenshots are synthetic and do not imply verified merchant acceptance.

## Sharing and account privacy

A shared URL contains a versioned card copy in its fragment (`#import=…`). The fragment is not sent to the web server. Anyone who receives the complete link can import the card; links are not encrypted or revocable. Notes are part of the shared copy. First-time recipients need a connection to load Pocket and sign in.

Passwords are salted and hashed; sessions use HttpOnly cookies. Card data is private to its account through API authorization, but is not end-to-end encrypted: the server operator and someone with access to the device's browser storage can read it. Sign-out clears the account's local data and requires pending mutations to be synced first. Recovery uses the code saved on registration; there is no SMTP or email verification service to configure.

## Development

Node 24 is required (`node:sqlite`).

```sh
npm ci
npm run server   # API on port 3001
# Another terminal:
npm run dev      # Vite on port 5173, with /api proxied to 3001
```

Use `http://localhost:5173`. Camera testing on a physical phone requires an HTTPS development origin and a matching `APP_ORIGIN`. Service-worker/offline testing uses the production build, not Vite's development server.

```sh
npm run build
APP_ORIGIN=http://localhost:3001 COOKIE_SECURE=false NODE_ENV=production npm start
```

## Tests

```sh
npm run typecheck
npm test
npm run build
npx playwright install --with-deps chromium webkit
npm run test:e2e
```

Browser tests start their own production API and test-only outage proxy on ports 4173 and 4175. Those test-control endpoints are not part of the production server or runtime image. Chromium tests browser offline emulation; WebKit tests an unreachable origin because its offline emulation can reject navigation before service-worker dispatch. The same flow checks offline reloads, local image decoding, queued changes and reconnect synchronization.

`npm test` uses port 4189 and a temporary database. Browser reports and traces are in `playwright-report/` and `test-results/`. See [verification record and physical-device checklist](docs/VERIFICATION.md) and [detailed implementation plan](docs/IMPLEMENTATION_PLAN.md).
