import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FilterName } from "./components/FilterTabs";
import { PortfolioHeader } from "./components/PortfolioHeader";
import { PersonalGlobe } from "./components/PersonalGlobe";
import { AllOverview } from "./components/AllOverview";
import { isSkyDarkAt, type SkyAnchor } from "./components/HeroSky";
import { ProjectsShowcase } from "./components/ProjectsShowcase";
import { KeyboardVideoIntro } from "./components/KeyboardVideoIntro";
import { AirCADVideoIntro } from "./components/AirCADVideoIntro";
import { ExperienceTimeline } from "./components/ExperienceTimeline";
import { AboutSection } from "./components/AboutSection";
import { ContactSection } from "./components/ContactSection";
import { UnderConstructionOverlay } from "./components/UnderConstructionOverlay";
import { GuidedTour, TOUR_STOPS } from "./components/GuidedTour";
import { hasCompletedTour, TOUR_STORAGE_KEY } from "./contact-links";
import { getHomeSection, getPagePath, getPortfolioView, HOME_SECTION_IDS, isHomeSection, isPlainLinkClick, VIEW_HREFS, type OnViewLink } from "./portfolio-navigation";
import { scrollToSection } from "./utils/scroll-to-section";
import { TOUR_OVERHAUL_ENABLED } from "./tour-config";
import "./globe.css";

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "instant" });
}

type Theme = "light" | "dark";

// The theme the visitor's own clock gives: dark from dusk, when the home page's sky turns dark.
const readClockTheme = (): Theme => (isSkyDarkAt(Date.now()) ? "dark" : "light");

