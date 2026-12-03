/**
 * A row that scrolls by itself while the mouse is held near one of its ends: towards that end, faster the
 * nearer the pointer is to it, and not at all between. It gathers speed and loses it over a moment, as a hand
 * would move it, rather than jumping from one speed to the next. Only for a mouse: a finger scrolls the row
 * itself. And not for a person who has asked for less movement.
 */

/** How near an end of the row, in CSS pixels, the pointer must be for it to scroll. */
export const EDGE = 140;
/**
 * How fast it goes, in pixels a second: as soon as the pointer is near enough, a pace that is seen to move, a few
 * pixels a picture; and at the very end, fast enough to cross the row in a second or so.
 */
export const SLOWEST = 260;
export const FASTEST = 1200;
/** Over how long, in seconds, the row comes most of the way to the speed the pointer asks for. */
export const EASE = 0.12;
/** Below what speed, in pixels a second, a row that is no longer asked to move comes to rest. */
const AT_REST = 20;

/**
 * How fast a row `width` wide is asked to scroll with the pointer at `x` across it, in pixels a second: towards
 * the end it is near, from `SLOWEST` where it comes near enough to `FASTEST` at the very end; negative towards
 * the start. Nothing between the two ends, nor outside the row. In a narrow row the ends take a quarter of it
 * each at most.
 */
export function edgeSpeed(x: number, width: number, edge = EDGE): number {
  if (!(width > 0) || x < 0 || x > width) return 0;
  const zone = Math.min(edge, width / 4);
  const near = (from: number): number => (from >= zone ? 0 : SLOWEST + ((FASTEST - SLOWEST) * (zone - from)) / zone);
  return near(width - x) - near(x);
}

/** The speed a row has come to, some seconds after it was going at `speed` and was asked to go at `wanted`. */
export function easedSpeed(speed: number, wanted: number, seconds: number): number {
  return wanted + (speed - wanted) * Math.exp(-Math.max(seconds, 0) / EASE);
}

/**
 * Makes a row scroll by itself near its ends, as a ref: it gives back what undoes it, which React calls when the
 * row goes.
 */
export function edgeScrolling(row: HTMLElement | null): (() => void) | undefined {
  if (!row) return undefined;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  // the speed the pointer asks for, and the speed the row has come to
  let wanted = 0;
  let speed = 0;
  let request = 0;
  let last = 0;
  // where the row is, to a part of a pixel: it is drawn at whole pixels, and moves smoothly only if what is less
  // than one is kept
  let at = 0;
  const step = (now: number): void => {
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    speed = easedSpeed(speed, wanted, seconds);
    const most = row.scrollWidth - row.clientWidth;
    // the person may have scrolled it meanwhile: it goes on from where it is
    if (Math.abs(at - row.scrollLeft) >= 1) at = row.scrollLeft;
    at = Math.min(Math.max(at + speed * seconds, 0), most);
    row.scrollLeft = at;
    // come to rest, or to the end it was going to
    const resting = wanted === 0 && Math.abs(speed) < AT_REST;
    if (resting || (speed < 0 && at <= 0) || (speed > 0 && at >= most)) {
      request = 0;
      speed = 0;
      return;
    }
    request = requestAnimationFrame(step);
  };
  const move = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' || still.matches) return;
    const box = row.getBoundingClientRect();
    wanted = edgeSpeed(event.clientX - box.left, box.width);
    if (wanted !== 0 && request === 0) {
      last = performance.now();
      at = row.scrollLeft;
      request = requestAnimationFrame(step);
    }
  };
  const leave = (): void => {
    wanted = 0;
  };
  row.addEventListener('pointermove', move);
  row.addEventListener('pointerleave', leave);
  return () => {
    row.removeEventListener('pointermove', move);
    row.removeEventListener('pointerleave', leave);
    cancelAnimationFrame(request);
  };
}
