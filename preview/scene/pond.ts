import { Pixels, type Sizes } from "./pixels";
import { bank } from "./campus";

function lily(p: Pixels, x: number, y: number, radius: number, flower = false) {
  const t = p.tone;
  p.oval(t("#509f9c", "#031f40"), x + 1, y + 2, radius, radius * .4);
  p.oval(t("#318655", "#0c5859"), x, y, radius, radius * .4);
  p.oval(t("#84bf44", "#26817a"), x - 1, y - 1, radius - 1, radius * .36);
  p.rect(t("#d5f080", "#68b5a2"), x - radius + 2, y - Math.floor(radius / 3), radius * .67);
  p.line(t("#398754", "#0e4c5b"), x, y, x + radius - 2, y + 2);
  if (flower) {
    for (const direction of [-1, 1]) {
      p.line(t("#d36089", "#c34c92"), x, y - 3, x + 5 * direction, y - 6, 2);
      p.line(t("#ff9fba", "#f588bd"), x, y - 5, x + 3 * direction, y - 8, 2);
    }
    p.rect(t("#fff8d6", "#ffd5e5"), x, y - 9, 2, 6);
    p.rect("#ffd563", x - 1, y - 4, 4, 2);
  }
}

function reeds(p: Pixels, x: number, y: number, edge: number) {
  const r = p.random, t = p.tone;
  for (let i = 0; i < 12; i++) {
    const dir = r() < .4 ? -1 : 1;
    const foot = x + r(11) * edge, top = foot + (3 + r(13)) * dir;
    const h = 7 + r(22);
    p.line(t("#266453", "#113f4a"), foot, y, (foot + top) / 2, y - h * .6, 2);
    p.line(t("#5f9d39", "#28616c"), (foot + top) / 2, y - h * .6, top, y - h);
    if (i % 5 === 0) {
      p.rect(t("#8e4627", "#7e4d48"), top - 1, y - h - 6, 3, 7);
      p.rect(t("#d7853e", "#ac6954"), top - 1, y - h - 6, 1, 5);
    }
  }
  p.rect(t("#f1fff9", "#589fbe"), x - 6, y + 2, 17);
}

function weed(p: Pixels, x: number, y: number, h: number, color: string, tip: string) {
  const r = p.random;
  const a = r(5), slope = r(.34) - .17;
  const wave = (dy: number) => x + slope * dy + Math.sin(dy * .13 + a) * 3;
  for (let i = 0; i < h; i++) {
    const xx = wave(i);
    p.rect(color, xx, y - i, 2);
    if (i % 5 === 1) {
      const sign = i % 2 ? 1 : -1;
      const len = 3 + r(6);
      p.line(color, xx, y - i, xx + len * sign, y - i - len * .8, 2);
      p.line(tip, xx + sign, y - i - 1, xx + (len + 1) * sign, y - i - len * .8 - 1);
    }
  }
}

function rock(p: Pixels, x: number, y: number, width: number, height: number, dark: boolean) {
  const r = p.random;
  const colors = dark ? ["#071b34", "#102941", "#1a3d5b", "#285773"] : ["#0e314b", "#194764", "#22617b", "#4287a0"];
  const cut = r(.25) + .1;
  for (let i = 0; i < height; i++) {
    const v = i / height;
    const xx = x - width / 2 + width * (Math.max(0, .24 - .48 * v) + r(.04));
    const end = x + width / 2 - width * (Math.max(0, cut - v * .6) + r(.05));
    const w = end - xx;
    p.rect(colors[0], xx, y + i, w);
    p.rect(colors[v < .13 ? 3 : 2], xx, y + i, w * (.73 - .23 * v));
    p.rect(colors[v < .19 ? 2 : 1], xx + w * .2, y + i, w * (.6 - .22 * v));
  }
}

// A little waterlogged terminal lives in the gravel below the footer links.
export function terminalLeft(s: Sizes) {
  return Math.round(s.w * .7);
}

