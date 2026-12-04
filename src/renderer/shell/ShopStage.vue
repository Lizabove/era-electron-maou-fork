<script setup>
import { computed, ref } from 'vue';

import { getShopIcon, stripShellEmoji } from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  shop: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const ownedExpanded = ref(false);

const tabs = computed(() => props.shop?.tabs || []);
const sections = computed(() => props.shop?.sections || []);
const ownedSummary = computed(() => props.shop?.ownedSummary || []);
const subtitleChips = computed(() => props.shop?.subtitleChips || []);

const visibleOwned = computed(() =>
  ownedExpanded.value ? ownedSummary.value : ownedSummary.value.slice(0, 12),
);

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section data-shop-stage class="shop-stage" aria-label="黑市商店" @click.stop>
    <div class="shop-top-bar">
      <div class="shop-tabs">
        <button
          v-for="tab in tabs"
          :key="`shop-tab-${tab.acc}`"
          type="button"
          class="shop-tab-btn maou-sheen-btn"
          :class="{
            'is-active': Boolean(tab.active),
            'cursor-default': Boolean(tab.active),
            'is-exit': Boolean(tab.isExit),
          }"
          :disabled="!inputEnabled || Boolean(tab.active)"
          @click="trigger(tab.acc, Boolean(tab.active))"
        >
          <img
            v-if="!tab.isExit && getShopIcon(tab.label)"
            :src="getShopIcon(tab.label)"
            alt=""
            class="shop-tab-icon"
          />
          <span class="acc">[{{ tab.acc }}]</span>
          <span>{{ tab.label }}</span>
        </button>
      </div>
      <div class="shop-meta">
        <span class="gold-chip">{{ shop.currencyLabel || '金币' }}：{{ shop.gold || '0 G' }}</span>
        <span v-for="chip in subtitleChips" :key="chip" class="meta-chip">
          {{ chip }}
        </span>
      </div>
    </div>

    <div v-if="shop.bonusSummary" class="shop-bonus-strip">
      ★ {{ stripShellEmoji(shop.bonusSummary) }}
    </div>

    <div v-if="ownedSummary.length > 0" class="owned-box">
      <div class="owned-head">
        <span class="owned-title">
          <img
            v-if="getShopIcon('owned')"
            :src="getShopIcon('owned')"
            alt=""
            class="shop-owned-icon"
          />
          <span>已持有库存 ({{ ownedSummary.length }} 项)</span>
        </span>
        <button
          v-if="ownedSummary.length > 12"
          type="button"
          class="owned-toggle-btn"
          @click="ownedExpanded = !ownedExpanded"
        >
          {{ ownedExpanded ? '收起' : `展开全部 (${ownedSummary.length})` }}
        </button>
      </div>
      <div class="owned-chips">
        <span
          v-for="item in visibleOwned"
          :key="`own-${item.id}-${item.label}`"
          class="owned-chip"
          data-tooltip-only="true"
          :title="stripShellEmoji(item.tooltip || item.label)"
        >
          {{ item.label }}
        </span>
      </div>
    </div>

    <div class="shop-shelves">
      <div v-if="sections.length === 0" class="shop-empty">
        当前货架暂无商品
      </div>
      <section v-for="sec in sections" :key="sec.title" class="shelf-section">
        <h2 class="shelf-title">▌{{ sec.title }}</h2>
        <div class="shelf-grid">
          <button
            v-for="item in sec.items"
            :key="`shop-item-${item.acc}`"
            type="button"
            class="item-card maou-sheen-btn"
            :data-shop-acc="item.acc"
            :class="{
              'is-unaffordable': !item.affordable,
              'is-upgrade': Boolean(item.isUpgrade),
              'is-active-merit': Boolean(item.isActive),
            }"
            :disabled="!inputEnabled || Boolean(item.disabled)"
            :title="item.tooltip || item.name"
            @click="trigger(item.acc, Boolean(item.disabled))"
          >
            <div class="item-head">
              <span class="item-name">
                <span class="acc">[{{ item.acc }}]</span>
                {{ item.name }}
              </span>
              <span v-if="item.owned > 0" class="owned-badge">
                x{{ item.owned }}
              </span>
            </div>
            <div class="item-foot">
              <span
                class="item-price"
                :class="{ 'is-short': !item.affordable }"
              >
                {{ item.priceText }}
              </span>
              <span v-if="item.note" class="item-note">{{ item.note }}</span>
            </div>
          </button>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped lang="scss">
