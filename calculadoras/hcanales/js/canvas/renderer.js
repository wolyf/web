/**
 * HDPI Canvas Renderer para HCanales Web.
 * Adapta resolución vía window.devicePixelRatio y lee los tokens de tema desde CSS.
 */

const FONT_MONO = '"JetBrains Mono", Consolas, monospace';
const FONT_SANS = '"Inter", "Segoe UI", system-ui, sans-serif';
const COLOR_YN = "#a78bfa";

let flowAnimEnabled =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? false
    : true;

const animatedCanvases = new Map();
let rafId = null;
let lastTick = 0;
const FRAME_MS = 33.33;

export function isFlowAnimationEnabled() {
  return flowAnimEnabled;
}

export function setFlowAnimationEnabled(enabled) {
  flowAnimEnabled = Boolean(enabled);
  if (!flowAnimEnabled) {
    if (rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
    for (const [canvas, entry] of animatedCanvases) {
      if (typeof canvas.isConnected === "boolean" && canvas.isConnected === false) {
        animatedCanvases.delete(canvas);
        continue;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      if (canvas._hcStatic) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(canvas._hcStatic, 0, 0);
      }
      ctx.setTransform(entry.scaleX, 0, 0, entry.scaleY, 0, 0);
      runHoverOverlay(canvas, ctx);
    }
  } else if (animatedCanvases.size > 0) {
    ensureRaf();
  }
}

function snapshotStaticScene(canvas) {
  if (!canvas || typeof document === "undefined") return;
  if (!canvas._hcStatic) {
    canvas._hcStatic = document.createElement("canvas");
  }
  const s = canvas._hcStatic;
  if (s.width !== canvas.width) s.width = canvas.width;
  if (s.height !== canvas.height) s.height = canvas.height;
  const sctx = s.getContext("2d");
  if (!sctx) return;
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.clearRect(0, 0, s.width, s.height);
  sctx.drawImage(canvas, 0, 0);
}

function ensureRaf() {
  if (!flowAnimEnabled || animatedCanvases.size === 0 || rafId !== null) return;
  if (typeof requestAnimationFrame !== "function") return;
  lastTick = typeof performance !== "undefined" ? performance.now() : Date.now();
  rafId = requestAnimationFrame(tick);
}

function tick(now) {
  if (!flowAnimEnabled || animatedCanvases.size === 0) {
    rafId = null;
    return;
  }
  if (typeof document !== "undefined" && document.visibilityState === "hidden") {
    rafId = requestAnimationFrame(tick);
    return;
  }
  if (now - lastTick < FRAME_MS) {
    rafId = requestAnimationFrame(tick);
    return;
  }
  lastTick = now;
  const tSec = now * 0.001;

  for (const [canvas, entry] of animatedCanvases) {
    if (typeof canvas.isConnected === "boolean" && canvas.isConnected === false) {
      animatedCanvases.delete(canvas);
      continue;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    if (canvas._hcStatic) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(canvas._hcStatic, 0, 0);
    }
    ctx.setTransform(entry.scaleX, 0, 0, entry.scaleY, 0, 0);
    entry.drawOverlay(ctx, tSec, entry.w, entry.h, entry.theme);
    runHoverOverlay(canvas, ctx);
  }

  if (animatedCanvases.size > 0) {
    rafId = requestAnimationFrame(tick);
  } else {
    rafId = null;
  }
}

function stopRafIfIdle() {
  if (animatedCanvases.size === 0 && rafId !== null) {
    if (typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
  }
}

function registerFlowAnimation(canvas, env, drawOverlay) {
  animatedCanvases.delete(canvas);
  if (!drawOverlay || !canvas || !env) {
    stopRafIfIdle();
    return;
  }
  snapshotStaticScene(canvas);
  animatedCanvases.set(canvas, {
    drawOverlay,
    w: env.w,
    h: env.h,
    dpr: env.dpr,
    scaleX: env.scaleX,
    scaleY: env.scaleY,
    theme: env.theme,
  });
  if (flowAnimEnabled) {
    const tSec = (typeof performance !== "undefined" ? performance.now() : Date.now()) * 0.001;
    env.ctx.setTransform(env.scaleX, 0, 0, env.scaleY, 0, 0);
    drawOverlay(env.ctx, tSec, env.w, env.h, env.theme);
    ensureRaf();
  }
}

function drawStreamDash(ctx, x, y, len, angle = 0) {
  const c = Math.cos(angle) * (len * 0.5);
  const s = Math.sin(angle) * (len * 0.5);
  ctx.moveTo(x - c, y - s);
  ctx.lineTo(x + c, y + s);
}

function resolveColor(color, theme, fallback) {
  if (!color) return fallback;
  if (color === "accent") return theme.accent;
  if (color === "warn") return theme.warn;
  if (color === "danger") return theme.danger;
  if (color === "success") return theme.success;
  if (color === "muted") return theme.muted;
  if (color === "water" || color === "waterStroke") return theme.waterStroke;
  if (color === "text") return theme.text;
  if (color === "violet" || color === "yn") return COLOR_YN;
  return String(color);
}

function readTheme() {
  const root = document.documentElement;
  const cs = getComputedStyle(root);
  const pick = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
  const tema = root.getAttribute("data-tema");
  const esOscuro = tema
    ? tema === "oscuro"
    : Boolean(window.matchMedia?.("(prefers-color-scheme: dark)")?.matches);
  return {
    isLight: !esOscuro,
    bg: pick("--canvas-bg", "#0c1424"),
    grid: pick("--canvas-grid", "rgba(148,163,184,0.14)"),
    wall: pick("--canvas-wall", "#334155"),
    wallStroke: pick("--canvas-wall-stroke", "#94a3b8"),
    earth: pick("--canvas-earth", "rgba(71,85,105,0.24)"),
    text: pick("--canvas-text", "#e2e8f0"),
    muted: pick("--canvas-muted", "#94a3b8"),
    accent: pick("--canvas-accent", "#38bdf8"),
    water: pick("--canvas-water", "rgba(14,165,233,0.34)"),
    waterStroke: pick("--canvas-water-stroke", "#38bdf8"),
    warn: pick("--canvas-warn", "#f59e0b"),
    danger: pick("--canvas-danger", "#f87171"),
    success: pick("--canvas-success", "#34d399"),
    surface: pick("--surface", "#111827"),
    border: pick("--border", "#2b384e"),
  };
}

export function setupCanvas(canvas) {
  if (!canvas) return null;
  animatedCanvases.delete(canvas);
  stopRafIfIdle();
  const rect = canvas.getBoundingClientRect();
  const rawW = rect.width || canvas.clientWidth || 640;
  const rawH = rect.height || canvas.clientHeight || 320;
  const w = Math.max(1, rawW);
  const h = Math.max(1, rawH);
  const dpr = Math.min(window.devicePixelRatio || 1, 3);

  const targetW = Math.max(1, Math.round(w * dpr));
  const targetH = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext("2d");
  const scaleX = targetW / w;
  const scaleY = targetH / h;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  const theme = readTheme();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);

  if (canvas._hcHover) {
    canvas._hcHover.renderFn = null;
    canvas._hcHover.hitTestFn = null;
  }

  return { ctx, w, h, dpr, scaleX, scaleY, theme };
}

function isPos(v) {
  return typeof v === "number" && Number.isFinite(v) && v > 0;
}

function isFin(v) {
  return typeof v === "number" && Number.isFinite(v);
}

function fmt(v, dec = 2) {
  if (!Number.isFinite(v)) return "--";
  if (Math.abs(v) >= 1000) return v.toFixed(1);
  if (Math.abs(v) < 0.01 && v !== 0) return v.toFixed(4);
  return v.toFixed(dec);
}

function clamp(v, minV, maxV) {
  return Math.max(minV, Math.min(maxV, v));
}

function drawEmptyState(ctx, w, h, theme, msg) {
  ctx.fillStyle = theme.muted;
  ctx.font = `13px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(msg || "Ingrese parámetros válidos para visualizar el gráfico", w / 2, h / 2);
}

function drawGrid(ctx, left, top, plotW, plotH, theme, nx = 6, ny = 5) {
  ctx.save();
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= nx; i++) {
    const x = left + (plotW * i) / nx;
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + plotH);
  }
  for (let j = 0; j <= ny; j++) {
    const y = top + (plotH * j) / ny;
    ctx.moveTo(left, y);
    ctx.lineTo(left + plotW, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawArrowHead(ctx, x, y, angle, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-size, -size * 0.45);
  ctx.lineTo(-size, size * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPill(ctx, text, x, yPos, color, theme, align = "left", bounds = null, opts = {}) {
  if (!text) return null;
  ctx.save();
  ctx.font = opts.font || `600 10.5px ${FONT_MONO}`;
  const padX = opts.padX ?? 4;
  const pillH = opts.height ?? 16;
  const tw = ctx.measureText(text).width + padX * 2;
  let rx = x;
  if (align === "right") rx = x - tw;
  else if (align === "center") rx = x - tw / 2;

  let py = yPos;
  if (bounds) {
    if (Number.isFinite(bounds.minX) && Number.isFinite(bounds.maxX)) {
      const avail = bounds.maxX - bounds.minX;
      if (tw >= avail) {
        rx = bounds.minX;
      } else {
        rx = clamp(rx, bounds.minX, bounds.maxX - tw);
      }
    }
    if (Number.isFinite(bounds.minY) && Number.isFinite(bounds.maxY)) {
      py = clamp(py, bounds.minY, bounds.maxY);
    }
  }

  ctx.fillStyle = opts.bg || theme.bg;
  ctx.globalAlpha = opts.alpha ?? 0.9;
  ctx.beginPath();
  ctx.roundRect(rx, py - pillH / 2, tw, pillH, 4);
  ctx.fill();
  if (opts.border) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, rx + padX, py);
  ctx.restore();
  return { x: rx, y: py - pillH / 2, w: tw, h: pillH };
}

function drawHeaderBadge(ctx, text, x, y, theme, color = theme.accent) {
  if (!text) return 0;
  ctx.save();
  ctx.font = `600 11px ${FONT_SANS}`;
  const tw = ctx.measureText(text).width + 16;
  ctx.fillStyle = theme.surface;
  ctx.globalAlpha = 0.92;
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, tw, 22, 6);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 8, y + 11);
  ctx.restore();
  return tw;
}

function drawDimLine(ctx, x1, y1, x2, y2, label, color, theme, textOffset = -8, bounds = null) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const ang = Math.atan2(dy, dx);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  drawArrowHead(ctx, x2, y2, ang, 6, color);
  drawArrowHead(ctx, x1, y1, ang + Math.PI, 6, color);

  if (label) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const tx = mx + nx * textOffset;
    const ty = my + ny * textOffset;
    drawPill(ctx, label, tx, ty, color, theme, "center", bounds, {
      font: `600 10.5px ${FONT_MONO}`,
      alpha: 0.88,
    });
  }
  ctx.restore();
}

function drawLegend(ctx, items, x, y, theme, alignRight = false, options = {}) {
  if (!items.length) return 0;
  const isHorizontal = options.horizontal !== undefined ? Boolean(options.horizontal) : y <= 28;
  ctx.save();

  if (isHorizontal) {
    const boxH = 22;
    const measureLayout = (compact) => {
      ctx.font = compact ? `9.5px ${FONT_SANS}` : `10.5px ${FONT_SANS}`;
      const padX = compact ? 7 : 9;
      const swatchW = compact ? 10 : 14;
      const swatchGap = compact ? 4 : 5;
      const itemGap = compact ? 8 : 11;
      const widths = items.map((it) => swatchW + swatchGap + ctx.measureText(it.label).width);
      const totalW =
        padX * 2 +
        widths.reduce((acc, v) => acc + v, 0) +
        Math.max(0, items.length - 1) * itemGap;
      return { padX, swatchW, swatchGap, itemGap, widths, totalW, compact };
    };

    let layout = measureLayout(false);
    if (options.maxWidth && layout.totalW > options.maxWidth) {
      layout = measureLayout(true);
    }

    const minX = options.minX ?? 8;
    const maxRight = alignRight ? x : x + layout.totalW;
    let bx = alignRight ? x - layout.totalW : x;
    if (bx < minX) {
      bx = Math.max(8, maxRight - layout.totalW);
    }

    ctx.fillStyle = theme.surface;
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, y, layout.totalW, boxH, 6);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();

    const cy = y + boxH / 2;
    let cursorX = bx + layout.padX;
    ctx.font = layout.compact ? `9.5px ${FONT_SANS}` : `10.5px ${FONT_SANS}`;
    items.forEach((it, idx) => {
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.width || 2;
      ctx.setLineDash(it.dash || []);
      ctx.beginPath();
      ctx.moveTo(cursorX, cy);
      ctx.lineTo(cursorX + layout.swatchW, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = theme.text;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(it.label, cursorX + layout.swatchW + layout.swatchGap, cy);
      cursorX += layout.widths[idx] + layout.itemGap;
    });
    ctx.restore();
    return layout.totalW;
  }

  ctx.font = `11px ${FONT_SANS}`;
  const padX = 10;
  const padY = 7;
  const rowH = 17;
  let maxW = 0;
  for (const it of items) {
    maxW = Math.max(maxW, ctx.measureText(it.label).width);
  }
  const boxW = maxW + 34;
  const boxH = items.length * rowH + padY * 2 - 3;
  const bx = Math.max(8, alignRight ? x - boxW : x);

  ctx.fillStyle = theme.surface;
  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, y, boxW, boxH, 6);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();

  items.forEach((it, idx) => {
    const cy = y + padY + idx * rowH + 6;
    ctx.strokeStyle = it.color;
    ctx.lineWidth = it.width || 2;
    ctx.setLineDash(it.dash || []);
    ctx.beginPath();
    ctx.moveTo(bx + padX, cy);
    ctx.lineTo(bx + padX + 16, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = theme.text;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(it.label, bx + padX + 22, cy);
  });
  ctx.restore();
  return boxW;
}

function drawWaterGrad(ctx, topY, botY, theme) {
  const g = ctx.createLinearGradient(0, topY, 0, botY);
  g.addColorStop(0, theme.water);
  g.addColorStop(1, theme.isLight ? "rgba(2,132,199,0.42)" : "rgba(2,132,199,0.52)");
  return g;
}

/**
 * Adjunta inspección interactiva sin fugas de listeners entre redibujos.
 */
export function attachInteractiveHover(canvas, renderFn, hitTestFn) {
  if (!canvas) return;
  const prev = canvas._hcHover;
  const state = prev || {
    renderFn: null,
    hitTestFn: null,
    mx: null,
    my: null,
    bound: false,
  };
  state.renderFn = renderFn;
  state.hitTestFn = hitTestFn;
  canvas._hcHover = state;

  if (!state.bound) {
    state.bound = true;
    canvas.addEventListener("mousemove", (e) => {
      const st = canvas._hcHover;
      if (!st) return;
      const rect = canvas.getBoundingClientRect();
      st.mx = e.clientX - rect.left;
      st.my = e.clientY - rect.top;
      if (typeof st.renderFn === "function") st.renderFn();
    });
    canvas.addEventListener("mouseleave", () => {
      const st = canvas._hcHover;
      if (!st) return;
      st.mx = null;
      st.my = null;
      if (typeof st.renderFn === "function") st.renderFn();
    });
  }
}

function runHoverOverlay(canvas, ctx) {
  const hv = canvas?._hcHover;
  if (hv && hv.mx !== null && hv.my !== null && typeof hv.hitTestFn === "function") {
    hv.hitTestFn(ctx, hv.mx, hv.my);
  }
}

function drawCrosshair(ctx, px, py, left, top, plotW, plotH, theme, opts = {}) {
  ctx.save();
  ctx.strokeStyle = theme.muted;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  if (opts.vertical !== false && Number.isFinite(px)) {
    ctx.moveTo(px, top);
    ctx.lineTo(px, top + plotH);
  }
  if (opts.horizontal !== false && Number.isFinite(py)) {
    ctx.moveTo(left, py);
    ctx.lineTo(left + plotW, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawHoverDot(ctx, px, py, color, theme, radius = 4.5) {
  if (!Number.isFinite(px) || !Number.isFinite(py)) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = theme.bg;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(px, py, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHoverTooltip(ctx, w, h, anchorX, anchorY, lines, theme) {
  if (!lines || !lines.length) return;
  const items = lines.map((ln) => (typeof ln === "string" ? { text: ln } : ln));
  ctx.save();
  ctx.font = `11px ${FONT_MONO}`;
  const padX = 10;
  const padY = 7;
  const rowH = 16;
  const hasSwatch = items.some((it) => Boolean(it.color));
  const swatchW = hasSwatch ? 12 : 0;

  let maxW = 0;
  for (const it of items) {
    maxW = Math.max(maxW, ctx.measureText(it.text).width);
  }
  const boxW = maxW + padX * 2 + swatchW;
  const boxH = items.length * rowH + padY * 2 - 2;

  let bx = anchorX + 14;
  if (bx + boxW > w - 8) bx = anchorX - boxW - 14;
  bx = Math.max(8, Math.min(bx, w - boxW - 8));

  let by = anchorY - boxH - 10;
  if (by < 8) by = anchorY + 14;
  by = Math.max(8, Math.min(by, h - boxH - 8));

  ctx.fillStyle = theme.surface;
  ctx.globalAlpha = 0.94;
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 6);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();

  items.forEach((it, idx) => {
    const cy = by + padY + idx * rowH + 7;
    if (it.color) {
      ctx.fillStyle = it.color;
      ctx.beginPath();
      ctx.arc(bx + padX + 3, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = it.textColor || theme.text;
    ctx.font = idx === 0 ? `600 11px ${FONT_MONO}` : `11px ${FONT_MONO}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(it.text, bx + padX + swatchW, cy);
  });
  ctx.restore();
}

function closestPointOnCurve(pts, getX, getY, sx, sy, mx, my, maxVisibleX = Infinity) {
  let best = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const x0w = getX(p0);
    const y0w = getY(p0);
    const x1w = getX(p1);
    const y1w = getY(p1);
    if (!Number.isFinite(x0w) || !Number.isFinite(y0w) || !Number.isFinite(x1w) || !Number.isFinite(y1w)) continue;
    if (x0w > maxVisibleX && x1w > maxVisibleX) continue;

    const x0 = sx(x0w);
    const y0 = sy(y0w);
    const x1 = sx(x1w);
    const y1 = sy(y1w);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((mx - x0) * dx + (my - y0) * dy) / lenSq)) : 0;
    const px = x0 + t * dx;
    const py = y0 + t * dy;
    const dist = Math.hypot(mx - px, my - py);
    if (!best || dist < best.dist) {
      best = {
        vx: x0w + t * (x1w - x0w),
        vy: y0w + t * (y1w - y0w),
        px,
        py,
        dist,
      };
    }
  }
  return best;
}

function interpSortedBy(list, xKey, targetX, keys) {
  if (!list.length) return null;
  const first = list[0];
  const last = list[list.length - 1];
  const xClamped = Math.max(first[xKey], Math.min(last[xKey], targetX));
  let i0 = 0;
  let i1 = list.length - 1;
  while (i1 - i0 > 1) {
    const mid = (i0 + i1) >> 1;
    if (list[mid][xKey] <= xClamped) i0 = mid;
    else i1 = mid;
  }
  const a = list[i0];
  const b = list[i1];
  const span = b[xKey] - a[xKey];
  const t = span > 1e-12 ? Math.max(0, Math.min(1, (xClamped - a[xKey]) / span)) : 0;
  const out = { [xKey]: xClamped };
  for (const k of keys) {
    const va = a[k];
    const vb = b[k];
    if (Number.isFinite(va) && Number.isFinite(vb)) out[k] = va + t * (vb - va);
    else if (Number.isFinite(va)) out[k] = va;
    else if (Number.isFinite(vb)) out[k] = vb;
    else out[k] = NaN;
  }
  return out;
}

function normalizeSecType(secType) {
  if (typeof secType === "string") {
    const s = secType.toLowerCase();
    if (s === "natural" || s === "irregular") return "natural";
    if (s.startsWith("trap")) return 0;
    if (s.startsWith("rect")) return 1;
    if (s.startsWith("tria")) return 2;
    if (s.startsWith("para")) return 3;
    if (s.startsWith("circ")) return 4;
    const n = Number(s);
    if (Number.isFinite(n)) return n;
  }
  return secType;
}

/**
 * 1. Dibuja sección transversal prismática (0..4) o natural ('natural').
 */
