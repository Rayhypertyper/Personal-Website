import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/*
 * The site has two faces: the full portfolio, and a minimal page of what Ray is doing currently,
 * lately and usually. The address decides which one shows, so either can be linked to, and the
 * toggle in each one's top bar switches between them in place.
 */

export type SiteMode = "portfolio" | "minimal";

export const SITE_MODE_HREFS: Readonly<Record<SiteMode, string>> = {
  portfolio: "/",
  minimal: "/minimal/",
};

const CHANGE_EVENT = "site-mode-change";

const readSiteMode = (): SiteMode =>
  window.location.pathname.replace(/\/+$/, "") === "/minimal" ? "minimal" : "portfolio";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export const useSiteMode = () => useSyncExternalStore(subscribe, readSiteMode);

/** Crossfades to the other face, while the toggle's knob slides across (site-mode-toggle.css). */
export function switchSiteMode(mode: SiteMode) {
  if (mode === "portfolio") {
    window.location.assign(SITE_MODE_HREFS.portfolio);
    return;
  }

  const show = () => {
    window.history.pushState(null, "", SITE_MODE_HREFS[mode]);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };
  const root = document.documentElement;
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    show();
    return;
  }
  root.dataset.siteModeTransition = "";
  const transition = document.startViewTransition(() => flushSync(show));
  transition.finished.finally(() => delete root.dataset.siteModeTransition);
}
