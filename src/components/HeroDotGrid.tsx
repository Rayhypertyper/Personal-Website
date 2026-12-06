import { useLayoutEffect, useRef } from "react";

// Matches the CSS dot background this replaced: 1px dots every 18px, centered.
const SPACING = 18;
const DOT_RADIUS = 1.1;
const DOT_ALPHA = 0.16;

// The gravity well. It rests behind the hero art, sized to show around its edges,
// and tightens into a smaller bowl that follows the cursor on hover.
// The sheet is drawn as if seen from slightly in front, so the throat sags downward.
interface WellShape {
  radius: number; // where the sheet starts to dip
  core: number; // width of the steep throat
  sag: number; // px the bottom of the throat drops on screen
  mesh: number; // grid lines fade in within this distance of the well
}
// A soft bowl: points move at most ~1/3 of a grid cell, with no sharp pinch at the center.
const CURSOR_WELL: WellShape = { radius: 150, core: 55, sag: 7, mesh: 280 };
const restingWell = (artWidth: number, artHeight: number): WellShape => {
  const radius = Math.hypot(artWidth, artHeight) / 2 + 170;
  return { radius, core: 0.45 * Math.min(artWidth, artHeight), sag: 14, mesh: radius + 70 };
};
const WELL_SHRINK = 0.22; // how far deep points draw toward the center; keep under 0.6
// On hover, the cursor sits this far right of and below the center of the warp.
const CURSOR_LEAD_X = 20;
const CURSOR_LEAD_Y = 20;

// When the cursor comes to rest, the well sinks a little deeper; moving releases it.
const SETTLE_DELAY = 160; // ms of stillness before it sinks
const SETTLE_DEPTH = 0.3; // extra depth, as a fraction of the normal depth

// Moving the well drags the sheet along with it, capped so fast flicks stay calm.
const DRAG = 0.02;
const MAX_DRAG = 8;

const LINE_ALPHA = 0.42;
const LINE_LEVELS = 8;

// Slightly underdamped spring: the sheet wobbles as the well moves and sinks.
const STIFFNESS = 190;
const DAMPING = 19;

const MOTION_QUERY = "(prefers-reduced-motion: no-preference)";
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";

