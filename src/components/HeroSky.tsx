import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { HORIZON, sunAt, type SunPosition } from "../utils/local-sun";
import "../hero-sky.css";

type Span = readonly [from: number, to: number];

/**
 * The time the sky starts from. "now" is the visitor's own clock; a theme picked against the clock
 * pins it to noon or midnight instead.
 */
export type SkyAnchor = "now" | "noon" | "midnight";

/** A sky's colors from the top of the screen to the bottom, spread evenly. */
type Palette = readonly [string, string, string, string];

const PALETTES = {
  midnight: ["#04060F", "#0A1024", "#14213F", "#22355E"],
  astronomicalDawn: ["#0B1026", "#1B2350", "#3A3F7A", "#6E5A93"],
  blueHour: ["#1E2A5A", "#3E5A9A", "#8FA6CF", "#D7C3D3"],
  firstLight: ["#4B5E9C", "#A58CB8", "#F2A7A0", "#FFD3A5"],
  morningHaze: ["#8FB8E0", "#BFD6EC", "#E8EEF3", "#F7EFE2"],
  highNoon: ["#2D7FD3", "#5FA4E8", "#A9CFF3", "#E9F4FD"],
  afternoonGold: ["#6FA3D8", "#B9C9D9", "#EBD7B1", "#F6C58A"],
  goldenHour: ["#F2C14E", "#F29A4A", "#E8644C", "#A63D55"],
  duskViolet: ["#141B3D", "#3D2C6B", "#8C4F8E", "#E58A86"],
} as const satisfies Record<string, Palette>;
type PaletteName = keyof typeof PALETTES;

// The time of day each palette belongs to, as degrees the sky has turned since noon; the sky starts
// on whichever is nearest. Around dawn and dusk that is a height of the sun, between them a share of
// the daylight, so the palettes keep to the seasons: a December evening reaches dusk violet once the
// sun is 5° down, whatever the hour.
// High noon, the bluest, holds through the middle of the day, from 30% of the morning's daylight
// before noon to 25% of the afternoon's after. Midnight holds from the end of dusk (the sun 18° down)
// until an hour before dawn begins.
type TurnOf = (turnAt: SunPosition["turnAt"]) => number;
const DAY_CYCLE: readonly (readonly [PaletteName, TurnOf])[] = [
  ["highNoon", () => 0],
  ["highNoon", (turnAt) => 0.25 * turnAt(HORIZON)],
  ["afternoonGold", (turnAt) => 0.62 * turnAt(HORIZON)],
  ["goldenHour", (turnAt) => turnAt(5)],
  ["duskViolet", (turnAt) => turnAt(-5)],
  ["midnight", (turnAt) => turnAt(-18)],
  ["midnight", (turnAt) => 345 - turnAt(-18)],
  ["astronomicalDawn", (turnAt) => 360 - turnAt(-18)],
  ["blueHour", (turnAt) => 360 - turnAt(-6)],
  ["firstLight", (turnAt) => 360 - turnAt(HORIZON)],
  ["morningHaze", (turnAt) => 360 - 0.72 * turnAt(HORIZON)],
  ["highNoon", (turnAt) => 360 - 0.3 * turnAt(HORIZON)],
  ["highNoon", () => 360],
];
const CYCLE = DAY_CYCLE.length - 1;
// Where the sun never sinks (or climbs) far enough for some of them, as in a summer night up north,
// those palettes still come in order, at least this many degrees (8 minutes) apart.
const LEAST_TURN = 2;

// Where each other part of the sky changes, as a point on a ramp from day (0) to night (1).
// hero-sky.css turns each span into a 0–1 ramp, so the colors and timing stay in step.
const SKY = {
  moon: [0.6, 0.82],
  stars: [[0.6, 0.76], [0.66, 0.84], [0.74, 0.92]],
} as const satisfies Record<string, Span | readonly Span[]>;

// The point on that ramp for the sun's height in degrees: night is full once it is 18° down.
const SKY_BY_SUN = [[14, 0], [6, 0.22], [0, 0.42], [-6, 0.6], [-12, 0.85], [-18, 1]] as const;

// The rest of the site turns dark once the sun is 3.6° down, as golden hour gives way to dusk violet,
// and so does the nav's wordmark (index.html makes a rougher guess, for the paint before the app loads).
const DARK_FROM = 0.529;

