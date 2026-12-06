<script setup>
import { computed, ref } from 'vue';

import {
  getBadgeIcon,
  getConsumableIcon,
  getHubIcon,
  getMaterialIcon,
  getStrategyIcon,
  getSubpageBanner,
  getTrainItemIcon,
  getTreasuryIcon,
  stripShellEmoji,
} from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  treasury: { type: Object, required: true },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['trigger-action']);

const activeTab = ref('essence');

const materials = computed(() => props.treasury?.materials || []);
const essenceActions = computed(() => props.treasury?.essenceActions || []);
const hubActions = computed(() => props.treasury?.hubActions || []);
const consumables = computed(() => props.treasury?.consumables || []);
const trainItems = computed(() => props.treasury?.trainItems || []);
const armory = computed(() => props.treasury?.armory || {});
const bagLootCount = computed(() => Number(props.treasury?.bagLootCount || 0));

const consumableTotalCount = computed(
  () => consumables.value.length + trainItems.value.length,
);

const armoryTotalCount = computed(
  () =>
    (armory.value.weapons?.length || 0) +
    (armory.value.armors?.length || 0) +
    (armory.value.traps?.length || 0) +
    (armory.value.siege?.length || 0),
);

const tabs = computed(() => [
  {
    id: 'essence',
    label: '精粹与战略',
    icon: getTreasuryIcon('essence'),
    badge: `${Number(props.treasury?.essence || 0)} 枚`,
  },
  {
    id: 'consumables',
    label: '种子与秘药',
    icon: getTreasuryIcon('seed'),
    badge: consumableTotalCount.value > 0 ? `${consumableTotalCount.value} 种` : '空',
  },
  {
    id: 'armory',
    label: '魔城军械库',
    icon: getTreasuryIcon('armory'),
    badge: `${armoryTotalCount.value} 类`,
  },
  {
    id: 'bag',
    label: '俘虏行囊',
    icon: getTreasuryIcon('intel'),
    badge: bagLootCount.value > 0 ? `可收 ${bagLootCount.value}` : '已清空',
  },
]);

const essenceCardIcon = getTreasuryIcon('essence');
const seedFallbackIcon = getTreasuryIcon('seed');

function resolveHubActionIcon(act) {
  const acc = Number(act?.acc || 0);
  const label = String(act?.label || '');
  if (acc === 888 || acc === 802 || label.includes('工坊')) {
    return getHubIcon(111);
  }
  if (acc === 705 || label.includes('密函')) {
    return getTreasuryIcon('intel');
  }
  if (acc === 706 || label.includes('弱点识破')) {
    return getBadgeIcon('weakpoint');
  }
  if (acc === 709 || label.includes('齐射')) {
    return getStrategyIcon('salvo');
  }
  if (acc === 710 || label.includes('灌顶')) {
    return getStrategyIcon('ascend');
  }
  if (acc === 708 || label.includes('好感')) {
    return getHubIcon(101);
  }
  return getTreasuryIcon('intel');
}

function resolveConsumableIcon(item) {
  return getConsumableIcon(item?.id || item?.acc) || seedFallbackIcon;
}

function resolveTrainItemIcon(item) {
  return getTrainItemIcon(item?.id) || seedFallbackIcon;
}

function trigger(acc, disabled = false) {
  if (!props.inputEnabled || disabled) {
    return;
  }
  emit('trigger-action', Number(acc));
}
</script>

