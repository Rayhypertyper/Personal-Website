import { clamp, sequence, type Pixels, type Sizes } from "./pixels";
import { terminalLeft } from "./pond";

type Layers = {
  campus: HTMLElement;
  tree: (time: number) => void;
  animals: Pixels;
  s: Sizes;
  unit: number;
  reduced: boolean;
  paused: () => boolean;
};

export type ScenePose = {
  time: number;
  pan: number;
  pointerX: number;
  pointerY: number;
  mx: number;
  my: number;
};

type Wake = { x: number; y: number; start: number; radius: number; underwater: boolean };

const tau = Math.PI * 2;
const { sin, cos, round } = Math;

// Twelve poses per second. The short rests and the occasional reach
// across the keyboard break up the alternating keystrokes.
function typing(campus: HTMLElement, reduced: boolean) {
  const wrist = campus.querySelector(".typing-wrist")!;
  const fingers = campus.querySelector(".typing-fingers")!;
  const far = campus.querySelector(".far-hand")!;
  // Wrist angle, fingertip lift, far hand angle.
  const poses = [[0, 0, 0], [5, 3, 0], [1, 0, 11], [0, 4, 5], [8, 3, 1], [4, 1, 7]];
  const bursts = ["010231024102513000000", "2310510241031020000", "14023102510231020300000000"];
  const strokes = bursts.flatMap((burst, line) => {
    const typingFrames = burst.replace(/0+$/, "").length;
    return Array.from(burst, (pose, i) => ({
      pose: Number(pose), line, progress: Math.min(1, (i + 1) / typingFrames),
    }));
  });
  const screen = campus.querySelector(".laptop-code")!;
  const rows = Array.from(screen.querySelectorAll("text"));
  const typed = screen.querySelector(".typed")!;
  const caret = screen.querySelector(".caret")!;
  let lastTick = -1, lastLine = -1;
  return (time: number) => {
    const tick = Math.floor(time * 12);
    if (tick === lastTick) return;
    lastTick = tick;
    const { pose, line, progress } = strokes[tick % strokes.length];

    // Use the hands' clock so the text pauses and resumes with the scene.
    const active = (2 + line + Math.floor(tick / strokes.length) * bursts.length) % rows.length;
    if (active !== lastLine) {
      rows.forEach((row, i) => {
        const age = (active - i + rows.length) % rows.length;
        row.setAttribute("y", String(25 - age * 9));
      });
      lastLine = active;
    }
    const row = rows[active];
    const count = Math.ceil(row.textContent!.length * (reduced ? 1 : progress));
    const x = Number(row.getAttribute("x")) + count * 5;
    typed.setAttribute("width", String(x));
    caret.setAttribute("x", String(x));

    const [tilt, lift, reach] = poses[pose];
    wrist.setAttribute("transform", `rotate(${tilt} 1542 649)`);
    fingers.setAttribute("transform", `translate(0 ${-lift})`);
    far.setAttribute("transform", `rotate(${reach} 1537 632)`);
  };
}

function air(p: Pixels, s: Sizes, time: number, shift: number, mx: number, my: number) {
  const { w, shore } = s;
  const left = w - 640;
  if (!p.night) {
    // A flock in the gap between the cloud and the skyline.
    for (let n = 0; n < 3; n++) {
      const x = left + 325 + (time * 3.2 + 49) % 240 - n * 13;
      const y = shore - 169 + shift + 3 * sin(time * .9 - n) - (n % 2) * 4;
      const flap = round(1.75 * sin(time * 5.2 - n * 1.7)) || 1;
      p.ctx.globalAlpha = clamp((x - left - 315) / 20) * clamp((left + 545 - x) / 18);
      p.line("#375672", x - 3, y - flap, x, y);
      p.line("#375672", x, y, x + 3, y - flap);
    }
    p.ctx.globalAlpha = 1;
  }

  // Butterflies by day, fireflies by night. Nearby motion makes them lift.
  for (let i = 0; i < (p.night ? 14 : 4); i++) {
    const x = left + 403 - i * 71 % 366 + 13 * cos(.8 * time + i * 3);
    if (x < 4) continue;
    const y = shore - 13 - clamp((x - left - 95) / 335) * 37 + 5 * sin(time * 1.5 + i * 2);
    const lift = clamp(1 - Math.hypot(mx - x, my - y) / 48) * 14;
    const yy = y - lift;
    if (p.night) {
      p.ctx.globalAlpha = .64 + .36 * sin(time * 2 + i * 4.3);
      if (p.ctx.globalAlpha > .94) p.star("#ffcc4e", x, yy);
      p.rect("#fffa97", x, yy, 1 + i % 2, 1 + i % 2);
    } else {
      const open = sin(time * 13 + i) > 0 ? 2 : 1;
      p.rect("#76412a", x, yy, 1, 2);
      p.rect("#ec711e", x - open, yy - 1, open, 2);
      p.rect("#ffb720", x + 1, yy - 1, open, 2);
      p.rect("#fff3a2", x - open, yy - 1);
    }
  }
  p.ctx.globalAlpha = 1;
}

