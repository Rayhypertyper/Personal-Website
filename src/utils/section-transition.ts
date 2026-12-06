import { HOME_SECTIONS, HOME_SECTION_IDS, VIEW_HREFS, type HomeSection } from "../portfolio-navigation";
import "../section-transition.css";

/*
 * Going to a home page section is a shared element transition rather than a scroll: the page cuts to
 * the section, and what is on screen that the section also shows moves and grows into its place
 * there. Elements pair up by their `data-shared` key: the hero's "AirCAD ↗" caption becomes the AirCAD
 * project's heading and its cube, its "Get in Touch" the contact heading. Failing those, the nav's
 * link to the section becomes the section's heading. Only once they have landed does the rest of the
 * page on screen come in around them.
 */

const SHARED_CLASS = "section-shared";
// Room a shared element keeps from the nav and the bottom of the screen where it lands.
const EDGE_MARGIN = 16;

type SharedElement = HTMLElement | SVGElement;
type SharedPair = { source: SharedElement; target: SharedElement };
type Landing = { y: number; slack: number };

let stopCurrent: (() => void) | null = null;

const header = () => document.querySelector<HTMLElement>(".portfolio-header");
const navBottom = () => header()?.getBoundingClientRect().bottom ?? 0;
const isInNav = (element: Element) => Boolean(header()?.contains(element));
const isShared = (element: Element | null | undefined): element is SharedElement =>
  element instanceof HTMLElement || element instanceof SVGElement;

// Where the window stops for the section, and how much further down it may go while the section's
// heading still shows below the nav, to bring a shared element whole onto the screen.
function landingFor(section: HTMLElement): Landing {
  const scrollMargin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  const y = Math.min(Math.max(section.getBoundingClientRect().top + window.scrollY - scrollMargin, 0), maxY);
  const heading = section.querySelector("h2");
  if (!heading) return { y, slack: 0 };
  const headingTop = heading.getBoundingClientRect().top + window.scrollY - y;
  return { y, slack: Math.max(0, Math.min(headingTop - navBottom() - EDGE_MARGIN / 2, maxY - y)) };
}

// The least scroll from the landing at which `target` shows whole, or null if none does.
function scrollShowing(target: SharedElement, landing: Landing) {
  const box = target.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  const top = box.top + window.scrollY - landing.y;
  const nudge = Math.max(0, top + box.height - (window.innerHeight - EDGE_MARGIN));
  if (nudge > landing.slack || top - nudge < navBottom() + EDGE_MARGIN / 2) return null;
  return landing.y + nudge;
}

const clearsNavAt = (target: SharedElement, scrollY: number) =>
  target.getBoundingClientRect().top + window.scrollY - scrollY >= navBottom() + EDGE_MARGIN / 2;

function isOnScreen(element: SharedElement) {
  const box = element.getBoundingClientRect();
  const top = isInNav(element) ? 0 : navBottom();
  return box.width > 0 && box.height > 0 && box.top >= top && box.bottom <= window.innerHeight
    // An element broken over lines can't be carried as one.
    && element.getClientRects().length === 1
    && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
}

// The pairs to carry into the section, and where the window stops to show them all.
function pickPairs(view: HomeSection, section: HTMLElement, landing: Landing) {
  const found: (SharedPair & { scrollY: number })[] = [];
  for (const target of section.querySelectorAll("[data-shared]")) {
    const key = isShared(target) ? target.dataset.shared : undefined;
    const scrollY = key && isShared(target) ? scrollShowing(target, landing) : null;
    if (!key || scrollY === null) continue;
    const source = [...document.querySelectorAll(`[data-shared="${CSS.escape(key)}"]`)]
      .find((element) => isShared(element) && !section.contains(element) && isOnScreen(element));
    if (isShared(source) && isShared(target)) found.push({ source, target, scrollY });
  }
  if (found.length) {
    const scrollY = Math.max(...found.map((pair) => pair.scrollY));
    return { pairs: found.filter(({ target }) => clearsNavAt(target, scrollY)), scrollY };
  }

  const navLabel = header()?.querySelector(`nav a[href="${VIEW_HREFS[view]}"] > .portfolio-header__label`);
  const heading = section.querySelector("h2");
  const scrollY = isShared(heading) ? scrollShowing(heading, landing) : null;
  if (!isShared(navLabel) || !isShared(heading) || scrollY === null || !isOnScreen(navLabel)) {
    return { pairs: [], scrollY: landing.y };
  }
  return { pairs: [{ source: navLabel, target: heading }], scrollY };
}

const nameAs = (element: SharedElement, index: number) => {
  element.style.setProperty("view-transition-name", `${SHARED_CLASS}-${index}`);
  element.style.setProperty("view-transition-class", SHARED_CLASS);
};
const unname = (element: SharedElement) => {
  element.style.removeProperty("view-transition-name");
  element.style.removeProperty("view-transition-class");
};

