import { LOADER_URL, WASM_URL } from "./pose-assets";
import { createDetector, type Delegate } from "./pose-detector";

export type ToWorker =
  { type: "init"; delegate: Delegate } | { type: "frame"; bitmap: ImageBitmap; time: number };

export type FromWorker =
  | { type: "progress"; value: number }
  | { type: "ready" }
  | { type: "failed" }
  | { type: "pose"; pose: import("./pose-detector").Pose };

const send = (message: FromWorker) => self.postMessage(message);
let detector: Awaited<ReturnType<typeof createDetector>> | null = null;

self.onmessage = async (event: MessageEvent<ToWorker>) => {
  const message = event.data;
  try {
    if (message.type === "init") {
      detector = await createDetector({
        loaderUrl: LOADER_URL,
        wasmUrl: WASM_URL,
        delegate: message.delegate,
        canvas: new OffscreenCanvas(1, 1),
        onProgress: (value) => send({ type: "progress", value }),
      });
      // A GPU can load and still fail on the first picture, so try one before saying ready.
      detector.detect(new ImageData(64, 64), 1);
      send({ type: "ready" });
    } else {
      const pose = detector?.detect(message.bitmap, message.time);
      message.bitmap.close();
      if (pose) send({ type: "pose", pose });
    }
  } catch (error) {
    console.error("Pose tracking failed", error);
    send({ type: "failed" });
  }
};
