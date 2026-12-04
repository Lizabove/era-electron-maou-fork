/**
 * Maou Redux Custom Cursor Controller & Lightweight Arcane Trail Overlay
 * Zero dependencies. Auto-sleeps rAF when idle (0% CPU when pointer stops).
 * Compatible with Electron renderer (engine-fork).
 */

const STORAGE_KEY = 'maou_redux_cursor_prefs_v1';

const VALID_TRAIL_MODES = new Set(['off', 'ribbon', 'sparks', 'both']);

const TRAIL_THEMES = {
  crimson: {
    ribbon: 'rgba(255, 92, 122, 0.72)',
    sparks: ['#ff6e8a', '#f7d586', '#ffe6eb'],
    ripple: '#e64c66',
  },
  arcane: {
    ribbon: 'rgba(186, 122, 255, 0.72)',
    sparks: ['#cf94ff', '#f7d586', '#f2e3ff'],
    ripple: '#b884ff',
  },
  gold: {
    ribbon: 'rgba(245, 206, 108, 0.74)',
    sparks: ['#ffe28a', '#f5be58', '#fff8de'],
    ripple: '#f0c467',
  },
};

const DEFAULT_PREFS = {
  enabled: true,
  size: 'standard', // 'standard' (32px) | 'large' (40px)
  trailMode: 'both', // 'off' | 'ribbon' | 'sparks' | 'both'
  ripple: true,
  theme: 'crimson', // 'crimson' | 'arcane' | 'gold'
};

let prefs = { ...DEFAULT_PREFS };
let canvas = null;
let ctx = null;
let rafId = null;
let initialized = false;
let isPointerDown = false;
let lastX = null;
let lastY = null;
const trailPoints = [];
const sparks = [];

function normalizePrefs(raw) {
  const merged = {
    ...DEFAULT_PREFS,
    ...(raw && typeof raw === 'object' ? raw : {}),
  };
  return {
    enabled: Boolean(merged.enabled),
    size: merged.size === 'large' ? 'large' : 'standard',
    trailMode: VALID_TRAIL_MODES.has(merged.trailMode)
      ? merged.trailMode
      : DEFAULT_PREFS.trailMode,
    ripple: Boolean(merged.ripple),
    theme: TRAIL_THEMES[merged.theme] ? merged.theme : DEFAULT_PREFS.theme,
  };
}

function loadPrefs() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_PREFS };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return normalizePrefs(JSON.parse(raw));
  } catch (_) {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    }
  } catch (_) {
    // ignore storage access errors
  }
}

function applyRootAttributes() {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const root = document.documentElement;
  root.dataset.customCursor = prefs.enabled ? 'on' : 'off';
  root.dataset.cursorSize = prefs.size === 'large' ? 'large' : 'standard';
}

