<script setup>
import { computed, ref, watch } from 'vue';

import {
  getFacilityIcon,
  getMaterialIcon,
  getTreasuryIcon,
} from '@/renderer/shell/shell-assets';

// eslint-disable-next-line no-undef
const props = defineProps({
  modalId: { type: String, default: null },
  panels: { type: Object, default: () => ({}) },
  activeAccelerators: { type: Array, default: () => [] },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['close', 'jump-action']);

const activeTab = ref('overview');

watch(
  () => props.modalId,
  () => {
    activeTab.value = 'overview';
  },
);

const isVisible = computed(
  () =>
    props.modalId === 'dungeon-dossier' || props.modalId === 'treasury-preview',
);

const acceleratorSet = computed(
  () => new Set((props.activeAccelerators || []).map((x) => String(x))),
);

const dossierPanel = computed(() => props.panels?.['dungeon-dossier'] || null);
const dossier = computed(() => dossierPanel.value?.data || {});
const overview = computed(() => dossier.value.overview || {});
const traps = computed(() => dossier.value.traps || []);
const daily = computed(() => dossier.value.daily || {});

const treasuryPanel = computed(
  () => props.panels?.['treasury-preview'] || null,
);
const treasury = computed(() => treasuryPanel.value?.data || {});

const dossierTabs = [
  { id: 'overview', label: '地城概况' },
  { id: 'traps', label: '持有陷阱' },
  { id: 'daily', label: '地城日常' },
  { id: 'actions', label: '迷宫管理' },
];

const prestigeBarPct = computed(() => {
  const val = Math.max(0, Number(daily.value.prestige || 0));
  return Math.min(100, val);
});

const prestigeOverchargePct = computed(() => {
  const val = Math.max(0, Number(daily.value.prestige || 0));
  if (val <= 100) return 0;
  return Math.min(100, ((val - 100) / 100) * 100);
});

function canJump(acc) {
  return props.inputEnabled && acceleratorSet.value.has(String(acc));
}

function jump(acc) {
  if (!canJump(acc)) return;
  emit('jump-action', Number(acc));
}
</script>

<template>
  <div
    v-if="isVisible"
    class="inspect-mask"
    role="dialog"
    aria-modal="true"
    :aria-label="
      modalId === 'dungeon-dossier'
        ? dossierPanel?.title || '地下城卷宗'
        : treasuryPanel?.title || '魔城宝库'
    "
    @click.self="emit('close')"
  >
    <div class="inspect-card">
      <template v-if="modalId === 'dungeon-dossier'">
        <header class="inspect-head">
          <div>
            <h3>
              {{ dossierPanel?.title || '地下城卷宗' }}
            </h3>
          </div>
          <button type="button" class="inspect-close" @click="emit('close')">
            关闭 (Esc)
          </button>
        </header>

        <nav class="inspect-tabs" role="tablist">
          <button
            v-for="tab in dossierTabs"
            :key="tab.id"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.id"
            class="inspect-tab"
            :class="{ active: activeTab === tab.id }"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </nav>

        <div class="inspect-body">
          <div v-if="activeTab === 'overview'" class="tab-pane">
            <div class="kpi-strip">
              <div class="kpi-pill">
                <span>迷宫 Lv</span>
                <b>Lv.{{ overview.mazeLv ?? 0 }}</b>
                <small>EXP {{ overview.mazeExp ?? 0 }}</small>
              </div>
              <div class="kpi-pill">
                <span>陷阱 Lv</span>
                <b>Lv.{{ overview.trapLv ?? 0 }}</b>
                <small>勇者初始 Lv.{{ overview.heroBaseLv ?? 1 }}</small>
              </div>
              <div class="kpi-pill">
                <span>驻守部下 / 近卫兵</span>
                <b>
                  {{ overview.totalMinions ?? 0 }} /
                  {{ overview.guardTotal ?? 0 }}
                </b>
                <small>奴隶 {{ overview.slaveCount ?? 0 }}</small>
              </div>
              <div class="kpi-pill">
                <span>入侵 / 迎击</span>
                <b>
                  {{ overview.heroCount ?? 0 }} /
                  {{ overview.interceptCount ?? 0 }}
                </b>
                <small>城外 {{ overview.outsideHeroes ?? 0 }}</small>
              </div>
              <div class="kpi-pill">
                <span>肉便器 / 展品</span>
                <b>
                  {{ overview.meatToilet ?? 0 }} /
                  {{ overview.exhibit ?? 0 }}
                </b>
                <small>常设收容</small>
              </div>
            </div>

            <div
              v-if="overview.homefrontSummary || overview.taxSummary"
              class="aura-banner"
            >
              <div
                v-if="overview.homefrontSummary"
                class="aura-row"
                :data-tooltip-only="overview.homefrontTooltip ? 'true' : undefined"
                :title="overview.homefrontTooltip || undefined"
              >
                <span class="aura-key">留守伴侣光环：</span>
                <span>{{ overview.homefrontSummary }}</span>
              </div>
              <div
                v-if="overview.taxSummary"
                class="aura-row"
                :data-tooltip-only="overview.taxTooltip ? 'true' : undefined"
                :title="overview.taxTooltip || undefined"
              >
                <span class="aura-key">税收与威望加成：</span>
                <span>
                  {{ overview.taxSummary }}
                  <template v-if="overview.prestigeTier">
                    / {{ overview.prestigeTier }}
                  </template>
                </span>
              </div>
            </div>

            <div class="floor-table-wrap">
              <table class="floor-table">
                <thead>
                  <tr>
                    <th>阶层</th>
                    <th>驻守魔物</th>
                    <th>勇者</th>
                    <th>迎击</th>
                    <th>领地设施</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in overview.floors || []"
                    :key="`fl-${row.floor}`"
                  >
                    <td class="fl-num">{{ row.floor }} 层</td>
                    <td>{{ row.minions }}</td>
                    <td :class="{ 'has-hero': row.hero > 0 }">
                      {{ row.hero }}
                    </td>
                    <td>{{ row.inter }}</td>
                    <td><span class="fac-cell"><img v-if="getFacilityIcon(row.facility)" :src="getFacilityIcon(row.facility)" alt="" class="fac-icon" /><span>{{ row.facility }}</span></span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else-if="activeTab === 'traps'" class="tab-pane">
            <p class="tab-hint">当前迷宫库房已部署/持有的陷阱明细：</p>
            <div v-if="traps.length > 0" class="chip-grid">
              <div
                v-for="item in traps"
                :key="`trap-${item.id}`"
                class="item-chip"
              >
                <span class="chip-name">{{ item.name }}</span>
                <b class="chip-cnt">×{{ item.count }}</b>
              </div>
            </div>
            <div v-else class="empty-note">
              当前尚未持有任何陷阱装置，可前往 [107] 购物补充。
            </div>
          </div>

          <div v-else-if="activeTab === 'daily'" class="tab-pane">
            <div class="daily-card">
              <div class="daily-head">
                <span>魔界威望</span>
                <b>{{ daily.prestige ?? 0 }} {{ daily.grade || '' }}</b>
              </div>
              <div
                class="prestige-track"
                :class="{ 'is-overcharged': prestigeOverchargePct > 0 }"
              >
                <div
                  class="prestige-fill"
                  :style="{ width: `${prestigeBarPct}%` }"
                />
                <div
                  v-if="prestigeOverchargePct > 0"
                  class="prestige-overcharge"
                  :style="{ width: `${prestigeOverchargePct}%` }"
                />
              </div>
              <button
                type="button"
                class="jump-btn maou-sheen-btn"
                :disabled="!canJump(505)"
                @click="jump(505)"
              >
                <span class="acc">[505]</span>查看当日地城日常播报
              </button>
            </div>
          </div>

          <div v-else class="tab-pane">
            <p class="tab-hint">前往迷宫管理界面：</p>
            <div class="action-link-grid">
              <button
                type="button"
                class="jump-btn maou-sheen-btn"
                :disabled="!canJump(102)"
                @click="jump(102)"
              >
                <span class="acc">[102]</span>地下城配置
              </button>
              <button
                type="button"
                class="jump-btn maou-sheen-btn"
                :disabled="!canJump(504)"
                @click="jump(504)"
              >
                <span class="acc">[504]</span>地城概况与阶层管理
              </button>
              <button
                type="button"
                class="jump-btn maou-sheen-btn"
                :disabled="!canJump(501)"
                @click="jump(501)"
              >
                <span class="acc">[501]</span>陷阱库房管理
              </button>
              <button
                type="button"
                class="jump-btn maou-sheen-btn"
                :disabled="!canJump(505)"
                @click="jump(505)"
              >
                <span class="acc">[505]</span>地城日常播报
              </button>
            </div>
          </div>
        </div>
      </template>

      <template v-else>
        <header class="inspect-head">
          <div>
            <h3>
              {{ treasuryPanel?.title || '魔城宝库' }}
            </h3>
          </div>
          <button type="button" class="inspect-close" @click="emit('close')">
            关闭 (Esc)
          </button>
        </header>

        <div class="inspect-body">
          <div class="treasury-hero">
            <div class="hero-stat">
              <span class="stat-label is-with-icon"><img v-if="getTreasuryIcon('essence')" :src="getTreasuryIcon('essence')" alt="" class="treasury-stat-icon" /><span>淫魔精粹</span></span>
              <b class="stat-val">{{ treasury.essence ?? 0 }} 份</b>
            </div>
            <div class="hero-stat">
              <span class="stat-label is-with-icon"><img v-if="getTreasuryIcon('intel')" :src="getTreasuryIcon('intel')" alt="" class="treasury-stat-icon" /><span>敌情弱点密函</span></span>
              <b class="stat-val">{{ treasury.intelCount ?? 0 }} 份</b>
            </div>
            <div class="hero-stat">
              <span class="stat-label">技巧 / 持有知识</span>
              <b class="stat-val">Lv.{{ treasury.techLv ?? 0 }}</b>
              <div v-if="treasury.knowledge?.length" class="tag-list">
                <span
                  v-for="(k, idx) in treasury.knowledge"
                  :key="`kn-${idx}`"
                  class="mini-tag"
                >
                  {{ k }}
                </span>
              </div>
              <small v-else class="stat-empty">暂无专精知识</small>
            </div>
          </div>

          <section class="treasury-sec">
            <h4>炼金素材</h4>
            <div v-if="treasury.materials?.length" class="chip-grid">
              <div
                v-for="mat in treasury.materials"
                :key="`mat-${mat.id}`"
                class="item-chip"
              >
                <span class="chip-name is-mat">
                  <img
                    v-if="getMaterialIcon(mat.id, mat.name)"
                    :src="getMaterialIcon(mat.id, mat.name)"
                    alt=""
                    class="mat-icon"
                  />
                  <span>{{ mat.name }}</span>
                </span>
                <b class="chip-cnt">×{{ mat.count }}</b>
              </div>
            </div>
            <div v-else class="empty-note">暂无炼金素材</div>
          </section>

          <section class="treasury-sec">
            <h4>调教道具</h4>
            <div v-if="treasury.trainItems?.length" class="chip-grid">
              <div
                v-for="it in treasury.trainItems"
                :key="`tr-${it.id}`"
                class="item-chip"
              >
                <span class="chip-name">{{ it.name }}</span>
                <b class="chip-cnt">×{{ it.count }}</b>
              </div>
            </div>
            <div v-else class="empty-note">暂无调教道具</div>
          </section>

          <section class="treasury-sec">
            <h4>戒指与魔导具</h4>
            <div v-if="treasury.rings?.length" class="chip-grid">
              <div
                v-for="rg in treasury.rings"
                :key="`rg-${rg.id}`"
                class="item-chip"
              >
                <span class="chip-name">{{ rg.name }}</span>
                <b class="chip-cnt">×{{ rg.count }}</b>
              </div>
            </div>
            <div v-else class="empty-note">暂无戒指或魔导具</div>
          </section>

          <div class="count-pills">
            <span class="count-pill">
              军械库：{{ treasury.armoryCount?.types ?? 0 }} 种 /
              {{ treasury.armoryCount?.total ?? 0 }} 件
            </span>
            <span class="count-pill">
              种子与秘药：{{ treasury.seedCount?.types ?? 0 }} 种 /
              {{ treasury.seedCount?.total ?? 0 }} 份
            </span>
          </div>
        </div>

        <footer class="inspect-foot">
          <button
            type="button"
            class="jump-btn primary"
            :disabled="!canJump(500)"
            @click="jump(500)"
          >
            <span class="acc">[500]</span>进入魔城综合宝库
          </button>
        </footer>
      </template>
    </div>
  </div>
</template>

<style scoped lang="scss">
.inspect-mask {
  position: fixed;
  inset: 0;
  z-index: 75;
  background: rgba(6, 5, 10, 0.78);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.inspect-card {
  width: min(860px, 94vw);
  max-height: 86vh;
  display: flex;
  flex-direction: column;
  border-radius: 6px;
  background: #14111b;
  border: 1px solid rgba(207, 168, 107, 0.36);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
  color: #ebe4de;
  overflow: hidden;
}

.inspect-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 18px;
  border-bottom: 1px solid rgba(207, 168, 107, 0.24);
  background: rgba(255, 255, 255, 0.02);

  h3 {
    margin: 0;
    font-family: 'Noto Serif SC', Georgia, serif;
    font-size: calc(16.5px * var(--era-ui-scale, 1));
    color: #f1d399;
  }
}

.inspect-close {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 3px;
  padding: 4px 10px;
  color: #c8bdb4;
  font-family: inherit;
  font-size: calc(12px * var(--era-ui-scale, 1));
  cursor: pointer;

  &:hover {
    color: #fff;
    border-color: rgba(207, 168, 107, 0.55);
  }
}

.inspect-tabs {
  display: flex;
  gap: 4px;
  padding: 8px 18px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.18);
}

