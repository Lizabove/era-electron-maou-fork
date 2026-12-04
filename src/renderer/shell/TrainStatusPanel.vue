<script setup>
import { computed, onBeforeUnmount, reactive, watch } from 'vue';

import GaugeBar from '@/renderer/shell/GaugeBar.vue';
import { getJuelIcon } from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  status: { type: Object, required: true },
});

const header = computed(() => props.status?.header || {});
const specialGauges = computed(() => props.status?.specialGauges || []);
const exCounters = computed(() => props.status?.exCounters || []);
const sceneTags = computed(() => props.status?.sceneTags || []);
const equipTags = computed(() => props.status?.equipTags || []);
const physicalPalam = computed(() => props.status?.physicalPalam || []);
const mentalPalam = computed(() => props.status?.mentalPalam || []);
const denialPalam = computed(() => props.status?.denialPalam || null);

const prevComLabel = computed(() =>
  String(header.value.prevComName || '').trim(),
);

// Layer 2: Non-blocking numeric delta & fresh-tag feedback
const palamSurges = reactive({});
const freshTagKeys = reactive({});
const timers = new Map();
let prevPalamSnapshot = null;
let prevTagSnapshot = null;
let surgeSeq = 0;

function scheduleClear(key, fn, delayMs) {
  if (timers.has(key)) {
    clearTimeout(timers.get(key));
  }
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key);
      fn();
    }, delayMs),
  );
}

function collectPalamSnapshot() {
  const map = new Map();
  for (const ax of [...physicalPalam.value, ...mentalPalam.value]) {
    map.set(ax.id, { cur: Number(ax.cur || 0), lv: Number(ax.lv || 0) });
  }
  if (denialPalam.value) {
    map.set(100, { cur: Number(denialPalam.value.cur || 0), lv: 0 });
  }
  return map;
}

function collectTagSnapshot() {
  const map = new Map();
  for (const tag of sceneTags.value) {
    map.set(`scene:${tag}`, 1);
  }
  for (const tag of equipTags.value) {
    map.set(`equip:${tag}`, 1);
  }
  for (const ex of exCounters.value) {
    map.set(`ex:${ex.id}`, Number(ex.count || 0));
  }
  return map;
}

watch(
  () => props.status,
  () => {
    const nextPalam = collectPalamSnapshot();
    if (prevPalamSnapshot) {
      for (const [id, curInfo] of nextPalam.entries()) {
        const oldInfo = prevPalamSnapshot.get(id);
        if (!oldInfo) continue;
        const delta = curInfo.cur - oldInfo.cur;
        const lvUp = curInfo.lv > oldInfo.lv;
        if (delta > 0 || lvUp) {
          surgeSeq += 1;
          palamSurges[id] = {
            delta: delta > 0 ? delta : 0,
            big: delta >= 200 || lvUp,
            seq: surgeSeq,
          };
          scheduleClear(
            `palam:${id}`,
            () => {
              delete palamSurges[id];
            },
            760,
          );
        }
      }
    }
    prevPalamSnapshot = nextPalam;

    const nextTags = collectTagSnapshot();
    if (prevTagSnapshot) {
      for (const [k, val] of nextTags.entries()) {
        const oldVal = prevTagSnapshot.get(k);
        if (oldVal === undefined || val > oldVal) {
          freshTagKeys[k] = true;
          scheduleClear(
            `tag:${k}`,
            () => {
              delete freshTagKeys[k];
            },
            680,
          );
        }
      }
    }
    prevTagSnapshot = nextTags;
  },
  { immediate: true, deep: true },
);

onBeforeUnmount(() => {
  for (const timer of timers.values()) {
    clearTimeout(timer);
  }
  timers.clear();
});
</script>

