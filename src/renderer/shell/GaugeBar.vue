<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';

// eslint-disable-next-line no-undef
const props = defineProps({
  label: { type: String, required: true },
  current: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  variant: { type: String, default: 'neutral' },
  badge: { type: String, default: '' },
  suffix: { type: String, default: '' },
  overchargeCap: { type: Number, default: null },
  compact: { type: Boolean, default: false },
  ghost: { type: Boolean, default: false },
  thresholdPct: { type: Number, default: null },
});

const pct = computed(() => {
  if (!props.max || props.max <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, (props.current / props.max) * 100));
});

const isOvercharged = computed(
  () => props.max > 0 && props.current > props.max,
);

const overchargePct = computed(() => {
  if (!isOvercharged.value) {
    return 0;
  }
  const cap =
    props.overchargeCap && props.overchargeCap > props.max
      ? props.overchargeCap
      : Math.floor(props.max * 1.5);
  const span = Math.max(1, cap - props.max);
  return Math.max(
    0,
    Math.min(100, ((props.current - props.max) / span) * 100),
  );
});

const ghostPct = ref(pct.value);
let ghostTimer = null;

watch(pct, (nextVal, prevVal) => {
  if (ghostTimer) {
    clearTimeout(ghostTimer);
    ghostTimer = null;
  }
  if (!props.ghost || nextVal >= prevVal) {
    ghostPct.value = nextVal;
    return;
  }
  ghostPct.value = prevVal;
  ghostTimer = setTimeout(() => {
    ghostTimer = null;
    ghostPct.value = nextVal;
  }, 220);
});

onBeforeUnmount(() => {
  if (ghostTimer) {
    clearTimeout(ghostTimer);
    ghostTimer = null;
  }
});
</script>

<template>
  <div
    class="era-gauge"
    :class="[`variant-${variant}`, { compact, 'is-overcharged': isOvercharged }]"
  >
    <div class="era-gauge-track">
      <div
        v-if="ghost"
        data-gauge-ghost
        class="era-gauge-ghost"
        :style="{ width: `${ghostPct}%` }"
      />
      <div
        class="era-gauge-fill"
        :class="{ 'is-empty': pct <= 0 }"
        :style="{ width: `${pct}%` }"
      />
      <div
        v-if="overchargePct > 0"
        data-gauge-overcharge
        class="era-gauge-overcharge"
        :style="{ width: `${overchargePct}%` }"
      />
      <div
        v-if="thresholdPct !== null && thresholdPct > 0 && thresholdPct < 100"
        data-gauge-threshold
        class="era-gauge-threshold"
        :style="{ left: `${thresholdPct}%` }"
      />
      <span class="era-gauge-label">{{ label }}</span>
    </div>
    <span class="era-gauge-val">
      <b v-if="badge">{{ badge }}</b>
      {{ current }}/{{ max }}
      <span v-if="suffix" class="era-gauge-suffix">{{ suffix }}</span>
    </span>
  </div>
</template>

<style scoped lang="scss">
.era-gauge {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 8px;
  margin-bottom: 5px;
  font-variant-numeric: tabular-nums;

  &:last-child {
    margin-bottom: 0;
  }
}

.era-gauge-track {
  position: relative;
  height: 18px;
  border-radius: 1px;
  overflow: hidden;
  background-color: #0b0910;
  background-image:
    linear-gradient(180deg, rgba(0, 0, 0, 0.56) 0 2px, transparent 2px),
    repeating-linear-gradient(
      90deg,
      transparent 0 11px,
      rgba(255, 255, 255, 0.055) 11px 12px
    );
  border: 1px solid rgba(207, 168, 107, 0.24);
  box-shadow:
    inset 0 1px 0 rgba(0, 0, 0, 0.88),
    inset 0 -1px 0 rgba(255, 255, 255, 0.06),
    0 1px 0 rgba(0, 0, 0, 0.55);

  .compact & {
    height: 16px;
  }
}

.era-gauge-ghost {
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  background: linear-gradient(
    90deg,
    rgba(255, 224, 212, 0.78),
    rgba(255, 142, 132, 0.85)
  );
  transition: width 420ms cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
  z-index: 0;
}

.era-gauge-fill {
  --gauge-start: #544d63;
  --gauge-end: #8c82a0;
  --gauge-glow: rgba(164, 152, 188, 0.45);
  position: relative;
  z-index: 1;
  height: 100%;
  transition: width 0.25s ease;
  background-image:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.42) 0 2px,
      rgba(255, 255, 255, 0.14) 2px 3px,
      transparent 3px
    ),
    linear-gradient(
      0deg,
      rgba(0, 0, 0, 0.44) 0 2px,
      rgba(0, 0, 0, 0.16) 2px 4px,
      transparent 4px
    ),
    repeating-linear-gradient(
      90deg,
      transparent 0 10px,
      rgba(0, 0, 0, 0.24) 10px 11px,
      rgba(255, 255, 255, 0.12) 11px 12px
    ),
    linear-gradient(90deg, var(--gauge-start), var(--gauge-end));
  box-shadow: inset 1px 0 0 rgba(255, 255, 255, 0.24);

  &::after {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 2px;
    background: rgba(255, 255, 255, 0.62);
    box-shadow: 0 0 6px 1px var(--gauge-glow);
    pointer-events: none;
  }

  &.is-empty::after {
    display: none;
  }
}

.variant-hp .era-gauge-fill {
  --gauge-start: #8f2230;
  --gauge-end: #e25360;
  --gauge-glow: rgba(242, 102, 114, 0.6);
}