// Each block of copy over the sky takes the ink that reads best on the stretch of sky behind it, as
// data-backdrop. What it holds sets the contrast it needs: large type 3:1, the rest 4.5:1. A boxed
// block draws its own background, so only its look follows the sky.
type InkKind = "text" | "large" | "secondary" | "accent" | "boxed";
const INK_BLOCKS: readonly (readonly [selector: string, kind: InkKind])[] = [
  [".landing-hero__announcement", "boxed"],
  [".landing-hero h1", "large"],
  [".landing-hero__lead", "secondary"],
  [".landing-hero__skills", "secondary"],
  [".landing-hero__actions", "boxed"],
  [".landing-hero__recognition", "text"],
  [".landing-hero__art", "boxed"],
  [".landing-hero__figure figcaption", "secondary"],
  [".landing-hero__grid", "boxed"],
  [".landing-section__heading", "large"],
  [".projects-feature__title-row", "large"],
  [".aircad-recognition", "accent"],
  [".projects-feature__copy > p", "secondary"],
  [".projects-tech-chips", "boxed"],
  [".projects-feature__actions", "text"],
  [".projects-feature__media-frame", "boxed"],
  [".keyboard-doodles", "boxed"],
  [".aircad-doodles", "boxed"],
  [".projects-metric", "secondary"],
  [".projects-feature__doodle", "boxed"],
  [".projects-divider", "boxed"],
  // One look for the whole timeline, so its cards never differ; the dates sit on the open sky.
  [".experience-timeline", "boxed"],
  [".experience-entry__period", "text"],
  [".contact-recruiter h2", "large"],
  [".contact-recruiter > p", "secondary"],
  [".contact-form", "boxed"],
  [".contact-cosmos", "boxed"],
];
// Relative luminance of site-theme.css's inks, [on a light sky, on a dark one]. Strong is the
// strongest each side has (landing.css), which a block falls back to when its own ink is too faint.
const INK = {
  text: [0.0041, 0.92],
  secondary: [0.0396, 0.5944],
  accent: [0.1297, 0.5177],
  strong: [0.0013, 1],
} as const;
const INK_OF = { text: INK.text, large: INK.text, secondary: INK.secondary, accent: INK.accent, boxed: INK.text };
// A block only turns over to the other ink once that reads this much better, so ink doesn't flicker
// where the two are close.
const INK_MARGIN = 1.1;
const HALO_MARGIN = 1.06;
// Rows the sky is read in, top to bottom, to find the light behind each block.
const SKY_ROWS = 192;
// How long ink colors cross-fade after a switch, in ms; landing.css uses the same length.
const INK_FADE = 320;
// Time constant, in seconds, of the sky's follow behind the scroll. It smooths stepped wheels.
const FOLLOW = 0.09;

// Scrolling down the home page fast-forwards the clock through every palette in turn, ending on the
// one before the palette it started on. Each palette gets an equal share of the scroll, and
// cross-fades with the next, at a steady pace, over this much of a share centered where they meet.
// At 1 the fades run the whole way, so each is as gradual as it can be: a palette is only ever
// whole at the middle of its share, and at the very top and bottom of the page.
const BLEND = 1;
// Palettes the scroll passes over, unless the page starts on one. Golden hour's orange and maroon,
// fading into dusk violet's pink, made a red sunset of their own.
const PASSED_OVER: readonly PaletteName[] = ["goldenHour"];
// Fades into these palettes take this many shares rather than one. The light afternoon (or golden
// hour, if the page starts there) turns over into dark dusk violet: the furthest apart of any two
// palettes in turn, so that fade gets more room, to come no faster than the others.
const LONGER_FADE_INTO: Partial<Record<PaletteName, number>> = { duskViolet: 1.2 };
// Palettes that rest whole for this many shares more on the way down: the day at its bluest.
const LONGER_REST: Partial<Record<PaletteName, number>> = { highNoon: 1 };
// Samples taken over each palette's share, for the stars and the moon.
const SAMPLES = 24;
// The search for when the sky reaches each palette looks this far ahead, in steps of this size, in ms.
const HOUR = 3_600_000;
const SEARCH_RANGE = 24 * HOUR;
const SEARCH_STEP = HOUR / 12;

// The copy takes most of the width once the hero's columns stack.
const STACKED_WIDTH = 0.6;
// Room kept between the moon and the copy around its arc, in px.
const ARC_MARGIN = 10;
// How far past either end of its arc the moon goes on sinking, as a share of the arc.
const ARC_OVERRUN = 0.15;
// On a page's first sky the moon sweeps along its arc into place over this long, in ms,
// fading in over the start of it.
const ARRIVAL = 1400;
const ARRIVAL_FADE = 300;

const MOTION_QUERY = "(prefers-reduced-motion: no-preference)";

