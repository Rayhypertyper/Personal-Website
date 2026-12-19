import { useLayoutEffect, useRef, type RefObject } from "react";
import { Pixels, type Sizes } from "./pixels";
import { pond } from "./pond";
import { animate, type ScenePose } from "./wildlife";
import { Foreground } from "./Foreground";
import { Ion } from "./Ion";
import { treeMotion, treeSource } from "./tree";
import day from "../art/hillside-day.avif";
import nightSky from "../art/hillside-night.avif";
import foothills from "../art/campus-day.avif";
import atriumDay from "../art/atrium-day.avif";
import atriumNight from "../art/atrium-night.avif";
import hallsDay from "../art/halls-day.avif";
import hallsNight from "../art/halls-night.avif";
import cloudDepthDay from "../art/depth-cloud-day.png";
import cloudDepthNight from "../art/depth-cloud-night.png";

function paint(canvas: HTMLCanvasElement, width: number, height: number, night: boolean) {
  canvas.width = width;
  canvas.height = height;
  return new Pixels(canvas.getContext("2d")!, night);
}

type ArtPair = { day: string; night: string; className?: string; priority?: "day" | "night" };
function ThemeArt({ day, night, className, priority }: ArtPair) {
  return <>
    <img className={className} src={day} alt="" data-art-light="day"
      fetchPriority={priority === "day" ? "high" : undefined} />
    <img className={className} src={night} alt="" data-art-light="night"
      fetchPriority={priority === "night" ? "high" : undefined} />
  </>;
}

// Wait for the actual elements that will be painted, not a separate preload
// that the browser might still have to decode again at the point of the swap.
export async function prepareArtwork(world: HTMLDivElement, night: boolean) {
  const images = world.querySelectorAll<HTMLImageElement>(`img[data-art-light="${night ? "night" : "day"}"]`);
  await Promise.allSettled([...Array.from(images, image => image.decode()), treeSource().decode()]);
}

