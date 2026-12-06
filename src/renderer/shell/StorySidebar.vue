<script setup>
import { computed } from 'vue';

import GaugeBar from '@/renderer/shell/GaugeBar.vue';
import { getBadgeIcon, stripShellEmoji } from '@/renderer/shell/shell-assets';
import { getGameVersion } from '@/renderer/utils/value-utils';

// eslint-disable-next-line no-undef
const props = defineProps({
  gameBase: { type: Object, default: () => ({}) },
  sidebar: { type: Object, default: null },
  backlogCount: { type: Number, default: 0 },
  activeAccelerators: { type: Array, default: () => [] },
  inputEnabled: { type: Boolean, default: false },
  drawerOpen: { type: Boolean, default: false },
  hasDungeonPanel: { type: Boolean, default: false },
});

// eslint-disable-next-line no-undef
const emit = defineEmits([
  'close-drawer',
  'open-backlog',
  'open-config',
  'open-copyright',
  'open-inspect',
  'trigger-shortcut',
]);

const titleText = computed(() => props.gameBase?.title || '魔王 Redux');
const versionText = computed(() => {
  if (props.gameBase?.versionName) {
    return `v${props.gameBase.versionName}`;
  }
  if (props.gameBase?.version) {
    return `v${getGameVersion(props.gameBase.version)}`;
  }
  return '';
});

const acceleratorSet = computed(
  () => new Set((props.activeAccelerators || []).map((x) => String(x))),
);

const shortcutDefs = [
  { acc: '200', label: '保存' },
  { acc: '300', label: '读取' },
  { acc: '777', label: '设置' },
  { acc: '888', label: '通信' },
  { acc: '998', label: '调教典' },
];

function isShortcutReady(acc) {
  return props.inputEnabled && acceleratorSet.value.has(acc);
}

function renderBars(bars) {
  return Array.isArray(bars) ? bars : [];
}
</script>