function terminal(p: Pixels, s: Sizes) {
  const x = terminalLeft(s), y = s.h - 47;
  const t = p.tone;
  const ink = "#05172d", dark = "#122844", shade = "#29506a", face = t("#58849b", "#385c7c");
  const rim = t("#91b9b8", "#6792a9");
  p.oval("#10344b", x + 13, y + 29, 31, 4);
  p.line(ink, x + 30, y + 15, x + 40, y + 20, 2);
  p.line(ink, x + 40, y + 20, x + 45, y + 29, 2);
  p.rect(ink, x - 1, y + 2, 37, 26);
  p.rect(ink, x + 2, y - 1, 28, 3);
  p.rect(shade, x + 25, y + 1, 8, 25);
  p.rect(dark, x + 30, y + 4, 5, 20);
  p.rect(face, x, y + 2, 26, 22);
  p.rect(rim, x + 1, y, 24, 2);
  p.rect(rim, x, y + 2, 1, 18);
  p.rect(shade, x + 1, y + 21, 25, 3);
  p.rect(dark, x + 2, y + 3, 22, 15);
  p.rect(ink, x + 3, y + 4, 20, 13);
  p.rect("#0c4858", x + 4, y + 5, 18, 11);
  p.rect("#126071", x + 5, y + 6, 16, 8);
  p.line("#89ffdf", x + 7, y + 8, x + 10, y + 10);
  p.line("#89ffdf", x + 10, y + 10, x + 7, y + 12);
  p.rect("#95ffcc", x + 4, y + 19, 2);
  p.rect(dark, x + 16, y + 19, 7);
  for (let j = 0; j < 4; j++) p.rect(ink, x + 27, y + 6 + j * 2, 5);
  p.rect(dark, x + 2, y + 24, 23, 3);
  p.rect(shade, x - 6, y + 26, 29, 4);
  p.rect(rim, x - 4, y + 25, 25);
  for (let j = 0; j < 8; j++) p.rect(face, x - 4 + 3 * j, y + 26, 2, 2);
  p.rect(ink, x - 6, y + 29, 29, 2);
  p.rect(dark, x - 10, y + 31, 49);
}

function shelf(p: Pixels, edge: number, sign: number, y: number, width: number) {
  const t = p.tone, r = p.random;
  const high = 18 + r(47);
  const color = t("#0c475b", "#0a2f47");
  const tip = t("#25928d", "#116172");
  for (let j = 0; j < 4; j++) {
    const x = edge + sign * r(width * .58);
    weed(p, x, y, high * (.35 + r(.7)), j % 2 ? color : "#0b354e", j % 2 ? tip : "#176171");
  }
  // A tapered, fractured overhang anchoring the roots to the edge.
  const drop = width * (1.5 + r(1.6));
  for (let i = 0; i < drop; i++) {
    const d = i / drop;
    const extent = width * (1 - d) ** 1.5 * (.82 + .08 * Math.sin(i / 5)) + r(2);
    p.rect("#0d2f4a", edge, y + i, sign * extent);
    p.rect("#0a223c", edge, y + i, sign * extent * (.73 + .09 * Math.sin(i / 7)));
    if (r() < .35) p.rect("#19516b", edge + sign * extent, y + i, -sign * r(5));
  }
  rock(p, edge, y - 5, width * 1.53, 16, false);
  rock(p, edge + sign * width * .43, y + 2, width * .86, 9, true);
  for (let i = 0; i < width; i++) {
    p.rect(i % 3 ? "#18566a" : tip, edge + sign * r(width * .64), y - 6 + r(4), sign * (1 + r(3)));
  }
}

function lakeBed(p: Pixels, s: Sizes) {
  const { h, w, surface } = s;
  const margin = Math.min(66, s.margin);
  const t = p.tone, r = p.random;
  for (let i = 0; i < 3; i++) {
    const color = [t("#105076", "#0d2f51"), t("#0e4165", "#0b2748"), t("#153756", "#0c223b")][i];
    for (let x = 0; x < w; x++) {
      const d = Math.min(x, w - x);
      const y = h - 33 + i * 8 + 4 * Math.sin(x / 16 + i) + 2 * Math.sin(x / 7) - r(2)
        - Math.max(0, 1 - d / (margin * 2.5)) ** 3 * (85 - i * 23);
      p.rect(color, x, y, 1, h - y + 1);
    }
  }
  for (const sign of [1, -1]) {
    const edge = sign === 1 ? 0 : w;
    for (let y = surface + (sign === 1 ? 157 : 91); y < h - 110; y += 155 + r(145)) {
      shelf(p, edge, sign, y, margin * (.54 + r(.4)));
    }
    for (let j = 0; j < 26; j++) {
      const outer = r(margin * 1.7);
      const height = Math.min(64, (margin * 1.85 - outer) * (r() + .52));
      weed(p, edge + outer * sign, h - 20, height, j % 2 ? "#0a3d50" : "#071d35", j % 2 ? "#09716a" : "#155b6e");
    }
  }
  for (let i = 0; i < w; i++) {
    const y = h - 20 - Math.sin(i / 21) * 4 - Math.cos(i / 47) * 3 - r(2);
    p.rect(t("#368299", "#23566e"), i, y, 1, h - y);
    p.rect(t("#275c76", "#173750"), i, y + 3 + r(2), 1, 32);
    if (r() < .37) p.rect(t("#4b96a1", "#34637b"), i, y + r(14), 1 + r(4));
  }
  terminal(p, s);
  weed(p, terminalLeft(s) + 36, h - 14, 25, "#0c3a4f", "#168b7c");
  for (let x = 0; x < w + 5; x += 6 + r(20)) {
    const size = 1 - Math.min(1, Math.min(x, w - x) / (margin * 2));
    const y = h - 4 - r(9) - size * r(32);
    if (r() < .3 && Math.abs(terminalLeft(s) + 11 - x) > 27) {
      weed(p, x, y, r(17) + size * 23, "#0a374d", "#168b7c");
    }
    rock(p, x, y, 9 + size * 44 + r(11), h - y + 1, true);
  }
}

