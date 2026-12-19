import type { ReactNode } from "react";

/*
 * What the minimal page says. Edit freely: each section is a short list, one line per item, all in
 * lowercase. UPDATED is the date shown at the bottom of the page, so visitors know how fresh it is.
 */

export const UPDATED = "2026-12-07";

export type NowSection = {
  id: "currently" | "lately" | "previously" | "usually";
  items: readonly ReactNode[];
};

type OrgProps = {
  href: string;
  logo: string;
  width: number;
  height: number;
  children: string;
};

/** A place, linked, with its small logo before its name. */
function Org({ href, logo, width, height, children }: OrgProps) {
  return (
    <a className="minimal-org" href={href}>
      <img src={logo} width={width} height={height} alt="" />
      {children}
    </a>
  );
}

export const NOW_SECTIONS: readonly NowSection[] = [
  {
    id: "currently",
    items: [
      <>swe @ <Org href="https://www.tirivelo.ca/" logo="/tirivelo-mark.png" width={61} height={54}>tirivelo</Org></>,
      <>studying cs @ <Org href="https://uwaterloo.ca/" logo="/uwaterloo-shield.png" width={45} height={54}>uwaterloo</Org></>,
      <>looking for summer 2027 internships</>,
    ],
  },
  {
    id: "lately",
    items: [
      <>building scout, an internship finder</>,
      <>built <a href="https://github.com/Rayhypertyper/Parrot">parrot</a> @ yc hackathon</>,
      <>built <a href="/aircad-demo.mp4">aircad</a>, semifinalist @ hack the north</>,
    ],
  },
  {
    id: "previously",
    items: [
      <>swe @ <Org href="https://www.nokia.com/" logo="/nokia-mark.png" width={48} height={54}>nokia</Org></>,
    ],
  },
  {
    id: "usually",
    items: [
      <>soccer/pickleball/gym</>,
      <>typing (top 1% on monkeytype)</>,
      <>baking</>,
    ],
  },
];
