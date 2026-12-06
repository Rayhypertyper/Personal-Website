import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// The banner flutters gently behind the plane the whole time it is on screen, and a hover or focus
// sends a stronger gust down the cloth. With reduced motion it hangs still.
const IDLE_ENERGY = 0.3;
// The flutter eases in over this long each time it starts, in ms, so it doesn't pop in.
const EASE_IN_MS = 800;
const GUST_MS = 1900;
const GUST_ENERGY = 0.6;
// How far the cloth's trailing end swings at full flutter, in px.
const FLUTTER_PX = 7;
// Ripples per second down the cloth, and the plane's slower bob, in Hz.
const RIPPLE_HZ = 1.2;
const BOB_HZ = 0.55;
const BOB_PX = 3;
const PITCH_DEG = 4;
const TILT_DEG = 0.7;
// Spacing of the points along the cloth's edges, in px.
const EDGE_STEP = 6;

// The extra flutter a gust adds, `elapsed` ms after it begins: a quick swell, then a long fade to 0.
function gustAt(elapsed: number) {
  const progress = Math.max(0, elapsed) / GUST_MS;
  if (progress >= 1) return 0;
  return GUST_ENERGY * (progress < 0.15 ? progress / 0.15 : (1 - (progress - 0.15) / 0.85) ** 2);
}

// The cloth's outline: still at the pole on the right, swinging more toward the trailing end.
function clothPath(width: number, height: number, amplitude: number, phase: number) {
  const wavelength = Math.min(220, Math.max(120, width * 0.28));
  const k = (2 * Math.PI) / wavelength;
  const edgeAt = (x: number, offset: number) => {
    const fromPole = width - x;
    return amplitude * (fromPole / width) ** 1.1 * Math.sin(k * fromPole - phase + offset);
  };
  const xs: number[] = [];
  for (let x = width; x > 0; x -= EDGE_STEP) xs.push(x);
  xs.push(0);
  const top = xs.map((x) => `${x.toFixed(1)} ${edgeAt(x, 0).toFixed(2)}`);
  const bottom = xs.reverse().map((x) => `${x.toFixed(1)} ${(height + edgeAt(x, 0.35)).toFixed(2)}`);
  return { d: `M${top.join("L")}L${bottom.join("L")}Z`, wavelength };
}

const restPath = (width: number, height: number) => `M0 0H${width}V${height}H0Z`;