<template>
  <section
    data-treasury-stage
    class="treasury-stage"
    aria-label="魔城宝库"
    @click.stop
  >
    <header class="tr-top-bar has-banner">
      <div class="tr-banner-bg" aria-hidden="true">
        <img :src="getSubpageBanner('treasury')" alt="" class="tr-banner-img" />
        <div class="tr-banner-scrim" />
      </div>
      <div class="tr-title-group">
        <span class="tr-badge-crown">魔城宝库</span>
        <span class="tr-chip is-gold">金币：{{ treasury.gold || '0 G' }}</span>
        <span class="tr-chip is-essence">
          淫魔精粹：{{ Number(treasury.essence || 0) }} 枚
        </span>
        <span class="tr-chip is-intel">
          密函 {{ Number(treasury.intelCount || 0) }} / 识破 {{ Number(treasury.weakCharges || 0) }} / 齐射 {{ Number(treasury.warSupplyCount || 0) }}
        </span>
      </div>
      <div class="tr-top-actions">
        <button
          type="button"
          class="tr-btn is-exit"
          data-treasury-acc="999"
          :disabled="!inputEnabled"
          @click="trigger(999)"
        >
          <span class="acc">[999]</span>返回主菜单
        </button>
      </div>
    </header>

    <nav class="tr-tabs" aria-label="宝库分类页签">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        class="tr-tab-btn maou-sheen-btn"
        :class="{ 'is-active': activeTab === tab.id }"
        :data-treasury-tab="tab.id"
        @click="activeTab = tab.id"
      >
        <img v-if="tab.icon" :src="tab.icon" alt="" class="tr-tab-icon" />
        <span>{{ tab.label }}</span>
        <span class="tr-tab-badge">{{ tab.badge }}</span>
      </button>
    </nav>

    <div v-if="activeTab === 'essence'" class="tr-panel" data-treasury-panel="essence">
      <section v-if="materials.length > 0" class="tr-section">
        <div class="tr-section-head">
          <h3 class="tr-section-title">▌炼金素材储备</h3>
          <span class="tr-section-meta">不占半日时段</span>
        </div>
        <div class="tr-mat-grid">
          <div
            v-for="m in materials"
            :key="`mat-${m.idx}`"
            class="tr-mat-card"
            :title="m.name"
          >
            <img
              v-if="getMaterialIcon(m.idx, m.name)"
              :src="getMaterialIcon(m.idx, m.name)"
              alt=""
              class="tr-mat-icon"
            />
            <span class="tr-mat-name">{{ m.name }}</span>
            <span class="tr-mat-val">{{ Number(m.count || 0) }}</span>
          </div>
        </div>
      </section>

      <section class="tr-section">
        <div class="tr-section-head">
          <h3 class="tr-section-title">▌调教高阶结晶 / 淫魔精粹</h3>
          <span class="tr-section-meta">
            持有 {{ Number(treasury.essence || 0) }} 枚 / 绝顶 3 次以上调教结算凝练
          </span>
        </div>
        <div class="tr-action-grid">
          <button
            v-for="act in essenceActions"
            :key="`ess-${act.acc}`"
            type="button"
            class="tr-action-card is-essence-card maou-sheen-btn"
            :class="{ 'is-disabled': Boolean(act.disabled) }"
            :data-treasury-acc="act.acc"
            :disabled="!inputEnabled || Boolean(act.disabled)"
            :title="stripShellEmoji(act.tooltip || act.label)"
            @click="trigger(act.acc, Boolean(act.disabled))"
          >
            <div class="tr-card-head">
              <span class="tr-card-title">
                <img
                  v-if="essenceCardIcon"
                  :src="essenceCardIcon"
                  alt=""
                  class="tr-card-icon"
                />
                <span class="acc">[{{ act.acc }}]</span>{{ stripShellEmoji(act.label) }}
              </span>
              <span v-if="act.costText" class="tr-cost-pill">{{ act.costText }}</span>
            </div>
            <p v-if="act.summary" class="tr-card-desc">{{ stripShellEmoji(act.summary) }}</p>
          </button>
        </div>
      </section>

      <section class="tr-section">
        <div class="tr-section-head">
          <h3 class="tr-section-title">▌暗部情报与军备战略</h3>
          <span class="tr-section-meta">悬停按钮查看费用与详细效果</span>
        </div>
        <div class="tr-action-grid">
          <button
            v-for="act in hubActions"
            :key="`hub-${act.acc}`"
            type="button"
            class="tr-action-card maou-sheen-btn"
            :class="{ 'is-disabled': Boolean(act.disabled) }"
            :data-treasury-acc="act.acc"
            :disabled="!inputEnabled || Boolean(act.disabled)"
            :title="stripShellEmoji(act.tooltip || act.label)"
            @click="trigger(act.acc, Boolean(act.disabled))"
          >
            <div class="tr-card-head">
              <span class="tr-card-title">
                <img
                  v-if="resolveHubActionIcon(act)"
                  :src="resolveHubActionIcon(act)"
                  alt=""
                  class="tr-card-icon"
                />
                <span class="acc">[{{ act.acc }}]</span>{{ stripShellEmoji(act.label) }}
              </span>
              <span v-if="act.badge" class="tr-cost-pill is-gold-pill">{{ act.badge }}</span>
            </div>
            <p v-if="act.summary" class="tr-card-desc">{{ stripShellEmoji(act.summary) }}</p>
          </button>
        </div>
      </section>
    </div>

    <div
      v-else-if="activeTab === 'consumables'"
      class="tr-panel"
      data-treasury-panel="consumables"
    >
      <section class="tr-section">
        <div class="tr-section-head">
          <h3 class="tr-section-title">▌能力种子、秘药与战利品</h3>
          <button
            type="button"
            class="tr-btn is-accent maou-sheen-btn"
            data-treasury-acc="801"
            :disabled="!inputEnabled"
            title="扫描城内待机人员随身行囊，一键免费收缴并入库"
            @click="trigger(801)"
          >
            <span class="acc">[801]</span>一键收缴俘虏行囊
            <span class="tr-sub-pill">可收 {{ bagLootCount }} 件</span>
          </button>
        </div>
        <div v-if="consumables.length === 0" class="tr-empty">
          暂无能力种子或秘药库存，可通过炼金工坊、收缴俘虏行囊或军需补给获取。
        </div>
        <div v-else class="tr-item-grid">
          <button
            v-for="item in consumables"
            :key="`cons-${item.acc}`"
            type="button"
            class="tr-item-card maou-sheen-btn"
            :data-treasury-acc="item.acc"
            :disabled="!inputEnabled"
            :title="stripShellEmoji(item.tooltip || item.name)"
            @click="trigger(item.acc)"
          >
            <div class="tr-item-head">
              <span class="tr-item-name">
                <img
                  v-if="resolveConsumableIcon(item)"
                  :src="resolveConsumableIcon(item)"
                  alt=""
                  class="tr-item-icon"
                />
                <span class="acc">[{{ item.acc }}]</span>{{ stripShellEmoji(item.name) }}
              </span>
              <span class="tr-qty-badge">x{{ item.count }}</span>
            </div>
            <p v-if="item.summary" class="tr-item-desc">{{ stripShellEmoji(item.summary) }}</p>
          </button>
        </div>
      </section>

      <section v-if="trainItems.length > 0" class="tr-section">
        <div class="tr-section-head">
          <h3 class="tr-section-title">▌调教药剂库存</h3>
          <span class="tr-section-meta">点击选人当场使用</span>
        </div>
        <div class="tr-item-grid">
          <button
            v-for="item in trainItems"
            :key="`tr-item-${item.acc}`"
            type="button"
            class="tr-item-card is-train-item maou-sheen-btn"
            :data-treasury-acc="item.acc"
            :disabled="!inputEnabled"
            :title="stripShellEmoji(item.tooltip || item.name)"
            @click="trigger(item.acc)"
          >
            <div class="tr-item-head">
              <span class="tr-item-name">
                <img
                  v-if="resolveTrainItemIcon(item)"
                  :src="resolveTrainItemIcon(item)"
                  alt=""
                  class="tr-item-icon"
                />
                <span class="acc">[{{ item.acc }}]</span>{{ stripShellEmoji(item.name) }}
              </span>
              <span class="tr-qty-badge">x{{ item.count }}</span>
            </div>
            <p v-if="item.summary" class="tr-item-desc">{{ stripShellEmoji(item.summary) }}</p>
          </button>
        </div>
      </section>
    </div>

    <div v-else-if="activeTab === 'armory'" class="tr-panel" data-treasury-panel="armory">
      <section class="tr-section">
        <div class="tr-section-head">
          <h3 class="tr-section-title">▌魔城军械库</h3>
          <button
            type="button"
            class="tr-btn is-accent maou-sheen-btn"
            data-treasury-acc="800"
            :disabled="!inputEnabled"
            title="选择魔王或部下穿戴武器防具、锻造新装备或配置战斗行囊"
            @click="trigger(800)"
          >
            <span class="acc">[800]</span>选择角色配装与铁匠铺
          </button>
        </div>

        <div class="tr-armory-groups">
          <div class="tr-armory-box">
            <h4 class="tr-armory-label">闲置武器 ({{ (armory.weapons || []).length }})</h4>
            <div v-if="(armory.weapons || []).length === 0" class="tr-empty-inline">
              暂无闲置武器
            </div>
            <div v-else class="tr-chip-list">
              <span
                v-for="w in armory.weapons"
                :key="`w-${w.label}`"
                class="tr-stock-chip"
                :title="w.tooltip || w.label"
              >
                {{ w.label }}
              </span>
            </div>
          </div>

          <div class="tr-armory-box">
            <h4 class="tr-armory-label">闲置防具 ({{ (armory.armors || []).length }})</h4>
            <div v-if="(armory.armors || []).length === 0" class="tr-empty-inline">
              暂无闲置防具
            </div>
            <div v-else class="tr-chip-list">
              <span
                v-for="a in armory.armors"
                :key="`a-${a.label}`"
                class="tr-stock-chip"
                :title="a.tooltip || a.label"
              >
                {{ a.label }}
              </span>
            </div>
          </div>

          <div class="tr-armory-box">
            <h4 class="tr-armory-label">陷阱与触手 ({{ (armory.traps || []).length }})</h4>
            <div v-if="(armory.traps || []).length === 0" class="tr-empty-inline">
              暂无陷阱库存
            </div>
            <div v-else class="tr-chip-list">
              <span
                v-for="t in armory.traps"
                :key="`t-${t.label}`"
                class="tr-stock-chip is-trap"
                :title="t.tooltip || t.label"
              >
                {{ t.label }}
              </span>
            </div>
          </div>

          <div class="tr-armory-box">
            <h4 class="tr-armory-label">重型攻城器械 ({{ (armory.siege || []).length }})</h4>
            <div v-if="(armory.siege || []).length === 0" class="tr-empty-inline">
              暂未建造攻城器械
            </div>
            <div v-else class="tr-chip-list">
              <span
                v-for="s in armory.siege"
                :key="`s-${s.label}`"
                class="tr-stock-chip is-siege"
                :title="s.tooltip || s.label"
              >
                {{ s.label }}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>

    <div v-else class="tr-panel" data-treasury-panel="bag">
      <section class="tr-section">
        <div class="tr-section-head">
          <h3 class="tr-section-title">▌俘虏随身行囊收缴与快捷整备</h3>
          <span class="tr-section-meta">扫描全城待机人员 5 格行囊</span>
        </div>
        <div class="tr-bag-hero">
          <div class="tr-bag-stat">
            <span class="tr-bag-num">{{ bagLootCount }}</span>
            <span class="tr-bag-unit">件可免费收缴入库</span>
          </div>
          <p class="tr-bag-hint">
            一键将城内待机人员随身携带的能力种子、回复药水与宝石箱免费鉴定并收归魔城宝库，不占半日时段。
          </p>
          <div class="tr-bag-actions">
            <button
              type="button"
              class="tr-btn is-accent maou-sheen-btn"
              data-treasury-acc="801"
              :disabled="!inputEnabled"
              @click="trigger(801)"
            >
              <span class="acc">[801]</span>一键收缴俘虏行囊
            </button>
            <button
              type="button"
              class="tr-btn maou-sheen-btn"
              data-treasury-acc="800"
              :disabled="!inputEnabled"
              @click="trigger(800)"
            >
              <span class="acc">[800]</span>选择角色配装与铁匠铺
            </button>
            <button
              type="button"
              class="tr-btn maou-sheen-btn"
              data-treasury-acc="888"
              :disabled="!inputEnabled"
              @click="trigger(888)"
            >
              <span class="acc">[888]</span>前往魔城炼金工坊
            </button>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped lang="scss">
