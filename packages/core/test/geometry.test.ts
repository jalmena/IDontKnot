/**
 * From geometry to topology: a curve in space must give a diagram whose invariants do not depend
 * on how the curve is turned before it is looked at.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  checkStructure,
  closedBraid,
  diagramFromGeometry,
  embed,
  jonesPolynomial,
  torusBraidWord,
  torusKnot,
  torusLink,
  type Point3,
  type Polyline,
} from '../src/index.ts';

/** Turn about the z axis by `spin`, then tip about the x axis by `tilt`. */
function turned(curve: Polyline, spin: number, tilt: number): Polyline {
  const [cs, ss, ct, st] = [Math.cos(spin), Math.sin(spin), Math.cos(tilt), Math.sin(tilt)];
  const points = curve.points.map(([x, y, z]): Point3 => {
    const [x1, y1] = [x * cs - y * ss, x * ss + y * cs];
    return [x1, y1 * ct - z * st, y1 * st + z * ct];
  });
  return { ...curve, points };
}

describe.each([
  [2, 3],
  [2, 5],
  [3, 4],
  [2, 7],
  [3, 5],
])('the (%i, %i) torus knot', (p, q) => {
  const extraction = diagramFromGeometry([torusKnot(p, q)]);
  const fromBraid = jonesPolynomial(closedBraid(torusBraidWord(p, q), p));

  it('is seen in general position', () => {
    expect(extraction.issues).toEqual([]);
  });

  it('gives a valid diagram that can be drawn on a sphere', () => {
    expect(checkStructure(extraction.diagram)).toEqual([]);
    expect(embed(extraction.diagram).genus).toBe(0);
  });

  it('has (p - 1) q crossings, all positive', () => {
    expect(extraction.diagram.crossings).toHaveLength((p - 1) * q);
    expect(extraction.diagram.crossings.every((crossing) => crossing.sign === 1)).toBe(true);
  });

  it('has the Jones polynomial of the corresponding closed braid', () => {
    expect(jonesPolynomial(extraction.diagram)).toEqual(fromBraid);
  });
});

it('gives the same polynomial however the curve is turned', () => {
  const knot = torusKnot(2, 3);
  const expected = jonesPolynomial(closedBraid([1, 1, 1], 2));
  fc.assert(
    fc.property(
      fc.double({ min: 0, max: 6.28, noNaN: true }),
      fc.double({ min: -0.6, max: 0.6, noNaN: true }),
      (spin, tilt) => {
        const extraction = diagramFromGeometry([turned(knot, spin, tilt)]);
        fc.pre(extraction.issues.length === 0);
        expect(embed(extraction.diagram).genus).toBe(0);
        expect(jonesPolynomial(extraction.diagram)).toEqual(expected);
      },
    ),
    { numRuns: 60 },
  );
});

describe('two linked circles', () => {
  const n = 48;
  const flat: Point3[] = Array.from({ length: n }, (_, k) => {
    const a = (2 * Math.PI * (k + 0.21)) / n;
    return [Math.cos(a), Math.sin(a), 0];
  });
  const upright: Point3[] = Array.from({ length: n }, (_, k) => {
    const a = (2 * Math.PI * (k + 0.43)) / n;
    return [1 + Math.cos(a), 0.5 * Math.sin(a), Math.sin(a)];
  });
  const extraction = diagramFromGeometry([
    { id: 'a', closed: true, points: flat },
    { id: 'b', closed: true, points: upright },
  ]);

  it('cross twice with the same sign', () => {
    expect(extraction.issues).toEqual([]);
    expect(extraction.diagram.crossings).toHaveLength(2);
    expect(Math.abs(extraction.diagram.crossings.reduce((sum, c) => sum + c.sign, 0))).toBe(2);
  });

  it('form a Hopf link', () => {
    const hopf = [jonesPolynomial(closedBraid([1, 1], 2)), jonesPolynomial(closedBraid([-1, -1], 2))];
    expect(hopf).toContainEqual(jonesPolynomial(extraction.diagram));
  });
});

describe.each([
  [2, 2, 2],
  [2, 4, 2],
  [4, 2, 2],
  [3, 3, 3],
  [2, 6, 2],
  [3, 6, 3],
  [4, 6, 2],
])('the (%i, %i) torus link', (p, q, loops) => {
  const curves = torusLink(p, q);
  const extraction = diagramFromGeometry(curves);

  it('has as many loops as the greatest common divisor of p and q', () => {
    expect(curves).toHaveLength(loops);
    expect(closedBraid(torusBraidWord(p, q), p).components).toHaveLength(loops);
  });

  it('gives a valid diagram with (p - 1) q positive crossings', () => {
    expect(extraction.issues).toEqual([]);
    expect(checkStructure(extraction.diagram)).toEqual([]);
    expect(embed(extraction.diagram).genus).toBe(0);
    expect(extraction.diagram.crossings).toHaveLength((p - 1) * q);
    expect(extraction.diagram.crossings.every((crossing) => crossing.sign === 1)).toBe(true);
  });

  it('has the Jones polynomial of the corresponding closed braid', () => {
    expect(jonesPolynomial(extraction.diagram)).toEqual(jonesPolynomial(closedBraid(torusBraidWord(p, q), p)));
  });
});