// A fixed scatter, so the stars come out in the same places on every visit.
const STARS = (() => {
  let seed = 20260704;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: 66 }, (_, index) => ({
    group: index % SKY.stars.length,
    x: random() * 100,
    // Thinner toward the horizon, where the night sky is hazier.
    y: random() ** 1.5 * 82,
    size: 1 + random() ** 2.2 * 1.7,
    twinkle: random() < 0.4 ? { delay: random() * -6, duration: 2.4 + random() * 3 } : null,
    // Narrow screens keep fewer, or the stars crowd the copy like stray punctuation.
    wideOnly: random() < 0.6,
  }));
})();

type SkyMoment = {
  sky: number;
  /** Where the colors are along the fast-forward's palettes: between the nth and the next at n plus the share of the way. */
  palette: number;
  /** How far through the night the moon is (see SunPosition), and how much of it shows, 0–1. */
  moon: number;
  moonUp: number;
};

/** The sky over a fast-forward, the share of the scroll at which each moment comes, and its palettes in turn. */
type Timeline = { moments: SkyMoment[]; marks: number[]; names: PaletteName[] };

/** Where the moon travels, in screen px at the top of the page: left to right, highest midway. */
type Arc = { left: number; right: number; top: number; horizon: number };

// Set once the moon has swept into place, so later visits to the home view skip it.
let hasArrived = false;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;
const rampOf = (value: number, [from, to]: Span) => clamp01((value - from) / (to - from));
const px = (value: number) => `${value.toFixed(1)}px`;

const skyForSun = (height: number) => {
  let [higher, skyHigher]: readonly number[] = SKY_BY_SUN[0];
  if (height >= higher) return skyHigher;
  for (const [lower, skyLower] of SKY_BY_SUN.slice(1)) {
    if (height >= lower) return lerp(skyHigher, skyLower, (higher - height) / (higher - lower));
    [higher, skyHigher] = [lower, skyLower];
  }
  return 1;
};

const paletteAt = ({ hourAngle, turnAt }: SunPosition) => {
  const turns = DAY_CYCLE.map(([, turnOf]) => turnOf(turnAt));
  for (let index = 1; index < CYCLE; index++) turns[index] = Math.max(turns[index], turns[index - 1] + LEAST_TURN);
  for (let index = CYCLE - 1; index > 0; index--) turns[index] = Math.min(turns[index], turns[index + 1] - LEAST_TURN);
  const turn = hourAngle < 0 ? hourAngle + 360 : hourAngle;
  let index = 0;
  while (index < CYCLE - 1 && turn >= turns[index + 1]) index++;
  return index + clamp01((turn - turns[index]) / (turns[index + 1] - turns[index]));
};

// The same place in the cycle, counted on from `previous`.
const countOn = (previous: number, palette: number) => palette + CYCLE * Math.round((previous - palette) / CYCLE);

/** What the layers show: a palette, and how far the next has faded in over it. */
type PaletteMix = { from: PaletteName; to: PaletteName; mix: number };

/** The two palettes either side of a place along `names`, and how far it is from the first to the second. */
const palettesAround = (names: readonly PaletteName[], palette: number): PaletteMix => {
  // A hair short of a palette, as rounding can leave the end of a scroll, counts as on it.
  const whole = Math.min(names.length - 1, Math.max(0, Math.floor(palette + 1e-6)));
  return { from: names[whole], to: names[Math.min(whole + 1, names.length - 1)], mix: clamp01(palette - whole) };
};

const momentAt = (time: number, palette: number): SkyMoment => {
  const sun = sunAt(time);
  const sky = skyForSun(sun.altitude);
  return {
    sky,
    palette,
    moon: sun.night,
    moonUp: rampOf(sky, SKY.moon),
  };
};

/** Whether the sky is dark at `time`, which is when the whole site turns dark. */
export const isSkyDarkAt = (time: number) => skyForSun(sunAt(time).altitude) >= DARK_FROM;

// The nearest solar noon or midnight; the sky turns 15° an hour.
const anchorTime = (anchor: SkyAnchor, now: number) => {
  if (anchor === "now") return now;
  const { hourAngle } = sunAt(now);
  const degrees = anchor === "noon" ? -hourAngle : ((720 - hourAngle) % 360) - 180;
  return now + (degrees / 15) * HOUR;
};

/** A palette along the fast-forward, and the places in DAY_CYCLE it covers: midnight's two, as it holds. */
type Stop = { name: PaletteName; first: number; last: number };

// Each palette once, in order, from the one at `startPlace` to the one before it, but those passed over.
const stopsFrom = (startPlace: number): Stop[] => {
  const stops: Stop[] = [];
  for (let place = startPlace; ; place++) {
    const name = DAY_CYCLE[((place % CYCLE) + CYCLE) % CYCLE][0];
    const latest = stops[stops.length - 1];
    if (latest?.name === name) latest.last = place;
    else if (name === stops[0]?.name) return stops;
    else if (!latest || !PASSED_OVER.includes(name)) stops.push({ name, first: place, last: place });
  }
};