.treasury-stage {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 20px 24px;
  color: #efe5d4;
}

.tr-top-bar {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  border: 1px solid rgba(212, 168, 83, 0.36);
  border-radius: 10px;
  background: linear-gradient(
    135deg,
    rgba(28, 20, 32, 0.92),
    rgba(16, 13, 22, 0.96)
  );
}

.tr-title-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.tr-badge-crown {
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  color: #1c130a;
  background: linear-gradient(135deg, #f3d285, #c89236);
}

.tr-chip {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 13px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);

  &.is-gold {
    color: #ffd787;
    border-color: rgba(243, 210, 133, 0.42);
  }

  &.is-essence {
    color: #f3a8ff;
    border-color: rgba(226, 132, 255, 0.42);
  }

  &.is-intel {
    color: #9edcff;
    border-color: rgba(136, 221, 255, 0.34);
  }
}

.tr-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tr-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border: 1px solid rgba(212, 168, 83, 0.28);
  border-radius: 8px;
  background: rgba(24, 19, 30, 0.86);
  color: #d9ccb6;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.16s ease;

  &:hover {
    border-color: rgba(243, 210, 133, 0.65);
    color: #fff6e5;
  }

  &.is-active {
    border-color: #e4b85e;
    background: linear-gradient(
      135deg,
      rgba(160, 114, 42, 0.34),
      rgba(66, 44, 24, 0.72)
    );
    color: #ffe6a8;
    box-shadow: 0 0 12px rgba(228, 184, 94, 0.18);
  }
}

