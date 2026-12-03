/**
 * A knot being tightened, as the views need it: the shapes its rope passes through, or its ropes, sampled at
 * the same places along each rope so that one can be turned into the next point for point, and what the view
 * takes in at each. Pure: it knows nothing about the views or the clock.
 */
import {
  diagramFromGeometry,
  framePolylines,
  SPAN_PIECES,
  type FrameCurve,
  type KnotDocument,
  type Point3,
} from '@idontknot/core';
import { pointAt } from './parts.ts';

export interface Tightening {
  /** The components that are tightened: one rope, or several that are drawn tight together. */
  readonly ropes: readonly string[];
  /**
   * The shapes of the rope, from the one it is tied in to the tightest, each given at the same places of
   * the knot: as many points between one crossing the rope meets and the next, in every shape. A point of
   * one shape and the same point of the next are then the same place of the knot, and not the same rope:
   * as a knot tightens its rope slides through it, and a point of the rope goes a long way round. Of
   * several ropes, the points of one after those of another.
   */
  readonly shapes: readonly (readonly Point3[])[];
  /** Which points of a shape are of each rope: from which to which. */
  readonly ranges: readonly (readonly [first: number, last: number])[];
  /** How many stretches of equal length each rope is drawn in. */
  readonly counts: readonly number[];
  /** Where along the first rope each shape meets its first crossing: where its standing part comes into the knot. */
  readonly entries: readonly number[];
  /** What the view takes in at each shape: the knot, and a little of the rope at each side of it. */
  readonly windows: readonly Window[];
  /** The seconds it takes to be tightened at the speed of one: the more the knot changes, the longer. */
  readonly seconds: number;
  /** The thickness of the rope: of the first, of several. */
  readonly diameter: number;
  /** And the thickness of each rope. */
  readonly diameters: readonly number[];
}

/** A box in the x-y plane, by its middle and its size. */
export interface Window {
  readonly centre: Point3;
  readonly width: number;
  readonly height: number;
}

/** The distance along the rope between the places a shape is sampled at, in rope diameters. */
const STEP = 0.15;
/** How much rope the view takes in at each side of a knot that is being tightened, in rope diameters. */
const BESIDE = 2.8;
/**
 * The seconds a knot takes to be tightened, or loosened again, at the speed of one; and how much rope, in
 * square diameters, it sweeps across in that time. One that sweeps across more takes longer, by the square
 * root of how much more, and at most this many times as long.
 */
const SECONDS = 1.8;
const SWEPT = 100;
const SLOWEST = 1.6;

/** What has been worked out for each document: working it out takes a moment for a knot with many shapes. */
const known = new WeakMap<KnotDocument, Tightening | null>();

/** How a knot is tightened, if its document says. */
export function tighteningOf(document: KnotDocument): Tightening | null {
  if (!known.has(document)) known.set(document, work(document));
  return known.get(document) ?? null;
}

/**
 * The curve to look for crossings on: a shape given by many points is its own control points, which are
 * close enough together; only one given by few is cut finer, as the views draw it.
 */
function forCrossings(curve: FrameCurve): FrameCurve {
  const each = curve.points.length > 1500 ? SPAN_PIECES : 1;
  if (each === 1) return curve;
  const keep = (_: unknown, i: number): boolean => i % each === 0 || i === curve.points.length - 1;
  return { ...curve, points: curve.points.filter(keep), s: curve.s.filter(keep) };
}

