<script setup>
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  variant: { type: String, default: 'dawn' },
  enabled: { type: Boolean, default: true },
  count: { type: Number, default: 20 },
  intensity: { type: String, default: 'normal' },
});

const canvasRef = useTemplateRef('canvasRef');
let rafId = 0;
let particles = [];
let resizeObserver = null;

const PALETTES = {
  dawn: [
    'rgba(248, 220, 158, 0.85)',
    'rgba(235, 192, 118, 0.72)',
    'rgba(255, 240, 204, 0.78)',
  ],
  dusk: [
    'rgba(255, 184, 98, 0.88)',
    'rgba(242, 118, 68, 0.76)',
    'rgba(255, 224, 154, 0.82)',
  ],
  moon: [
    'rgba(208, 188, 255, 0.86)',
    'rgba(164, 142, 246, 0.72)',
    'rgba(244, 222, 170, 0.78)',
  ],
  blood: [
    'rgba(255, 112, 98, 0.85)',
    'rgba(242, 178, 92, 0.72)',
    'rgba(255, 168, 148, 0.76)',
  ],
};

function initParticles(w, h) {
  const palette = PALETTES[props.variant] || PALETTES.dawn;
  const isVivid = props.intensity === 'vivid';
  const cap = isVivid ? 56 : 28;
  const total = Math.max(8, Math.min(cap, Number(props.count) || 20));
  particles = Array.from({ length: total }, (_, idx) => {
    // 3 depth strata in vivid mode: bokeh (back), ember (mid), spark (front)
    const kind = isVivid
      ? idx % 5 === 0
        ? 'bokeh'
        : idx % 3 === 0
          ? 'spark'
          : 'ember'
      : 'ember';
    if (kind === 'bokeh') {
      return {
        kind,
        x: Math.random() * w,
        y: Math.random() * h,
        r: 4.5 + Math.random() * 5.5,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.14 - Math.random() * 0.22,
        alpha: 0.14 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
        sway: 0.28 + Math.random() * 0.24,
        color: palette[idx % palette.length],
      };
    }
    if (kind === 'spark') {
      return {
        kind,
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 1.4,
        vx: (Math.random() - 0.38) * 0.52,
        vy: -0.45 - Math.random() * 0.55,
        alpha: 0.55 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
        sway: 0.36 + Math.random() * 0.35,
        color: palette[idx % palette.length],
      };
    }
    return {
      kind,
      x: Math.random() * w,
      y: Math.random() * h,
      r: isVivid ? 1.4 + (idx % 3) * 0.8 : 1.0 + (idx % 3) * 0.65,
      vx: (Math.random() - 0.5) * (isVivid ? 0.36 : 0.24),
      vy: (isVivid ? -0.26 : -0.14) - Math.random() * (isVivid ? 0.42 : 0.28),
      alpha: (isVivid ? 0.38 : 0.25) + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
      sway: isVivid ? 0.26 : 0.14,
      color: palette[idx % palette.length],
    };
  });
}

function stopLoop() {
  if (rafId && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafId);
  }
  rafId = 0;
}

function syncSize(canvas) {
  const rect = canvas.getBoundingClientRect?.();
  const w = Math.max(1, Math.round(rect?.width || canvas.clientWidth || 640));
  const h = Math.max(1, Math.round(rect?.height || canvas.clientHeight || 120));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    initParticles(w, h);
  }
  return { w, h };
}

function startLoop() {
  stopLoop();
  if (!props.enabled) return;
  if (typeof requestAnimationFrame !== 'function') return;
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;

  const { w, h } = syncSize(canvas);
  if (particles.length === 0) {
    initParticles(w, h);
  }

  let lastTs = 0;
  const frameInterval = props.intensity === 'vivid' ? 22 : 32;
  const step = (ts) => {
    if (!props.enabled) {
      stopLoop();
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) {
      rafId = requestAnimationFrame(step);
      return;
    }
    if (ts - lastTs < frameInterval) {
      rafId = requestAnimationFrame(step);
      return;
    }
    lastTs = ts;

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    for (const p of particles) {
      const dx = p.vx + Math.sin(ts * 0.0014 + p.phase) * p.sway;
      p.x += dx;
      p.y += p.vy;
      if (p.y < -12) {
        p.y = ch + 10;
        p.x = Math.random() * cw;
      }
      if (p.x < -12) p.x = cw + 12;
      if (p.x > cw + 12) p.x = -12;

      const twinkle = 0.55 + 0.45 * Math.sin(ts * 0.003 + p.phase);
      const alpha = Math.min(1, p.alpha * twinkle);

      if (p.kind === 'bokeh' && typeof ctx.createRadialGradient === 'function') {
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        grad.addColorStop(0, p.color);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = alpha;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      if (p.kind === 'spark') {
        // Subtle upward streak + crisp pixel-diamond glint
        ctx.globalAlpha = alpha * 0.42;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.r * 0.65);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - dx * 5.5, p.y - p.vy * 5.5);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.r);
        ctx.lineTo(p.x + p.r * 0.85, p.y);
        ctx.lineTo(p.x, p.y + p.r);
        ctx.lineTo(p.x - p.r * 0.85, p.y);
        ctx.closePath();
        ctx.fill();
        continue;
      }

      // Midground glowing ember with soft halo in vivid mode
      if (props.intensity === 'vivid') {
        ctx.globalAlpha = alpha * 0.28;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(step);
  };

  rafId = requestAnimationFrame(step);
}

watch(
  () => [props.enabled, props.variant, props.intensity, props.count],
  () => {
    const canvas = canvasRef.value;
    if (canvas && props.enabled) {
      initParticles(canvas.width || 640, canvas.height || 120);
      startLoop();
    } else {
      stopLoop();
      const ctx = canvas?.getContext?.('2d');
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  },
);

onMounted(() => {
  const canvas = canvasRef.value;
  if (canvas && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (props.enabled && canvasRef.value) {
        syncSize(canvasRef.value);
      }
    });
    resizeObserver.observe(canvas);
  }
  startLoop();
});

onBeforeUnmount(() => {
  stopLoop();
  resizeObserver?.disconnect();
  resizeObserver = null;
});
</script>

<template>
  <canvas
    v-if="enabled"
    ref="canvasRef"
    data-banner-particles
    class="banner-particles-canvas"
    aria-hidden="true"
  />
</template>

<style scoped lang="scss">
.banner-particles-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
}
</style>