function geese(p: Pixels, x: number, y: number, direction: number, time: number) {
  const t = p.tone, dark = t("#182337", "#070e23"), white = t("#fff4d9", "#c1dded");
  p.ctx.save();
  p.ctx.translate(round(x), round(y));
  p.ctx.scale(direction, 1);
  for (let i = 0; i < 3; i++) {
    const dx = i === 0 ? 0 : -15 - (i - 1) * 16 + round(sin(time * .8 + i) * 2);
    const dy = round(1.2 * sin(time * 2.2 - i * 1.6));
    // Draw at the smaller size on whole pixels so the edges stay sharp as they bob.
    p.rect(t("#419dae", "#082c49"), dx - 11, dy + 1, i ? 12 : 21);
    p.rect(t("#e7ffff", "#70b4d3"), dx - 15, dy + 2, 7);
    p.rect(t("#e7ffff", "#70b4d3"), dx - 6, dy + 3, i ? 4 : 9);
    if (i) {
      p.oval(dark, dx - 5, dy - 2, 4, 2);
      p.rect(t("#906031", "#715341"), dx - 8, dy - 3, 6, 3);
      p.rect(t("#ffe06d", "#edc384"), dx - 4, dy - 6, 4, 6);
      p.rect(t("#ffe06d", "#edc384"), dx - 7, dy - 3, 6, 3);
      p.rect(t("#ffbb45", "#d29866"), dx, dy - 4, 2, 2);
      p.rect(dark, dx - 2, dy - 5);
      p.rect(white, dx - 6, dy - 1, 4);
      continue;
    }
    p.oval(dark, -1, dy - 3, 9, 3);
    p.rect(dark, -12, dy - 6, 5, 4);
    p.oval(white, -1, dy - 3, 8, 2);
    p.oval(t("#895c43", "#574567"), -4, dy - 4, 6, 2);
    p.rect(t("#b48a5b", "#876784"), -8, dy - 5, 8, 2);
    p.rect(dark, -9, dy - 3, 5);
    p.rect(dark, 4, dy - 12, 5, 11);
    p.rect(dark, 5, dy - 14, 6, 5);
    p.rect(dark, 10, dy - 12, 3, 2);
    p.rect(white, 6, dy - 11, 4, 2);
    p.rect(white, 9, dy - 13);
    p.rect(white, 4, dy - 4, 1, 3);
    p.rect(t("#f4ffff", "#95c9d3"), 7, dy + 1, 5);
  }
  p.ctx.restore();
}