<template>
  <aside
    class="story-sidebar"
    :class="{ 'is-open': drawerOpen }"
    aria-label="全局状态栏"
  >
    <div class="sb-head">
      <div class="sb-brand">
        <span class="sb-title-main">{{ titleText }}</span>
        <span v-if="versionText" class="sb-ver">{{ versionText }}</span>
      </div>
      <button
        type="button"
        class="sb-close-mobile"
        title="收起状态栏"
        @click="emit('close-drawer')"
      >
        ✕
      </button>
    </div>

    <div v-if="sidebar?.world" class="sb-card world-clock">
      <div class="clock-row">
        <span>{{ sidebar.world.dateLabel }}</span>
        <span class="clock-time">{{ sidebar.world.periodLabel }}</span>
      </div>
      <div v-if="sidebar.world.moonNote" class="moon-note">
        {{ sidebar.world.moonNote }}
      </div>
      <div v-if="sidebar.world.gold !== undefined" class="gold-row">
        <span class="gold-label-group">
          <span>金币</span>
          <button
            v-if="isShortcutReady('116')"
            type="button"
            class="link-btn"
            title="执行 [116] 打开露露姆的账本"
            @click="emit('trigger-shortcut', '116')"
          >
            账本 ↗
          </button>
        </span>
        <b>{{ sidebar.world.gold }}</b>
      </div>
    </div>

    <section v-if="sidebar?.master" class="sb-sec">
      <div class="sb-sec-title">
        <button
          type="button"
          class="sb-name-btn"
          :disabled="!isShortcutReady('495')"
          title="执行 [495] 查看魔王档案"
          @click="emit('trigger-shortcut', '495')"
        >
          {{ sidebar.master.name || '魔王' }}
        </button>
        <span
          v-if="sidebar.master.levelText"
          class="sb-meta"
          :data-tooltip-only="sidebar.master.levelTooltip ? 'true' : undefined"
          :title="sidebar.master.levelTooltip || undefined"
        >
          {{ sidebar.master.levelText }}
        </span>
      </div>
      <GaugeBar
        v-for="(bar, idx) in renderBars(sidebar.master.bars)"
        :key="`master-bar-${idx}`"
        :label="bar.label"
        :current="bar.cur"
        :max="bar.max"
        :variant="bar.variant || 'neutral'"
        :overcharge-cap="bar.overchargeCap ?? null"
        :suffix="stripShellEmoji(bar.suffix)"
      />
    </section>

    <section v-if="sidebar?.target" class="sb-sec">
      <div class="sb-sec-title">
        <strong>调教目标</strong>
        <div class="sb-inline-actions">
          <button
            type="button"
            class="link-btn"
            :disabled="!isShortcutReady('498')"
            title="执行 [498] 查看当前目标能力"
            @click="emit('trigger-shortcut', '498')"
          >
            <span class="acc">[498]</span>档案
          </button>
          <button
            type="button"
            class="link-btn"
            :disabled="!isShortcutReady('496')"
            title="执行 [496] 切换调教目标"
            @click="emit('trigger-shortcut', '496')"
          >
            <span class="acc">[496]</span>更换
          </button>
        </div>
      </div>
      <div v-if="sidebar.target.empty" class="chara-card is-empty">
        <div class="chara-top">
          <span class="chara-empty-text">
            当前目标：{{ sidebar.target.name || '未指定' }}
          </span>
        </div>
      </div>
      <div v-else class="chara-card">
        <div class="chara-top">
          <button
            type="button"
            class="chara-name is-name-btn"
            :disabled="!isShortcutReady('498')"
            :style="
              sidebar.target.color ? { color: sidebar.target.color } : undefined
            "
            title="执行 [498] 查看当前目标能力"
            @click="emit('trigger-shortcut', '498')"
          >
            {{ sidebar.target.name }}
          </button>
          <span v-if="sidebar.target.role" class="chara-sub">
            {{ sidebar.target.role }}
          </span>
        </div>
        <div v-if="sidebar.target.tags?.length" class="trait-row">
          <span
            v-for="(tag, idx) in sidebar.target.tags"
            :key="`t-tag-${idx}`"
            class="trait"
            :class="tag.tone"
          >
            {{ tag.label || tag }}
          </span>
        </div>
        <GaugeBar
          v-for="(bar, idx) in renderBars(sidebar.target.bars)"
          :key="`target-bar-${idx}`"
          :label="bar.label"
          :current="bar.cur"
          :max="bar.max"
          :variant="bar.variant || 'neutral'"
          :overcharge-cap="bar.overchargeCap ?? null"
          :suffix="stripShellEmoji(bar.suffix)"
          compact
        />
      </div>
    </section>

    <section v-if="sidebar?.assistant" class="sb-sec">
      <div class="sb-sec-title">
        <strong>助手</strong>
        <div class="sb-inline-actions">
          <button
            type="button"
            class="link-btn"
            :disabled="!isShortcutReady('499')"
            title="执行 [499] 查看当前助手能力"
            @click="emit('trigger-shortcut', '499')"
          >
            <span class="acc">[499]</span>档案
          </button>
          <button
            type="button"
            class="link-btn"
            :disabled="!isShortcutReady('497')"
            title="执行 [497] 切换助手"
            @click="emit('trigger-shortcut', '497')"
          >
            <span class="acc">[497]</span>更换
          </button>
        </div>
      </div>
      <div v-if="sidebar.assistant.empty" class="assi-card is-empty">
        <div class="assi-top">
          <span class="chara-empty-text">
            {{ sidebar.assistant.name || '未指派' }}
          </span>
        </div>
      </div>
      <div v-else class="assi-card">
        <div class="assi-top">
          <button
            type="button"
            class="assi-name is-name-btn"
            :disabled="!isShortcutReady('499')"
            :style="
              sidebar.assistant.color
                ? { color: sidebar.assistant.color }
                : undefined
            "
            title="执行 [499] 查看当前助手能力"
            @click="emit('trigger-shortcut', '499')"
          >
            {{ sidebar.assistant.name }}
          </button>
          <span v-if="sidebar.assistant.role" class="chara-sub">
            {{ sidebar.assistant.role }}
          </span>
        </div>
        <GaugeBar
          v-for="(bar, idx) in renderBars(sidebar.assistant.bars)"
          :key="`assi-bar-${idx}`"
          :label="bar.label"
          :current="bar.cur"
          :max="bar.max"
          :variant="bar.variant || 'neutral'"
          :overcharge-cap="bar.overchargeCap ?? null"
          :suffix="stripShellEmoji(bar.suffix)"
          compact
        />
      </div>
    </section>

    <section v-if="sidebar?.dungeon" class="sb-sec">
      <div class="sb-sec-title">
        <strong>地下城防线</strong>
        <button
          v-if="hasDungeonPanel"
          type="button"
          class="link-btn"
          title="查看地下城卷宗概览"
          @click="emit('open-inspect', 'dungeon-dossier')"
        >
          卷宗 ↗
        </button>
      </div>
      <div class="dg-mini">
        <div
          v-for="(kv, idx) in sidebar.dungeon.stats || []"
          :key="`dg-${idx}`"
        >
          <span>{{ kv.label }}</span>
          <b>{{ kv.value }}</b>
        </div>
      </div>
      <button
        v-if="
          sidebar.dungeon.status &&
          sidebar.dungeon.alert &&
          isShortcutReady('104')
        "
        type="button"
        class="dg-status alert is-clickable"
        title="点击执行 [104] 迎击"
        @click="emit('trigger-shortcut', '104')"
      >
        <img
          v-if="sidebar.dungeon.alert && getBadgeIcon('alert')"
          :src="getBadgeIcon('alert')"
          alt=""
          class="sb-alert-icon"
        />
        <span>{{ stripShellEmoji(sidebar.dungeon.status) }}</span>
      </button>
      <div
        v-else-if="sidebar.dungeon.status"
        class="dg-status"
        :class="{ alert: sidebar.dungeon.alert }"
      >
        <img
          v-if="sidebar.dungeon.alert && getBadgeIcon('alert')"
          :src="getBadgeIcon('alert')"
          alt=""
          class="sb-alert-icon"
        />
        <span>{{ stripShellEmoji(sidebar.dungeon.status) }}</span>
      </div>
    </section>

    <footer class="sb-footer">
      <button
        v-for="item in shortcutDefs"
        :key="item.acc"
        type="button"
        class="sys-btn"
        :disabled="!isShortcutReady(item.acc)"
        :title="
          isShortcutReady(item.acc)
            ? `执行 [${item.acc}] ${item.label}`
            : `当前界面未激活 [${item.acc}]`
        "
        @click="emit('trigger-shortcut', item.acc)"
      >
        <span>
          <span class="acc">[{{ item.acc }}]</span>{{ item.label }}
        </span>
      </button>

      <button type="button" class="sys-btn" @click="emit('open-backlog')">
        <span>回看记录</span>
        <span class="badge-num">{{ backlogCount }}</span>
      </button>
      <button type="button" class="sys-btn" @click="emit('open-config')">
        <span>引擎设置</span>
      </button>
      <button type="button" class="sys-btn" @click="emit('open-copyright')">
        <span>版权说明</span>
      </button>
    </footer>
  </aside>