export function HeroDotGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !hero || !ctx) return;
    const art = hero.querySelector<HTMLElement>(".landing-hero__art");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let restX = new Float32Array(0);
    let restY = new Float32Array(0);
    let posX = new Float32Array(0);
    let posY = new Float32Array(0);
    let velX = new Float32Array(0);
    let velY = new Float32Array(0);
    let sink = new Float32Array(0);
    let weight = new Float32Array(0);
    let color = "";

    const motionQuery = window.matchMedia(MOTION_QUERY);
    const hoverQuery = window.matchMedia(HOVER_QUERY);
    let motion = motionQuery.matches;
    let canHover = hoverQuery.matches;
    let visible = true;
    let hovering = false;
    let clientX = 0;
    let clientY = 0;
    let lastMove = 0;
    let anchorX = 0;
    let anchorY = 0;
    let wellX = 0;
    let wellY = 0;
    let wellVelX = 0;
    let wellVelY = 0;
    let strength = motion ? 0 : 1;
    let settleDepth = 1;
    let resting = CURSOR_WELL;
    let mix = 0; // 0 = resting behind the art, 1 = following the cursor
    let radius2 = 1;
    let core2 = 1;
    let edge = 0;
    let sag = 0;
    let mesh2 = 1;
    let frame = 0;
    let lastTime = 0;

    const readColor = () => {
      color = getComputedStyle(canvas).color;
    };

    const measureAnchor = () => {
      const canvasRect = canvas.getBoundingClientRect();
      const artRect = art?.getBoundingClientRect();
      anchorX = artRect ? artRect.left + artRect.width / 2 - canvasRect.left : width / 2;
      anchorY = artRect ? artRect.top + artRect.height / 2 - canvasRect.top : height / 2;
      resting = artRect ? restingWell(artRect.width, artRect.height) : CURSOR_WELL;
    };

    const shapeWell = () => {
      const lerp = (from: number, to: number) => from + (to - from) * mix;
      const radius = lerp(resting.radius, CURSOR_WELL.radius);
      const core = lerp(resting.core, CURSOR_WELL.core);
      const meshRadius = lerp(resting.mesh, CURSOR_WELL.mesh);
      radius2 = radius * radius;
      core2 = core * core;
      edge = 1 / Math.sqrt(1 + radius2 / core2);
      sag = lerp(resting.sag, CURSOR_WELL.sag);
      mesh2 = meshRadius * meshRadius;
    };

    // Depth of the sheet: a softened 1/r funnel, tapered to flat at the rim.
    const wellDepth = (r2: number) => {
      if (r2 >= radius2) return 0;
      const funnel = (1 / Math.sqrt(1 + r2 / core2) - edge) / (1 - edge);
      return funnel * (1 - r2 / radius2);
    };

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));

      // One spare ring outside the edges so the warp never pulls in empty space.
      const halfCols = Math.ceil(width / 2 / SPACING) + 1;
      const halfRows = Math.ceil(height / 2 / SPACING) + 1;
      cols = halfCols * 2 + 1;
      rows = halfRows * 2 + 1;
      const count = cols * rows;
      restX = new Float32Array(count);
      restY = new Float32Array(count);
      velX = new Float32Array(count);
      velY = new Float32Array(count);
      sink = new Float32Array(count);
      weight = new Float32Array(count);
      const originX = width / 2 - halfCols * SPACING;
      const originY = height / 2 - halfRows * SPACING;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col;
          restX[i] = originX + col * SPACING;
          restY[i] = originY + row * SPACING;
        }
      }
      posX = restX.slice();
      posY = restY.slice();

      measureAnchor();
      shapeWell();
      if (!hovering) {
        wellX = anchorX;
        wellY = anchorY;
      }
    };

    // Where each point sits on screen once the sheet has sunk into the well.
    // Written to targetX/targetY rather than returned, to keep the frame loop allocation-free.
    let targetX = 0;
    let targetY = 0;
    const sheetTarget = (i: number, dragX: number, dragY: number) => {
      const dx = restX[i] - wellX;
      const dy = restY[i] - wellY;
      const r2 = dx * dx + dy * dy;
      const depth = wellDepth(r2) * strength * settleDepth;
      sink[i] = depth;
      const scale = 1 - WELL_SHRINK * depth;
      targetX = wellX + dx * scale;
      targetY = wellY + dy * scale + sag * depth;
      if (r2 < radius2) {
        const pull = (1 - r2 / radius2) ** 2;
        targetX += dragX * pull;
        targetY += dragY * pull;
      }
    };

    const snapToSheet = () => {
      for (let i = 0; i < restX.length; i++) {
        sheetTarget(i, 0, 0);
        posX[i] = targetX;
        posY[i] = targetY;
        velX[i] = 0;
        velY[i] = 0;
      }
    };

    const draw = () => {
      // Grid lines show near the well, darkest where the sheet sinks deepest.
      for (let i = 0; i < restX.length; i++) {
        const dx = restX[i] - wellX;
        const dy = restY[i] - wellY;
        const u = (dx * dx + dy * dy) / mesh2;
        const w = u < 1 ? (1 - u) * (1 - u) * strength : 0;
        weight[i] = Math.max(w, Math.min(1, sink[i]));
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = color;
      ctx.strokeStyle = color;

      const paths = Array.from({ length: LINE_LEVELS }, () => new Path2D());
      const addSegment = (a: number, b: number) => {
        const w = Math.max(weight[a], weight[b]);
        if (w < 0.02) return;
        const path = paths[Math.min(LINE_LEVELS - 1, Math.floor(w * LINE_LEVELS))];
        path.moveTo(posX[a], posY[a]);
        path.lineTo(posX[b], posY[b]);
      };
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col;
          if (col < cols - 1) addSegment(i, i + 1);
          if (row < rows - 1) addSegment(i, i + cols);
        }
      }
      ctx.lineWidth = 0.75;
      paths.forEach((path, level) => {
        ctx.globalAlpha = LINE_ALPHA * (level + 0.5) / LINE_LEVELS;
        ctx.stroke(path);
      });

      // Deeper dots are farther from the viewer, so they draw a little smaller.
      ctx.globalAlpha = DOT_ALPHA;
      ctx.beginPath();
      for (let i = 0; i < posX.length; i++) {
        const x = posX[i];
        const y = posY[i];
        if (x < -2 || y < -2 || x > width + 2 || y > height + 2) continue;
        const radius = DOT_RADIUS * (1 - 0.3 * Math.min(1, sink[i]));
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    const drawStill = () => {
      strength = 1;
      settleDepth = 1;
      mix = 0;
      shapeWell();
      wellX = anchorX;
      wellY = anchorY;
      snapToSheet();
      draw();
    };

    const step = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 1 / 30) || 1 / 60;
      lastTime = time;

      // The well snaps to the cursor and drifts home to the hero art when it leaves.
      // Its throat draws `sag` px below its center, so lift the goal by that much too.
      const following = hovering && canHover;
      let goalX = anchorX;
      let goalY = anchorY;
      if (following) {
        const rect = canvas.getBoundingClientRect();
        goalX = clientX - rect.left - CURSOR_LEAD_X;
        goalY = clientY - rect.top - CURSOR_LEAD_Y - sag * strength * settleDepth;
      }
      const ease = 1 - Math.exp(-dt * (following ? 30 : 2.6));
      const moveX = (goalX - wellX) * ease;
      const moveY = (goalY - wellY) * ease;
      wellX += moveX;
      wellY += moveY;
      const settle = 1 - Math.exp(-dt * 14);
      wellVelX += (moveX / dt - wellVelX) * settle;
      wellVelY += (moveY / dt - wellVelY) * settle;
      strength += (1 - strength) * (1 - Math.exp(-dt * 2.5));
      const targetMix = following ? 1 : 0;
      mix += (targetMix - mix) * (1 - Math.exp(-dt * (following ? 8 : 2.6)));
      shapeWell();

      // Sink slowly once the cursor rests; spring back quickly when it moves again.
      const waiting = following && time - lastMove <= SETTLE_DELAY;
      const sunk = following && !waiting;
      const targetDepth = sunk ? 1 + SETTLE_DEPTH : 1;
      settleDepth += (targetDepth - settleDepth) * (1 - Math.exp(-dt * (sunk ? 4 : 12)));

      let dragX = wellVelX * DRAG;
      let dragY = wellVelY * DRAG;
      const dragLength = Math.hypot(dragX, dragY);
      if (dragLength > MAX_DRAG) {
        dragX *= MAX_DRAG / dragLength;
        dragY *= MAX_DRAG / dragLength;
      }

      let restless = 0;
      for (let i = 0; i < restX.length; i++) {
        sheetTarget(i, dragX, dragY);
        velX[i] += ((targetX - posX[i]) * STIFFNESS - velX[i] * DAMPING) * dt;
        velY[i] += ((targetY - posY[i]) * STIFFNESS - velY[i] * DAMPING) * dt;
        posX[i] += velX[i] * dt;
        posY[i] += velY[i] * dt;
        restless = Math.max(restless, Math.abs(velX[i]) + Math.abs(velY[i]),
          (Math.abs(targetX - posX[i]) + Math.abs(targetY - posY[i])) * 10);
      }

      draw();

      // Stop drawing once the sheet has come to rest; pointer moves wake it again.
      const settled = !waiting && restless < 0.3 && 1 - strength < 0.001 &&
        Math.abs(targetMix - mix) < 0.001 && Math.abs(targetDepth - settleDepth) < 0.001 &&
        Math.hypot(goalX - wellX, goalY - wellY) < 0.05 && Math.hypot(wellVelX, wellVelY) < 1;
      frame = settled ? 0 : requestAnimationFrame(step);
    };

    const start = () => {
      if (frame || !motion || !visible) return;
      lastTime = performance.now();
      frame = requestAnimationFrame(step);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (event.clientX !== clientX || event.clientY !== clientY) lastMove = performance.now();
      hovering = true;
      clientX = event.clientX;
      clientY = event.clientY;
      start();
    };
    const onPointerLeave = () => {
      hovering = false;
      start();
    };
    // Scrolling moves the hero under a still cursor, so the well has to follow.
    const onScroll = () => {
      if (hovering) start();
    };
    const onMotionChange = () => {
      motion = motionQuery.matches;
      if (motion) {
        start();
      } else {
        stop();
        drawStill();
      }
    };
    const onHoverChange = () => {
      canHover = hoverQuery.matches;
    };

    readColor();
    build();
    if (motion) {
      snapToSheet();
      draw();
      start();
    } else {
      drawStill();
    }

    const resizeObserver = new ResizeObserver(() => {
      build();
      if (motion) {
        snapToSheet();
        draw();
      } else {
        drawStill();
      }
    });
    resizeObserver.observe(canvas);
    if (art) resizeObserver.observe(art);

    // Don't animate while the hero is scrolled out of view.
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) start();
      else stop();
    });
    visibilityObserver.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      readColor();
      if (!frame) draw();
    });
    // HeroSky gives the grid the ink for the sky behind it, through these attributes.
    themeObserver.observe(canvas, { attributes: true, attributeFilter: ["data-backdrop", "data-backdrop-strong"] });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    hero.addEventListener("pointermove", onPointerMove);
    hero.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    motionQuery.addEventListener("change", onMotionChange);
    hoverQuery.addEventListener("change", onHoverChange);

    return () => {
      stop();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      themeObserver.disconnect();
      hero.removeEventListener("pointermove", onPointerMove);
      hero.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
      motionQuery.removeEventListener("change", onMotionChange);
      hoverQuery.removeEventListener("change", onHoverChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="landing-hero__grid" aria-hidden="true" />;
}
