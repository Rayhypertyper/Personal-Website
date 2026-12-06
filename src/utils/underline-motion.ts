/** Where the underline rests under a link: its two ends and its top, in px from the nav's corner. */
export type UnderlineSpan = { left: number; right: number; top: number };

/** A value a track passes through at `at` ms, and its speed there, in px per ms. */
type Key = { at: number; value: number; slope: number };
type Track = readonly Key[];
type Tracks = { left: Track; right: Track; top: Track };
type Ends = { left: Key; right: Key; top: Key };

// The bar is drawn this wide and scaled to its span (the stylesheet gives it the same width).
export const UNDERLINE_BASE_WIDTH = 100;

// The slide reaches its overshoot sooner over a short hop than a long one, in ms.
const TRAVEL_MS = { base: 120, perPx: 0.3, min: 140, max: 200 };
// How far past the link both ends run, as a share of the distance, in px at most.
const OVERSHOOT = { share: 0.09, maxPx: 12 };
// After the front end stops, the back end runs on this much further, squeezing the bar from behind,
// as a share of the distance and at most a share of the link's width.
const SQUISH = { share: 0.08, ofWidth: 0.1 };
const SQUISH_MS = 60;
// How long each end takes to come back from its furthest point. The back end's return is the bar
// growing back to its width out of the squeeze, which is kept slow.
const FRONT_SETTLE_MS = 200;
const BACK_SETTLE_MS = 340;
// An end sets off at this share of its average speed to its first stop, and when it has to turn
// back, keeps this share of the speed it had.
const LAUNCH = 1;
const TURN_CARRY = 0.5;
// Appearing, the bar grows out from the link's middle, a little past its ends and back.
const GROW = { peakMs: 140, settleMs: 160, share: 0.1 };
const SHRINK_MS = 180;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

// The value and speed of a track at `time`, joining its keys with cubic Hermite curves, so each end
// keeps its speed through every key.
function sample(track: Track, time: number): Key {
  const first = track[0];
  const last = track[track.length - 1];
  if (time <= first.at) return { ...first, at: time };
  if (time >= last.at) return { at: time, value: last.value, slope: 0 };
  const next = track.findIndex((key) => key.at >= time);
  const from = track[next - 1];
  const to = track[next];
  const span = to.at - from.at;
  const s = (time - from.at) / span;
  const s2 = s * s;
  const s3 = s2 * s;
  const value = (2 * s3 - 3 * s2 + 1) * from.value + (s3 - 2 * s2 + s) * span * from.slope
    + (-2 * s3 + 3 * s2) * to.value + (s3 - s2) * span * to.slope;
  const slope = ((6 * s2 - 6 * s) * from.value + (3 * s2 - 4 * s + 1) * span * from.slope
    + (-6 * s2 + 6 * s) * to.value + (3 * s2 - 2 * s) * span * to.slope) / span;
  return { at: time, value, slope };
}

// The speed an end sets off at toward `target`. An end already moving that way keeps its speed, so a
// new link mid-slide bends the motion instead of restarting it; one turning back keeps some of its
// momentum, but still answers at once.
function launchSlope(from: Key, target: number, duration: number) {
  const push = (LAUNCH * (target - from.value)) / duration;
  const limit = (2.5 * Math.abs(target - from.value)) / duration;
  const turning = from.slope * push < 0;
  const keep = turning ? push + from.slope * TURN_CARRY : Math.abs(from.slope) > Math.abs(push) ? from.slope : push;
  return clamp(keep, -limit, limit);
}

// A stop on a track. An end comes to a halt there unless it is given a speed.
type Stop = { at: number; value: number; slope?: number };

// A track from where an end is now, through `stops`, coming to rest at the last.
function trackFrom(from: Key, [first, ...rest]: [Stop, ...Stop[]]): Track {
  return [
    { at: 0, value: from.value, slope: launchSlope(from, first.value, first.at) },
    ...[first, ...rest].map(({ at, value, slope = 0 }) => ({ at, value, slope })),
  ];
}

// The slide to another link: both ends run past it together, the front end turns back first while
// the back end runs on, squeezing the bar, and then the bar settles to the link's width.
function slide(from: Ends, to: UnderlineSpan): Tracks {
  const fromMiddle = (from.left.value + from.right.value) / 2;
  const toMiddle = (to.left + to.right) / 2;
  const direction = toMiddle >= fromMiddle ? 1 : -1;
  const distance = Math.abs(toMiddle - fromMiddle);
  const overshoot = Math.min(distance * OVERSHOOT.share, OVERSHOOT.maxPx);
  const squish = Math.min(distance * SQUISH.share, (to.right - to.left) * SQUISH.ofWidth);
  const travel = clamp(TRAVEL_MS.base + distance * TRAVEL_MS.perPx, TRAVEL_MS.min, TRAVEL_MS.max);
  const frontSide = direction > 0 ? "right" : "left";
  const backSide = direction > 0 ? "left" : "right";

  const front = trackFrom(from[frontSide], [
    { at: travel, value: to[frontSide] + direction * overshoot },
    { at: travel + FRONT_SETTLE_MS, value: to[frontSide] },
  ]);
  const back = trackFrom(from[backSide], [
    // Still moving as the front end stops, at the speed that carries it on into the squeeze.
    { at: travel, value: to[backSide] + direction * overshoot, slope: (1.5 * direction * squish) / SQUISH_MS },
    { at: travel + SQUISH_MS, value: to[backSide] + direction * (overshoot + squish) },
    { at: travel + SQUISH_MS + BACK_SETTLE_MS, value: to[backSide] },
  ]);
  const top = trackFrom(from.top, [{ at: travel, value: to.top }]);
  return direction > 0 ? { left: back, right: front, top } : { left: front, right: back, top };
}