.tr-tab-icon {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.tr-tab-badge {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  background: rgba(0, 0, 0, 0.35);
  color: #f0d7a2;
}

.tr-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.tr-section {
  padding: 14px 16px;
  border: 1px solid rgba(212, 168, 83, 0.24);
  border-radius: 10px;
  background: rgba(18, 15, 24, 0.84);
}

.tr-section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.tr-section-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #f4d28b;
}

.tr-section-meta {
  font-size: 12px;
  color: #a89db2;
}

.tr-mat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 8px;
}

.tr-mat-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid rgba(212, 168, 83, 0.2);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
}

.tr-mat-icon {
  width: 24px;
  height: 24px;
  object-fit: contain;
}

.tr-mat-name {
  font-size: 13px;
  color: #dfd3be;
  flex: 1;
}

.tr-mat-val {
  font-size: 14px;
  font-weight: 700;
  color: #ffd787;
}

.tr-action-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 10px;
}

.tr-action-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  text-align: left;
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 9px;
  background: linear-gradient(
    180deg,
    rgba(34, 26, 40, 0.9),
    rgba(22, 17, 28, 0.94)
  );
  color: #f3eadb;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.14s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    border-color: rgba(243, 210, 133, 0.72);
  }

  &.is-essence-card {
    border-color: rgba(210, 122, 240, 0.36);
  }

  &.is-disabled,
  &:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }
}

