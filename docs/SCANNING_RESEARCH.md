# Barcode scanning research and integration findings

Research date: 2026-09-06. Package behavior was also checked against the installed, lockfile-pinned versions: zxing-wasm 3.1.3 and bwip-js 4.11.4. Repository documentation can drift; the installed types and tests are the implementation reference.

## Candidate comparison

| Candidate                    | Relevant strengths                                                                                  | Limitations for Pocket                                                                                               | Decision                                          |
| ---------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Native BarcodeDetector       | Browser-managed decoding                                                                            | Limited availability; cannot be the sole Safari/iPhone implementation                                                | Do not depend on it                               |
| html5-qrcode                 | Camera/file UI, multi-format support                                                                | A convenient wrapper does not establish decode/reproduction fidelity; would duplicate Pocket's lifecycle/UI          | Not selected                                      |
| Quagga2                      | Strong focus on locating linear barcodes, camera controls                                           | Its core scope is 1D; QR and other matrix cards require additional integration                                       | Not sufficient alone                              |
| zxing-js/browser             | Broad browser integration and familiar API                                                          | JS port with a different implementation/maintenance history; no reason to choose it solely from search popularity    | Not selected                                      |
| ZXing-C++ through zxing-wasm | Broad 1D/2D coverage, ImageData inputs, rotation/inversion/downscale options; local WASM deployment | Requires worker/lifecycle integration and format normalization; still needs real camera validation                   | Selected                                          |
| Commercial scanning SDKs     | Potentially stronger autofocus/difficult-image handling and vendor support                          | Licensing/deployment constraints and cost; unnecessary before measuring the open-source implementation on real cards | Future fallback if device testing identifies gaps |

Primary references: [BarcodeDetector availability (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/BarcodeDetector), [html5-qrcode](https://github.com/mebjas/html5-qrcode), [Quagga2](https://github.com/ericblade/quagga2), [zxing-js/browser](https://github.com/zxing-js/browser), [ZXing-C++](https://github.com/zxing-cpp/zxing-cpp), [zxing-wasm](https://github.com/Sec-ant/zxing-wasm), [ReaderOptions](https://sec-ant.github.io/zxing-wasm/docs/interfaces/full.ReaderOptions.html).

## What the implemented tests uncovered

1. **UPC-E is not simply `result.text`.** In the installed ZXing version, text is an expanded 13-digit value while `extra.UPCE` contains the compact eight-digit code. Pocket uses the compact value when rendering UPC-E. Missing metadata is an error rather than an invitation to guess.
2. **UPC-A can be reported as EAN-13 with a leading zero.** That representation has equivalent bar patterns. The stored format/value remain the decoder's EAN-13 representation. Explicit UPC-A results normalize a 13-digit leading-zero representation to twelve digits.
3. **Code 93 checksums need explicit encoding configuration.** BWIPP's Code 93 encoder defaults can produce a code without the checksums ZXing expects. Pocket uses `code93ext` with `includecheck: true`; the actual output is decoded in tests.
4. **Undefined encoder options are not harmless.** Passing `height: undefined` caused matrix encoding to fail. Pocket omits that option for matrix formats.
5. **A format list is not a fidelity test.** Tests generate fixtures with BWIPP, decode with ZXing, render with Pocket, and decode the actual SVG after rasterization. This is still controlled-fixture evidence, not a real-world recognition-rate benchmark.
6. **CDN defaults break offline scanning.** Pocket imports the WASM asset through Vite, overrides ZXing's resolver, and precaches that asset together with the worker. A browser test first opens the scanner after going offline.

Encoder references: [bwip-js](https://github.com/metafloor/bwip-js), [BWIPP Code 93](https://github.com/bwipp/postscriptbarcode/wiki/Code-93), [ZXing read result metadata](https://sec-ant.github.io/zxing-wasm/docs/interfaces/full.ReadResult.html).

## Coverage and boundaries

Supported: Code 128, GS1-128, EAN-13, EAN-8, UPC-A, UPC-E, Code 39, Code 93, ITF, Codabar, QR, Data Matrix, Aztec and PDF417. Plain-text codes plus GS1-128 element strings are supported. Other GS1 formats, binary, ISO 15434, unknown encodings, Micro QR, DataBar and other unimplemented variants are rejected rather than converted silently. Scanned codes are never opened as URLs automatically.

For Czech/European cards, accepting both linear and matrix symbols is more useful than hard-coding a guessed format for a retailer. Tesco, dm, IKEA, BILLA and Kaufland are useful manual-test candidates, but membership program versions and countries can differ. **No real retailer cards were supplied, and no retailer acceptance is claimed.** Documentation screenshots contain synthetic card numbers.

Static copies cannot refresh rotating/short-lived barcodes, activate coupons, manage points, or reproduce a store app's authentication. A merchant may require its official app for those functions. Very dense codes may exceed a phone screen's usable scanning resolution; enlarged display helps but cannot recover missing source information.

## iPhone capture and offline behavior

Camera acquisition uses a user action, rear-facing preference, `playsInline`, bounded resolution, and optional camera selection. Two matching frames reduce unstable reads. Every stream is stopped when done or hidden. Torch and wake lock are feature-detected; brightness cannot be forced from a normal webpage.

Images stay on-device. JPEG/PNG/screenshots are the reliable import path; unsupported HEIC decoding produces an actionable error. Large images are bounded to protect mobile memory.

HTTPS is required for camera/service-worker deployment. First load and authentication need network access. Offline assets are cached locally, and IndexedDB holds cards and mutations. Home Screen installation and persistent-storage requests help, but storage eviction remains possible. Sync executes when the app is open and connected.

References: [getUserMedia secure-context requirements](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia), [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/).
