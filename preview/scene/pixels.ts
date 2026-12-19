// All positions are logical pixels. The CSS scale is shared by every layer,
// including the world beneath the fold. Never antialias a pixel boundary.
export type Point = [number, number];
export type Tone = [day: string, night: string];
export type Sizes = {
  w: number;
  h: number;
  shore: number;
  surface: number;
  about: number;
  contact: number;
  margin: number;
  mobile: boolean;
  stacked: boolean;
};

export function sequence(seed: number) {
  return (range = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 * range;
  };
}

export const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const round = Math.round;

export class Pixels {
  random = sequence(47);

  constructor(readonly ctx: CanvasRenderingContext2D, readonly night: boolean) {
    ctx.imageSmoothingEnabled = false;
  }

  tone = (day: string, night: string) => this.night ? night : day;

  rect(color: string, x: number, y: number, w = 1, h = 1) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(round(x), round(y), round(w), round(h));
  }

  line(color: string, x: number, y: number, toX: number, toY: number, size = 1) {
    const count = Math.max(Math.abs(round(toX - x)), Math.abs(round(toY - y)), 1);
    for (let i = 0; i <= count; i++) {
      this.rect(color, x + (toX - x) * i / count, y + (toY - y) * i / count, size, size);
    }
  }

  oval(color: string, x: number, y: number, width: number, height: number) {
    const ry = Math.max(1, round(height));
    for (let dy = -ry; dy <= ry; dy++) {
      const rx = round(width * Math.sqrt(1 - (dy / (ry + .35)) ** 2));
      this.rect(color, x - rx, y + dy, 2 * rx + 1);
    }
  }

  // A deliberately stepped color ramp. Sharp silhouettes can sit on top of it.
  ramp(width: number, stops: [y: number, color: string][], step = 4) {
    for (let i = 1; i < stops.length; i++) {
      const [from, a] = stops[i - 1];
      const [to, b] = stops[i];
      const channels = [1, 3, 5].map(j => [parseInt(a.slice(j, j + 2), 16), parseInt(b.slice(j, j + 2), 16)]);
      for (let y = round(from); y < round(to); y += step) {
        const t = clamp((y - from) / (to - from));
        const color = channels.map(([l, r]) => round(l + t * (r - l))).join(",");
        this.rect("rgb(" + color + ")", 0, y, width, Math.min(step, round(to) - y));
      }
    }
  }

  star(color: string, x: number, y: number, r = 1) {
    this.rect(color, x - r, y, 2 * r + 1);
    this.rect(color, x, y - r, 1, 2 * r + 1);
  }
}
