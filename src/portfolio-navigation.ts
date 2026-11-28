import type { MouseEvent } from "react";
import type { FilterName } from "./components/FilterTabs";

export const VIEW_HREFS: Readonly<Record<FilterName, string>> = {
  All: "/",
  Projects: "/projects/",
  Experience: "/#experience",
  Contact: "/#contact",
  About: "/#about",
  Map: "/#map",
};

export function getPagePath() {
  return window.location.pathname.replace(/\/+$/, "") || "/";
}

export function getPortfolioView(): FilterName {
  if (["/projects", "/keyboard", "/aircad"].includes(getPagePath())) return "Projects";

  const href = "/" + window.location.hash;
  const view = (Object.keys(VIEW_HREFS) as FilterName[]).find((section) => VIEW_HREFS[section] === href);
  return view ?? "All";
}

export function isPlainLinkClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.defaultPrevented && event.button === 0
    && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export type OnViewLink = (event: MouseEvent<HTMLAnchorElement>, view: FilterName, focusId?: string) => void;
