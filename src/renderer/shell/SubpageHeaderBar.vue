<script setup>
import { computed } from 'vue';

import {
  getRealmBannerKey,
  getSubpageBanner,
  SHELL_BANNERS,
} from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  header: { type: Object, required: true },
  activeAccelerators: { type: Array, default: null },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const quickActions = computed(() => {
  const list = props.header?.quickActions || [];
  if (!Array.isArray(props.activeAccelerators)) {
    return list;
  }
  const activeSet = new Set(props.activeAccelerators.map((x) => String(x)));
  return list.filter((act) => activeSet.has(String(act.acc)));
});
const invasionRegions = computed(() =>
  props.header?.kind === 'invasion' ? props.header?.regions || [] : [],
);
const activeRealmBanner = computed(() =>
  props.header?.kind === 'invasion'
    ? getRealmBannerKey(invasionRegions.value)
    : '',
);
const activeGenericBanner = computed(() =>
  props.header?.kind === 'generic'
    ? getSubpageBanner(props.header?.subpage)
    : '',
);
const REALM_BANNER_LAYERS = [
  { key: 'realm_human', src: SHELL_BANNERS.realm_human },
  { key: 'realm_elf', src: SHELL_BANNERS.realm_elf },
  { key: 'realm_dragon', src: SHELL_BANNERS.realm_dragon },
  { key: 'realm_heaven', src: SHELL_BANNERS.realm_heaven },
  { key: 'realm_palace', src: SHELL_BANNERS.realm_palace },
];

const metaChips = computed(() => {
  const h = props.header || {};
  const chips = [];
  if (h.kind === 'shop') {
    if (h.gold) chips.push(`金币：${h.gold}`);
    chips.push(`技巧 Lv.${h.techLv || 0}`);
    if (h.unlockProgress) chips.push(h.unlockProgress);
  } else if (h.kind === 'ablup') {
    chips.push(`对象：${h.name || ''}`);
    chips.push(`Lv.${h.lv || 0}`);
    if (h.mark3 > 0) chips.push(`反抗刻印 Lv.${h.mark3}`);
  } else if (h.kind === 'wardrobe') {
    chips.push(`攻 ${h.atk || 0} / 防 ${h.def || 0}`);
    if (h.clothText) chips.push(`姿态：${h.clothText}`);
    chips.push(`时装 ${h.unlockedMain || 0} / 配饰 ${h.unlockedSpecial || 0}`);
  } else if (h.kind === 'save' || h.kind === 'load') {
    chips.push(`第 ${h.page || 1}/${h.totalPages || 5} 页`);
    chips.push(`本页已存 ${h.occupiedCount || 0} 槽`);
    if (h.hasAutosave) chips.push('含自动档 [99]');
  } else if (h.kind === 'generic' && Array.isArray(h.chips)) {
    for (const c of h.chips) {
      if (c) chips.push(String(c));
    }
  } else if (h.kind === 'invasion') {
    if (h.lvCapText) chips.push(h.lvCapText);
    if (h.monsterCount !== undefined && h.monsterCount !== null) {
      chips.push(`兵力 ${h.monsterCount} 只`);
    }
  }
  return chips;
});

function onActionClick(act) {
  if (!props.inputEnabled || act.disabled) {
    return;
  }
  emit('trigger-action', Number(act.acc));
}
</script>

<template>
  <section
    data-subpage-header
    class="subpage-header-bar"
    :class="{ 'has-realm-banner': Boolean(activeRealmBanner || activeGenericBanner) }"
    :data-realm-banner="activeRealmBanner || undefined"
    @click.stop
  >
    <div v-if="activeRealmBanner" class="sp-realm-bg" aria-hidden="true">
      <img
        v-for="layer in REALM_BANNER_LAYERS"
        :key="layer.key"
        :src="layer.src"
        alt=""
        class="maou-banner-layer"
        :class="{ 'is-visible': activeRealmBanner === layer.key }"
      />
      <div class="sp-realm-scrim" />
    </div>
    <div
      v-else-if="activeGenericBanner"
      class="sp-realm-bg"
      data-generic-banner
      aria-hidden="true"
    >
      <img
        :src="activeGenericBanner"
        alt=""
        class="maou-banner-layer is-visible"
      />
      <div class="sp-realm-scrim" />
    </div>
    <div class="sp-left-col">
      <div v-if="metaChips.length > 0" class="sp-meta-row">
        <span v-for="chip in metaChips" :key="chip" class="sp-chip">
          {{ chip }}
        </span>
      </div>
      <div v-if="invasionRegions.length > 0" class="sp-regions-row">
        <span
          v-for="reg in invasionRegions"
          :key="reg.label"
          class="sp-region-pill"
          :class="{ 'is-done': reg.pct >= 100 }"
          data-tooltip-only="true"
          :title="`${reg.label}：${reg.cur}/${reg.max}`"
        >
          <span class="reg-name">{{ reg.label }}</span>
          <span class="reg-pct">{{ reg.pct }}%</span>
        </span>
      </div>
    </div>
    <div v-if="quickActions.length > 0" class="sp-actions-row">
      <button
        v-for="act in quickActions"
        :key="`sp-act-${act.acc}`"
        type="button"
        class="sp-action-btn maou-sheen-btn"
        :class="{
          'is-primary': act.accent === 'primary',
          'is-exit': Boolean(act.isExit),
        }"
        :disabled="!inputEnabled || Boolean(act.disabled)"
        @click="onActionClick(act)"
      >
        <span class="acc">[{{ act.acc }}]</span>
        <span>{{ act.label }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped lang="scss">
.subpage-header-bar {
  flex: none;
  margin-bottom: 8px;
  padding: 8px 12px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.86);
  border: 1px solid rgba(207, 168, 107, 0.28);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.sp-left-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.sp-meta-row,
.sp-regions-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.sp-chip {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.12);
  border: 1px solid rgba(207, 168, 107, 0.3);
  color: #f1d399;
}

.sp-region-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 7px;
  border-radius: 3px;
  background: rgba(100, 149, 237, 0.12);
  border: 1px solid rgba(100, 149, 237, 0.36);
  color: #cfe0ff;

  &.is-done {
    background: rgba(78, 201, 139, 0.14);
    border-color: rgba(78, 201, 139, 0.45);
    color: #b4f5d2;
  }
}

.reg-pct {
  font-family: Consolas, monospace;
  font-weight: 700;
}

.sp-actions-row {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.sp-action-btn {
  padding: 3px 9px;
  border-radius: 3px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(26, 21, 34, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #ebe4de;
  cursor: pointer;
  transition: all 0.12s;

  &.is-primary {
    border-color: rgba(124, 252, 0, 0.52);
    background: rgba(28, 46, 26, 0.84);
    color: #d4ffa8;
  }

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.48);
    background: rgba(58, 22, 30, 0.8);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.2);
    color: #fff6e6;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.acc {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  margin-right: 3px;
}

.subpage-header-bar.has-realm-banner {
  position: relative;
  overflow: hidden;
  min-height: 76px;
}

.sp-realm-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.sp-realm-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(14, 11, 20, 0.9) 0%,
    rgba(16, 12, 22, 0.72) 55%,
    rgba(14, 11, 20, 0.88) 100%
  );
  z-index: 1;
}

.sp-left-col,
.sp-actions-row {
  position: relative;
  z-index: 2;
}
</style>