export function pond(p: Pixels, s: Sizes) {
  const { w, h, shore, surface: d, about, contact, margin } = s;
  const t = p.tone, r = p.random;
  // One continuous depth ramp. The waterline falls in the space between
  // projects and experience even when the gallery changes height.
  p.ramp(w, [
    [shore, t("#56babf", "#123458")],
    [shore + 14, t("#98e0ec", "#164466")],
    [shore + 49, t("#c9f1f5", "#173651")],
    [d - 65, t("#afebee", "#143454")],
    [d - 12, t("#69d6e4", "#1b5371")],
    [d + 4, t("#228baf", "#117397")],
    [d + 39, t("#0c617f", "#0d4162")],
    [about, t("#114567", "#10294d")],
    [contact, t("#133655", "#0b1b36")],
    [h, t("#0b233f", "#06172a")],
  ], 3);
  bank(p, s);
  for (let i = 0; i < w * 1.3; i++) {
    const y = shore + Math.pow(r(), 2.3) * 42;
    p.rect(i % 3 ? t("#f5fffc70", "#78cee043") : t("#2895b748", "#10335475"), r(w), y, 1 + r(14));
  }
  for (let i = 0; i < (d - shore) * 1.3; i++) {
    const y = shore + 30 + r(d - shore - 36);
    const x = r(w);
    p.ctx.globalAlpha = x < margin || x > w - margin ? .43 : .12;
    p.rect(i % 3 ? t("#f6ffff", "#57a8d1") : t("#59bdd4", "#081e39"), x, y, 1 + r(12));
  }
  p.ctx.globalAlpha = 1;
  for (const sign of [1, -1]) {
    const x = sign === 1 ? 0 : w;
    reeds(p, x + 3 * sign, shore + 16, sign);
    lily(p, x + sign * 18, shore + 20, 7);
    lily(p, x + sign * 30, shore + 13, 5);
    for (let y = shore + (sign === 1 ? 83 : 42); y < d - 47; y += 99 + r(89)) {
      const broad = margin > 36;
      const lx = x + margin * (.24 + r(.12)) * sign;
      const bloom = r() > .3;
      lily(p, lx, y, broad ? 9 + r(2) : 6, bloom);
      lily(p, lx + sign * (broad ? 10 : 5), y + 7, broad ? 6 : 4);
      if (r() < .6) lily(p, lx - sign * 8, y + 12, 4);
    }
    reeds(p, x + sign * 7, d - 8, sign);
    lily(p, x + 24 * sign, d - 12, 13, true);
    lily(p, x + 43 * sign, d - 8, 7);
  }

  // Light shafts and a broken, refracting surface. They are deliberately
  // faint behind the copy, with most contrast at the edges of the viewport.
  for (let i = 0; i < 13; i++) {
    const x = r(w * 1.25), top = d + 5, span = 6 + r(37);
    const depth = (about - d) * (.4 + r(.9));
    for (let y = 0; y < depth; y++) {
      p.ctx.globalAlpha = (1 - y / depth) ** 2 * .09;
      p.rect("#8bfffc", x - y * .39, top + y, span + y * .095);
    }
  }
  p.ctx.globalAlpha = 1;
  for (let x = 0; x < w; x++) {
    const y = d + Math.sin(x / 16) * 1.6 + Math.cos(x / 7) + r(1.5);
    p.rect(t("#50c4d7", "#0d567d"), x, y - 2, 1, 6);
    p.rect(t("#2096bb", "#0b4769"), x, y + 3, 1, 1 + r(4));
    p.rect(t("#b1faf9", "#62cfe8"), x, y - 1, 1 + r(4));
    if (r() < .28) p.rect(t("#efffff", "#abecfa"), x - 2, y - 2, r(8));
  }
  for (let j = 0; j < 210; j++) {
    const y = r(29);
    p.ctx.globalAlpha = .54 * (1 - y / 29);
    p.rect("#95efff", r(w), d + 4 + y, r(16));
  }
  p.ctx.globalAlpha = 1;
  lakeBed(p, s);
}
