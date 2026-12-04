<script setup>
import { computed } from 'vue';

import { getWardrobeIcon } from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  wardrobe: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const skinActions = computed(() => [
  { acc: 1, label: '一键穿戴整齐' },
  { acc: 2, label: '一键彻底全裸' },
  { acc: 3, label: '一键仅穿内衣' },
  {
    acc: 4,
    label: '打开专属衣橱',
    badge: `${props.wardrobe?.unlockedMain || 0} 时装 / ${props.wardrobe?.unlockedSpecial || 0} 配饰`,
    primary: true,
  },
  { acc: 5, label: '前往裁缝服饰商城' },
]);

const equipActions = computed(() => [
  { acc: 11, label: '更换 / 锻造 / 强化武装武器' },
  { acc: 12, label: '更换 / 锻造 / 强化战斗防具' },
  { acc: 13, label: '更换 / 强化饰品戒指' },
  { acc: 14, label: '随身 EX 战斗行囊管理' },
]);

function trigger(acc) {
  if (!props.inputEnabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-wardrobe-stage
    class="wardrobe-stage"
    aria-label="角色装备与专属衣橱"
    @click.stop
  >
    <div class="wb-top-bar">
      <div class="wb-stats">
        <span class="wb-name">{{ wardrobe.name || '角色' }}</span>
        <span class="wb-chip">Lv.{{ wardrobe.lv || 1 }}</span>
        <span class="wb-chip">攻 {{ wardrobe.atk || 0 }}</span>
        <span class="wb-chip">防 {{ wardrobe.def || 0 }}</span>
        <span v-if="wardrobe.gold" class="wb-chip is-gold">
          金币：{{ wardrobe.gold }}
        </span>
      </div>
      <button
        type="button"
        class="wb-exit-btn"
        data-wardrobe-acc="999"
        :disabled="!inputEnabled"
        @click="trigger(999)"
      >
        <span class="acc">[999]</span>
        返回上一页
      </button>
    </div>

    <div v-if="wardrobe.resonanceLine" class="wb-resonance">
      ★ {{ wardrobe.resonanceLine }}
    </div>

    <div class="wb-two-col">
      <section class="wb-card is-skin">
        <h2 class="wb-card-title">◆ 外观皮肤与专属衣橱</h2>
        <div class="wb-kv">
          <span>当前姿态</span>
          <b>【{{ wardrobe.clothText || '常服' }}】</b>
        </div>
        <div class="wb-kv">
          <span>主时装</span>
          <b>{{ wardrobe.mainGarb || '默认常服' }}</b>
        </div>
        <div class="wb-kv">
          <span>特别配饰</span>
          <b>{{ wardrobe.specialGarb || '无' }}</b>
        </div>
        <div class="wb-btn-list">
          <button
            v-for="act in skinActions"
            :key="`skin-${act.acc}`"
            type="button"
            class="wb-act-btn maou-sheen-btn"
            :data-wardrobe-acc="act.acc"
            :class="{ 'is-primary': act.primary }"
            :disabled="!inputEnabled"
            @click="trigger(act.acc)"
          >
            <span class="wb-act-main">
              <img
                v-if="getWardrobeIcon(act.acc)"
                :src="getWardrobeIcon(act.acc)"
                alt=""
                class="wb-act-icon"
              />
              <span class="acc">[{{ act.acc }}]</span>
              <span>{{ act.label }}</span>
            </span>
            <span v-if="act.badge" class="wb-act-badge">{{ act.badge }}</span>
          </button>
        </div>
      </section>

      <section class="wb-card is-equip">
        <h2 class="wb-card-title">◆ 战斗装备与随身行囊</h2>
        <div class="wb-kv">
          <span>武装武器</span>
          <b>{{ wardrobe.weaponText || '默认武装' }}</b>
        </div>
        <div class="wb-kv">
          <span>战斗防具</span>
          <b>{{ wardrobe.armorText || '无' }}</b>
        </div>
        <div class="wb-kv">
          <span>饰品戒指</span>
          <b>{{ wardrobe.ringText || '无' }}</b>
        </div>
        <div class="wb-kv">
          <span>随身行囊</span>
          <b>{{ wardrobe.exBagText || '空' }}</b>
        </div>
        <div class="wb-btn-list">
          <button
            v-for="act in equipActions"
            :key="`eq-${act.acc}`"
            type="button"
            class="wb-act-btn maou-sheen-btn"
            :data-wardrobe-acc="act.acc"
            :disabled="!inputEnabled"
            @click="trigger(act.acc)"
          >
            <span class="wb-act-main">
              <img
                v-if="getWardrobeIcon(act.acc)"
                :src="getWardrobeIcon(act.acc)"
                alt=""
                class="wb-act-icon"
              />
              <span class="acc">[{{ act.acc }}]</span>
              <span>{{ act.label }}</span>
            </span>
          </button>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped lang="scss">
.wardrobe-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-right: 4px;
}

.wb-top-bar {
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

.wb-stats {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.wb-name {
  font-size: calc(15px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
  margin-right: 4px;
}

.wb-chip {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #d8cfc8;

  &.is-gold {
    background: rgba(240, 190, 103, 0.16);
    border-color: rgba(240, 190, 103, 0.42);
    color: #ffe399;
  }
}

.wb-exit-btn {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  border: 1px solid rgba(226, 92, 108, 0.5);
  background: rgba(58, 22, 30, 0.82);
  color: #ffd0d7;
  cursor: pointer;

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.wb-resonance {
  padding: 7px 12px;
  border-radius: 4px;
  background: rgba(28, 24, 42, 0.86);
  border: 1px solid rgba(136, 221, 255, 0.34);
  color: #bfeaff;
  font-size: calc(12px * var(--era-ui-scale, 1));
}

.wb-two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.wb-card {
  padding: 12px 14px;
  border-radius: 5px;
  background: rgba(18, 14, 25, 0.86);
  border: 1px solid rgba(207, 168, 107, 0.24);
  display: flex;
  flex-direction: column;
  gap: 7px;

  &.is-skin {
    border-top: 3px solid #ffaaee;
  }

  &.is-equip {
    border-top: 3px solid #88ddff;
  }
}

.wb-card-title {
  margin: 0 0 4px;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.wb-kv {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #a89d96;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);

  b {
    color: #ece5df;
    font-weight: 600;
    text-align: right;
  }
}

.wb-btn-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 6px;
}

.wb-act-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 7px 10px;
  border-radius: 4px;
  text-align: left;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  background: rgba(28, 23, 37, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.28);
  color: #ebe4de;
  cursor: pointer;
  transition: all 0.12s;

  &.is-primary {
    border-color: rgba(255, 170, 238, 0.55);
    background: rgba(46, 26, 48, 0.88);
    color: #ffd8f6;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(40, 33, 52, 0.96);
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
}

.wb-act-main {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.wb-act-badge {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(255, 170, 238, 0.14);
  border: 1px solid rgba(255, 170, 238, 0.35);
  color: #ffd8f6;
  flex: none;
}

.acc {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  flex: none;
}

@media (max-width: 960px) {
  .wb-two-col {
    grid-template-columns: 1fr;
  }
}

.wb-act-main {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.wb-act-icon {
  width: 20px;
  height: 20px;
  border-radius: 3px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}
</style>