export function App() {
  const [keyboardIntro, setKeyboardIntro] = useState(() => getPagePath() === "/keyboard");
  const [aircadIntro, setAircadIntro] = useState(() => getPagePath() === "/aircad");
  const [activeView, setActiveView] = useState(getPortfolioView);
  const [clockTheme, setClockTheme] = useState(readClockTheme);
  const [themeChoice, setThemeChoice] = useState<Theme | null>(null);
  const [tourStop, setTourStop] = useState<number | null>(null);
  const [tourPaused, setTourPaused] = useState(false);
  const [tourCompleted, setTourCompleted] = useState(hasCompletedTour);
  const [contactNoteNudge, setContactNoteNudge] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const viewFocusId = useRef<string | null>(null);
  const restoreIntroFocus = useRef(false);
  const tourHasHistoryEntry = useRef(false);
  // Where the tour's content sat on screen as the tour ended, to keep it there on the home page.
  const tourReturnAnchor = useRef<{ selector: string; top: number | null } | null>(null);
  const activeViewRef = useRef(activeView);
  activeViewRef.current = activeView;
  const tourStopRef = useRef(tourStop);
  tourStopRef.current = tourStop;
  const previewsSuspended = keyboardIntro || aircadIntro || (tourStop !== null && !tourPaused);
  const theme = themeChoice ?? clockTheme;
  const isDarkMode = theme === "dark";
  // The home page's sky shows the visitor's time, unless they picked the theme it isn't showing.
  const skyAnchor: SkyAnchor = theme === clockTheme ? "now" : isDarkMode ? "midnight" : "noon";
  const toggleTheme = () => setThemeChoice(isDarkMode ? "light" : "dark");

  const showView = useCallback((view: FilterName, method: "pushState" | "replaceState") => {
    const href = VIEW_HREFS[view];
    const changed = window.location.pathname + window.location.hash !== href;
    if (changed) window.history[method](null, "", href);
    setActiveView(view);
    return changed;
  }, []);

  const showTourView = useCallback((view: FilterName) => {
    const changed = showView(view, tourHasHistoryEntry.current ? "replaceState" : "pushState");
    if (changed) tourHasHistoryEntry.current = true;
  }, [showView]);

  const finishProjectIntro = useCallback(() => {
    window.history.replaceState(null, "", VIEW_HREFS.Projects);
    restoreIntroFocus.current = true;
    setKeyboardIntro(false);
    setAircadIntro(false);
  }, []);

  useEffect(() => {
    if (keyboardIntro || aircadIntro || !restoreIntroFocus.current) return;
    restoreIntroFocus.current = false;
    const workLink = document.querySelector<HTMLElement>(`.portfolio-header nav a[href="${VIEW_HREFS.Projects}"]`);
    (workLink ?? mainRef.current)?.focus({ preventScroll: true });
  }, [keyboardIntro, aircadIntro]);

  const exitTour = useCallback((restoreFocus = true) => {
    setTourStop(null);
    setTourPaused(false);
    if (!restoreFocus) return;
    requestAnimationFrame(() => {
      const focusTarget = document.querySelector<HTMLElement>("[data-tour-entry]")
        ?? document.querySelector<HTMLElement>('.portfolio-header nav [aria-current]')
        ?? mainRef.current;
      focusTarget?.focus();
    });
  }, []);

  const completeTour = useCallback((restoreFocus = true) => {
    if (TOUR_OVERHAUL_ENABLED) performance.mark("tour:complete");
    setTourCompleted(true);
    setTourStop(null);
    setTourPaused(false);
    setContactNoteNudge(TOUR_OVERHAUL_ENABLED);
    try { localStorage.setItem(TOUR_STORAGE_KEY, "true"); } catch { /* The tour also works without storage. */ }
    if (restoreFocus) requestAnimationFrame(() => {
      const focusTarget = (TOUR_OVERHAUL_ENABLED ? document.querySelector<HTMLInputElement>('.contact-form input[name="name"]') : null)
        ?? document.querySelector<HTMLElement>('[data-tour-target="contact"] h2')
        ?? mainRef.current;
      focusTarget?.focus({ preventScroll: true });
    });
  }, []);

  /**
   * The tour shows each section as a page of its own. Leaving it puts that section back under the hero,
   * with the stop's content where it was on screen. Gives that section, or null when it stays put.
   */
  const returnHomeFromTour = useCallback(() => {
    const view = activeViewRef.current;
    if (!isHomeSection(view)) return null;
    const stop = tourStopRef.current === null ? undefined : TOUR_STOPS[tourStopRef.current];
    const target = stop?.filter === view ? document.querySelector(`[data-tour-target="${stop.id}"]`) : null;
    tourReturnAnchor.current = target
      ? { selector: `[data-tour-target="${stop?.id}"]`, top: target.getBoundingClientRect().top }
      : { selector: `#${HOME_SECTION_IDS[view]}`, top: null };
    setActiveView("All");
    return view;
  }, []);

  const leaveTour = useCallback((restoreFocus = true) => {
    const section = returnHomeFromTour();
    exitTour(restoreFocus && !section);
    if (section && restoreFocus) requestAnimationFrame(() => {
      document.getElementById(HOME_SECTION_IDS[section])?.focus({ preventScroll: true });
    });
  }, [exitTour, returnHomeFromTour]);

  const finishTour = useCallback((restoreFocus = true) => {
    returnHomeFromTour();
    completeTour(restoreFocus);
  }, [completeTour, returnHomeFromTour]);

  const navigateTour = useCallback((index: number) => {
    const stop = TOUR_STOPS[index];
    if (!stop) return;
    setContactNoteNudge(false);
    showTourView(stop.filter);
    setTourStop(index);
  }, [showTourView]);

  const startTour = useCallback(() => {
    setTourPaused(false);
    // Add a history entry only once the tour actually leaves the home view.
    tourHasHistoryEntry.current = false;
    navigateTour(0);
  }, [navigateTour]);

  const changeTourPause = useCallback((paused: boolean) => {
    setTourPaused(paused);
    if (!paused && tourStop !== null) {
      showTourView(TOUR_STOPS[tourStop].filter);
    }
  }, [showTourView, tourStop]);

  const changeView = useCallback((view: FilterName, focusId?: string) => {
    setContactNoteNudge(false);
    if (!tourPaused) exitTour(false);
    // A paused tour hides the sections below the hero, so it keeps to their own views.
    if (isHomeSection(view) && !tourPaused) {
      showView(view, "pushState");
      setActiveView("All");
      const animate = activeView === "All" && tourStop === null;
      requestAnimationFrame(() => scrollToSection(view, { animate, focusId }));
      return;
    }
    if (view === activeView) {
      showView(view, "pushState");
      scrollToTop();
      return;
    }
    viewFocusId.current = focusId ?? "results";
    showView(view, "pushState");
  }, [activeView, exitTour, showView, tourPaused, tourStop]);

  const onViewLink: OnViewLink = (event, view, focusId) => {
    if (!isPlainLinkClick(event)) return;
    event.preventDefault();
    changeView(view, focusId);
  };

  useEffect(() => {
    const handleBackOrForward = () => {
      exitTour(false);
      setContactNoteNudge(false);
      setActiveView(getPortfolioView());
      const section = getHomeSection();
      if (section) requestAnimationFrame(() => scrollToSection(section, { animate: false }));
    };
    window.addEventListener("popstate", handleBackOrForward);
    return () => window.removeEventListener("popstate", handleBackOrForward);
  }, [exitTour]);

  // Coming back to the tab is a fresh look at the clock; a theme flipping mid-read would not be.
  useEffect(() => {
    const recheck = () => {
      if (document.visibilityState === "visible") setClockTheme(readClockTheme());
    };
    document.addEventListener("visibilitychange", recheck);
    return () => document.removeEventListener("visibilitychange", recheck);
  }, []);

  // Before the first paint, so an evening visit never shows the light page.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    // On the home page HeroSky colors the browser's toolbar to match its sky instead.
    if (activeView === "All") return;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#111a23" : "#f0f5f6");
  }, [theme, activeView]);

  useLayoutEffect(() => {
    document.documentElement.dataset.tourImplementation = TOUR_OVERHAUL_ENABLED ? "overhaul" : "baseline";
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.projectsPage = String(activeView === "Projects");
    const tourReturn = tourReturnAnchor.current;
    tourReturnAnchor.current = null;
    const anchor = tourReturn && activeView === "All" ? document.querySelector(tourReturn.selector) : null;
    if (!anchor || !tourReturn) scrollToTop();
    else if (tourReturn.top === null) anchor.scrollIntoView({ behavior: "instant", block: "start" });
    else window.scrollTo({ top: anchor.getBoundingClientRect().top + window.scrollY - tourReturn.top, behavior: "instant" });
    if (viewFocusId.current) {
      const focusTarget = document.getElementById(viewFocusId.current) ?? mainRef.current;
      viewFocusId.current = null;
      focusTarget?.focus({ preventScroll: focusTarget === mainRef.current });
    }
  }, [activeView]);

  useLayoutEffect(() => {
    const section = getHomeSection();
    if (section) scrollToSection(section, { animate: false });
  }, []);

  const home = activeView === "All";
  const viewClass = activeView === "Map" ? " map-search-panel"
    : activeView === "Contact" ? " contact-search-panel"
    : "";

  return (
    <>
      <a className="portfolio-skip-link landing-button" href="#results" onClick={(event) => {
        event.preventDefault();
        mainRef.current?.focus();
      }}>
        Skip to Content
      </a>
      <PortfolioHeader activeView={activeView} onViewLink={onViewLink} />
      <main
        className={`search-panel portfolio-main${viewClass}`}
        id="results"
        ref={mainRef}
        tabIndex={-1}
        data-view={activeView}
        aria-label={home ? "Portfolio home" : activeView}
        data-active-tour-stop={tourStop !== null && !tourPaused ? TOUR_STOPS[tourStop].id : undefined}
        data-tour-contact-nudge={contactNoteNudge && tourStop === null && (home || activeView === "Contact") ? "true" : undefined}
        onAnimationEnd={(event) => {
          // Consume this completion cue so returning to Contact cannot replay it.
          if (event.animationName === "tour-note-nudge") setContactNoteNudge(false);
        }}
      >
        {home ? (
          <AllOverview onViewLink={onViewLink} onTourStart={startTour} tourCompleted={tourCompleted}
            previewsSuspended={previewsSuspended} skyAnchor={skyAnchor}
            isDarkMode={isDarkMode} onToggleTheme={toggleTheme} />
        ) : (
          <div className="search-panel__inner">
            <div className={`search-results-stack${activeView === "Map" ? " map-results" : ""}`}>
              {activeView === "Projects" ? (
                <ProjectsShowcase previewsSuspended={previewsSuspended} />
              ) : activeView === "Map" ? (
                <section className="portfolio-map-panel" id="mapPanel" aria-label="Places on my map">
                  <div className="places-map" aria-label="Map with markers at the University of Waterloo and Ottawa">
                    <div className="personal-globe-root"><PersonalGlobe /></div>
                  </div>
                </section>
              ) : activeView === "Experience" ? (
                <ExperienceTimeline />
              ) : activeView === "About" ? (
                <div className="about-under-construction">
                  <div className="about-under-construction__content" inert>
                    <AboutSection onContactClick={() => changeView("Contact")} />
                  </div>
                  <UnderConstructionOverlay />
                </div>
              ) : (
                <ContactSection isDarkMode={isDarkMode} onToggleTheme={toggleTheme} />
              )}
            </div>
          </div>
        )}
        {tourStop !== null ? (
          <GuidedTour stopIndex={tourStop} paused={tourPaused} onPauseChange={changeTourPause}
            onNavigate={navigateTour} onExit={leaveTour} onComplete={finishTour} />
        ) : null}
        {keyboardIntro ? <KeyboardVideoIntro onComplete={finishProjectIntro} /> : null}
        {aircadIntro ? <AirCADVideoIntro onComplete={finishProjectIntro} /> : null}
      </main>
    </>
  );
}