function grow(to: UnderlineSpan): Tracks {
  const middle = (to.left + to.right) / 2;
  const past = (to.right - to.left) * GROW.share;
  const start: Key = { at: 0, value: middle, slope: 0 };
  return {
    left: trackFrom(start, [
      { at: GROW.peakMs, value: to.left - past },
      { at: GROW.peakMs + GROW.settleMs, value: to.left },
    ]),
    right: trackFrom(start, [
      { at: GROW.peakMs, value: to.right + past },
      { at: GROW.peakMs + GROW.settleMs, value: to.right },
    ]),
    top: [{ at: 0, value: to.top, slope: 0 }],
  };
}

function shrink(from: Ends): Tracks {
  const middle = (from.left.value + from.right.value) / 2;
  return {
    left: trackFrom(from.left, [{ at: SHRINK_MS, value: middle }]),
    right: trackFrom(from.right, [{ at: SHRINK_MS, value: middle }]),
    top: [{ ...from.top, at: 0, slope: 0 }],
  };
}

const lastKeyTime = (tracks: Tracks) =>
  Math.max(...[tracks.left, tracks.right, tracks.top].map((track) => track[track.length - 1].at));

/**
 * Moves an underline bar between links. `moveTo` slides it to a link (or grows it in, or shrinks it
 * away for none); `place` puts it there at once.
 */
export function createUnderlineMotion(bar: HTMLElement) {
  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
  let ends: Ends | null = null;
  let resting: UnderlineSpan | null = null;
  let tracks: Tracks | null = null;
  let startTime = 0;
  let frame = 0;

  const draw = ({ left, right, top }: Ends) => {
    const width = Math.max(0, right.value - left.value);
    bar.style.transform =
      `translate(${left.value}px, ${top.value}px) scaleX(${width / UNDERLINE_BASE_WIDTH})`;
  };

  const restAt = (span: UnderlineSpan): Ends => ({
    left: { at: 0, value: span.left, slope: 0 },
    right: { at: 0, value: span.right, slope: 0 },
    top: { at: 0, value: span.top, slope: 0 },
  });

  const show = (shown: boolean) => {
    if (shown) bar.dataset.shown = "";
    else delete bar.dataset.shown;
  };

  const advance = (time: number) => {
    if (!tracks) return;
    const elapsed = time - startTime;
    ends = { left: sample(tracks.left, elapsed), right: sample(tracks.right, elapsed), top: sample(tracks.top, elapsed) };
    draw(ends);
    if (elapsed < lastKeyTime(tracks)) {
      frame = requestAnimationFrame(advance);
      return;
    }
    tracks = null;
    if (resting) ends = restAt(resting);
  };

  const run = (next: Tracks) => {
    cancelAnimationFrame(frame);
    tracks = next;
    startTime = performance.now();
    frame = requestAnimationFrame(advance);
  };

  // Where the ends are right now, and how fast they are going.
  const current = (): Ends | null => {
    if (!tracks || !ends) return ends;
    const elapsed = performance.now() - startTime;
    return { left: sample(tracks.left, elapsed), right: sample(tracks.right, elapsed), top: sample(tracks.top, elapsed) };
  };

  const place = (span: UnderlineSpan | null) => {
    cancelAnimationFrame(frame);
    tracks = null;
    resting = span;
    show(Boolean(span));
    if (!span) return;
    ends = restAt(span);
    draw(ends);
  };

  const moveTo = (span: UnderlineSpan | null) => {
    // A bar on show, or still shrinking away, moves on from where it is; a hidden one grows in.
    const from = resting || tracks ? current() : null;
    if (reducedMotion.matches) {
      place(span);
      return;
    }
    resting = span;
    show(Boolean(span));
    if (span) run(from ? slide(from, span) : grow(span));
    else if (from) run(shrink(from));
  };

  return {
    place,
    moveTo,
    /** Where the bar rests (or is headed), or null while it is hidden. */
    get resting() {
      return resting;
    },
    stop: () => cancelAnimationFrame(frame),
  };
}
