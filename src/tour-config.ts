/** Choose the tour without deleting either implementation. */
// export const TOUR_OVERHAUL_ENABLED: boolean = false;

// Enhanced tour is active. To use the pre-plan version, swap these two exports:
export const TOUR_OVERHAUL_ENABLED: boolean = true;

/** Let LinkedIn and Calendly linger together before focusing the contact form. */
export const TOUR_PLANET_FINALE_ENABLED: boolean = true;
/** Keep 22.78% of the original linger: 66% shorter, then another 33% shorter. */
export const TOUR_PLANET_FINALE_DURATION_SCALE = 0.2278;

/** Reveal longer copy quickly enough for visitors to read ahead of the animation. */
export const TOUR_READING_CHARACTERS_PER_SECOND = 60;

export const KEYBOARD_DEMO_SRC = "/invisible-keyboard-demo.mp4";

/**
 * Shared by the guided tour and the /aircad video entrance. The video is the face-blurred preview with the
 * full demo's sound for the same stretch, 30.83–40.04 s of the recording. playbackRate is the tour's.
 */
export const AIRCAD_DEMO = {
  stopId: "aircad",
  title: "AirCAD",
  src: "/aircad-intro.mp4",
  poster: "/aircad-demo-poster.jpg",
  start: 0,
  end: 9.2,
  playbackRate: 1.65,
} as const;

/**
 * The tour's AirCAD clip, from the preview with the face blurred. That file starts 30.83 s into the full
 * demo, so 0–5.17 s here is the same 30.8–36 s moment the tour showed before, at AIRCAD_DEMO's speed.
 */
export const AIRCAD_TOUR_CLIP = { src: "/aircad-preview.mp4", start: 0, end: 5.17 } as const;
