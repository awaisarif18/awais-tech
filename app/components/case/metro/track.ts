export type Point = { x: number; y: number; /** Remember how far along the track this point is. */ mark?: boolean };
export type Track = { d: string; length: number; marks: number[]; at: (length: number) => { x: number; y: number; angle: number } };

const round = (value: number) => Math.round(value * 10) / 10;

/** A line through the points with rounded corners: its drawing, and where a train stands after any distance. */
export function layTrack(points: Point[], radius: number): Track {
  const xs = [points[0].x], ys = [points[0].y], far = [0];
  const marks: number[] = points[0].mark ? [0] : [];
  let d = `M${round(points[0].x)} ${round(points[0].y)}`;
  const reach = (x: number, y: number) => {
    const last = xs.length - 1;
    far.push(far[last] + Math.hypot(x - xs[last], y - ys[last]));
    xs.push(x);
    ys.push(y);
  };

  for (let i = 1; i < points.length; i++) {
    const { x, y, mark } = points[i], before = points[i - 1], after = points[i + 1];
    const back = Math.hypot(x - before.x, y - before.y), on = after ? Math.hypot(after.x - x, after.y - y) : 0;
    if (!after || !back || !on) {
      d += `L${round(x)} ${round(y)}`;
      reach(x, y);
      if (mark) marks.push(far[far.length - 1]);
      continue;
    }
    const cut = Math.min(radius, back / 2, on / 2);
    const from = { x: x - (x - before.x) / back * cut, y: y - (y - before.y) / back * cut };
    const to = { x: x + (after.x - x) / on * cut, y: y + (after.y - y) / on * cut };
    d += `L${round(from.x)} ${round(from.y)}Q${round(x)} ${round(y)} ${round(to.x)} ${round(to.y)}`;
    reach(from.x, from.y);
    for (let step = 1; step <= 8; step++) {
      const t = step / 8, u = 1 - t;
      reach(u * u * from.x + 2 * u * t * x + t * t * to.x, u * u * from.y + 2 * u * t * y + t * t * to.y);
      if (mark && step === 4) marks.push(far[far.length - 1]);
    }
  }

  return {
    d, marks, length: far[far.length - 1],
    at(length) {
      let low = 0, high = far.length - 1;
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if (far[middle] <= length) low = middle;
        else high = middle;
      }
      const t = (length - far[low]) / (far[high] - far[low] || 1);
      return { x: xs[low] + (xs[high] - xs[low]) * t, y: ys[low] + (ys[high] - ys[low]) * t, angle: Math.atan2(ys[high] - ys[low], xs[high] - xs[low]) };
    },
  };
}
