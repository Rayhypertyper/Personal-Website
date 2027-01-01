import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TourDemo, type TourDemoSource } from "./TourDemoOverhaul";
import { KEYBOARD_DEMO_SRC } from "../tour-config";
import "../keyboard-video-intro.css";

const KEYBOARD_CLIP: TourDemoSource = {
  stopId: "keyboard",
  src: KEYBOARD_DEMO_SRC,
  poster: "/invisible-keyboard-intro-poster.jpg",
  title: "Invisiboard",
  start: 44,
  end: 63,
  playbackRate: 1.65,
};

export function KeyboardVideoIntro({ onComplete, onBeforeExit }: { onComplete: () => void; onBeforeExit?: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const finishingRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const page = document.getElementById("home");
    if (page) page.inert = true;
    const onVisibilityChange = () => setHidden(document.hidden);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onBeforeExit?.();
        onComplete();
      }
    };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => setReducedMotion(motion.matches);
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("keydown", onKeyDown);
    motion.addEventListener("change", onMotionChange);

    return () => {
      if (page) page.inert = false;
      delete document.documentElement.dataset.keyboardIntro;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("keydown", onKeyDown);
      motion.removeEventListener("change", onMotionChange);
    };
  }, [onBeforeExit, onComplete]);

  return createPortal(
    <TourDemo source={KEYBOARD_CLIP} presentation="standalone" active paused={paused} hidden={hidden}
      reducedMotion={reducedMotion} stageRef={stageRef} finishingRef={finishingRef}
      onPauseChange={setPaused} onFullscreenChange={() => {}}
      onEntered={() => { delete document.documentElement.dataset.keyboardIntro; }}
      onPlaybackBlocked={() => { setBlocked(true); setPaused(true); }} onBeforeExit={onBeforeExit} onAdvance={onComplete}>
      {blocked ? <button className="keyboard-video-intro__play" type="button" onClick={() => { setBlocked(false); setPaused(false); }}>Play video</button> : null}
    </TourDemo>,
    document.body,
  );
}