</template>

<style scoped lang="scss">
.story-sidebar {
  position: relative;
  z-index: 5;
  background: linear-gradient(
    180deg,
    rgba(16, 13, 21, 0.95) 0%,
    rgba(11, 9, 15, 0.97) 100%
  );
  border-right: 1px solid rgba(207, 168, 107, 0.28);
  box-shadow: 6px 0 32px rgba(0, 0, 0, 0.55);
  display: flex;
  flex-direction: column;
  padding: 14px 15px 12px;
  gap: 10px;
  overflow-y: auto;
  overflow-x: hidden;
  color: #ebe4de;
  min-height: 0;
}

.sb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 7px;
  border-bottom: 1px solid rgba(207, 168, 107, 0.28);
}

.sb-brand {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.sb-title-main {
  font-family: 'Noto Serif SC', 'Source Han Serif SC', Georgia, serif;
  font-size: calc(19px * var(--era-ui-scale, 1));
  font-weight: 700;
  letter-spacing: 1.5px;
  color: #cfa86b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sb-ver {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #7d726c;
  flex: none;
}

.sb-close-mobile {
  display: none;
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #b4a9a2;
  border-radius: 3px;
  padding: 2px 7px;
  cursor: pointer;
  margin-left: 8px;
}

.sb-card {
  padding: 9px 11px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(218, 195, 152, 0.17);
}

.clock-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: calc(13.5px * var(--era-ui-scale, 1));
  font-weight: 600;
}

.clock-time {
  color: #f1d399;
  font-size: calc(13px * var(--era-ui-scale, 1));
}

.moon-note {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #ffe680;
  margin-top: 3px;
}

.gold-label-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.gold-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 7px;
  padding-top: 7px;
  border-top: 1px dashed rgba(255, 255, 255, 0.08);
  font-size: calc(13px * var(--era-ui-scale, 1));

  span {
    color: #b4a9a2;
  }

  b {
    font-family: 'Noto Serif SC', Georgia, serif;
    font-size: calc(16px * var(--era-ui-scale, 1));
    color: #f0cc75;
    font-variant-numeric: tabular-nums;
  }
}

.sb-sec {
  padding-top: 9px;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
}

