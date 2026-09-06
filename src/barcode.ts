import {
  code128,
  gs1_128,
  ean13,
  ean8,
  upca,
  upce,
  code39,
  code93ext,
  interleaved2of5,
  rationalizedCodabar,
  qrcode,
  datamatrix,
  azteccode,
  pdf417,
  drawingSVG,
} from "bwip-js/browser";
import { barcodeTypes, valueError, type Card } from "../shared/card";
const encoders = {
  Code128: code128,
  GS1128: gs1_128,
  EAN13: ean13,
  EAN8: ean8,
  UPCA: upca,
  UPCE: upce,
  Code39: code39,
  Code93: code93ext,
  ITF: interleaved2of5,
  Codabar: rationalizedCodabar,
  QRCode: qrcode,
  DataMatrix: datamatrix,
  Aztec: azteccode,
  PDF417: pdf417,
};
export function barcodeSvg(card: Pick<Card, "format" | "value">) {
  const error = valueError(card.format, card.value);
  if (error) throw new Error(error);
  return encoders[card.format](
    {
      bcid: barcodeTypes[card.format],
      text: card.value,
      scale: 3,
      ...(card.format === "Code93" ? { includecheck: true } : {}),
      ...(["QRCode", "DataMatrix", "Aztec"].includes(card.format)
        ? {}
        : { height: 20 }),
      padding: 12,
      includetext: false,
      backgroundcolor: "FFFFFF",
      barcolor: "000000",
    },
    drawingSVG(),
  ).replace(
    "<svg ",
    `<svg aria-hidden="true" ${["QRCode", "DataMatrix", "Aztec", "PDF417"].includes(card.format) ? "" : 'preserveAspectRatio="none" '}`,
  );
}
