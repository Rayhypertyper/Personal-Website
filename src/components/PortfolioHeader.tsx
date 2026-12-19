import { Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GITHUB_URL, LINKEDIN_PROFILE_URL } from "../contact-links";
import {
  HOME_SECTION_IDS, HOME_SECTIONS, VIEW_HREFS, isPlainLinkClick, type HomeSection, type OnViewLink,
} from "../portfolio-navigation";
import type { FilterName } from "./FilterTabs";
import { NavUnderline } from "./NavUnderline";
import { SiteModeToggle } from "./SiteModeToggle";

const links = [
  { view: "Projects", label: "Projects" },
  { view: "Experience", label: "Experience" },
  { view: "Contact", label: "Contact" },
] as const;

// The page's scroll to a section takes 950 ms (overshoot-scroll.ts); past this the scroll decides.
const HEADING_MS = 1200;

export function PortfolioHeader({ activeView, onViewLink }: {
  activeView: FilterName;
  onViewLink: OnViewLink;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [scrolledSection, setScrolledSection] = useState<HomeSection | null>(null);
  // The section a nav link was just clicked for, while the page scrolls to it.
  const [heading, setHeading] = useState<HomeSection | null>(null);

  // On the home page, a section is current from when it fills the lower half of the screen.
  useEffect(() => {
    if (activeView !== "All") return;
    const update = () => {
      setScrolledSection([...HOME_SECTIONS].reverse().find((view) => {
        const section = document.getElementById(HOME_SECTION_IDS[view]);
        return Boolean(section?.getClientRects().length)
          && section!.getBoundingClientRect().top <= window.innerHeight / 2;
      }) ?? null);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [activeView]);

  // The page passes any sections between on its way to a clicked one; the nav marks the clicked one
  // from the start, so its underline goes straight there. The reader taking over the scroll ends it.
  useEffect(() => {
    if (!heading) return;
    if (activeView !== "All" || scrolledSection === heading) {
      setHeading(null);
      return;
    }
    const release = () => setHeading(null);
    const releaseOutsideNav = (event: Event) => {
      if (!(event.target instanceof Node && navRef.current?.contains(event.target))) release();
    };
    const outsideEvents = ["pointerdown", "touchstart", "keydown"] as const;
    const timer = window.setTimeout(release, HEADING_MS);
    window.addEventListener("wheel", release, { passive: true });
    outsideEvents.forEach((type) => window.addEventListener(type, releaseOutsideNav, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("wheel", release);
      outsideEvents.forEach((type) => window.removeEventListener(type, releaseOutsideNav));
    };
  }, [heading, scrolledSection, activeView]);

  const currentFor = (view: FilterName) => {
    if (activeView === view) return "page";
    if (activeView === "All" && view === (heading ?? scrolledSection)) return "location";
    return undefined;
  };
  const current = links.find(({ view }) => currentFor(view))?.view ?? null;

  return (
    <header className={activeView === "All" ? "portfolio-header portfolio-header--sky" : "portfolio-header"}>
      <div className="portfolio-width portfolio-header__inner">
        <a
          className="portfolio-header__wordmark"
          href={VIEW_HREFS.All}
          onClick={(event) => onViewLink(event, "All")}
          aria-label="Ray Xu home"
          aria-current={activeView === "All" ? "page" : undefined}
          translate="no"
        >
          <span className="portfolio-header__mark">
            <span className="portfolio-header__name">Ray</span>
            <Sun className="portfolio-header__sun" size={28} strokeWidth={1.5} aria-hidden="true" />
            <Moon className="portfolio-header__moon" size={24} strokeWidth={1.5} aria-hidden="true" />
          </span>
        </a>
        <nav ref={navRef} aria-label="Main navigation">
          {links.map(({ view, label }) => (
            <a
              key={view}
              href={VIEW_HREFS[view]}
              onClick={(event) => {
                if (activeView === "All" && isPlainLinkClick(event)) setHeading(view);
                onViewLink(event, view);
              }}
              aria-current={currentFor(view)}
              data-filter-label={view === "Contact" ? "contact" : undefined}
            >
              <span className="portfolio-header__label">{label}</span>
            </a>
          ))}
          <NavUnderline current={current} />
        </nav>
        <div className="portfolio-header__end">
          <div className="portfolio-header__social-links">
            <a href={GITHUB_URL}>
              GitHub
            </a>
            <a href={LINKEDIN_PROFILE_URL}>
              LinkedIn
            </a>
          </div>
          <SiteModeToggle />
        </div>
      </div>
    </header>
  );
}