.sb-sec-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #b4a9a2;
  margin-bottom: 6px;

  strong {
    color: #ebe4de;
    font-weight: 600;
    font-size: calc(13.5px * var(--era-ui-scale, 1));
  }
}

.sb-meta {
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  color: #9e845a;
}

.chara-card {
  padding: 8px 10px;
  border-radius: 4px;
  background: rgba(28, 21, 34, 0.72);
  border: 1px solid rgba(207, 168, 107, 0.28);
}

.chara-top,
.assi-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 5px;
}

.chara-name {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(15.5px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #ff8cb3;
}

.chara-sub {
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #b4a9a2;
}

.trait-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 7px;
}

.trait {
  font-size: calc(11px * var(--era-ui-scale, 1));
  padding: 1px 6px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.11);
  color: #b4a9a2;

  &.pink {
    color: #ff9ec0;
    border-color: rgba(255, 158, 192, 0.35);
  }

  &.cloth {
    color: #f5d694;
    border-color: rgba(245, 214, 148, 0.32);
  }
}

.assi-card {
  padding: 7px 10px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(218, 195, 152, 0.17);
}

.assi-name {
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #c8b6ff;
}

.sb-name-btn,
.is-name-btn {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
  text-align: left;
  transition: opacity 0.14s ease, filter 0.14s ease;

  &:hover:not(:disabled) {
    filter: brightness(1.14);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  &:disabled {
    cursor: default;
    opacity: 0.78;
  }
}

.sb-name-btn {
  color: #e4d8cd;
  font-weight: 600;
}

.dg-mini {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 10px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  color: #b4a9a2;
  font-variant-numeric: tabular-nums;

  div {
    display: flex;
    justify-content: space-between;
  }

  b {
    color: #ebe4de;
    font-weight: 600;
  }
}

.dg-status {
  margin-top: 6px;
  padding: 4px 8px;
  border-radius: 3px;
  font-size: calc(12px * var(--era-ui-scale, 1));
  background: rgba(140, 227, 184, 0.06);
  border: 1px solid rgba(140, 227, 184, 0.18);
  color: #a7d9be;
  width: 100%;
  text-align: left;
  font-family: inherit;

  &.alert {
    background: rgba(184, 66, 82, 0.18);
    border-color: rgba(212, 78, 90, 0.45);
    color: #ffc2c8;
  }

  &.is-clickable {
    cursor: pointer;
    transition: all 0.14s;

    &:hover {
      background: rgba(206, 72, 92, 0.28);
      border-color: rgba(242, 118, 132, 0.72);
    }
  }
}

.sb-inline-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.link-btn {
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 3px;
  padding: 1px 6px;
  color: #9e938d;
  font-family: inherit;
  font-size: calc(11px * var(--era-ui-scale, 1));
  cursor: pointer;
  transition: all 0.14s;

  &:hover:not(:disabled) {
    color: #f1d399;
    border-color: rgba(207, 168, 107, 0.48);
    background: rgba(207, 168, 107, 0.1);
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}

.chara-card.is-empty,
.assi-card.is-empty {
  border-style: dashed;
  border-color: rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.015);
}

.chara-empty-text {
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  color: #7d726c;
}

:deep(.era-gauge-suffix) {
  margin-left: 4px;
  color: #ffcf70;
  font-size: calc(10.5px * var(--era-ui-scale, 1));
  font-weight: 600;
}

.sb-footer {
  margin-top: auto;
  padding-top: 9px;
  border-top: 1px solid rgba(207, 168, 107, 0.28);
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}

.sys-btn {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.11);
  border-radius: 3px;
  padding: 6px 7px;
  color: #b4a9a2;
  font-family: inherit;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  cursor: pointer;
  text-align: left;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.14s;

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.12);
    border-color: rgba(207, 168, 107, 0.45);
    color: #ebe4de;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.acc {
  font-family: Consolas, 'Cascadia Mono', monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #9e845a;
  margin-right: 4px;
}

.badge-num {
  font-family: Consolas, monospace;
  font-size: calc(11px * var(--era-ui-scale, 1));
  color: #cfa86b;
}

@media (max-width: 1060px) {
  .story-sidebar {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: 292px;
    z-index: 55;
    transform: translateX(-102%);
    transition: transform 0.2s ease;

    &.is-open {
      transform: translateX(0);
    }
  }

  .sb-close-mobile {
    display: inline-block;
  }
}

.dg-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.sb-alert-icon {
  width: 15px;
  height: 15px;
  border-radius: 2px;
  object-fit: cover;
  flex: none;
  pointer-events: none;
}
</style>
