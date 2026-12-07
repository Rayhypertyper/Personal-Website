import { useLayoutEffect, useRef, type RefObject } from "react";
import { TourPageText } from "./TourPageText";
import { TOUR_READING_CHARACTERS_PER_SECOND } from "../tour-config";

// The rail's tip follows this line down the screen, given as a share of the viewport's height.
const RAIL_TIP_VIEWPORT_SHARE = 0.78;
// The tip never jumps. After a nav link or a fling it still draws down and meets each dot in turn.
const RAIL_DRAW_PX_PER_MS = 1.2;

type ExperienceLogoKind = "nokia" | "tirivelo";

interface ExperienceEntry {
  id: string;
  period: readonly string[];
  company: string;
  role: string;
  description: string;
  tags: readonly string[];
  logo: ExperienceLogoKind;
}

const experienceEntries: readonly ExperienceEntry[] = [
  {
    id: "nokia",
    period: ["Summer", "2025"],
    company: "Nokia",
    role: "Software Engineering Intern",
    description: "Increased testing coverage for NSP DCA platform by 80% and worked on production React/Redux/TypeScript applications",
    tags: ["React", "TypeScript", "Redux", "Cypress"],
    logo: "nokia",
  },
  {
    id: "tirivelo",
    period: ["Fall 2026", "- Present"],
    company: "TiriVelo",
    role: "Software Engineering Intern",
    description:
      "Built an iOS prototype that streamed live dog-walk GPS updates to a web dashboard and displayed the completed route, distance, and duration. Verified background tracking on a locked iPhone over cellular.",
    tags: ["React Native", "Expo", "Supabase", "Next.js", "MapLibre"],
    logo: "tirivelo",
  },
] as const;

function ExperienceLogo({ kind }: { kind: ExperienceLogoKind }) {
  if (kind === "tirivelo") {
    return (
      <img
        className="experience-logo experience-logo--tirivelo"
        src="/tirivelo-logo.png"
        width={1020}
        height={672}
        alt=""
      />
    );
  }

  return <img className="experience-logo experience-logo--nokia" src="/nokia-logo.png" alt="Nokia logo" />;
}

function nodeCenter(entry: HTMLElement) {
  return entry.offsetTop + entry.offsetHeight / 2;
}

/**
 * Draws the rail down as the timeline scrolls up the screen. Each dot fills, and its card slides in,
 * as the rail reaches it. The rail only ever draws down, so the entrance plays once.
 */
function useRailScrollReveal(timelineRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useLayoutEffect(() => {
    const timeline = timelineRef.current;
    if (!enabled || !timeline || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const entries = Array.from(timeline.querySelectorAll<HTMLElement>(".experience-entry"));
    const firstEntry = entries[0];
    if (!firstEntry) {
      return;
    }

    let railStart = 0;
    let railLength = 0;
    let nodeOffsets: number[] = [];
    // The furthest down the scroll has asked the rail to draw, measured from its first dot.
    let reach = -Infinity;
    let tip = 0;
    let revealedCount = 0;
    let frame = 0;
    let lastFrameTime = 0;

    const measure = () => {
      railStart = nodeCenter(firstEntry);
      const railEnd = timeline.clientHeight - parseFloat(getComputedStyle(timeline, "::before").bottom);
      railLength = Math.max(0, railEnd - railStart);
      nodeOffsets = entries.map((entry) => nodeCenter(entry) - railStart);
      reach = Math.min(reach, railLength);
      tip = Math.min(tip, railLength);
    };

    const revealReachedEntries = () => {
      let nextOffset = nodeOffsets[revealedCount];
      while (nextOffset !== undefined && tip >= nextOffset - 0.5) {
        entries[revealedCount]?.setAttribute("data-revealed", "");
        revealedCount += 1;
        nextOffset = nodeOffsets[revealedCount];
      }
    };

    const stopListening = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleStep);
      resizeObserver.disconnect();
      sectionTransitionObserver.disconnect();
    };

    const step = (time: number) => {
      frame = 0;
      // Nothing to draw while the timeline is hidden, as it is during the tour, or while a section
      // transition's shared elements are still landing (section-transition.ts).
      if (railLength <= 0 || document.documentElement.hasAttribute("data-section-transition")) {
        return;
      }

      const railTop = timeline.getBoundingClientRect().top + railStart;
      // Once the rail's end is on screen every card is too, so none waits for more scrolling.
      const railEndOnScreen = railTop + railLength <= window.innerHeight;
      const asked = railEndOnScreen ? railLength : window.innerHeight * RAIL_TIP_VIEWPORT_SHARE - railTop;
      reach = Math.max(reach, Math.min(asked, railLength));
      if (reach < 0) {
        return;
      }

      const elapsed = lastFrameTime ? Math.min(time - lastFrameTime, 64) : 16;
      tip = Math.min(reach, tip + RAIL_DRAW_PX_PER_MS * elapsed);
      timeline.style.setProperty("--experience-rail-progress", String(tip / railLength));
      revealReachedEntries();

      if (tip >= railLength - 0.5 && revealedCount === entries.length) {
        timeline.style.setProperty("--experience-rail-progress", "1");
        timeline.setAttribute("data-rail-complete", "");
        stopListening();
        return;
      }

      if (tip < reach) {
        lastFrameTime = time;
        frame = requestAnimationFrame(step);
      } else {
        lastFrameTime = 0;
      }
    };

    function scheduleStep() {
      if (!frame) {
        frame = requestAnimationFrame(step);
      }
    }

    const resizeObserver = new ResizeObserver(() => {
      measure();
      scheduleStep();
    });
    // The rail carries on from where the transition left the window.
    const sectionTransitionObserver = new MutationObserver(scheduleStep);

    timeline.setAttribute("data-scroll-reveal", "");
    measure();
    scheduleStep();
    window.addEventListener("scroll", scheduleStep, { passive: true });
    resizeObserver.observe(timeline);
    entries.forEach((entry) => resizeObserver.observe(entry));
    sectionTransitionObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-section-transition"],
    });

    return () => {
      stopListening();
      timeline.removeAttribute("data-scroll-reveal");
      timeline.removeAttribute("data-rail-complete");
      timeline.style.removeProperty("--experience-rail-progress");
      entries.forEach((entry) => entry.removeAttribute("data-revealed"));
    };
  }, [timelineRef, enabled]);
}

