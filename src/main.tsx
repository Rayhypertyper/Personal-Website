import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "../styles.css";
import "./landing.css";

if ("scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

const root = document.getElementById("portfolioSearchRoot");

if (!root) {
  throw new Error("Missing portfolio mount point");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