function work(document: KnotDocument): Tightening | null {
  const ids = document.geometry?.tightening ?? [];
  const frames = ids.flatMap((id) => document.geometry?.frames.filter((frame) => frame.id === id) ?? []);
  // its ropes, and maybe things they are tied round, which stay where they are
  const ropes = document.components.filter((each) => each.kind === 'rope');
  const [component] = ropes;
  if (frames.length < 2 || frames.length !== ids.length || !component || ropes.some((each) => !each.length)) {
    return null;
  }
  const lengths = ropes.map((each) => each.length as number);
  const d = 2 * (component.radius ?? 0.5);
  const counts = lengths.map((length) => Math.round(length / (STEP * d)));
  // each shape, rope by rope
  const curves = frames.map((frame) => {
    const all = framePolylines(document, frame);
    return ropes.flatMap((each) => all.filter((curve) => curve.id === each.id));
  });
  if (curves.some((each) => each.length !== ropes.length)) return null;

  // where along each rope each shape meets its crossings: the places of the knot that every shape has
  const met = curves.map((full): number[][] | null => {
    const cut = full.map(forCrossings);
    const { visits, issues } = diagramFromGeometry(cut);
    if (issues.length > 0) return null;
    return cut.map((curve, which) => {
      const along = (visits[curve.id] ?? []).map(({ at }) => {
        const i = Math.min(Math.floor(at), curve.s.length - 2);
        return (curve.s[i] as number) + (at - i) * ((curve.s[i + 1] as number) - (curve.s[i] as number));
      });
      return [0, ...along, lengths[which] as number];
    });
  });
  // shapes that do not all meet the same crossings can only be matched by the ropes themselves
  const alike = met.every(
    (marks) => marks !== null && marks.every((each, which) => each.length === met[0]?.[which]?.length),
  );
  const marks = met.map((each) => (alike && each ? each : lengths.map((length) => [0, length])));
  // how many points each rope is given between one of its places and the next
  const points = ropes.map((_, which) => {
    const stretches = ((marks[0] as number[][])[which] as number[]).length - 1;
    return Array.from({ length: stretches }, (_, j) =>
      Math.max(
        2,
        Math.ceil(
          Math.max(
            ...marks.map(
              (each) => ((each[which] as number[])[j + 1] as number) - ((each[which] as number[])[j] as number),
            ),
          ) /
            (STEP * d),
        ),
      ),
    );
  });
  const ranges: (readonly [number, number])[] = [];
  for (const each of points) {
    const first = ranges.length > 0 ? (ranges[ranges.length - 1] as readonly [number, number])[1] + 1 : 0;
    ranges.push([first, first + each.reduce((sum, count) => sum + count, 0)]);
  }
  const shapes = curves.map((full, shown) =>
    full.flatMap((curve, which) => {
      const [each, many] = [(marks[shown] as number[][])[which] as number[], points[which] as number[]];
      const shape: Point3[] = [];
      for (let j = 0; j < many.length; j++) {
        const [from, to] = [each[j] as number, each[j + 1] as number];
        for (let i = 0; i < (many[j] as number); i++)
          shape.push(pointAt(curve, from + ((to - from) * i) / (many[j] as number)));
      }
      shape.push(pointAt(curve, lengths[which] as number));
      return shape;
    }),
  );
  const beside = Math.round(BESIDE / STEP);
  // the bight of a rope that has no eye, where it runs on out of the knot, as a tie's does, is left out of what
  // the view takes in as its ends are
  const [length] = lengths as [number];
  const parts = (document.parts ?? []).filter((part) => part.component === component.id);
  const runsOn =
    ropes.length === 1 &&
    !parts.some((part) => part.type === 'eye') &&
    parts.some((part) => part.type === 'bight' && Math.abs(part.to - length / 2) < STEP * d);
  const windows: Window[] = [];
  shapes.forEach((shape, which) => {
    const even = ranges.map(([first, last], rope) => evenly(shape.slice(first, last + 1), counts[rope] as number));
    const own = windowOf(
      which === 0
        ? even.flat()
        : even.flatMap((each) => [...knotOf(runsOn ? withoutTail(each, beside) : each, beside)]),
      d / 2,
    );
    const before = windows[which - 1];
    // the view only closes in as the knot is tightened: drawn by its ends, a knot may grow a little longer
    // for a while before it closes further
    windows.push(
      which < 2 || !before
        ? own
        : { ...own, width: Math.min(own.width, before.width), height: Math.min(own.height, before.height) },
    );
  });
  const entries = marks.map(([each]) => (each && each.length > 2 ? (each[1] as number) : 0));
  // how much rope the knot sweeps across from one shape to the next, as it changes: sliding along itself
  // changes nothing that is seen
  let swept = 0;
  for (let k = 1; k < shapes.length; k++) {
    const [was, now] = [shapes[k - 1] as Point3[], shapes[k] as Point3[]];
    for (const [first, last] of ranges) {
      for (let i = first + 1; i < last; i++) {
        const [a, b] = [now[i - 1] as Point3, now[i + 1] as Point3];
        const tangent = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
        const long = Math.hypot(...tangent) || 1;
        const moved = [0, 1, 2].map((c) => (now[i] as Point3)[c]! - (was[i] as Point3)[c]!) as [number, number, number];
        const along = (moved[0] * tangent[0] + moved[1] * tangent[1] + moved[2] * tangent[2]) / long;
        const across = Math.hypot(...moved.map((value, c) => value - (tangent[c]! / long) * along));
        swept += (across * long) / 2 / (d * d);
      }
    }
  }
  const seconds = SECONDS * Math.min(Math.max(Math.sqrt(swept / SWEPT), 1), SLOWEST);
  return {
    ropes: ropes.map((each) => each.id),
    shapes,
    ranges,
    counts,
    windows,
    entries,
    seconds,
    diameter: d,
    diameters: ropes.map((each) => 2 * (each.radius ?? 0.5)),
  };
}

