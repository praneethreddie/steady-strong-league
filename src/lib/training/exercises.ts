import { jointAngle, tiltFromVertical, type Landmark, type PoseFrame } from "./geometry";

export type ExerciseKey = "squat" | "pushup" | "lunge" | "curl";
export type Side = "left" | "right";

export type ExerciseConfig = {
  key: ExerciseKey;
  name: string;
  view: string;
  placement: string;
  startPosition: string;
  /** Joint angle (degrees) that counts as back at the start. */
  restAngle: number;
  /** The least extended start position accepted when calibrating. */
  restFloor: number;
  /** Below this the movement has started. */
  leaveAngle: number;
  /** At or below this the full range was reached. */
  targetAngle: number;
  shortHint: string;
};

export const exerciseConfigs: Record<ExerciseKey, ExerciseConfig> = {
  squat: {
    key: "squat",
    name: "Squat",
    view: "Side view",
    placement:
      "Phone upright at hip height, about 2–3 m away. Turn sideways so your whole body is visible.",
    startPosition: "Stand tall, side-on to the camera.",
    restAngle: 160,
    restFloor: 150,
    leaveAngle: 145,
    targetAngle: 100,
    shortHint: "Not counted. Try a deeper squat, as far as is comfortable.",
  },
  pushup: {
    key: "pushup",
    name: "Push-up",
    view: "Side view",
    placement:
      "Phone sideways near floor level, about 2 m away. Show your body from the side, head to hips at least.",
    startPosition: "Hold the top of a push-up with your arms straight.",
    restAngle: 150,
    restFloor: 140,
    leaveAngle: 135,
    targetAngle: 100,
    shortHint: "Not counted. Lower a little further, as far as is comfortable.",
  },
  lunge: {
    key: "lunge",
    name: "Lunge",
    view: "Side view",
    placement:
      "Phone upright at hip height, about 3 m away. Stay side-on with both legs in the picture.",
    startPosition: "Stand tall, side-on, feet together.",
    restAngle: 155,
    restFloor: 145,
    leaveAngle: 140,
    targetAngle: 110,
    shortHint: "Not counted. Step further apart and lower your back knee.",
  },
  curl: {
    key: "curl",
    name: "Bicep curl",
    view: "Front or side view",
    placement:
      "Phone upright at chest height, about 2 m away. Keep your shoulders, elbows and hands visible.",
    startPosition: "Stand with your arms relaxed and straight down.",
    restAngle: 150,
    restFloor: 135,
    leaveAngle: 130,
    targetAngle: 65,
    shortHint: "Not counted. Curl a little higher, without swinging.",
  },
};

export const exerciseList = Object.values(exerciseConfigs);

const joints = {
  left: { shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 },
  right: { shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 },
};
type Joint = keyof (typeof joints)["left"];

const MIN_VISIBILITY = 0.55;

/** One independently counted limb (or the whole body). */
export type TrackReading = {
  id: "body" | Side;
  angle: number;
  /** False when a full range here would not be this exercise (e.g. a squat during lunges). */
  stanceOk: boolean;
  side?: Side;
};

export type Reading = { ok: true; tracks: TrackReading[] } | { ok: false; advice: string };

const point = (frame: PoseFrame, side: Side, joint: Joint) => frame.image[joints[side][joint]];

const seen = (p: Landmark | undefined, min = MIN_VISIBILITY): p is Landmark =>
  !!p && (p.visibility ?? 0) >= min && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;

/** Image points in pixels, so angles are not distorted by the frame's shape. */
function pixels(frame: PoseFrame, side: Side, names: Joint[], min?: number) {
  const out = {} as Record<Joint, { x: number; y: number }>;
  for (const name of names) {
    const p = point(frame, side, name);
    if (!seen(p, min)) return null;
    out[name] = { x: p.x * frame.width, y: p.y * frame.height };
  }
  return out;
}

const confidence = (frame: PoseFrame, side: Side, names: Joint[]) =>
  Math.min(...names.map((n) => point(frame, side, n)?.visibility ?? 0));

/** The side of the body the camera sees best, unless one is already locked for this rep. */
function bestSide(frame: PoseFrame, names: Joint[], locked?: Side): Side {
  if (locked) return locked;
  return confidence(frame, "left", names) >= confidence(frame, "right", names) ? "left" : "right";
}

const notVisible = (what: string): Reading => ({
  ok: false,
  advice: `Make sure your ${what} are in the picture.`,
});

