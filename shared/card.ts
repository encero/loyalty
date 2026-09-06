import { z } from "zod";
export const formats = [
  "Code128",
  "GS1128",
  "EAN13",
  "EAN8",
  "UPCA",
  "UPCE",
  "Code39",
  "Code93",
  "ITF",
  "Codabar",
  "QRCode",
  "DataMatrix",
  "Aztec",
  "PDF417",
] as const;
export type Format = (typeof formats)[number];
export const colors = [
  "sage",
  "peach",
  "lavender",
  "sky",
  "sand",
  "rose",
] as const;
export const cardSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(80),
    value: z.string().min(1).max(2048),
    format: z.enum(formats),
    color: z.enum(colors),
    favorite: z.boolean(),
    notes: z.string().max(500),
  })
  .strict();
export type Card = z.infer<typeof cardSchema>;
export type RecordData = {
  id: string;
  card: Card;
  rev: number;
  deleted: boolean;
};
export type Change = RecordData & { opId: string; baseRev: number };
export const formatLabels: Record<Format, string> = {
  Code128: "Code 128",
  GS1128: "GS1-128",
  EAN13: "EAN-13",
  EAN8: "EAN-8",
  UPCA: "UPC-A",
  UPCE: "UPC-E",
  Code39: "Code 39",
  Code93: "Code 93",
  ITF: "ITF",
  Codabar: "Codabar",
  QRCode: "QR code",
  DataMatrix: "Data Matrix",
  Aztec: "Aztec",
  PDF417: "PDF417",
};
export const barcodeTypes: Record<Format, string> = {
  Code128: "code128",
  GS1128: "gs1-128",
  EAN13: "ean13",
  EAN8: "ean8",
  UPCA: "upca",
  UPCE: "upce",
  Code39: "code39",
  Code93: "code93ext",
  ITF: "interleaved2of5",
  Codabar: "rationalizedCodabar",
  QRCode: "qrcode",
  DataMatrix: "datamatrix",
  Aztec: "azteccode",
  PDF417: "pdf417",
};
export function valueError(format: Format, value: string): string | null {
  if (!value || value.length > 2048)
    return "Enter a code between 1 and 2,048 characters.";
  const lengths: Partial<Record<Format, number>> = {
    EAN13: 13,
    EAN8: 8,
    UPCA: 12,
    UPCE: 8,
  };
  if (lengths[format] && !new RegExp(`^\\d{${lengths[format]}}$`).test(value))
    return `${formatLabels[format]} needs exactly ${lengths[format]} digits, including the check digit.`;
  if (["EAN13", "EAN8", "UPCA"].includes(format)) {
    const digits = value.split("").map(Number);
    const check = digits.pop();
    let sum = 0;
    digits.reverse().forEach((d, i) => (sum += d * (i % 2 === 0 ? 3 : 1)));
    if ((10 - (sum % 10)) % 10 !== check)
      return "The check digit is invalid. Check the card number.";
  }
  if (format === "ITF" && (!/^\d+$/.test(value) || value.length % 2))
    return "ITF requires an even number of digits.";
  if (format === "Code39" && !/^[A-Z0-9 .\-$/+%]+$/.test(value))
    return "Code 39 accepts uppercase letters, digits, spaces and - . $ / + %.";
  if (["Code128", "Code93"].includes(format) && /[^\x20-\x7e]/.test(value))
    return "Use printable ASCII characters for this format.";
  if (format === "GS1128") {
    if (/[^\x20-\x7e]/.test(value))
      return "Use printable ASCII characters for GS1-128.";
    if (!/^\(\d{2,4}\).+/.test(value))
      return "GS1-128 data must use application identifiers, for example (91) followed by the loyalty number.";
  }
  if (format === "Codabar" && !/^[A-D][0-9\-$:/.+]+[A-D]$/.test(value))
    return "Codabar must include its A–D start and end characters.";
  return null;
}
export function shareLink(card: Card, origin: string): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, card }));
  return `${origin}/#import=${btoa(
    Array.from(bytes, (b) => String.fromCharCode(b)).join(""),
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")}`;
}
export function parseShare(hash: string): Card {
  if (hash.length > 16000 || !hash.startsWith("#import="))
    throw new Error("This card link is invalid.");
  const data = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(
        atob(hash.slice(8).replace(/-/g, "+").replace(/_/g, "/")),
        (c) => c.charCodeAt(0),
      ),
    ),
  );
  if (data.v !== 1) throw new Error("Unsupported link version.");
  const card = cardSchema.parse(data.card);
  const error = valueError(card.format, card.value);
  if (error) throw new Error(error);
  return card;
}
