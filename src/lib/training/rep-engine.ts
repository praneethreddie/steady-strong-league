import { exerciseConfigs, readExercise, type ExerciseKey, type Side } from "./exercises";
import type { PoseFrame } from "./geometry";

/** Faster than this, start to start, is noise rather than a repetition. */
export const MIN_REP_MS = 600;
/** Tracking lost for longer than this abandons the repetition in progress. */
export const LOST_RESET_MS = 500;
/** Both arms finishing this close together are one curl, not two. */
const TOGETHER_MS = 500;

export type Phase = "waiting" | "ready" | "moving" | "target" | "returning";

export type Counts = { total: number; left: number; right: number };

export type RepEvent =
  { type: "rep"; side?: Side } | { type: "incomplete"; hint: string } | { type: "too-fast" };

export type EngineOutput = {
  tracking: boolean;
  advice: string | null;
  phase: Phase;
  counts: Counts;
  events: RepEvent[];
};

type Track = {
  phase: Phase;
  startedAt: number;
  lowest: number;
  atTarget: number;
  side?: Side | undefined;
};

const fresh = (): Track => ({ phase: "waiting", startedAt: 0, lowest: 180, atTarget: 0 });

/** Deterministic repetition counter for one exercise. Feed it every pose frame in order. */
export function createRepEngine(key: ExerciseKey) {
  const config = exerciseConfigs[key];
  let restAngle = config.restAngle;
  const tracks = new Map<string, Track>();
  const counts: Counts = { total: 0, left: 0, right: 0 };
  let lostSince: number | null = null;
  let lastTime: number | null = null;
  let lastRep: { side: Side; time: number } | null = null;

  const restart = () => {
    tracks.clear();
    lostSince = null;
    lastTime = null;
    lastRep = null;
  };

  const count = (side: Side | undefined, time: number) => {
    if (side) counts[side] += 1;
    const pair =
      key === "curl" &&
      side &&
      lastRep &&
      lastRep.side !== side &&
      time - lastRep.time <= TOGETHER_MS;
    if (pair) {
      lastRep = null;
      return false;
    }
    counts.total += 1;
    if (side) lastRep = { side, time };
    return true;
  };

  return {
    /** Forget the movement in progress but keep the count (pause, camera switch). */
    restart,
    /** Use the member's own relaxed angle as the start position. */
    calibrate(angle: number) {
      restAngle = Math.min(config.restAngle, Math.max(config.restFloor, angle - 8));
    },
    update(frame: PoseFrame): EngineOutput {
      const events: RepEvent[] = [];
      if (lastTime !== null && frame.time - lastTime > 1000) tracks.clear();
      lastTime = frame.time;

      const locked = tracks.get("body");
      const reading = readExercise(
        key,
        frame,
        locked && locked.phase !== "waiting" && locked.phase !== "ready" && key !== "lunge"
          ? locked.side
          : undefined,
      );
      if (!reading.ok) {
        lostSince ??= frame.time;
        if (frame.time - lostSince >= LOST_RESET_MS) tracks.clear();
        return {
          tracking: false,
          advice: reading.advice,
          phase: "waiting",
          counts: { ...counts },
          events,
        };
      }
      if (lostSince !== null && frame.time - lostSince >= LOST_RESET_MS) tracks.clear();
      lostSince = null;

      let phase: Phase = "waiting";
      for (const limb of reading.tracks) {
        const track = tracks.get(limb.id) ?? fresh();
        tracks.set(limb.id, track);
        const { angle } = limb;

        if (track.phase === "waiting") {
          if (angle >= restAngle) track.phase = "ready";
        } else if (track.phase === "ready") {
          track.side = limb.side;
          if (angle < config.leaveAngle) {
            Object.assign(track, {
              phase: "moving",
              startedAt: frame.time,
              lowest: angle,
              atTarget: 0,
            });
          }
        } else {
          track.lowest = Math.min(track.lowest, angle);
          if (track.phase === "moving") {
            const deep = angle <= config.targetAngle && limb.stanceOk;
            // Two frames in a row, so a single jumpy frame cannot complete the range.
            track.atTarget = deep ? track.atTarget + 1 : 0;
            if (track.atTarget >= 2) {
              track.phase = "target";
              if (limb.side) track.side = limb.side;
            }
          } else if (track.phase === "target" && angle > config.targetAngle + 15) {
            track.phase = "returning";
          }
          if (angle >= restAngle) {
            if (track.phase === "target" || track.phase === "returning") {
              if (frame.time - track.startedAt < MIN_REP_MS) events.push({ type: "too-fast" });
              else if (count(track.side, frame.time))
                events.push(track.side ? { type: "rep", side: track.side } : { type: "rep" });
            } else if (track.lowest <= (config.leaveAngle + config.targetAngle) / 2) {
              // A real attempt that stopped short; small wobbles are ignored.
              events.push({ type: "incomplete", hint: config.shortHint });
            }
            track.phase = "ready";
          }
        }
        if (phase === "waiting" || track.phase !== "ready") phase = track.phase;
      }
      return { tracking: true, advice: null, phase, counts: { ...counts }, events };
    },
  };
}

export type RepEngine = ReturnType<typeof createRepEngine>;
