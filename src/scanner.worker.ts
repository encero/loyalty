import { readBarcodes, prepareZXingModule } from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith(".wasm") ? wasmUrl : prefix + path,
  },
});
self.onmessage = async (
  event: MessageEvent<{ id: number; image: ImageData }>,
) => {
  const { id, image } = event.data;
  try {
    const results = await readBarcodes(image, {
      tryHarder: true,
      tryRotate: true,
      tryInvert: true,
      tryDownscale: true,
      maxNumberOfSymbols: 8,
      textMode: "Plain",
      returnErrors: false,
    });
    self.postMessage({ id, results });
  } catch {
    self.postMessage({
      id,
      error: "Could not decode this image. Try a sharper photo.",
    });
  }
};