/** The same curve as so many stretches of equal length. */
function evenly(points: readonly Point3[], count: number): Point3[] {
  const along = [0];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1] as Point3, points[i] as Point3];
    along.push((along[i - 1] as number) + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const total = along[along.length - 1] as number;
  const even: Point3[] = [];
  let i = 0;
  for (let k = 0; k <= count; k++) {
    const want = (total * k) / count;
    while (i < points.length - 2 && (along[i + 1] as number) < want) i++;
    const [from, to] = [along[i] as number, along[i + 1] as number];
    const t = to > from ? Math.min(Math.max((want - from) / (to - from), 0), 1) : 0;
    const [a, b] = [points[i] as Point3, points[i + 1] as Point3];
    even.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  }
  return even;
}

/** How far a point may lie from a straight line and still be on it, in the units of the shape. */
const STRAIGHT = 0.06;

/** How many points of a shape, counted from its first, lie on one straight line. */
function straightRun(shape: readonly Point3[]): number {
  const from = shape[0] as Point3;
  let run = 1;
  for (let end = 2; end < shape.length; end++) {
    const to = shape[end] as Point3;
    const line = [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const;
    const size = Math.hypot(...line) || 1;
    // every point so far must be near the line from the first to this one
    let straight = true;
    for (let i = 1; i < end && straight; i++) {
      const point = shape[i] as Point3;
      const v = [point[0] - from[0], point[1] - from[1], point[2] - from[2]] as const;
      const cross = Math.hypot(
        v[1] * line[2] - v[2] * line[1],
        v[2] * line[0] - v[0] * line[2],
        v[0] * line[1] - v[1] * line[0],
      );
      straight = cross / size <= STRAIGHT;
    }
    if (!straight) break;
    run = end;
  }
  return run;
}

/** The part of a shape that is not its two straight ends, with some points of each end beside it. */
function knotOf(shape: readonly Point3[], beside: number): readonly Point3[] {
  const first = straightRun(shape);
  const last = shape.length - 1 - straightRun([...shape].reverse());
  if (first >= last) return shape;
  return shape.slice(Math.max(first - beside, 0), Math.min(last + beside, shape.length - 1) + 1);
}

/**
 * How far from the middle of the rope, in rope diameters, the tip of a bight may come round before its tail runs
 * straight; and how long that tail must run straight to be one.
 */
const TIP = 10;
const TAIL = 4;

/** A shape without the straight tail of its bight, either side of the middle of the rope, but some points beside it. */
function withoutTail(shape: readonly Point3[], beside: number): readonly Point3[] {
  const middle = Math.round((shape.length - 1) / 2);
  const [reach, least] = [Math.round(TIP / STEP), Math.round(TAIL / STEP)];
  // how many points from the middle the tail runs to, on one side: round the tip, and then straight, as far as
  // it goes; a tip may have straight sides of its own
  const tail = (side: readonly Point3[]): number => {
    let furthest = 0;
    for (let skip = 0; skip <= reach && skip < side.length - least; skip++) {
      const run = straightRun(side.slice(skip));
      if (run >= least) furthest = Math.max(furthest, skip + run);
    }
    return furthest;
  };
  const [back, on] = [tail(shape.slice(0, middle + 1).reverse()), tail(shape.slice(middle))];
  if (back === 0 || on === 0) return shape;
  return [
    ...shape.slice(0, Math.max(middle - back + beside, 0) + 1),
    ...shape.slice(Math.min(middle + on - beside, shape.length - 1)),
  ];
}

function windowOf(points: readonly Point3[], margin: number): Window {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) {
    [minX, minY, maxX, maxY] = [Math.min(minX, x), Math.min(minY, y), Math.max(maxX, x), Math.max(maxY, y)];
  }
  return {
    centre: [(minX + maxX) / 2, (minY + maxY) / 2, 0],
    width: maxX - minX + 2 * margin,
    height: maxY - minY + 2 * margin,
  };
}

// written so that the two ends of a movement are exactly the two shapes
const mix = (a: number, b: number, t: number): number => a * (1 - t) + b * t;

/** Between which two shapes a knot is, when it is tightened by `amount` from 0 (as tied) to 1 (tight), and how far. */
function place(tightening: Tightening, amount: number): [from: number, to: number, t: number] {
  const last = tightening.shapes.length - 1;
  const at = Math.min(Math.max(amount, 0), 1) * last;
  const from = Math.min(Math.floor(at), last - 1);
  return [from, from + 1, at - from];
}

