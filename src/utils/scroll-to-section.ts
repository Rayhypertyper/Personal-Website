import { HOME_SECTION_IDS, type HomeSection } from "../portfolio-navigation";
import { scrollWindowWithOvershoot } from "./overshoot-scroll";
import { canTransitionToSection, transitionToSection } from "./section-transition";

/**
 * Takes the home page to a section, and focuses it, or `focusId` inside it. Animated, it is a shared
 * element transition, or a scroll in a browser that can't make one.
 */
export function scrollToSection(view: HomeSection, { animate, focusId }: { animate: boolean; focusId?: string }) {
  const section = document.getElementById(HOME_SECTION_IDS[view]);
  if (!section) return;
  const focusTarget = (focusId ? document.getElementById(focusId) : null) ?? section;
  if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    focusTarget.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: "instant", block: "start" });
    return;
  }
  if (canTransitionToSection()) {
    transitionToSection(view, section, focusTarget);
    return;
  }
  focusTarget.focus({ preventScroll: true });
  const scrollMargin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  scrollWindowWithOvershoot(section.getBoundingClientRect().top + window.scrollY - scrollMargin);
}
