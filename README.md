# Ray Xu Portfolio

A responsive React and TypeScript portfolio for Ray Xu.

## Features

- Full-screen landing hero with a project still and navigation to Work, Experience, and Contact.
- Project showcase featuring Invisiboard and AirCAD.
- Experience timeline, about section, and Waterloo/Ottawa location globe.
- The illustrated Waterloo postcard at `/#contact` and the rocket form at `/original/#contact` share one inbox.
- Light and dark themes with responsive layouts and reduced-motion support.
- Opt-in six-stop recruiter tour with page spotlights, keyboard navigation,
  typed narration and project metrics, automatic pacing, pause/resume,
  preloaded fullscreen muted demos, scroll-to-exit,
  and remembered completion with explicit replay. Browsers that deny automatic native fullscreen
  use a full-viewport video presentation. Use Quick Tour in the landing hero to start or replay it.

## Stack

- React 19 and TypeScript
- Vite
- Tailwind CSS and custom CSS
- React Three Fiber, Three.js, and MapLibre assets
- Formspree for contact-form delivery on GitHub Pages

## Local development

Install dependencies and start the Vite development server:

```bash
npm install
npm run dev
```

The site is available at `http://localhost:5173`. Open `/preview/` for the illustrated portfolio in development. The production build serves it at the homepage.
The postcard sends real messages even on the development server. The original rocket form previews its animation locally and sends only in production builds.

## Environment

Both forms post the sender’s name, reply email and message to the existing Formspree form in [`src/contact-delivery.ts`](src/contact-delivery.ts).
The recipient and notification settings are managed in Formspree. GitHub Pages needs no email API key.

Set `VITE_CONTACT_EMAIL` and `VITE_RESUME_URL` to the public email address and
résumé destination before building to enable direct recruiter links. The postcard works with both values empty.
Tour targets, ordering, and demo timestamps live in `src/components/GuidedTour.tsx`.

## Guided tour implementation switch

The enhanced tour is active, including scheduled typing, count-ups, the smoothed
spotlight, demo expansion, search handoffs, and the synchronized
planet finale. The pre-plan version remains available alongside it.

[`src/tour-config.ts`](src/tour-config.ts) currently exports
`TOUR_OVERHAUL_ENABLED = true`. To return to the pre-plan tour, comment out the
`true` export and uncomment the `false` export. Reverse those two comment
changes to reactivate the enhanced tour again.
Both implementations pass TypeScript and build checks. No feature needs to be
implemented again.

An exact source/generated-code snapshot from before this restoration is in
[`preserved/tour-overhaul/`](preserved/tour-overhaul/), with SHA-256 checksums in
`SNAPSHOT.json`. See [`TOUR_RESTORE.md`](TOUR_RESTORE.md) for file ownership and
reactivation instructions.

## Enhanced guided tour (active)

The in-tour countdown starts at 30 displayed seconds and freezes when the
tour is paused or the document is hidden. It reaches 0 at the synchronized
finale. The Quick Tour button uses the hook `data-tour-cta="hero"`.

The opt-in tour takes about 40 seconds, plus buffering. A seeded millisecond
schedule drives page typing, punctuation
pauses, slower landing letters for Ray's name, and the precision/recall/FPS
count-ups. Original copy reserves the layout and remains accessible. One soft
spotlight eases between text blocks; project headings share a block with their
description, metrics get individual blocks, and Nokia keeps its whole card lit.

The tour navigates directly between the landing page, Work, Experience, and
Contact. The production routes and navigation links open those same views.

Prepared, muted demos expand from their project cards without automatically
requesting native fullscreen. Maximize remains available. Keyboard plays
0:51–1:01.55 after a 750 ms reading beat; AirCAD plays 0:30.5–0:36 after 350 ms.
A hairline tracks the clip, and natural completion collapses the stage before
advancing. Pause/Resume preserves playback time; a suspended entrance resumes
at its completed layout.

Contact visits LinkedIn → GitHub → Schedule → Resume → Email. Visited planets
stay lit, the active one has a pulse and satellite, and the page caret returns
after the intro. As soon as Email finishes typing, all five pulse rings and
orbiting dots join Email's current animation. Its final orbit completes the
tour and immediately shows the “That’s the tour” status toast as the shade
lifts. The animation's completion event determines this boundary; there is
no additional reading dwell or popup delay. Pause/Resume preserves the final
orbit's position. The toast then dismisses, the sticky note nudges, and Contact
keeps its heading focused. Interaction during the ending
completes immediately. Finish also completes immediately.

Pause restores the ordinary page and preserves elapsed typing, counts, and dwell. Hidden documents suspend these clocks and playback.
Reduced motion shows final text/counts, uses static emphasis and a short demo
fade, switches sections instantly, and shows a stationary completion toast.
The six progress segments and remaining-time estimate stay accessible through
Back, Next, Skip, Esc, and Replay. Completion is remembered, and the selected
page survives a refresh in the current tab.

See `TOUR_PLAN.md` for the completed plan and `TOUR_CHECKPOINT.md` for checks
and browser-specific verification limits.

## Production build

`/keyboard` opens a muted, full-viewport Invisiboard clip from 0:44 to
1:03 at 1.65× speed. It then uses the tour's zoom-out animation to reveal the
open Invisiboard project viewer in the illustrated portfolio at `/#projects` and stops. Escape skips the clip; reduced motion
returns directly without the zoom. Both routes have static entry documents for
direct visits and refreshes on GitHub Pages.

`/aircad` opens the AirCAD demo from 0:30.8–0:40 at normal speed, muted for autoplay,
then zooms into the open AirCAD project viewer in the illustrated portfolio at `/#projects` and stops. It has its own static
entry document, supports Escape, and skips the zoom for reduced motion.
The first tap or key press enables audio without restarting the clip. If the browser
blocks muted autoplay too, that interaction starts playback with audio.

```bash
npm run typecheck
npm run build
```