export function drawCrossSection(canvas, opts = {}) {
  const env = setupCanvas(canvas);
  if (!env) return;
  const { ctx, w, h, theme } = env;

  const secType = normalizeSecType(opts.secType ?? 0);
  const p1 = Number(opts.p1 ?? 0);
  const p2 = Number(opts.p2 ?? 0);
  const p3 = opts.p3 !== undefined && opts.p3 !== null ? Number(opts.p3) : undefined;
  const y = Number(opts.y);
  const yc = Number(opts.yc);
  const yn = Number(opts.yn);
  const topWidth = Number(opts.topWidth);
  const freeboard = Number(opts.freeboard);
  const gateOpening = Number(opts.gateOpening);
  const refLevels = Array.isArray(opts.refLevels) ? opts.refLevels : [];

  if (secType === "natural") {
    const pad = { left: 64, right: 24, top: 48, bottom: 42 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;
    const pillBounds = {
      minX: pad.left + 6,
      maxX: w - pad.right - 6,
      minY: pad.top + 8,
      maxY: pad.top + plotH - 8,
    };

    const rawPts = Array.isArray(opts.points) ? opts.points : [];
    const pts = rawPts
      .map((pt) =>
        Array.isArray(pt)
          ? { x: Number(pt[0]), z: Number(pt[1]) }
          : { x: Number(pt.x), z: Number(pt.z) }
      )
      .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.z));

    if (pts.length < 2) {
      drawEmptyState(ctx, w, h, theme, "Agregue al menos 2 puntos (x, z) de la sección natural");
      return;
    }

    let xMin = Infinity, xMax = -Infinity, zMin = Infinity, zMax = -Infinity;
    for (const pt of pts) {
      if (pt.x < xMin) xMin = pt.x;
      if (pt.x > xMax) xMax = pt.x;
      if (pt.z < zMin) zMin = pt.z;
      if (pt.z > zMax) zMax = pt.z;
    }

    const toElev = (val) => (val < zMin && zMin > 10 ? zMin + val : val);
    const wse = Number.isFinite(opts.wse)
      ? Number(opts.wse)
      : Number.isFinite(y)
        ? toElev(y)
        : zMin;
    const ynElev = isPos(yn) ? toElev(yn) : NaN;
    const ycElev = isPos(yc) ? toElev(yc) : NaN;
    const fbElev = isPos(freeboard) && wse > zMin ? wse + freeboard : NaN;

    let maxRefElev = wse;
    for (const lv of refLevels) {
      if (lv && isPos(lv.y)) {
        const elev = toElev(lv.y);
        if (elev > maxRefElev) maxRefElev = elev;
      }
    }
    if (Number.isFinite(ynElev)) maxRefElev = Math.max(maxRefElev, ynElev);
    if (Number.isFinite(ycElev)) maxRefElev = Math.max(maxRefElev, ycElev);

    const zTop = Math.max(zMax, wse + 0.28, Number.isFinite(fbElev) ? fbElev + 0.12 : zMax, maxRefElev + 0.12);
    const spanX = Math.max(xMax - xMin, 1e-3);
    const spanZ = Math.max(zTop - zMin, 1e-3);

    const scale = Math.min(plotW / spanX, plotH / spanZ);
    const drawW = spanX * scale;
    const drawH = spanZ * scale;
    const ox = pad.left + (plotW - drawW) / 2;
    const oy = pad.top + (plotH - drawH) / 2;
    const sx = (vx) => ox + (vx - xMin) * scale;
    const sz = (vz) => oy + drawH - (vz - zMin) * scale;

    drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 4);

    const traceChannelPoly = (c) => {
      c.beginPath();
      c.moveTo(sx(pts[0].x), sz(pts[0].z));
      for (let i = 1; i < pts.length; i++) c.lineTo(sx(pts[i].x), sz(pts[i].z));
      c.lineTo(sx(pts[pts.length - 1].x), sz(zTop + 10));
      c.lineTo(sx(pts[0].x), sz(zTop + 10));
      c.closePath();
    };

    // Water fill clipped inside channel polygon below WSE
    if (wse > zMin) {
      ctx.save();
      traceChannelPoly(ctx);
      ctx.clip();

      ctx.fillStyle = drawWaterGrad(ctx, sz(wse), sz(zMin), theme);
      ctx.fillRect(ox, sz(wse), drawW, sz(zMin) - sz(wse) + 4);

      ctx.strokeStyle = theme.waterStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox, sz(wse));
      ctx.lineTo(ox + drawW, sz(wse));
      ctx.stroke();
      ctx.restore();
    }

    // Optional yn, yc, refLevels & freeboard clipped inside natural channel bounds
    if (
      refLevels.length ||
      Number.isFinite(fbElev) ||
      (Number.isFinite(ynElev) && Math.abs(ynElev - wse) > 1e-4) ||
      Number.isFinite(ycElev)
    ) {
      const usedRightY = [];
      const usedLeftY = [];
      const pickSideAndY = (rawY) => {
        const collides = (arr, val) => arr.some((p) => Math.abs(p - val) < 15);
        if (!collides(usedRightY, rawY)) {
          usedRightY.push(rawY);
          return { side: "right", py: rawY };
        }
        if (!collides(usedLeftY, rawY)) {
          usedLeftY.push(rawY);
          return { side: "left", py: rawY };
        }
        let py = rawY;
        while (collides(usedRightY, py)) py -= 14;
        usedRightY.push(py);
        return { side: "right", py };
      };

      ctx.save();
      traceChannelPoly(ctx);
      ctx.clip();

      if (Number.isFinite(ynElev) && Math.abs(ynElev - wse) > 1e-4) {
        const py = sz(ynElev);
        ctx.strokeStyle = COLOR_YN;
        ctx.lineWidth = 1.7;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(ox, py);
        ctx.lineTo(ox + drawW, py);
        ctx.stroke();
      }

      if (Number.isFinite(ycElev)) {
        const py = sz(ycElev);
        ctx.strokeStyle = theme.warn;
        ctx.lineWidth = 1.65;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(ox, py);
        ctx.lineTo(ox + drawW, py);
        ctx.stroke();
      }

      for (const lv of refLevels) {
        if (!lv || !isPos(lv.y)) continue;
        const elev = toElev(lv.y);
        const col = resolveColor(lv.color, theme, theme.accent);
        const dash = Array.isArray(lv.dashed) ? lv.dashed : lv.dashed === false ? [] : [6, 4];
        const py = sz(elev);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.65;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(ox, py);
        ctx.lineTo(ox + drawW, py);
        ctx.stroke();
      }
      if (Number.isFinite(fbElev)) {
        const py = sz(fbElev);
        ctx.strokeStyle = theme.muted;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(ox, py);
        ctx.lineTo(ox + drawW, py);
        ctx.stroke();
      }
      ctx.restore();

      for (const lv of refLevels) {
        if (!lv || !isPos(lv.y) || !lv.label) continue;
        const elev = toElev(lv.y);
        const col = resolveColor(lv.color, theme, theme.accent);
        const slot = pickSideAndY(sz(elev));
        if (slot.side === "right") drawPill(ctx, lv.label, ox + drawW - 4, slot.py, col, theme, "right", pillBounds);
        else drawPill(ctx, lv.label, ox + 4, slot.py, col, theme, "left", pillBounds);
      }
      if (Number.isFinite(fbElev)) {
        const slot = pickSideAndY(sz(fbElev));
        const lbl = `BL = ${fmt(freeboard, 2)} m`;
        if (slot.side === "right") drawPill(ctx, lbl, ox + drawW - 4, slot.py, theme.muted, theme, "right", pillBounds);
        else drawPill(ctx, lbl, ox + 4, slot.py, theme.muted, theme, "left", pillBounds);
      }
    }

    // Ground under channel bed
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sx(pts[0].x), sz(pts[0].z));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(sx(pts[i].x), sz(pts[i].z));
    ctx.lineTo(sx(pts[pts.length - 1].x), oy + drawH + 10);
    ctx.lineTo(sx(pts[0].x), oy + drawH + 10);
    ctx.closePath();
    ctx.fillStyle = theme.earth;
    ctx.fill();
    ctx.restore();

    // Channel profile stroke + vertices
    ctx.save();
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx(pts[0].x), sz(pts[0].z));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(sx(pts[i].x), sz(pts[i].z));
    ctx.stroke();

    ctx.fillStyle = theme.accent;
    for (const pt of pts) {
      ctx.beginPath();
      ctx.arc(sx(pt.x), sz(pt.z), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (isPos(topWidth) && wse > zMin) {
      const dimY = sz(wse) - 12;
      const tOffset = dimY - 12 < pad.top - 6 ? 12 : -10;
      drawDimLine(
        ctx,
        ox + drawW * 0.15,
        dimY,
        ox + drawW * 0.85,
        dimY,
        `T = ${fmt(topWidth)} m`,
        theme.accent,
        theme,
        tOffset,
        { minX: pad.left + 6, maxX: w - pad.right - 6, minY: 36, maxY: pad.top + plotH - 8 }
      );
    }

    if (wse > zMin) {
      drawDimLine(
        ctx,
        ox + drawW / 2,
        sz(wse),
        ox + drawW / 2,
        sz(zMin),
        `y = ${fmt(wse - zMin)} m`,
        theme.text,
        theme,
        28,
        pillBounds
      );
    }

    // Axis annotations strictly outside bank polygon (pad.left = 64)
    ctx.fillStyle = theme.muted;
    ctx.font = `10.5px ${FONT_MONO}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(`${fmt(zTop)} m`, pad.left - 8, sz(zTop));
    ctx.fillText(`${fmt(zMin)} m`, pad.left - 8, sz(zMin));
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(`x: ${fmt(xMin)} .. ${fmt(xMax)} m`, pad.left + plotW / 2, h - 18);

    const legend = [{ label: `WSE = ${fmt(wse)} m`, color: theme.waterStroke }];
    if (Number.isFinite(ynElev) && Math.abs(ynElev - wse) > 1e-4) {
      legend.push({ label: `Normal yn = ${fmt(ynElev, 2)} m`, color: COLOR_YN, dash: [6, 4] });
    }
    if (Number.isFinite(ycElev)) {
      legend.push({ label: `Crítico yc = ${fmt(ycElev, 2)} m`, color: theme.warn, dash: [5, 4] });
    }
    drawLegend(ctx, legend, w - pad.right, 8, theme, true, { maxWidth: w - pad.left - pad.right });

    if (wse > zMin && drawW > 20) {
      const surfY = sz(wse);
      const bedBotY = sz(zMin);
      registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
        oCtx.save();
        traceChannelPoly(oCtx);
        oCtx.clip();
        oCtx.beginPath();
        oCtx.rect(ox + 4, surfY - 1, Math.max(4, drawW - 8), Math.max(4, bedBotY - surfY + 2));
        oCtx.clip();

        oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.72)" : "rgba(186,230,253,0.65)";
        oCtx.lineWidth = 1.6;
        oCtx.lineCap = "round";
        oCtx.beginPath();
        const count = 5;
        for (let i = 0; i < count; i++) {
          const frac = ((i / count) + tSec * 0.18) % 1;
          const dx = ox + 10 + frac * Math.max(10, drawW - 20);
          drawStreamDash(oCtx, dx, surfY + (i % 2 === 0 ? 1.5 : 5), 12, 0);
        }
        oCtx.stroke();
        oCtx.restore();
      });
    }
    return;
  }

  // Prismatic sections 0..4
  const pad = { left: 56, right: 24, top: 48, bottom: 42 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;
  const pillBounds = {
    minX: pad.left + 6,
    maxX: w - pad.right - 6,
    minY: pad.top + 8,
    maxY: pad.top + plotH - 8,
  };

  const fbTop = isPos(freeboard) ? (isPos(y) ? y : 0) + freeboard : 0;
  let maxRefY = 0;
  for (const lv of refLevels) {
    if (lv && isPos(lv.y) && lv.y > maxRefY) maxRefY = lv.y;
  }

  const maxDepthRef = Math.max(
    isPos(y) ? y : 0,
    isPos(yc) ? yc : 0,
    isPos(yn) ? yn : 0,
    fbTop,
    isPos(gateOpening) && secType === 1 ? gateOpening * 1.2 : 0,
    maxRefY,
    secType === 4 && isPos(p1) ? p1 : 0.8
  );

  let chanH = secType === 4
    ? (isPos(p1) ? p1 : 1)
    : Math.max(maxDepthRef * 1.22, fbTop > 0 ? Math.max(isPos(y) ? y : 0, fbTop) : 0);
  if (!isPos(chanH)) chanH = 1;

  let wallPts = [];
  let bWidth = 0;
  const calcTopW = (depth) => {
    if (!isPos(depth)) return 0;
    if (secType === 0) {
      const z1 = Math.max(0, p2);
      const z2 = p3 !== undefined && Number.isFinite(p3) && p3 >= 0 ? p3 : z1;
      return Math.max(0, p1) + (z1 + z2) * depth;
    }
    if (secType === 1) return Math.max(0, p1);
    if (secType === 2) {
      const z1 = Math.max(0.05, p1);
      const z2 = p2 > 0 ? p2 : z1;
      return (z1 + z2) * depth;
    }
    if (secType === 3) return Math.max(0.05, p1) * Math.sqrt(depth);
    if (secType === 4) {
      const D = Math.max(0.05, p1);
      const dClamped = Math.min(depth, D);
      const r = D / 2;
      const dy = dClamped - r;
      return 2 * Math.sqrt(Math.max(0, r * r - dy * dy));
    }
    return 0;
  };

  if (secType === 0) {
    bWidth = Math.max(0, p1);
    const z1 = Math.max(0, p2);
    const z2 = p3 !== undefined && Number.isFinite(p3) && p3 >= 0 ? p3 : z1;
    wallPts = [
      { x: -bWidth / 2 - z1 * chanH, z: chanH },
      { x: -bWidth / 2, z: 0 },
      { x: bWidth / 2, z: 0 },
      { x: bWidth / 2 + z2 * chanH, z: chanH },
    ];
  } else if (secType === 1) {
    bWidth = Math.max(0.05, p1);
    wallPts = [
      { x: -bWidth / 2, z: chanH },
      { x: -bWidth / 2, z: 0 },
      { x: bWidth / 2, z: 0 },
      { x: bWidth / 2, z: chanH },
    ];
  } else if (secType === 2) {
    const z1 = Math.max(0.05, p1);
    const z2 = p2 > 0 ? p2 : z1;
    wallPts = [
      { x: -z1 * chanH, z: chanH },
      { x: 0, z: 0 },
      { x: z2 * chanH, z: chanH },
    ];
  } else if (secType === 3) {
    const k = Math.max(0.05, p1);
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = -1 + (2 * i) / steps;
      const halfMax = (k / 2) * Math.sqrt(chanH);
      const wx = t * halfMax;
      const wz = (2 * wx / k) ** 2;
      wallPts.push({ x: wx, z: wz });
    }
  } else if (secType === 4) {
    const D = Math.max(0.05, p1);
    chanH = D;
    const r = D / 2;
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const a = (2 * Math.PI * i) / steps;
      wallPts.push({ x: r * Math.cos(a), z: r + r * Math.sin(a) });
    }
  } else {
    drawEmptyState(ctx, w, h, theme, "Tipo de sección no soportado");
    return;
  }

  let xMin = Infinity, xMax = -Infinity;
  for (const pt of wallPts) {
    if (pt.x < xMin) xMin = pt.x;
    if (pt.x > xMax) xMax = pt.x;
  }
  const worldW = Math.max(xMax - xMin, 0.2);
  const worldH = Math.max(chanH, 0.2);

  const scale = Math.min(plotW / (worldW * 1.12), plotH / (worldH * 1.14));
  const cx = pad.left + plotW / 2 - ((xMin + xMax) / 2) * scale;
  const baseY = pad.top + plotH - (plotH - worldH * scale) * 0.36;

  const sx = (wx) => cx + wx * scale;
  const sz = (wz) => baseY - wz * scale;

  const wallSpanAt = (depth) => {
    if (!isPos(depth)) return null;
    if (secType === 4 && depth > chanH) return null;
    const tw = calcTopW(depth);
    if (secType === 0) {
      const z1 = Math.max(0, p2);
      const z2 = p3 !== undefined && Number.isFinite(p3) && p3 >= 0 ? p3 : z1;
      return { xL: -bWidth / 2 - z1 * depth, xR: bWidth / 2 + z2 * depth };
    }
    if (secType === 2) {
      const z1 = Math.max(0.05, p1);
      const z2 = p2 > 0 ? p2 : z1;
      return { xL: -z1 * depth, xR: z2 * depth };
    }
    return { xL: -tw / 2, xR: tw / 2 };
  };

  const tracePrismaticPoly = (c) => {
    c.beginPath();
    if (secType === 4) {
      c.arc(sx(0), sz(chanH / 2), (chanH / 2) * scale, 0, Math.PI * 2);
    } else {
      c.moveTo(sx(wallPts[0].x), sz(wallPts[0].z));
      for (let i = 1; i < wallPts.length; i++) c.lineTo(sx(wallPts[i].x), sz(wallPts[i].z));
      c.closePath();
    }
  };

  drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 4);

  // Outer earth/lining backing
  ctx.save();
  if (secType === 4) {
    const rPx = (chanH / 2) * scale;
    ctx.beginPath();
    ctx.arc(sx(0), sz(chanH / 2), rPx + 8, 0, Math.PI * 2);
    ctx.fillStyle = theme.earth;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(sx(0), sz(chanH / 2), rPx, 0, Math.PI * 2);
    ctx.fillStyle = theme.bg;
    ctx.fill();
  } else {
    const padPx = 14;
    ctx.beginPath();
    ctx.moveTo(sx(wallPts[0].x) - padPx, sz(wallPts[0].z));
    for (const pt of wallPts) ctx.lineTo(sx(pt.x), sz(pt.z));
    ctx.lineTo(sx(wallPts[wallPts.length - 1].x) + padPx, sz(wallPts[wallPts.length - 1].z));
    ctx.lineTo(sx(wallPts[wallPts.length - 1].x) + padPx, baseY + 18);
    ctx.lineTo(sx(wallPts[0].x) - padPx, baseY + 18);
    ctx.closePath();
    ctx.fillStyle = theme.earth;
    ctx.fill();
  }
  ctx.restore();

  // Water fill clipped inside walls
  const drawDepth = isPos(y) ? Math.min(y, chanH * 1.15) : 0;
  if (drawDepth > 0) {
    ctx.save();
    tracePrismaticPoly(ctx);
    ctx.clip();

    const waterTopY = sz(drawDepth);
    ctx.fillStyle = drawWaterGrad(ctx, waterTopY, baseY, theme);
    ctx.fillRect(pad.left, waterTopY, plotW, baseY - waterTopY + 4);

    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, waterTopY);
    ctx.lineTo(pad.left + plotW, waterTopY);
    ctx.stroke();
    ctx.restore();
  }

  // Draw dashed reference lines yc, yn, refLevels & freeboard inside channel
  const usedRightY = [];
  const usedLeftY = [];
  const pickSideAndY = (rawY) => {
    const collides = (arr, val) => arr.some((p) => Math.abs(p - val) < 16);
    if (!collides(usedRightY, rawY)) {
      usedRightY.push(rawY);
      return { side: "right", py: rawY };
    }
    if (!collides(usedLeftY, rawY)) {
      usedLeftY.push(rawY);
      return { side: "left", py: rawY };
    }
    let py = rawY;
    while (collides(usedRightY, py)) py -= 15;
    usedRightY.push(py);
    return { side: "right", py };
  };

  const drawRefLine = (depth, color, dash, width = 1.75) => {
    if (!isPos(depth) || depth > chanH * 1.12) return null;
    const span = wallSpanAt(depth);
    if (!span || span.xR - span.xL <= 1e-6) return null;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(sx(span.xL), sz(depth));
    ctx.lineTo(sx(span.xR), sz(depth));
    ctx.stroke();
    ctx.restore();
    return span;
  };

  if (isPos(yn) && (!isPos(y) || Math.abs(yn - y) > 1e-4)) {
    drawRefLine(yn, COLOR_YN, [6, 4]);
  }
  if (isPos(yc)) {
    drawRefLine(yc, theme.warn, [5, 4]);
  }

  const outerPillBounds = {
    minX: 6,
    maxX: w - 6,
    minY: pillBounds.minY,
    maxY: pillBounds.maxY,
  };
  const innerPillBounds = {
    minX: pad.left + 8,
    maxX: w - pad.right - 8,
    minY: pillBounds.minY,
    maxY: baseY - 12,
  };

  for (const lv of refLevels) {
    if (!lv || !isPos(lv.y)) continue;
    const col = resolveColor(lv.color, theme, theme.accent);
    const dash = Array.isArray(lv.dashed) ? lv.dashed : lv.dashed === false ? [] : [6, 4];
    const span = drawRefLine(lv.y, col, dash, 1.65);
    if (span && lv.label) {
      ctx.save();
      ctx.font = `600 10.5px ${FONT_MONO}`;
      const estW = ctx.measureText(lv.label).width + 10;
      ctx.restore();
      const pxL = sx(span.xL);
      const pxR = sx(span.xR);
      const canOutR = pxR + 8 + estW <= w - 6;
      const canOutL = pxL - 8 - estW >= 6;
      const slot = pickSideAndY(sz(lv.y));
      if (slot.side === "right" && canOutR) {
        drawPill(ctx, lv.label, pxR + 8, slot.py, col, theme, "left", outerPillBounds);
      } else if (slot.side === "left" && canOutL) {
        drawPill(ctx, lv.label, pxL - 8, slot.py, col, theme, "right", outerPillBounds);
      } else if (canOutR) {
        drawPill(ctx, lv.label, pxR + 8, slot.py, col, theme, "left", outerPillBounds);
      } else if (canOutL) {
        drawPill(ctx, lv.label, pxL - 8, slot.py, col, theme, "right", outerPillBounds);
      } else if (slot.side === "right") {
        drawPill(ctx, lv.label, pxR - 8, slot.py, col, theme, "right", innerPillBounds);
      } else {
        drawPill(ctx, lv.label, pxL + 8, slot.py, col, theme, "left", innerPillBounds);
      }
    }
  }

  if (isPos(freeboard) && secType !== 4) {
    const fbDepth = (isPos(y) ? y : 0) + freeboard;
    const span = drawRefLine(fbDepth, theme.muted, [5, 4], 1.4);
    if (span) {
      const lbl = `BL = ${fmt(freeboard, 2)} m`;
      const midX = (sx(span.xL) + sx(span.xR)) / 2;
      drawPill(ctx, lbl, midX, sz(fbDepth) - 10, theme.muted, theme, "center", innerPillBounds);
    }
  }

  // Optional rectangular gate plate descending from top down to gateOpening
  if (secType === 1 && isPos(gateOpening)) {
    const yGate = Math.min(gateOpening, chanH * 0.98);
    const gateTopPx = sz(chanH);
    const gateBotPx = sz(yGate);
    const gxL = sx(-bWidth / 2) + 2;
    const gxR = sx(bWidth / 2) - 2;
    const gw = Math.max(4, gxR - gxL);
    const gh = Math.max(4, gateBotPx - gateTopPx);

    ctx.save();
    ctx.fillStyle = theme.wall;
    ctx.globalAlpha = 0.56;
    ctx.fillRect(gxL, gateTopPx, gw, gh);
    ctx.globalAlpha = 0.36;
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let hy = gateTopPx + 7; hy < gateBotPx - 3; hy += 9) {
      ctx.moveTo(gxL + 2, hy);
      ctx.lineTo(gxR - 2, hy);
    }
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2;
    ctx.strokeRect(gxL, gateTopPx, gw, gh);

    ctx.strokeStyle = theme.warn;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(gxL, gateBotPx);
    ctx.lineTo(gxR, gateBotPx);
    ctx.stroke();
    ctx.restore();

    drawPill(ctx, `a = ${fmt(gateOpening, 2)} m`, (gxL + gxR) / 2, gateBotPx - 11, theme.warn, theme, "center", pillBounds);
  }

  // Channel wall stroke
  ctx.save();
  ctx.strokeStyle = theme.wallStroke;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (secType === 4) {
    ctx.arc(sx(0), sz(chanH / 2), (chanH / 2) * scale, 0, Math.PI * 2);
  } else {
    ctx.moveTo(sx(wallPts[0].x), sz(wallPts[0].z));
    for (let i = 1; i < wallPts.length; i++) ctx.lineTo(sx(wallPts[i].x), sz(wallPts[i].z));
  }
  ctx.stroke();
  ctx.restore();

  // Dimensions: b, T, y
  if (bWidth > 0 && (secType === 0 || secType === 1)) {
    drawDimLine(
      ctx,
      sx(-bWidth / 2),
      baseY + 18,
      sx(bWidth / 2),
      baseY + 18,
      `b = ${fmt(bWidth)} m`,
      theme.muted,
      theme,
      12
    );
  } else if (secType === 4 && isPos(p1)) {
    drawDimLine(
      ctx,
      sx(-p1 / 2),
      baseY + 18,
      sx(p1 / 2),
      baseY + 18,
      `D = ${fmt(p1)} m`,
      theme.muted,
      theme,
      12
    );
  }

  const Tval = isPos(topWidth) ? topWidth : calcTopW(drawDepth);
  if (isPos(drawDepth) && Tval > 0) {
    const span = wallSpanAt(drawDepth) || { xL: -Tval / 2, xR: Tval / 2 };
    const tLineY = Math.max(pad.top - 4, sz(drawDepth) - 12);
    const tOffset = tLineY - 12 < 34 ? 11 : -10;
    drawDimLine(
      ctx,
      sx(span.xL),
      tLineY,
      sx(span.xR),
      tLineY,
      `T = ${fmt(Tval)} m`,
      theme.accent,
      theme,
      tOffset,
      { minX: pad.left + 6, maxX: w - pad.right - 6, minY: 36, maxY: pad.top + plotH - 8 }
    );

    const yDimX = secType === 4 ? sx(0) : sx((span.xL + span.xR) / 2);
    const yPillBounds = {
      minX: pillBounds.minX,
      maxX: pillBounds.maxX,
      minY: pillBounds.minY,
      maxY: Math.max(pillBounds.minY + 8, baseY - 14),
    };
    drawDimLine(
      ctx,
      yDimX,
      sz(drawDepth),
      yDimX,
      baseY,
      `y = ${fmt(y)} m`,
      theme.text,
      theme,
      26,
      yPillBounds
    );
  }

  // Horizontal Legend in top header band (y = 8..30)
  const legend = [];
  if (isPos(y)) legend.push({ label: `Tirante y = ${fmt(y, 3)} m`, color: theme.waterStroke });
  if (isPos(yn) && (!isPos(y) || Math.abs(yn - y) > 1e-4)) {
    legend.push({ label: `Normal yn = ${fmt(yn, 3)} m`, color: COLOR_YN, dash: [6, 4] });
  }
  if (isPos(yc)) legend.push({ label: `Crítico yc = ${fmt(yc, 3)} m`, color: theme.warn, dash: [5, 4] });
  if (isPos(freeboard) && secType !== 4) {
    legend.push({ label: `Bordo libre = ${fmt(freeboard, 2)} m`, color: theme.muted, dash: [5, 4] });
  }
  drawLegend(ctx, legend, w - 12, 8, theme, true, { maxWidth: w - 24 });

  // Water surface shimmer overlay clipped strictly inside channel walls & water height
  if (drawDepth > 0) {
    const surfSpan = wallSpanAt(drawDepth);
    if (surfSpan) {
      const sx1 = sx(surfSpan.xL) + 6;
      const sx2 = sx(surfSpan.xR) - 6;
      const surfY = sz(drawDepth);
      if (sx2 - sx1 > 16) {
        registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
          oCtx.save();
          tracePrismaticPoly(oCtx);
          oCtx.clip();
          oCtx.beginPath();
          oCtx.rect(pad.left, surfY - 1, plotW, Math.max(4, baseY - surfY + 2));
          oCtx.clip();

          oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.74)" : "rgba(186,230,253,0.68)";
          oCtx.lineWidth = 1.6;
          oCtx.lineCap = "round";
          oCtx.beginPath();
          const count = 5;
          const spanPx = sx2 - sx1;
          for (let i = 0; i < count; i++) {
            const frac = ((i / count) + tSec * 0.22) % 1;
            const dx = sx1 + frac * spanPx;
            if (dx >= sx1 && dx <= sx2) {
              drawStreamDash(oCtx, dx, surfY + (i % 2 === 0 ? 1.5 : 4.5), Math.min(12, spanPx * 0.16), 0);
            }
          }
          oCtx.stroke();
          oCtx.restore();
        });
      }
    }
  }
}

/**
 * 2. Curva de Energía Específica E(y) = y + V²/(2g).
 */
export function drawSpecificEnergy(canvas, curvePts, yc, Emin, ySub, ySup, ETarget) {
  const env = setupCanvas(canvas);
  if (!env) return;
  const { ctx, w, h, theme } = env;

  const pts = (Array.isArray(curvePts) ? curvePts : [])
    .map((pt) =>
      Array.isArray(pt)
        ? { E: Number(pt[0]), y: Number(pt[1]) }
        : { E: Number(pt.E), y: Number(pt.y) }
    )
    .filter((pt) => Number.isFinite(pt.E) && Number.isFinite(pt.y) && pt.E >= 0 && pt.y >= 0);

  if (pts.length < 2) {
    drawEmptyState(ctx, w, h, theme, "Sin puntos suficientes para graficar la curva E(y)");
    return;
  }

  const pad = { left: 56, right: 24, top: 48, bottom: 42 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  let maxE = isPos(Emin) ? Emin * 2.4 : 0;
  let maxY = isPos(yc) ? yc * 2.4 : 0;
  for (const p of pts) {
    if (p.E > maxE && p.E < (Emin || 10) * 6) maxE = p.E;
    if (p.y > maxY) maxY = p.y;
  }
  if (isPos(ETarget)) maxE = Math.max(maxE, ETarget * 1.15);
  if (isPos(ySub)) maxY = Math.max(maxY, ySub * 1.15);
  maxE = Math.max(maxE, maxY, 0.5);
  maxY = Math.max(maxY, 0.5);
  const axisMax = Math.max(maxE, maxY);

  const sx = (eVal) => pad.left + (eVal / axisMax) * plotW;
  const sy = (yVal) => pad.top + plotH - (yVal / axisMax) * plotH;

  drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 5);

  // Axes
  ctx.save();
  ctx.strokeStyle = theme.wallStroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.stroke();

  // Ticks
  ctx.fillStyle = theme.muted;
  ctx.font = `10.5px ${FONT_MONO}`;
  for (let i = 0; i <= 5; i++) {
    const val = (axisMax * i) / 5;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(fmt(val), sx(val), pad.top + plotH + 6);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(fmt(val), pad.left - 7, sy(val));
  }
  ctx.fillStyle = theme.text;
  ctx.font = `600 11.5px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("Energía Específica E (m)", pad.left + plotW / 2, h - 18);

  ctx.save();
  ctx.translate(15, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Tirante y (m)", 0, 0);
  ctx.restore();
  ctx.restore();

  // 45° line E = y (label ~55% up, cleanly away from top header legend)
  ctx.save();
  ctx.strokeStyle = theme.muted;
  ctx.lineWidth = 1.3;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(sx(0), sy(0));
  ctx.lineTo(sx(axisMax), sy(axisMax));
  ctx.stroke();
  ctx.setLineDash([]);
  drawPill(ctx, "E = y", sx(axisMax * 0.55) - 18, sy(axisMax * 0.55) - 12, theme.muted, theme, "right");
  ctx.restore();

  // Extend E(y) curve smoothly up to axisMax so it visually approaches E = y
  const sorted = [...pts].sort((a, b) => a.y - b.y);
  const drawPts = [...sorted];
  const firstPt = sorted[0];
  if (firstPt.E < axisMax * 0.98 && firstPt.y > 1e-4) {
    const vHead0 = Math.max(1e-4, firstPt.E - firstPt.y);
    const steps = 8;
    const prepended = [];
    for (let s = steps; s >= 1; s--) {
      const targetE = firstPt.E + ((axisMax * 1.05 - firstPt.E) * s) / steps;
      const yEst = firstPt.y * Math.sqrt(vHead0 / Math.max(1e-4, targetE - firstPt.y * 0.35));
      prepended.push({ E: targetE, y: Math.max(1e-4, Math.min(firstPt.y, yEst)) });
    }
    drawPts.unshift(...prepended);
  }
  const lastPt = sorted[sorted.length - 1];
  if (lastPt.y < axisMax && lastPt.E < axisMax) {
    const vHeadLast = Math.max(0, lastPt.E - lastPt.y);
    const steps = 14;
    let prevE = lastPt.E;
    for (let s = 1; s <= steps; s++) {
      const yVal = lastPt.y + ((axisMax - lastPt.y) * s) / steps;
      const eVal = Math.max(prevE, yVal + vHeadLast * Math.pow(lastPt.y / Math.max(yVal, 1e-6), 2));
      prevE = eVal;
      drawPts.push({ E: eVal, y: yVal });
    }
  }

  const plotBounds = {
    minX: pad.left + 8,
    maxX: pad.left + plotW - 8,
    minY: pad.top + 10,
    maxY: pad.top + plotH - 10,
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad.left, pad.top, plotW, plotH);
  ctx.clip();

  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  let started = false;
  for (const pt of drawPts) {
    if (pt.E > axisMax * 1.45) continue;
    const px = sx(pt.E);
    const py = sy(pt.y);
    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();

  // Critical point (Emin, yc)
  if (isPos(Emin) && isPos(yc)) {
    const cx = sx(Emin);
    const cy = sy(yc);
    ctx.strokeStyle = theme.warn;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, cy);
    ctx.lineTo(pad.left + plotW, cy);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, pad.top + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = theme.warn;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();

    drawPill(
      ctx,
      `(Emin=${fmt(Emin, 3)}, yc=${fmt(yc, 3)})`,
      cx + 8,
      cy - 12,
      theme.warn,
      theme,
      "left",
      plotBounds
    );
  }

  // Target Energy ETarget & alternate depths ySub, ySup
  if (isPos(ETarget) && ETarget <= axisMax * 1.05) {
    const ex = sx(ETarget);
    ctx.strokeStyle = theme.success;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(ex, pad.top);
    ctx.lineTo(ex, pad.top + plotH);
    ctx.stroke();

    const markAlt = (altY, label, color, yNudge = 0) => {
      if (!isPos(altY)) return;
      const ay = sy(altY);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, ay);
      ctx.lineTo(ex, ay);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(ex, ay, 4.5, 0, Math.PI * 2);
      ctx.fill();

      drawPill(
        ctx,
        `${label}=${fmt(altY, 3)}`,
        ex + 8,
        ay + yNudge,
        color,
        theme,
        "left",
        plotBounds
      );
    };

    markAlt(ySub, "y_sub", theme.success, 0);
    markAlt(ySup, "y_sup", theme.danger, -12);
  }
  ctx.restore();

  const legend = [
    { label: "Curva E(y)", color: theme.accent, width: 2.5 },
    { label: "Punto crítico (yc, Emin)", color: theme.warn, dash: [4, 4] },
  ];
  if (isPos(ETarget)) {
    legend.push({ label: `E objetivo = ${fmt(ETarget, 3)} m`, color: theme.success, dash: [6, 4] });
  }
  drawLegend(ctx, legend, w - pad.right, 8, theme, true, { maxWidth: w - pad.left - pad.right });

  attachInteractiveHover(
    canvas,
    () => drawSpecificEnergy(canvas, curvePts, yc, Emin, ySub, ySup, ETarget),
    (hCtx, mx, my) => {
      if (mx < pad.left || mx > pad.left + plotW || my < pad.top || my > pad.top + plotH) return;
      const hit = closestPointOnCurve(sorted, (p) => p.E, (p) => p.y, sx, sy, mx, my, axisMax * 1.4);
      if (!hit) return;
      if (hit.px < pad.left - 1 || hit.px > pad.left + plotW + 1 || hit.py < pad.top - 1 || hit.py > pad.top + plotH + 1) return;

      drawCrosshair(hCtx, hit.px, hit.py, pad.left, pad.top, plotW, plotH, theme);
      let regime = "Régimen: --";
      let regimeColor = theme.muted;
      if (isPos(yc)) {
        if (Math.abs(hit.vy - yc) <= Math.max(1e-4, yc * 0.01)) {
          regime = "Régimen: Crítico";
          regimeColor = theme.warn;
        } else if (hit.vy > yc) {
          regime = "Régimen: Subcrítico";
          regimeColor = theme.success;
        } else {
          regime = "Régimen: Supercrítico";
          regimeColor = theme.danger;
        }
      }
      drawHoverDot(hCtx, hit.px, hit.py, theme.accent, theme);
      drawHoverTooltip(
        hCtx,
        w,
        h,
        hit.px,
        hit.py,
        [
          { text: `E = ${fmt(hit.vx, 3)} m`, color: theme.accent },
          { text: `y = ${fmt(hit.vy, 3)} m` },
          { text: regime, color: regimeColor, textColor: regimeColor },
        ],
        theme
      );
    }
  );
  runHoverOverlay(canvas, ctx);
}

/**
 * 2B. Curva de Fuerza Específica (Momentum) M(y).
 */
export function drawSpecificForce(canvas, curvePts, yc, Mmin, y1, y2, Mjump) {
  const env = setupCanvas(canvas);
  if (!env) return;
  const { ctx, w, h, theme } = env;

  const pts = (Array.isArray(curvePts) ? curvePts : [])
    .map((pt) =>
      Array.isArray(pt)
        ? { M: Number(pt[0]), y: Number(pt[1]) }
        : {
            M: Number(pt.M ?? pt.m ?? pt.force ?? pt.f),
            y: Number(pt.y),
          }
    )
    .filter((pt) => Number.isFinite(pt.M) && Number.isFinite(pt.y) && pt.M >= 0 && pt.y >= 0);

  if (pts.length < 2) {
    drawEmptyState(ctx, w, h, theme, "Sin puntos suficientes para graficar la curva M(y)");
    return;
  }

  const pad = { left: 56, right: 24, top: 48, bottom: 42 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  let maxM = isPos(Mmin) ? Mmin * 2.4 : 0;
  let maxY = isPos(yc) ? yc * 2.4 : 0;
  for (const p of pts) {
    if (p.M > maxM && p.M < (Mmin || 10) * 6) maxM = p.M;
    if (p.y > maxY) maxY = p.y;
  }
  if (isPos(Mjump)) maxM = Math.max(maxM, Mjump * 1.18);
  if (isPos(y1)) maxY = Math.max(maxY, y1 * 1.18);
  if (isPos(y2)) maxY = Math.max(maxY, y2 * 1.18);
  maxM = Math.max(maxM, 0.5);
  maxY = Math.max(maxY, 0.5);

  const sx = (mVal) => pad.left + (mVal / maxM) * plotW;
  const sy = (yVal) => pad.top + plotH - (yVal / maxY) * plotH;

  drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 5);

  // Axes
  ctx.save();
  ctx.strokeStyle = theme.wallStroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.stroke();

  // Ticks
  ctx.fillStyle = theme.muted;
  ctx.font = `10.5px ${FONT_MONO}`;
  for (let i = 0; i <= 5; i++) {
    const mTick = (maxM * i) / 5;
    const yTick = (maxY * i) / 5;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(fmt(mTick), sx(mTick), pad.top + plotH + 6);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(fmt(yTick), pad.left - 7, sy(yTick));
  }

  ctx.fillStyle = theme.text;
  ctx.font = `600 11.5px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("Fuerza Específica M (m³)", pad.left + plotW / 2, h - 18);

  ctx.save();
  ctx.translate(15, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Tirante y (m)", 0, 0);
  ctx.restore();
  ctx.restore();

  const sorted = [...pts].sort((a, b) => a.y - b.y);
  const labelBounds = {
    minX: pad.left + 8,
    maxX: w - pad.right - 8,
    minY: pad.top + 10,
    maxY: pad.top + plotH - 10,
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad.left, pad.top, plotW, plotH);
  ctx.clip();

  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  let started = false;
  for (const pt of sorted) {
    if (pt.M > maxM * 1.4) continue;
    const px = sx(pt.M);
    const py = sy(pt.y);
    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();

  // Critical point (Mmin, yc)
  if (isPos(Mmin) && isPos(yc)) {
    const cx = sx(Mmin);
    const cy = sy(yc);
    ctx.strokeStyle = theme.warn;
    ctx.lineWidth = 1.35;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, cy);
    ctx.lineTo(pad.left + plotW, cy);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, pad.top + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = theme.warn;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `600 10.5px ${FONT_MONO}`;
    const critLabel = `Mmin=${fmt(Mmin, 3)}, yc=${fmt(yc, 3)}`;
    const lblW = ctx.measureText(critLabel).width + 8;
    const fitsRight = cx + 8 + lblW <= labelBounds.maxX;
    const fitsLeft = cx - 8 - lblW >= labelBounds.minX;
    const placeRight = fitsRight || !fitsLeft;
    drawPill(
      ctx,
      critLabel,
      placeRight ? cx + 8 : cx - 8,
      cy - 12,
      theme.warn,
      theme,
      placeRight ? "left" : "right",
      labelBounds
    );
  }

  // Conjugate depths (Mjump, y1) and (Mjump, y2)
  const hasJump = Number.isFinite(Mjump) && Number.isFinite(y1) && Number.isFinite(y2) && Mjump >= 0 && y1 >= 0 && y2 >= 0;
  if (hasJump && Mjump <= maxM * 1.05) {
    const mxJump = sx(Mjump);
    const py1 = sy(y1);
    const py2 = sy(y2);

    ctx.strokeStyle = theme.success;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(mxJump, pad.top);
    ctx.lineTo(mxJump, pad.top + plotH);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = theme.success;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(mxJump, py1);
    ctx.lineTo(mxJump, py2);
    ctx.stroke();
    ctx.setLineDash([]);

    const markConjugate = (yVal, pyVal, label, color, yAdjust = 0) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, pyVal);
      ctx.lineTo(mxJump, pyVal);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(mxJump, pyVal, 4.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `600 10.5px ${FONT_MONO}`;
      const text = `${label} = ${fmt(yVal, 3)} m`;
      const pillW = ctx.measureText(text).width + 10;
      const rightSpace = labelBounds.maxX - (mxJump + 10);
      const leftSpace = (mxJump - 10) - labelBounds.minX;
      // Flip to the RIGHT of Mjump whenever Mjump is close to left axis or left doesn't fit
      const placeRight = rightSpace >= pillW || (leftSpace < pillW && rightSpace >= leftSpace);
      drawPill(
        ctx,
        text,
        placeRight ? mxJump + 10 : mxJump - 10,
        pyVal + yAdjust,
        color,
        theme,
        placeRight ? "left" : "right",
        labelBounds,
        { border: theme.border, alpha: 0.92 }
      );
    };

    const closePair = Math.abs(py1 - py2) < 20;
    markConjugate(y1, py1, "y₁ (Supercrítico)", theme.danger, closePair ? 10 : 0);
    markConjugate(y2, py2, "y₂ (Subcrítico)", theme.success, closePair ? -10 : 0);
  }
  ctx.restore();

  const legend = [{ label: "Curva M(y)", color: theme.accent, width: 2.5 }];
  if (isPos(Mmin) && isPos(yc)) {
    legend.push({ label: "Crítico (Mmin, yc)", color: theme.warn, dash: [4, 4] });
  }
  if (hasJump) {
    legend.push({ label: `M resalto = ${fmt(Mjump, 3)} m³`, color: theme.success, dash: [6, 4] });
  }
  drawLegend(ctx, legend, w - pad.right, 8, theme, true, { maxWidth: w - pad.left - pad.right });

  attachInteractiveHover(
    canvas,
    () => drawSpecificForce(canvas, curvePts, yc, Mmin, y1, y2, Mjump),
    (hCtx, mx, my) => {
      if (mx < pad.left || mx > pad.left + plotW || my < pad.top || my > pad.top + plotH) return;
      const hit = closestPointOnCurve(sorted, (p) => p.M, (p) => p.y, sx, sy, mx, my, maxM * 1.4);
      if (!hit) return;
      if (hit.px < pad.left - 1 || hit.px > pad.left + plotW + 1 || hit.py < pad.top - 1 || hit.py > pad.top + plotH + 1) return;

      drawCrosshair(hCtx, hit.px, hit.py, pad.left, pad.top, plotW, plotH, theme);
      drawHoverDot(hCtx, hit.px, hit.py, theme.accent, theme);
      const lines = [
        { text: `M = ${fmt(hit.vx, 3)} m³`, color: theme.accent },
        { text: `y = ${fmt(hit.vy, 3)} m` },
      ];
      if (isPos(yc)) {
        const isCrit = Math.abs(hit.vy - yc) <= Math.max(1e-4, yc * 0.01);
        const isSub = hit.vy > yc;
        lines.push({
          text: isCrit ? "Régimen: Crítico" : isSub ? "Régimen: Subcrítico" : "Régimen: Supercrítico",
          color: isCrit ? theme.warn : isSub ? theme.success : theme.danger,
          textColor: isCrit ? theme.warn : isSub ? theme.success : theme.danger,
        });
      }
      drawHoverTooltip(hCtx, w, h, hit.px, hit.py, lines, theme);
    }
  );
  runHoverOverlay(canvas, ctx);
}

/**
 * 3. Esquema longitudinal del Resalto Hidráulico.
 */
export function drawHydraulicJump(canvas, data = {}) {
  const env = setupCanvas(canvas);
  if (!env) return;
  const { ctx, w, h, theme } = env;

  const y1 = Number(data.y1);
  const y2 = Number(data.y2);
  const yc = Number(data.yc);
  const E1 = Number(data.E1);
  const E2 = Number(data.E2);
  const dE = Number(data.dE ?? data.deltaE ?? (isFin(E1) && isFin(E2) ? E1 - E2 : NaN));
  const Lj = Number(data.Lj ?? data.L ?? 0);
  const Fr1 = Number(data.Fr1);
  const jumpType = data.jumpType || "";

  if (!isPos(y1) || !isPos(y2) || y2 <= y1) {
    drawEmptyState(ctx, w, h, theme, "Resalto hidráulico requiere y₂ > y₁ > 0");
    return;
  }

  const pad = { left: 48, right: 32, top: 48, bottom: 48 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxH = Math.max(isPos(E1) ? E1 * 1.1 : y2 * 1.4, y2 * 1.38);
  const baseY = pad.top + plotH;
  const sy = (val) => baseY - (val / maxH) * plotH;

  drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 8, 5);

  const x0 = pad.left;
  const xJumpStart = pad.left + plotW * 0.24;
  const xJumpEnd = pad.left + plotW * 0.68;
  const x1End = pad.left + plotW;
  const bounds = { minX: x0 + 6, maxX: x1End - 6, minY: pad.top + 8, maxY: baseY - 8 };

  // Bezier control points for water roller profile
  const p0 = { x: xJumpStart, y: sy(y1) };
  const p1 = { x: xJumpStart + (xJumpEnd - xJumpStart) * 0.28, y: sy(y1 + (y2 - y1) * 0.65) };
  const p2 = { x: xJumpStart + (xJumpEnd - xJumpStart) * 0.65, y: sy(y2 * 1.03) };
  const p3 = { x: xJumpEnd, y: sy(y2) };

  const bezierSurfAt = (t) => {
    const mt = 1 - t;
    return {
      x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
      y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
    };
  };

  const traceWaterPoly = (c) => {
    c.beginPath();
    c.moveTo(x0, baseY);
    c.lineTo(x0, sy(y1));
    c.lineTo(p0.x, p0.y);
    c.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    c.lineTo(x1End, sy(y2));
    c.lineTo(x1End, baseY);
    c.closePath();
  };

  // Bed earth band
  ctx.fillStyle = theme.earth;
  ctx.fillRect(x0, baseY, plotW, 18);
  ctx.strokeStyle = theme.wallStroke;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x0, baseY);
  ctx.lineTo(x1End, baseY);
  ctx.stroke();

  // Water body with roller profile
  ctx.save();
  traceWaterPoly(ctx);
  ctx.fillStyle = drawWaterGrad(ctx, sy(y2), baseY, theme);
  ctx.fill();

  ctx.save();
  traceWaterPoly(ctx);
  ctx.clip();

  // Turbulent roller arcs strictly below curved water surface & inside [xJumpStart+10, xJumpEnd-10]
  ctx.strokeStyle = theme.isLight ? "rgba(255,255,255,0.85)" : "rgba(226,232,240,0.65)";
  ctx.lineWidth = 1.4;
  const rollerParams = [];
  for (let i = 0; i < 3; i++) {
    const t = 0.25 + i * 0.24;
    const surf = bezierSurfAt(t);
    const waterThick = Math.max(8, baseY - surf.y);
    const maxRByX = Math.max(4, (xJumpEnd - xJumpStart - 20) * 0.14);
    const maxRByY = Math.max(4, waterThick * 0.28);
    const r = Math.min(8 + i * 1.8, maxRByX, maxRByY);
    const rx = clamp(surf.x, xJumpStart + 10 + r, xJumpEnd - 10 - r);
    const minRy = surf.y + r + 3;
    const maxRy = Math.max(minRy, baseY - r - 3);
    const ry = clamp(surf.y + waterThick * 0.34, minRy, maxRy);
    rollerParams.push({ rx, ry, r });
    if (waterThick > 14 && xJumpEnd - xJumpStart > 28) {
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0.2 * Math.PI, 1.55 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.strokeStyle = theme.waterStroke;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(x0, sy(y1));
  ctx.lineTo(p0.x, p0.y);
  ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
  ctx.lineTo(x1End, sy(y2));
  ctx.stroke();
  ctx.restore();

  // Critical depth dashed line
  const ycPx = isPos(yc) ? sy(yc) : NaN;
  if (isPos(yc)) {
    ctx.save();
    ctx.strokeStyle = theme.warn;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, ycPx);
    ctx.lineTo(x1End, ycPx);
    ctx.stroke();
    ctx.restore();
    drawPill(ctx, `yc = ${fmt(yc, 3)} m`, x0 + 8, ycPx - 10, theme.warn, theme, "left", bounds);
  }

  // Energy Grade Line E1 -> E2
  if (isPos(E1) && isPos(E2)) {
    ctx.save();
    ctx.strokeStyle = theme.danger;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, sy(E1));
    ctx.lineTo(xJumpStart, sy(E1));
    ctx.lineTo(xJumpEnd, sy(E2));
    ctx.lineTo(x1End, sy(E2));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = 0.55;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xJumpStart, sy(E1));
    ctx.lineTo(xJumpEnd + 36, sy(E1));
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);

    if (isPos(dE)) {
      drawDimLine(
        ctx,
        xJumpEnd + 24,
        sy(E1),
        xJumpEnd + 24,
        sy(E2),
        `ΔE = ${fmt(dE, 3)} m`,
        theme.danger,
        theme,
        38,
        bounds
      );
    }
    ctx.restore();

    drawPill(ctx, `EGL₁: E₁ = ${fmt(E1, 3)} m`, x0 + 8, sy(E1) - 10, theme.danger, theme, "left", bounds);
    drawPill(ctx, `EGL₂: E₂ = ${fmt(E2, 3)} m`, x1End - 8, sy(E2) - 10, theme.danger, theme, "right", bounds);
  }

  // Dimensions y1, y2, Lj (labels cleanly offset away from yc line)
  const xY1 = x0 + plotW * 0.12;
  drawDimLine(ctx, xY1, sy(y1), xY1, baseY, null, theme.text, theme, 0);
  let y1LblY = Math.min(baseY - 11, (sy(y1) + baseY) / 2);
  if (Number.isFinite(ycPx) && Math.abs(y1LblY - ycPx) < 15) {
    y1LblY = y1LblY >= ycPx ? Math.min(baseY - 10, ycPx + 15) : Math.max(pad.top + 10, ycPx - 15);
  }
  drawPill(ctx, `y₁=${fmt(y1, 3)} m`, xY1 + 8, y1LblY, theme.text, theme, "left", bounds, { border: theme.border });

  const xY2 = x1End - plotW * 0.12;
  drawDimLine(ctx, xY2, sy(y2), xY2, baseY, null, theme.text, theme, 0);
  let y2LblY = sy(y2) - 12;
  if (Number.isFinite(ycPx) && Math.abs(y2LblY - ycPx) < 15) {
    y2LblY = sy(y2) + 14;
    if (Math.abs(y2LblY - ycPx) < 15) y2LblY = sy(y2) - 14;
  }
  drawPill(ctx, `y₂=${fmt(y2, 3)} m`, xY2 - 8, y2LblY, theme.text, theme, "right", bounds, { border: theme.border });

  drawDimLine(
    ctx,
    xJumpStart,
    baseY + 26,
    xJumpEnd,
    baseY + 26,
    isPos(Lj) ? `Lj = ${fmt(Lj, 2)} m` : "Zona de Resalto",
    theme.accent,
    theme,
    12
  );

  // Top-left header band pill for Fr1 + jumpType (y = 8..30)
  if (isFin(Fr1) || jumpType) {
    const label = [isFin(Fr1) ? `Fr₁ = ${fmt(Fr1, 2)}` : "", jumpType].filter(Boolean).join(" · ");
    drawHeaderBadge(ctx, label, x0, 8, theme, theme.accent);
  }

  registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
    const streakCol = tTheme.isLight ? "rgba(255,255,255,0.78)" : "rgba(186,230,253,0.72)";
    oCtx.save();
    traceWaterPoly(oCtx);
    oCtx.clip();
    oCtx.beginPath();
    oCtx.rect(x0 + 8, pad.top, Math.max(4, plotW - 16), Math.max(4, baseY - pad.top));
    oCtx.clip();

    oCtx.strokeStyle = streakCol;
    oCtx.lineCap = "round";

    // Fast entering streaks at y1
    oCtx.lineWidth = 1.7;
    oCtx.beginPath();
    const inSpan = Math.max(12, xJumpStart - x0 - 16);
    for (let row = 0; row < 2; row++) {
      const py = sy(y1 * (row === 0 ? 0.35 : 0.68));
      for (let i = 0; i < 3; i++) {
        const frac = ((i / 3) + row * 0.16 + tSec * 0.95) % 1;
        const px = x0 + 8 + frac * inSpan;
        drawStreamDash(oCtx, px, py, 12, 0);
      }
    }
    oCtx.stroke();

    // 3 rotating circular arc chevrons strictly below curved surface & inside [xJumpStart+10, xJumpEnd-10]
    oCtx.lineWidth = 1.6;
    const rot = tSec * 3.4;
    if (xJumpEnd - xJumpStart > 28) {
      for (let i = 0; i < rollerParams.length; i++) {
        const rp = rollerParams[i];
        const a0 = rot + i * 1.1;
        oCtx.beginPath();
        oCtx.arc(rp.rx, rp.ry, rp.r, a0, a0 + 1.15 * Math.PI);
        oCtx.stroke();
      }
    }

    // Calm exiting streaks at y2
    oCtx.lineWidth = 1.5;
    oCtx.beginPath();
    const outSpan = Math.max(12, x1End - xJumpEnd - 16);
    for (let row = 0; row < 2; row++) {
      const py = sy(y2 * (row === 0 ? 0.35 : 0.72));
      for (let i = 0; i < 3; i++) {
        const frac = ((i / 3) + row * 0.2 + tSec * 0.28) % 1;
        const px = xJumpEnd + 8 + frac * outSpan;
        drawStreamDash(oCtx, px, py, 13, 0);
      }
    }
    oCtx.stroke();
    oCtx.restore();
  });
}

/**
 * 4. Perfil de Curva de Remanso (Flujo Gradualmente Variado).
 */
export function drawBackwaterProfile(canvas, rows, yn, yc, profileName = "") {
  const env = setupCanvas(canvas);
  if (!env) return;
  const { ctx, w, h, theme } = env;

  const list = (Array.isArray(rows) ? rows : [])
    .map((r) => {
      const zBed = Number(r.z_bed ?? r.zBed ?? 0);
      const yVal = Number(r.y);
      return {
        x: Number(r.x),
        y: yVal,
        z_bed: zBed,
        z_wse: Number(r.z_wse ?? r.zWse ?? (zBed + yVal)),
        z_egl: Number(r.z_egl ?? r.zEgl ?? NaN),
        V: Number(r.V ?? r.v ?? NaN),
        Fr: Number(r.F ?? r.Fr ?? r.fr ?? NaN),
      };
    })
    .filter((r) => Number.isFinite(r.x) && Number.isFinite(r.z_bed) && Number.isFinite(r.z_wse))
    .sort((a, b) => a.x - b.x);

  if (list.length < 2) {
    drawEmptyState(ctx, w, h, theme, "Se requieren al menos 2 estaciones para trazar el perfil");
    return;
  }

  const pad = { left: 60, right: 24, top: 48, bottom: 44 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const xMin = list[0].x;
  let xMax = list[list.length - 1].x;
  if (Math.abs(xMax - xMin) < 1e-6) xMax = xMin + 1;

  let zMin = Infinity;
  let zMax = -Infinity;
  for (const r of list) {
    zMin = Math.min(zMin, r.z_bed);
    zMax = Math.max(zMax, r.z_wse);
    if (Number.isFinite(r.z_egl)) zMax = Math.max(zMax, r.z_egl);
    if (isPos(yn)) zMax = Math.max(zMax, r.z_bed + yn);
    if (isPos(yc)) zMax = Math.max(zMax, r.z_bed + yc);
  }
  const zSpan = Math.max(zMax - zMin, 0.2);
  zMin -= zSpan * 0.08;
  zMax += zSpan * 0.12;

  const sx = (xv) => pad.left + ((xv - xMin) / (xMax - xMin)) * plotW;
  const sz = (zv) => pad.top + plotH - ((zv - zMin) / (zMax - zMin)) * plotH;

  const traceWaterPoly = (c) => {
    c.beginPath();
    c.moveTo(sx(list[0].x), sz(list[0].z_wse));
    for (let i = 1; i < list.length; i++) c.lineTo(sx(list[i].x), sz(list[i].z_wse));
    for (let i = list.length - 1; i >= 0; i--) c.lineTo(sx(list[i].x), sz(list[i].z_bed));
    c.closePath();
  };

  drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 5);

  // Water fill between z_bed and z_wse
  ctx.save();
  traceWaterPoly(ctx);
  ctx.fillStyle = drawWaterGrad(ctx, pad.top, pad.top + plotH, theme);
  ctx.fill();

  // Earth fill below z_bed
  ctx.beginPath();
  ctx.moveTo(sx(list[0].x), sz(list[0].z_bed));
  for (let i = 1; i < list.length; i++) ctx.lineTo(sx(list[i].x), sz(list[i].z_bed));
  ctx.lineTo(sx(list[list.length - 1].x), pad.top + plotH);
  ctx.lineTo(sx(list[0].x), pad.top + plotH);
  ctx.closePath();
  ctx.fillStyle = theme.earth;
  ctx.fill();
  ctx.restore();

  // Normal depth reference z_bed + yn
  if (isPos(yn)) {
    ctx.save();
    ctx.strokeStyle = theme.success;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(sx(list[0].x), sz(list[0].z_bed + yn));
    for (let i = 1; i < list.length; i++) ctx.lineTo(sx(list[i].x), sz(list[i].z_bed + yn));
    ctx.stroke();
    ctx.restore();
  }

  // Critical depth reference z_bed + yc
  if (isPos(yc)) {
    ctx.save();
    ctx.strokeStyle = theme.warn;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(sx(list[0].x), sz(list[0].z_bed + yc));
    for (let i = 1; i < list.length; i++) ctx.lineTo(sx(list[i].x), sz(list[i].z_bed + yc));
    ctx.stroke();
    ctx.restore();
  }

  // EGL dashed line
  if (list.some((r) => Number.isFinite(r.z_egl))) {
    ctx.save();
    ctx.strokeStyle = theme.danger;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    let started = false;
    for (const r of list) {
      if (!Number.isFinite(r.z_egl)) continue;
      if (!started) {
        ctx.moveTo(sx(r.x), sz(r.z_egl));
        started = true;
      } else {
        ctx.lineTo(sx(r.x), sz(r.z_egl));
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  // WSE curve
  ctx.save();
  ctx.strokeStyle = theme.waterStroke;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(sx(list[0].x), sz(list[0].z_wse));
  for (let i = 1; i < list.length; i++) ctx.lineTo(sx(list[i].x), sz(list[i].z_wse));
  ctx.stroke();

  // Bed line
  ctx.strokeStyle = theme.wallStroke;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(sx(list[0].x), sz(list[0].z_bed));
  for (let i = 1; i < list.length; i++) ctx.lineTo(sx(list[i].x), sz(list[i].z_bed));
  ctx.stroke();
  ctx.restore();

  // Axis ticks & labels
  ctx.save();
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(pad.left, pad.top, plotW, plotH);

  ctx.fillStyle = theme.muted;
  ctx.font = `10.5px ${FONT_MONO}`;
  for (let i = 0; i <= 5; i++) {
    const xv = xMin + ((xMax - xMin) * i) / 5;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(fmt(xv, 1), sx(xv), pad.top + plotH + 6);
  }
  for (let j = 0; j <= 4; j++) {
    const zv = zMin + ((zMax - zMin) * j) / 4;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(fmt(zv, 2), pad.left - 7, sz(zv));
  }
  ctx.fillStyle = theme.text;
  ctx.font = `600 11.5px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("Abscisa x (m)", pad.left + plotW / 2, h - 18);

  ctx.save();
  ctx.translate(15, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Cota (m)", 0, 0);
  ctx.restore();
  ctx.restore();

  let badgeW = 0;
  if (profileName) {
    badgeW = drawHeaderBadge(ctx, profileName, pad.left, 8, theme, theme.accent);
  }

  const legend = [
    { label: "Lámina (WSE)", color: theme.waterStroke, width: 2.5 },
    { label: "Energía (EGL)", color: theme.danger, dash: [7, 4] },
  ];
  if (isPos(yn)) legend.push({ label: `yn = ${fmt(yn, 3)} m`, color: theme.success, dash: [6, 4] });
  if (isPos(yc)) legend.push({ label: `yc = ${fmt(yc, 3)} m`, color: theme.warn, dash: [4, 4] });
  drawLegend(ctx, legend, w - pad.right, 8, theme, true, {
    minX: pad.left + (badgeW ? badgeW + 10 : 0),
    maxWidth: w - pad.right - pad.left - (badgeW ? badgeW + 10 : 0),
  });

  registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
    const xSpan = xMax - xMin;
    const dxStep = xSpan * 0.015;
    oCtx.save();
    traceWaterPoly(oCtx);
    oCtx.clip();
    oCtx.beginPath();
    oCtx.rect(pad.left + 6, pad.top, Math.max(4, plotW - 12), plotH);
    oCtx.clip();

    oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.75)" : "rgba(186,230,253,0.68)";
    oCtx.lineWidth = 1.65;
    oCtx.lineCap = "round";
    oCtx.beginPath();

    const rowsDepthFrac = [0.45, 0.8];
    const dashesPerRow = 5;
    for (let rIdx = 0; rIdx < rowsDepthFrac.length; rIdx++) {
      const df = rowsDepthFrac[rIdx];
      for (let i = 0; i < dashesPerRow; i++) {
        const u = ((i / dashesPerRow) + rIdx * 0.1 + tSec * 0.24) % 1;
        const xv = xMin + u * xSpan;
        const pA = interpSortedBy(list, "x", xv, ["z_bed", "z_wse"]);
        const pB = interpSortedBy(list, "x", Math.min(xMax, xv + dxStep), ["z_bed", "z_wse"]);
        if (!pA) continue;
        const zA = pA.z_bed + (pA.z_wse - pA.z_bed) * df;
        const px = sx(xv);
        const py = sz(zA);
        let ang = 0;
        if (pB && Math.abs(pB.x - pA.x) > 1e-9) {
          const zB = pB.z_bed + (pB.z_wse - pB.z_bed) * df;
          ang = Math.atan2(sz(zB) - py, sx(pB.x) - px);
        }
        drawStreamDash(oCtx, px, py, 13, ang);
      }
    }
    oCtx.stroke();
    oCtx.restore();
  });

  attachInteractiveHover(
    canvas,
    () => drawBackwaterProfile(canvas, rows, yn, yc, profileName),
    (hCtx, mx, my) => {
      if (mx < pad.left || mx > pad.left + plotW || my < pad.top || my > pad.top + plotH) return;
      const xHover = xMin + ((mx - pad.left) / plotW) * (xMax - xMin);
      const pt = interpSortedBy(list, "x", xHover, ["y", "z_bed", "z_wse", "V", "Fr"]);
      if (!pt) return;
      const yDepth = Number.isFinite(pt.y) ? pt.y : pt.z_wse - pt.z_bed;
      const px = sx(pt.x);
      const py = sz(pt.z_wse);

      drawCrosshair(hCtx, px, py, pad.left, pad.top, plotW, plotH, theme);
      drawHoverDot(hCtx, px, py, theme.waterStroke, theme);
      drawHoverDot(hCtx, px, sz(pt.z_bed), theme.wallStroke, theme, 3.5);
      drawHoverTooltip(
        hCtx,
        w,
        h,
        px,
        py,
        [
          { text: `x = ${fmt(pt.x, 2)} m`, color: theme.accent },
          { text: `y = ${fmt(yDepth, 3)} m`, color: theme.waterStroke },
          { text: `zWSE = ${fmt(pt.z_wse, 3)} m` },
          { text: `V = ${fmt(pt.V, 3)} m/s` },
          { text: `Fr = ${fmt(pt.Fr, 3)}` },
        ],
        theme
      );
    }
  );
  runHoverOverlay(canvas, ctx);
}

