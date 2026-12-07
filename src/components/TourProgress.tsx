import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** `elapsed` is the time spent on stop `stopId`, kept across pauses and remounts. */
export interface TourProgressClock { stopId: string; elapsed: number }

interface TourProgressProps {
  clock: RefObject<TourProgressClock>;
  stops: { id: string; title: string; estimatedMs: number; filter: string }[];
  stopIndex: number;
  frozen: boolean;
  complete: boolean;
  reducedMotion: boolean;
  onNavigate: (index: number) => void;
}

export function TourProgress({ clock, stops, stopIndex, frozen, complete, reducedMotion, onNavigate }: TourProgressProps) {
  const fill = useRef<HTMLElement>(null);
  const animation = useRef<Animation | null>(null);
  const stop = stops[stopIndex];
  // What is left of this stop plus the measured length of every stop after it, so Back, Next and the
  // progress dots keep the countdown true.
  const readSecondsLeft = () => {
    const spentMs = Math.min(stop.estimatedMs, Number(animation.current?.currentTime ?? clock.current.elapsed));
    const laterMs = stops.slice(stopIndex + 1).reduce((sum, item) => sum + item.estimatedMs, 0);
    return Math.max(1, Math.floor((laterMs + stop.estimatedMs - spentMs) / 1000));
  };
  const [secondsLeft, setSecondsLeft] = useState(readSecondsLeft);
  useLayoutEffect(() => {
    if (clock.current.stopId !== stop.id) {
      clock.current.stopId = stop.id;
      clock.current.elapsed = 0;
    }
    if (!fill.current) return;
    const progress = fill.current.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: stop.estimatedMs, easing: "linear", fill: "both" });
    animation.current = progress;
    progress.currentTime = clock.current.elapsed;
    if (frozen) progress.pause();
    return () => { clock.current.elapsed = Number(progress.currentTime ?? 0); progress.cancel(); animation.current = null; };
  }, [stop.id, stop.estimatedMs]);
  useEffect(() => {
    if (complete && animation.current) animation.current.currentTime = stop.estimatedMs;
  }, [complete, stop.estimatedMs]);
  useEffect(() => {
    if (frozen) animation.current?.pause(); else animation.current?.play();
  }, [frozen, stop.id]);
  // Before paint, so a remount never shows a stale number.
  useLayoutEffect(() => {
    if (complete) return;
    setSecondsLeft(readSecondsLeft());
    if (frozen) return;
    const timer = window.setInterval(() => setSecondsLeft(readSecondsLeft()), 200);
    return () => window.clearInterval(timer);
  }, [frozen, complete, stopIndex, stops]);
  const remaining = complete ? 0 : secondsLeft;
  return <div className="guided-tour__progress">
    <nav className="guided-tour__dots" aria-label="Tour progress">
      {stops.map((item, index) => <button key={item.id} className={`guided-tour__dot${index < stopIndex ? " is-visited" : ""}`} type="button"
        aria-label={`Stop ${index + 1} of ${stops.length}: ${item.title}`} aria-current={index === stopIndex ? "step" : undefined} onClick={() => onNavigate(index)}>
        <span><i ref={index === stopIndex ? fill : undefined} style={reducedMotion && index === stopIndex ? { transform: "scaleX(1)" } : undefined} /></span>
      </button>)}
    </nav>
    <p className="guided-tour__time" aria-hidden="true">{stopIndex + 1} / {stops.length} · {remaining > 0 ? "~" : ""}{remaining} s left</p>
  </div>;
}