.inspect-tab {
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  padding: 7px 14px;
  color: #9e938d;
  font-family: inherit;
  font-size: calc(13px * var(--era-ui-scale, 1));
  cursor: pointer;
  transition: all 0.14s;

  &:hover {
    color: #ebe4de;
  }

  &.active {
    color: #f1d399;
    border-bottom-color: #cfa86b;
    font-weight: 600;
  }
}

.inspect-body {
  padding: 15px 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.tab-pane {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tab-hint {
  margin: 0;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  color: #a99b91;
}

.kpi-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
}

.kpi-pill {
  padding: 9px 11px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.09);
  display: flex;
  flex-direction: column;
  gap: 3px;

  span {
    font-size: calc(11.5px * var(--era-ui-scale, 1));
    color: #9e938d;
  }

  b {
    font-size: calc(16px * var(--era-ui-scale, 1));
    color: #f1d399;
  }

  small {
    font-size: calc(11px * var(--era-ui-scale, 1));
    color: #827873;
  }
}

.aura-banner {
  padding: 9px 12px;
  border-radius: 4px;
  background: rgba(207, 168, 107, 0.08);
  border: 1px solid rgba(207, 168, 107, 0.24);
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.aura-key {
  color: #f1d399;
  font-weight: 600;
}

.floor-table-wrap {
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 4px;
  overflow: hidden;
}

.floor-table {
  width: 100%;
  border-collapse: collapse;
  font-size: calc(12.5px * var(--era-ui-scale, 1));

  th,
  td {
    padding: 7px 10px;
    text-align: left;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }

  th {
    background: rgba(255, 255, 255, 0.04);
    color: #c8bdb4;
    font-weight: 600;
  }

  tr:last-child td {
    border-bottom: none;
  }

  .fl-num {
    color: #7eb8f2;
    font-weight: 600;
  }

  .has-hero {
    color: #ff99a8;
    font-weight: 700;
  }
}

.chip-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 7px;
}