/**
 * The shape of each rope when the knot is tightened by `amount`, from 0 (as it was tied) to 1 (tight), as
 * points at equal distances along the rope. It passes through every shape of the tightening, and between
 * two of them goes smoothly: without a start or a stop at each.
 */
export function shapeAt(tightening: Tightening, amount: number): Point3[][] {
  const [from, to, t] = place(tightening, amount);
  const { shapes } = tightening;
  const [before, a, b, after] = [
    shapes[Math.max(from - 1, 0)] as readonly Point3[],
    shapes[from] as readonly Point3[],
    shapes[to] as readonly Point3[],
    shapes[Math.min(to + 1, shapes.length - 1)] as readonly Point3[],
  ];
  // the curve through four values that are equally far apart in time, between the second and the third
  const through = (p0: number, p1: number, p2: number, p3: number): number =>
    0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  const points = a.map((point, i): Point3 => {
    const [p0, p2, p3] = [before[i] as Point3, b[i] as Point3, after[i] as Point3];
    return [
      through(p0[0], point[0], p2[0], p3[0]),
      through(p0[1], point[1], p2[1], p3[1]),
      through(p0[2], point[2], p2[2], p3[2]),
    ];
  });
  keptApart(points, a, b, t, tightening.diameters, tightening.ranges);
  return tightening.ranges.map(([first, last], which) =>
    evenly(points.slice(first, last + 1), tightening.counts[which] as number),
  );
}

/**
 * How near two strands of a rope may come as it goes from one shape to the next, in diameters: as near as in
 * a shape, where the rope is pressed thinner where it bears on itself, and a little more.
 */
const NEAREST = 0.86;
/** How many boxes at most are kept in a row of numbers, to look for the places of a rope that are near each other. */
const MOST_BOXES = 2_000_000;
/**
 * How many times at most the places that come too near are moved apart: moving two apart may bring one of them
 * too near a third, as where a strand lies between two others, and it is gone over again until none is.
 */
const MOST_PASSES = 12;

/**
 * Keeps the rope from passing through itself between two shapes: each shape keeps the rope out of itself,
 * but a point going straight from its place in one to its place in the next may go through another strand.
 * Two places of the rope that come too near are moved apart, along the way they lie apart in the two shapes
 * either side, so that each stays on the side of the other it is on in both. Changes `points`. `ranges` says
 * which points are of each rope, of several, and `diameters` how thick each is: a rope is kept out of the
 * others as out of itself, two places as near as half the thickness of each of their ropes.
 */