export function Waterloo({ night, suspended, ref, name }: {
  night: boolean; suspended: boolean; ref: RefObject<HTMLDivElement | null>;
  name: { given: string; surname: string };
}) {
  const paused = useRef(suspended);
  // Changing light rebuilds the canvases, not the camera or animation clock.
  const pose = useRef<ScenePose | undefined>(undefined);
  paused.current = suspended;

  useLayoutEffect(() => {
    const world = ref.current!;
    const terrain = world.querySelector<HTMLCanvasElement>(".terrain-layer")!;
    const life = world.querySelector<HTMLCanvasElement>(".life-layer")!;
    const tree = treeMotion(world.querySelector<HTMLCanvasElement>(".tree")!, night);
    const landscape = world.querySelector<HTMLElement>(".landscape")!;
    const campus = world.querySelector<HTMLElement>(".campus")!;
    const depthPlane = world.querySelector<HTMLElement>(".title-depth-plane")!;
    const depthInk = depthPlane.firstElementChild as HTMLSpanElement;
    const original = document.querySelector<HTMLSpanElement>(".hero-title-run");
    let disposed = false;

    function alignDepthTitle() {
      if (!original || disposed) return;
      const source = original.getBoundingClientRect();
      const frame = depthPlane.getBoundingClientRect();
      const camera = getComputedStyle(campus);
      const pan = parseFloat(camera.getPropertyValue("--scene-pan")) || 0;
      const lift = parseFloat(camera.getPropertyValue("--scene-lift")) || 0;
      const type = getComputedStyle(original);
      Object.assign(depthInk.style, {
        left: `${source.left - frame.left + pan}px`,
        top: `${source.top - frame.top + lift}px`,
        fontFamily: type.fontFamily,
        fontSize: type.fontSize,
        fontWeight: type.fontWeight,
        fontSynthesis: type.fontSynthesis,
        lineHeight: type.lineHeight,
        letterSpacing: type.letterSpacing,
        wordSpacing: type.wordSpacing,
        transform: type.transform,
      });
      depthPlane.dataset.aligned = "";
      original.closest("h1")?.classList.add("depth-ready");
    }
    const [home, projects, experience, about, contact] = ["home", "projects", "experience", "about", "contact"]
      .map(id => document.getElementById(id)!);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => ScenePose) | undefined;
    let previous = "";
    let terrainKey = "";

    function draw() {
      const width = world.clientWidth;
      if (!width) return;
      const mobile = matchMedia("(max-width: 45rem)").matches;
      const w = mobile ? Math.max(362, Math.round(width * .62)) : 640;
      const unit = width / w;
      const pixels = (top: number) => Math.round(top / unit);
      const s: Sizes = {
        mobile, w, h: pixels(world.clientHeight), shore: pixels(home.offsetHeight),
        stacked: matchMedia("(max-width: 52rem)").matches,
        surface: pixels(experience.offsetTop), about: pixels(about.offsetTop), contact: pixels(contact.offsetTop),
        margin: pixels(projects.offsetLeft),
      };
      // Keep the scenery in place as the mobile browser toolbar retracts.
      const layout = JSON.stringify(s) + ":" + width;
      const frameHeight = Math.ceil(Math.max(innerHeight, document.documentElement.clientHeight) / unit) + 1;
      const key = [layout, motion.matches, motion.matches ? frameHeight : 0].join(":");
      if (key === previous) {
        alignDepthTitle();
        if (life.height < frameHeight) {
          life.height = frameHeight + 96;
          life.style.height = life.height * unit + "px";
        }
        return;
      }
      previous = key;
      const previousPose = stop?.() ?? pose.current;
      if (layout !== terrainKey) {
        terrainKey = layout;
        // Scale all the artwork together, anchored to the bank. A narrow
        // viewport crops the quiet sky on the left and adds sky above.
        landscape.style.height = home.offsetHeight + "px";
        campus.style.width = 640 * unit + 8 + "px";
        const artHeight = Math.min(home.offsetHeight + 1, 280 * unit);
        campus.style.height = artHeight + "px";
        depthPlane.style.setProperty("--depth-height", home.offsetHeight + 1 + "px");
        depthPlane.style.setProperty("--depth-art-height", artHeight + "px");
        // Leave room for the top of the crown where the sky extends above
        // the original picture. Its roots stay at the same spot on the bank.
        campus.style.setProperty("--tree-scale", String(Math.max(.78, 1 - Math.max(0, s.shore - 280) / 230)));
        landscape.classList.toggle("tall-sky", s.shore > 280);
        pond(paint(terrain, w, s.h, night), s);
      }
      alignDepthTitle();
      const animals = paint(life, w, frameHeight + (mobile ? 96 : 0), night);
      life.style.height = animals.ctx.canvas.height * unit + "px";
      stop = animate({
        campus, tree: tree.draw, animals, s, unit, reduced: motion.matches, paused: () => paused.current,
      }, previousPose);
    }
    const observer = new ResizeObserver(draw);
    [world, home, projects, experience, about, contact].forEach(el => observer.observe(el));
    if (original) observer.observe(original);
    void document.fonts.ready.then(alignDepthTitle);
    motion.addEventListener("change", draw);
    window.addEventListener("resize", draw);
    draw();
    return () => {
      disposed = true;
      pose.current = stop?.();
      tree.dispose();
      observer.disconnect();
      motion.removeEventListener("change", draw);
      window.removeEventListener("resize", draw);
    };
  }, [night, ref]);

  // Keep both versions mounted so layout, requests and calibration don't
  // change underneath a visible image when the palette changes.
  return <div ref={ref} className="world" data-scene-light={night ? "night" : "day"} aria-hidden="true">
    <div className="landscape">
      <div className="campus">
        <ThemeArt className="panorama" day={day} night={nightSky} priority={night ? "night" : "day"} />
        <img className="foothills" src={foothills} alt="" data-art-light="day" />
        <div className="distant-sky"><div className="cloud-drift">
          <ThemeArt day={day} night={nightSky} />
        </div></div>
        <img className="moon-gap" src={nightSky} alt="" data-art-light="night" />
        <img className="moon" src={nightSky} alt="" data-art-light="night" />
        <div className="title-depth-plane">
          <span className="title-depth-ink"><span>{name.given} </span>{name.surname}</span>
        </div>
        <ThemeArt className="atrium" day={atriumDay} night={atriumNight} />
        <div className="hall west-hall"><ThemeArt day={hallsDay} night={hallsNight} /></div>
        <div className="hall library"><ThemeArt day={hallsDay} night={hallsNight} /></div>
        <div className="hall east-hall"><ThemeArt day={hallsDay} night={hallsNight} /></div>
        <Ion night={night} />
        <canvas className="tree" />
        <Foreground night={night} />
      </div>
    </div>
    {/* Let the existing palette swap wait for the matching opacity maps as well as the art. */}
    <ThemeArt className="depth-mask-source" day={cloudDepthDay} night={cloudDepthNight} />
    <canvas className="terrain-layer" />
    <canvas className="life-layer" />
  </div>;
}
