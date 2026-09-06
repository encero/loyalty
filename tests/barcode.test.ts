import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import bwipjs from "bwip-js/node";
import sharp, { type Sharp } from "sharp";
import { readBarcodes, prepareZXingModule } from "zxing-wasm/reader";
import {
  barcodeTypes,
  valueError,
  shareLink,
  parseShare,
  type Card,
  type Format,
} from "../shared/card.ts";
import { normalizeResult } from "../src/scanner.ts";
const wasm = readFileSync(
  "node_modules/zxing-wasm/dist/reader/zxing_reader.wasm",
);
prepareZXingModule({
  overrides: {
    wasmBinary: wasm.buffer.slice(
      wasm.byteOffset,
      wasm.byteOffset + wasm.byteLength,
    ),
  },
});
const fixtures: Partial<Record<Format, string>> = {
  Code128: "0012345678901234",
  GS1128: "(91)634004123456789012",
  EAN13: "8591234567893",
  EAN8: "96385074",
  UPCA: "012345678905",
  UPCE: "01234565",
  Code39: "POCKET-001",
  Code93: "POCKET-001",
  ITF: "001234567890",
  Codabar: "A123456A",
  QRCode: "https://example.com/card/00123",
  DataMatrix: "001234567890",
  Aztec: "001234567890",
  PDF417: "001234567890",
};
for (const [format, value] of Object.entries(fixtures))
  test(`independent encoder → decoder → reproducible ${format}`, async () => {
    const png = await bwipjs.toBuffer({
      bcid: barcodeTypes[format as Format],
      text: value,
      scale: 3,
      includecheck: format === "Code93",
      height: 20,
      padding: 20,
      backgroundcolor: "FFFFFF",
    });
    const { data, info } = await sharp(png)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const decoded = await readBarcodes(
      {
        data: new Uint8ClampedArray(data),
        width: info.width,
        height: info.height,
        colorSpace: "srgb",
      },
      { tryHarder: true, formats: ["All"] },
    );
    assert.ok(decoded.length, "Code must decode");
    const result = normalizeResult(decoded[0]);
    assert.equal(result.value, format === "UPCA" ? "0" + value : value);
    assert.equal(result.format, format === "UPCA" ? "EAN13" : format);
  });
test("rotated, blurred and low-contrast barcode", async () => {
  const png = await bwipjs.toBuffer({
    bcid: "code128",
    text: "001234567890",
    scale: 4,
    height: 24,
    padding: 25,
    backgroundcolor: "FFFFFF",
  });
  for (const transform of [
    (s: Sharp) => s.rotate(90),
    (s: Sharp) => s.blur(0.5),
    (s: Sharp) => s.linear(0.6, 70),
  ]) {
    const { data, info } = await transform(sharp(png))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const results = await readBarcodes(
      {
        data: new Uint8ClampedArray(data),
        width: info.width,
        height: info.height,
        colorSpace: "srgb",
      },
      { tryHarder: true, tryRotate: true },
    );
    assert.equal(results[0]?.text, "001234567890");
  }
});
test("share round trip, Unicode, invalid versions, limits, checksums", () => {
  const card: Card = {
    id: crypto.randomUUID(),
    name: "Žluťoučký 🛒",
    value: "0001234",
    format: "Code128",
    color: "sage",
    favorite: false,
    notes: "Příliš",
  };
  assert.deepEqual(
    parseShare(new URL(shareLink(card, "https://pocket.example")).hash),
    card,
  );
  assert.throws(() => parseShare("#import=not-a-card"));
  assert.throws(() => parseShare("#import=" + "a".repeat(16000)));
  assert.equal(valueError("EAN13", "8591234567893"), null);
  assert.ok(valueError("EAN13", "8591234567892"));
  assert.ok(valueError("ITF", "123"));
  assert.ok(valueError("Code39", "lowercase"));
});

test("regenerated SVG decodes to the same payload for every supported format", async () => {
  const { barcodeSvg } = await import("../src/barcode.ts");
  for (const [format, value] of Object.entries(fixtures)) {
    const { data, info } = await sharp(
      Buffer.from(barcodeSvg({ format: format as Format, value })),
    )
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const decoded = await readBarcodes(
      {
        data: new Uint8ClampedArray(data),
        width: info.width,
        height: info.height,
        colorSpace: "srgb",
      },
      { tryHarder: true },
    );
    assert.ok(decoded.length, `${format} output must decode`);
    assert.equal(
      normalizeResult(decoded[0]).value,
      format === "UPCA" ? "0" + value : value,
      format,
    );
  }
});

test("GS1-128 is retained as GS1 and round-trips with its FNC1", async () => {
  const png = await bwipjs.toBuffer({
    bcid: "gs1-128",
    text: "(91)634004123456789012",
    scale: 3,
    height: 20,
    padding: 20,
    backgroundcolor: "FFFFFF",
  });
  const { data, info } = await sharp(png)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const results = await readBarcodes({
    data: new Uint8ClampedArray(data),
    width: info.width,
    height: info.height,
    colorSpace: "srgb",
  });
  assert.ok(results.length);
  assert.deepEqual(normalizeResult(results[0]), {
    format: "GS1128",
    value: "(91)634004123456789012",
  });
});

test("GS1-128 preserves separators between variable-length fields", async () => {
  const value = "(01)09501101530003(10)LOT123(21)SERIAL456";
  const { barcodeSvg } = await import("../src/barcode.ts");
  const { data, info } = await sharp(
    Buffer.from(barcodeSvg({ format: "GS1128", value })),
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const results = await readBarcodes({
    data: new Uint8ClampedArray(data),
    width: info.width,
    height: info.height,
    colorSpace: "srgb",
  });
  assert.deepEqual(normalizeResult(results[0]), {
    format: "GS1128",
    value,
  });
});