<template>
  <div data-train-status-panel class="train-status-panel">
    <section class="ts-card ts-header-card">
      <div class="ts-target-row">
        <span class="ts-target-name">
          {{ header.targetCallname || header.targetName || '目标' }}
        </span>
        <span v-if="header.clothText" class="ts-cloth-chip">
          【{{ header.clothText }}】
        </span>
      </div>
      <div class="ts-meta-row">
        <span class="ts-trainer" :class="{ 'is-assi': header.isAssiPlay }">
          执行：{{ header.isAssiPlay ? '助手 ' : '魔王 '
          }}{{ header.playerName || '魔王' }}
        </span>
        <span v-if="prevComLabel" class="ts-prev-com">
          上次：{{ prevComLabel }}
        </span>
      </div>
    </section>

    <section
      v-if="
        sceneTags.length > 0 || equipTags.length > 0 || exCounters.length > 0
      "
      class="ts-card ts-tags-card"
    >
      <div v-if="sceneTags.length > 0" class="ts-tag-group">
        <span class="ts-tag-title">场景</span>
        <div class="ts-chip-list">
          <span
            v-for="tag in sceneTags"
            :key="`scene-${tag}`"
            class="ts-chip is-scene" :class="{ 'is-tag-fresh': Boolean(freshTagKeys[`scene:${tag}`]) }"
          >
            {{ tag }}
          </span>
        </div>
      </div>
      <div v-if="equipTags.length > 0" class="ts-tag-group">
        <span class="ts-tag-title">使用中</span>
        <div class="ts-chip-list">
          <span
            v-for="tag in equipTags"
            :key="`equip-${tag}`"
            class="ts-chip is-equip" :class="{ 'is-tag-fresh': Boolean(freshTagKeys[`equip:${tag}`]) }"
          >
            {{ tag }}
          </span>
        </div>
      </div>
      <div v-if="exCounters.length > 0" class="ts-tag-group">
        <span class="ts-tag-title">绝顶计数</span>
        <div class="ts-chip-list">
          <span
            v-for="ex in exCounters"
            :key="`ex-${ex.id}`"
            class="ts-chip is-ex" :class="{ 'is-tag-fresh': Boolean(freshTagKeys[`ex:${ex.id}`]) }"
          >
            {{ ex.label }}：{{ ex.count }}次
          </span>
        </div>
      </div>
    </section>

    <section v-if="specialGauges.length > 0" class="ts-card ts-gauges-card">
      <div class="ts-sec-head">特殊计量槽</div>
      <GaugeBar
        v-for="gauge in specialGauges"
        :key="gauge.id || gauge.label"
        :label="gauge.label"
        :current="gauge.cur"
        :max="gauge.max"
        :variant="gauge.variant || 'ejac'"
        :suffix="gauge.suffix || ''"
        :threshold-pct="gauge.thresholdPct ?? null"
        compact
      />
    </section>

    <section class="ts-card ts-palam-card">
      <div class="ts-palam-sec-title is-physical">
        ◆ 身体反应 ({{ physicalPalam.length }} 轴)
      </div>
      <div class="ts-palam-list">
        <div
          v-for="axis in physicalPalam"
          :key="`phys-${axis.id}`"
          class="ts-palam-row is-physical"
          :class="{
            'is-surging': Boolean(palamSurges[axis.id]),
            'is-big-surge': Boolean(palamSurges[axis.id]?.big),
          }"
          :data-palam-id="axis.id"
          data-tooltip-only="true"
          :title="`${axis.label} ${axis.displayText}`"
        >
          <div class="ts-palam-track">
            <div class="ts-palam-bar-clip">
              <div
                class="ts-palam-fill is-physical"
                :class="{ 'is-empty': !(axis.pct > 0) }"
                :style="{ width: `${axis.pct}%` }"
              />
            </div>
            <span class="ts-palam-name">{{ axis.label }}</span>
            <span class="ts-palam-lv">Lv.{{ axis.lv }}</span>
            <span
              v-if="palamSurges[axis.id]?.delta > 0"
              :key="`fd-${palamSurges[axis.id].seq}`"
              data-palam-float-delta
              class="ts-float-delta is-physical"
            >
              +{{ palamSurges[axis.id].delta }}
            </span>
          </div>
          <span class="ts-palam-val">
            {{ axis.cur }}/{{ axis.next === null ? 'MAX' : axis.next }}
          </span>
        </div>
      </div>

      <div class="ts-palam-sec-title is-mental">
        ◇ 心理状态 ({{ mentalPalam.length }} 轴)
      </div>
      <div class="ts-palam-list">
        <div
          v-for="axis in mentalPalam"
          :key="`ment-${axis.id}`"
          class="ts-palam-row is-mental"
          :class="{
            'is-surging': Boolean(palamSurges[axis.id]),
            'is-big-surge': Boolean(palamSurges[axis.id]?.big),
          }"
          :data-palam-id="axis.id"
          data-tooltip-only="true"
          :title="`${axis.label} ${axis.displayText}`"
        >
          <div class="ts-palam-track">
            <div class="ts-palam-bar-clip">
              <div
                class="ts-palam-fill is-mental"
                :class="{ 'is-empty': !(axis.pct > 0) }"
                :style="{ width: `${axis.pct}%` }"
              />
            </div>
            <span class="ts-palam-name">{{ axis.label }}</span>
            <span class="ts-palam-lv">Lv.{{ axis.lv }}</span>
            <span
              v-if="palamSurges[axis.id]?.delta > 0"
              :key="`fd-${palamSurges[axis.id].seq}`"
              data-palam-float-delta
              class="ts-float-delta is-mental"
            >
              +{{ palamSurges[axis.id].delta }}
            </span>
          </div>
          <span class="ts-palam-val">
            {{ axis.cur }}/{{ axis.next === null ? 'MAX' : axis.next }}
          </span>
        </div>
      </div>

      <div
        v-if="denialPalam"
        class="ts-denial-alert"
        :class="{ 'is-surging': Boolean(palamSurges[100]) }"
        data-palam-id="100"
      >
        <span class="ts-denial-label"><img v-if="getJuelIcon(100)" :src="getJuelIcon(100)" alt="" class="ts-denial-orb" />{{ denialPalam.label }}</span>
        <span class="ts-denial-val">
          {{ denialPalam.cur }}
          <span
            v-if="palamSurges[100]?.delta > 0"
            :key="`fd-${palamSurges[100].seq}`"
            data-palam-float-delta
            class="ts-float-delta is-denial"
          >
            +{{ palamSurges[100].delta }}
          </span>
        </span>
      </div>
    </section>
  </div>
