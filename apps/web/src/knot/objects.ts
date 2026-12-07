/**
 * What a knot is shown tied to, and where: a plate that a stopper keeps the rope from running through, a
 * post that an eye is dropped over, a ring an eye hangs from, or the strands of another rope. They are placed from the shape the rope has, so that they stay with the
 * knot as it is tied and tightened. Pure: it knows nothing about the views.
 */
import type { FrameCurve, Point3 } from '@idontknot/core';
import {
  BROWN_PAPER,
  BUNDLE_CORNER,
  BUNDLE_HALF,
  BUNDLE_THICK,
  CANVAS,
  PLATE_THICKNESS,
  POST_RADIUS,
  type SceneObject,
} from '../viewer/things.ts';

const sub = (a: Point3, b: Point3): Point3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const size = (a: Point3): number => Math.hypot(a[0], a[1], a[2]);
const unit = (a: Point3): Point3 => {
  const l = size(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A rope as the views draw it: its centerline, the material coordinate of each point, and its thickness. */
export interface RopeShape {
  readonly points: readonly Point3[];
  readonly s: readonly number[];
  readonly radius: number;
}

/** The point of a rope at a material coordinate, and the way the rope runs there. */
function along(rope: RopeShape, at: number): { point: Point3; tangent: Point3 } {
  const { points, s } = rope;
  let i = 0;
  while (i < points.length - 2 && (s[i + 1] as number) < at) i++;
  const [a, b] = [points[i] as Point3, points[i + 1] as Point3];
  const [from, to] = [s[i] as number, s[i + 1] as number];
  const t = to > from ? Math.min(Math.max((at - from) / (to - from), 0), 1) : 0;
  return {
    point: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    tangent: unit(sub(b, a)),
  };
}

/** Where the rope first comes to lie against itself, along it: where its standing part enters the knot. */
function entersKnot(rope: RopeShape): number {
  const d = 2 * rope.radius;
  const apart = 0.95 * Math.PI * d;
  const { points, s } = rope;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if ((s[j] as number) - (s[i] as number) < apart) continue;
      if (size(sub(points[i] as Point3, points[j] as Point3)) < 1.2 * d) return s[i] as number;
    }
  }
  return 0;
}

/**
 * A plate across the standing part, a little short of where it enters the knot: the knot rests against it,
 * and keeps the rope from running out through its hole.
 */
export function plateFor(rope: RopeShape): SceneObject {
  const d = 2 * rope.radius;
  const at = Math.max(entersKnot(rope) - (0.8 + PLATE_THICKNESS / 2) * d, 0);
  const { point, tangent } = along(rope, at);
  // it stands across the drawing: where the rope rises to pass over a strand, the plate does not lean with it
  return { kind: 'plate', at: point, axis: unit([tangent[0], tangent[1], 0]), scale: d };
}

/**
 * A post standing up through an eye, a little short of its far end: nearly upright in the drawing, it leans
 * so as to pass over the upper side of the eye and under the lower, as a post the eye is dropped over does.
 */
export function postFor(rope: RopeShape, eye: readonly [from: number, to: number]): SceneObject {
  const d = 2 * rope.radius;
  const inside = rope.points.filter((_, i) => (rope.s[i] as number) > eye[0] && (rope.s[i] as number) < eye[1]);
  const mouth = along(rope, eye[0]).point;
  if (inside.length < 3) return { kind: 'post', at: mouth, axis: [0, 1, 0], scale: d };
  const far = inside.reduce((best, point) => (size(sub(point, mouth)) > size(sub(best, mouth)) ? point : best));
  // across the eye, at most of the way from its mouth to its far end
  const x = mouth[0] + (far[0] - mouth[0]) * POST_ALONG;
  const near = inside.filter((point) => Math.abs(point[0] - x) < 1.2 * d);
  const ys = (near.length > 1 ? near : inside).map((point) => point[1]);
  const [low, high] = [Math.min(...ys), Math.max(...ys)];
  // it passes clear of the rope at both sides, in front of the one and behind the other
  const clear = (POST_RADIUS + 0.5 + 0.15) * d;
  const axis = unit([0, high - low, 2 * clear]);
  const length = (Math.hypot(high - low, 2 * clear) + 6 * d) / d;
  return { kind: 'post', at: [x, (low + high) / 2, 0], axis, scale: d, length };
}

/**
 * A ring through an eye, round its far end, as an eye hangs from a ring: it stands across the drawing, its
 * middle at the far end of the eye, so that its bar passes through the eye and round the bight beyond it.
 */
