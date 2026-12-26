import { describe, expect, it } from "vitest";
import { exerciseConfigs, readExercise, type ExerciseKey } from "@/lib/training/exercises";
import { jointAngle, type Landmark, type PoseFrame } from "@/lib/training/geometry";
import { createRepEngine, type RepEvent } from "@/lib/training/rep-engine";
import { createSetupCheck } from "@/lib/training/setup-check";

type P = [number, number];
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const add = ([x, y]: P, dx: number, dy: number): P => [x + dx, y + dy];

/** A square frame with the named joints placed; everything else is invisible. */
function frame(time: number, joints: Record<number, P>, visibility = 0.99): PoseFrame {
  const image: Landmark[] = Array.from({ length: 33 }, (_, i) => {
    const p = joints[i];
    return p ? { x: p[0], y: p[1], z: 0, visibility } : { x: 0.5, y: 0.5, z: 0, visibility: 0 };
  });
  return { time, image, width: 1000, height: 1000 };
}

/** Side-on squat with the given knee angle (180 is standing). */
function squat(time: number, angle: number, visibility?: number) {
  const ankle: P = [0.5, 0.9];
  const knee = add(ankle, 0, -0.2);
  const hip = add(knee, 0.2 * Math.sin(rad(angle)), 0.2 * Math.cos(rad(angle)));
  return frame(time, { 11: add(hip, 0, -0.3), 23: hip, 25: knee, 27: ankle }, visibility);
}

/** Forearm position for an elbow angle, with the upper arm hanging straight down. */
const wristFrom = (elbow: P, angle: number) =>
  add(elbow, 0.15 * Math.sin(rad(angle)), -0.15 * Math.cos(rad(angle)));

function pushup(time: number, angle: number, horizontal = true) {
  const shoulder: P = [0.3, 0.5];
  const elbow = add(shoulder, 0, 0.15);
  const hip = horizontal ? add(shoulder, 0.3, 0) : add(shoulder, 0, 0.3);
  return frame(time, { 11: shoulder, 13: elbow, 15: wristFrom(elbow, angle), 23: hip });
}

function curl(time: number, left: number, right: number) {
  const l: P = [0.4, 0.3];
  const r: P = [0.6, 0.3];
  const le = add(l, 0, 0.15);
  const re = add(r, 0, 0.15);
  return frame(time, {
    11: l,
    12: r,
    13: le,
    14: re,
    15: wristFrom(le, left),
    16: wristFrom(re, right),
  });
}

/** Side-on lunge facing right, left leg forward. */
function lunge(time: number, angle: number) {
  const bend = 180 - angle;
  const hip: P = [0.5, 0.5 + 0.1 * (bend / 90)];
  const leg = (thigh: number, shin: number) => {
    const knee = add(hip, 0.2 * Math.sin(rad(thigh)), 0.2 * Math.cos(rad(thigh)));
    return [knee, add(knee, 0.2 * Math.sin(rad(shin)), 0.2 * Math.cos(rad(shin)))] as const;
  };
  const [frontKnee, frontAnkle] = leg(bend, 0);
  const [backKnee, backAnkle] = leg(-bend * 0.2, -bend * 1.2);
  return frame(time, {
    11: add(hip, 0, -0.3),
    23: hip,
    24: hip,
    25: frontKnee,
    26: backKnee,
    27: frontAnkle,
    28: backAnkle,
    29: add(frontAnkle, -0.02, 0.01),
    31: add(frontAnkle, 0.05, 0.01),
  });
}

/** Smooth movement from the start angle down to `bottom` and back, at 20 frames a second. */
const sweep = (top: number, bottom: number) => {
  const down = Array.from({ length: 16 }, (_, i) => top + ((bottom - top) * i) / 15);
  return [...down, bottom, bottom, ...down.reverse()];
};

function run(key: ExerciseKey, poses: ((time: number) => PoseFrame)[]) {
  const engine = createRepEngine(key);
  const events: RepEvent[] = [];
  let output = engine.update(poses[0]!(0));
  poses.forEach((pose, i) => {
    output = engine.update(pose((i + 1) * 50));
    events.push(...output.events);
  });
  return { ...output, events };
}
const squats = (angles: number[]) => angles.map((a) => (t: number) => squat(t, a));

describe("joint angles", () => {
  it("measures the angle at the middle joint", () => {
    expect(jointAngle({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 })).toBeCloseTo(90);
    expect(jointAngle({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 })).toBeCloseTo(180);
  });
  it("builds the synthetic poses at the angle asked for", () => {
    for (const pose of [squat(0, 100), pushup(0, 100), lunge(0, 100)]) {
      const key = pose.image[25]!.visibility
        ? pose.image[31]!.visibility
          ? "lunge"
          : "squat"
        : "pushup";
      const reading = readExercise(key, pose);
      expect(reading.ok && reading.tracks[0]!.angle).toBeCloseTo(100, 0);
    }
  });
});