function fish(p: Pixels, x: number, y: number, dir: number, phase: number, large: boolean) {
  const t = p.tone;
  const dark = large ? "#873c3c" : "#184469";
  const mid = large ? t("#ef632b", "#e45f45") : t("#56a7c1", "#396eac");
  const light = large ? t("#ffb244", "#ff9672") : t("#86d5df", "#6ba7cf");
  const belly = large ? "#fff1c7" : "#c0f0e9";
  const tail = sin(phase * 7) > 0 ? 1 : 0;
  p.ctx.save();
  p.ctx.translate(round(x), round(y));
  p.ctx.scale(dir, 1);
  if (large) {
    p.rect(dark, -5, -7, 7, 5);
    p.rect(mid, -4, -7, 2, 3);
    p.rect(mid, -3, -6, 6, 2);
    for (const sign of [1, -1]) {
      p.line(dark, -9, 0, -15 + tail, sign * 5, 2);
      p.line(mid, -10, 0, -15 + tail, sign * 4, 2);
      p.line(light, -10, 0, -13 + tail, sign * 2, 2);
    }
    p.oval(dark, 0, 0, 10, 5);
    p.oval(mid, 0, 0, 9, 4);
    p.oval(light, 0, -2, 7, 2);
    p.rect(belly, -5, 3, 11, 2);
    p.rect(belly, 4, 2, 5);
    p.rect(belly, -7, -2, 2, 4);
    p.rect(belly, 1, -4, 3, 7);
    p.rect("#ffe298", -4, -4, 4);
    p.rect(dark, 5, -2, 3, 3);
    p.rect(belly, 6, -2);
    p.rect(dark, 8, 1, 3);
    p.rect(mid, -3, 2, 4, 3);
    p.rect(dark, -4, 4, 3);
    p.rect(mid, -4, 5 + tail, 3);
  } else {
    p.rect(mid, -8 + tail, -2, 2, 5);
    p.rect(light, -6 + tail, -1, 3, 3);
    p.oval(mid, 0, 0, 5, 2);
    p.rect(light, -3, -2, 6, 2);
    p.rect(light, -2, -3, 3);
    p.rect(belly, -2, 1, 6);
    p.rect(dark, 3, -1);
  }
  p.ctx.restore();
}

function bubble(p: Pixels, x: number, y: number, size: number) {
  if (size <= 1) return p.rect("#afeff8", x, y);
  const c = "#79d4e6";
  p.rect(c, x - size + 1, y - size, 2 * size - 1);
  p.rect(c, x - size + 1, y + size, 2 * size - 1);
  p.rect(c, x - size, y - size + 1, 1, 2 * size - 1);
  p.rect(c, x + size, y - size + 1, 1, 2 * size - 1);
  p.rect("#f4fffa", x - size + 1, y - size + 1, 2);
}

function wake(p: Pixels, x: number, y: number, radius: number, age: number) {
  const r = radius * (1 - (1 - age) ** 2);
  p.ctx.globalAlpha = (1 - age) * .95;
  for (let i = 0; i < 32; i++) {
    const a = i / 32 * tau;
    const a2 = a + tau / 32;
    const color = i < 16 ? "#f2fffb" : p.tone("#379db9", "#75cced");
    if (i % 8 !== 0) p.line(color, x + cos(a) * r, y + sin(a) * r * .24, x + cos(a2) * r, y + sin(a2) * r * .24);
  }
  p.ctx.globalAlpha = 1;
}

