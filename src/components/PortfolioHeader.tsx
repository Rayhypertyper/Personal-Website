import { ArrowUpRight, Sun } from "lucide-react";
import { GITHUB_URL, LINKEDIN_PROFILE_URL } from "../contact-links";
import { VIEW_HREFS, type OnViewLink } from "../portfolio-navigation";
import type { FilterName } from "./FilterTabs";

const links = [
  { view: "Projects", label: "Projects" },
  { view: "Experience", label: "Experience" },
  { view: "Contact", label: "Contact" },
] as const;

export function PortfolioHeader({ activeView, onViewLink }: {
  activeView: FilterName;
  onViewLink: OnViewLink;
}) {
  return (
    <header className="portfolio-header">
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
          </span>
        </a>
        <nav aria-label="Main navigation">
          {links.map(({ view, label }) => (
            <a
              key={view}
              href={VIEW_HREFS[view]}
              onClick={(event) => onViewLink(event, view)}
              aria-current={activeView === view ? "page" : undefined}
              data-filter-label={view === "Contact" ? "contact" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="portfolio-header__social-links">
          <a href={GITHUB_URL}>
            GitHub<ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
          </a>
          <a href={LINKEDIN_PROFILE_URL}>
            LinkedIn<ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
