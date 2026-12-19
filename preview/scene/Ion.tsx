// The ION platforms sit across Ring Road from Davis, in front of E5/E7.
// In this compressed skyline that strip is below the east hall, behind
// the tree and the student. Use the same coordinates as the foreground.
export function Ion({ night }: { night: boolean }) {
  const ink = night ? "#091630" : "#183650";
  const blue = night ? "#16498a" : "#0863af";
  const body = night ? "#8ca7d4" : "#f7f5df";
  const roof = night ? "#46628c" : "#a3bac7";
  const glass = night ? "#ffd47b" : "#345878";
  const shine = night ? "#fff2b2" : "#80b8ce";

  return <svg className="ion" viewBox="0 0 1920 818" preserveAspectRatio="none"
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
    <g transform="translate(1668 552) skewY(-3)">
      {/* Track bed, catenary and the collector above the middle car. */}
      <path fill={ink} opacity=".72" d="M4 35h189v6H4z" />
      <path fill={roof} d="M3 35h189v2H3z" />
      <path fill={ink} d="M15 2h2v34h-2zM11 5h12v2H11zM175 1h2v34h-2zM169 5h12v2h-12z" />
      <path stroke={ink} fill="none" d="M1 7h191M96 16l7-5-5-4m-5 0h11" />

      <g transform="translate(28 16)">
        <path fill={ink} d="M5 0h139l5 10v6l-3 3H2l-2-3v-6z" />
        <path fill={body} d="M6 1h137l4 8v6H2V9z" />
        <path fill={blue} d="M1 12h147v4h-2v1H3v-1H1zM6 1h137v2H6z" />
        <path fill={roof} d="M18-2h19v2H18zM46-3h14v3H46zM65-2h23v2H65zM104-3h11v3h-11zM122-2h13v2h-13z" />

        {/* Five articulated sections, with the dark front and rear windscreens. */}
        {[0, 1].map(end => <g key={end} transform={end ? "translate(149 0) scale(-1 1)" : undefined}>
          <path fill={blue} d="M5 1h10v16H2l-1-4V9z" />
          <path fill={ink} d="M5 1h9v10H1V9zM16 4h7v7h-7zM34 4h8v7h-8zM44 1h3v16h-3zM49 4h10v7H49zM61 1h3v16h-3z" />
          <path fill={glass} d="M17 5h5v5h-5zM35 5h6v5h-6zM50 5h8v5h-8z" />
          <path fill={shine} d="M17 5h5v1h-5zM35 5h6v1h-6zM50 5h8v1h-8z" />
          <path fill={body} d="M24 3h9v13h-9z" />
          <path fill={ink} d="M25 4h3v7h-3zM29 4h3v7h-3zM28 11h1v5h-1z" />
          <path fill={roof} d="M5 5h3L5 9H3zM10 5h2v4h-2z" />
          <path fill="#ffa537" d="M6 2h6v1H6z" />
          <path fill={end ? "#ff675a" : "#ffffc2"} d="M1 12h3v2H1zM10 12h3v2h-3z" />
        </g>)}
        <path fill={ink} d="M66 4h17v7H66z" />
        <path fill={glass} d="M67 5h7v5h-7zM75 5h7v5h-7z" />
      </g>

      {/* A few nearby leaves break up the straight edge of the rail bed. */}
      <path fill={night ? "#042138" : "#245842"} d="M0 46V32h9v-4h7v3h6v5h6v-2h5v5h8v4h-8v4zM121 46v-6h8v-3h5v2h5v4h6v3zM161 43v-5h8v-3h9v-7h7v-6h9v22z" />
      <path fill={night ? "#0e4253" : "#659930"} d="M9 36v-8h7v3h6v4h-8v3zM25 39v-4h6v4zM123 44v-4h6v-3h5v4h-6v3zM166 43v-5h5v-3h9v-6h5v6h-6v4h-5v4z" />
      <path fill={night ? "#26708a" : "#bfda36"} d="M10 28h6v3h-6zM18 32h4v2h-4zM129 37h4v2h-4zM171 35h5v2h-5zM180 29h4v3h-4z" />
    </g>
  </svg>;
}
