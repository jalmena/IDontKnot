import { expect, it } from 'vitest';
import { EASE, EDGE, easedSpeed, edgeSpeed, FASTEST, SLOWEST } from '../src/knot/edgeScroll.ts';

it('scrolls a row only with the pointer near one of its ends, towards that end', () => {
  const width = 1200;
  // between the ends, nothing
  for (const x of [EDGE, width / 2, width - EDGE]) expect(edgeSpeed(x, width)).toBe(0);
  // near the end, towards it; near the start, back
  expect(edgeSpeed(width - 10, width)).toBeGreaterThan(0);
  expect(edgeSpeed(10, width)).toBeLessThan(0);
  // outside the row, nothing
  expect(edgeSpeed(-1, width)).toBe(0);
  expect(edgeSpeed(width + 1, width)).toBe(0);
});

it('goes at a pace that is seen as soon as the pointer is near enough, and faster the nearer, up to the very end', () => {
  const width = 1200;
  // a few pixels a picture, not one now and then
  expect(edgeSpeed(width - EDGE + 1, width)).toBeGreaterThanOrEqual(SLOWEST);
  expect(SLOWEST / 60).toBeGreaterThan(4);
  const speeds = [EDGE * 0.75, EDGE / 2, EDGE / 4, 0].map((from) => edgeSpeed(width - from, width));
  speeds.slice(1).forEach((speed, i) => expect(speed).toBeGreaterThan(speeds[i] as number));
  expect(edgeSpeed(width, width)).toBe(FASTEST);
  expect(edgeSpeed(0, width)).toBe(-FASTEST);
  // fast enough at the end to cross a row of a laptop in a second or so
  expect(FASTEST).toBeGreaterThanOrEqual(1000);
});

it('leaves the middle of a narrow row still: each end takes a quarter of it at most', () => {
  const width = 200;
  expect(edgeSpeed(width / 2, width)).toBe(0);
  expect(edgeSpeed(width / 4 + 1, width)).toBe(0);
  expect(edgeSpeed(width / 4 - 1, width)).toBeLessThan(0);
  expect(edgeSpeed(10, 0)).toBe(0);
});

it('gathers speed and loses it over a moment, never past the speed asked for', () => {
  // from rest, most of the way in a few times its ease, and never beyond
  let speed = 0;
  const seen: number[] = [];
  for (let frame = 0; frame < 60; frame++) {
    speed = easedSpeed(speed, 800, 1 / 60);
    seen.push(speed);
  }
  seen.slice(1).forEach((each, i) => expect(each).toBeGreaterThan(seen[i] as number));
  expect(seen.at(-1)).toBeLessThanOrEqual(800);
  expect(easedSpeed(0, 800, EASE)).toBeCloseTo(800 * (1 - Math.exp(-1)), 6);
  expect(easedSpeed(0, 800, 5 * EASE)).toBeGreaterThan(0.99 * 800);
  // the same however the time is cut into pictures
  expect(easedSpeed(easedSpeed(0, 800, 0.05), 800, 0.05)).toBeCloseTo(easedSpeed(0, 800, 0.1), 9);
  // and to rest again
  expect(easedSpeed(800, 0, 5 * EASE)).toBeLessThan(8);
});