</template>

<style scoped lang="scss">
.train-status-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #e6ddd6;
}

.ts-card {
  padding: 8px 10px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.028);
  border: 1px solid rgba(218, 195, 152, 0.16);
}

.ts-target-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.ts-target-name {
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.ts-cloth-chip {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.14);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #f1d399;
}

.ts-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #b4a9a2;
}

.ts-trainer {
  color: #87cefa;

  &.is-assi {
    color: #ff79b0;
  }
}

.ts-prev-com {
  color: #c8bdb4;
  max-width: 170px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ts-tags-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ts-tag-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ts-tag-title,
.ts-sec-head {
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #cfa86b;
  letter-spacing: 0.4px;
}

.ts-sec-head {
  margin-bottom: 5px;
}

.ts-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.ts-chip {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  line-height: 1.45;

  &.is-scene {
    background: rgba(255, 20, 147, 0.16);
    border: 1px solid rgba(255, 105, 180, 0.48);
    color: #ffb8dd;
  }

  &.is-equip {
    background: rgba(166, 106, 199, 0.18);
    border: 1px solid rgba(196, 134, 232, 0.44);
    color: #ebd4ff;
  }

  &.is-ex {
    background: rgba(255, 165, 0, 0.16);
    border: 1px solid rgba(255, 180, 70, 0.45);
    color: #ffe0a3;
  }
}

.ts-palam-sec-title {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  margin: 0 0 5px;
  letter-spacing: 0.4px;

  &.is-physical {
    color: #6ab4f0;
  }

  &.is-mental {
    color: #c891e8;
    margin-top: 9px;
  }
}

.ts-palam-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ts-palam-row {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 6px;
  font-variant-numeric: tabular-nums;
}

.ts-palam-track {
  position: relative;
  height: 17px;
  border-radius: 1px;
  overflow: visible;
  background-color: #0b0910;
  background-image:
    linear-gradient(180deg, rgba(0, 0, 0, 0.56) 0 2px, transparent 2px),
    repeating-linear-gradient(
      90deg,
      transparent 0 11px,
      rgba(255, 255, 255, 0.055) 11px 12px
    );
  border: 1px solid rgba(207, 168, 107, 0.22);
  box-shadow:
    inset 0 1px 0 rgba(0, 0, 0, 0.88),
    inset 0 -1px 0 rgba(255, 255, 255, 0.055),
    0 1px 0 rgba(0, 0, 0, 0.52);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 5px;
}

.ts-palam-bar-clip {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 1px;
  pointer-events: none;
}

.ts-palam-fill {
  --palam-start: #225482;
  --palam-end: #4aa3e6;
  --palam-glow: rgba(98, 188, 255, 0.62);
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1);
  background-image:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.4) 0 2px,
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
    linear-gradient(90deg, var(--palam-start), var(--palam-end));
  box-shadow: inset 1px 0 0 rgba(255, 255, 255, 0.22);

  &::after {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 2px;
    background: rgba(255, 255, 255, 0.62);
    box-shadow: 0 0 6px 1px var(--palam-glow);
    pointer-events: none;
  }

  &.is-empty::after {
    display: none;
  }

  &.is-physical {
    --palam-start: #21578a;
    --palam-end: #4aa4e8;
    --palam-glow: rgba(102, 190, 255, 0.64);
  }

  &.is-mental {
    --palam-start: #68338a;
    --palam-end: #bd7be3;
    --palam-glow: rgba(206, 146, 245, 0.64);
  }
}

