import meadow from "../art/meadow-day.avif";
import { sequence } from "./pixels";

// Use the right edge of the original summer panorama as a sprite sheet.
// Coordinates here are in that illustration's 1923 x 818 pixel grid.
const left = 1315, width = 608, height = 664, crown = 160;

function layer(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d")!;
}

function prepareTree(image: HTMLImageElement, night: boolean) {
  const tree = layer(width, height);
  tree.translate(-left, 0);
  // Trace the bark below the skyline. Higher up, sky and cloud pixels
  // are much bluer than the leaves, including inside the little gaps.
  tree.save();
  tree.clip(new Path2D(`M1315 0H1923V631l-12 1v6h-10v-4h-9v6h-17v-4h-9v7h-15v-3h-10v6h-14v-2
    l-15 8 6-9 11-12 11-14 7-18 6-23 4-31 3-42 1-93 -5-43 -6-18 H1315Z`));
  tree.drawImage(image, 0, 0);
  tree.restore();
  const pixels = tree.getImageData(0, 0, width, height);
  const c = pixels.data;
  for (let i = 0; i < c.length; i += 4) {
    if (!c[i + 3]) continue;
    const r = c[i], g = c[i + 1], b = c[i + 2];
    if (i < 349 * width * 4) c[i + 3] = (207 - b) * 6;
    if (night) {
      // Light comes from the upper left, two pixels over and three up.
      const neighbor = i - (3 * width + 2) * 4;
      const edge = neighbor >= 0 && c[neighbor + 3] < 85 ? 1 : 0;
      c[i] = .29 * r - .10 * g + .10 * b + 2 + edge * 41;
      c[i + 1] = .04 * r + .41 * g + .06 * b + 3 + edge * 59;
      c[i + 2] = .11 * r + .42 * g + .36 * b + 14 + edge * 55;
    }
  }
  tree.putImageData(pixels, 0, 0);
  // The last few pixels of the roots disappear into the meadow.
  const grass = night ? ["#154355", "#286273", "#539999"] : ["#527318", "#9ab526", "#e5e954"];
  const random = sequence(34);
  for (let x = 1818; x < 1923; x += 2 + Math.floor(random(6))) {
    const y = Math.round(654 - (x - 1818) * .14 - random(5));
    const h = 3 + Math.floor(random(8));
    tree.fillStyle = grass[0];
    tree.fillRect(x, y - h, 2 + Math.floor(random(3)), h);
    tree.fillStyle = grass[random() < .84 ? 1 : 2];
    tree.fillRect(x + (random() < .5 ? -1 : 1), y - h - 1, 2, Math.ceil(h / 2));
  }

  // Cut at the twig joints. A little overlap at the attachment points
  // keeps daylight from opening up between a twig and its parent branch.
  function sprig(x: number, y: number, w: number, h: number, outline: string,
    pivotX: number, pivotY: number, flex: number, phase: number) {
    const shape = new Path2D(outline);
    const piece = layer(w, h);
    piece.translate(-x, -y);
    piece.lineWidth = 16;
    piece.fill(shape);
    piece.stroke(shape);
    piece.globalCompositeOperation = "source-in";
    piece.drawImage(tree.canvas, left, 0);
    tree.globalCompositeOperation = "destination-out";
    tree.fill(shape);
    return { art: piece.canvas, x, y, pivotX, pivotY, flex, phase };
  }
  const fan = sprig(1402, 60, 287, 167,
    "M1410 60H1551L1562 76L1600 87L1623 104L1649 113L1647 137L1674 155L1672 182L1600 216H1410Z",
    1659, 143, .024, 0);
  const low = sprig(1597, 163, 217, 150,
    "M1597 221L1654 192L1687 171L1720 190L1766 202L1802 230V263L1735 308H1597Z",
    1791, 225, .031, .82);
  const fringe = sprig(1324, 0, 251, 64, "M1324 0H1559V56H1324Z", 1558, 5, .016, -.7);
  const tuft = sprig(1770, 266, 82, 87, "M1772 273H1823L1837 309L1840 347H1772Z",
    1837, 317, .053, 1.46);

  // On tall screens there is open sky *above* the panorama. Continue
  // the crown with the same sunlit tips so it has a natural top edge.
  const leaves = layer(low.art.width, low.art.height);
  leaves.clip(new Path2D("M0 36H65V9H105V15H117V20H125V24H133V29H145V35H164V42H175V49H217V150H0Z"));
  leaves.drawImage(low.art, 0, 0);
  const top = layer(width, crown + 67);
  top.translate(-left, crown);
  top.drawImage(fan.art, 0, 8, 287, 159, 1325, -64, 223, 125);
  top.drawImage(leaves.canvas, 1438, -120, 253, 172);
  top.drawImage(fan.art, 0, 8, 287, 159, 1565, -141, 355, 197);
  top.drawImage(leaves.canvas, 1743, -117, 260, 182);
  return { trunk: tree.canvas, top: top.canvas, tips: [fan, low, fringe, tuft] };
}

let source: HTMLImageElement | undefined;

export function treeSource() {
  // Both palettes use the same sprite sheet. Keep it decoded across swaps.
  if (!source) {
    source = new Image();
    source.src = meadow;
  }
  return source;
}

export function treeMotion(canvas: HTMLCanvasElement, night: boolean) {
  canvas.width = width;
  canvas.height = height + crown;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(-left, crown);
  const image = treeSource();
  let tree: ReturnType<typeof prepareTree> | undefined;
  let last = -1, pendingTime = 0;
  function draw(time: number) {
    if (!tree) { pendingTime = time; return; }
    if (time >= last && time - last < 1 / 18) return;
    last = time;
    ctx.clearRect(left, -crown, width, canvas.height);
    ctx.drawImage(tree.trunk, left, 0);
    // A gust travels from the outer bough to the short twigs by the trunk.
    const strength = .72 + .26 * Math.sin(.81 * time);
    for (const { art, x, y, pivotX, pivotY, flex, phase } of tree.tips) {
      const wind = strength * Math.sin(1.68 * time - phase) + .24 * Math.sin(3.7 * time - 1.8 * phase);
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(flex * wind);
      ctx.drawImage(art, x - pivotX, y - pivotY);
      ctx.restore();
    }
    ctx.drawImage(tree.top, left + Math.round(2.5 * Math.sin(1.68 * time + .6)), -crown);
  }
  function prepare() {
    tree = prepareTree(image, night);
    draw(pendingTime);
  }
  if (image.complete && image.naturalWidth) prepare();
  else image.addEventListener("load", prepare, { once: true });
  return { draw, dispose: () => image.removeEventListener("load", prepare) };
}