export function readExercise(key: ExerciseKey, frame: PoseFrame, locked?: Side): Reading {
  if (frame.image.length < 33) return { ok: false, advice: "Step into the picture." };

  if (key === "squat") {
    const names: Joint[] = ["shoulder", "hip", "knee", "ankle"];
    const side = bestSide(frame, names, locked);
    const p = pixels(frame, side, names);
    if (!p) return notVisible("shoulder, hip, knee and ankle");
    if (tiltFromVertical(p.shoulder, p.hip) > 65)
      return { ok: false, advice: "Stand upright with your chest up." };
    return {
      ok: true,
      tracks: [{ id: "body", side, angle: jointAngle(p.hip, p.knee, p.ankle), stanceOk: true }],
    };
  }

  if (key === "pushup") {
    const names: Joint[] = ["shoulder", "elbow", "wrist", "hip"];
    const side = bestSide(frame, names, locked);
    const p = pixels(frame, side, names);
    if (!p) return notVisible("shoulder, elbow, hand and hip");
    if (tiltFromVertical(p.shoulder, p.hip) < 50)
      return { ok: false, advice: "Get into the push-up position, side-on to the camera." };
    return {
      ok: true,
      tracks: [
        { id: "body", side, angle: jointAngle(p.shoulder, p.elbow, p.wrist), stanceOk: true },
      ],
    };
  }

  if (key === "lunge") {
    const names: Joint[] = ["hip", "knee", "ankle"];
    const left = pixels(frame, "left", names, 0.4);
    const right = pixels(frame, "right", names, 0.4);
    const shoulder =
      pixels(frame, "left", ["shoulder"], 0.4) ?? pixels(frame, "right", ["shoulder"], 0.4);
    if (!left || !right || !shoulder) return notVisible("shoulders and both legs");
    if (tiltFromVertical(shoulder.shoulder, left.hip) > 45)
      return { ok: false, advice: "Keep your upper body upright." };
    const torso = Math.hypot(shoulder.shoulder.x - left.hip.x, shoulder.shoulder.y - left.hip.y);
    // The front leg is the one further towards where the toes point.
    const heel = point(frame, "left", "heel");
    const toe = point(frame, "left", "toe");
    const facing = heel && toe && toe.x < heel.x ? -1 : 1;
    const front: Side = (left.ankle.x - right.ankle.x) * facing >= 0 ? "left" : "right";
    return {
      ok: true,
      tracks: [
        {
          id: "body",
          side: front,
          angle: Math.min(
            jointAngle(left.hip, left.knee, left.ankle),
            jointAngle(right.hip, right.knee, right.ankle),
          ),
          stanceOk: Math.abs(left.ankle.x - right.ankle.x) > torso * 0.8,
        },
      ],
    };
  }

  // Curls: each arm on its own. Picture angles, not the model's depth estimate, which barely
  // bends even at the top of a real curl.
  const tracks: TrackReading[] = [];
  let raised = false;
  for (const side of ["left", "right"] as const) {
    const p = pixels(frame, side, ["shoulder", "elbow", "wrist"]);
    if (!p) continue;
    const upperArm = Math.atan2(Math.abs(p.elbow.x - p.shoulder.x), p.elbow.y - p.shoulder.y);
    if ((upperArm * 180) / Math.PI > 55) {
      raised = true;
      continue;
    }
    const length = Math.hypot(p.elbow.x - p.shoulder.x, p.elbow.y - p.shoulder.y);
    tracks.push({
      id: side,
      side,
      angle: jointAngle(p.shoulder, p.elbow, p.wrist),
      // The hand must actually rise: seen head-on, a half curl can look fully bent.
      stanceOk: p.elbow.y - p.wrist.y > length * 0.35,
    });
  }
  if (tracks.length) return { ok: true, tracks };
  return raised
    ? { ok: false, advice: "Keep your elbows down by your sides." }
    : notVisible("shoulders, elbows and hands");
}

/** A problem with distance or framing, or null. Used before the set starts. */
export function framingAdvice(frame: PoseFrame) {
  const points = [11, 12, 23, 24, 25, 26, 27, 28]
    .map((i) => frame.image[i])
    .filter((p): p is Landmark => seen(p));
  if (points.length < 2) return "Step into the picture.";
  const span = (values: number[]) => Math.max(...values) - Math.min(...values);
  const size = Math.max(span(points.map((p) => p.x)), span(points.map((p) => p.y)));
  if (size < 0.25) return "Move a little closer to the camera.";
  return null;
}
