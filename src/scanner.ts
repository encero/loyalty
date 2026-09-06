import type { ReadResult } from "zxing-wasm/reader";
import { formats, type Format, valueError } from "../shared/card";
import { barcodeSvg } from "./barcode";
let worker: Worker | undefined;
let counter = 0;
const requests = new Map<
  number,
  {
    resolve: (results: ReadResult[]) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }
>();
export function decode(image: ImageData): Promise<ReadResult[]> {
  if (!worker) {
    worker = new Worker(new URL("./scanner.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (e) => {
      const pending = requests.get(e.data.id);
      if (!pending) return;
      clearTimeout(pending.timer);
      requests.delete(e.data.id);
      if (e.data.error) pending.reject(new Error(e.data.error));
      else pending.resolve(e.data.results);
    };
    worker.onerror = () => {
      for (const pending of requests.values()) {
        clearTimeout(pending.timer);
        pending.reject(
          new Error(
            "Scanner could not start. Connect once to download offline assets, then retry.",
          ),
        );
      }
      requests.clear();
      worker?.terminate();
      worker = undefined;
    };
  }
  return new Promise((resolve, reject) => {
    const id = ++counter;
    const timer = setTimeout(() => {
      requests.delete(id);
      reject(new Error("Scanning timed out. Try a smaller, clearer image."));
      worker?.terminate();
      worker = undefined;
    }, 20000);
    requests.set(id, { resolve, reject, timer });
    worker!.postMessage({ id, image }, [image.data.buffer]);
  });
}
export function normalizeResult(result: ReadResult): {
  value: string;
  format: Format;
} {
  const aliases: Record<string, string> = {
    Code39Std: "Code39",
    QRCodeModel2: "QRCode",
    AztecCode: "Aztec",
  };
  let format = (aliases[result.format] || result.format) as Format;
  if (result.contentType === "GS1") {
    if (format !== "Code128")
      throw new Error(
        `GS1 ${result.format} was detected, but Pocket cannot safely reproduce that format yet.`,
      );
    format = "GS1128";
  }
  if (!formats.includes(format))
    throw new Error(
      `${result.format} was detected, but Pocket cannot safely reproduce that format yet.`,
    );
  if (
    result.contentType !== "Text" &&
    result.contentType !== "GS1" &&
    result.contentType !== "ISO15434"
  )
    throw new Error(
      "This code contains binary data that Pocket cannot safely reproduce yet.",
    );
  if (result.contentType === "ISO15434")
    throw new Error("Structured ISO 15434 codes are not supported.");
  let value = result.text;
  if (format === "UPCE") {
    const extra = JSON.parse(result.extra || "{}");
    if (typeof extra.UPCE !== "string")
      throw new Error(
        "UPC-E compact data is missing; enter the eight-digit code manually.",
      );
    value = extra.UPCE;
  }
  if (format === "UPCA" && value.length === 13 && value.startsWith("0"))
    value = value.slice(1);
  const error = valueError(format, value);
  if (error) throw new Error(error);
  barcodeSvg({ format, value });
  return { value, format };
}
export async function imageFileData(file: File): Promise<ImageData> {
  if (file.size > 20 * 1024 * 1024)
    throw new Error("Choose an image smaller than 20 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (image.width * image.height > 50000000)
      throw new Error(
        "This image is too large. Crop it around the barcode first.",
      );
    const scale = Math.min(1, 2400 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch (e) {
    if (e instanceof Error && e.message.includes("large")) throw e;
    throw new Error(
      "This image could not be opened. Try a JPEG, PNG, or a screenshot.",
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
