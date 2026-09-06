# Verification record

Verified on 2026-09-06 in the development workspace, using Node 24.13.0 and Playwright 1.63.0. This record distinguishes executed checks from checks requiring physical devices or Docker.

## Executed checks

| Check                                                      | Result                                                                 |
| ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| TypeScript and production build                            | Passed                                                                 |
| API + barcode tests (`npm test`)                           | 20 passed                                                              |
| Chromium behavioral/accessibility tests                    | 10 passed                                                              |
| iPhone-sized WebKit behavioral/accessibility tests         | GS1-128 flow passed; full run: 8 passed, 1 failed, 1 skipped            |
| Clean production-only dependency install and runtime smoke | Passed                                                                 |
| Dependency audit                                           | 0 reported vulnerabilities                                             |
| Compose YAML syntax                                        | Parsed successfully; Docker runtime not available                      |
| Desktop/mobile visual inspection                           | Completed; screenshots saved below                                     |
| Axe: welcome, populated wallet, checkout                   | No violations in inspected states; welcome also in the browser suite   |
| Decode actual iPhone-sized checkout screenshots            | Both normal and enlarged displays decoded the expected synthetic value |

### Behavioral coverage

- Register, recovery-code display, login, account isolation, and sign-out clearing local data.
- One-tap card opening, readable barcode, favorites, search, edits and deletion.
- Reload after offline setup; saved cards remain usable.
- Add a card and first-use screenshot scanning while offline, reload again, then synchronize to a second browser context.
- Simultaneous offline/online edits retain the server version and a named local conflict copy.
- Lost acknowledgement after server commit retries without duplicating cards.
- Share preview/import, duplicate detection, backup download and merge import.
- Invalid EAN checksums, camera denial, invalid image files, malformed links, invalid backups, and choosing between multiple codes in one screenshot.
- Synthetic camera frames decode in Chromium and media tracks stop after acceptance.

### API and barcode coverage

- Password authentication, account-scoped reads, rejection of a mismatched account ID, unauthenticated calls and foreign origins.
- Idempotent operation IDs, revision conflicts and deletion tombstones.
- Recovery rotates the one-use code and invalidates old sessions.
- All 14 supported formats decode from independent BWIPP fixtures.
- The SVG produced by Pocket is rasterized and decoded back to the same normalized value.
- Rotation, mild blur, reduced contrast, leading zeros, Unicode links, malformed links, GS1-128 round trips, and rejection of unsupported structured data.

## WebKit test environment

The host lacked several WebKit libraries and passwordless system package installation. Required Ubuntu libraries were downloaded and extracted under `/tmp/pocket-browser-deps`; the downloaded WebKit wrapper was adjusted to preserve that library path. The browser itself launched and executed the tests. No host packages were installed.

On this machine, WebKit's `context.setOffline(true)` causes reload to fail with “WebKit encountered an internal error,” even with an activated service worker and cached HTML. Rather than ignoring a failed reload, the test-only proxy makes the entire origin unreachable while leaving the browser's service-worker machinery operational. The test passes reloads and first-use image decoding with that origin unreachable. Chromium uses actual Playwright offline emulation. This is evidence for cache independence, not proof of behavior on every iOS version.

The current Chromium run passed all 10 tests. The new GS1-128 flow also passed in WebKit. The complete WebKit run had 8 passes and one intentional simulated-camera skip; its camera-denial assertion failed because the alert remained empty after the mocked permission rejection. That failure is outside the GS1 data path and is recorded rather than treated as a passing check.

The WebKit synthetic-video test is skipped because this Linux runtime lacks the canvas capture API used to supply fake camera frames. WebKit's photo decoder, permission-error handling and offline scanner assets are tested. Physical iPhone focus and camera behavior are still unverified.

Normal Linux/macOS CI with installed Playwright dependencies can use `npm run test:e2e`. This workspace used:

```sh
LD_LIBRARY_PATH=/tmp/pocket-browser-deps/root/usr/lib/x86_64-linux-gnu \
PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm run test:e2e
```

The environment flag bypassed a host-library preflight check, not test assertions. The test-only proxy and its controls are excluded from the runtime image because the Dockerfile copies only server, shared code and built assets.

## Build and runtime observations

Main JS is approximately 718 kB uncompressed / 219 kB gzip; scanner worker is 37 kB; WASM is approximately 1.09 MB / 464 kB gzip. The scanner runs in a worker and its assets are precached. The Vite size advisory for the main chunk remains; this is an optimization opportunity, not a failed build. Barcode encoders were reduced to the 14 used formats instead of importing the entire encoder catalog.

`npm run test:production` copies only runtime files to a temporary directory, installs with `npm ci --omit=dev`, starts the production server, checks health/app/service-worker/manifest routes and registers an account. It passes. The application uses Node's currently experimental `node:sqlite` API on the documented Node 24 runtime.

## Screenshots

All card numbers in these images are synthetic.

- [Desktop welcome](screenshots/welcome-desktop.png)
- [Desktop wallet](screenshots/wallet-desktop.png)
- [iPhone-width wallet](screenshots/wallet-iphone.png)
- [Checkout display](screenshots/checkout-iphone.png)
- [Enlarged checkout display](screenshots/checkout-expanded-iphone.png)

## Not executed here

**Actual Docker build and container/volume restart:** there is no Docker, Podman or equivalent container engine installed. The Dockerfile and Compose configuration are supplied, YAML syntax is valid, and production-only runtime behavior is checked. The container build, health check and named-volume persistence must still be exercised on a Docker host.

**Physical iPhone and retail readers:** no iPhone camera, real membership cards or checkout hardware were available. WebKit emulation does not verify camera focus, Home Screen storage behavior or merchant acceptance.

### Physical acceptance checklist

1. On the target iPhone, open the HTTPS domain in Safari and create/sign into an account. Save the recovery code.
2. Add real representative Czech/European cards. Compare the scanned format/value against the source, including leading zeros.
3. Scan a card with each camera choice if automatic focus is poor. Check permission denial/retry, torch where offered, close, lock/unlock and return to the app.
4. Install to Home Screen, open that icon and wait for offline readiness.
5. Enable airplane mode, fully close and reopen Pocket, open a card, import a screenshot, edit a name and favorite a card.
6. Reconnect and open the same account on another device; confirm changes and deletions arrive. Edit one card differently offline on both devices to inspect conflict copies.
7. At checkout, try normal and enlarged displays with appropriate screen brightness. Verify at least Code 128, EAN and a matrix-code membership where available.
8. Share a card to another phone and import it into a different account. Confirm future edits are independent.
9. Export and restore a backup. Test password recovery with the saved code before relying on the deployment.

### Docker acceptance checklist

1. Set the real `APP_ORIGIN`, then run `docker compose config --quiet` and `docker compose up -d --build`.
2. Verify container health and HTTPS `/api/health` through the reverse proxy.
3. Register and save a card. Restart/recreate the container and confirm the card still exists after login on a fresh browser.
4. Back up the volume and verify restore on a separate test instance.
5. Rebuild after a small UI change and verify the PWA update prompt and retained local cards.
