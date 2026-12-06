// How long the easeOutBack curve takes at its own pace.
const DURATION_MS = 1100;
// How much faster than that the page runs up to the turning point; the settle back keeps its pace.
const APPROACH_SPEEDUP = 1.7;
const MAX_OVERSHOOT_PX = 80;
const MAX_OVERSHOOT_SHARE = 0.08;
// How long the page takes to come back up off the runway when the reader cuts a bounce short.
const SETTLE_MS = 220;
const CANCEL_EVENTS = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

let stopRunning: (() => void) | null = null;
let runway: HTMLDivElement | null = null;

// The peak of easeOutBack, past 1, for a given overshoot constant.
const peakOvershoot = (s: number) => (4 * s ** 3) / (27 * (s + 1) ** 2);

// Picks the easeOutBack constant whose overshoot comes to `share` of the distance.
const backConstantFor = (share: number) => {
  let low = 0;
  let high = 4;
  for (let step = 0; step < 24; step += 1) {
    const mid = (low + high) / 2;
    if (peakOvershoot(mid) < share) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
};

const easeOutBack = (s: number) => (t: number) => {
  const u = t - 1;
  return 1 + (s + 1) * u ** 3 + s * u ** 2;
};

// easeOutBack for the constant `s`, with the run up to its turning point sped up.
// The speed is zero at the turn, so the change of pace there doesn't show.
const overshootCurve = (s: number) => {
  const ease = easeOutBack(s);
  const turn = 1 - (2 * s) / (3 * (s + 1));
  const approachMs = (turn * DURATION_MS) / APPROACH_SPEEDUP;
  const settleMs = (1 - turn) * DURATION_MS;
  const durationMs = approachMs + settleMs;
  const curveTime = (progress: number) => {
    const ms = progress * durationMs;
    return ms < approachMs
      ? (ms / approachMs) * turn
      : turn + ((ms - approachMs) / settleMs) * (1 - turn);
  };
  return { durationMs, ease: (progress: number) => ease(curveTime(progress)) };
};

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

// Empty room below the page, so a scroll to its very end can still run past and come back.
// The home page's fixed sky shows through it.
const setRunway = (height: number) => {
  if (height <= 0) {
    runway?.remove();
    runway = null;
    return;
  }
  if (!runway) {
    runway = document.createElement("div");
    runway.setAttribute("aria-hidden", "true");
    runway.style.pointerEvents = "none";
    document.body.append(runway);
  }
  runway.style.height = `${Math.ceil(height)}px`;
};

// The furthest the window scrolls without the runway.
const pageMaxY = () =>
  document.documentElement.scrollHeight - (runway?.offsetHeight ?? 0) - window.innerHeight;

// Moves the window along `path` (progress 0 to 1 to a scroll position), then removes the runway.
// When the reader scrolls, taps or presses a key, it stops and hands over to `onReaderInput`.
// A later scroll stops it where it stands, runway kept, and carries on from there.
const play = (durationMs: number, path: (progress: number) => number, onReaderInput?: () => void) => {
  const startTime = performance.now();
  let frame = 0;

  const halt = () => {
    cancelAnimationFrame(frame);
    CANCEL_EVENTS.forEach((type) => window.removeEventListener(type, handOver));
    if (stopRunning === halt) stopRunning = null;
  };

  const handOver = () => {
    halt();
    onReaderInput?.();
  };

  const tick = (now: number) => {
    const progress = Math.min((now - startTime) / durationMs, 1);
    window.scrollTo({ top: path(progress), behavior: "instant" });
    if (progress < 1) {
      frame = requestAnimationFrame(tick);
      return;
    }
    halt();
    setRunway(0);
  };

  if (onReaderInput) {
    CANCEL_EVENTS.forEach((type) => window.addEventListener(type, handOver, { passive: true }));
  }
  stopRunning = halt;
  frame = requestAnimationFrame(tick);
};

// Brings the window back off the runway onto the page, quickly, then removes the runway.
const settleOntoPage = () => {
  const maxY = pageMaxY();
  const startY = window.scrollY;
  if (startY <= maxY + 0.5) {
    setRunway(0);
    return;
  }
  play(SETTLE_MS, (progress) => startY + (maxY - startY) * easeOutCubic(progress));
};

/** Scrolls the window to `targetY`, running past it and settling back. */
export function scrollWindowWithOvershoot(targetY: number) {
  stopRunning?.();

  const maxY = pageMaxY();
  const endY = Math.min(Math.max(targetY, 0), maxY);
  const startY = window.scrollY;
  const distance = endY - startY;
  if (Math.abs(distance) < 1) {
    settleOntoPage();
    return;
  }

  const share = Math.min(MAX_OVERSHOOT_SHARE, MAX_OVERSHOOT_PX / Math.abs(distance));
  const furthestY = Math.max(startY, endY + share * distance);
  setRunway(furthestY > maxY ? furthestY - maxY + 1 : 0);

  const curve = overshootCurve(backConstantFor(share));
  // The reader takes the page back the moment they scroll, tap or press a key.
  play(curve.durationMs, (progress) => startY + distance * curve.ease(progress), settleOntoPage);
}
