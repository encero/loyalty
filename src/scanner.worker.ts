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
      // HRI preserves GS1 application identifiers as `(AI)value`, which is
      // the input form the GS1-aware encoder needs to reproduce FNC1 data.
      textMode: "HRI",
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
