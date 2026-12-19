import type { MouseEvent } from "react";
import type { FilterName } from "./components/FilterTabs";

const originalHome = "/original/";

export const VIEW_HREFS: Readonly<Record<FilterName, string>> = {
  All: originalHome,
  Projects: originalHome + "#work",
  Experience: originalHome + "#experience",
  Contact: originalHome + "#contact",
  About: originalHome + "#about",
  Map: originalHome + "#map",
};

export function getPagePath() {
  return window.location.pathname.replace(/\/+$/, "") || "/";
}

// The views that are sections of the home page, in the order they follow the hero, by element id.
export const HOME_SECTION_IDS = { Projects: "work", Experience: "experience", Contact: "contact" } as const;
export type HomeSection = keyof typeof HOME_SECTION_IDS;
export const HOME_SECTIONS = Object.keys(HOME_SECTION_IDS) as HomeSection[];

export const isHomeSection = (view: FilterName): view is HomeSection => view in HOME_SECTION_IDS;

// The home page section the address points at. /projects/ and the project intros land on the projects.
export function getHomeSection(): HomeSection | null {
  const id = window.location.hash.slice(1);
  const section = HOME_SECTIONS.find((view) => HOME_SECTION_IDS[view] === id);
  if (section) return section;
  return ["/projects", "/keyboard", "/aircad"].includes(getPagePath()) ? "Projects" : null;
}

export function getPortfolioView(): FilterName {
  if (getHomeSection()) return "All";

  const href = originalHome + window.location.hash;
  const view = (Object.keys(VIEW_HREFS) as FilterName[]).find((section) => VIEW_HREFS[section] === href);
  return view ?? "All";
}

export function isPlainLinkClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.defaultPrevented && event.button === 0
    && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export type OnViewLink = (event: MouseEvent<HTMLAnchorElement>, view: FilterName, focusId?: string) => void;
