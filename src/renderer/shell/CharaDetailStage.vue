<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch,
} from 'vue';

import PrintBlock from '@/renderer/components/print-block.vue';
import GaugeBar from '@/renderer/shell/GaugeBar.vue';
import PersonalChroniclePanel from '@/renderer/shell/PersonalChroniclePanel.vue';
import SovereignTalentStage from '@/renderer/shell/SovereignTalentStage.vue';
import TimeCostIcon from '@/renderer/shell/TimeCostIcon.vue';
import { lineType } from '@/renderer/utils/embedded';

// eslint-disable-next-line no-undef
const props = defineProps({
  detail: { type: Object, required: true },
  lines: { type: Array, default: () => [] },
  bodyEndIndex: { type: Number, default: 0 },
  buttonValCount: { type: Number, default: 0 },
  defaultSetting: { type: Object, default: () => ({}) },
  getLineKeyRoot: { type: Function, required: true },
  getParagraphStyle: { type: Function, required: true },
  passageStyle: { type: Object, default: () => ({}) },
  activeAccelerators: { type: Array, default: null },
  inputEnabled: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits(['value-return']);

const bodyScrollRef = useTemplateRef('bodyScrollRef');
const NAV_ACCS = new Set([100, 101, 102, 110, 111, 112, 113, 114, 500, 600]);
const HALF_DAY_ACCS = new Set([4, 21, 22, 23]);

const pageLabels = computed(
  () =>
    props.detail?.pageLabels || [
      '概览',
      '状态经验',
      '外观装备',
      '素质条件',
      '个人志',
    ],
);

const hasModernSovereign = computed(
  () =>
    props.detail?.subPage === 3 &&
    Boolean(props.detail?.isMaster) &&
    Boolean(props.detail?.sovereignTalent),
);

const hasModernChronicle = computed(
  () =>
    props.detail?.subPage === 4 && Boolean(props.detail?.chronicle),
);

function extractRawText(line) {
  if (!line || line.show === false || line.__uiOnly) return '';
  if (line.type === lineType.divider) return String(line.content || '');
  if (line.type === lineType.lineUp || line.type === lineType.empty) return '';
  if (Array.isArray(line.contents)) {
    return line.contents
      .map((c) => (typeof c === 'string' ? c : (c?.content ?? '')))
      .join('');
  }
  return String(line.content || '');
}

function isBlankLine(line) {
  if (!line || line.show === false || line.__uiOnly) return true;
  if (line.type === lineType.lineUp || line.type === lineType.empty)
    return true;
  if (line.type === lineType.text) {
    return extractRawText(line).trim() === '';
  }
  return false;
}

function isDuplicateGaugeLine(line) {
  if (!line) return false;
  if (line.type === lineType.progress) {
    const label = String(line.inContent || '').trim();
    return label === '体力' || label === '气力';
  }
  if (
    line.type === lineType.multiCol &&
    Array.isArray(line.columns) &&
    line.columns.length === 1 &&
    line.columns[0]?.type === lineType.progress
  ) {
    const label = String(line.columns[0].inContent || '').trim();
    return label === '体力' || label === '气力';
  }
  return false;
}

const bodyLines = computed(() => {
  const endIdx =
    props.bodyEndIndex > 0 ? props.bodyEndIndex : props.lines.length;
  const slice = (props.lines || [])
    .slice(0, endIdx)
    .filter((l) => l && l.show !== false && !l.__uiOnly);

  let start = 0;
  if (
    slice.length >= 2 &&
    slice[0].type === lineType.divider &&
    extractRawText(slice[1]).trim().startsWith('NO.')
  ) {
    start = 2;
    if (slice[start]?.type === lineType.divider) {
      start += 1;
    }
  }

  let end = slice.length;
  while (end > start && isBlankLine(slice[end - 1])) {
    end -= 1;
  }
  if (end > start && slice[end - 1]?.type === lineType.divider) {
    end -= 1;
  }
  return slice.slice(start, end).filter((l) => !isDuplicateGaugeLine(l));
});

const dockActions = computed(() => {
  const startIdx =
    props.bodyEndIndex > 0 ? props.bodyEndIndex : props.lines.length;
  const tail = (props.lines || []).slice(startIdx);
  const activeSet = Array.isArray(props.activeAccelerators)
    ? new Set(props.activeAccelerators.map((x) => Number(x)))
    : null;
  const items = [];
  const seen = new Set();

  const walk = (list) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (!item || item.show === false || item.__uiOnly) continue;
      if (
        item.type === lineType.button &&
        !item.disabled &&
        item.accelerator !== undefined
      ) {
        const acc = Number(item.accelerator);
        if (NAV_ACCS.has(acc) || seen.has(acc)) continue;
        if (hasModernChronicle.value && acc === 19) continue;
        if (hasModernSovereign.value && acc === 24) continue;
        if (activeSet && !activeSet.has(acc)) continue;
        seen.add(acc);
        const rawLabel = extractRawText(item).trim();
        const costsTime =
          HALF_DAY_ACCS.has(acc) || /[（(]耗半日[）)]/.test(rawLabel);
        const cleanLabel = rawLabel
          .replace(/\s*[（(]耗半日[）)]/g, '')
          .replace(/（分档位）/g, '')
          .trim();
        items.push({
          acc,
          label: cleanLabel || `指令 ${acc}`,
          costsTime,
          tooltip: item.title || rawLabel,
          color: item.color || '',
        });
      } else if (
        (item.type === lineType.multiCol || item.type === lineType.inColRows) &&
        Array.isArray(item.columns)
      ) {
        walk(item.columns);
      }
    }
  };
  walk(tail);
  return items;
});