describe("repetition counting", () => {
  it.each([
    ["squat", squats([...sweep(175, 85), ...sweep(175, 85), ...sweep(175, 85)])],
    ["pushup", [0, 1, 2].flatMap(() => sweep(170, 80)).map((a) => (t: number) => pushup(t, a))],
    ["lunge", [0, 1, 2].flatMap(() => sweep(175, 90)).map((a) => (t: number) => lunge(t, a))],
  ] as const)("counts three %s reps as three", (key, poses) => {
    expect(run(key, [...poses]).counts.total).toBe(3);
  });

  it("counts both arms curling together once, and alternating arms per arm", () => {
    const together = sweep(170, 45).map((a) => (t: number) => curl(t, a, a));
    expect(run("curl", together).counts).toEqual({ total: 1, left: 1, right: 1 });
    const alternate = [
      ...sweep(170, 45).map((a) => (t: number) => curl(t, a, 170)),
      ...sweep(170, 45).map((a) => (t: number) => curl(t, 170, a)),
    ];
    expect(run("curl", alternate).counts).toEqual({ total: 2, left: 1, right: 1 });
  });

  it("does not count a shallow rep and says why", () => {
    const result = run("squat", squats(sweep(175, 115)));
    expect(result.counts.total).toBe(0);
    expect(result.events).toEqual([{ type: "incomplete", hint: exerciseConfigs.squat.shortHint }]);
  });

  it("does not double count jitter around the start or the bottom", () => {
    const wobble = [
      175, 163, 143, 162, 144, 161, 175, 130, 95, 101, 99, 102, 98, 101, 140, 175, 158, 175,
    ];
    const slow = wobble.flatMap((a) => [a, a, a]);
    expect(run("squat", squats(slow)).counts.total).toBe(1);
  });

  it("ignores a movement too fast to be a repetition", () => {
    const result = run("squat", squats([175, 130, 90, 90, 130, 175]));
    expect(result.counts.total).toBe(0);
    expect(result.events).toEqual([{ type: "too-fast" }]);
  });

  it("does not take one jumpy frame as full range", () => {
    const spike = [175, 140, 135, 90, 135, 140, 150, 160, 175, 175, 175, 175, 175, 175];
    expect(run("squat", squats(spike)).counts.total).toBe(0);
  });

  it("abandons a rep when tracking is unreliable instead of guessing", () => {
    const hidden = Array.from({ length: 15 }, () => (t: number) => squat(t, 90, 0.2));
    const result = run("squat", [
      ...squats(sweep(175, 85).slice(0, 17)),
      ...hidden,
      ...squats(sweep(175, 85).slice(17)),
    ]);
    expect(result.counts.total).toBe(0);
    expect(run("squat", hidden)).toMatchObject({ tracking: false, counts: { total: 0 } });
  });

  it("does not count a curl whose hand never rises well above the elbow", () => {
    // Head-on, a forearm held level points at the camera: tiny in the picture, "fully bent".
    const half = sweep(0.15, -0.03).map((reach) => (t: number) => {
      const f = curl(t, 180, 180);
      for (const [elbow, wrist] of [
        [13, 15],
        [14, 16],
      ] as const)
        f.image[wrist] = { ...f.image[elbow]!, y: f.image[elbow]!.y + reach };
      return f;
    });
    expect(run("curl", half).counts.total).toBe(0);
  });

  it("does not count standing arm bends as push-ups", () => {
    const standing = sweep(170, 80).map((a) => (t: number) => pushup(t, a, false));
    expect(run("pushup", standing).counts.total).toBe(0);
  });

  it("does not count a squat as a lunge", () => {
    const result = run(
      "lunge",
      squats(sweep(175, 90)).map((pose) => (t: number) => {
        const f = pose(t);
        f.image[24] = f.image[23]!;
        f.image[26] = f.image[25]!;
        f.image[28] = f.image[27]!;
        return f;
      }),
    );
    expect(result.counts.total).toBe(0);
  });
});

describe("setup before counting", () => {
  const feed = (angle: number, brightness: number, visibility?: number) => {
    const check = createSetupCheck("squat");
    let status = check(squat(0, angle, visibility), brightness);
    for (let t = 100; t <= 1500; t += 100) status = check(squat(t, angle, visibility), brightness);
    return status;
  };
  it("calibrates only once the start position has been held in good light", () => {
    expect(feed(172, 120).restAngle).toBeCloseTo(172, 0);
    expect(feed(120, 120).restAngle).toBeNull();
    expect(feed(172, 10)).toMatchObject({ restAngle: null, lit: false });
    expect(feed(172, 120, 0.2)).toMatchObject({ restAngle: null, inView: false });
  });
});