// A value that runs straight between points, given as [where, value] in order.
type Point = readonly [at: number, value: number];
const valueAlong = (points: readonly Point[], at: number) => {
  let index = 1;
  while (index < points.length - 1 && points[index][0] < at) index++;
  const [fromAt, from] = points[index - 1];
  const [toAt, to] = points[index];
  return toAt > fromAt ? lerp(from, to, clamp01((at - fromAt) / (toAt - fromAt))) : to;
};

// When the sky reaches `goal`, a place in DAY_CYCLE counted on from its place at `start` (at once,
// if it is there already). Between two samples the colors move at a steady pace, which places it.
const timeReaching = (start: number, goal: number) => {
  let before = paletteAt(sunAt(start));
  if (goal <= before) return start;
  for (let time = start + SEARCH_STEP; time <= start + SEARCH_RANGE; time += SEARCH_STEP) {
    const palette = countOn(before, paletteAt(sunAt(time)));
    if (palette >= goal) return time - SEARCH_STEP * ((palette - goal) / (palette - before));
    before = palette;
  }
  return start + SEARCH_RANGE;
};

// From `start`, on the palette nearest the hour, through each palette to the one before it. Each
// gets the same share of the scroll, whatever time it takes outside, but for the longer fade into
// dusk violet and high noon's longer rest. The clock runs on steadily through each share: from now at the top, by way
// of the moment halfway between each two palettes' times where their shares meet, to the last
// palette's own time at the bottom. So midnight's long hold passes over its share, and the moon
// crosses the sky with it.
const buildTimeline = (start: number): Timeline => {
  const stops = stopsFrom(Math.round(paletteAt(sunAt(start))));
  // When each palette comes and goes, the first from now.
  let latest = start;
  const times = stops.map(({ first, last }) => {
    const comes = latest = Math.max(latest, timeReaching(start, first));
    return [comes, latest = Math.max(latest, timeReaching(start, last))] as const;
  });
  // Down the page, in shares: each palette rests whole, the first and last for half a share more at
  // the very top and bottom, then fades into the next. The clock keeps time at each fade's middle.
  const last = stops.length - 1;
  const places: Point[] = [[0, 0]];
  const clocks: Point[] = [[0, start]];
  let at = 0;
  stops.forEach((_, index) => {
    at += (index === 0 || index === last ? 1 - BLEND / 2 : 1 - BLEND) + (LONGER_REST[stops[index].name] ?? 0);
    places.push([at, index]);
    if (index === last) return;
    const fade = BLEND * (LONGER_FADE_INTO[stops[index + 1].name] ?? 1);
    clocks.push([at + fade / 2, (times[index][1] + times[index + 1][0]) / 2]);
    at += fade;
    places.push([at, index + 1]);
  });
  clocks.push([at, times[last][1]]);
  const moments: SkyMoment[] = [];
  const marks: number[] = [];
  const sample = (where: number) => {
    moments.push(momentAt(valueAlong(clocks, where), valueAlong(places, where)));
    marks.push(where / at);
  };
  places.forEach(([from], index) => {
    const to = places[index + 1]?.[0];
    if (to === undefined) return sample(from);
    const steps = Math.ceil((to - from) * SAMPLES);
    for (let step = 0; step < steps; step++) sample(lerp(from, to, step / steps));
  });
  return { moments, marks, names: stops.map(({ name }) => name) };
};

const momentAlong = ({ moments, marks }: Timeline, progress: number): SkyMoment => {
  let low = 0;
  let high = marks.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (marks[middle] <= progress) low = middle;
    else high = middle;
  }
  const width = marks[high] - marks[low];
  const amount = width > 0 ? clamp01((progress - marks[low]) / width) : 0;
  const from = moments[low];
  const to = moments[high];
  return {
    sky: lerp(from.sky, to.sky, amount),
    palette: lerp(from.palette, to.palette, amount),
    moon: lerp(from.moon, to.moon, amount),
    moonUp: lerp(from.moonUp, to.moonUp, amount),
  };
};

// Past either end the moon keeps sinking, below the horizon, as it fades.
const placeOnArc = ({ left, right, top, horizon }: Arc, fraction: number) => {
  const along = Math.min(1 + ARC_OVERRUN, Math.max(-ARC_OVERRUN, fraction));
  return [lerp(left, right, along), horizon - (horizon - top) * Math.sin(Math.PI * along)] as const;
};

// A color's sRGB channels, 0–1, which is how the browser blends gradients and layers.
const channelsOf = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

const linear = (channel: number) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);

