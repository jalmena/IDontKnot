import { expect, it } from 'vitest';
import { EDGE, edgeSpeed, FASTEST } from '../src/knot/edgeScroll.ts';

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

it('scrolls faster the nearer the pointer is to the end, as fast as it goes at the very end', () => {
  const width = 1200;
  const speeds = [EDGE * 0.75, EDGE / 2, EDGE / 4, 0].map((from) => edgeSpeed(width - from, width));
  speeds.slice(1).forEach((speed, i) => expect(speed).toBeGreaterThan(speeds[i] as number));
  expect(edgeSpeed(width, width)).toBe(FASTEST);
  expect(edgeSpeed(0, width)).toBe(-FASTEST);
  // and it begins gently, without a jump where the pointer comes near enough
  expect(edgeSpeed(width - EDGE + 1, width)).toBeLessThan(FASTEST / 100);
});

it('leaves the middle of a narrow row still: each end takes a third of it at most', () => {
  const width = 150;
  expect(edgeSpeed(width / 2, width)).toBe(0);
  expect(edgeSpeed(width / 3 + 1, width)).toBe(0);
  expect(edgeSpeed(width / 3 - 1, width)).toBeLessThan(0);
  expect(edgeSpeed(10, 0)).toBe(0);
});
