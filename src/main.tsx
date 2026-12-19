import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { MinimalSite } from "./minimal/MinimalSite";
import { useSiteMode } from "./site-mode";
import "../styles.css";
import "./landing.css";

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

const root = document.getElementById("portfolioSearchRoot");

if (!root) {
  throw new Error("Missing portfolio mount point");
}

// The address picks the face: the full portfolio, or the minimal page at /minimal/ (site-mode.ts).
function Site() {
  return useSiteMode() === "minimal" ? <MinimalSite /> : <App />;
}

createRoot(root).render(
  <StrictMode>
    <Site />
  </StrictMode>,
);