export function ringFor(rope: RopeShape, eye: readonly [from: number, to: number]): SceneObject {
  const d = 2 * rope.radius;
  const inside = rope.points.filter((_, i) => (rope.s[i] as number) > eye[0] && (rope.s[i] as number) < eye[1]);
  const [a, b] = [along(rope, eye[0]).point, along(rope, eye[1]).point];
  const mouth: Point3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  if (inside.length < 3) return { kind: 'ring', at: mouth, axis: [0, 1, 0], scale: d };
  const far = inside.reduce((best, point) => (size(sub(point, mouth)) > size(sub(best, mouth)) ? point : best));
  const out = unit([far[0] - mouth[0], far[1] - mouth[1], 0]);
  return { kind: 'ring', at: [far[0], far[1], 0], axis: unit([-out[1], out[0], 0]), scale: d };
}

/**
 * How thick each strand of the other rope is, standing where a knot's own post stands. Where the post is wide
 * enough for two strands of the knot's own rope side by side, it is those: the rope before, doubled, as a lark's
 * head joins the next rope to it in Shibari. Where it is not, it is one rope as thick as the post: the rope a
 * thinner cord is tied round, as a Prusik is.
 */
export function strandRadius(post: SceneObject, radius: number): number {
  const thick = post.radius === undefined ? 2 * radius : post.radius * post.scale;
  return thick >= 1.9 * radius ? radius : thick;
}

/**
 * The strands of another rope, standing where a knot's own post stands: the rope a knot is tied to. Two, side
 * by side across the drawing, from above the knot to a little below it, when it joins one rope to the next, as a
 * lark's head does in Shibari; or one thicker rope, as long as the post, when a cord is tied round it.
 */
export function strandsFor(post: SceneObject, radius: number): FrameCurve[] {
  const d = 2 * radius;
  const across = unit([post.axis[1], -post.axis[0], 0]);
  const one = strandRadius(post, radius) !== radius;
  const half = ((post.length ?? 8.5) * post.scale) / 2;
  const [above, below] = one ? [half, half] : [6 * d, 2.5 * d];
  return (one ? [0] : [1, -1]).map((side, k) => {
    const offset: Point3 = [across[0] * side * 1.04 * radius, across[1] * side * 1.04 * radius, 0];
    const at = (t: number): Point3 => [
      post.at[0] + offset[0] + post.axis[0] * t,
      post.at[1] + offset[1] + post.axis[1] * t,
      post.at[2] + offset[2] + post.axis[2] * t,
    ];
    const count = 24;
    const points = Array.from({ length: count + 1 }, (_, i) => at(above - ((above + below) * i) / count));
    return {
      id: `other-${k + 1}`,
      kind: 'rope' as const,
      closed: false,
      points,
      s: points.map((_, i) => ((above + below) * i) / count),
    };
  });
}

/** How far across an eye, from its mouth to its far end, a post stands. */
const POST_ALONG = 0.72;

/**
 * How much of the reach of the ropes of a knot, from its middle, the flat top of the bundle it binds takes:
 * their standing parts go over its edge a little short of where they are drawn to. And over how far, in rope
 * diameters, a rope comes down to lie on the bundle before it goes over the edge.
 */
const BUNDLE_REACH = 0.88;
const BUNDLE_EASE = 3;
/** How far short of the edge of a bundle the tail of a rope that lies on it ends at most, in rope diameters. */
const BUNDLE_TAIL = 1.4;
/**
 * What a binding binds, as much of it as is seen whole in the view. A furled sail: a roll of canvas, flattened,
 * its edges round. Or a parcel in brown paper: thicker, its edges nearly square.
 */
export const BUNDLES = {
  sail: { thick: BUNDLE_THICK, corner: BUNDLE_CORNER, colour: CANVAS, length: 12 },
  bundle: { thick: 3, corner: 0.6, colour: BROWN_PAPER, length: 12 },
} as const;

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** The sizes of a bundle in the units of the scene: half its width, half its thickness, its round edge, where its top is flat to. */
function sizesOf(bundle: SceneObject): { half: number; thick: number; corner: number; flat: number } {
  const k = bundle.scale;
  const [half, thick] = [(bundle.half ?? BUNDLE_HALF) * k, (bundle.thick ?? BUNDLE_THICK) * k];
  const corner = Math.min((bundle.corner ?? BUNDLE_CORNER) * k, half, thick);
  return { half, thick, corner, flat: half - corner };
}

/**
 * A bundle under a knot that binds it, as a furled sail or a parcel is bound: lying across the knot, its top
 * right under the lowest rope of the knot as it is tied, and flat as far as most of the way the ropes reach.
 */
