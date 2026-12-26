import { exerciseConfigs, framingAdvice, readExercise, type ExerciseKey } from "./exercises";
import type { PoseFrame } from "./geometry";

/** How long the start position must be held before the countdown. */
export const HOLD_MS = 1200;
/** Average brightness (0–255) below which tracking is unreliable. */
export const MIN_BRIGHTNESS = 45;

export type SetupStatus = {
  inView: boolean;
  lit: boolean;
  inPosition: boolean;
  advice: string;
  /** Set once everything has held long enough: the member's own start angle. */
  restAngle: number | null;
};

export function createSetupCheck(key: ExerciseKey) {
  const config = exerciseConfigs[key];
  let since: number | null = null;
  let angles: number[] = [];
  return (frame: PoseFrame, brightness: number): SetupStatus => {
    const reading = readExercise(key, frame);
    const framing = framingAdvice(frame);
    const inView = reading.ok && !framing;
    const lit = brightness >= MIN_BRIGHTNESS;
    const angle = reading.ok ? Math.max(...reading.tracks.map((t) => t.angle)) : 0;
    const inPosition = inView && angle >= config.restFloor;
    if (!inPosition || !lit) {
      since = null;
      angles = [];
      const advice = !lit
        ? "It is too dark. Turn on a light or face a window."
        : !reading.ok
          ? reading.advice
          : (framing ?? config.startPosition);
      return { inView, lit, inPosition, advice, restAngle: null };
    }
    since ??= frame.time;
    angles.push(angle);
    const held = frame.time - since >= HOLD_MS && angles.length >= 5;
    const sorted = [...angles].sort((a, b) => a - b);
    return {
      inView,
      lit,
      inPosition,
      advice: "Hold still…",
      restAngle: held ? (sorted[Math.floor(sorted.length / 2)] ?? config.restAngle) : null,
    };
  };
}
