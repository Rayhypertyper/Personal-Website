import { useLayoutEffect } from "react";
import { SiteModeToggle } from "../components/SiteModeToggle";
import { CONTACT_EMAIL, DEVPOST_URL, GITHUB_URL, LINKEDIN_PROFILE_URL, RESUME_URL } from "../contact-links";
import { NOW_SECTIONS, UPDATED } from "./now";
import "./minimal.css";

const TITLE = "Ray Xu";
// The toggle always goes back to the portfolio's home page (site-mode.ts), whose title is this.
const PORTFOLIO_TITLE = "Ray Xu | Software Developer";

// The cream it sits on (minimal.css), for the browser's toolbar.
const CREAM = "#f6e8e0";

const updatedLabel = new Date(`${UPDATED}T12:00:00`)
  .toLocaleDateString("en", { month: "long", year: "numeric" })
  .toLowerCase();

const links = [
  { label: "github", href: GITHUB_URL },
  { label: "linkedin", href: LINKEDIN_PROFILE_URL },
  { label: "devpost", href: DEVPOST_URL },
  CONTACT_EMAIL ? { label: "email", href: `mailto:${CONTACT_EMAIL}` } : null,
  RESUME_URL ? { label: "résumé", href: RESUME_URL } : null,
].filter((link) => link !== null);

/** The minimal face of the site: what Ray is doing currently, lately, previously and usually. */
export function MinimalSite() {
  // Always light, on cream, whatever the hour. The portfolio sets its own theme again when it returns.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", CREAM);
    window.scrollTo({ top: 0, behavior: "instant" });
    document.title = TITLE;
    return () => { document.title = PORTFOLIO_TITLE; };
  }, []);

  return (
    <div className="minimal-site">
      <header className="portfolio-width minimal-site__bar">
        <SiteModeToggle />
      </header>
      <main className="minimal-site__main" id="results" tabIndex={-1}>
        <h1 translate="no">Ray Xu</h1>
        {NOW_SECTIONS.map(({ id, items }) => (
          <section className="minimal-section" key={id} aria-labelledby={`minimal-${id}`}>
            <h2 id={`minimal-${id}`}>{id}</h2>
            <ul>
              {items.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </section>
        ))}
        <footer className="minimal-site__footer">
          <ul aria-label="Elsewhere">
            {links.map(({ label, href }) => <li key={label}><a href={href}>{label}</a></li>)}
          </ul>
          <p>updated {updatedLabel}</p>
        </footer>
      </main>
    </div>
  );
}