const isEntrance = (animation: Animation) => {
  const end = animation.effect?.getComputedTiming().endTime;
  return animation.timeline === document.timeline && typeof end === "number" && Number.isFinite(end);
};

// A target still waiting on its entrance (the projects make theirs when first seen) would land
// faded and out of place, so whatever brings it in is over at once.
function settleEntrance(target: SharedElement, section: HTMLElement) {
  for (let element: Element | null = target; element && element !== section; element = element.parentElement) {
    element.getAnimations().filter(isEntrance).forEach((animation) => animation.finish());
  }
}

// The home page sections on screen once the window has moved. They show nothing but the shared
// elements until those land (section-transition.css), and then the rest comes in.
const sectionsOnScreen = () => HOME_SECTIONS.flatMap((view) => {
  const section = document.getElementById(HOME_SECTION_IDS[view]);
  const box = section?.getBoundingClientRect();
  return section && box && box.bottom > navBottom() && box.top < window.innerHeight ? [section] : [];
});

const hasOwnEntrance = (element: Element, subtree: boolean) => element.getAnimations({ subtree })
  .some((animation) => animation instanceof CSSAnimation && isEntrance(animation) && animation.playState !== "finished");

// The parts of `container` to bring in once the shared elements land: the largest that hold neither
// a shared element nor anything with an entrance of its own, which it makes for itself.
function entranceBlocks(container: Element, targets: readonly Element[]): Element[] {
  return [...container.children].flatMap((child) => {
    if (targets.includes(child) || hasOwnEntrance(child, false)) return [];
    const holdsTarget = targets.some((target) => child.contains(target));
    return holdsTarget || hasOwnEntrance(child, true) ? entranceBlocks(child, targets) : [child];
  });
}

// The rest of the page rises into place after the shared elements, from the top of the screen down.
const ENTRANCE_MS = 460;
const ENTRANCE_SPREAD_MS = 200;
const ENTRANCE_EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

function enterAround(sections: readonly HTMLElement[], targets: readonly Element[]) {
  sections.flatMap((section) => entranceBlocks(section, targets)).forEach((block) => {
    const box = block.getBoundingClientRect();
    if (!box.width || !box.height || box.bottom < 0 || box.top > window.innerHeight) return;
    const delay = Math.round(Math.min(Math.max(box.top / window.innerHeight, 0), 1) * ENTRANCE_SPREAD_MS);
    // One keyframe: each block ends at its own opacity and offset, whatever they are.
    block.animate([{ opacity: 0, translate: "0 12px", offset: 0 }], {
      duration: ENTRANCE_MS, delay, easing: ENTRANCE_EASE, fill: "backwards",
    });
  });
}

/** Whether this browser can make the shared element transition to a section. */
export const canTransitionToSection = () => "startViewTransition" in document;

/** Takes the home page to `view`'s `section` with a shared element transition, and focuses `focusTarget`. */
export function transitionToSection(view: HomeSection, section: HTMLElement, focusTarget: HTMLElement) {
  stopCurrent?.();
  const landing = landingFor(section);
  if (Math.abs(landing.y - window.scrollY) < 1) {
    focusTarget.focus({ preventScroll: true });
    return;
  }

  const root = document.documentElement;
  const { pairs, scrollY } = pickPairs(view, section, landing);
  pairs.forEach(({ source }, index) => nameAs(source, index));
  root.dataset.sectionTransition = "";

  const targets = pairs.map(({ target }) => target);
  let arriving: HTMLElement[] = [];
  let ended = false;
  const transition = document.startViewTransition(() => {
    // A newer transition stopped this one before it got here, and takes the page on from where it is.
    if (ended) return;
    pairs.forEach(({ source, target }, index) => {
      unname(source);
      nameAs(target, index);
      settleEntrance(target, section);
      target.dataset.sectionTarget = "";
    });
    window.scrollTo({ top: scrollY, behavior: "instant" });
    focusTarget.focus({ preventScroll: true });
    // With nothing to carry over, the page simply crossfades.
    arriving = pairs.length ? sectionsOnScreen() : [];
    arriving.forEach((element) => (element.dataset.sectionArriving = ""));
  });

  const end = (landed: boolean) => {
    if (ended) return;
    ended = true;
    // Started before the sections show again, so nothing shows before its entrance.
    if (landed) enterAround(arriving, targets);
    arriving.forEach((element) => delete element.dataset.sectionArriving);
    pairs.forEach(({ source, target }) => {
      unname(source);
      unname(target);
      delete target.dataset.sectionTarget;
    });
    delete root.dataset.sectionTransition;
    // Hiding the section may have taken focus from what was focused in it.
    if (landed && document.activeElement === document.body) focusTarget.focus({ preventScroll: true });
    if (stopCurrent === stop) stopCurrent = null;
  };
  const stop = () => {
    transition.skipTransition();
    end(false);
  };
  stopCurrent = stop;
  // A transition skipped by a newer one rejects `ready`; there is nothing to do about it.
  transition.ready.catch(() => {});
  void transition.finished.finally(() => end(true));
}
