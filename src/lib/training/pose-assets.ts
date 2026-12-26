// Everything the tracker downloads is served by FitStake itself, never a third party.
import loaderUrl from "@mediapipe/tasks-vision/vision_wasm_module_internal.js?url";
import engine from "@/assets/pose-engine.asset.json";
import model from "@/assets/pose-landmarker-lite.asset.json";

export const modelAsset = { url: model.url, size: model.size };
export const LOADER_URL = loaderUrl;
// The pinned package's engine binary, loaded by URL: importing it would put it in the server bundle.
export const WASM_URL = engine.url;
export const WASM_SIZE = engine.size;

/** Downloads a file while reporting the bytes received so far. */
export async function download(url: string, onBytes: (received: number) => void) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error("The tracking files could not be loaded.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onBytes(received);
  }
  const bytes = new Uint8Array(received);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  return bytes;
}