function keptApart(
  points: Point3[],
  a: readonly Point3[],
  b: readonly Point3[],
  t: number,
  diameters: readonly number[],
  ranges: readonly (readonly [first: number, last: number])[],
): void {
  const n = points.length;
  if (n < 3) return;
  const ropeOf = new Int32Array(n);
  ranges.forEach(([first, last], which) => ropeOf.fill(which, first, last + 1));
  const thick = ranges.map((_, which) => diameters[which] ?? diameters[0] ?? 1);
  // how near two places may come, by the ropes they are of; and the most that is, which the boxes are as wide as
  const nearest = thick.map((one) => thick.map((other) => NEAREST * ((one + other) / 2)));
  const least = Math.max(...nearest.flat());
  const step =
    Math.hypot(...[0, 1, 2].map((c) => (points[1] as Point3)[c]! - (points[0] as Point3)[c]!)) || (thick[0] as number);
  // nearer than this along its rope, two places are neighbours, and may be as near as they like
  const neighbours = thick.map((each) => Math.ceil((0.95 * Math.PI * each) / step));
  for (let pass = 0; pass < MOST_PASSES; pass++) {
    // the boxes the points are in, each as wide as two places may be near: numbered, so that a box and those
    // round it are found without writing their names
    let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const boxes = new Int32Array(3 * n);
    for (let i = 0; i < n; i++) {
      const point = points[i] as Point3;
      const [x, y, z] = [Math.floor(point[0] / least), Math.floor(point[1] / least), Math.floor(point[2] / least)];
      boxes[3 * i] = x;
      boxes[3 * i + 1] = y;
      boxes[3 * i + 2] = z;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (z < z0) z0 = z;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
      if (z > z1) z1 = z;
    }
    // one more box all round, so that the boxes beside the outermost have numbers of their own
    const [wide, high, deep] = [x1 - x0 + 3, y1 - y0 + 3, z1 - z0 + 3];
    // the points of each box, from the first along the rope: each box says its first, each point the next in its box
    const many = wide * high * deep > MOST_BOXES;
    const first: Int32Array | Map<number, number> = many ? new Map() : new Int32Array(wide * high * deep).fill(-1);
    const next = new Int32Array(n);
    for (let i = n - 1; i >= 0; i--) {
      const k =
        (((boxes[3 * i + 2] as number) - z0 + 1) * high + ((boxes[3 * i + 1] as number) - y0 + 1)) * wide +
        ((boxes[3 * i] as number) - x0 + 1);
      if (first instanceof Map) {
        next[i] = first.get(k) ?? -1;
        first.set(k, i);
      } else {
        next[i] = first[k] as number;
        first[k] = i;
      }
    }
    let moved = false;
    for (let i = 0; i < n; i++) {
      const home = points[i] as Point3;
      const [cx, cy, cz] = [Math.floor(home[0] / least), Math.floor(home[1] / least), Math.floor(home[2] / least)];
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx;
        if (x < x0 - 1 || x > x1 + 1) continue; // a point pushed out of every box of this pass has no neighbours
        for (let dy = -1; dy <= 1; dy++) {
          const y = cy + dy;
          if (y < y0 - 1 || y > y1 + 1) continue;
          for (let dz = -1; dz <= 1; dz++) {
            const z = cz + dz;
            if (z < z0 - 1 || z > z1 + 1) continue;
            const k = ((z - z0 + 1) * high + (y - y0 + 1)) * wide + (x - x0 + 1);
            for (
              let j = first instanceof Map ? (first.get(k) ?? -1) : (first[k] as number);
              j >= 0;
              j = next[j] as number
            ) {
              // each pair once; and of one rope, only places that are not neighbours along it
              const rope = ropeOf[i] as number;
              if (j <= i || (ropeOf[j] === rope && j < i + (neighbours[rope] as number))) continue;
              const near = (nearest[rope] as number[])[ropeOf[j] as number] as number;
              const [p, q] = [points[i] as Point3, points[j] as Point3];
              const now = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
              // plainly too far, told without a root; and then exactly
              if (now[0] * now[0] + now[1] * now[1] + now[2] * now[2] > near * near * 1.000001) continue;
              if (Math.hypot(...now) >= near) continue;
              // the way they lie apart in the shapes either side
              const [ai, aj, bi, bj] = [a[i], a[j], b[i], b[j]] as Point3[];
              const way = [0, 1, 2].map((c) => mix(aj![c]! - ai![c]!, bj![c]! - bi![c]!, t)) as [
                number,
                number,
                number,
              ];
              const long = Math.hypot(...way);
              const unit = long > 1e-6 ? way.map((v) => v / long) : now.map((v) => v / (Math.hypot(...now) || 1));
              const apart = now[0] * unit[0]! + now[1] * unit[1]! + now[2] * unit[2]!;
              // no nearer than they may be, nor than they are in the two shapes: a shape is left as it is
              const [inA, inB] = [
                Math.hypot(...[0, 1, 2].map((c) => aj![c]! - ai![c]!)),
                Math.hypot(...[0, 1, 2].map((c) => bj![c]! - bi![c]!)),
              ];
              const allowed = Math.min(near, mix(inA, inB, t));
              if (apart >= allowed) continue;
              const push = (allowed - apart) / 2;
              const [ux, uy, uz] = [unit[0]! * push, unit[1]! * push, unit[2]! * push];
              points[i] = [p[0] - ux, p[1] - uy, p[2] - uz];
              points[j] = [q[0] + ux, q[1] + uy, q[2] + uz];
              moved = true;
            }
          }
        }
      }
    }
    if (!moved) return;
  }
}

/** What the view takes in when the knot is tightened by `amount`. */
export function windowAt(tightening: Tightening, amount: number): Window {
  const [from, to, t] = place(tightening, amount);
  const [a, b] = [tightening.windows[from] as Window, tightening.windows[to] as Window];
  return {
    centre: [mix(a.centre[0], b.centre[0], t), mix(a.centre[1], b.centre[1], t), mix(a.centre[2], b.centre[2], t)],
    width: mix(a.width, b.width, t),
    height: mix(a.height, b.height, t),
  };
}

/** Slow at both ends and quick between them: how far along a movement is, from how much of its time has passed. */
export function eased(time: number): number {
  const t = Math.min(Math.max(time, 0), 1);
  return t * t * (3 - 2 * t);
}

/** Where the standing part of the first rope comes into the knot when it is tightened by `amount`, along the rope. */
export function entryAt(tightening: Tightening, amount: number): number {
  const [from, to, t] = place(tightening, amount);
  const [a, b] = [tightening.entries[from] as number, tightening.entries[to] as number];
  return a + (b - a) * t;
}