export function TowBanner({ children }: { children: ReactNode }) {
  const ids = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const foldsId = `${ids}-folds`;
  const fadeId = `${ids}-fade`;
  const maskId = `${ids}-mask`;
  const towRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<SVGSVGElement>(null);
  const clothRef = useRef<SVGSVGElement>(null);
  const gustRef = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const tow = towRef.current;
    const banner = bannerRef.current;
    const plane = planeRef.current;
    const cloth = clothRef.current;
    if (!tow || !banner || !plane || !cloth) return;
    const fill = cloth.querySelector<SVGPathElement>(".tow__cloth-fill");
    const folds = cloth.querySelector<SVGPathElement>(".tow__cloth-folds");
    const foldGradient = cloth.querySelector<SVGLinearGradientElement>(`#${CSS.escape(foldsId)}`);
    const pole = cloth.querySelector<SVGLineElement>(".tow__pole");
    if (!fill || !folds || !foldGradient || !pole) return;

    const motionQuery = window.matchMedia(REDUCED_MOTION_QUERY);
    let width = banner.offsetWidth;
    let height = banner.offsetHeight;
    let running = false;
    let onScreen = false;
    let frame = 0;
    // When the flutter last started, and when the current gust began; 0 for none yet.
    let start = 0;
    let gustStart = 0;

    const measure = () => {
      width = banner.offsetWidth;
      height = banner.offsetHeight;
      cloth.setAttribute("viewBox", `0 0 ${width} ${height}`);
      pole.setAttribute("x1", String(width));
      pole.setAttribute("x2", String(width));
      pole.setAttribute("y2", String(height + 3));
    };

    const drawCloth = (amplitude: number, phase: number) => {
      const { d, wavelength } = clothPath(width, height, amplitude, phase);
      fill.setAttribute("d", d);
      folds.setAttribute("d", d);
      folds.style.opacity = String(Math.min(1, amplitude / FLUTTER_PX));
      // The folds shade where the cloth slopes, travelling with the ripples.
      const shift = (((width - (phase * wavelength) / (2 * Math.PI)) % wavelength) + wavelength) % wavelength;
      foldGradient.setAttribute("x2", wavelength.toFixed(1));
      foldGradient.setAttribute("gradientTransform", `translate(${shift.toFixed(1)} 0)`);
    };

    const rest = () => {
      tow.removeAttribute("data-gust");
      tow.style.transform = "";
      banner.style.transform = "";
      plane.style.transform = "";
      fill.setAttribute("d", restPath(width, height));
      folds.setAttribute("d", restPath(width, height));
      folds.style.opacity = "0";
    };

    const step = (now: number) => {
      if (!start) start = now;
      const elapsed = now - start;
      let energy = IDLE_ENERGY * Math.min(1, elapsed / EASE_IN_MS);
      if (gustStart) {
        energy += gustAt(now - gustStart);
        if (now - gustStart >= GUST_MS) {
          gustStart = 0;
          tow.removeAttribute("data-gust");
        }
      }
      const seconds = elapsed / 1000;
      const bob = 2 * Math.PI * BOB_HZ * seconds;
      tow.style.transform = `translateY(${(BOB_PX * energy * Math.sin(bob)).toFixed(2)}px)`;
      // Nose up while climbing; the cloth's tail swings a beat behind the plane.
      plane.style.transform = `rotate(${(PITCH_DEG * energy * Math.cos(bob)).toFixed(2)}deg)`;
      banner.style.transform = `rotate(${(TILT_DEG * energy * Math.sin(bob - 0.9)).toFixed(3)}deg)`;
      drawCloth(FLUTTER_PX * energy, 2 * Math.PI * RIPPLE_HZ * seconds);
      frame = requestAnimationFrame(step);
    };

    // Flutter only while the banner is on screen and motion is welcome. A background tab pauses
    // requestAnimationFrame by itself.
    const update = () => {
      const shouldRun = onScreen && !motionQuery.matches;
      if (shouldRun === running) return;
      running = shouldRun;
      cancelAnimationFrame(frame);
      if (running) {
        start = 0;
        frame = requestAnimationFrame(step);
      } else {
        gustStart = 0;
        rest();
      }
    };

    // A gust already blowing runs its course, so the cloth never drops back mid-swell.
    gustRef.current = () => {
      if (!running || gustStart) return;
      gustStart = performance.now();
      tow.setAttribute("data-gust", "");
    };

    measure();
    const resizeObserver = new ResizeObserver(() => {
      measure();
      if (!running) rest();
    });
    resizeObserver.observe(banner);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false;
      update();
    });
    intersectionObserver.observe(tow);
    motionQuery.addEventListener("change", update);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      motionQuery.removeEventListener("change", update);
      gustRef.current = () => {};
      running = false;
      rest();
    };
  }, [foldsId]);

  return (
    <div className="tow" ref={towRef} onPointerEnter={() => gustRef.current()} onFocus={() => gustRef.current()}>
      <div className="tow__banner" ref={bannerRef}>
        <svg className="tow__cloth" ref={clothRef} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
          focusable="false">
          <defs>
            <linearGradient id={foldsId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="160" y2="0"
              spreadMethod="repeat">
              <stop offset="0" stopColor="#fff" stopOpacity=".45" />
              <stop offset=".25" stopColor="#fff" stopOpacity="0" />
              <stop offset=".5" stopColor="#000" stopOpacity=".16" />
              <stop offset=".75" stopColor="#000" stopOpacity="0" />
              <stop offset="1" stopColor="#fff" stopOpacity=".45" />
            </linearGradient>
            <linearGradient id={fadeId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#000" />
            </linearGradient>
            <mask id={maskId} maskContentUnits="objectBoundingBox">
              <rect width="1" height="1" fill={`url(#${fadeId})`} />
            </mask>
          </defs>
          <path className="tow__cloth-fill" d={restPath(100, 100)} />
          <path className="tow__cloth-folds" d={restPath(100, 100)} fill={`url(#${foldsId})`}
            mask={`url(#${maskId})`} opacity="0" />
          <line className="tow__pole" x1="100" y1="-3" x2="100" y2="103" />
        </svg>
        <svg className="tow__bridle" viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true"
          focusable="false">
          <path d="M0 0L20 50L0 100" />
        </svg>
        {children}
      </div>
      <svg className="tow__plane" ref={planeRef} viewBox="0 0 112 48" aria-hidden="true" focusable="false">
        <path className="tow__line" d="M0 24Q19 27.5 37 25.4" />
        <g transform="translate(34 0)">
          <path className="tow__accent" d="M4.6 22.6 1.2 9.8c-.3-1.3 1.2-2 2.1-1.1l12 12.4Z" />
          <path className="tow__body"
            d="M3 22.6C18 20.6 33 16.2 49 16.2h14c6.4 0 10.6 4.2 10.6 8.6S69.4 33 63 33H36C21 33 11 28.6 3 25.4Z" />
          <path className="tow__stripe" d="M9 25.6c15 1.8 34 1.6 64-.4" />
          <rect className="tow__accent" x="1" y="23.2" width="13.5" height="2.8" rx="1.4" />
          <path className="tow__window" d="M46 18.4h11.6l5 5H46Z" />
          <path className="tow__strut" d="M50.5 31.8 41 16.6" />
          <path className="tow__accent" d="M34 16.4C40 12.6 56 11.4 62 12.2c3.4.5 3.6 4.2.4 4.4H35c-1 0-1.4 0-1-.2Z" />
          <path className="tow__strut" d="M56 33l2 5.2" />
          <circle className="tow__wheel" cx="58.4" cy="40" r="3.4" />
          <ellipse className="tow__prop-disk" cx="76.4" cy="24.8" rx="1.8" ry="13" />
          <rect className="tow__prop-blade" x="75.5" y="12.2" width="1.8" height="25.2" rx=".9" />
          <ellipse className="tow__spinner" cx="75" cy="24.8" rx="2.4" ry="3.2" />
        </g>
      </svg>
    </div>
  );
}
