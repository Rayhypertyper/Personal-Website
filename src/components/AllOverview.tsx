import { ArrowDown, ArrowUpRight, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { HOME_SECTION_IDS, VIEW_HREFS, type OnViewLink } from "../portfolio-navigation";
import { ContactSection } from "./ContactSection";
import { ExperienceTimeline } from "./ExperienceTimeline";
import { HeroDotGrid } from "./HeroDotGrid";
import { HeroMoon, HeroSky, type SkyAnchor } from "./HeroSky";
import { ProjectDemoLoop } from "./ProjectDemoLoop";
import { ProjectsShowcase } from "./ProjectsShowcase";
import { TourPageText } from "./TourPageText";
import { TowBanner } from "./TowBanner";

interface AllOverviewProps {
  onViewLink: OnViewLink;
  onTourStart: () => void;
  tourCompleted: boolean;
  previewsSuspended: boolean;
  skyAnchor: SkyAnchor;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export function AllOverview({
  onViewLink, onTourStart, tourCompleted, previewsSuspended, skyAnchor, isDarkMode, onToggleTheme,
}: AllOverviewProps) {
  const projectsRef = useRef<HTMLDivElement>(null);
  const [projectsInView, setProjectsInView] = useState(false);
  const [projectsRevealed, setProjectsRevealed] = useState(false);

  // The projects play their previews only while on screen, and make their entrance the first time.
  useEffect(() => {
    const projects = projectsRef.current;
    if (!projects) return;
    const observer = new IntersectionObserver(([entry]) => {
      const inView = entry?.isIntersecting ?? false;
      setProjectsInView(inView);
      if (inView) setProjectsRevealed(true);
    }, { rootMargin: "0px 0px -15% 0px" });
    observer.observe(projects);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing-home">
      <HeroSky anchor={skyAnchor} />
      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="landing-hero__stage">
          <HeroDotGrid />
          <div className="portfolio-width landing-hero__inner">
            <div className="landing-hero__announcement">
              <TowBanner>
                <p>Looking for <strong>Summer 2027 internships</strong> #OpenToWork</p>
                <a href={VIEW_HREFS.Contact} onClick={(event) => onViewLink(event, "Contact", "contact-name")}>
                  <span data-shared="contact">Get in Touch</span><ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </TowBanner>
            </div>

            <div className="landing-hero__display">
              <div className="landing-hero__copy">
                <div data-tour-target="identity" data-tour-focus-block="identity">
                  <h1 id="hero-title" translate="no">Ray Xu</h1>
                  <p className="landing-hero__lead">
                    <TourPageText inline>SWE @ TiriVelo</TourPageText>
                    <span aria-hidden="true"> | </span>
                    <TourPageText inline>CS @ UWaterloo</TourPageText>
                    <span aria-hidden="true"> | </span>
                    <TourPageText inline>Prev @ Nokia</TourPageText>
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
                    <span data-shared="aircad">AirCAD</span>
                  </a>
                  <span>Build CAD using gestures or a pen</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>
      <HeroMoon />
      <div className="landing-section landing-projects" id={HOME_SECTION_IDS.Projects} ref={projectsRef} tabIndex={-1}
        data-revealed={projectsRevealed ? "" : undefined}>
        <div className="portfolio-width">
          <h2 className="landing-section__heading">Projects</h2>
        </div>
        <div className="search-panel__inner">
          <div className="search-results-stack">
            <ProjectsShowcase previewsSuspended={previewsSuspended || !projectsInView} />
          </div>
        </div>
      </div>
      <div className="landing-section landing-experience" id={HOME_SECTION_IDS.Experience} tabIndex={-1}>
        <div className="portfolio-width">
          <ExperienceTimeline headingClassName="landing-section__heading" revealOnScroll />
        </div>
      </div>
      <div className="landing-section landing-contact" id={HOME_SECTION_IDS.Contact} tabIndex={-1}>
        <ContactSection isDarkMode={isDarkMode} onToggleTheme={onToggleTheme} />
      </div>
    </div>
  );
}