// How light the sky is down the screen, row by row, as relative luminance (WCAG).
const readLight = (rows: Float32Array, { from, to, mix }: PaletteMix) => {
  const fromStops = PALETTES[from].map(channelsOf);
  const toStops = PALETTES[to].map(channelsOf);
  const last = rows.length - 1;
  for (let row = 0; row <= last; row++) {
    const along = (row / last) * 3;
    const stop = Math.min(2, Math.floor(along));
    const within = along - stop;
    let light = 0;
    for (const [channel, weight] of [[0, 0.2126], [1, 0.7152], [2, 0.0722]] as const) {
      const color = lerp(
        lerp(fromStops[stop][channel], fromStops[stop + 1][channel], within),
        lerp(toStops[stop][channel], toStops[stop + 1][channel], within),
        mix,
      );
      light += weight * linear(color);
    }
    rows[row] = light;
  }
};

const contrast = (one: number, other: number) => (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);

type Backdrop = "light" | "dark";

// The ink for a block whose stretch of sky runs from `darkest` to `lightest`, whether it needs the
// strongest, and whether even that falls short, as it can where a gradient crosses mid-tone right
// behind it: then a halo goes under the letters. Light ink is judged against the lightest of the
// stretch, dark ink against the darkest; the halo comes a little early, as the rows are only samples.
const inkFor = (kind: InkKind, darkest: number, lightest: number, current: Backdrop | undefined, wasStrong: boolean) => {
  const need = kind === "large" || kind === "boxed" ? 3 : 4.5;
  const reads = (backdrop: Backdrop, [onLight, onDark]: readonly [number, number]) =>
    backdrop === "light" ? contrast(onLight, darkest) : contrast(onDark, lightest);
  const strongest = (backdrop: Backdrop) => reads(backdrop, INK.strong);
  let backdrop: Backdrop = current ?? (strongest("light") >= strongest("dark") ? "light" : "dark");
  const other: Backdrop = backdrop === "light" ? "dark" : "light";
  if (strongest(other) > strongest(backdrop) * INK_MARGIN
    || (strongest(backdrop) < need && strongest(other) > strongest(backdrop))) backdrop = other;
  const usual = reads(backdrop, INK_OF[kind]);
  const keepStrong = backdrop === current && wasStrong;
  return {
    backdrop,
    strong: kind !== "boxed" && usual < (keepStrong ? need * INK_MARGIN : need),
    halo: kind !== "boxed" && strongest(backdrop) < need * HALO_MARGIN,
  };
};

const span = ([from, to]: Span) => ({ "--from": from, "--to": to }) as CSSProperties;

// Layout offset, ignoring transforms such as an entrance still waiting to play.
const offsetWithin = (element: HTMLElement, ancestor: HTMLElement) => {
  let top = 0;
  for (let node: Element | null = element; node instanceof HTMLElement && node !== ancestor; node = node.offsetParent) {
    top += node.offsetTop;
  }
  return top;
};

const setFlag = (element: HTMLElement, name: string, on: boolean) => {
  if (on) element.dataset[name] = "";
  else delete element.dataset[name];
};

/**
 * The home page's sky, behind the hero and every section below it, set to the visitor's own time of
 * day: the moon sits on an arc where the hour puts it, and the sky starts on whichever of the day's
 * palettes is nearest the hour. Scrolling down the page fast-forwards the clock through each palette
 * in turn (but golden hour, unless it starts there), an equal share of the page apiece, ending on
 * the one before the first. Two layers
 * cross-fade from one palette to the next, `--sky` times the stars and moon, and each block of copy (and the
 * nav) takes the ink that reads on the sky behind it. A nav-high strip of the same sky sits over
 * the page, so copy scrolling up slips under the transparent nav instead of showing through it.
 */
