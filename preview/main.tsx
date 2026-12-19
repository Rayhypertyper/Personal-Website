import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Portfolio } from "./portfolio";

// Set the palette before any links or buttons can transition from daylight.
try {
  if (localStorage.getItem("ray-design-preview") === "night") document.documentElement.dataset.theme = "dark";
} catch { /* Browsers with storage disabled start in daylight. */ }

createRoot(document.getElementById("preview")!).render(
  <StrictMode><Portfolio /></StrictMode>,
);