function resizeCanvas() {
  if (!canvas || !ctx || typeof window === 'undefined') return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function clearTrail() {
  trailPoints.length = 0;
  sparks.length = 0;
  if (ctx && typeof window !== 'undefined') {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
}

function startLoop() {
  if (rafId !== null || typeof window === 'undefined') return;
  rafId = window.requestAnimationFrame(tick);
}

function tick() {
  if (!ctx || typeof window === 'undefined') {
    rafId = null;
    return;
  }
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  const pal = TRAIL_THEMES[prefs.theme] || TRAIL_THEMES.crimson;
  const showRibbon =
    prefs.enabled &&
    (prefs.trailMode === 'ribbon' || prefs.trailMode === 'both');
  const showSparks =
    prefs.enabled &&
    (prefs.trailMode === 'sparks' || prefs.trailMode === 'both');

  for (let i = trailPoints.length - 1; i >= 0; i--) {
    trailPoints[i].life -= 0.068;
    if (trailPoints[i].life <= 0) trailPoints.splice(i, 1);
  }

  if (showRibbon && trailPoints.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < trailPoints.length; i++) {
      const p0 = trailPoints[i - 1];
      const p1 = trailPoints[i];
      const alpha = Math.max(0, p1.life);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = pal.ribbon;
      ctx.globalAlpha = alpha * (p1.dragging ? 0.85 : 0.5);
      ctx.lineWidth = Math.max(0.6, alpha * (p1.dragging ? 4.0 : 2.5));
      ctx.stroke();
    }
    ctx.restore();
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.x += sp.vx;
    sp.y += sp.vy;
    sp.vx *= 0.96;
    sp.vy = sp.vy * 0.96 + 0.03;
    sp.life -= sp.decay;
    if (sp.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    if (showSparks) {
      ctx.save();
      ctx.globalAlpha = sp.life;
      ctx.fillStyle = sp.color;
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot);
      const r = sp.size * (0.45 + sp.life * 0.55);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.35);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(0, r * 1.35);
      ctx.lineTo(-r * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  if (trailPoints.length > 0 || sparks.length > 0) {
    rafId = window.requestAnimationFrame(tick);
  } else {
    rafId = null;
  }
}

function onPointerMove(e) {
  if (!prefs.enabled || prefs.trailMode === 'off') return;
  const x = e.clientX;
  const y = e.clientY;
  const dx = lastX === null ? 0 : x - lastX;
  const dy = lastY === null ? 0 : y - lastY;
  const dist = Math.hypot(dx, dy);
  lastX = x;
  lastY = y;

  const ox = x + 6;
  const oy = y + 6;

  if (prefs.trailMode === 'ribbon' || prefs.trailMode === 'both') {
    trailPoints.push({ x: ox, y: oy, life: 1.0, dragging: isPointerDown });
    if (trailPoints.length > 24) trailPoints.shift();
  }

  if (
    (prefs.trailMode === 'sparks' || prefs.trailMode === 'both') &&
    dist > 3
  ) {
    const pal = TRAIL_THEMES[prefs.theme] || TRAIL_THEMES.crimson;
    const count = isPointerDown ? 2 : dist > 14 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      if (sparks.length > 60) break;
      sparks.push({
        x: ox + (Math.random() - 0.5) * 6,
        y: oy + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 1.1 - dx * 0.04,
        vy: (Math.random() - 0.5) * 1.1 - dy * 0.04,
        size: 1.5 + Math.random() * 1.8,
        rot: Math.random() * Math.PI,
        life: 0.9 + Math.random() * 0.1,
        decay: 0.034 + Math.random() * 0.025,
        color: pal.sparks[Math.floor(Math.random() * pal.sparks.length)],
      });
    }
  }

  startLoop();
}

function onPointerDown(e) {
  isPointerDown = true;
  if (!prefs.enabled) return;
  const pal = TRAIL_THEMES[prefs.theme] || TRAIL_THEMES.crimson;

  if (prefs.ripple && typeof document !== 'undefined' && document.body) {
    const el = document.createElement('div');
    el.className = 'maou-cursor-ripple';
    el.style.left = `${e.clientX}px`;
    el.style.top = `${e.clientY}px`;
    el.style.setProperty('--maou-ripple-color', pal.ripple);
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 380);
  }

  if (prefs.trailMode === 'sparks' || prefs.trailMode === 'both') {
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
      const spd = 0.8 + Math.random() * 1.4;
      sparks.push({
        x: e.clientX,
        y: e.clientY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 1.8 + Math.random() * 1.3,
        rot: ang,
        life: 1.0,
        decay: 0.042,
        color: pal.sparks[i % pal.sparks.length],
      });
    }
    startLoop();
  }
}

function onPointerUp() {
  isPointerDown = false;
}

function onWindowBlurOrLeave() {
  isPointerDown = false;
  lastX = null;
  lastY = null;
  clearTrail();
}

export function initMaouCursor(overrides = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return getCursorPrefs();
  }
  if (initialized) return getCursorPrefs();
  prefs = normalizePrefs({ ...loadPrefs(), ...overrides });
  applyRootAttributes();

  canvas = document.createElement('canvas');
  canvas.id = 'maou-cursor-trail-canvas';
  canvas.style.cssText =
    'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:99998;';
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  resizeCanvas();

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('blur', onWindowBlurOrLeave);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointerleave', onWindowBlurOrLeave);
  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerdown', onPointerDown, { passive: true });

  initialized = true;
  return getCursorPrefs();
}

export function updateCursorPrefs(patch = {}) {
  prefs = normalizePrefs({
    ...prefs,
    ...(patch && typeof patch === 'object' ? patch : {}),
  });
  applyRootAttributes();
  if (!prefs.enabled || prefs.trailMode === 'off') clearTrail();
  savePrefs();
  return getCursorPrefs();
}

export function setCursorBusy(busy) {
  if (typeof document === 'undefined' || !document.documentElement) return;
  if (busy) {
    document.documentElement.dataset.cursorBusy = 'on';
  } else {
    delete document.documentElement.dataset.cursorBusy;
  }
}

export function getCursorPrefs() {
  return { ...prefs };
}

export function destroyMaouCursor() {
  if (!initialized) return;
  if (typeof window !== 'undefined') {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener('resize', resizeCanvas);
    window.removeEventListener('blur', onWindowBlurOrLeave);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointerleave', onWindowBlurOrLeave);
  }
  if (typeof document !== 'undefined') {
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerdown', onPointerDown);
  }
  if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
  canvas = null;
  ctx = null;
  isPointerDown = false;
  lastX = null;
  lastY = null;
  trailPoints.length = 0;
  sparks.length = 0;
  initialized = false;
}
