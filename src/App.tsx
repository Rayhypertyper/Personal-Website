import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FilterName } from "./components/FilterTabs";
import { PortfolioHeader } from "./components/PortfolioHeader";
import { PersonalGlobe } from "./components/PersonalGlobe";
import { AllOverview } from "./components/AllOverview";
import { ProjectsShowcase } from "./components/ProjectsShowcase";
import { KeyboardVideoIntro } from "./components/KeyboardVideoIntro";
import { AirCADVideoIntro } from "./components/AirCADVideoIntro";
import { ExperienceTimeline } from "./components/ExperienceTimeline";
import { AboutSection } from "./components/AboutSection";
import { ContactSection } from "./components/ContactSection";
import { UnderConstructionOverlay } from "./components/UnderConstructionOverlay";
import { GuidedTour, TOUR_STOPS } from "./components/GuidedTour";
import { hasCompletedTour, TOUR_STORAGE_KEY } from "./contact-links";
import { getPagePath, getPortfolioView, isPlainLinkClick, VIEW_HREFS, type OnViewLink } from "./portfolio-navigation";
import { TOUR_OVERHAUL_ENABLED } from "./tour-config";
import "./globe.css";

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "instant" });
}

export function App() {
  const [keyboardIntro, setKeyboardIntro] = useState(() => getPagePath() === "/keyboard");
  const [aircadIntro, setAircadIntro] = useState(() => getPagePath() === "/aircad");
  const [activeView, setActiveView] = useState(getPortfolioView);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [tourStop, setTourStop] = useState<number | null>(null);
  const [tourPaused, setTourPaused] = useState(false);
  const [tourCompleted, setTourCompleted] = useState(hasCompletedTour);
  const [contactNoteNudge, setContactNoteNudge] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const viewFocusId = useRef<string | null>(null);
  const restoreIntroFocus = useRef(false);
  const tourHasHistoryEntry = useRef(false);
  const previewsSuspended = keyboardIntro || aircadIntro || (tourStop !== null && !tourPaused);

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
    showView("Projects", "replaceState");
    restoreIntroFocus.current = true;
    setKeyboardIntro(false);
    setAircadIntro(false);
  }, [showView]);

  useEffect(() => {
    if (keyboardIntro || aircadIntro || !restoreIntroFocus.current) return;
    restoreIntroFocus.current = false;
    const workLink = document.querySelector<HTMLElement>('.portfolio-header nav [aria-current="page"]');
    (workLink ?? mainRef.current)?.focus({ preventScroll: true });
  }, [keyboardIntro, aircadIntro]);

  const exitTour = useCallback((restoreFocus = true) => {
    setTourStop(null);
    setTourPaused(false);
    if (!restoreFocus) return;
    requestAnimationFrame(() => {
      const focusTarget = document.querySelector<HTMLElement>("[data-tour-entry]")
        ?? document.querySelector<HTMLElement>('.portfolio-header nav [aria-current="page"]')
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

  const changeView = useCallback((view: FilterName, focusId = "results") => {
    setContactNoteNudge(false);
    if (!tourPaused) exitTour(false);
    if (view === activeView) {
      scrollToTop();
      return;
    }
    viewFocusId.current = focusId;
    showView(view, "pushState");
  }, [activeView, exitTour, showView, tourPaused]);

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
    };
    window.addEventListener("popstate", handleBackOrForward);
    return () => window.removeEventListener("popstate", handleBackOrForward);
  }, [exitTour]);

  useEffect(() => {
    document.documentElement.dataset.theme = isDarkMode ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", isDarkMode ? "#111a23" : "#f0f5f6");
  }, [isDarkMode]);

  useLayoutEffect(() => {
    document.documentElement.dataset.tourImplementation = TOUR_OVERHAUL_ENABLED ? "overhaul" : "baseline";
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.projectsPage = String(activeView === "Projects");
    scrollToTop();
    if (viewFocusId.current) {
      const focusTarget = document.getElementById(viewFocusId.current) ?? mainRef.current;
      viewFocusId.current = null;
      focusTarget?.focus({ preventScroll: focusTarget === mainRef.current });
    }
  }, [activeView]);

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
        data-tour-contact-nudge={contactNoteNudge && tourStop === null && activeView === "Contact" ? "true" : undefined}
        onAnimationEnd={(event) => {
          // Consume this completion cue so returning to Contact cannot replay it.
          if (event.animationName === "tour-note-nudge") setContactNoteNudge(false);
        }}
      >
        {home ? (
          <AllOverview onViewLink={onViewLink} onTourStart={startTour} tourCompleted={tourCompleted} />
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
                <ContactSection
                  isDarkMode={isDarkMode}
                  onToggleTheme={() => setIsDarkMode((current) => !current)}
                />
              )}
            </div>
          </div>
        )}
        {tourStop !== null ? (
          <GuidedTour stopIndex={tourStop} paused={tourPaused} onPauseChange={changeTourPause}
            onNavigate={navigateTour} onExit={exitTour} onComplete={completeTour} />
        ) : null}
        {keyboardIntro ? <KeyboardVideoIntro onComplete={finishProjectIntro} /> : null}
        {aircadIntro ? <AirCADVideoIntro onComplete={finishProjectIntro} /> : null}
      </main>
    </>
  );
}