export function HeroSky({ anchor }: { anchor: SkyAnchor }) {
  const skyRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const sky = skyRef.current;
    const veil = veilRef.current;
    const home = sky?.parentElement;
    const hero = home?.querySelector<HTMLElement>(".landing-hero");
    const projects = home?.querySelector<HTMLElement>(".landing-projects");
    if (!sky || !veil || !home || !hero || !projects) return;
    const moon = home.querySelector<HTMLElement>(".hero-sky__moon");
    const firstCopy = projects.querySelector<HTMLElement>(".projects-feature__copy");

    const root = document.documentElement;
    const header = document.querySelector<HTMLElement>(".portfolio-header");
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const motionQuery = window.matchMedia(MOTION_QUERY);
    const nameRange = document.createRange();

    let distance = 0;
    // The share of that scroll at which the projects meet the nav.
    let moonMark = 1;
    let target = 0;
    let shown = -1;
    let frame = 0;
    let lastTime = 0;
    // The pair of palettes the layers show, and the one nearer, for the browser's toolbar.
    let painted = "";
    let nearest: PaletteName | null = null;
    // The copy over the sky, where each block is in the page (or on screen, if pinned), and the
    // sky's light down the screen, which together give each its ink.
    type InkBlock = { element: HTMLElement; kind: InkKind; top: number; height: number; pinned: boolean };
    let blocks: InkBlock[] = [];
    let skyHeight = 1;
    const light = new Float32Array(SKY_ROWS);
    const fadeTimers = new Map<HTMLElement, number>();
    let live = true;
    // Measures again whenever the page, the hero, the nav or a block changes size (measure adds the
    // blocks). It calls back only after this setup, once remeasure is defined.
    const resizeObserver = new ResizeObserver(() => remeasure());
    let timeline: Timeline = { moments: [], marks: [], names: [] };
    let arc: Arc = { left: 0, right: 0, top: 0, horizon: 0 };
    let homeLeft = 0;
    // The moon sweeps into place once a page load, when the page is first in view: a page
    // opened in a background tab waits, so the sweep isn't spent unseen.
    let awaitingArrival = !hasArrived && motionQuery.matches;
    // When the sweep began; 0 before it and once it has arrived.
    let arrivalStart = 0;

    // The clock is read as the page shows, and again on coming back to it. In between the sky stays
    // on the palette it started on, rather than drift off it as the minutes pass.
    const readClock = () => {
      timeline = buildTimeline(anchorTime(anchor, Date.now()));
    };

    // The moon keeps to open sky as the page first shows: above the name, or beside it once
    // the columns stack. The hero scrolls away over them from there.
    const measureArc = (): Arc => {
      const announcement = hero.querySelector(".landing-hero__announcement")?.getBoundingClientRect();
      const copy = hero.querySelector(".landing-hero__copy")?.getBoundingClientRect();
      const name = hero.querySelector("h1");
      if (!announcement || !copy || !name) return arc;
      nameRange.selectNodeContents(name);
      const nameBox = name.getBoundingClientRect();
      const box = copy.width > window.innerWidth * STACKED_WIDTH
        ? { left: nameRange.getBoundingClientRect().right, right: announcement.right, bottom: nameBox.bottom }
        : { left: copy.left, right: copy.right, bottom: nameBox.top };
      const inset = (moon?.offsetWidth ?? 0) / 2 + ARC_MARGIN;
      const top = announcement.bottom + window.scrollY + inset;
      const left = box.left + inset;
      return { left, right: Math.max(left, box.right - inset), top, horizon: Math.max(top, box.bottom + window.scrollY - inset) };
    };

    // The day turns over the whole page's scroll. The moon only goes as far as the scroll that brings
    // the projects up to the nav: there it rests above them, and scrolls away with them.
    const measure = () => {
      distance = root.scrollHeight - window.innerHeight;
      moonMark = distance >= 1 ? Math.min(1, (projects.offsetTop - hero.offsetTop) / distance) : 1;
      const navBottom = header?.offsetHeight ?? 0;
      if (header) veil.style.blockSize = `${navBottom}px`;
      // Where the first project's copy starts once the projects meet the nav: the moon rests above it.
      if (moon && firstCopy) {
        const copyTop = navBottom + offsetWithin(firstCopy, home) - offsetWithin(projects, home);
        moon.style.setProperty("--copy-top", `${copyTop}px`);
      }
      const homeBox = home.getBoundingClientRect();
      homeLeft = homeBox.left;
      arc = measureArc();
      skyHeight = sky.offsetHeight || window.innerHeight;
      // The nav stays at the top. The home page's own ink, for anything between blocks, goes by the
      // whole screen. The rest are where they show, moved by any transform: an entrance still
      // playing is measured again as it ends.
      blocks = [
        ...(header ? [{ element: header, kind: "text" as const, top: 0, height: navBottom, pinned: true }] : []),
        { element: home, kind: "boxed", top: 0, height: skyHeight, pinned: true },
        ...INK_BLOCKS.flatMap(([selector, kind]) => Array.from(home.querySelectorAll<HTMLElement>(selector), (element) => {
          const box = element.getBoundingClientRect();
          return { element, kind, top: box.top + window.scrollY, height: box.height, pinned: false };
        })),
      ];
      // A block that changes size moves the ones after it.
      for (const { element } of blocks) resizeObserver.observe(element);
    };

    // Without motion the moon keeps to one place, where it is up, and only fades.
    const moonAlong = (moment: SkyMoment) => {
      if (motionQuery.matches) return moment.moon;
      const first = timeline.moments[0];
      return first.moonUp > 0 ? first.moon : momentAlong(timeline, moonMark).moon;
    };

    // The moon hangs in the page where the sky has it as the projects meet the nav, so it can rest
    // above them from there; show() slides it along the arc on the way.
    let moonRest: readonly [number, number] = [0, 0];
    const hangMoon = () => {
      moonRest = placeOnArc(arc, moonAlong(momentAlong(timeline, moonMark)));
      moon?.style.setProperty("--moon-x", px(moonRest[0] - homeLeft));
      moon?.style.setProperty("--moon-y", px(moonRest[1]));
    };

    // A theme picked against the clock pins the sky, and so does the tour, which hides the projects
    // and expects the hero to be one screen.
    const readScroll = () => {
      const pinned = anchor === "midnight" || root.dataset.tourPresent !== undefined;
      target = pinned || distance < 1 ? 0 : Math.min(1, Math.max(0, window.scrollY / distance));
    };

    // Both layers take a new pair of palettes only as the sky passes one; between, the upper fades in.
    const paint = ({ from, to, mix }: PaletteMix) => {
      if (`${from} ${to}` !== painted) {
        painted = `${from} ${to}`;
        for (const layers of [sky, veil]) {
          PALETTES[from].forEach((color, stop) => layers.style.setProperty(`--from-${stop}`, color));
          PALETTES[to].forEach((color, stop) => layers.style.setProperty(`--to-${stop}`, color));
        }
      }
      sky.style.setProperty("--mix", mix.toFixed(4));
      veil.style.setProperty("--mix", mix.toFixed(4));
      const next = mix < 0.5 ? from : to;
      if (next === nearest) return;
      nearest = next;
      themeColor?.setAttribute("content", PALETTES[next][0]);
      // For the page's overscroll, below the sky.
      root.style.setProperty("--sky-horizon", PALETTES[next][3]);
    };

    const fadeInk = (element: HTMLElement) => {
      element.dataset.inkFading = "";
      window.clearTimeout(fadeTimers.get(element));
      fadeTimers.set(element, window.setTimeout(() => {
        delete element.dataset.inkFading;
        fadeTimers.delete(element);
      }, INK_FADE));
    };

    const inkBlocks = () => {
      const last = SKY_ROWS - 1;
      // Every row the block touches, its edges included.
      const rowAt = (y: number, round: (value: number) => number) =>
        Math.min(last, Math.max(0, round((y / skyHeight) * last)));
      for (const { element, kind, top, height, pinned } of blocks) {
        const onScreen = pinned ? top : top - window.scrollY;
        let darkest = 1;
        let lightest = 0;
        for (let row = rowAt(onScreen, Math.floor); row <= rowAt(onScreen + height, Math.ceil); row++) {
          darkest = Math.min(darkest, light[row]);
          lightest = Math.max(lightest, light[row]);
        }
        const { dataset } = element;
        const current = dataset.backdrop === "light" || dataset.backdrop === "dark" ? dataset.backdrop : undefined;
        const wasStrong = dataset.backdropStrong !== undefined;
        const { backdrop, strong, halo } = inkFor(kind, darkest, lightest, current, wasStrong);
        if (backdrop === current && strong === wasStrong && halo === (dataset.backdropHalo !== undefined)) continue;
        // The dot grid redraws in its new ink at once (HeroDotGrid).
        if (current && !(element instanceof HTMLCanvasElement)) fadeInk(element);
        dataset.backdrop = backdrop;
        setFlag(element, "backdropStrong", strong);
        setFlag(element, "backdropHalo", halo);
      }
    };

    const show = (progress: number) => {
      shown = progress;
      const moment = momentAlong(timeline, progress);
      const arrived = arrivalStart ? clamp01((performance.now() - arrivalStart) / ARRIVAL) : awaitingArrival ? 0 : 1;
      if (arrived === 1 && arrivalStart) {
        arrivalStart = 0;
        hasArrived = true;
      }
      // It sweeps from where it rose, quickly at first, and settles at the hour's place.
      const swept = 1 - (1 - arrived) ** 3;
      const fade = clamp01((arrived * ARRIVAL) / ARRIVAL_FADE).toFixed(3);
      const value = moment.sky.toFixed(4);
      const palettes = palettesAround(timeline.names, moment.palette);
      paint(palettes);

      sky.style.setProperty("--sky", value);
      veil.style.setProperty("--sky", value);
      if (moon) {
        // Past the projects' arrival the moon has scrolled away with them, so it stays as it was then.
        const moonMoment = progress < moonMark ? moment : momentAlong(timeline, moonMark);
        const [moonX, moonY] = placeOnArc(arc, moonAlong(moonMoment) * swept);
        moon.style.setProperty("--sky", moonMoment.sky.toFixed(4));
        moon.style.setProperty("--arrival", fade);
        moon.style.setProperty("--moon-dx", px(moonX - moonRest[0]));
        moon.style.setProperty("--moon-dy", px(moonY - moonRest[1]));
      }
      setFlag(sky, "stars", moment.sky >= SKY.stars[0][0]);
      const theme = moment.sky >= DARK_FROM ? "dark" : "light";
      if (root.dataset.heroTheme !== theme) root.dataset.heroTheme = theme;
      readLight(light, palettes);
      inkBlocks();
    };

    const step = (time: number) => {
      // No cap: the follow can't overshoot, and a long frame should simply catch up. A frame can
      // start before the scroll that requested it, so its time can come out negative.
      const dt = Math.max(0, time - lastTime) / 1000 || 1 / 60;
      lastTime = time;
      const gap = target - shown;
      const following = motionQuery.matches && Math.abs(gap) >= 0.0005;
      show(following ? shown + gap * (1 - Math.exp(-dt / FOLLOW)) : target);
      frame = following || arrivalStart ? requestAnimationFrame(step) : 0;
    };

    const animate = () => {
      if (frame) return;
      lastTime = performance.now();
      frame = requestAnimationFrame(step);
    };

    // Blocks of copy move over the sky even where it holds still.
    const follow = () => {
      readScroll();
      if (target !== shown) animate();
      else inkBlocks();
    };

    const remeasure = () => {
      measure();
      hangMoon();
      show(shown);
      follow();
    };

    let remeasureFrame = 0;
    const remeasureSoon = () => {
      if (!remeasureFrame) remeasureFrame = requestAnimationFrame(() => {
        remeasureFrame = 0;
        remeasure();
      });
    };

    const catchUp = () => {
      readClock();
      hangMoon();
      show(shown);
    };

    const startArrival = () => {
      if (!awaitingArrival || document.visibilityState !== "visible") return;
      awaitingArrival = false;
      arrivalStart = performance.now();
      animate();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      if (anchor === "now") catchUp();
      startArrival();
    };

    readClock();
    measure();
    hangMoon();
    readScroll();
    show(target);
    startArrival();

    resizeObserver.observe(hero);
    home.addEventListener("animationend", remeasureSoon);
    // Text set in a late font takes another height.
    void document.fonts.ready.then(() => {
      if (live) remeasureSoon();
    });
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", remeasure);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      live = false;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(remeasureFrame);
      fadeTimers.forEach((timer) => window.clearTimeout(timer));
      resizeObserver.disconnect();
      home.removeEventListener("animationend", remeasureSoon);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", remeasure);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      delete root.dataset.heroTheme;
      root.style.removeProperty("--sky-horizon");
      for (const { element } of blocks) {
        delete element.dataset.backdrop;
        delete element.dataset.backdropStrong;
        delete element.dataset.backdropHalo;
        delete element.dataset.inkFading;
      }
    };
  }, [anchor]);

  return (
    <>
      <div ref={skyRef} className="hero-sky" aria-hidden="true">
        <PaletteLayers />
        <div className="hero-sky__stars">
          {SKY.stars.map((range, group) => (
            <div key={group} className="hero-sky__star-group" style={span(range)}>
              {STARS.filter((star) => star.group === group).map((star, index) => (
                <i
                  key={index}
                  className={[star.twinkle && "hero-sky__star--twinkle", star.wideOnly && "hero-sky__star--wide-only"]
                    .filter(Boolean).join(" ") || undefined}
                  style={{
                    left: `${star.x}%`,
                    top: `${star.y}%`,
                    "--star-size": `${star.size.toFixed(2)}px`,
                    ...(star.twinkle && {
                      "--twinkle-delay": `${star.twinkle.delay.toFixed(2)}s`,
                      "--twinkle-duration": `${star.twinkle.duration.toFixed(2)}s`,
                    }),
                  } as CSSProperties}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      {/* No stars or moon: neither shows behind the nav. */}
      <div ref={veilRef} className="hero-sky__veil" aria-hidden="true">
        <PaletteLayers />
      </div>
    </>
  );
}

/**
 * The moon, which HeroSky fades in with the night and places by the hour. It goes between the hero
 * and the projects: it hangs in the sky while night falls, then scrolls away above the projects
 * (hero-sky.css).
 */
export function HeroMoon() {
  return <div className="hero-sky__moon" style={span(SKY.moon)} aria-hidden="true" />;
}

function PaletteLayers() {
  return (
    <>
      <div className="hero-sky__layer" />
      <div className="hero-sky__layer hero-sky__layer--next" />
    </>
  );
}
