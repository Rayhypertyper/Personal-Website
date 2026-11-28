import { ArrowDown, ArrowUpRight, Play } from "lucide-react";
import { VIEW_HREFS, type OnViewLink } from "../portfolio-navigation";
import { ProjectDemoLoop } from "./ProjectDemoLoop";
import { TourPageText } from "./TourPageText";

interface AllOverviewProps {
  onViewLink: OnViewLink;
  onTourStart: () => void;
  tourCompleted: boolean;
}

export function AllOverview({ onViewLink, onTourStart, tourCompleted }: AllOverviewProps) {
  return (
    <section className="landing-hero" aria-labelledby="hero-title">
      <div className="portfolio-width landing-hero__inner">
        <div className="landing-hero__announcement">
          <p>Looking for <strong>Summer 2027 internships</strong> #OpenToWork</p>
          <a href={VIEW_HREFS.Contact} onClick={(event) => onViewLink(event, "Contact", "contact-name")}>
            Get in Touch<ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
          </a>
        </div>

        <div className="landing-hero__display">
          <div className="landing-hero__copy">
            <div data-tour-target="identity" data-tour-focus-block="identity">
              <h1 id="hero-title" translate="no">Ray Xu</h1>
              <p className="landing-hero__lead">
                <TourPageText>Computer Science @ University of Waterloo</TourPageText>
              </p>
              <div className="landing-hero__skills">
                <p className="m-0">I build:</p>
                <ul className="m-0 list-disc ps-5">
                  <li>Backends</li>
                  <li>Computer Vision</li>
                  <li>Machine Learning</li>
                </ul>
              </div>
            </div>
            <div className="landing-hero__actions">
              <a className="landing-button landing-button--primary" href={VIEW_HREFS.Projects}
                onClick={(event) => onViewLink(event, "Projects")}>
                View My Work<ArrowDown size={14} strokeWidth={1.5} aria-hidden="true" />
              </a>
              <button className="landing-button landing-button--quiet" type="button" data-tour-entry data-tour-cta="hero"
                aria-label={tourCompleted ? "Replay the quick tour" : undefined} onClick={onTourStart}>
                Quick Tour<Play size={11} fill="currentColor" aria-hidden="true" />
              </button>
            </div>
          </div>

          <figure className="landing-hero__figure">
            <p className="landing-hero__recognition">Hack the North 2026 Semifinalist</p>
            <div className="landing-hero__art">
              <div className="landing-hero__crop" aria-hidden="true"><i /><i /><i /><i /></div>
              <ProjectDemoLoop
                className="landing-hero__image"
                title="AirCAD"
                src="/aircad-preview.mp4"
                poster="/aircad-demo-poster.jpg"
                width={1280}
                height={720}
                suspended={false}
              />
            </div>
            <figcaption>
              <a href="/aircad/" translate="no">
                AirCAD<ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
              </a>
              <span>CAD with gestures and a pen</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
