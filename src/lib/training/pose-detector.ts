import { PoseLandmarker } from "@mediapipe/tasks-vision";
import { download, modelAsset, WASM_SIZE } from "./pose-assets";
import type { Landmark } from "./geometry";

export type Delegate = "GPU" | "CPU";
export type Pose = { image: Landmark[] };

/** Loads MediaPipe and returns a detector. Runs in the worker, or on the page as a fallback. */
export async function createDetector(options: {
  loaderUrl: string;
  wasmUrl: string;
  delegate: Delegate;
  canvas?: OffscreenCanvas;
  onProgress: (fraction: number) => void;
}) {
  const received = { wasm: 0, model: 0 };
  const report = () =>
    options.onProgress(
      Math.min(0.99, (received.wasm + received.model) / (WASM_SIZE + modelAsset.size)),
    );
  const [wasm, model] = await Promise.all([
    download(options.wasmUrl, (n) => {
      received.wasm = n;
      report();
    }),
    download(modelAsset.url, (n) => {
      received.model = n;
      report();
    }),
  ]);
  const wasmBlob = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
  try {
    const landmarker = await PoseLandmarker.createFromOptions(
      { wasmLoaderPath: options.loaderUrl, wasmBinaryPath: wasmBlob },
      {
        baseOptions: { modelAssetBuffer: model, delegate: options.delegate },
        ...(options.canvas ? { canvas: options.canvas } : {}),
        runningMode: "VIDEO",
        numPoses: 1,
      },
    );
    return {
      detect(source: TexImageSource, time: number): Pose {
        const result = landmarker.detectForVideo(source, time);
        const image = (result.landmarks[0] ?? []).map(({ x, y, z, visibility }) => ({
          x,
          y,
          z,
          visibility: visibility ?? 0,
        }));
        return { image };
      },
      close: () => landmarker.close(),
    };
  } finally {
    URL.revokeObjectURL(wasmBlob);
  }
}
