import type { Delegate, Pose } from "./pose-detector";
import type { FromWorker, ToWorker } from "./pose.worker";

export type PoseTracker = {
  /** Resolves with the pose in the current video picture. */
  detect: (video: HTMLVideoElement, time: number) => Promise<Pose>;
  close: () => void;
  mode: string;
};

const LOAD_TIMEOUT_MS = 90000;
const FRAME_TIMEOUT_MS = 8000;

/** Tracking in a background worker, so the screen stays responsive. */
function inWorker(delegate: Delegate, onProgress: (value: number) => void) {
  return new Promise<PoseTracker>((resolve, reject) => {
    const worker = new Worker(new URL("./pose.worker.ts", import.meta.url), { type: "module" });
    let waiting: { done: (pose: Pose) => void; fail: (error: Error) => void } | null = null;
    const broken = () => {
      clearTimeout(timer);
      const error = new Error("Pose tracking stopped working.");
      waiting?.fail(error);
      waiting = null;
      worker.terminate();
      reject(error);
    };
    const timer = setTimeout(broken, LOAD_TIMEOUT_MS);
    worker.onerror = broken;
    worker.onmessage = (event: MessageEvent<FromWorker>) => {
      const message = event.data;
      if (message.type === "progress") onProgress(message.value);
      else if (message.type === "failed") broken();
      else if (message.type === "pose") {
        waiting?.done(message.pose);
        waiting = null;
      } else {
        clearTimeout(timer);
        resolve({
          mode: `worker-${delegate}`,
          close: () => {
            waiting?.fail(new Error("Closed"));
            waiting = null;
            worker.terminate();
          },
          detect: async (video, time) => {
            const bitmap = await createImageBitmap(video);
            return new Promise<Pose>((done, fail) => {
              const slow = setTimeout(broken, FRAME_TIMEOUT_MS);
              waiting = {
                done: (pose) => {
                  clearTimeout(slow);
                  done(pose);
                },
                fail: (error) => {
                  clearTimeout(slow);
                  fail(error);
                },
              };
              const frame: ToWorker = { type: "frame", bitmap, time };
              worker.postMessage(frame, [bitmap]);
            });
          },
        });
      }
    };
    const init: ToWorker = { type: "init", delegate };
    worker.postMessage(init);
  });
}

async function onPage(onProgress: (value: number) => void): Promise<PoseTracker> {
  const [{ createDetector }, { LOADER_URL, WASM_URL }] = await Promise.all([
    import("./pose-detector"),
    import("./pose-assets"),
  ]);
  const loader = (await import(/* @vite-ignore */ LOADER_URL)) as { default: unknown };
  // The library cannot load a module loader on a page itself, so hand it over. Given no loader
  // path, it uses this one. Set each time, because the library clears it after use.
  (globalThis as { ModuleFactory?: unknown }).ModuleFactory = loader.default;
  const detector = await createDetector({
    loaderUrl: "",
    wasmUrl: WASM_URL,
    delegate: "CPU",
    onProgress,
  });
  return {
    mode: "page-CPU",
    close: detector.close,
    detect: async (video, time) => detector.detect(video, time),
  };
}

/** Graphics chip first, then processor, then (last resort) on the page itself. */
export async function startPoseTracker(onProgress: (value: number) => void) {
  if (typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined") {
    for (const delegate of ["GPU", "CPU"] as const) {
      try {
        return await inWorker(delegate, onProgress);
      } catch (error) {
        console.warn(`Pose tracking (${delegate}) unavailable`, error);
      }
    }
  }
  return onPage(onProgress);
}