/**
 * 4B. Elementos Hidráulicos de Secciones Circulares (Q/Q₀, V/V₀, A/A₀, R/R₀ vs y/D).
 */
export function drawCircularElements(canvas, curvePts, currentYd = NaN) {
  const env = setupCanvas(canvas);
  if (!env) return;
  const { ctx, w, h, theme } = env;

  const pts = (Array.isArray(curvePts) ? curvePts : [])
    .map((pt) =>
      Array.isArray(pt)
        ? {
            yd: Number(pt[0]),
            q: Number(pt[1]),
            v: Number(pt[2]),
            a: Number(pt[3]),
            r: Number(pt[4]),
          }
        : {
            yd: Number(pt.yd ?? pt.yD ?? pt.y_d ?? pt.yOverD ?? pt.ratio),
            q: Number(pt.q ?? pt.qRatio ?? pt.Q ?? pt.q_q0 ?? pt.qQ0),
            v: Number(pt.v ?? pt.vRatio ?? pt.V ?? pt.v_v0 ?? pt.vV0),
            a: Number(pt.a ?? pt.aRatio ?? pt.A ?? pt.a_a0 ?? pt.aA0),
            r: Number(pt.r ?? pt.rRatio ?? pt.R ?? pt.r_r0 ?? pt.rR0),
          }
    )
    .filter((pt) => Number.isFinite(pt.yd) && pt.yd >= 0 && pt.yd <= 1.0001)
    .sort((a, b) => a.yd - b.yd);

  if (pts.length < 2) {
    drawEmptyState(ctx, w, h, theme, "Sin puntos suficientes para elementos hidráulicos circulares");
    return;
  }

  const pad = { left: 56, right: 24, top: 48, bottom: 42 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxRatio = 1.2;
  const sx = (val) => pad.left + (val / maxRatio) * plotW;
  const sy = (ydVal) => pad.top + plotH - ydVal * plotH;

  drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 5);

  ctx.save();
  ctx.strokeStyle = theme.muted;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(sx(1.0), pad.top);
  ctx.lineTo(sx(1.0), pad.top + plotH);
  ctx.stroke();
  ctx.restore();

  // Axes
  ctx.save();
  ctx.strokeStyle = theme.wallStroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.stroke();

  // Ticks
  ctx.fillStyle = theme.muted;
  ctx.font = `10.5px ${FONT_MONO}`;
  for (let i = 0; i <= 6; i++) {
    const xTick = i * 0.2;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(xTick.toFixed(1), sx(xTick), pad.top + plotH + 6);
  }
  for (let j = 0; j <= 5; j++) {
    const yTick = j * 0.2;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(yTick.toFixed(1), pad.left - 7, sy(yTick));
  }

  ctx.fillStyle = theme.text;
  ctx.font = `600 11.5px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("Relación adimensional (Q/Q₀, V/V₀, A/A₀, R/R₀)", pad.left + plotW / 2, h - 18);

  ctx.save();
  ctx.translate(15, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("Tirante relativo y/D", 0, 0);
  ctx.restore();
  ctx.restore();

  const curves = [
    { key: "q", label: "Q/Q₀", color: theme.accent, width: 2.5 },
    { key: "v", label: "V/V₀", color: theme.warn, width: 2.3 },
    { key: "a", label: "A/A₀", color: theme.success, width: 2.1 },
    { key: "r", label: "R/R₀", color: theme.danger, width: 2.1 },
  ];

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad.left, pad.top, plotW, plotH);
  ctx.clip();

  for (const c of curves) {
    ctx.strokeStyle = c.color;
    ctx.lineWidth = c.width;
    ctx.beginPath();
    let started = false;
    for (const pt of pts) {
      const val = pt[c.key];
      if (!Number.isFinite(val)) continue;
      const px = sx(val);
      const py = sy(pt.yd);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }

  const drawPeak = (xVal, ydVal, label, color, dyOffset) => {
    const px = sx(xVal);
    const py = sy(ydVal);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, pad.top + plotH);
    ctx.moveTo(pad.left, py);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = color;
    ctx.strokeStyle = theme.bg;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px, py, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawPill(
      ctx,
      label,
      px - 10,
      py + dyOffset,
      color,
      theme,
      "right",
      { minX: pad.left + 6, maxX: pad.left + plotW - 6, minY: pad.top + 10, maxY: pad.top + plotH - 10 },
      { bg: theme.surface, border: color, alpha: 0.9 }
    );
  };

  drawPeak(1.076, 0.938, "Q_máx (y/D=0.938, Q/Q₀=1.076)", theme.accent, -14);
  drawPeak(1.140, 0.813, "V_máx (y/D=0.813, V/V₀=1.140)", theme.warn, 14);

  const hasCurrentYd = Number.isFinite(currentYd) && currentYd > 0 && currentYd < 1;
  if (hasCurrentYd) {
    const cy = sy(currentYd);
    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, cy);
    ctx.lineTo(pad.left + plotW, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    const op = interpSortedBy(pts, "yd", currentYd, ["q", "v", "a", "r"]);
    if (op) {
      for (const c of curves) {
        if (Number.isFinite(op[c.key])) {
          drawHoverDot(ctx, sx(op[c.key]), cy, c.color, theme, 4);
        }
      }
    }

    drawPill(
      ctx,
      `Operación y/D = ${fmt(currentYd, 3)}`,
      pad.left + 8,
      cy < pad.top + 22 ? cy + 12 : cy - 10,
      theme.waterStroke,
      theme,
      "left",
      { minX: pad.left + 6, maxX: pad.left + plotW - 6, minY: pad.top + 10, maxY: pad.top + plotH - 10 }
    );
  }
  ctx.restore();

  const legend = curves.map((c) => ({ label: c.label, color: c.color, width: c.width }));
  if (hasCurrentYd) {
    legend.push({ label: `Actual y/D = ${fmt(currentYd, 3)}`, color: theme.waterStroke, dash: [6, 4] });
  }
  drawLegend(ctx, legend, w - pad.right, 8, theme, true, { maxWidth: w - pad.left - pad.right });

  attachInteractiveHover(
    canvas,
    () => drawCircularElements(canvas, curvePts, currentYd),
    (hCtx, mx, my) => {
      if (mx < pad.left || mx > pad.left + plotW || my < pad.top || my > pad.top + plotH) return;
      const ydHover = Math.max(0, Math.min(1, 1 - (my - pad.top) / plotH));
      const pt = interpSortedBy(pts, "yd", ydHover, ["q", "v", "a", "r"]);
      if (!pt) return;
      const py = sy(pt.yd);

      drawCrosshair(hCtx, null, py, pad.left, pad.top, plotW, plotH, theme, { vertical: false, horizontal: true });
      for (const c of curves) {
        if (Number.isFinite(pt[c.key])) {
          const dotX = sx(pt[c.key]);
          if (dotX >= pad.left && dotX <= pad.left + plotW) {
            drawHoverDot(hCtx, dotX, py, c.color, theme, 4.3);
          }
        }
      }
      drawHoverTooltip(
        hCtx,
        w,
        h,
        mx,
        py,
        [
          { text: `y/D = ${fmt(pt.yd, 3)}` },
          { text: `Q/Q₀ = ${fmt(pt.q, 3)}`, color: theme.accent },
          { text: `V/V₀ = ${fmt(pt.v, 3)}`, color: theme.warn },
          { text: `A/A₀ = ${fmt(pt.a, 3)}`, color: theme.success },
          { text: `R/R₀ = ${fmt(pt.r, 3)}`, color: theme.danger },
        ],
        theme
      );
    }
  );
  runHoverOverlay(canvas, ctx);
}

/**
 * 5. Esquemas de estructuras hidráulicas:
 *    'orifice', 'gate', 'weir', 'parshall', 'lateral_weir', 'transition'.
 */
export function drawStructure(canvas, kind, data = {}) {
  const env = setupCanvas(canvas);
  if (!env) return;
  const { ctx, w, h, theme } = env;

  const k = String(kind || "").toLowerCase();
  const pad = { left: k === "lateral_weir" ? 58 : 40, right: 30, top: 48, bottom: 38 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  if (k === "orifice") {
    const a = Math.max(Number(data.a ?? data.d ?? 0.35), 0.08);
    const hasH1H2 = isPos(Number(data.H1 ?? data.h1)) && isPos(Number(data.H2 ?? data.h2 ?? data.hSub));
    const hSubInput = Number(data.H2 ?? data.h2 ?? data.hSub ?? 0);
    const submerged = Boolean(data.submerged || (isPos(hSubInput) && hSubInput > 0));

    let h1Val;
    let h2Val;
    let dHVal;
    if (submerged) {
      if (hasH1H2) {
        h1Val = Math.max(Number(data.H1 ?? data.h1), 0.2);
        h2Val = Math.max(hSubInput, 0.05);
        dHVal = Math.max(0, h1Val - h2Val);
      } else {
        dHVal = Math.max(Number(data.H ?? data.head ?? 2), 0.1);
        h2Val = Math.max(hSubInput, 0.05);
        h1Val = dHVal + h2Val;
      }
    } else {
      h1Val = Math.max(Number(data.H1 ?? data.h1 ?? data.H ?? data.head ?? 2), 0.2);
      h2Val = 0;
      dHVal = h1Val;
    }

    const maxH = Math.max(h1Val + a * 1.6, 1);
    const baseY = pad.top + plotH;
    const sy = (v) => baseY - (v / (maxH * 1.18)) * plotH;
    const wallX = pad.left + plotW * 0.38;
    const xEnd = pad.left + plotW;
    const oriBot = a * 0.5;
    const oriTop = oriBot + a;
    const oriMid = oriBot + a / 2;
    const wseY = sy(oriMid + h1Val);
    const tailY = submerged ? sy(oriMid + h2Val) : baseY;

    // Upstream reservoir water
    ctx.fillStyle = drawWaterGrad(ctx, wseY, baseY, theme);
    ctx.fillRect(pad.left, wseY, wallX - pad.left, baseY - wseY);
    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad.left, wseY);
    ctx.lineTo(wallX - 6, wseY);
    ctx.stroke();

    const traceFreeJet = (c) => {
      c.beginPath();
      c.moveTo(wallX + 6, sy(oriTop));
      c.quadraticCurveTo(wallX + plotW * 0.28, sy(oriTop * 0.9), wallX + plotW * 0.55, baseY);
      c.lineTo(wallX + plotW * 0.44, baseY);
      c.quadraticCurveTo(wallX + plotW * 0.22, sy(oriBot * 0.92), wallX + 6, sy(oriBot));
      c.closePath();
    };

    // Downstream jet or submerged tailwater
    if (submerged) {
      ctx.fillStyle = drawWaterGrad(ctx, tailY, baseY, theme);
      ctx.fillRect(wallX + 6, tailY, xEnd - (wallX + 6), baseY - tailY);
      ctx.strokeStyle = theme.waterStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wallX + 6, tailY);
      ctx.lineTo(xEnd, tailY);
      ctx.stroke();
    } else {
      ctx.save();
      traceFreeJet(ctx);
      ctx.fillStyle = theme.water;
      ctx.fill();
      ctx.strokeStyle = theme.waterStroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    // Reservoir wall with opening
    ctx.fillStyle = theme.wall;
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2;
    ctx.fillRect(wallX - 6, pad.top, 12, sy(oriTop) - pad.top);
    ctx.strokeRect(wallX - 6, pad.top, 12, sy(oriTop) - pad.top);
    ctx.fillRect(wallX - 6, sy(oriBot), 12, baseY - sy(oriBot));
    ctx.strokeRect(wallX - 6, sy(oriBot), 12, baseY - sy(oriBot));

    // Floor
    ctx.beginPath();
    ctx.moveTo(pad.left, baseY);
    ctx.lineTo(xEnd, baseY);
    ctx.stroke();

    // Orifice centerline guide
    ctx.save();
    ctx.strokeStyle = theme.muted;
    ctx.globalAlpha = 0.45;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left + 8, sy(oriMid));
    ctx.lineTo(xEnd - 8, sy(oriMid));
    ctx.stroke();
    ctx.restore();

    const upBounds = { minX: pad.left + 8, maxX: wallX - 10, minY: pad.top + 8, maxY: baseY - 8 };
    const dnBounds = { minX: wallX + 10, maxX: xEnd - 8, minY: pad.top + 8, maxY: baseY - 8 };

    if (submerged) {
      // Upstream H1 inside tank away from left border
      const xH1 = pad.left + (wallX - pad.left) * 0.28;
      drawDimLine(ctx, xH1, wseY, xH1, sy(oriMid), null, theme.accent, theme, 0);
      drawPill(ctx, `H₁ = ${fmt(h1Val, 2)} m`, xH1 + 8, (wseY + sy(oriMid)) / 2, theme.accent, theme, "left", upBounds);

      // Extension of H1 level into downstream zone to show ΔH = H1 - H2 clearly
      const xDelta = wallX + (xEnd - wallX) * 0.34;
      ctx.save();
      ctx.strokeStyle = theme.danger;
      ctx.globalAlpha = 0.65;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(wallX + 6, wseY);
      ctx.lineTo(xDelta + 16, wseY);
      ctx.stroke();
      ctx.restore();

      if (tailY - wseY >= 10) {
        drawDimLine(ctx, xDelta, wseY, xDelta, tailY, null, theme.danger, theme, 0);
        drawPill(ctx, `ΔH = ${fmt(dHVal, 2)} m`, xDelta + 8, (wseY + tailY) / 2, theme.danger, theme, "left", dnBounds);
      } else {
        drawPill(ctx, `ΔH = H₁−H₂ = ${fmt(dHVal, 2)} m`, xDelta, wseY - 12, theme.danger, theme, "left", dnBounds);
      }

      // Downstream H2
      const xH2 = wallX + (xEnd - wallX) * 0.78;
      drawDimLine(ctx, xH2, tailY, xH2, sy(oriMid), null, theme.waterStroke, theme, 0);
      drawPill(ctx, `H₂ = ${fmt(h2Val, 2)} m`, xH2 - 8, (tailY + sy(oriMid)) / 2, theme.waterStroke, theme, "right", dnBounds);
    } else {
      const xH = pad.left + (wallX - pad.left) * 0.28;
      drawDimLine(ctx, xH, wseY, xH, sy(oriMid), null, theme.accent, theme, 0);
      drawPill(ctx, `H = ${fmt(h1Val, 2)} m`, xH + 8, (wseY + sy(oriMid)) / 2, theme.accent, theme, "left", upBounds);
    }

    drawLegend(
      ctx,
      [{ label: submerged ? "Orificio sumergido" : "Orificio descarga libre", color: theme.waterStroke }],
      xEnd,
      8,
      theme,
      true
    );

    registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
      const midY = sy(oriMid);
      const streakCol = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.75)";
      oCtx.save();
      oCtx.strokeStyle = streakCol;
      oCtx.lineWidth = 1.75;
      oCtx.lineCap = "round";

      // Upstream slow approach dashes clipped strictly inside upstream tank (x <= wallX - 8)
      oCtx.save();
      oCtx.beginPath();
      oCtx.rect(pad.left + 4, wseY + 2, Math.max(4, wallX - pad.left - 12), Math.max(4, baseY - wseY - 4));
      oCtx.clip();
      oCtx.beginPath();
      const upW = Math.max(16, wallX - pad.left - 20);
      for (let i = 0; i < 3; i++) {
        const frac = ((i / 3) + tSec * 0.22) % 1;
        drawStreamDash(oCtx, pad.left + 8 + frac * upW, midY, 11, 0);
      }
      oCtx.stroke();
      oCtx.restore();

      // Downstream jet dashes clipped strictly x >= wallX + 6 and inside water
      if (submerged) {
        oCtx.save();
        oCtx.beginPath();
        oCtx.rect(wallX + 6, tailY + 2, Math.max(4, xEnd - wallX - 10), Math.max(4, baseY - tailY - 4));
        oCtx.clip();
        oCtx.beginPath();
        const jetW = Math.max(24, xEnd - wallX - 18);
        for (let i = 0; i < 6; i++) {
          const frac = ((i / 6) + tSec * 0.72) % 1;
          const jx = wallX + 10 + frac * jetW;
          const jy = midY + (i % 2 === 0 ? -2.5 : 2.5);
          drawStreamDash(oCtx, jx, jy, 12, 0);
        }
        oCtx.stroke();
        oCtx.restore();
      } else {
        oCtx.save();
        traceFreeJet(oCtx);
        oCtx.clip();
        oCtx.beginPath();
        oCtx.rect(wallX + 6, pad.top, Math.max(4, xEnd - wallX - 6), Math.max(4, baseY - pad.top));
        oCtx.clip();
        oCtx.beginPath();
        const p0x = wallX + 6;
        const p0y = midY;
        const p1x = wallX + plotW * 0.25;
        const p1y = sy(oriMid * 0.91);
        const p2x = wallX + plotW * 0.495;
        const p2y = baseY - 3;
        for (let i = 0; i < 6; i++) {
          const t = ((i / 6) + tSec * 0.85) % 1;
          const mt = 1 - t;
          const jx = mt * mt * p0x + 2 * mt * t * p1x + t * t * p2x;
          const jy = mt * mt * p0y + 2 * mt * t * p1y + t * t * p2y;
          const dx = 2 * mt * (p1x - p0x) + 2 * t * (p2x - p1x);
          const dy = 2 * mt * (p1y - p0y) + 2 * t * (p2y - p1y);
          drawStreamDash(oCtx, jx, jy, 12, Math.atan2(dy, dx));
        }
        oCtx.stroke();
        oCtx.restore();
      }
      oCtx.restore();
    });
    return;
  }

  if (k === "gate") {
    const y1 = Math.max(Number(data.y1 ?? 2.2), 0.3);
    const a = Math.max(Number(data.a ?? 0.45), 0.08);
    const yTail = Number(data.yTail ?? data.y_tail ?? data.yCola ?? 0.8);
    const y2 = Number(data.y2 ?? yTail);
    const Cc = Number(data.Cc ?? 0.61);
    const yVc = a * (isPos(Cc) ? Cc : 0.61);
    const submerged = Boolean(data.isSubmerged ?? data.submerged);

    const maxH = Math.max(y1, yTail, y2, a) * 1.2;
    const baseY = pad.top + plotH;
    const sy = (v) => baseY - (v / maxH) * plotH;

    const x0 = pad.left;
    const xGate = pad.left + plotW * 0.36;
    const xVc = xGate + plotW * 0.08;
    const xEnd = pad.left + plotW;
    const xJump = xVc + plotW * 0.22;
    const downTailY = isPos(yTail) ? yTail : y2;

    const traceDownstreamSurface = (c, moveFirst = false) => {
      if (submerged) {
        const yD = Math.max(yTail, yVc);
        if (moveFirst) c.moveTo(xGate + 5, sy(yD * 0.92));
        else c.lineTo(xGate + 5, sy(yD * 0.92));
        c.quadraticCurveTo(xGate + plotW * 0.25, sy(yD * 1.03), xEnd, sy(yTail));
      } else {
        if (moveFirst) c.moveTo(xGate + 5, sy(a));
        else c.lineTo(xGate + 5, sy(a));
        c.quadraticCurveTo(xVc, sy(yVc), xVc + 14, sy(yVc));
        c.bezierCurveTo(xVc + 36, sy((yVc + y2) * 0.55), xJump - 24, sy(y2), xJump, sy(y2));
        c.lineTo(xEnd, sy(downTailY));
      }
    };

    const traceCombinedWater = (c) => {
      c.beginPath();
      c.moveTo(x0, baseY);
      c.lineTo(x0, sy(y1));
      c.lineTo(xGate - 5, sy(y1));
      c.lineTo(xGate - 5, sy(a));
      c.lineTo(xGate + 5, sy(a));
      traceDownstreamSurface(c, false);
      c.lineTo(xEnd, baseY);
      c.closePath();
    };

    // Upstream water
    ctx.fillStyle = drawWaterGrad(ctx, sy(y1), baseY, theme);
    ctx.fillRect(x0, sy(y1), xGate - 5 - x0, baseY - sy(y1));

    // Under-gate + Downstream profile
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xGate - 5, baseY);
    ctx.lineTo(xGate - 5, sy(a));
    ctx.lineTo(xGate + 5, sy(a));
    traceDownstreamSurface(ctx, false);
    ctx.lineTo(xEnd, baseY);
    ctx.closePath();
    ctx.fillStyle = drawWaterGrad(ctx, sy(Math.max(yTail, y2, a)), baseY, theme);
    ctx.fill();

    // Cyan water-surface stroke across upstream AND entire downstream tailwater/jump surface
    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, sy(y1));
    ctx.lineTo(xGate - 5, sy(y1));
    ctx.stroke();

    ctx.beginPath();
    traceDownstreamSurface(ctx, true);
    ctx.stroke();
    ctx.restore();

    // Gate leaf
    ctx.fillStyle = theme.wall;
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.2;
    ctx.fillRect(xGate - 5, pad.top, 10, sy(a) - pad.top);
    ctx.strokeRect(xGate - 5, pad.top, 10, sy(a) - pad.top);

    // Bed
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, baseY);
    ctx.lineTo(xEnd, baseY);
    ctx.stroke();

    const bounds = { minX: pad.left + 8, maxX: w - pad.right - 6, minY: pad.top + 8, maxY: baseY - 8 };

    drawDimLine(ctx, x0 + 20, sy(y1), x0 + 20, baseY, null, theme.text, theme, 0);
    drawPill(ctx, `y₁ = ${fmt(y1)} m`, x0 + 28, (sy(y1) + baseY) / 2, theme.text, theme, "left", bounds);

    // a = ... cleanly to the LEFT of the gate plate (gateX - 10, textAlign "right")
    drawDimLine(ctx, xGate - 14, sy(a), xGate - 14, baseY, null, theme.warn, theme, 0);
    drawPill(
      ctx,
      `a = ${fmt(a)} m`,
      xGate - 10,
      Math.min(baseY - 12, sy(a) - 10),
      theme.warn,
      theme,
      "right",
      { minX: x0 + 8, maxX: xGate - 10, minY: pad.top + 8, maxY: baseY - 8 },
      { border: theme.border }
    );

    if (isPos(yTail)) {
      drawDimLine(ctx, xEnd - 16, sy(yTail), xEnd - 16, baseY, null, theme.accent, theme, 0);
      drawPill(
        ctx,
        `y_cola = ${fmt(yTail)} m`,
        xEnd - 24,
        Math.min(baseY - 12, sy(yTail) - 12),
        theme.accent,
        theme,
        "right",
        bounds
      );
    }

    drawLegend(
      ctx,
      [{ label: submerged ? "Compuerta ahogada" : "Compuerta descarga libre", color: submerged ? theme.warn : theme.success }],
      xEnd,
      8,
      theme,
      true
    );

    registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
      oCtx.save();
      traceCombinedWater(oCtx);
      oCtx.clip();
      oCtx.beginPath();
      oCtx.rect(x0 + 4, pad.top, Math.max(4, xEnd - x0 - 8), Math.max(4, baseY - pad.top - 2));
      oCtx.clip();

      oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.75)";
      oCtx.lineCap = "round";

      // Upstream approach streaks
      oCtx.lineWidth = 1.5;
      oCtx.beginPath();
      const upSpan = Math.max(16, xGate - x0 - 20);
      for (let i = 0; i < 3; i++) {
        const frac = ((i / 3) + tSec * 0.24) % 1;
        drawStreamDash(oCtx, x0 + 8 + frac * upSpan, sy(y1 * 0.55), 11, 0);
      }
      oCtx.stroke();

      // Fast streaks passing under gate opening toward vena contracta
      oCtx.lineWidth = 1.8;
      oCtx.beginPath();
      const jetStart = xGate - 8;
      const jetSpan = Math.max(20, plotW * 0.22);
      const yJet = sy(Math.min(a * 0.48, yVc * 0.72));
      for (let i = 0; i < 5; i++) {
        const frac = ((i / 5) + tSec * 1.05) % 1;
        drawStreamDash(oCtx, jetStart + frac * jetSpan, yJet + (i % 2 === 0 ? -2 : 2), 13, 0);
      }
      oCtx.stroke();

      // Simple rotating roller arcs when submerged
      if (submerged) {
        oCtx.lineWidth = 1.5;
        const yD = Math.max(yTail, yVc);
        const rot = tSec * 3.1;
        for (let i = 0; i < 2; i++) {
          const rx = xGate + plotW * (0.12 + i * 0.10);
          const ry = sy(Math.min(yD * 0.65, a + (yD - a) * 0.52));
          const r = Math.min(8 + i * 2, Math.max(4, (baseY - sy(yD)) * 0.25));
          const a0 = rot + i * 1.5;
          oCtx.beginPath();
          oCtx.arc(rx, ry, r, a0, a0 + 1.15 * Math.PI);
          oCtx.stroke();
        }
      }

      // Downstream tailwater streaks
      oCtx.lineWidth = 1.5;
      oCtx.beginPath();
      const tailStart = xVc + plotW * 0.20;
      const tailSpan = Math.max(18, xEnd - tailStart - 10);
      const yDown = sy(downTailY * 0.55);
      for (let i = 0; i < 4; i++) {
        const frac = ((i / 4) + tSec * 0.36) % 1;
        drawStreamDash(oCtx, tailStart + frac * tailSpan, yDown, 12, 0);
      }
      oCtx.stroke();
      oCtx.restore();
    });
    return;
  }

  if (k === "weir" || k === "parshall") {
    const isParshall = k === "parshall" || String(data.weirType || "").toLowerCase() === "parshall";
    if (isParshall) {
      const W = Number(data.W ?? data.b ?? 0.61);
      const Ha = Number(data.Ha ?? data.H ?? 0.35);
      const cy = pad.top + plotH * 0.54;
      const x0 = pad.left + 20;
      const x1 = pad.left + plotW * 0.38;
      const x2 = pad.left + plotW * 0.60;
      const x3 = pad.left + plotW - 20;
      const halfIn = plotH * 0.33;
      const halfThroat = Math.max(20, halfIn * 0.44);
      const halfOut = halfIn * 0.78;

      const traceParshallPoly = (c) => {
        c.beginPath();
        c.moveTo(x0, cy - halfIn);
        c.lineTo(x1, cy - halfThroat);
        c.lineTo(x2, cy - halfThroat);
        c.lineTo(x3, cy - halfOut);
        c.lineTo(x3, cy + halfOut);
        c.lineTo(x2, cy + halfThroat);
        c.lineTo(x1, cy + halfThroat);
        c.lineTo(x0, cy + halfIn);
        c.closePath();
      };

      ctx.save();
      traceParshallPoly(ctx);
      ctx.fillStyle = theme.water;
      ctx.fill();
      ctx.strokeStyle = theme.wallStroke;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Section boundary guide ticks
      ctx.strokeStyle = theme.muted;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x1, cy - halfIn - 8);
      ctx.lineTo(x1, cy + halfIn + 4);
      ctx.moveTo(x2, cy - halfIn - 8);
      ctx.lineTo(x2, cy + halfIn + 4);
      ctx.stroke();
      ctx.restore();

      // Section labels clearly placed above channel walls
      ctx.save();
      ctx.fillStyle = theme.muted;
      ctx.font = `600 10.5px ${FONT_SANS}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      const lblY = Math.max(pad.top + 12, cy - halfIn - 6);
      ctx.fillText("Convergente", (x0 + x1) / 2, lblY);
      ctx.fillText("Garganta", (x1 + x2) / 2, lblY);
      ctx.fillText("Divergente", (x2 + x3) / 2, lblY);
      ctx.restore();

      // Ha gauge marker at 2/3 converging length
      const xHa = x0 + (x1 - x0) * 0.67;
      const yHa = cy - (halfIn + (halfThroat - halfIn) * 0.67) + 8;
      ctx.save();
      ctx.fillStyle = theme.warn;
      ctx.beginPath();
      ctx.arc(xHa, yHa, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawPill(ctx, `Ha = ${fmt(Ha, 3)} m`, xHa, cy + halfIn - 2, theme.warn, theme, "center", {
        minX: pad.left + 6,
        maxX: w - pad.right - 6,
      });

      // W = ... cleanly below the bottom throat wall so centerline dashes never touch it
      drawDimLine(ctx, (x1 + x2) / 2, cy - halfThroat, (x1 + x2) / 2, cy + halfThroat, null, theme.accent, theme, 0);
      drawPill(
        ctx,
        `W = ${fmt(W, 3)} m`,
        (x1 + x2) / 2,
        cy + halfThroat + 14,
        theme.accent,
        theme,
        "center",
        { minX: pad.left + 6, maxX: w - pad.right - 6 }
      );

      drawLegend(ctx, [{ label: `Aforador Parshall (Ha = ${fmt(Ha, 3)} m)`, color: theme.waterStroke }], w - pad.right, 8, theme, true);

      registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
        oCtx.save();
        traceParshallPoly(oCtx);
        oCtx.clip();

        oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.74)";
        oCtx.lineWidth = 1.65;
        oCtx.lineCap = "round";
        oCtx.beginPath();
        const totalSpan = x3 - x0;
        const halfAtX = (px) => {
          if (px <= x1) {
            const t = (px - x0) / Math.max(1, x1 - x0);
            return halfIn + (halfThroat - halfIn) * t;
          }
          if (px <= x2) return halfThroat;
          const t = (px - x2) / Math.max(1, x3 - x2);
          return halfThroat + (halfOut - halfThroat) * t;
        };
        const lanes = [-0.46, 0, 0.46];
        for (let lIdx = 0; lIdx < lanes.length; lIdx++) {
          const lane = lanes[lIdx];
          for (let i = 0; i < 4; i++) {
            const frac = ((i / 4) + lIdx * 0.08 + tSec * 0.52) % 1;
            const px = x0 + 8 + frac * Math.max(10, totalSpan - 16);
            const hwA = halfAtX(px);
            const hwB = halfAtX(Math.min(x3, px + 6));
            const pyA = cy + lane * hwA;
            const pyB = cy + lane * hwB;
            const ang = Math.atan2(pyB - pyA, 6);
            drawStreamDash(oCtx, px, pyA, 12, ang);
          }
        }
        oCtx.stroke();
        oCtx.restore();
      });
      return;
    }

    // Standard control weir with smooth drawdown curve approaching crest
    const P = Math.max(Number(data.P ?? data.p ?? 0.6), 0.1);
    const H = Math.max(Number(data.H ?? 0.35), 0.05);
    const maxH = (P + H) * 1.25;
    const baseY = pad.top + plotH;
    const sy = (v) => baseY - (v / maxH) * plotH;
    const xWeir = pad.left + plotW * 0.52;
    const xDrawStart = Math.max(pad.left + 16, xWeir - 45);
    const yCrestSurf = sy(P + H * 0.85);

    const traceWeirWater = (c) => {
      c.beginPath();
      c.moveTo(pad.left, baseY);
      c.lineTo(pad.left, sy(P + H));
      c.lineTo(xDrawStart, sy(P + H));
      c.quadraticCurveTo(xDrawStart + (xWeir - xDrawStart) * 0.56, sy(P + H), xWeir, yCrestSurf);
      c.quadraticCurveTo(xWeir + plotW * 0.15, sy(P + H * 0.60), xWeir + plotW * 0.27, baseY);
      c.lineTo(xWeir + plotW * 0.16, baseY);
      c.quadraticCurveTo(xWeir + plotW * 0.08, sy(P * 0.88), xWeir + 7, sy(P));
      c.lineTo(xWeir + 7, baseY);
      c.closePath();
    };

    // Seamless water fill (upstream + drawdown + falling nappe)
    ctx.save();
    traceWeirWater(ctx);
    ctx.fillStyle = drawWaterGrad(ctx, sy(P + H), baseY, theme);
    ctx.fill();

    // Smooth upper water surface stroke
    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, sy(P + H));
    ctx.lineTo(xDrawStart, sy(P + H));
    ctx.quadraticCurveTo(xDrawStart + (xWeir - xDrawStart) * 0.56, sy(P + H), xWeir, yCrestSurf);
    ctx.quadraticCurveTo(xWeir + plotW * 0.15, sy(P + H * 0.60), xWeir + plotW * 0.27, baseY);
    ctx.stroke();

    // Lower nappe underside stroke
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(xWeir + 7, sy(P));
    ctx.quadraticCurveTo(xWeir + plotW * 0.08, sy(P * 0.88), xWeir + plotW * 0.16, baseY);
    ctx.stroke();
    ctx.restore();

    // Weir wall
    ctx.fillStyle = theme.wall;
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.2;
    ctx.fillRect(xWeir - 7, sy(P), 14, baseY - sy(P));
    ctx.strokeRect(xWeir - 7, sy(P), 14, baseY - sy(P));
    ctx.beginPath();
    ctx.moveTo(pad.left, baseY);
    ctx.lineTo(pad.left + plotW, baseY);
    ctx.stroke();

    // Crest elevation reference line for H
    const xH = Math.max(pad.left + 16, xWeir - 68);
    ctx.save();
    ctx.strokeStyle = theme.muted;
    ctx.globalAlpha = 0.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xH - 6, sy(P));
    ctx.lineTo(xWeir - 7, sy(P));
    ctx.stroke();
    ctx.restore();

    const bounds = { minX: pad.left + 6, maxX: w - pad.right - 6, minY: pad.top + 8, maxY: baseY - 8 };
    drawDimLine(ctx, xH, sy(P + H), xH, sy(P), null, theme.accent, theme, 0);
    drawPill(ctx, `H = ${fmt(H, 3)} m`, xH + 8, (sy(P + H) + sy(P)) / 2, theme.accent, theme, "left", bounds);

    const xP = xWeir - 18;
    drawDimLine(ctx, xP, sy(P), xP, baseY, null, theme.muted, theme, 0);
    drawPill(ctx, `P = ${fmt(P, 2)} m`, xP - 6, (sy(P) + baseY) / 2, theme.muted, theme, "right", bounds);

    drawLegend(ctx, [{ label: "Vertedero de control", color: theme.waterStroke }], w - pad.right, 8, theme, true);

    registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
      oCtx.save();
      traceWeirWater(oCtx);
      oCtx.clip();

      oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.74)";
      oCtx.lineWidth = 1.7;
      oCtx.lineCap = "round";
      oCtx.beginPath();

      // Approach streaks upstream (staying left of weir plate)
      const upW = Math.max(20, xWeir - 12 - pad.left);
      const yApp = sy(P + H * 0.45);
      for (let i = 0; i < 4; i++) {
        const frac = ((i / 4) + tSec * 0.28) % 1;
        drawStreamDash(oCtx, pad.left + 8 + frac * upW, yApp + (i % 2 === 0 ? 0 : 8), 11, 0);
      }

      // Falling nappe streaks
      const n0x = xWeir;
      const n0y = sy(P + H * 0.44);
      const n1x = xWeir + plotW * 0.115;
      const n1y = sy(P * 0.88 + H * 0.30);
      const n2x = xWeir + plotW * 0.215;
      const n2y = baseY - 4;
      for (let i = 0; i < 5; i++) {
        const t = ((i / 5) + tSec * 0.78) % 1;
        const mt = 1 - t;
        const nx = mt * mt * n0x + 2 * mt * t * n1x + t * t * n2x;
        const ny = mt * mt * n0y + 2 * mt * t * n1y + t * t * n2y;
        const dx = 2 * mt * (n1x - n0x) + 2 * t * (n2x - n1x);
        const dy = 2 * mt * (n1y - n0y) + 2 * t * (n2y - n1y);
        drawStreamDash(oCtx, nx, ny, 11, Math.atan2(dy, dx));
      }
      oCtx.stroke();
      oCtx.restore();
    });
    return;
  }

  if (k === "lateral_weir") {
    const L = Math.max(Number(data.L ?? 10), 1);
    const pCrest = Math.max(Number(data.p_crest ?? data.pCrest ?? data.P ?? 0.6), 0.1);
    const y1 = Math.max(Number(data.y1 ?? pCrest + 0.35), pCrest + 0.05);
    const y2 = Math.max(Number(data.y2 ?? pCrest + 0.2), pCrest + 0.02);
    const profile = Array.isArray(data.profile) && data.profile.length >= 2
      ? data.profile
          .map((pt) => ({
            x: Number(pt.x),
            y: Number(pt.y),
            Q: Number(pt.qChannel ?? pt.Q ?? pt.q ?? NaN),
          }))
          .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y))
          .sort((a, b) => a.x - b.x)
      : [
          { x: 0, y: y1, Q: Number(data.Q1 ?? data.q1 ?? NaN) },
          { x: L * 0.5, y: (y1 + y2) / 2, Q: NaN },
          { x: L, y: y2, Q: Number(data.Q2 ?? data.q2 ?? NaN) },
        ];

    const maxY = Math.max(pCrest, ...profile.map((p) => p.y)) * 1.25;
    const baseY = pad.top + plotH;
    const sx = (xVal) => pad.left + (xVal / L) * plotW;
    const sy = (yVal) => baseY - (yVal / maxY) * plotH;

    const traceWaterPoly = (c) => {
      c.beginPath();
      c.moveTo(sx(profile[0].x), sy(profile[0].y));
      for (let i = 1; i < profile.length; i++) c.lineTo(sx(profile[i].x), sy(profile[i].y));
      c.lineTo(sx(L), baseY);
      c.lineTo(sx(0), baseY);
      c.closePath();
    };

    drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 4);

    // Water fill
    ctx.save();
    traceWaterPoly(ctx);
    ctx.fillStyle = drawWaterGrad(ctx, sy(Math.max(y1, y2)), baseY, theme);
    ctx.fill();

    // Crest wall
    ctx.fillStyle = theme.earth;
    ctx.fillRect(pad.left, sy(pCrest), plotW, baseY - sy(pCrest));
    ctx.strokeStyle = theme.warn;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, sy(pCrest));
    ctx.lineTo(pad.left + plotW, sy(pCrest));
    ctx.stroke();
    ctx.setLineDash([]);

    // Spilling curve y(x)
    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx(profile[0].x), sy(profile[0].y));
    for (let i = 1; i < profile.length; i++) ctx.lineTo(sx(profile[i].x), sy(profile[i].y));
    ctx.stroke();

    // Bed
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, baseY);
    ctx.lineTo(pad.left + plotW, baseY);
    ctx.stroke();
    ctx.restore();

    const bounds = { minX: 6, maxX: w - pad.right - 6, minY: pad.top + 8, maxY: baseY - 8 };
    drawDimLine(ctx, pad.left + 12, sy(pCrest), pad.left + 12, baseY, null, theme.warn, theme, 0);
    drawPill(ctx, `P = ${fmt(pCrest)} m`, pad.left + 20, (sy(pCrest) + baseY) / 2, theme.warn, theme, "left", bounds);
    drawDimLine(ctx, pad.left, baseY + 20, pad.left + plotW, baseY + 20, `L = ${fmt(L)} m`, theme.accent, theme, 12);

    drawLegend(
      ctx,
      [
        { label: "Perfil lámina y(x)", color: theme.waterStroke, width: 2.5 },
        { label: "Cresta vertedero lateral", color: theme.warn, dash: [7, 4] },
      ],
      w - pad.right,
      8,
      theme,
      true
    );

    registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
      oCtx.save();
      traceWaterPoly(oCtx);
      oCtx.clip();

      oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.74)";
      oCtx.lineWidth = 1.65;
      oCtx.lineCap = "round";

      // Horizontal main-channel dashes strictly below WSE
      oCtx.beginPath();
      for (let i = 0; i < 6; i++) {
        const frac = ((i / 6) + tSec * 0.34) % 1;
        const xv = 0.03 * L + frac * (0.94 * L);
        const pt = interpSortedBy(profile, "x", xv, ["y"]);
        if (!pt) continue;
        drawStreamDash(oCtx, sx(xv), sy(pt.y * 0.45), 12, 0);
      }
      oCtx.stroke();

      // Smooth parabolic downward overflow arcs starting cleanly at the weir crest surface
      const crestPx = sy(pCrest);
      const dropH = Math.max(12, Math.min(34, (baseY - crestPx) * 0.55));
      for (let i = 0; i < 4; i++) {
        const xFrac = 0.16 + i * 0.22;
        const xv = xFrac * L;
        const pt = interpSortedBy(profile, "x", xv, ["y"]);
        if (!pt || pt.y <= pCrest) continue;
        const xStart = sx(xv);
        const yStart = crestPx;
        const p1x = xStart + 10;
        const p1y = crestPx + dropH * 0.25;
        const p2x = Math.min(pad.left + plotW - 6, xStart + 20);
        const p2y = Math.min(baseY - 4, crestPx + dropH);

        const spillT = (tSec * 0.65 + i * 0.23) % 1;
        const mt = 1 - spillT;
        const px = mt * mt * xStart + 2 * mt * spillT * p1x + spillT * spillT * p2x;
        const py = mt * mt * yStart + 2 * mt * spillT * p1y + spillT * spillT * p2y;
        const dx = 2 * mt * (p1x - xStart) + 2 * spillT * (p2x - p1x);
        const dy = 2 * mt * (p1y - yStart) + 2 * spillT * (p2y - p1y);
        oCtx.beginPath();
        drawStreamDash(oCtx, px, py, 9, Math.atan2(dy, dx));
        oCtx.stroke();
      }
      oCtx.restore();
    });

    attachInteractiveHover(
      canvas,
      () => drawStructure(canvas, kind, data),
      (hCtx, mx, my) => {
        if (mx < pad.left || mx > pad.left + plotW || my < pad.top || my > pad.top + plotH) return;
        const xHover = ((mx - pad.left) / plotW) * L;
        const pt = interpSortedBy(profile, "x", xHover, ["y", "Q"]);
        if (!pt) return;
        const px = sx(pt.x);
        const py = sy(pt.y);

        drawCrosshair(hCtx, px, py, pad.left, pad.top, plotW, plotH, theme);
        drawHoverDot(hCtx, px, py, theme.waterStroke, theme);
        const lines = [
          { text: `x = ${fmt(pt.x, 2)} m`, color: theme.accent },
          { text: `y = ${fmt(pt.y, 3)} m`, color: theme.waterStroke },
        ];
        if (Number.isFinite(pt.Q)) {
          lines.push({ text: `Q = ${fmt(pt.Q, 3)} m³/s`, color: theme.success });
        }
        drawHoverTooltip(hCtx, w, h, px, py, lines, theme);
      }
    );
    runHoverOverlay(canvas, ctx);
    return;
  }

  if (k === "transition") {
    const L = Math.max(Number(data.L ?? 6), 0.5);
    const b1 = Math.max(Number(data.b1 ?? 2.0), 0.2);
    const b2 = Math.max(Number(data.b2 ?? 1.2), 0.2);
    const T1 = Math.max(Number(data.T1 ?? b1 + 1.4), b1);
    const T2 = Math.max(Number(data.T2 ?? b2 + 0.4), b2);
    const y1 = Math.max(Number(data.y1 ?? 1.2), 0.1);
    const y2 = Math.max(Number(data.y2 ?? 1.05), 0.1);

    const stations = (Array.isArray(data.stations) && data.stations.length >= 2
      ? data.stations.map((s) => {
          const x = Number(s.x);
          const b = Number(s.b);
          const T = Number(s.T ?? s.topWidth ?? s.b);
          const y = Number(s.y ?? y1);
          const zBed = Number(s.zBed ?? s.z_bed ?? 0);
          const zWse = Number(s.zWse ?? s.z_wse ?? (zBed + y));
          return { x, b, T, y, zBed, zWse };
        })
      : Array.from({ length: 17 }, (_, i) => {
          const t = i / 16;
          const s = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
          const y = y1 + (y2 - y1) * s;
          return {
            x: t * L,
            b: b1 + (b2 - b1) * s,
            T: T1 + (T2 - T1) * s,
            y,
            zBed: 0,
            zWse: y,
          };
        })
    ).sort((a, b) => a.x - b.x);

    const planTop = pad.top + 2;
    const planH = plotH * 0.44;
    const profTop = planTop + planH + 22;
    const profH = plotH - planH - 24;

    const sx = (xv) => pad.left + (xv / L) * plotW;

    // Header band: PLANTA title + T(x)/b(x) legend
    const plantaTitle = `PLANTA: T₁=${fmt(T1)}m → T₂=${fmt(T2)}m (b: ${fmt(b1)}→${fmt(b2)}m)`;
    const titleW = drawHeaderBadge(ctx, plantaTitle, pad.left, 8, theme, theme.text);
    drawLegend(
      ctx,
      [
        { label: "Espejo T(x)", color: theme.accent, width: 2 },
        { label: "Solera b(x)", color: theme.wallStroke, dash: [5, 4], width: 1.5 },
      ],
      w - pad.right,
      8,
      theme,
      true,
      { minX: pad.left + titleW + 8, maxWidth: w - pad.right - (pad.left + titleW + 8) }
    );

    // 1) Plan view (Planta)
    const maxW = Math.max(T1, T2, b1, b2, ...stations.map((s) => s.T)) * 1.15;
    const planCy = planTop + planH / 2;
    const sw = (widthVal) => ((widthVal / maxW) * planH) / 2;

    const tracePlanPoly = (c) => {
      c.beginPath();
      c.moveTo(sx(stations[0].x), planCy - sw(stations[0].T));
      for (let i = 1; i < stations.length; i++) c.lineTo(sx(stations[i].x), planCy - sw(stations[i].T));
      for (let i = stations.length - 1; i >= 0; i--) c.lineTo(sx(stations[i].x), planCy + sw(stations[i].T));
      c.closePath();
    };

    ctx.save();
    ctx.strokeStyle = theme.border;
    ctx.strokeRect(pad.left, planTop, plotW, planH);

    tracePlanPoly(ctx);
    ctx.fillStyle = theme.water;
    ctx.fill();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bottom bed b(x)
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(sx(stations[0].x), planCy - sw(stations[0].b));
    for (let i = 1; i < stations.length; i++) ctx.lineTo(sx(stations[i].x), planCy - sw(stations[i].b));
    ctx.moveTo(sx(stations[0].x), planCy + sw(stations[0].b));
    for (let i = 1; i < stations.length; i++) ctx.lineTo(sx(stations[i].x), planCy + sw(stations[i].b));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2) Profile view (Perfil) using stations[i].zBed & zWse
    const zMinBed = Math.min(...stations.map((s) => s.zBed));
    const zMaxWse = Math.max(...stations.map((s) => s.zWse));
    const zSpan = Math.max(zMaxWse - zMinBed, 0.2);
    const zPlotMin = zMinBed - zSpan * 0.14;
    const zPlotMax = zMaxWse + zSpan * 0.24;
    const profBase = profTop + profH;
    const sy = (zv) => profBase - ((zv - zPlotMin) / (zPlotMax - zPlotMin)) * profH;

    const traceProfWater = (c) => {
      c.beginPath();
      c.moveTo(sx(stations[0].x), sy(stations[0].zWse));
      for (let i = 1; i < stations.length; i++) c.lineTo(sx(stations[i].x), sy(stations[i].zWse));
      for (let i = stations.length - 1; i >= 0; i--) c.lineTo(sx(stations[i].x), sy(stations[i].zBed));
      c.closePath();
    };

    ctx.save();
    ctx.strokeStyle = theme.border;
    ctx.strokeRect(pad.left, profTop, plotW, profH);

    // Earth fill under sloped/dropped bed
    ctx.beginPath();
    ctx.moveTo(sx(stations[0].x), sy(stations[0].zBed));
    for (let i = 1; i < stations.length; i++) ctx.lineTo(sx(stations[i].x), sy(stations[i].zBed));
    ctx.lineTo(sx(stations[stations.length - 1].x), profBase);
    ctx.lineTo(sx(stations[0].x), profBase);
    ctx.closePath();
    ctx.fillStyle = theme.earth;
    ctx.fill();

    // Water fill
    traceProfWater(ctx);
    ctx.fillStyle = drawWaterGrad(ctx, sy(zMaxWse), sy(zMinBed), theme);
    ctx.fill();

    // Water surface stroke
    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx(stations[0].x), sy(stations[0].zWse));
    for (let i = 1; i < stations.length; i++) ctx.lineTo(sx(stations[i].x), sy(stations[i].zWse));
    ctx.stroke();

    // Actual sloped/dropped bed stroke
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx(stations[0].x), sy(stations[0].zBed));
    for (let i = 1; i < stations.length; i++) ctx.lineTo(sx(stations[i].x), sy(stations[i].zBed));
    ctx.stroke();

    const dzBed = stations[stations.length - 1].zBed - stations[0].zBed;
    const dzSuffix = Math.abs(dzBed) > 1e-4 ? ` · Δz=${fmt(dzBed, 3)}m` : "";
    drawPill(
      ctx,
      `PERFIL: y₁=${fmt(y1, 3)}m → y₂=${fmt(y2, 3)}m · L=${fmt(L, 2)}m${dzSuffix}`,
      pad.left + 8,
      profTop + 11,
      theme.text,
      theme,
      "left",
      { minX: pad.left + 4, maxX: pad.left + plotW - 4 }
    );
    ctx.restore();

    registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
      const streakCol = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.74)";
      oCtx.save();
      oCtx.strokeStyle = streakCol;
      oCtx.lineWidth = 1.6;
      oCtx.lineCap = "round";

      // Top plan view streamlines clipped strictly inside plan polygon
      oCtx.save();
      tracePlanPoly(oCtx);
      oCtx.clip();
      oCtx.beginPath();
      const planLanes = [-0.5, 0, 0.5];
      for (let lIdx = 0; lIdx < planLanes.length; lIdx++) {
        const f = planLanes[lIdx];
        for (let i = 0; i < 4; i++) {
          const frac = ((i / 4) + lIdx * 0.09 + tSec * 0.38) % 1;
          const xv = 0.04 * L + frac * (0.92 * L);
          const pA = interpSortedBy(stations, "x", xv, ["T"]);
          const pB = interpSortedBy(stations, "x", Math.min(L, xv + L * 0.03), ["T"]);
          if (!pA) continue;
          const px = sx(xv);
          const py = planCy + f * sw(pA.T);
          let ang = 0;
          if (pB && pB.x > xv) {
            ang = Math.atan2((planCy + f * sw(pB.T)) - py, sx(pB.x) - px);
          }
          drawStreamDash(oCtx, px, py, 10, ang);
        }
      }
      oCtx.stroke();
      oCtx.restore();

      // Bottom profile view streamlines clipped strictly inside sloped water polygon
      oCtx.save();
      traceProfWater(oCtx);
      oCtx.clip();
      oCtx.beginPath();
      const profFracs = [0.42, 0.76];
      for (let rIdx = 0; rIdx < profFracs.length; rIdx++) {
        const df = profFracs[rIdx];
        for (let i = 0; i < 4; i++) {
          const frac = ((i / 4) + rIdx * 0.12 + tSec * 0.38) % 1;
          const xv = 0.04 * L + frac * (0.92 * L);
          const pA = interpSortedBy(stations, "x", xv, ["zBed", "zWse"]);
          const pB = interpSortedBy(stations, "x", Math.min(L, xv + L * 0.03), ["zBed", "zWse"]);
          if (!pA) continue;
          const zA = pA.zBed + (pA.zWse - pA.zBed) * df;
          const px = sx(xv);
          const py = sy(zA);
          let ang = 0;
          if (pB && pB.x > xv) {
            const zB = pB.zBed + (pB.zWse - pB.zBed) * df;
            ang = Math.atan2(sy(zB) - py, sx(pB.x) - px);
          }
          drawStreamDash(oCtx, px, py, 10, ang);
        }
      }
      oCtx.stroke();
      oCtx.restore();

      oCtx.restore();
    });

    attachInteractiveHover(
      canvas,
      () => drawStructure(canvas, kind, data),
      (hCtx, mx, my) => {
        if (mx < pad.left || mx > pad.left + plotW || my < planTop || my > profTop + profH) return;
        const xHover = ((mx - pad.left) / plotW) * L;
        const pt = interpSortedBy(stations, "x", xHover, ["b", "T", "y", "zBed", "zWse"]);
        if (!pt) return;
        const px = sx(pt.x);
        const pyProf = sy(pt.zWse);

        drawCrosshair(hCtx, px, null, pad.left, planTop, plotW, planH, theme, { vertical: true, horizontal: false });
        drawCrosshair(hCtx, px, pyProf, pad.left, profTop, plotW, profH, theme, { vertical: true, horizontal: true });

        drawHoverDot(hCtx, px, planCy - sw(pt.T), theme.accent, theme, 3.8);
        drawHoverDot(hCtx, px, planCy + sw(pt.T), theme.accent, theme, 3.8);
        drawHoverDot(hCtx, px, pyProf, theme.waterStroke, theme, 4.3);

        drawHoverTooltip(
          hCtx,
          w,
          h,
          px,
          my,
          [
            { text: `x = ${fmt(pt.x, 2)} m`, color: theme.accent },
            { text: `y = ${fmt(pt.y, 3)} m`, color: theme.waterStroke },
            { text: `b = ${fmt(pt.b, 3)} m` },
            { text: `T = ${fmt(pt.T, 3)} m`, color: theme.accent },
          ],
          theme
        );
      }
    );
    runHoverOverlay(canvas, ctx);
    return;
  }

  drawEmptyState(ctx, w, h, theme, `Estructura '${kind}' no reconocida`);
}