.tr-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tr-card-title {
  font-size: 14px;
  font-weight: 700;
  color: #fff2d6;
}

.tr-cost-pill {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  color: #f4b6ff;
  background: rgba(154, 64, 186, 0.28);
  border: 1px solid rgba(220, 136, 255, 0.36);

  &.is-gold-pill {
    color: #ffe09e;
    background: rgba(186, 136, 46, 0.25);
    border-color: rgba(243, 210, 133, 0.42);
  }
}

.tr-card-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: #b7abc2;
}

.tr-item-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;
}

.tr-item-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 12px;
  text-align: left;
  border: 1px solid rgba(118, 212, 146, 0.32);
  border-radius: 8px;
  background: rgba(22, 32, 28, 0.86);
  color: #eef7f0;
  cursor: pointer;

  &.is-train-item {
    border-color: rgba(226, 136, 206, 0.35);
    background: rgba(34, 20, 34, 0.86);
  }

  &:hover:not(:disabled) {
    border-color: #f0d084;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.tr-item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.tr-item-name {
  font-size: 13px;
  font-weight: 700;
}

.tr-qty-badge {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  color: #a8f5be;
  background: rgba(54, 134, 82, 0.32);
}

.tr-item-desc {
  margin: 0;
  font-size: 12px;
  color: #b4c2bc;
}

.tr-armory-groups {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.tr-armory-box {
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
}

.tr-armory-label {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 700;
  color: #d9c498;
}

.tr-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tr-stock-chip {
  padding: 4px 9px;
  border-radius: 6px;
  font-size: 12px;
  color: #ede4d4;
  border: 1px solid rgba(212, 168, 83, 0.25);
  background: rgba(34, 27, 40, 0.82);

  &.is-trap {
    border-color: rgba(136, 200, 255, 0.3);
  }

  &.is-siege {
    border-color: rgba(255, 166, 102, 0.42);
    color: #ffd3a8;
  }
}

.tr-bag-hero {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
}

.tr-bag-stat {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.tr-bag-num {
  font-size: 28px;
  font-weight: 800;
  color: #ffd787;
}

.tr-bag-unit {
  font-size: 14px;
  color: #cfc3d8;
}

.tr-bag-hint {
  margin: 0;
  font-size: 13px;
  color: #b8adc2;
  line-height: 1.6;
}

.tr-bag-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.tr-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border: 1px solid rgba(212, 168, 83, 0.38);
  border-radius: 7px;
  background: rgba(36, 28, 44, 0.9);
  color: #f3e6cf;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;

  &:hover:not(:disabled) {
    border-color: #f3d285;
  }

  &.is-accent {
    border-color: rgba(243, 210, 133, 0.65);
    background: linear-gradient(
      135deg,
      rgba(168, 120, 44, 0.42),
      rgba(86, 56, 24, 0.72)
    );
    color: #ffe8b3;
  }

  &.is-exit {
    border-color: rgba(214, 108, 108, 0.45);
    color: #ffd3d3;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.tr-sub-pill {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  background: rgba(0, 0, 0, 0.35);
  color: #ffd787;
}

.tr-empty,
.tr-empty-inline {
  font-size: 13px;
  color: #9e93a8;
}

.acc {
  margin-right: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: #d8b26a;
}

.tr-top-bar.has-banner {
  position: relative;
  overflow: hidden;
  min-height: 78px;
}

.tr-banner-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.tr-banner-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 45%;
  opacity: 0.56;
}

.tr-banner-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(14, 11, 20, 0.88) 0%,
    rgba(16, 12, 22, 0.52) 55%,
    rgba(14, 11, 20, 0.84) 100%
  );
}

.tr-title-group,
.tr-top-actions {
  position: relative;
  z-index: 1;
}

.tr-card-title,
.tr-item-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.tr-card-icon,
.tr-item-icon {
  width: 20px;
  height: 20px;
  object-fit: contain;
  flex-shrink: 0;
}
</style>
