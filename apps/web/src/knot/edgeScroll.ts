/**
 * A row that scrolls by itself while the mouse is held near one of its ends: towards that end, faster the
 * nearer the pointer is to it, and not at all between. Only for a mouse: a finger scrolls the row itself. And
 * not for a person who has asked for less movement.
 */

/** How near an end of the row, in CSS pixels, the pointer must be for it to scroll; and how fast it goes at most, in pixels a second. */
export const EDGE = 96;
export const FASTEST = 600;

/**
 * How fast a row `width` wide scrolls with the pointer at `x` across it, in pixels a second: towards the end it is
 * near, faster the nearer; negative towards the start. Nothing between the two ends, nor outside the row. In a
 * narrow row the ends take a third of it each at most.
 */
export function edgeSpeed(x: number, width: number, edge = EDGE, fastest = FASTEST): number {
  if (!(width > 0) || x < 0 || x > width) return 0;
  const zone = Math.min(edge, width / 3);
  const near = (from: number): number => Math.max(0, (zone - from) / zone) ** 2 * fastest;
  return near(width - x) - near(x);
}

/**
 * Makes a row scroll by itself near its ends, as a ref: it gives back what undoes it, which React calls when the
 * row goes.
 */
export function edgeScrolling(row: HTMLElement | null): (() => void) | undefined {
  if (!row) return undefined;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let speed = 0;
  let request = 0;
  let last = 0;
  // what is less than a pixel is kept until it comes to one: a row scrolls only by whole pixels
  let carry = 0;
  const step = (now: number): void => {
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    const most = row.scrollWidth - row.clientWidth;
    // come to rest, or to the end it was going to
    if (speed === 0 || (speed < 0 && row.scrollLeft <= 0) || (speed > 0 && row.scrollLeft >= most - 0.5)) {
      request = 0;
      carry = 0;
      return;
    }
    carry += speed * seconds;
    const whole = Math.trunc(carry);
    if (whole !== 0) {
      row.scrollLeft += whole;
      carry -= whole;
    }
    request = requestAnimationFrame(step);
  };
  const move = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' || still.matches) return;
    const box = row.getBoundingClientRect();
    speed = edgeSpeed(event.clientX - box.left, box.width);
    if (speed !== 0 && request === 0) {
      last = performance.now();
      request = requestAnimationFrame(step);
    }
  };
  const leave = (): void => {
    speed = 0;
  };
  row.addEventListener('pointermove', move);
  row.addEventListener('pointerleave', leave);
  return () => {
    row.removeEventListener('pointermove', move);
    row.removeEventListener('pointerleave', leave);
    cancelAnimationFrame(request);
  };
}
