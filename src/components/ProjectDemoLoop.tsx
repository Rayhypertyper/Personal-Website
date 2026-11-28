import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

interface ProjectDemoLoopProps {
  className?: string;
  title: string;
  src: string;
  poster: string;
  width: number;
  height: number;
  suspended: boolean;
  children?: ReactNode;
}

export function ProjectDemoLoop({
  className = "projects-feature__media", title, src, poster, width, height, suspended, children,
}: ProjectDemoLoopProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia(REDUCED_MOTION_QUERY).matches);
  const [playbackPreference, setPlaybackPreference] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const shouldPlay = !suspended && (playbackPreference ?? !reducedMotion);

  useEffect(() => {
    const motion = window.matchMedia(REDUCED_MOTION_QUERY);
    const updateMotion = () => setReducedMotion(motion.matches);
    motion.addEventListener("change", updateMotion);
    return () => motion.removeEventListener("change", updateMotion);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (shouldPlay) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [shouldPlay]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;

    setPlaybackPreference(video.paused);
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  return (
    <div className={className}>
      <video
        ref={videoRef}
        className="projects-feature__video"
        src={src}
        poster={poster}
        width={width}
        height={height}
        preload="none"
        autoPlay={shouldPlay}
        loop
        muted
        playsInline
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {children}
      {!suspended && (
        <button
          type="button"
          className="projects-feature__preview-toggle"
          data-playing={playing}
          aria-label={`${playing ? "Pause" : "Play"} ${title} preview`}
          onClick={togglePlayback}
        >
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
