import loaderUrl from "@mediapipe/tasks-vision/vision_wasm_module_internal.js?url";
import wasmUrl from "@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url";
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
        loaderUrl,
        wasmUrl,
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