watch(
  () => [props.detail?.cid, props.detail?.subPage],
  async () => {
    await nextTick();
    if (bodyScrollRef.value) {
      bodyScrollRef.value.scrollTop = 0;
    }
  },
);

function trigger(acc) {
  if (!props.inputEnabled) return;
  emit('value-return', Number(acc));
}

function onWindowKeyDown(event) {
  if (!props.inputEnabled || event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return;
  }
  if (event.key === 'ArrowLeft' && props.detail?.canPrevPage) {
    event.preventDefault();
    trigger(101);
  } else if (event.key === 'ArrowRight' && props.detail?.canNextPage) {
    event.preventDefault();
    trigger(102);
  }
}

onMounted(() => {
  window.addEventListener('keydown', onWindowKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeyDown);
});
</script>

<template>
  <section
    data-chara-detail-stage
    class="chara-detail-stage"
    aria-label="角色档案详情"
    @click.stop
  >
    <header class="cd-header-card">
      <div class="cd-top-row">
        <div class="cd-identity">
          <span class="cd-no">{{ detail.noText }}</span>
          <span
            class="cd-name"
            :style="detail.nameColor ? { color: detail.nameColor } : undefined"
          >
            {{ detail.name }}
          </span>
          <span v-if="detail.loveTag" class="cd-badge is-love">
            {{ detail.loveTag }}
          </span>
          <span v-if="detail.isFavorite" class="cd-badge is-fav">☆ 收藏</span>
          <span
            v-if="detail.stateBadge?.content"
            class="cd-badge is-state"
            :style="
              detail.stateBadge.color
                ? { color: detail.stateBadge.color }
                : undefined
            "
          >
            {{ detail.stateBadge.content }}
          </span>
          <span v-if="detail.titleBadge" class="cd-badge is-title">
            〖{{ detail.titleBadge }}〗
          </span>
        </div>

        <div class="cd-combat-pills">
          <span class="cd-pill">职阶：{{ detail.job }}</span>
          <span class="cd-pill is-lv">Lv.{{ detail.lv }}</span>
          <span class="cd-pill">攻 {{ detail.atk }}</span>
          <span class="cd-pill">防 {{ detail.def }}</span>
          <span class="cd-pill">魔 {{ detail.mag }}</span>
          <span class="cd-pill">敏 {{ detail.spd }}</span>
        </div>
      </div>

      <div class="cd-gauges-row">
        <GaugeBar
          label="体力"
          :current="detail.hp"
          :max="detail.maxHp"
          variant="hp"
          compact
        />
        <GaugeBar
          label="气力"
          :current="detail.mp"
          :max="detail.maxMp"
          :overcharge-cap="
            detail.cid === 0 && detail.maxMp > 0
              ? Math.floor(detail.maxMp * 1.5)
              : null
          "
          :suffix="detail.cid === 0 && detail.mp > detail.maxMp ? '超载' : ''"
          variant="sp"
          compact
        />
      </div>

      <div class="cd-nav-strip">
        <div class="cd-page-indicator" role="tablist" aria-label="档案页签">
          <span class="cd-page-count"> 第 {{ detail.subPage + 1 }}/5 页 </span>
          <button
            v-for="(label, idx) in pageLabels"
            :key="`pg-dot-${idx}`"
            type="button"
            role="tab"
            :aria-selected="idx === detail.subPage"
            :data-page-tab="idx"
            class="cd-page-dot"
            :class="{ 'is-current': idx === detail.subPage }"
            :disabled="!inputEnabled || idx === detail.subPage"
            @click="trigger(110 + idx)"
          >
            <span class="dot-sym">{{
              idx === detail.subPage ? '●' : '○'
            }}</span>
            <span>{{ label }}</span>
          </button>
        </div>

        <div class="cd-nav-btns">
          <button
            type="button"
            class="cd-nav-btn"
            data-chara-nav="500"
            :disabled="!inputEnabled || !detail.canPrevChara"
            @click="trigger(500)"
          >
            <span class="acc">[500]</span>上一位
          </button>
          <button
            type="button"
            class="cd-nav-btn"
            data-chara-nav="600"
            :disabled="!inputEnabled || !detail.canNextChara"
            @click="trigger(600)"
          >
            <span class="acc">[600]</span>下一位
          </button>
          <button
            type="button"
            class="cd-nav-btn is-exit"
            data-chara-nav="100"
            :disabled="!inputEnabled"
            @click="trigger(100)"
          >
            <span class="acc">[100]</span>返回名册
          </button>
        </div>
      </div>
    </header>

    <div class="cd-reading-band">
      <button
        type="button"
        class="edge-page-btn is-prev"
        data-page-prev
        :disabled="!inputEnabled || !detail.canPrevPage"
        title="上一页 [101]"
        @click="trigger(101)"
      >
        <span class="edge-arrow">←</span>
        <span class="edge-acc">101</span>
      </button>

      <div ref="bodyScrollRef" class="cd-body-scroll" :style="passageStyle">
        <div class="cd-body-content">
          <SovereignTalentStage
            v-if="hasModernSovereign"
            :sovereign="detail.sovereignTalent"
            :input-enabled="inputEnabled"
            embedded
            @trigger-action="trigger($event)"
          />
          <PersonalChroniclePanel
            v-else-if="hasModernChronicle"
            :chronicle="detail.chronicle"
            :input-enabled="inputEnabled"
            @trigger-action="trigger($event)"
          />
          <template v-else>
          <el-row
            v-for="(line, i) in bodyLines"
            :key="`cd-row-${getLineKeyRoot(line, i)}`"
            :align="line.align"
            :gutter="line.gutter || defaultSetting.gutter"
            :justify="line.justify"
            :style="getParagraphStyle(line)"
          >
            <template v-if="line.type === lineType.multiCol">
              <el-col :offset="line.offset" :span="line.width">
                <el-row
                  :align="line.align"
                  :gutter="line.gutter"
                  :justify="line.justify"
                >
                  <print-block
                    v-for="(col, j) in line.columns"
                    :key="`cd-col-${getLineKeyRoot(line, i)}-${j}`"
                    :button-val-count="buttonValCount"
                    :default-setting="defaultSetting"
                    :key-prefix="`cd-col-${getLineKeyRoot(line, i)}-${j}`"
                    :line="col"
                    :style="getParagraphStyle(col)"
                    @value-return="trigger($event)"
                  />
                </el-row>
              </el-col>
            </template>
            <br v-else-if="line.type === lineType.lineUp" />
            <print-block
              v-else
              :button-val-count="buttonValCount"
              :default-setting="defaultSetting"
              :key-prefix="`cd-line-${getLineKeyRoot(line, i)}`"
              :line="line"
              @value-return="trigger($event)"
            />
          </el-row>
          </template>
        </div>
      </div>

      <button
        type="button"
        class="edge-page-btn is-next"
        data-page-next
        :disabled="!inputEnabled || !detail.canNextPage"
        title="下一页 [102]"
        @click="trigger(102)"
      >
        <span class="edge-arrow">→</span>
        <span class="edge-acc">102</span>
      </button>
    </div>

    <footer
      v-if="dockActions.length > 0"
      class="cd-action-dock"
      data-chara-action-dock
    >
      <button
        v-for="act in dockActions"
        :key="`cd-act-${act.acc}`"
        type="button"
        class="cd-act-btn"
        :data-chara-act="act.acc"
        :disabled="!inputEnabled"
        :title="act.tooltip || act.label"
        @click="trigger(act.acc)"
      >
        <span class="cd-act-inner">
          <span class="acc">[{{ act.acc }}]</span>
          <span
            class="cd-act-label"
            :style="act.color ? { color: act.color } : undefined"
          >
            {{ act.label }}
          </span>
        </span>
        <TimeCostIcon v-if="act.costsTime" tooltip="消耗半日时段" />
      </button>
    </footer>
  </section>