export function ExperienceTimeline({
  headingClassName = "sr-only",
  revealOnScroll = false,
}: {
  headingClassName?: string;
  revealOnScroll?: boolean;
}) {
  const timelineRef = useRef<HTMLElement>(null);
  useRailScrollReveal(timelineRef, revealOnScroll);

  useLayoutEffect(() => {
    const timeline = timelineRef.current;
    const firstEntry = timeline?.querySelector<HTMLElement>(".experience-entry");

    if (!timeline || !firstEntry) {
      return;
    }

    const updateRailStart = () => {
      timeline.style.setProperty(
        "--experience-rail-start",
        `${firstEntry.offsetTop + firstEntry.offsetHeight / 2}px`,
      );
    };

    updateRailStart();
    const resizeObserver = new ResizeObserver(updateRailStart);
    resizeObserver.observe(firstEntry);
    // The heading above the first entry can change height without resizing it.
    resizeObserver.observe(timeline);

    return () => resizeObserver.disconnect();
  }, []);

  return (
    <section
      ref={timelineRef}
      className="experience-timeline"
      aria-label="Experience timeline"
    >
      <h2 className={headingClassName}>Experience</h2>

      {experienceEntries.map((entry) => (
        <article className="experience-entry" key={entry.id} data-tour-target={entry.id === "nokia" ? "experience" : entry.id}>
          <div className="experience-entry__period" aria-label={entry.period.join(" ")}>
            {entry.period.map((line) => (
              <span key={line}>{line}</span>
            ))}
            <span className="experience-entry__rule" aria-hidden="true" />
          </div>

          <span className="experience-entry__node" aria-hidden="true">
            <span />
          </span>

          <div className="experience-card" data-tour-focus-block={`${entry.id === "nokia" ? "experience" : entry.id}-card`}>
            <div className="experience-card__brand">
              <ExperienceLogo kind={entry.logo} />
            </div>
            <span className="experience-card__divider" aria-hidden="true" />

            <div className="experience-card__body">
              <h3><TourPageText>{entry.company}</TourPageText></h3>
              <p className="experience-card__role"><TourPageText cps={TOUR_READING_CHARACTERS_PER_SECOND}>{entry.role}</TourPageText></p>
              <p className="experience-card__description"><TourPageText cps={TOUR_READING_CHARACTERS_PER_SECOND * (entry.id === "nokia" ? 0.857375 * 0.9 : 1)}>{entry.description}</TourPageText></p>
              <div className="experience-card__tags" aria-label="Skills">
                {entry.tags.map((tag) => (
                  <span key={tag}><TourPageText inline>{tag}</TourPageText></span>
                ))}
              </div>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
