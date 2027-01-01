import { StrictMode, useCallback, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AirCADVideoIntro } from "../src/components/AirCADVideoIntro";
import { KeyboardVideoIntro } from "../src/components/KeyboardVideoIntro";
import "../src/guided-tour-overhaul.css";
import { featured } from "./work";
import { Portfolio } from "./portfolio";

// Set the palette before any links or buttons can transition from daylight.
try {
  if (localStorage.getItem("ray-design-preview") === "night") document.documentElement.dataset.theme = "dark";
} catch { /* Browsers with storage disabled start in daylight. */ }

const root = document.getElementById("preview")!;
const path = location.pathname.replace(/\/+$/, "");
const initialIntro = path === "/keyboard" ? "keyboard" : path === "/aircad" ? "aircad" : null;

const initialProject = initialIntro
  ? featured.find(project => project.id === (initialIntro === "keyboard" ? "invisiboard" : "aircad"))
  : undefined;

function Site() {
  const [intro, setIntro] = useState(initialIntro);

  useLayoutEffect(() => {
    if (!intro) return;
    const html = document.documentElement;
    html.dataset.tourImplementation = "overhaul";
    html.style.removeProperty("background");
    root.inert = true;
    return () => {
      root.inert = false;
      delete html.dataset.tourImplementation;
    };
  }, [intro]);

  const target = useCallback(() =>
    root.querySelector<HTMLElement>(`[data-demo-origin="${intro}"]`), [intro]);

  const prepareExit = useCallback(() => {
    target()?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [target]);

  const finish = useCallback(() => {
    window.history.replaceState(null, "", "/#projects");
    setIntro(null);
    root.inert = false;
    target()?.closest("button")?.focus({ preventScroll: true });
    document.title = "Ray Xu | Software Engineer";
  }, [target]);

  const Intro = intro === "keyboard" ? KeyboardVideoIntro : AirCADVideoIntro;

  return (
    <>
      <Portfolio initialProject={initialProject} introPlaying={Boolean(intro)} />
      {intro && <Intro onBeforeExit={prepareExit} onComplete={finish} />}
    </>
  );
}

createRoot(root).render(<StrictMode><Site /></StrictMode>);