.ts-palam-name,
.ts-palam-lv {
  position: relative;
  z-index: 1;
  font-size: calc(11px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #ffffff;
  text-shadow:
    1px 1px 0 rgba(0, 0, 0, 0.96),
    -1px 0 0 rgba(0, 0, 0, 0.62),
    0 1px 2px rgba(0, 0, 0, 0.92);
}

.ts-palam-lv {
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  color: #f3e8d6;
}

.ts-palam-val {
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #b4a9a2;
  min-width: 78px;
  text-align: right;
  white-space: nowrap;
}

.ts-denial-alert {
  margin-top: 8px;
  padding: 5px 8px;
  border-radius: 3px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(184, 52, 68, 0.22);
  border: 1px solid rgba(235, 92, 108, 0.56);
  color: #ffc8cf;
  font-weight: 700;
}

.ts-chip.is-tag-fresh {
  animation: maou-tag-pulse 620ms cubic-bezier(0.22, 1, 0.36, 1) 1;
}

.ts-palam-row {
  position: relative;

  &.is-physical {
    --maou-surge-color: rgba(106, 180, 240, 0.78);
  }

  &.is-mental {
    --maou-surge-color: rgba(200, 145, 232, 0.8);
  }

  &.is-surging .ts-palam-track {
    border-color: var(--maou-surge-color);
    animation: maou-bar-glow 620ms ease-out 1;
  }

  &.is-big-surge .ts-palam-track {
    box-shadow: 0 0 10px 1px var(--maou-surge-color);
  }
}

.ts-palam-track {
  overflow: visible;
}

.ts-palam-fill {
  border-radius: 1px;
  transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.ts-float-delta {
  position: absolute;
  right: 4px;
  top: -8px;
  z-index: 4;
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  pointer-events: none;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.95);
  animation: maou-float-delta 720ms cubic-bezier(0.22, 1, 0.36, 1) forwards;

  &.is-physical {
    color: #9ed4ff;
  }

  &.is-mental {
    color: #f0c8ff;
  }

  &.is-denial {
    position: relative;
    top: 0;
    right: 0;
    margin-left: 5px;
    color: #ff9eaa;
  }
}

.ts-denial-alert {
  --maou-surge-color: rgba(235, 92, 108, 0.82);

  &.is-surging {
    animation: maou-bar-glow 650ms ease-out 1;
  }
}

.ts-denial-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.ts-denial-orb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}
</style>