// The terrain is painted only when layout changes. This canvas is just the
// size of the viewport, including on long phones with the six-project list.
export function animate({ campus, tree, animals: p, s, unit, reduced, paused }: Layers, pose?: ScenePose) {
  const { w, h, shore, surface, about, contact, margin, stacked } = s;
  const hands = typing(campus, reduced);
  const r = sequence(151);
  const wakes: Wake[] = [];
  const glints = Array.from({ length: Math.ceil((surface - shore) * .3) }, (_, i) => ({
    x: r(w), y: shore + 7 + (i % 3 ? r(surface - shore - 11) : r(29)), phase: r(tau),
  }));
  const particles = Array.from({ length: Math.ceil((h - surface) * .19) }, (_, i) => ({
    x: i % 4 ? r(w) : (i % 8 ? r(margin) : w - r(margin)),
    y: r(h - surface), phase: r(tau), size: i % 7 ? 1 : 2, speed: 1 + r(4),
  }));
  const extraSky = Math.max(0, shore - 280);
  const stars = Array.from({ length: p.night ? Math.floor(w * extraSky / 2800) : 0 }, () => ({
    x: r(w), y: r(extraSky), phase: r(tau),
  }));
  let { time = 0, pan = 0, pointerX = -500, pointerY = -500, mx = pointerX, my = pointerY } =
    reduced ? {} : pose ?? {};
  let last = 0, frame = 0, lastWake = -1, lastTop = -1, heartUntil = 0;
  const draw = (now: number) => {
    frame = 0;
    const height = p.ctx.canvas.height;
    const top = Math.max(0, scrollY / unit);
    if (!reduced && !document.hidden) frame = requestAnimationFrame(draw);
    if (paused()) { last = now; return; }
    if (lastTop === top && (reduced || now - last < 1000 / 24)) return;
    lastTop = top;
    if (!reduced) time += Math.min(.05, (now - last) / 1000);
    last = now;
    const bottom = top + height;
    const visible = (y: number, size = 16) => y + size > top && y - size < bottom;
    const offset = reduced ? 0 : Math.min(top, shore);
    const skylineScroll = Math.max(0, offset - extraSky);
    const campusShift = Math.min(10, offset * .04);
    mx += (pointerX - mx) * .24;
    my += (pointerY - my) * .24;
    pan += ((pointerX < 0 ? 0 : pointerX / w - .5) * 5 - pan) * .16;
    if (top <= shore * 1.25) {
      // Don't expose the top edge of the cloud layer in a tall phone layout.
      const cloudShift = round(skylineScroll * unit * .16) + "px";
      campus.style.setProperty("--cloud-shift", cloudShift);
      campus.style.setProperty("--scene-pan", round(pan) + "px");
      campus.style.setProperty("--scene-lift", round(campusShift * unit) + "px");
    }

    const worldY = my + top;
    p.ctx.clearRect(0, 0, w, height);
    p.ctx.save();
    p.ctx.translate(0, -round(top));
    if (top < shore) {
      tree(time);
      hands(time);
      for (const star of stars) {
        p.ctx.globalAlpha = .57 + .32 * sin(time * 1.2 + star.phase);
        const y = star.y + offset * .13;
        if (star.phase > 5.8) p.star("#ffebab", star.x, y);
        else p.rect("#b6dfff", star.x, y);
      }
      p.ctx.globalAlpha = 1;
      air(p, s, time, campusShift + skylineScroll * .11, mx, worldY);
    }
    if (top < surface && bottom > shore) {
      for (const { x, y, phase } of glints) {
        if (!visible(y, 6)) continue;
        const flash = sin(phase + time * 1.9);
        if (flash < .44) continue;
        const open = y < shore + 33 || y > surface - 40 || x < margin || x > w - margin;
        p.ctx.globalAlpha = (flash - .44) * (open ? 1.65 : .34);
        const xx = x + 3 * cos(time + phase);
        if (flash > .98 && open) p.star("#f7ffff", xx, y, 2);
        else p.rect("#deffff", xx - 2, y, 4 + flash * 3);
      }
      p.ctx.globalAlpha = 1;
    }
    const row = surface - 19;
    if (visible(row, 28)) {
      const distance = w + 126;
      const x = (w * .62 + 63 + time * 8 + (reduced ? 0 : (top - row + height * .5) * .2)) % distance;
      geese(p, x - 63, row, 1, time);
    }

    if (bottom > surface) {
      const depth = h - surface - 19;
      for (const particle of particles) {
        const { x, y, speed, size, phase } = particle;
        const yy = surface + 7 + ((y - time * speed + (reduced ? 0 : top * speed * .023)) % depth + depth) % depth;
        if (!visible(yy, 4)) continue;
        const byEdge = x < margin || x > w - margin || yy > h - 58 || yy < surface + 32;
        p.ctx.globalAlpha = (byEdge ? .68 : .18) * (.7 + .3 * cos(phase + time));
        bubble(p, x + sin(phase + time * .9) * 3, yy, size);
      }
      p.ctx.globalAlpha = 1;
      // Each school follows a stretch of clear water. Scroll changes its
      // position along that path. A nearby pointer makes the shoal scatter.
      const school = (cx: number, cy: number, span: number, phase: number, count: number, gold: boolean) => {
        if (!visible(cy, 37)) return;
        const progress = phase + time * .23 + (reduced ? 0 : (top + height * .5 - cy) * .006);
        const dir = cos(progress) > 0 ? 1 : -1;
        for (let i = 0; i < count; i++) {
          const a = progress - i * .16;
          const x = cx + span * sin(a) - dir * (i ? 15 + i * 6 : 0);
          const y = cy + 4 * sin(time * 1.2 + phase + i * 2.8) + (i ? (i % 2 ? 9 : -8) : 0);
          const away = clamp(1 - Math.hypot(x - mx, y - worldY) / 52);
          const xx = x + away * (x > mx ? 10 : -10);
          const yy = y + away * (y > worldY ? 9 : -9);
          fish(p, xx, yy, dir, time + phase + i, gold && i === 0);
        }
      };
      if (stacked) {
        school(w * .66, surface + 29, w * .15, 1.8, 3, true);
        school(w * .74, about + 18, w * .084, 5, 2, false);
        school(w * .7, contact + 18, w * .09, 4, 2, true);
      } else {
        const col = margin + (w - margin * 2) * .15;
        school(col, surface + (about - surface) * .55, 36, .5, 3, true);
        school(col - 13, surface + (about - surface) * .82, 26, 3.2, 4, false);
        school(col, about + (contact - about) * .61, 26, 4.2, 3, true);
      }
      school(w * .4, h - 46, w * .15, 1.4, 4, true);
      if (visible(h - 39, 50)) {
        const x = terminalLeft(s), y = h - 47;
        const near = time < heartUntil || Math.hypot(mx - (x + 13), worldY - (y + 10)) < 27;
        if (near) {
          p.rect("#ff8797", x + 13, y + 7, 2, 2);
          p.rect("#ff8797", x + 16, y + 7, 2, 2);
          p.rect("#ff8797", x + 13, y + 9, 5);
          p.rect("#ff8797", x + 14, y + 10, 3);
          p.rect("#ff8797", x + 15, y + 11);
        } else if (reduced || sin(time * 4) > -.15) {
          p.rect("#89ffdf", x + 13, y + 12, 5);
        }
        for (let n = 0; n < 3; n++) {
          const progress = (time * .21 + n * .33) % 1;
          p.ctx.globalAlpha = 1 - progress;
          bubble(p, x + 31 + 2 * sin(time * 2 + n), y - 4 - progress * 38, n === 1 ? 2 : 1);
        }
        p.ctx.globalAlpha = 1;
      }
    }
    for (let j = wakes.length - 1; j >= 0; j--) {
      const { x, y, start, radius, underwater } = wakes[j];
      const age = (time - start) / (underwater ? 1.55 : 1.15);
      if (age > 1) { wakes.splice(j, 1); continue; }
      if (!underwater) {
        wake(p, x, y, radius, age);
        if (radius > 20 && age > .2) wake(p, x, y, radius * .66, (age - .2) * 1.25);
      } else {
        p.ctx.globalAlpha = (1 - age) * .93;
        for (let i = 0; i < (radius > 20 ? 8 : 3); i++) {
          const yy = y - (18 + i * 5) * age;
          if (yy > surface) bubble(p, x + sin(i * 5 + age * 4) * (2 + age * 12), yy, i % 3 + 1);
        }
        p.ctx.globalAlpha = 1;
      }
    }
    p.ctx.restore();
  };

  function requestDraw() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function pointer(event: PointerEvent) {
    if (paused() || !event.isPrimary) return;
    pointerX = event.clientX / unit;
    pointerY = event.clientY / unit;
    const click = event.type === "pointerdown";
    const y = event.pageY / unit;
    if (y < shore + 2 || (!click && time - lastWake < .17)) return;
    if (event.target instanceof Element && event.target.closest("a,button,header,dialog")) return;
    if (click && Math.hypot(pointerX - terminalLeft(s) - 13, y - h + 37) < 27) {
      heartUntil = time + 2;
      return;
    }
    lastWake = time;
    wakes.push({ x: pointerX, y, start: time, radius: click ? 35 : 14, underwater: y > surface });
    if (wakes.length > 16) wakes.shift();
  }
  function resetPointer() {
    pointerX = pointerY = -500;
  }
  function visibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else requestDraw();
  }
  draw(performance.now());
  document.addEventListener("visibilitychange", visibility);
  if (reduced) {
    window.addEventListener("scroll", requestDraw, { passive: true });
  } else {
    window.addEventListener("pointermove", pointer, { passive: true });
    window.addEventListener("pointerdown", pointer, { passive: true });
    document.addEventListener("pointerleave", resetPointer);
    window.addEventListener("pointercancel", resetPointer);
  }
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", visibility);
    window.removeEventListener("scroll", requestDraw);
    window.removeEventListener("pointermove", pointer);
    window.removeEventListener("pointerdown", pointer);
    document.removeEventListener("pointerleave", resetPointer);
    window.removeEventListener("pointercancel", resetPointer);
    return { time, pan, pointerX, pointerY, mx, my };
  };
}