/**
 * 6. Perfil longitudinal esquemático (4 modos):
 *    'uniform', 'alternate', 'losses_friction', 'losses_seepage'.
 */
export function drawLongitudinalProfile(canvas, opts = {}) {
  const env = setupCanvas(canvas);
  if (!env) return;
  const { ctx, w, h, theme } = env;

  const mode = String(opts.mode || "uniform").toLowerCase();
  const pad = { left: 48, right: 32, top: 48, bottom: mode === "alternate" ? 50 : 44 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  if (mode === "uniform") {
    const y = Number(opts.y);
    if (!isPos(y)) {
      drawEmptyState(ctx, w, h, theme, "Ingrese un tirante válido y > 0 para visualizar el perfil");
      return;
    }
    const yc = Number(opts.yc);
    const fb = isPos(opts.freeboard) ? Number(opts.freeboard) : 0;
    const vVal = isFin(opts.V) ? Math.max(0, Number(opts.V)) : isFin(opts.v) ? Math.max(0, Number(opts.v)) : 0;
    const Sval = isFin(opts.S) ? Number(opts.S) : isFin(opts.S0) ? Number(opts.S0) : 0.001;
    const Fr = Number(opts.Fr ?? opts.fr);
    const eInput = Number(opts.E);
    const hv = isPos(eInput) && eInput >= y ? eInput - y : (vVal * vVal) / (2 * 9.80665);
    const eVal = isPos(eInput) ? eInput : y + hv;

    const visualDrop =
      Sval <= 0 ? 0 : Math.max(10, Math.min(plotH * 0.24, 14 + Math.log10(1 + Sval * 1000) * 18));
    const maxVert = Math.max(y + hv, y + fb, isPos(yc) ? yc : 0, y * 1.35) * 1.24;
    const pxPerM = (plotH - visualDrop) / Math.max(maxVert, 0.2);

    const x0 = pad.left;
    const x1 = pad.left + plotW;
    const bedY = (u) => pad.top + plotH - visualDrop + u * visualDrop;
    const wseY = (u) => bedY(u) - y * pxPerM;
    const eglY = (u) => bedY(u) - eVal * pxPerM;
    const slopeAng = Math.atan2(visualDrop, plotW);
    const bounds = { minX: x0 + 6, maxX: x1 - 6, minY: pad.top + 8, maxY: pad.top + plotH - 8 };

    const traceWaterPoly = (c) => {
      c.beginPath();
      c.moveTo(x0, wseY(0));
      c.lineTo(x1, wseY(1));
      c.lineTo(x1, bedY(1));
      c.lineTo(x0, bedY(0));
      c.closePath();
    };

    drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 4);

    // Earth stratum below sloped bed
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, bedY(0));
    ctx.lineTo(x1, bedY(1));
    ctx.lineTo(x1, pad.top + plotH + 16);
    ctx.lineTo(x0, pad.top + plotH + 16);
    ctx.closePath();
    ctx.fillStyle = theme.earth;
    ctx.fill();

    // Water body
    traceWaterPoly(ctx);
    ctx.fillStyle = drawWaterGrad(ctx, wseY(0), bedY(1), theme);
    ctx.fill();

    // Optional wall crest (y + freeboard) -> right-aligned at x1 - 8
    if (fb > 0) {
      const crestY0 = bedY(0) - (y + fb) * pxPerM;
      const crestY1 = bedY(1) - (y + fb) * pxPerM;
      ctx.strokeStyle = theme.muted;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x0, crestY0);
      ctx.lineTo(x1, crestY1);
      ctx.stroke();
      ctx.setLineDash([]);
      drawPill(
        ctx,
        `H_total = ${fmt(y + fb, 2)} m (BL = ${fmt(fb, 2)} m)`,
        x1 - 8,
        crestY1 - 9,
        theme.muted,
        theme,
        "right",
        bounds
      );
    }

    // Optional critical depth yc -> clean pill backdrop away from lines
    if (isPos(yc)) {
      const yc0 = bedY(0) - yc * pxPerM;
      const yc1 = bedY(1) - yc * pxPerM;
      ctx.strokeStyle = theme.warn;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x0, yc0);
      ctx.lineTo(x1, yc1);
      ctx.stroke();
      ctx.setLineDash([]);
      const ycLblY = Math.abs(yc1 - wseY(1)) < 14 ? yc1 + 11 : yc1 - 9;
      drawPill(ctx, `yc = ${fmt(yc, 3)} m`, x1 - 8, ycLblY, theme.warn, theme, "right", bounds);
    }

    // Water surface & sloped bed
    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, wseY(0));
    ctx.lineTo(x1, wseY(1));
    ctx.stroke();

    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x0, bedY(0));
    ctx.lineTo(x1, bedY(1));
    ctx.stroke();

    // EGL dashed line -> left-aligned at x0 + 8
    ctx.strokeStyle = theme.danger;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, eglY(0));
    ctx.lineTo(x1, eglY(1));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawPill(ctx, `EGL (E = ${fmt(eVal, 3)} m)`, x0 + 8, eglY(0) - 10, theme.danger, theme, "left", bounds);

    // Dimensions: y inside water column (uY = 0.25) with pill backdrop & velocity head V²/2g
    const uY = 0.25;
    drawDimLine(ctx, x0 + plotW * uY, wseY(uY), x0 + plotW * uY, bedY(uY), `y = ${fmt(y, 3)} m`, theme.text, theme, 32, bounds);
    if (hv > 1e-4 && wseY(0.74) - eglY(0.74) > 10) {
      drawDimLine(
        ctx,
        x0 + plotW * 0.74,
        eglY(0.74),
        x0 + plotW * 0.74,
        wseY(0.74),
        `V²/2g = ${fmt(hv, 3)} m`,
        theme.danger,
        theme,
        42,
        bounds
      );
    }

    // Slope triangle S0
    if (visualDrop >= 8) {
      const tx0 = x0 + plotW * 0.44;
      const tx1 = x0 + plotW * 0.62;
      const ty0 = bedY(0.44) + 12;
      const ty1 = bedY(0.62) + 12;
      ctx.save();
      ctx.strokeStyle = theme.muted;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(tx0, ty0);
      ctx.lineTo(tx1, ty0);
      ctx.lineTo(tx1, ty1);
      ctx.stroke();
      ctx.fillStyle = theme.muted;
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(`S₀ = ${fmt(Sval, 5)}`, (tx0 + tx1) / 2, ty1 + 3);
      ctx.restore();
    }

    // Top-left regime badge in header band (y = 8..30)
    const regText = isFin(Fr)
      ? Math.abs(Fr - 1) <= 0.03
        ? "Crítico"
        : Fr > 1
          ? "Supercrítico"
          : "Subcrítico"
      : "";
    const badgeParts = [opts.label || "", isFin(Fr) ? `Fr = ${fmt(Fr, 2)}` : "", regText].filter(Boolean);
    let badgeW = 0;
    if (badgeParts.length) {
      badgeW = drawHeaderBadge(ctx, badgeParts.join(" · "), x0, 8, theme, theme.accent);
    }

    const legend = [
      { label: "Lámina (y)", color: theme.waterStroke, width: 2.4 },
      { label: "Energía (EGL)", color: theme.danger, dash: [7, 4] },
    ];
    if (isPos(yc)) legend.push({ label: "Crítico (yc)", color: theme.warn, dash: [5, 4] });
    drawLegend(ctx, legend, x1, 8, theme, true, {
      minX: x0 + (badgeW ? badgeW + 10 : 0),
      maxWidth: x1 - (x0 + (badgeW ? badgeW + 10 : 0)),
    });

    const speed = Math.max(0.5, Math.min(4.5, vVal || 1.2)) * 0.14;
    registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
      oCtx.save();
      traceWaterPoly(oCtx);
      oCtx.clip();
      oCtx.beginPath();
      oCtx.rect(x0 + 6, pad.top, Math.max(4, plotW - 12), plotH);
      oCtx.clip();

      oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.74)";
      oCtx.lineWidth = 1.65;
      oCtx.lineCap = "round";
      oCtx.beginPath();
      const depthFracs = [0.38, 0.72];
      const count = 6;
      for (let r = 0; r < depthFracs.length; r++) {
        const df = depthFracs[r];
        for (let i = 0; i < count; i++) {
          const u = ((i / count) + r * 0.09 + tSec * speed) % 1;
          const px = x0 + 10 + u * (plotW - 20);
          const py = bedY(u) - y * df * pxPerM;
          drawStreamDash(oCtx, px, py, 12, slopeAng);
        }
      }
      oCtx.stroke();
      oCtx.restore();
    });
    return;
  }

  if (mode === "alternate") {
    const yc = Number(opts.yc);
    const Emin = Number(opts.Emin);
    const ySup = Number(opts.ySup);
    const ySub = Number(opts.ySub);
    const ETarget = Number(opts.ETarget);
    const Vc = Number(opts.Vc);

    if (!isPos(yc) && !isPos(ySup) && !isPos(ySub)) {
      drawEmptyState(ctx, w, h, theme, "Calcule la energía específica para comparar tirantes alternos");
      return;
    }

    const Eref = isPos(ETarget)
      ? ETarget
      : isPos(Emin)
        ? Emin
        : Math.max(isPos(ySub) ? ySub : 0, isPos(yc) ? yc : 0, isPos(ySup) ? ySup : 0) * 1.4;
    const maxH = Math.max(Eref, isPos(ySub) ? ySub : 0, isPos(yc) ? yc : 0, isPos(ySup) ? ySup : 0) * 1.28;
    const baseY = pad.top + plotH;
    const sy = (val) => baseY - (val / maxH) * plotH;
    const bounds = { minX: pad.left + 4, maxX: pad.left + plotW - 4, minY: pad.top + 8, maxY: baseY - 8 };

    drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 4);

    // Header badge + legend
    const badgeW = drawHeaderBadge(ctx, "Tirantes Alternos (E = cte)", pad.left, 8, theme, theme.accent);
    drawLegend(
      ctx,
      [
        { label: "Energía E", color: theme.danger, dash: [7, 4] },
        { label: "Crítico yc", color: theme.warn, width: 2.2 },
      ],
      pad.left + plotW,
      8,
      theme,
      true,
      { minX: pad.left + badgeW + 8, maxWidth: plotW - badgeW - 8 }
    );

    // Earth bed
    ctx.fillStyle = theme.earth;
    ctx.fillRect(pad.left, baseY, plotW, 14);
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pad.left, baseY);
    ctx.lineTo(pad.left + plotW, baseY);
    ctx.stroke();

    const zones = [
      {
        title: "Rama Supercrítica",
        sub: "Fr > 1",
        xA: pad.left,
        xB: pad.left + plotW * 0.29,
        depth: ySup,
        eLine: Eref,
        color: theme.danger,
        dLabel: isPos(ySup) ? `y_sup=${fmt(ySup, 3)}m` : "y_sup=--",
        hvLabel: isPos(ySup) ? "V₁²/2g" : "",
        speed: 0.92,
      },
      {
        title: "Sección Crítica",
        sub: isPos(Vc) ? `Fr = 1 · Vc=${fmt(Vc, 2)}` : "Fr = 1",
        xA: pad.left + plotW * 0.355,
        xB: pad.left + plotW * 0.645,
        depth: yc,
        eLine: isPos(Emin) ? Emin : Eref,
        color: theme.warn,
        dLabel: isPos(yc) ? `yc=${fmt(yc, 3)}m` : "yc=--",
        hvLabel: isPos(yc) ? "Vc²/2g" : "",
        speed: 0.48,
      },
      {
        title: "Rama Subcrítica",
        sub: "Fr < 1",
        xA: pad.left + plotW * 0.71,
        xB: pad.left + plotW,
        depth: ySub,
        eLine: Eref,
        color: theme.success,
        dLabel: isPos(ySub) ? `y_sub=${fmt(ySub, 3)}m` : "y_sub=--",
        hvLabel: isPos(ySub) ? "V₂²/2g" : "",
        speed: 0.22,
      },
    ];

    const eConstY = sy(Eref);

    // Draw each zone water column + cleanly placed labels
    for (const z of zones) {
      const zw = z.xB - z.xA;
      const mx = (z.xA + z.xB) / 2;
      z.dashMaxY = baseY - 4;
      z.dashMinY = baseY;

      if (isPos(z.depth)) {
        const topPx = sy(z.depth);
        z.topPx = topPx;
        ctx.fillStyle = drawWaterGrad(ctx, topPx, baseY, theme);
        ctx.fillRect(z.xA, topPx, zw, baseY - topPx);

        ctx.strokeStyle = z.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(z.xA, topPx);
        ctx.lineTo(z.xB, topPx);
        ctx.stroke();

        // Depth arrow
        const arrowX = mx - zw * 0.20;
        drawDimLine(ctx, arrowX, topPx, arrowX, baseY, null, theme.text, theme, 0);

        const ePx = sy(z.eLine);
        if (topPx - ePx > 12) {
          drawDimLine(ctx, mx + zw * 0.20, ePx, mx + zw * 0.20, topPx, null, z.color, theme, 0);
          if (topPx - ePx > 32 && z.hvLabel) {
            drawPill(ctx, z.hvLabel, mx + zw * 0.20, (ePx + topPx) / 2, z.color, theme, "center", bounds);
          }
        }

        // Place depth pill above water surface if room below E line; else inside bottom & keep dashes above it
        if (topPx - eConstY >= 24) {
          drawPill(ctx, z.dLabel, mx, topPx - 11, theme.text, theme, "center", {
            minX: z.xA + 2,
            maxX: z.xB - 2,
            minY: pad.top + 8,
            maxY: baseY - 8,
          });
          z.dashMinY = topPx + 4;
          z.dashMaxY = baseY - 4;
        } else {
          const pillY = baseY - 12;
          drawPill(ctx, z.dLabel, mx, pillY, theme.text, theme, "center", {
            minX: z.xA + 2,
            maxX: z.xB - 2,
            minY: pad.top + 8,
            maxY: baseY - 8,
          });
          z.dashMinY = topPx + 4;
          z.dashMaxY = Math.max(topPx + 6, pillY - 12);
        }
      }

      ctx.save();
      ctx.fillStyle = z.color;
      ctx.font = `600 10.5px ${FONT_SANS}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(z.title, mx, baseY + 18);
      ctx.fillStyle = theme.muted;
      ctx.font = `10px ${FONT_MONO}`;
      ctx.fillText(z.sub, mx, baseY + 32);
      ctx.restore();
    }

    // Shared horizontal E = cte dashed line
    ctx.save();
    ctx.strokeStyle = theme.danger;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, eConstY);
    ctx.lineTo(pad.left + plotW, eConstY);
    ctx.stroke();
    ctx.restore();
    drawPill(ctx, `Energía Específica E = ${fmt(Eref, 3)} m`, pad.left + 8, eConstY - 10, theme.danger, theme, "left", bounds);

    registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
      oCtx.save();
      oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.74)";
      oCtx.lineWidth = 1.6;
      oCtx.lineCap = "round";

      for (const z of zones) {
        if (!isPos(z.depth)) continue;
        const zoneH = z.dashMaxY - z.dashMinY;
        if (zoneH < 6) continue;
        oCtx.save();
        oCtx.beginPath();
        oCtx.rect(z.xA + 4, z.dashMinY, Math.max(4, z.xB - z.xA - 8), zoneH);
        oCtx.clip();
        oCtx.beginPath();

        const zw = Math.max(12, z.xB - z.xA - 16);
        const pyA = z.dashMinY + zoneH * 0.35;
        const pyB = z.dashMinY + zoneH * 0.72;
        for (let i = 0; i < 3; i++) {
          const f1 = ((i / 3) + tSec * z.speed) % 1;
          const f2 = ((i / 3) + 0.15 + tSec * z.speed) % 1;
          drawStreamDash(oCtx, z.xA + 8 + f1 * zw, pyA, 10, 0);
          if (zoneH > 18) {
            drawStreamDash(oCtx, z.xA + 8 + f2 * zw, pyB, 10, 0);
          }
        }
        oCtx.stroke();
        oCtx.restore();
      }
      oCtx.restore();
    });
    return;
  }

  if (mode === "losses_friction") {
    const y = isPos(opts.y) ? Number(opts.y) : 1.0;
    const vVal = isFin(opts.V) ? Math.max(0, Number(opts.V)) : 1.2;
    const lengthM = isPos(opts.lengthM) ? Number(opts.lengthM) : 100;
    const hfM = isFin(opts.hfManning) ? Math.max(0, Number(opts.hfManning)) : 0;
    const hfL = isFin(opts.hfLocal) ? Math.max(0, Number(opts.hfLocal)) : 0;
    const hfT = isPos(opts.hfTotal) ? Number(opts.hfTotal) : hfM + hfL;

    if (!isPos(opts.y) && hfT <= 0) {
      drawEmptyState(ctx, w, h, theme, "Ingrese parámetros válidos para graficar pérdidas por fricción");
      return;
    }

    drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 4);

    const x0 = pad.left;
    const x1 = pad.left + plotW;
    const xLocal = x0 + plotW * 0.62;
    const baseY = pad.top + plotH;
    const wseY = baseY - plotH * 0.42;
    const eglStartY = pad.top + plotH * 0.18;
    const maxDropPx = Math.max(18, wseY - eglStartY - 14);
    const totalRef = Math.max(hfT, 1e-6);
    const dropManPx = (hfM / totalRef) * maxDropPx;
    const dropLocPx = (hfL / totalRef) * maxDropPx;
    const eglBeforeLocalY = eglStartY + dropManPx * 0.72;
    const eglAfterLocalY = eglBeforeLocalY + dropLocPx;
    const eglEndY = eglStartY + dropManPx + dropLocPx;
    const bounds = { minX: x0 + 6, maxX: x1 - 6, minY: pad.top + 8, maxY: baseY - 8 };

    // Earth & water body
    ctx.fillStyle = theme.earth;
    ctx.fillRect(x0, baseY, plotW, 16);
    ctx.fillStyle = drawWaterGrad(ctx, wseY, baseY, theme);
    ctx.fillRect(x0, wseY, plotW, baseY - wseY);

    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, wseY);
    ctx.lineTo(x1, wseY);
    ctx.stroke();

    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, baseY);
    ctx.lineTo(x1, baseY);
    ctx.stroke();

    // Horizontal datum (EGL_0)
    ctx.save();
    ctx.strokeStyle = theme.muted;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, eglStartY);
    ctx.lineTo(x1, eglStartY);
    ctx.stroke();

    // Sloped EGL with local step drop
    ctx.strokeStyle = theme.danger;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, eglStartY);
    ctx.lineTo(xLocal, eglBeforeLocalY);
    ctx.lineTo(xLocal, eglAfterLocalY);
    ctx.lineTo(x1, eglEndY);
    ctx.stroke();
    ctx.setLineDash([]);

    if (dropLocPx >= 4) {
      ctx.strokeStyle = theme.warn;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(xLocal, eglAfterLocalY);
      ctx.lineTo(xLocal, baseY);
      ctx.stroke();
      ctx.setLineDash([]);
      drawPill(ctx, `hf_local = ${fmt(hfL, 3)} m`, xLocal, eglBeforeLocalY - 10, theme.warn, theme, "center", bounds);
    }
    ctx.restore();

    drawPill(ctx, `EGL (hf_fricción = ${fmt(hfM, 3)} m)`, x0 + 8, eglStartY - 10, theme.danger, theme, "left", bounds);

    // y = ... inside water away from left wall
    drawDimLine(ctx, x0 + 28, wseY, x0 + 28, baseY, null, theme.text, theme, 0);
    drawPill(ctx, `y = ${fmt(y, 3)} m`, x0 + 36, (wseY + baseY) / 2, theme.text, theme, "left", bounds);

    // hf_total right-aligned at x1 - 6 (never clipped!)
    if (eglEndY - eglStartY >= 10) {
      drawDimLine(ctx, x1 - 10, eglStartY, x1 - 10, eglEndY, null, theme.danger, theme, 0);
      drawPill(ctx, `hf_total = ${fmt(hfT, 3)} m`, x1 - 18, (eglStartY + eglEndY) / 2, theme.danger, theme, "right", bounds);
    }
    drawDimLine(ctx, x0, baseY + 24, x1, baseY + 24, `L = ${fmt(lengthM, 1)} m · V = ${fmt(vVal, 2)} m/s`, theme.accent, theme, 12);

    const legend = [
      { label: "Plano EGL₀", color: theme.muted, dash: [4, 4] },
      { label: "Energía (EGL)", color: theme.danger, dash: [7, 4] },
      { label: "Lámina de agua", color: theme.waterStroke, width: 2.4 },
    ];
    drawLegend(ctx, legend, x1, 8, theme, true, { maxWidth: plotW });

    const speed = Math.max(0.5, Math.min(4.5, vVal || 1.2)) * 0.14;
    registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
      oCtx.save();
      oCtx.beginPath();
      oCtx.rect(x0 + 6, wseY + 2, Math.max(4, plotW - 12), Math.max(4, baseY - wseY - 4));
      oCtx.clip();

      oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.74)";
      oCtx.lineWidth = 1.65;
      oCtx.lineCap = "round";
      oCtx.beginPath();
      const ys = [wseY + (baseY - wseY) * 0.35, wseY + (baseY - wseY) * 0.72];
      for (let r = 0; r < ys.length; r++) {
        for (let i = 0; i < 6; i++) {
          const frac = ((i / 6) + r * 0.08 + tSec * speed) % 1;
          drawStreamDash(oCtx, x0 + 10 + frac * (plotW - 20), ys[r], 12, 0);
        }
      }
      oCtx.stroke();
      oCtx.restore();
    });
    return;
  }

  if (mode === "losses_seepage") {
    const y = isPos(opts.y) ? Number(opts.y) : 1.0;
    const qIn = isPos(opts.q) ? Number(opts.q) : 0;
    const qLoss = isFin(opts.qLoss) ? Math.max(0, Number(opts.qLoss)) : isFin(opts.qAvg) ? Math.max(0, Number(opts.qAvg)) : 0;
    const qOut = Math.max(0, qIn - qLoss);
    const pctLoss = isFin(opts.pctLoss) ? Number(opts.pctLoss) : qIn > 0 ? (qLoss / qIn) * 100 : 0;
    const lengthKm = isPos(opts.lengthKm) ? Number(opts.lengthKm) : 1.0;

    if (!isPos(opts.y) && qIn <= 0) {
      drawEmptyState(ctx, w, h, theme, "Ingrese parámetros válidos para visualizar pérdidas por infiltración");
      return;
    }

    drawGrid(ctx, pad.left, pad.top, plotW, plotH, theme, 6, 4);

    const x0 = pad.left;
    const x1 = pad.left + plotW;
    const bedY = pad.top + plotH * 0.66;
    const soilBotY = pad.top + plotH;
    const wseY0 = pad.top + plotH * 0.24;
    const wseY1 = wseY0 + Math.min(18, (pctLoss / 100) * 40);
    const bounds = { minX: x0 + 6, maxX: x1 - 6, minY: pad.top + 8, maxY: soilBotY - 8 };

    const traceWaterPoly = (c) => {
      c.beginPath();
      c.moveTo(x0, wseY0);
      c.lineTo(x1, wseY1);
      c.lineTo(x1, bedY);
      c.lineTo(x0, bedY);
      c.closePath();
    };

    // Header badge + legend
    const badgeW = drawHeaderBadge(ctx, "Infiltración en Canal sin Revestir", x0, 8, theme, theme.warn);
    drawLegend(
      ctx,
      [
        { label: "Lámina", color: theme.waterStroke, width: 2.2 },
        { label: "Infiltración", color: theme.warn, width: 1.8 },
      ],
      x1,
      8,
      theme,
      true,
      { minX: x0 + badgeW + 8, maxWidth: plotW - badgeW - 8 }
    );

    // Unlined soil stratum
    ctx.fillStyle = theme.earth;
    ctx.fillRect(x0, bedY, plotW, soilBotY - bedY);

    // Water polygon
    ctx.save();
    traceWaterPoly(ctx);
    ctx.fillStyle = drawWaterGrad(ctx, wseY0, bedY, theme);
    ctx.fill();

    ctx.strokeStyle = theme.waterStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, wseY0);
    ctx.lineTo(x1, wseY1);
    ctx.stroke();

    // Unlined dashed earth bed
    ctx.strokeStyle = theme.wallStroke;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, bedY);
    ctx.lineTo(x1, bedY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Downward seepage arrows in soil stratum
    const arrowXs = [0.20, 0.40, 0.60, 0.80].map((f) => x0 + plotW * f);
    for (const ax of arrowXs) {
      ctx.save();
      ctx.strokeStyle = theme.warn;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ax, bedY + 4);
      ctx.lineTo(ax, soilBotY - 10);
      ctx.stroke();
      drawArrowHead(ctx, ax, soilBotY - 6, Math.PI / 2, 6, theme.warn);
      ctx.restore();
    }

    // Flow annotations clamped inside bounds
    const qInLabel = plotW < 300 ? `Q₁=${fmt(qIn, 3)} m³/s` : `Q_entrada = ${fmt(qIn, 3)} m³/s`;
    const qOutLabel = plotW < 300 ? `Q₂=${fmt(qOut, 3)} m³/s` : `Q_salida = ${fmt(qOut, 3)} m³/s`;
    drawPill(ctx, qInLabel, x0 + 6, wseY0 - 11, theme.accent, theme, "left", bounds);
    drawPill(ctx, qOutLabel, x1 - 6, wseY1 - 11, theme.success, theme, "right", bounds);

    ctx.save();
    ctx.fillStyle = theme.warn;
    ctx.font = `600 10.5px ${FONT_MONO}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(`Q_inf = ${fmt(qLoss, 4)} m³/s (${fmt(pctLoss, 2)}% pérdida)`, x0 + plotW / 2, soilBotY + 4);
    ctx.restore();

    // y = ... inside water body away from left edge
    drawDimLine(ctx, x0 + 28, wseY0, x0 + 28, bedY, null, theme.text, theme, 0);
    drawPill(ctx, `y = ${fmt(y, 2)} m`, x0 + 36, (wseY0 + bedY) / 2, theme.text, theme, "left", bounds);

    drawDimLine(ctx, x0, soilBotY + 24, x1, soilBotY + 24, `Tramo L = ${fmt(lengthKm, 2)} km (sin revestir)`, theme.muted, theme, 12);

    registerFlowAnimation(canvas, env, (oCtx, tSec, _w, _h, tTheme) => {
      oCtx.save();

      // Main channel dashes clipped strictly inside water polygon
      oCtx.save();
      traceWaterPoly(oCtx);
      oCtx.clip();
      oCtx.beginPath();
      oCtx.rect(x0 + 6, pad.top, Math.max(4, plotW - 12), Math.max(4, bedY - pad.top));
      oCtx.clip();

      oCtx.strokeStyle = tTheme.isLight ? "rgba(255,255,255,0.8)" : "rgba(186,230,253,0.74)";
      oCtx.lineWidth = 1.65;
      oCtx.lineCap = "round";
      oCtx.beginPath();
      for (let r = 0; r < 2; r++) {
        const df = r === 0 ? 0.35 : 0.72;
        for (let i = 0; i < 6; i++) {
          const u = ((i / 6) + r * 0.08 + tSec * 0.25) % 1;
          const wseAtU = wseY0 + (wseY1 - wseY0) * u;
          const py = wseAtU + (bedY - wseAtU) * df;
          drawStreamDash(oCtx, x0 + 10 + u * (plotW - 20), py, 12, 0);
        }
      }
      oCtx.stroke();
      oCtx.restore();

      // Gentle downward seepage dashes clipped strictly inside soil stratum [bedY + 6, soilBotY - 12]
      oCtx.save();
      oCtx.beginPath();
      oCtx.rect(x0 + 4, bedY + 6, Math.max(4, plotW - 8), Math.max(4, soilBotY - bedY - 18));
      oCtx.clip();

      oCtx.strokeStyle = tTheme.warn;
      oCtx.lineWidth = 1.7;
      oCtx.lineCap = "round";
      oCtx.beginPath();
      const soilSpan = Math.max(8, soilBotY - bedY - 18);
      for (let i = 0; i < arrowXs.length; i++) {
        const sFrac = (tSec * 0.55 + i * 0.22) % 1;
        const syPos = bedY + 8 + sFrac * soilSpan;
        drawStreamDash(oCtx, arrowXs[i], syPos, 7, Math.PI / 2);
      }
      oCtx.stroke();
      oCtx.restore();

      oCtx.restore();
    });
    return;
  }

  drawEmptyState(ctx, w, h, theme, `Modo longitudinal '${mode}' no reconocido`);
}
