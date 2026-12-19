import { clamp, sequence, type Pixels, type Sizes } from "./pixels";

// The last few pixels of the meadow meet an uneven edge of turf.
// Keep the grass and flowers in the panorama above it in both themes.
export function bank(p: Pixels, { w, shore }: Sizes) {
  const r = sequence(391), t = p.tone;
  const turf = p.night
    ? ["#051729", "#09293c", "#123b4b", "#22535d", "#35676e", "#63877d"]
    : ["#113736", "#205840", "#59912f", "#94bc28", "#bfd836", "#ede95a"];
  for (let x = 0; x < w; x++) {
    const u = x + 640 - w;
    const depth = Math.cos(u * .021) * 2.3 + Math.sin(u * .068) * 1.2 + Math.sin(u * .13);
    const y = shore - 5 + Math.round(depth + r(1.3));
    const sunlight = clamp((u - 27) / 97) * clamp((503 - u) / 124);
    const top = y - 4 - r(3);
    p.rect(t("#56babf", "#123458"), x, y, 1, shore - y + 1);
    p.rect(t("#389c9e", "#0b3051"), x, y, 1, 2 + r(3));
    p.rect(t("#1d706f", "#08253f"), x, y - 1, 1, 1 + r(3));
    p.rect(t("#60452f", "#09182a"), x, y - 3, 1, 3);
    p.rect(turf[0], x, y - 4, 1, 2 + r(2));
    p.rect(turf[1], x, top, 1, y - top - r(3));
    const light = Math.floor(sunlight * 2 + r(2));
    p.rect(turf[light + 1], x, top - r(1.5), 1, 1 + r(4));
    if (r() < .46) p.rect(turf[light + 2], x - 1, top - r(3), 1, 2);
    if (r() < .24) p.rect(t("#d5fff6", "#5184a6"), x, y + 2 + r(5), 1 + r(5));
    if (r() < .023) {
      p.line(turf[1], x, top, x - 1, top - 3);
      p.star(t("#fffde1", "#7299b9"), x - 1, top - 4);
      p.rect(t("#ffa633", "#e8b45c"), x - 1, top - 4);
    }
  }
}