export function bundleFor(ropes: readonly RopeShape[], as: keyof typeof BUNDLES = 'sail'): SceneObject {
  const d = 2 * (ropes[0]?.radius ?? 0.5);
  const made = BUNDLES[as];
  let [minX, maxX, minY, maxY, low] = [Infinity, -Infinity, Infinity, -Infinity, Infinity];
  for (const rope of ropes) {
    for (const [x, y, z] of rope.points) {
      [minX, maxX, minY, maxY] = [Math.min(minX, x), Math.max(maxX, x), Math.min(minY, y), Math.max(maxY, y)];
      low = Math.min(low, z - rope.radius);
    }
  }
  if (!(maxX > minX)) return { kind: 'bundle', at: [0, 0, 0], axis: [0, 1, 0], scale: d };
  const half = (BUNDLE_REACH * (maxX - minX)) / 2 / d + made.corner;
  return {
    kind: 'bundle',
    at: [(minX + maxX) / 2, (minY + maxY) / 2, low - made.thick * d],
    axis: [0, 1, 0],
    scale: d,
    half,
    thick: made.thick,
    corner: made.corner,
    colour: made.colour,
    length: made.length,
  };
}

/**
 * A rope led round a bundle: how much rope was added before the first of its points that is kept, and how far
 * along it that point was.
 */
export interface Bound extends RopeShape {
  readonly before: number;
  readonly cut: number;
}

/**
 * A rope with its start led round a bundle it binds: from where it comes onto the flat top, it is kept, coming
 * down to lie on the bundle; before that it goes over the edge, down the side and under the bundle to its
 * middle, where the other half of the cord comes round to meet it. A rope that does not come onto the top
 * is left as it is.
 */
export function roundBundle(rope: RopeShape, bundle: SceneObject): Bound {
  const { half, thick, corner, flat } = sizesOf(bundle);
  const [cx, , cz] = bundle.at;
  const { points, s, radius } = rope;
  const first = points.findIndex((point) => Math.abs(point[0] - cx) < flat);
  const start = points[first];
  if (first < 0 || !start || points.length < 2) return { ...rope, before: 0, cut: 0 };
  // the side it comes from: where it was before it came onto the top, or the way its start points back
  const before = points[first - 1];
  const side = (before ? before[0] - start[0] : start[0] - (points[first + 1] as Point3)[0]) >= 0 ? 1 : -1;
  const edgeX = cx + side * flat;
  // where it goes over the edge: where it crosses it, or straight on from its start
  const t = before ? (edgeX - before[0]) / (start[0] - before[0] || 1) : 0;
  const edge: Point3 = before
    ? [edgeX, before[1] + (start[1] - before[1]) * t, before[2] + (start[2] - before[2]) * t]
    : [edgeX, start[1], start[2]];
  const step = 0.3 * bundle.scale;
  // on the top: from the edge to where it is kept from; a rope that starts on the top runs straight to the edge
  const onTop: Point3[] = [edge];
  if (!before) {
    const count = Math.floor(Math.abs(start[0] - edgeX) / step);
    for (let k = 1; k <= count; k++) onTop.push([edgeX + ((start[0] - edgeX) * k) / (count + 1), start[1], start[2]]);
  }
  const added = onTop.length;
  // its other end, the tail, lies on the bundle: a tail that would reach its edge, as one grown long while the knot
  // was drawn tight does, ends a little short of it
  const within = flat - BUNDLE_TAIL * bundle.scale;
  let last = points.length - 1;
  while (last > first + 1 && Math.abs((points[last - 1] as Point3)[0] - cx) > within) last--;
  const tip = points[last] as Point3;
  const inner = points[last - 1] as Point3;
  const over = Math.abs(tip[0] - cx) - within;
  const u = over > 0 ? 1 - over / (Math.abs(tip[0] - cx) - Math.abs(inner[0] - cx) || 1) : 1;
  onTop.push(...points.slice(first, last), [
    inner[0] + (tip[0] - inner[0]) * u,
    inner[1] + (tip[1] - inner[1]) * u,
    inner[2] + (tip[2] - inner[2]) * u,
  ]);
  // it comes down to lie on the bundle as it nears the edge
  const top = cz + thick + radius;
  const ease = BUNDLE_EASE * bundle.scale;
  const kept = onTop.map((point): Point3 => {
    const lower = (edge[2] - top) * (1 - smooth(Math.abs(point[0] - edgeX) / ease));
    return [point[0], point[1], Math.max(point[2] - lower, Math.min(point[2], top))];
  });
  // round the bundle, from under its middle: along under it, round its lower edge, up its side, round its upper edge
  const [y, reach] = [edge[1], corner + radius];
  const round: Point3[] = [];
  const along = (from: Point3, to: Point3): void => {
    const count = Math.max(Math.round(size(sub(to, from)) / step), 1);
    for (let k = 0; k < count; k++) {
      round.push([
        from[0] + ((to[0] - from[0]) * k) / count,
        from[1] + ((to[1] - from[1]) * k) / count,
        from[2] + ((to[2] - from[2]) * k) / count,
      ]);
    }
  };
  const turn = (z: number, from: number, to: number): void => {
    const count = Math.max(Math.round((Math.abs(to - from) * reach) / step), 2);
    for (let k = 0; k < count; k++) {
      const angle = from + ((to - from) * k) / count;
      round.push([edgeX + side * reach * Math.cos(angle), y, z + reach * Math.sin(angle)]);
    }
  };
  along([cx, y, cz - thick - radius], [edgeX, y, cz - thick - radius]);
  turn(cz - thick + corner, -Math.PI / 2, 0);
  if (thick > corner) {
    along([cx + side * (half + radius), y, cz - thick + corner], [cx + side * (half + radius), y, cz + thick - corner]);
  }
  turn(cz + thick - corner, 0, Math.PI / 2);
  const all = [...round, ...kept];
  const lengths = [0];
  for (let i = 1; i < all.length; i++) {
    lengths.push((lengths[i - 1] as number) + size(sub(all[i] as Point3, all[i - 1] as Point3)));
  }
  return { points: all, s: lengths, radius, before: lengths[round.length + added] as number, cut: s[first] as number };
}