.variant-sp .era-gauge-fill {
  --gauge-start: #1f4f8c;
  --gauge-end: #44a6ff;
  --gauge-glow: rgba(94, 184, 255, 0.6);
}

.variant-prestige .era-gauge-fill {
  --gauge-start: #7f591c;
  --gauge-end: #dfb052;
  --gauge-glow: rgba(241, 206, 122, 0.58);
}

.variant-ejac .era-gauge-fill {
  --gauge-start: #967725;
  --gauge-end: #ebd073;
  --gauge-glow: rgba(244, 218, 128, 0.55);
}

.variant-milk .era-gauge-fill {
  --gauge-start: #8d7f98;
  --gauge-end: #ece0f0;
  --gauge-glow: rgba(240, 228, 246, 0.52);
}

.variant-urine .era-gauge-fill {
  --gauge-start: #61741b;
  --gauge-end: #b7cf3c;
  --gauge-glow: rgba(192, 218, 72, 0.55);
}

.variant-urine-ready .era-gauge-fill {
  --gauge-start: #9e8414;
  --gauge-end: #f4e244;
  --gauge-glow: rgba(250, 232, 86, 0.72);
}

.era-gauge-overcharge {
  --over-start: #8b2be2;
  --over-end: #ff5ec4;
  --over-glow: rgba(255, 110, 214, 0.75);
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 2;
  transition: width 0.25s ease;
  background-image:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.48) 0 2px,
      rgba(255, 255, 255, 0.16) 2px 3px,
      transparent 3px
    ),
    linear-gradient(
      0deg,
      rgba(0, 0, 0, 0.36) 0 2px,
      transparent 4px
    ),
    repeating-linear-gradient(
      90deg,
      transparent 0 10px,
      rgba(0, 0, 0, 0.22) 10px 11px,
      rgba(255, 255, 255, 0.14) 11px 12px
    ),
    linear-gradient(90deg, var(--over-start), var(--over-end));
  box-shadow: inset 1px 0 0 rgba(255, 255, 255, 0.32);
  pointer-events: none;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      110deg,
      transparent 35%,
      rgba(255, 255, 255, 0.28) 50%,
      transparent 65%
    );
    background-size: 220% 100%;
    animation: era-overcharge-sheen 2.8s linear infinite;
  }

  &::after {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 2px;
    background: rgba(255, 255, 255, 0.85);
    box-shadow: 0 0 8px 1.5px var(--over-glow);
    pointer-events: none;
  }
}

@keyframes era-overcharge-sheen {
  0% {
    background-position: 180% 0;
  }
  100% {
    background-position: -60% 0;
  }
}

.variant-sp .era-gauge-overcharge {
  --over-start: #8b2be2;
  --over-end: #ff5ec4;
  --over-glow: rgba(255, 110, 214, 0.78);
}

.variant-sp.is-overcharged {
  .era-gauge-track {
    border-color: rgba(255, 110, 214, 0.62);
    box-shadow:
      inset 0 1px 0 rgba(0, 0, 0, 0.88),
      0 0 8px rgba(206, 78, 224, 0.36);
  }
  .era-gauge-val {
    color: #f4a8ff;
  }
  .era-gauge-suffix {
    display: inline-block;
    margin-left: 4px;
    padding: 0 5px;
    border-radius: 3px;
    font-size: calc(10.5px * var(--era-ui-scale, 1));
    font-weight: 700;
    color: #fff3fd;
    background: linear-gradient(90deg, rgba(139, 43, 226, 0.85), rgba(255, 94, 196, 0.85));
    border: 1px solid rgba(255, 174, 232, 0.55);
  }
}

.variant-prestige .era-gauge-overcharge {
  --over-start: #d95b16;
  --over-end: #fff0a8;
  --over-glow: rgba(255, 226, 128, 0.82);
}

.variant-prestige.is-overcharged {
  .era-gauge-track {
    border-color: rgba(255, 218, 108, 0.68);
    box-shadow:
      inset 0 1px 0 rgba(0, 0, 0, 0.88),
      0 0 8px rgba(242, 168, 52, 0.38);
  }
  .era-gauge-val {
    color: #ffe48a;
  }
  .era-gauge-suffix {
    display: inline-block;
    margin-left: 4px;
    padding: 0 5px;
    border-radius: 3px;
    font-size: calc(10.5px * var(--era-ui-scale, 1));
    font-weight: 700;
    color: #241300;
    background: linear-gradient(90deg, #f3a13b, #fff0a8);
    border: 1px solid rgba(255, 244, 196, 0.72);
  }
}

.era-gauge-threshold {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: repeating-linear-gradient(
    180deg,
    rgba(255, 246, 214, 0.78) 0 2px,
    rgba(0, 0, 0, 0.55) 2px 4px
  );
  z-index: 3;
  pointer-events: none;
}

.era-gauge-label {
  position: absolute;
  z-index: 3;
  inset: 0;
  padding: 0 6px;
  display: flex;
  align-items: center;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #ffffff;
  text-shadow:
    1px 1px 0 rgba(0, 0, 0, 0.96),
    -1px 0 0 rgba(0, 0, 0, 0.62),
    0 1px 2px rgba(0, 0, 0, 0.92);
  pointer-events: none;
}

.era-gauge-val {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #b4a9a2;
  min-width: 82px;
  text-align: right;
  white-space: nowrap;

  b {
    color: #ebe4de;
    font-weight: 600;
    margin-right: 4px;
  }
}
</style>