it('gives one loop, the torus knot, when p and q are coprime', () => {
  expect(torusLink(3, 4)).toEqual([torusKnot(3, 4)]);
});

it('reports strands that touch where they cross', () => {
  const extraction = diagramFromGeometry([
    {
      id: 'a',
      closed: false,
      points: [
        [-1, 0, 0],
        [1, 0, 0],
      ],
    },
    {
      id: 'b',
      closed: false,
      points: [
        [0, -1, 0],
        [0, 1, 0],
      ],
    },
  ]);
  expect(extraction.issues.map((issue) => issue.kind)).toEqual(['touching']);
  expect(extraction.diagram.crossings).toHaveLength(0);
});

it('reads over and under from depth', () => {
  const { diagram } = diagramFromGeometry([
    {
      id: 'a',
      closed: false,
      points: [
        [-1, 0, 1],
        [1, 0, 1],
      ],
    },
    {
      id: 'b',
      closed: false,
      points: [
        [0, -1, 0],
        [0, 1, 0],
      ],
    },
  ]);
  expect(diagram.strands).toEqual({ a: [['c1', 'o']], b: [['c1', 'u']] });
  expect(diagram.crossings).toEqual([{ id: 'c1', sign: 1 }]); // a runs along +x over b running along +y
});

describe('a long curve, whose segments are tried only against those over the same part of the drawing', () => {
  // a curve that wanders, crossing itself a great deal: its numbers come one from the other, the same every time
  let seed = 7;
  const random = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const wander = (count: number): Point3[] => {
    const points: Point3[] = [[0, 0, 0]];
    let heading = 0;
    for (let i = 1; i < count; i++) {
      // round and round, and a little astray: it comes back over itself again and again
      heading += 0.35 + (random() - 0.5) * 1.6;
      const before = points[i - 1] as Point3;
      points.push([before[0] + 0.5 * Math.cos(heading), before[1] + 0.5 * Math.sin(heading), random() * 3 + i * 1e-3]);
    }
    return points;
  };
  /** The crossings of a curve seen from +z, every segment tried against every other: where along each, and which is over. */
  const everyPair = (points: readonly Point3[]): [number, number, boolean][] => {
    const crossings: [number, number, boolean][] = [];
    for (let i = 0; i + 1 < points.length; i++) {
      for (let j = i + 2; j + 1 < points.length; j++) {
        const [a, b, c, d] = [points[i], points[i + 1], points[j], points[j + 1]] as Point3[];
        const [rx, ry, qx, qy] = [b![0] - a![0], b![1] - a![1], d![0] - c![0], d![1] - c![1]];
        const denominator = rx * qy - ry * qx;
        if (Math.abs(denominator) < 1e-14) continue;
        const [dx, dy] = [c![0] - a![0], c![1] - a![1]];
        const [u, v] = [(dx * qy - dy * qx) / denominator, (dx * ry - dy * rx) / denominator];
        if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
        crossings.push([i + u, j + v, a![2] + u * (b![2] - a![2]) > c![2] + v * (d![2] - c![2])]);
      }
    }
    return crossings;
  };

  it.each([80, 400, 1500])('finds every crossing of %i segments, each once, as trying every pair does', (count) => {
    const points = wander(count);
    const expected = everyPair(points);
    const { diagram, visits, issues } = diagramFromGeometry([{ id: 'rope', closed: false, points }]);
    expect(issues).toEqual([]);
    expect(diagram.crossings).toHaveLength(expected.length);
    expect(expected.length).toBeGreaterThan(count / 20);
    // each crossing is met twice along the rope, at the two places every pair finds, once over and once under
    const met = (visits['rope'] ?? []).map((visit) => `${visit.at.toFixed(9)}${visit.pass}`).sort();
    const sought = expected
      .flatMap(([first, second, over]) => [
        `${first.toFixed(9)}${over ? 'o' : 'u'}`,
        `${second.toFixed(9)}${over ? 'u' : 'o'}`,
      ])
      .sort();
    expect(met).toEqual(sought);
  });
});