/**
 * How far to move a tightened knot so that it rests against the plate it is pulled to: its side towards the
 * plate is where the knot was, tied, against it. `entry` is where the standing part comes into the knot.
 */
export function towardsPlate(
  plate: SceneObject,
  tied: RopeShape,
  tiedEntry: number,
  now: RopeShape,
  entry: number,
): Point3 {
  const front = (rope: RopeShape, from: number): number => {
    let least = Infinity;
    rope.points.forEach((point, i) => {
      if ((rope.s[i] as number) < from) return;
      least = Math.min(
        least,
        (point[0] - plate.at[0]) * plate.axis[0] +
          (point[1] - plate.at[1]) * plate.axis[1] +
          (point[2] - plate.at[2]) * plate.axis[2],
      );
    });
    return least;
  };
  const by = front(tied, tiedEntry) - front(now, entry);
  const along: Point3 = [plate.axis[0] * by, plate.axis[1] * by, plate.axis[2] * by];
  // and across, so that the standing part goes through the middle of the hole: where it passes through the
  // plate, it is brought to the plate's middle
  const through = throughPlate(plate, now, along);
  if (!through) return along;
  const aside = sub(plate.at, through);
  const off = aside[0] * plate.axis[0] + aside[1] * plate.axis[1] + aside[2] * plate.axis[2];
  return [
    along[0] + aside[0] - off * plate.axis[0],
    along[1] + aside[1] - off * plate.axis[1],
    along[2] + aside[2] - off * plate.axis[2],
  ];
}

/** Where a rope, moved by `by`, first passes through the plane of a plate, from its start; if it does. */
function throughPlate(plate: SceneObject, rope: RopeShape, by: Point3): Point3 | null {
  const side = (point: Point3): number =>
    (point[0] + by[0] - plate.at[0]) * plate.axis[0] +
    (point[1] + by[1] - plate.at[1]) * plate.axis[1] +
    (point[2] + by[2] - plate.at[2]) * plate.axis[2];
  for (let i = 0; i + 1 < rope.points.length; i++) {
    const [a, b] = [rope.points[i] as Point3, rope.points[i + 1] as Point3];
    const [sa, sb] = [side(a), side(b)];
    if (sa <= 0 && sb > 0) {
      const t = -sa / (sb - sa);
      return [a[0] + (b[0] - a[0]) * t + by[0], a[1] + (b[1] - a[1]) * t + by[1], a[2] + (b[2] - a[2]) * t + by[2]];
    }
  }
  return null;
}

/** How far to move a tightened knot so that its eye stays round the post: its middle where it was, tied. */
export function aroundPost(tied: RopeShape, now: RopeShape, eye: readonly [from: number, to: number]): Point3 {
  const middle = (eye[0] + eye[1]) / 2;
  return sub(along(tied, middle).point, along(now, middle).point);
}

/** A rope with more of it before its start, straight: as a standing part runs on beyond what is drawn. */
export function lengthened(rope: RopeShape, by: number): RopeShape {
  const [first, second] = [rope.points[0] as Point3, rope.points[1] as Point3];
  const back = unit(sub(first, second));
  const step = size(sub(second, first)) || rope.radius;
  const count = Math.max(Math.round(by / step), 1);
  const before: Point3[] = [];
  const s: number[] = [];
  for (let k = count; k >= 1; k--) {
    const at = (by * k) / count;
    before.push([first[0] + back[0] * at, first[1] + back[1] * at, first[2] + back[2] * at]);
    s.push((rope.s[0] as number) - at);
  }
  return { ...rope, points: [...before, ...rope.points], s: [...s, ...rope.s] };
}