.item-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-size: calc(12.5px * var(--era-ui-scale, 1));
}

.chip-cnt {
  color: #f1d399;
}

.empty-note {
  padding: 10px 12px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px dashed rgba(255, 255, 255, 0.12);
  color: #827873;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
}

.daily-card {
  padding: 14px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(255, 255, 255, 0.09);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.daily-head {
  display: flex;
  justify-content: space-between;
  font-size: calc(14px * var(--era-ui-scale, 1));

  b {
    color: #f1d399;
  }
}

.prestige-track {
  position: relative;
  height: 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;

  &.is-overcharged {
    box-shadow: 0 0 8px rgba(242, 168, 52, 0.42);
  }
}

.prestige-fill {
  height: 100%;
  background: linear-gradient(90deg, #b88b4a, #f1d399);
}

.prestige-overcharge {
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  background: linear-gradient(90deg, #d95b16, #fff0a8);
  box-shadow: 0 0 6px rgba(255, 226, 128, 0.72);
}

.action-link-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 9px;
}

.treasury-hero {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.hero-stat {
  padding: 11px 13px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(207, 168, 107, 0.22);
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.stat-label {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #b4a9a2;
}

.stat-val {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(20px * var(--era-ui-scale, 1));
  color: #f5dcb0;
}

.stat-empty {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #7d726c;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.mini-tag {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.14);
  border: 1px solid rgba(207, 168, 107, 0.32);
  color: #f1d399;
}

.treasury-sec {
  display: flex;
  flex-direction: column;
  gap: 7px;

  h4 {
    margin: 0;
    font-size: calc(13px * var(--era-ui-scale, 1));
    color: #c8bdb4;
  }
}

.count-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.count-pill {
  font-size: calc(12px * var(--era-ui-scale, 1));
  padding: 5px 10px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #b4a9a2;
}

.inspect-foot {
  padding: 12px 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  justify-content: flex-end;
}

.jump-btn {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(207, 168, 107, 0.38);
  border-radius: 4px;
  padding: 8px 13px;
  color: #f1d399;
  font-family: inherit;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  transition: all 0.14s;

  &.primary {
    background: rgba(207, 168, 107, 0.15);
  }

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.25);
    border-color: rgba(241, 211, 153, 0.78);
    color: #fff6e0;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.acc {
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #cfa86b;
  margin-right: 5px;
}

@media (max-width: 720px) {
  .treasury-hero {
    grid-template-columns: 1fr;
  }
}

.fac-cell,
.stat-label.is-with-icon,
.chip-name.is-mat {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.fac-icon,
.treasury-stat-icon,
.mat-icon {
  width: 18px;
  height: 18px;
  border-radius: 3px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}
</style>
