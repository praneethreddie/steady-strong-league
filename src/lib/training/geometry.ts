export type Landmark = { x: number; y: number; z: number; visibility?: number };

/** One camera frame's pose, with points normalised to the frame. */
export type PoseFrame = {
  time: number;
  image: Landmark[];
  width: number;
  height: number;
};

type Vector = { x: number; y: number; z?: number };

/** The angle at `b` between a and c, in degrees (0–180). */
export function jointAngle(a: Vector, b: Vector, c: Vector) {
  const u = { x: a.x - b.x, y: a.y - b.y, z: (a.z ?? 0) - (b.z ?? 0) };
  const v = { x: c.x - b.x, y: c.y - b.y, z: (c.z ?? 0) - (b.z ?? 0) };
  const length = Math.hypot(u.x, u.y, u.z) * Math.hypot(v.x, v.y, v.z);
  if (!length) return 180;
  const cosine = (u.x * v.x + u.y * v.y + u.z * v.z) / length;
  return (Math.acos(Math.min(1, Math.max(-1, cosine))) * 180) / Math.PI;
}

/** How far the line from `top` to `bottom` leans away from vertical, 0–90 degrees. */
export function tiltFromVertical(top: Vector, bottom: Vector) {
  return (Math.atan2(Math.abs(bottom.x - top.x), Math.abs(bottom.y - top.y)) * 180) / Math.PI;
}

/** One-euro filter: steadies a still joint without lagging far behind a moving one. */
function oneEuro(minCutoff: number, beta: number) {
  let previous: number | null = null;
  let speed = 0;
  let at = 0;
  const alpha = (cutoff: number, dt: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
  return (value: number, time: number) => {
    if (previous === null || time - at > 500) {
      previous = value;
      speed = 0;
      at = time;
      return value;
    }
    const dt = Math.max(0.001, (time - at) / 1000);
    speed += alpha(1, dt) * ((value - previous) / dt - speed);
    previous += alpha(minCutoff + beta * Math.abs(speed), dt) * (value - previous);
    at = time;
    return previous;
  };
}

export function createPoseSmoother() {
  const filters = new Map<string, ReturnType<typeof oneEuro>>();
  const smooth = (key: string, value: number, time: number) => {
    let filter = filters.get(key);
    if (!filter) {
      filter = oneEuro(2, 6);
      filters.set(key, filter);
    }
    return filter(value, time);
  };
  return (frame: PoseFrame): PoseFrame => ({
    ...frame,
    image: frame.image.map((point, i) => ({
      ...point,
      x: smooth(`${i}x`, point.x, frame.time),
      y: smooth(`${i}y`, point.y, frame.time),
    })),
  });
}