</template>

<style scoped lang="scss">
.chara-detail-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cd-header-card {
  flex: none;
  padding: 10px 13px;
  border-radius: 5px;
  background: rgba(19, 15, 25, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.cd-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.cd-identity,
.cd-combat-pills {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.cd-no {
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #cfa86b;
}

.cd-name {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(17px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}

.cd-badge {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);

  &.is-love {
    background: rgba(255, 100, 100, 0.16);
    border-color: rgba(255, 100, 100, 0.45);
    color: #ff9e9e;
  }

  &.is-fav {
    color: #ffd787;
    border-color: rgba(255, 215, 135, 0.45);
  }

  &.is-title {
    background: rgba(255, 135, 215, 0.12);
    border-color: rgba(255, 135, 215, 0.4);
    color: #ffb8e8;
  }
}

.cd-pill {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  padding: 1px 7px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #dfd6ce;

  &.is-lv {
    color: #f1d399;
    border-color: rgba(207, 168, 107, 0.38);
    font-weight: 600;
  }
}

.cd-gauges-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.cd-nav-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 6px;
  border-top: 1px dashed rgba(255, 255, 255, 0.09);
}

.cd-page-indicator {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #9e938d;
}

.cd-page-count {
  font-weight: 700;
  color: #f1d399;
}

.cd-page-dot {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: inherit;
  font-size: calc(12px * var(--era-ui-scale, 1));
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #b4a9a2;
  cursor: pointer;
  transition: all 0.12s;

  &:hover:not(:disabled) {
    border-color: rgba(207, 168, 107, 0.65);
    background: rgba(207, 168, 107, 0.14);
    color: #f6ead6;
  }

  &.is-current {
    background: rgba(207, 168, 107, 0.22);
    border-color: #cfa86b;
    color: #fff6e0;
    font-weight: 700;
    cursor: default;

    .dot-sym {
      color: #f0be67;
    }
  }

  &:disabled:not(.is-current) {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.cd-nav-btns {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cd-nav-btn {
  padding: 3px 9px;
  border-radius: 3px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(26, 21, 34, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  color: #ebe4de;
  cursor: pointer;

  &.is-exit {
    border-color: rgba(226, 92, 108, 0.5);
    background: rgba(58, 22, 30, 0.82);
    color: #ffd0d7;
  }

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    background: rgba(207, 168, 107, 0.18);
  }

  &:disabled {
    opacity: 0.36;
    cursor: not-allowed;
  }
}

.cd-reading-band {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  gap: 8px;
}

.edge-page-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.72);
  border: 1px solid rgba(207, 168, 107, 0.24);
  color: #e4d4b7;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.14s;

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.16);
    border-color: rgba(241, 211, 153, 0.72);
    color: #fff6e0;
  }

  &:disabled {
    opacity: 0.24;
    cursor: not-allowed;
  }
}

.edge-arrow {
  font-size: calc(18px * var(--era-ui-scale, 1));
  font-weight: 700;
  line-height: 1;
}

.edge-acc {
  font-family: Consolas, monospace;
  font-size: calc(10px * var(--era-ui-scale, 1));
  color: #cfa86b;
}

.cd-body-scroll {
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 12px 16px;
  border-radius: 5px;
  background: rgba(15, 12, 20, 0.82);
  border: 1px solid rgba(207, 168, 107, 0.22);
}

.cd-body-content {
  color: #ebe4de;
}

.cd-action-dock {
  flex: none;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  padding: 8px 10px;
  border-radius: 5px;
  background: rgba(18, 14, 24, 0.88);
  border: 1px solid rgba(207, 168, 107, 0.28);
}

.cd-act-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 4px;
  text-align: left;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  background: rgba(25, 20, 33, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.28);
  color: #ebe4de;
  cursor: pointer;
  min-width: 0;

  &:hover:not(:disabled) {
    background: rgba(38, 30, 49, 0.96);
    border-color: rgba(241, 211, 153, 0.65);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.cd-act-inner {
  display: inline-flex;
  align-items: baseline;
  min-width: 0;
}

.cd-act-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.acc {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
  margin-right: 4px;
  flex: none;
}

@media (max-width: 1100px) {
  .cd-action-dock {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .cd-gauges-row {
    grid-template-columns: 1fr;
  }

  .cd-reading-band {
    grid-template-columns: 36px minmax(0, 1fr) 36px;
    gap: 5px;
  }
}
</style>