.shop-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 4px;
}

.shop-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 9px 12px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.3);
}

.shop-tabs,
.shop-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.shop-tab-btn {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(28, 22, 36, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.32);
  color: #e6ddd6;
  cursor: pointer;
  transition: all 0.12s;

  &.is-active {
    background: rgba(207, 168, 107, 0.22);
    border-color: #cfa86b;
    color: #fff6e0;
    font-weight: 700;
    cursor: default;
  }

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.5);
    background: rgba(58, 22, 30, 0.82);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.18);
  }

  &:disabled:not(.is-active) {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.gold-chip {
  font-family: Consolas, monospace;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 3px;
  background: rgba(240, 190, 103, 0.16);
  border: 1px solid rgba(240, 190, 103, 0.45);
  color: #ffe399;
}

.meta-chip {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #d6cbc3;
}

.shop-bonus-strip {
  padding: 7px 12px;
  border-radius: 4px;
  background: rgba(34, 26, 44, 0.86);
  border: 1px solid rgba(136, 221, 255, 0.36);
  color: #bfeaff;
  font-size: calc(12px * var(--era-ui-scale, 1));
}

.owned-box {
  padding: 8px 11px;
  border-radius: 5px;
  background: rgba(16, 13, 22, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.11);
}

.owned-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.owned-title {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #cfa86b;
}

.owned-toggle-btn {
  background: none;
  border: 1px solid rgba(207, 168, 107, 0.35);
  border-radius: 3px;
  padding: 1px 7px;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #e4d8ce;
  cursor: pointer;

  &:hover {
    border-color: #cfa86b;
    color: #fff2d6;
  }
}

.owned-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.owned-chip {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 7px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.11);
  color: #cfc5be;
}

.shop-shelves {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.shop-empty {
  padding: 16px;
  text-align: center;
  color: #9e938d;
  font-size: calc(13px * var(--era-ui-scale, 1));
}

.shelf-title {
  margin: 0 0 7px;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f1d399;
}

.shelf-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.item-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 9px 11px;
  border-radius: 5px;
  text-align: left;
  font-family: inherit;
  background: rgba(23, 19, 30, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.24);
  border-left: 3px solid #6da9e8;
  color: #ece5df;
  cursor: pointer;
  transition: all 0.12s;

  &.is-upgrade {
    border-left-color: #ffa07a;
    background: rgba(34, 22, 30, 0.88);
  }

  &.is-unaffordable {
    border-left-color: #7f7f7f;
    opacity: 0.78;
  }

  &:hover:not(:disabled) {
    background: rgba(36, 29, 46, 0.96);
    border-color: #cfa86b;
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
    transform: none;
  }
}

.item-head,
.item-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.item-name {
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #f4ece5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.owned-badge {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 0 5px;
  border-radius: 3px;
  background: rgba(78, 201, 139, 0.16);
  border: 1px solid rgba(78, 201, 139, 0.4);
  color: #a8f0c8;
  flex: none;
}

.item-price {
  font-family: Consolas, monospace;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #f1d399;

  &.is-short {
    color: #e68a94;
  }
}

.item-note {
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #a89d96;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.acc {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  margin-right: 4px;
}

@media (max-width: 1120px) {
  .shelf-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .shelf-grid {
    grid-template-columns: 1fr;
  }
}

.shop-tab-btn,
.owned-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.shop-tab-icon,
.shop-owned-icon {
  width: 16px;
  height: 16px;
  border-radius: 3px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}

.item-card.is-active-merit {
  border-color: rgba(108, 224, 152, 0.62);
  background: linear-gradient(
    180deg,
    rgba(24, 52, 36, 0.92),
    rgba(16, 34, 24, 0.94)
  );
}
</style>
