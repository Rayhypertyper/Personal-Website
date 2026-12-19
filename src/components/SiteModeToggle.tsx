import { switchSiteMode, useSiteMode } from "../site-mode";
import "../site-mode-toggle.css";

/** The switch between the full portfolio and the minimal page. It sits at the right end of both top bars. */
export function SiteModeToggle() {
  const minimal = useSiteMode() === "minimal";

  return (
    <button
      className="site-mode-toggle"
      type="button"
      role="switch"
      aria-checked={minimal}
      onClick={() => switchSiteMode(minimal ? "portfolio" : "minimal")}
    >
      <span className="site-mode-toggle__label">Minimal</span>
      <span className="site-mode-toggle__track" aria-hidden="true">
        <span className="site-mode-toggle__knob" />
      </span>
    </button>
  );
}
