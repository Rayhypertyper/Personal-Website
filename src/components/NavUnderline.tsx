import { useLayoutEffect, useRef } from "react";
import { createUnderlineMotion, type UnderlineSpan } from "../utils/underline-motion";

let textContext: CanvasRenderingContext2D | null = null;

// How far the font's line box reaches above its baseline, for the font the link is set in.
function fontAscent(style: CSSStyleDeclaration, fallback: number) {
  textContext ??= document.createElement("canvas").getContext("2d");
  if (!textContext) return fallback;
  textContext.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  return textContext.measureText("x").fontBoundingBoxAscent || fallback;
}

// The current link's text, ends and baseline, across the nav. The stylesheet sets the bar below the
// baseline by the same offset the links' hover underline has.
function spanUnderCurrent(bar: HTMLElement): UnderlineSpan | null {
  const nav = bar.parentElement;
  const link = nav?.querySelector<HTMLElement>("a[aria-current]");
  if (!nav || !link) return null;
  const navBox = nav.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(link);
  const text = range.getBoundingClientRect();
  const baseline = text.top + fontAscent(getComputedStyle(link), text.height * 0.8) - navBox.top;
  const pixel = 1 / window.devicePixelRatio;
  return {
    left: text.left - navBox.left,
    right: text.right - navBox.left,
    top: Math.round(baseline / pixel) * pixel,
  };
}

const sameSpan = (a: UnderlineSpan | null, b: UnderlineSpan | null) =>
  a === b || (a !== null && b !== null
    && Math.abs(a.left - b.left) < 0.5 && Math.abs(a.right - b.right) < 0.5 && Math.abs(a.top - b.top) < 0.5);

/**
 * The underline of the nav link that has `aria-current`, as one bar that slides from link to link.
 * Render it inside the nav; `current` names the current link, so the bar moves when it changes.
 */
export function NavUnderline({ current }: { current: string | null }) {
  const barRef = useRef<HTMLSpanElement>(null);
  const motionRef = useRef<ReturnType<typeof createUnderlineMotion> | null>(null);

  // Starts under the current link, and keeps to it when the links change size (as the web font
  // loads, or the nav rewraps).
  useLayoutEffect(() => {
    const bar = barRef.current;
    const nav = bar?.parentElement;
    if (!bar || !nav) return;
    const motion = createUnderlineMotion(bar);
    motionRef.current = motion;
    motion.place(spanUnderCurrent(bar));
    const observer = new ResizeObserver(() => {
      const span = spanUnderCurrent(bar);
      if (!sameSpan(span, motion.resting)) motion.place(span);
    });
    observer.observe(nav);
    nav.querySelectorAll("a").forEach((link) => observer.observe(link));
    return () => {
      observer.disconnect();
      motion.stop();
      motionRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const bar = barRef.current;
    const motion = motionRef.current;
    if (!bar || !motion) return;
    const span = spanUnderCurrent(bar);
    if (!sameSpan(span, motion.resting)) motion.moveTo(span);
  }, [current]);

  return <span ref={barRef} className="portfolio-header__underline" aria-hidden="true" />;
}
