import student from "../art/student.webp";

// The offset alpha picks out just the moon-facing edges of the group.
function Moonlight() {
  return <filter id="moon-student" colorInterpolationFilters="sRGB">
    <feColorMatrix type="matrix" values="
        .67  -.16 -.04 0 .012
        .055  .43 .095 0 .009
        .025  .17  .66 0 .055
           0    0    0 1 0" result="shade" />
    <feOffset in="SourceAlpha" dx="2" dy="3" result="inset" />
    <feComposite in="SourceAlpha" in2="inset" operator="out" result="edge" />
    <feFlood floodColor="#a6dfff" floodOpacity=".66" />
    <feComposite in2="edge" operator="in" />
    <feMerge>
      <feMergeNode in="shade" />
      <feMergeNode />
    </feMerge>
  </filter>;
}

// Rebuild the keys under the original hand. The elbow stays planted,
// while the fingers can lift clear of the keyboard independently.
function TypingHands({ night }: { night: boolean }) {
  return <g>
    <path fill="#353546" d="M1485 616h38v8h4v6h-42z" />
    <path fill="#08091b" d="M1484 630h54v17h-16v6h-12v-7h-10v-5h-16z" />
    <path fill="#9f97a9" d="M1484 634h41v12h-18v-4h-11v-4h-12z" />
    <path fill="#474657" d="M1484 634h7v4h-7zM1494 634h7v4h-7zM1504 634h7v4h-7zM1498 639h8v4h-8zM1509 639h8v4h-8z" />
    <g className="far-hand">
      <path fill="#0a0a1d" d="M1502 632v-8h5v-5h7v-3h12v4h4v4h7v12h-12v-4z" />
      <path fill="#ef9266" d="M1506 631v-5h5v-4h6v-3h7v4h5v4h8v6h-11v-4h-13v2z" />
      <path fill="#ffce9d" d="M1511 625v-3h6v-3h7v4h-6v2z" />
    </g>
    <g className="typing-wrist">
      <path fill="#08081b" d="M1494 635v-10h6v-5h16v4h5v4h5v3h10v4h3v9h-10v10h-7v-6h-6v-4h-8v-5h-6v-4z" />
      <path fill="#ad573f" d="M1507 621h9v4h5v4h5v3h8v5h-10v-4h-6v-4h-11z" />
      <path fill="#f58e60" d="M1497 632v-6h6v-3h11v4h5v4h6v3h10v4h7v14h-13v-2h-5v-5h-6v-4h-8v-5h-6v-4z" />
      <path fill="#ffc391" d="M1504 624h10v3h5v4h6v3h10v5h8v13h-10v-4h-6v-4h-5v-5h-9v-4h-9z" />
      <g className="typing-fingers">
        <path fill="#09091c" d="M1485 638v-9h5v-4h5v-3h9v6h-4v4h-4v6z" />
        <path fill="#f48d5e" d="M1488 636v-5h5v-4h5v-3h7v5h-5v3h-6v4z" />
        <path fill={night ? "#fff6ef" : "#ffcf97"} d="M1488 633v-3h5v-4h5v-3h7v5h-6v3h-5v2z" />
      </g>
      <path fill="#ffc391" d="M1499 626h13v6h-7v3h-5v2h-4v-6h3z" />
      <path fill="#da7756" d="M1499 628h7v3h-7z" />
    </g>
    <path fill="#ffc090" d="M1535 637h10v4h3v10h-10v-5h-3z" />
  </g>;
}

