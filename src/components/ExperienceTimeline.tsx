import { useLayoutEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { TourPageText } from "./TourPageText";
import { TOUR_READING_CHARACTERS_PER_SECOND } from "../tour-config";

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
    id: "tirivelo",
    period: ["Fall 2026", "- Present"],
    company: "TiriVelo",
    role: "Software Engineering Intern",
    description:
      "Built an iOS prototype that streamed live dog-walk GPS updates to a web dashboard and displayed the completed route, distance, and duration. Verified background tracking on a locked iPhone over cellular.",
    tags: ["React Native", "Expo", "Supabase", "Next.js", "MapLibre"],
    logo: "tirivelo",
  },
  {
    id: "nokia",
    period: ["Summer", "2025"],
    company: "Nokia",
    role: "Software Engineering Intern",
    description: "Increased testing coverage for NSP DCA platform by 80% and worked on production React/Redux/TypeScript applications",
    tags: ["React", "TypeScript", "Redux", "Cypress"],
    logo: "nokia",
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

export function ExperienceTimeline() {
  const timelineRef = useRef<HTMLElement>(null);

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

    return () => resizeObserver.disconnect();
  }, []);

  return (
    <section
      ref={timelineRef}
      className="experience-timeline"
      aria-label="Experience timeline"
    >
      <h2 className="sr-only">Experience</h2>

      {experienceEntries.map((entry) => (
        <article className="experience-entry" key={entry.id} data-tour-target={entry.id === "nokia" ? "experience" : undefined}>
          <div className="experience-entry__period" aria-label={entry.period.join(" ")}>
            {entry.period.map((line) => (
              <span key={line}>{line}</span>
            ))}
            <span className="experience-entry__rule" aria-hidden="true" />
          </div>

          <span className="experience-entry__node" aria-hidden="true">
            <span />
          </span>

          <div className="experience-card" data-tour-focus-block={entry.id === "nokia" ? "experience-card" : undefined}>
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

            <span className="experience-card__arrow" aria-hidden="true">
              <ArrowRight strokeWidth={1.45} />
            </span>
          </div>
        </article>
      ))}
    </section>
  );
}
