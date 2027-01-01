import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play, RotateCcw, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ProjectDemoLoop } from "../src/components/ProjectDemoLoop";
import { featured, type Project } from "./work";

type ViewerProps = {
  project: Project | "tour";
  introPlaying: boolean;
  onDismiss: () => void;
};

export function ProjectViewer({ project, introPlaying, onDismiss }: ViewerProps) {
  const fromIntro = useRef(introPlaying).current;
  const dialog = useRef<HTMLDialogElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const touring = project === "tour";
  const [index, setIndex] = useState(() => touring ? 0 : featured.indexOf(project));
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [hidden, setHidden] = useState(document.hidden);
  const [ended, setEnded] = useState(false);
  const current = featured[index];
  const { title, recording, screenshot } = current;
  const playing = touring && !paused && !hidden && !ended;

  // Keep the viewer underneath the fullscreen clip until its exit finishes.
  useLayoutEffect(() => {
    const element = dialog.current!;
    if (introPlaying) element.show();
    else element.showModal();
    return () => element.close();
  }, [introPlaying]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    const video = clip.current;
    if (!video) return;
    if (!playing) {
      video.pause();
      return;
    }
    void video.play().catch((error) => {
      if (error.name !== "AbortError") setPaused(true);
    });
  }, [index, playing]);

  function goTo(step: number) {
    if (step < 0 || step >= featured.length) return;
    setIndex(step);
    setEnded(false);
    dialog.current?.scrollTo({ top: 0, behavior: "instant" });
  }

  function togglePlay() {
    if (ended) goTo(0);
    setPaused(ended ? false : !paused);
  }

  const last = index === featured.length - 1;
  return (
    <dialog ref={dialog} className="viewer" data-from-intro={fromIntro} aria-labelledby="viewer-title"
      onCancel={onDismiss}
      onClick={event => { if (event.target === event.currentTarget) onDismiss(); }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") goTo(index - 1);
        if (event.key === "ArrowRight") goTo(index + 1);
      }}>
      <article>
        <header className="viewer-header">
          <span>{touring ? "Quick tour" : "Selected work"} &nbsp; {index + 1} / {featured.length}</span>
          {touring && (
            <button type="button" className="round-control" onClick={togglePlay}
              aria-label={ended ? "Replay tour" : paused ? "Play tour" : "Pause tour"}>
              {ended ? <RotateCcw /> : paused ? <Play /> : <Pause />}
            </button>
          )}
          <button type="button" className="round-control" onClick={onDismiss} aria-label="Close project viewer"><X /></button>
        </header>
        {touring && <div className="timer" data-playing={playing}>
          <span key={current.id} className={current.id} onAnimationEnd={() => last ? setEnded(true) : goTo(index + 1)} />
        </div>}
        <div key={current.id} className="demo">
          {recording ? (
            touring ? (
              <video ref={clip} src={recording.clip} poster={recording.poster} aria-label={title + " demo"}
                muted playsInline preload="auto" onError={() => setPaused(true)} />
            ) : (
              <ProjectDemoLoop className="loop" title={title} src={recording.clip} poster={recording.poster}
                width={1280} height={current.id === "aircad" ? 720 : 832} suspended={hidden || introPlaying} />
            )
          ) : (
            <a href={screenshot} target="_blank" rel="noreferrer" aria-label="Open full-size Scout screenshot">
              <img src={screenshot} alt="Scout dashboard with internship filters, crawl results and a matching role" />
            </a>
          )}
        </div>
        <div className="viewer-copy" aria-live="polite" aria-atomic="true">
          <h2 id="viewer-title">{title}</h2>
          <p>{touring ? current.summary : current.detail}</p>
          <p className="result">{current.result}</p>
          {!touring && <p className="stack">{current.stack}</p>}
        </div>
        <footer className="viewer-links">
          <div>
            {recording && <a href={recording.full} target="_blank" rel="noreferrer">Full demo <ArrowUpRight /></a>}
            {current.devpost && <a href={current.devpost} target="_blank" rel="noreferrer">Devpost <ArrowUpRight /></a>}
            <a href={current.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight /></a>
          </div>
          <div>
            <button className="round-control" type="button" disabled={index === 0}
              aria-label="Previous project" onClick={() => goTo(index - 1)}><ArrowLeft /></button>
            <button className="round-control" type="button" onClick={() => last ? onDismiss() : goTo(index + 1)}
              aria-label={last ? "Finish" : "Next project"}>{last ? "Done" : <ArrowRight />}</button>
          </div>
        </footer>
      </article>
    </dialog>
  );
}