// Follow the tilt of the painted screen. Only the bottom row is revealed
// one character at a time; the two finished lines above it scroll together.
function LaptopCode() {
  // Keep the typing clock's five-unit character cells. Fit 17 columns and
  // the caret on the 55-unit screen by narrowing this group, not the hands.
  return <g className="laptop-code" transform="translate(1452 584) skewX(21) scale(.625 1)">
    <clipPath id="laptop-screen">
      <rect width="88" height="18" />
      <rect className="typed" y="18" width="45" height="9" />
    </clipPath>
    <g clipPath="url(#laptop-screen)" fill="#9df5ea" fontFamily="Menlo, monospace"
      fontWeight="bold" fontSize="8.3">
      <text y="7"><tspan fill="#ffac98">def</tspan> twoSum<tspan fill="#ffdf8b">(a, t)</tspan>:</text>
      <text x="6" y="7">seen = <tspan fill="#ffdf8b">{"{}"}</tspan></text>
      <text x="6" y="7">i = <tspan fill="#ffdf8b">0</tspan></text>
      <text x="6" y="7"><tspan fill="#ffac98">for</tspan> x <tspan fill="#ffac98">in</tspan> a:</text>
      <text x="12" y="7">y = t - x</text>
      <text x="12" y="7"><tspan fill="#ffac98">if</tspan> y <tspan fill="#ffac98">in</tspan> seen:</text>
      <text x="18" y="7">j = seen<tspan fill="#ffdf8b">[y]</tspan></text>
      <text x="18" y="7"><tspan fill="#ffac98">return</tspan> <tspan fill="#ffdf8b">[j, i]</tspan></text>
      <text x="12" y="7">seen<tspan fill="#ffdf8b">[x]</tspan> = i</text>
      <text x="12" y="7">i += <tspan fill="#ffdf8b">1</tspan></text>
    </g>
    <rect className="caret" x="45" y="19" width="3" height="7" fill="#fff4c3" />
  </g>;
}

const gooseScale = "translate(1340 724) scale(.88) translate(-1340 -724)";

export function Foreground({ night }: { night: boolean }) {
  // Coordinates share the panorama's frame, so all four subjects keep
  // their footing at every screen size and during scroll parallax.
  return <svg className="foreground" viewBox="0 0 1920 818" preserveAspectRatio="none">
    <defs>
      <Moonlight />
      {/* Separate the sprites along transparent gaps, stepping around the student's sleeve. */}
      <image id="study-art" href={student} x="1240" y="458" width="590" height="268" />
      <clipPath id="study-goose"><rect x="1240" y="458" width="167" height="268" /></clipPath>
      <clipPath id="study-person"><path d="M1407 458H1672V662H1662V726H1407Z" /></clipPath>
      <clipPath id="study-bag"><path d="M1672 458H1830V726H1662V662H1672Z" /></clipPath>
      <g id="study-group">
        <use href="#study-art" clipPath="url(#study-goose)" transform={gooseScale} />
        <use href="#study-art" clipPath="url(#study-person)" />
        <use href="#study-art" clipPath="url(#study-bag)"
          transform="translate(1737 724) scale(.88) translate(-1737 -724)" />
        <TypingHands night={night} />
      </g>
      <mask id="study-silhouette" style={{ maskType: "alpha" }}>
        <use href="#study-group" />
      </mask>
      <radialGradient id="screen-light" gradientUnits="userSpaceOnUse" cx="1530" cy="609" r="92">
        <stop stopColor="#a1ebff" stopOpacity=".52" />
        <stop offset=".44" stopColor="#64bcff" stopOpacity=".31" />
        <stop offset="1" stopColor="#3679ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="ground-shade" x2="0" y2="1">
        <stop offset=".62" stopColor="#17283d" stopOpacity="0" />
        <stop offset="1" stopColor="#17283d" stopOpacity=".22" />
      </linearGradient>
    </defs>
    <g fill={night ? "#020d24" : "#173d30"}>
      <path opacity=".34" d="M1784 648h25v-6h48v-5h63v34h-43v-5h-36v-5h-38v-5h-19z" />
      <path opacity=".55" d="M1816 648h20v-6h36v-5h48v16h-42v4h-31v-4h-31z" />
    </g>
    <g transform="translate(22 3)">
      <g fill={night ? "#020d24" : "#173d30"} opacity=".7">
        <path d="M1416 721h17v-6h45v-6h212v6h97v3h32v5h-11v3h-45v3h-69v-3h-20v4h-65v4h-94v-4h-71v-3h-28z" />
        <path transform={gooseScale} d="M1295 721h12v-5h52v3h27v6h-20v3h-61v-3h-10z" />
      </g>
      <use href="#study-group" filter={night ? "url(#moon-student)" : undefined} />
      <g mask="url(#study-silhouette)">
        {night ? <>
          <rect x="1438" y="517" width="184" height="184" fill="url(#screen-light)" />
          <path fill="#a8d9ff" d="M1444 578h63v3h-63zM1444 581h4v10h-4zM1448 591h4v10h-4z" />
        </> : <rect x="1240" y="458" width="590" height="268" fill="url(#ground-shade)" />}
      </g>
      <LaptopCode />
    </g>
  </svg>;
}
