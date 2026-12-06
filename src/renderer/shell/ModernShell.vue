<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from 'vue';
import { Line } from 'vue-chartjs';

import PrintBlock from '@/renderer/components/print-block.vue';
import AblupStage from '@/renderer/shell/AblupStage.vue';
import AtelierStage from '@/renderer/shell/AtelierStage.vue';
import LaboStage from '@/renderer/shell/LaboStage.vue';
import BacklogDrawer from '@/renderer/shell/BacklogDrawer.vue';
import BankStage from '@/renderer/shell/BankStage.vue';
import BattleHudBanner from '@/renderer/shell/BattleHudBanner.vue';
import CharaDetailStage from '@/renderer/shell/CharaDetailStage.vue';
import CharaRosterStage from '@/renderer/shell/CharaRosterStage.vue';
import SubpageHeaderBar from '@/renderer/shell/SubpageHeaderBar.vue';
import HubStage from '@/renderer/shell/HubStage.vue';
import PtjStage from '@/renderer/shell/PtjStage.vue';
import QuestStage from '@/renderer/shell/QuestStage.vue';
import SaveLoadStage from '@/renderer/shell/SaveLoadStage.vue';
import ShopStage from '@/renderer/shell/ShopStage.vue';
import DungeonStage from '@/renderer/shell/DungeonStage.vue';
import InnerSanctumStage from '@/renderer/shell/InnerSanctumStage.vue';
import InfrastructureStage from '@/renderer/shell/InfrastructureStage.vue';
import LedgerStage from '@/renderer/shell/LedgerStage.vue';
import SovereignTalentStage from '@/renderer/shell/SovereignTalentStage.vue';
import TitleStage from '@/renderer/shell/TitleStage.vue';
import AchievementStage from '@/renderer/shell/AchievementStage.vue';
import TreasuryStage from '@/renderer/shell/TreasuryStage.vue';
import InspectModal from '@/renderer/shell/InspectModal.vue';
import StorySidebar from '@/renderer/shell/StorySidebar.vue';
import TrainCommandDock from '@/renderer/shell/TrainCommandDock.vue';
import TrainStatusPanel from '@/renderer/shell/TrainStatusPanel.vue';
import WardrobeStage from '@/renderer/shell/WardrobeStage.vue';
import {
  closeDrawers,
  openModal,
  toggleBacklog,
  toggleLeftDrawer,
  toggleRightDrawer,
  cycleMotionLevel,
  updateShellPrefs,
} from '@/renderer/shell/shell-store';
import BannerParticles from '@/renderer/shell/BannerParticles.vue';
import {
  getExpeditionBanner,
  stripShellEmojiPreserveLayout,
} from '@/renderer/shell/shell-assets';
import '@/renderer/shell/shell-motion.scss';
import {
  detectPassagePaging,
  stripInlinePagingLines,
  stripPromotedHeaderActions,
} from '@/renderer/shell/paging-utils';
import { lineType } from '@/renderer/utils/embedded';

// eslint-disable-next-line no-undef
const props = defineProps({
  backStyle: { type: Object, default: () => ({}) },
  buttonValCount: { type: Number, default: 0 },
  defaultSetting: { type: Object, default: () => ({}) },
  dialogOpen: { type: Boolean, default: false },
  gameBase: { type: Object, default: () => ({}) },
  gameConfig: { type: Object, default: () => ({}) },
  getLineKeyRoot: { type: Function, required: true },
  getMainStyle: { type: Object, default: () => ({}) },
  getParagraphStyle: { type: Function, required: true },
  inputParam: { type: Object, default: () => ({}) },
  lines: { type: Array, default: () => [] },
  overStyle: { type: Object, default: () => ({}) },
  shellState: { type: Object, default: () => ({}) },
});

// eslint-disable-next-line no-undef
const emit = defineEmits([
  'value-return',
  'input-submit',
  'input-any',
  'update:input-val',
  'open-config',
  'open-copyright',
]);

const modernScrollbar = useTemplateRef('modernScrollbar');
const modernInput = useTemplateRef('modernInput');

// eslint-disable-next-line no-undef
defineExpose({
  getScrollbar: () => modernScrollbar.value,
  getInput: () => modernInput.value,
});

function collectActiveAccelerators(items, minValCount, out) {
  if (!Array.isArray(items)) return;
  for (const item of items) {
    if (!item || item.show === false || item.__uiOnly) continue;
    if (
      item.type === lineType.button &&
      !item.disabled &&
      item.valCount >= minValCount &&
      item.accelerator !== undefined
    ) {
      out.push(item.accelerator);
    } else if (
      (item.type === lineType.multiCol || item.type === lineType.inColRows) &&
      Array.isArray(item.columns)
    ) {
      collectActiveAccelerators(item.columns, minValCount, out);
    }
  }
}

const activeAccelerators = computed(() => {
  const out = [];
  collectActiveAccelerators(props.lines, props.buttonValCount, out);
  return out;
});

const MODAL_PANEL_IDS = new Set([
  'dungeon-dossier',
  'treasury-preview',
  'battle-hud',
  'subpage-header',
]);

const battleHudData = computed(() =>
  props.shellState?.scene?.mode === 'battle'
    ? props.shellState?.panels?.['battle-hud']?.data || null
    : null,
);

const subpageHeaderData = computed(() =>
  props.shellState?.scene?.mode === 'subpage'
    ? props.shellState?.panels?.['subpage-header']?.data || null
    : null,
);

const trainStatusData = computed(() =>
  props.shellState?.scene?.mode === 'train'
    ? props.shellState?.panels?.['train-status']?.data || null
    : null,
);

const panelList = computed(() =>
  Object.values(props.shellState?.panels || {}).filter(
    (panel) =>
      panel && !MODAL_PANEL_IDS.has(panel.id) && panel.id !== 'train-status',
  ),
);

const hasRightPanel = computed(
  () => props.shellState?.scene?.mode === 'train' || panelList.value.length > 0,
);

function hasMeaningfulLinesFrom(lines, startIndex = 0) {
  if (!Array.isArray(lines) || startIndex < 0) return false;
  for (let i = startIndex; i < lines.length; i += 1) {
    const line = lines[i];
    if (
      line &&
      !line.__uiOnly &&
      line.show !== false &&
      line.type !== lineType.empty &&
      line.type !== lineType.lineUp
    ) {
      return true;
    }
  }
  return false;
}

const hasPostHubLines = computed(() =>
  hasMeaningfulLinesFrom(props.lines, props.shellState?.hubLineWatermark || 0),
);

const hasPostSubpageLines = computed(() =>
  hasMeaningfulLinesFrom(
    props.lines,
    props.shellState?.subpageLineWatermark || 0,
  ),
);

const heldAnyWait = ref(Boolean(props.inputParam?.key && props.inputParam?.any));

watch(
  () => [Boolean(props.inputParam?.key), Boolean(props.inputParam?.any)],
  ([hasKey, isAny]) => {
    if (hasKey) {
      heldAnyWait.value = isAny;
    }
  },
  { immediate: true, flush: 'sync' },
);

const CLEAR_TRANSITION_HOLD_MS = 64;
const clearTransitionHold = ref(false);
let clearHoldTimer = null;
let pendingHoldFromClear = false;
const heldSceneTitle = ref('魔王 Redux');
const heldSceneSub = ref('');

function stopClearTransitionHold() {
  pendingHoldFromClear = false;
  if (clearHoldTimer !== null) {
    clearTimeout(clearHoldTimer);
    clearHoldTimer = null;
  }
  clearTransitionHold.value = false;
}

function startClearTransitionHold() {
  stopClearTransitionHold();
  clearTransitionHold.value = true;
  clearHoldTimer = setTimeout(() => {
    clearHoldTimer = null;
    clearTransitionHold.value = false;
  }, CLEAR_TRANSITION_HOLD_MS);
}

watch(
  () => props.shellState?.clearCount,
  () => {
    if (isCustomStageActive.value) {
      heldSceneTitle.value =
        props.shellState?.scene?.title || props.gameBase?.title || '魔王 Redux';
      if (props.shellState?.scene?.subtitle) {
        heldSceneSub.value = props.shellState.scene.subtitle;
      } else {
        const n = (props.shellState?.backlog?.length || 0) + 1;
        heldSceneSub.value = `第 ${n} 幕`;
      }
      pendingHoldFromClear = true;
    }
    if (!props.inputParam?.key) {
      heldAnyWait.value = false;
    }
  },
  { flush: 'sync' },
);

const effectiveAny = computed(() =>
  props.inputParam?.key ? Boolean(props.inputParam?.any) : heldAnyWait.value,
);

function isSubpageChoiceActive(choiceKey) {
  return (
    props.shellState?.scene?.mode === 'subpage' &&
    Boolean(props.shellState?.choices?.[choiceKey]) &&
    !effectiveAny.value &&
    !hasPostSubpageLines.value
  );
}

const isHubActive = computed(
  () =>
    props.shellState?.scene?.mode === 'hub' &&
    Boolean(props.shellState?.choices?.hub) &&
    !effectiveAny.value &&
    !hasPostHubLines.value,
);

const isTrainActive = computed(
  () =>
    props.shellState?.scene?.mode === 'train' &&
    Boolean(props.shellState?.choices?.train),
);

const isShopActive = computed(() => isSubpageChoiceActive('shop'));

const isSaveLoadActive = computed(() => isSubpageChoiceActive('saveload'));

const isAblupActive = computed(() => isSubpageChoiceActive('ablup'));

const isWardrobeActive = computed(() => isSubpageChoiceActive('wardrobe'));

const isCharaRosterActive = computed(() =>
  isSubpageChoiceActive('charaRoster'),
);

const isCharaDetailActive = computed(() =>
  isSubpageChoiceActive('charaDetail'),
);

const isQuestActive = computed(() => isSubpageChoiceActive('quest'));

const isAtelierActive = computed(() => isSubpageChoiceActive('atelier'));

const isLaboActive = computed(() => isSubpageChoiceActive('labo'));

const isBankActive = computed(() => isSubpageChoiceActive('bank'));

const isPtjActive = computed(() => isSubpageChoiceActive('ptj'));

const isSovereignTalentActive = computed(() =>
  isSubpageChoiceActive('sovereignTalent'),
);

const isAchievementActive = computed(() => isSubpageChoiceActive('achievement'));

const isTreasuryActive = computed(() => isSubpageChoiceActive('treasury'));

const isDungeonActive = computed(() => isSubpageChoiceActive('dungeon'));

const isInnerSanctumActive = computed(() =>
  isSubpageChoiceActive('innerSanctum'),
);

const isInfrastructureActive = computed(() =>
  isSubpageChoiceActive('infrastructure'),
);

const isLedgerActive = computed(() => isSubpageChoiceActive('ledger'));

const isTitleActive = computed(() => isSubpageChoiceActive('title'));

const isCustomStageActive = computed(
  () =>
    isHubActive.value ||
    isShopActive.value ||
    isSaveLoadActive.value ||
    isAblupActive.value ||
    isWardrobeActive.value ||
    isCharaRosterActive.value ||
    isCharaDetailActive.value ||
    isQuestActive.value ||
    isAtelierActive.value ||
    isLaboActive.value ||
    isBankActive.value ||
    isPtjActive.value ||
    isSovereignTalentActive.value ||
    isAchievementActive.value ||
    isTreasuryActive.value ||
    isDungeonActive.value ||
    isInnerSanctumActive.value ||
    isInfrastructureActive.value ||
    isLedgerActive.value ||
    isTitleActive.value,
);

const visibleLines = computed(() => {
  if (props.shellState?.scene?.mode === 'train') {
    const twm = props.shellState?.trainLineWatermark || 0;
    if (twm > 0) {
      const liveLines = props.lines.slice(twm);
      if (hasMeaningfulLinesFrom(liveLines, 0)) {
        return liveLines;
      }
      if (
        Array.isArray(props.shellState?.lastTrainRoundLines) &&
        props.shellState.lastTrainRoundLines.length > 0
      ) {
        return props.shellState.lastTrainRoundLines;
      }
      return liveLines;
    }
    if (
      props.shellState?.trainSoftClear &&
      Array.isArray(props.shellState?.lastTrainRoundLines) &&
      props.shellState.lastTrainRoundLines.length > 0
    ) {
      return props.shellState.lastTrainRoundLines;
    }
  }
  const swm = props.shellState?.subpageLineWatermark || 0;
  if (
    props.shellState?.scene?.mode === 'subpage' &&
    swm > 0 &&
    hasPostSubpageLines.value
  ) {
    return props.lines.slice(swm);
  }
  const wm = props.shellState?.hubLineWatermark || 0;
  if (
    props.shellState?.scene?.mode === 'hub' &&
    wm > 0 &&
    hasPostHubLines.value
  ) {
    return props.lines.slice(wm);
  }
  return props.lines;
});

watch(
  [
    () => props.shellState?.clearCount,
    isCustomStageActive,
    () => Boolean(props.inputParam?.key),
    () => hasMeaningfulLinesFrom(visibleLines.value, 0),
  ],
  ([, customActive, hasInputKey, hasLines]) => {
    if (customActive || hasInputKey || hasLines) {
      stopClearTransitionHold();
      return;
    }
    if (pendingHoldFromClear) {
      startClearTransitionHold();
    }
  },
  { flush: 'pre' },
);

const EMPTY_PASSAGE_PAGING = {
  active: false,
  prevAcc: null,
  nextAcc: null,
  canPrev: false,
  canNext: false,
  prevTitle: '',
  nextTitle: '',
};

const explicitPassagePaging = computed(() => {
  if (props.shellState?.scene?.mode === 'subpage') {
    const headerData = props.shellState?.panels?.['subpage-header']?.data;
    if (
      headerData?.paging &&
      (!headerData.kind || headerData.kind === props.shellState?.scene?.subpage)
    ) {
      return headerData.paging;
    }
  }
  return props.shellState?.scene?.paging || null;
});

const passagePaging = computed(() => {
  if (
    isCustomStageActive.value ||
    isTrainActive.value ||
    effectiveAny.value
  ) {
    return EMPTY_PASSAGE_PAGING;
  }
  return detectPassagePaging(
    visibleLines.value,
    props.buttonValCount,
    explicitPassagePaging.value,
  );
});

const activeHeaderQuickActions = computed(() => {
  if (isCustomStageActive.value || !subpageHeaderData.value) {
    return [];
  }
  const list = subpageHeaderData.value.quickActions || [];
  if (list.length === 0) {
    return [];
  }
  const activeSet = new Set(activeAccelerators.value.map((x) => String(x)));
  return list.filter((act) => activeSet.has(String(act.acc)));
});

function sanitizeModernSpan(span) {
  if (typeof span === 'string') {
    return stripShellEmojiPreserveLayout(span);
  }
  if (span && typeof span === 'object' && typeof span.content === 'string') {
    const cleaned = stripShellEmojiPreserveLayout(span.content);
    return cleaned === span.content ? span : { ...span, content: cleaned };
  }
  return span;
}

function sanitizeModernLine(line) {
  if (!line || typeof line !== 'object') return line;
  let changed = false;
  let nextContent = line.content;
  if (typeof line.content === 'string') {
    const c = stripShellEmojiPreserveLayout(line.content);
    if (c !== line.content) {
      nextContent = c;
      changed = true;
    }
  }
  let nextContents = line.contents;
  if (Array.isArray(line.contents)) {
    const mapped = line.contents.map(sanitizeModernSpan);
    if (mapped.some((v, idx) => v !== line.contents[idx])) {
      nextContents = mapped;
      changed = true;
    }
  }
  let nextColumns = line.columns;
  if (Array.isArray(line.columns)) {
    const mapped = line.columns.map(sanitizeModernLine);
    if (mapped.some((v, idx) => v !== line.columns[idx])) {
      nextColumns = mapped;
      changed = true;
    }
  }
  if (!changed) return line;
  return {
    ...line,
    ...(nextContent !== line.content ? { content: nextContent } : {}),
    ...(nextContents !== line.contents ? { contents: nextContents } : {}),
    ...(nextColumns !== line.columns ? { columns: nextColumns } : {}),
  };
}

const displayPassageLines = computed(() => {
  let list = stripInlinePagingLines(
    visibleLines.value,
    props.buttonValCount,
    passagePaging.value,
  );
  if (activeHeaderQuickActions.value.length > 0) {
    list = stripPromotedHeaderActions(
      list,
      props.buttonValCount,
      activeHeaderQuickActions.value,
    );
  }
  if (battleHudData.value) {
    list = list.filter((line) => !line?.__legacyBattleHud);
  }
  return list.map(sanitizeModernLine);
});

function triggerPassagePage(acc, disabled = false) {
  if (!props.inputParam?.key || disabled || acc === null || acc === undefined) {
    return;
  }
  emit('value-return', Number(acc));
}

const hasDungeonPanel = computed(() =>
  Boolean(props.shellState?.panels?.['dungeon-dossier']),
);

const sceneTitle = computed(() =>
  clearTransitionHold.value
    ? heldSceneTitle.value
    : props.shellState?.scene?.title || props.gameBase?.title || '魔王 Redux',
);

const sceneSub = computed(() => {
  if (clearTransitionHold.value) {
    return heldSceneSub.value;
  }
  if (props.shellState?.scene?.subtitle) {
    return props.shellState.scene.subtitle;
  }
  const n = (props.shellState?.backlog?.length || 0) + 1;
  return `第 ${n} 幕`;
});

const normalizedBackStyle = computed(() => {
  const hasImg = Boolean(props.backStyle?.backgroundImage);
  const rawOpacity = Number(props.backStyle?.opacity);
  return {
    ...props.backStyle,
    backgroundPositionX: hasImg
      ? 'center'
      : props.backStyle?.backgroundPositionX,
    backgroundPositionY: hasImg
      ? 'center'
      : props.backStyle?.backgroundPositionY,
    backgroundSize: hasImg ? 'cover' : props.backStyle?.backgroundSize,
    opacity: hasImg
      ? Math.min(
          0.92,
          Math.max(Number.isFinite(rawOpacity) ? rawOpacity : 0, 0.78),
        )
      : props.backStyle?.opacity,
    height: '100vh',
    width: '100vw',
    marginLeft: '0px',
    marginTop: '0px',
    position: 'fixed',
    inset: 0,
    zIndex: 1,
  };
});

const passageFontSize = computed(() => {
  const n = Number(props.shellState?.prefs?.passageFontSize);
  return Number.isFinite(n) && n >= 14 && n <= 24 ? n : 17;
});

const uiScale = computed(() =>
  Number((passageFontSize.value / 17).toFixed(4)),
);

const modernShellStyle = computed(() => ({
  '--era-ui-scale': String(uiScale.value),
  '--era-passage-font-size': `${passageFontSize.value}px`,
}));

const passageStyle = computed(() => {
  const lh = Number(props.shellState?.prefs?.lineHeight);
  return {
    fontSize: `${passageFontSize.value}px`,
    '--el-font-size-base': `${passageFontSize.value}px`,
    lineHeight:
      Number.isFinite(lh) && lh >= 1.3 && lh <= 2.4 ? String(lh) : '1.75',
  };
});

function adjustPassageFont(delta) {
  const next = Math.max(14, Math.min(24, passageFontSize.value + delta));
  updateShellPrefs({ passageFontSize: next });
}

const MOTION_LABELS = Object.freeze({
  full: '完整',
  reduced: '精简',
  off: '关闭',
});

const motionLevel = computed(() => {
  const lv = props.shellState?.prefs?.motionLevel;
  return lv === 'reduced' || lv === 'off' ? lv : 'full';
});

const motionLevelLabel = computed(
  () => MOTION_LABELS[motionLevel.value] || '完整',
);

function onCycleMotionLevel() {
  cycleMotionLevel();
}

const sceneRibbonKey = ref(0);
const showSceneRibbon = ref(false);
let sceneRibbonTimer = null;

watch(
  () => [props.shellState?.scene?.mode, props.shellState?.scene?.title],
  ([mode, title], [prevMode, prevTitle]) => {
    if (motionLevel.value === 'off') return;
    if (
      (mode === 'battle' || mode === 'story') &&
      (mode !== prevMode || title !== prevTitle)
    ) {
      if (sceneRibbonTimer) clearTimeout(sceneRibbonTimer);
      sceneRibbonKey.value += 1;
      showSceneRibbon.value = true;
      sceneRibbonTimer = setTimeout(() => {
        sceneRibbonTimer = null;
        showSceneRibbon.value = false;
      }, 540);
    }
  },
);

const commandPlaceholder = computed(() => {
  if (effectiveAny.value) {
    return '点击正文 / 滚轮向下 / 按任意键 / 长按右键继续……';
  }
  if (props.inputParam?.key) {
    return '输入指令编号回车执行';
  }
  return '等待响应……';
});

function openInspectModal(id) {
  openModal(id);
}

function onModalJump(acc) {
  closeOverlaysAndRefocus();
  emit('value-return', Number(acc));
}

const WHEEL_ADVANCE_COOLDOWN_MS = 140;
const DRAG_SELECT_THRESHOLD_PX = 5;
let lastWheelAdvanceAt = 0;
let passagePointerDown = null;

function hasActiveOverlay() {
  const hasDomModal =
    typeof document !== 'undefined' &&
    Boolean(
      document.activeElement?.closest?.(
        '.el-dialog,.el-message-box,.el-overlay',
      ) || document.querySelector('.el-message-box'),
    );
  return Boolean(
    props.dialogOpen ||
      hasDomModal ||
      props.shellState?.backlogOpen ||
      props.shellState?.leftDrawerOpen ||
      props.shellState?.rightDrawerOpen ||
      props.shellState?.activeModal,
  );
}

function isPassageAtBottom() {
  const wrap = modernScrollbar.value?.wrapRef;
  if (!wrap) {
    return true;
  }
  return wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - 2;
}

function onPassageWheel(event) {
  if (hasActiveOverlay()) {
    return;
  }
  if (
    !props.inputParam?.key ||
    !props.inputParam?.any ||
    props.inputParam?.carouselPaused
  ) {
    return;
  }
  if (!event || !(event.deltaY > 0)) {
    return;
  }
  if (!isPassageAtBottom()) {
    return;
  }
  event.preventDefault();
  const now = Date.now();
  if (now - lastWheelAdvanceAt < WHEEL_ADVANCE_COOLDOWN_MS) {
    return;
  }
  lastWheelAdvanceAt = now;
  if (props.inputParam?.pauseCapable) {
    emit('value-return', '__STEP_NEXT__');
    return;
  }
  emit('input-submit');
}

function onPassageMouseDown(event) {
  if (!event || event.button !== 0 || hasActiveOverlay()) {
    passagePointerDown = null;
    return;
  }
  if (props.inputParam?.any || !props.inputParam?.key) {
    // Prevent Chromium native double/triple-click selection when rapidly clicking to advance
    if (event.detail >= 2) {
      event.preventDefault();
    }
  }
  passagePointerDown = {
    x: event.clientX ?? 0,
    y: event.clientY ?? 0,
  };
}

function onPassageClick(event) {
  if (hasActiveOverlay()) {
    passagePointerDown = null;
    return;
  }
  const down = passagePointerDown;
  passagePointerDown = null;

  if (down && event) {
    const dx = (event.clientX ?? down.x) - down.x;
    const dy = (event.clientY ?? down.y) - down.y;
    if (Math.hypot(dx, dy) >= DRAG_SELECT_THRESHOLD_PX) {
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.getSelection &&
      String(window.getSelection()).length > 0
    ) {
      window.getSelection()?.removeAllRanges?.();
    }
    if (props.inputParam?.key && props.inputParam?.any && props.inputParam?.pauseCapable) {
      emit('value-return', '__STEP_NEXT__');
      return;
    }
    emit('input-submit');
    return;
  }

  if (typeof window !== 'undefined' && window.getSelection) {
    const sel = window.getSelection();
    if (sel && String(sel).length > 0) {
      return;
    }
  }
  if (props.inputParam?.key && props.inputParam?.any && props.inputParam?.pauseCapable) {
    emit('value-return', '__STEP_NEXT__');
    return;
  }
  emit('input-submit');
}

function closeOverlaysAndRefocus() {
  closeDrawers();
  nextTick(() => {
    modernInput.value?.focus();
  });
}

function onWindowKeyDown(event) {
  const hasShellOverlay =
    props.shellState?.backlogOpen ||
    props.shellState?.leftDrawerOpen ||
    props.shellState?.rightDrawerOpen ||
    props.shellState?.activeModal;
  const overlayOpen = hasActiveOverlay();
  if (event.key === 'Escape' && hasShellOverlay) {
    event.preventDefault();
    event.stopImmediatePropagation();
    closeOverlaysAndRefocus();
    return;
  }
  if (overlayOpen) {
    return;
  }
  if (
    props.inputParam?.key &&
    props.inputParam?.any &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey
  ) {
    if (
      event.target &&
      typeof event.target.closest === 'function' &&
      event.target.closest('.el-dialog,.el-message-box,.el-overlay')
    ) {
      return;
    }
    const k = event.key;
    if (props.inputParam?.pauseCapable) {
      if (k === ' ' || k === 'Spacebar') {
        event.preventDefault();
        if (!event.repeat) {
          emit('value-return', '__PAUSE_TOGGLE__');
        }
        return;
      }
      if (k === 'Enter') {
        event.preventDefault();
        emit('value-return', '__STEP_NEXT__');
        return;
      }
      // 自动播报态下屏蔽其他任意键，避免误触直接触发整段狂暴跳过
      return;
    }
    if (
      k === ' ' ||
      k === 'Spacebar' ||
      k === 'Enter' ||
      (typeof k === 'string' && k.length === 1)
    ) {
      event.preventDefault();
      emit('input-submit');
      return;
    }
  }
  if (
    passagePaging.value.active &&
    props.inputParam?.key &&
    !props.inputParam?.any &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey
  ) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return;
    }
    if (
      event.key === 'ArrowLeft' &&
      passagePaging.value.canPrev &&
      passagePaging.value.prevAcc !== null
    ) {
      event.preventDefault();
      triggerPassagePage(passagePaging.value.prevAcc, false);
    } else if (
      event.key === 'ArrowRight' &&
      passagePaging.value.canNext &&
      passagePaging.value.nextAcc !== null
    ) {
      event.preventDefault();
      triggerPassagePage(passagePaging.value.nextAcc, false);
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', onWindowKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onWindowKeyDown);
  stopClearTransitionHold();
  if (sceneRibbonTimer) {
    clearTimeout(sceneRibbonTimer);
    sceneRibbonTimer = null;
  }
});
</script>

<template>
  <el-container
    data-shell="modern"
    :data-motion-level="motionLevel"
    class="era-modern-shell"
    :style="modernShellStyle"
    :class="{
      'has-right-panel': hasRightPanel,
      'mode-story': shellState.scene?.mode === 'story',
      'left-drawer-open': shellState.leftDrawerOpen,
      'right-drawer-open': shellState.rightDrawerOpen,
    }"
  >
    <div class="era-modern-backdrop-base" />
    <div :style="normalizedBackStyle" />
    <div class="era-modern-scrim" />

    <div
      v-if="shellState.leftDrawerOpen || shellState.rightDrawerOpen"
      class="drawer-backdrop"
      @click="closeOverlaysAndRefocus()"
    />

    <StorySidebar
      :game-base="gameBase"
      :sidebar="shellState.sidebar"
      :backlog-count="shellState.backlog?.length || 0"
      :active-accelerators="activeAccelerators"
      :input-enabled="Boolean(inputParam.key)"
      :drawer-open="Boolean(shellState.leftDrawerOpen)"
      :has-dungeon-panel="hasDungeonPanel"
      @close-drawer="toggleLeftDrawer(false)"
      @open-backlog="toggleBacklog(true)"
      @open-config="emit('open-config')"
      @open-copyright="emit('open-copyright')"
      @open-inspect="openInspectModal($event)"
      @trigger-shortcut="emit('value-return', Number($event))"
    />

    <el-main class="modern-stage" :style="getMainStyle">
      <div class="stage-inner">
        <div
          v-if="showSceneRibbon"
          :key="`ribbon-${sceneRibbonKey}`"
          data-scene-ribbon
          class="maou-scene-ribbon"
          aria-hidden="true"
        />
        <header class="scene-head">
          <div class="scene-title">
            <button
              type="button"
              class="head-btn left-toggle-btn"
              @click="toggleLeftDrawer()"
            >
              ≡ 状态栏
            </button>
            <h1>{{ sceneTitle }}</h1>
            <span v-if="sceneSub" class="scene-sub">{{ sceneSub }}</span>
          </div>

          <div class="head-nav">
            <button
              v-if="hasRightPanel"
              type="button"
              class="head-btn right-toggle-btn"
              @click="toggleRightDrawer()"
            >
              参数与槽位
            </button>
            <span
              class="font-size-group"
              :title="`正文字号：${passageFontSize}px`"
            >
              <button
                type="button"
                class="head-btn font-btn"
                data-font-dec
                :title="`缩小正文字号（当前 ${passageFontSize}px）`"
                :disabled="passageFontSize <= 14"
                @click="adjustPassageFont(-1)"
              >
                字号-
              </button>
              <button
                type="button"
                class="head-btn font-btn"
                data-font-inc
                :title="`放大正文字号（当前 ${passageFontSize}px）`"
                :disabled="passageFontSize >= 24"
                @click="adjustPassageFont(1)"
              >
                字号+
              </button>
            </span>
            <button
              type="button"
              class="head-btn motion-btn"
              data-motion-toggle
              :title="`切换界面动效档位（当前：${motionLevelLabel}，点击在完整/精简/关闭间循环）`"
              @click="onCycleMotionLevel()"
            >
              动效：{{ motionLevelLabel }}
            </button>
            <button type="button" class="head-btn" @click="toggleBacklog(true)">
              回看 ({{ shellState.backlog?.length || 0 }})
            </button>
            <button type="button" class="head-btn" @click="emit('open-config')">
              设置
            </button>
          </div>
        </header>

        <HubStage
          v-if="isHubActive"
          :hub="shellState.choices.hub"
          :sidebar="shellState.sidebar"
          :input-enabled="Boolean(inputParam.key)"
          :motion-level="motionLevel"
          @trigger-action="emit('value-return', Number($event))"
          @open-inspect="openInspectModal($event)"
        />

        <ShopStage
          v-else-if="isShopActive"
          :shop="shellState.choices.shop"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <SaveLoadStage
          v-else-if="isSaveLoadActive"
          :saveload="shellState.choices.saveload"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <AblupStage
          v-else-if="isAblupActive"
          :ablup="shellState.choices.ablup"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <WardrobeStage
          v-else-if="isWardrobeActive"
          :wardrobe="shellState.choices.wardrobe"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <CharaRosterStage
          v-else-if="isCharaRosterActive"
          :roster="shellState.choices.charaRoster"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <CharaDetailStage
          v-else-if="isCharaDetailActive"
          :detail="shellState.choices.charaDetail"
          :lines="lines"
          :body-end-index="shellState.charaDetailBodyEnd || 0"
          :button-val-count="buttonValCount"
          :default-setting="defaultSetting"
          :get-line-key-root="getLineKeyRoot"
          :get-paragraph-style="getParagraphStyle"
          :passage-style="passageStyle"
          :active-accelerators="activeAccelerators"
          :input-enabled="Boolean(inputParam.key)"
          @value-return="emit('value-return', Number($event))"
        />

        <QuestStage
          v-else-if="isQuestActive"
          :quest="shellState.choices.quest"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <AtelierStage
          v-else-if="isAtelierActive"
          :atelier="shellState.choices.atelier"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <LaboStage
          v-else-if="isLaboActive"
          :labo="shellState.choices.labo"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <BankStage
          v-else-if="isBankActive"
          :bank="shellState.choices.bank"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <PtjStage
          v-else-if="isPtjActive"
          :ptj="shellState.choices.ptj"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <SovereignTalentStage
          v-else-if="isSovereignTalentActive"
          :sovereign="shellState.choices.sovereignTalent"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <AchievementStage
          v-else-if="isAchievementActive"
          :achievement="shellState.choices.achievement"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <TreasuryStage
          v-else-if="isTreasuryActive"
          :treasury="shellState.choices.treasury"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <DungeonStage
          v-else-if="isDungeonActive"
          :dungeon="shellState.choices.dungeon"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <InnerSanctumStage
          v-else-if="isInnerSanctumActive"
          :sanctum="shellState.choices.innerSanctum"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <InfrastructureStage
          v-else-if="isInfrastructureActive"
          :infra="shellState.choices.infrastructure"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <LedgerStage
          v-else-if="isLedgerActive"
          :ledger="shellState.choices.ledger"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <TitleStage
          v-else-if="isTitleActive"
          :title-data="shellState.choices.title"
          :input-enabled="Boolean(inputParam.key)"
          :motion-level="motionLevel"
          @trigger-action="emit('value-return', Number($event))"
        />

        <BattleHudBanner
          v-if="!isCustomStageActive && battleHudData"
          :battle="battleHudData"
          :motion-level="motionLevel"
          :expedition-stage="Number(shellState.expeditionStage || 0)"
          :can-skip="
            Boolean(
              inputParam.key && inputParam.any && !battleHudData.isFinal,
            )
          "
          @skip-battle="emit('value-return', '__FAST_FORWARD__')"
        />
        <section
          v-else-if="
            !isCustomStageActive &&
            !subpageHeaderData &&
            Number(shellState.expeditionStage || 0) > 0
          "
          data-expedition-banner
          :data-expedition-stage="shellState.expeditionStage"
          class="expedition-stage-banner"
        >
          <img
            :src="getExpeditionBanner(shellState.expeditionStage)"
            alt=""
            class="expedition-banner-img"
          />
          <div class="expedition-banner-scrim" />
          <BannerParticles
            variant="dusk"
            :enabled="motionLevel === 'full'"
            :count="16"
          />
          <div class="expedition-banner-meta">
            <span class="exp-stage-tag">
              异界远征 第 {{ shellState.expeditionStage }} / 10 图
            </span>
            <span v-if="shellState.expeditionTitle" class="exp-stage-title">
              {{ shellState.expeditionTitle }}
            </span>
          </div>
        </section>
        <SubpageHeaderBar
          v-if="!isCustomStageActive && subpageHeaderData"
          :header="subpageHeaderData"
          :active-accelerators="activeAccelerators"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <div
          v-if="!isCustomStageActive"
          class="passage-stage-band"
          :class="{
            'has-edge-paging': passagePaging.active,
            'is-clear-holding': clearTransitionHold,
          }"
          :data-clear-holding="clearTransitionHold ? 'true' : 'false'"
        >
          <button
            v-if="passagePaging.active"
            type="button"
            class="edge-page-btn is-prev"
            data-passage-prev
            :disabled="
              !inputParam.key ||
              !passagePaging.canPrev ||
              passagePaging.prevAcc === null
            "
            :title="
              passagePaging.prevTitle ||
              (passagePaging.prevAcc !== null
                ? `上一页 [${passagePaging.prevAcc}]`
                : '上一页')
            "
            @click.stop="
              triggerPassagePage(passagePaging.prevAcc, !passagePaging.canPrev)
            "
          >
            <span class="edge-arrow">←</span>
            <span v-if="passagePaging.prevAcc !== null" class="edge-acc">{{
              passagePaging.prevAcc
            }}</span>
          </button>
          <div class="modern-passage-wrap">
            <el-scrollbar
              ref="modernScrollbar"
              height="100%"
              class="modern-passage-scroll"
              @mousedown.left="onPassageMouseDown($event)"
              @click.left="onPassageClick($event)"
              @wheel="onPassageWheel($event)"
              @contextmenu.prevent
            >
              <div class="modern-passage-card" :style="passageStyle">
                <div class="era-main-content">
                  <el-row
                    v-for="(line, i) in displayPassageLines"
                    v-show="line.show !== false"
                    :key="`row-${getLineKeyRoot(line, i)}`"
                    :align="line.align"
                    :gutter="line.gutter || defaultSetting.gutter"
                    :justify="line.justify"
                    :style="getParagraphStyle(line)"
                  >
                    <template v-if="line.type === lineType.inColRows">
                      <el-col
                        v-for="(col, j) in line.columns"
                        :key="`col-${getLineKeyRoot(line, i)}-${j}`"
                        :offset="col.offset"
                        :span="col.width"
                      >
                        <el-row
                          :align="col.align"
                          :gutter="col.gutter || defaultSetting.gutter"
                          :justify="col.justify"
                        >
                          <print-block
                            v-for="(suc, k) in col.columns"
                            :key="`col-${getLineKeyRoot(line, i)}-${j}-${k}`"
                            :button-val-count="buttonValCount"
                            :default-setting="defaultSetting"
                            :key-prefix="`col-${getLineKeyRoot(line, i)}-${j}-${k}`"
                            :line="suc"
                            :style="getParagraphStyle(suc)"
                            @value-return="emit('value-return', $event)"
                          />
                        </el-row>
                      </el-col>
                    </template>
                    <template v-else-if="line.type === lineType.multiCol">
                      <el-col :offset="line.offset" :span="line.width">
                        <el-row
                          :align="line.align"
                          :gutter="line.gutter"
                          :justify="line.justify"
                        >
                          <print-block
                            v-for="(col, j) in line.columns"
                            :key="`col-${getLineKeyRoot(line, i)}-${j}`"
                            :button-val-count="buttonValCount"
                            :default-setting="defaultSetting"
                            :key-prefix="`col-${getLineKeyRoot(line, i)}-${j}`"
                            :line="col"
                            :style="getParagraphStyle(col)"
                            @value-return="emit('value-return', $event)"
                          />
                        </el-row>
                      </el-col>
                    </template>
                    <div
                      v-if="line.type === lineType.empty"
                      :style="{ height: `${defaultSetting.height}px` }"
                    />
                    <br v-else-if="line.type === lineType.lineUp" />
                    <Line
                      v-else-if="line.type === lineType.lineChart"
                      :data="line.data"
                      :options="line.options"
                    />
                    <print-block
                      v-else
                      :button-val-count="buttonValCount"
                      :default-setting="defaultSetting"
                      :key-prefix="`col-${getLineKeyRoot(line, i)}`"
                      :line="line"
                      @value-return="emit('value-return', $event)"
                    />
                  </el-row>
                </div>
                <p
                  v-if="isTrainActive && shellState.choices?.train?.hintText"
                  class="train-hint-banner"
                >
                  {{ shellState.choices.train.hintText }}
                </p>
                <div
                  v-if="isTrainActive && displayPassageLines.length === 0"
                  class="train-idle-cue"
                >
                  <p class="train-idle-sub">
                    请选择下方调教指令，或在底部命令行输入 [编号] 回车执行。
                  </p>
                </div>
                <div
                  v-if="effectiveAny"
                  class="continue-cue"
                  :class="{ 'is-paused': Boolean(inputParam.carouselPaused) }"
                >
                  <span class="cue-arrow" />
                  <span>{{
                    inputParam.pauseCapable
                      ? inputParam.carouselPaused
                        ? '已暂停轮播：[空格] 继续，左键正文/回车单步下一行，长按右键或点右侧「快进」跳过本段'
                        : '自动播报中：[空格] 暂停，左键正文/回车/滚轮单步下一行，长按右键或点右侧「快进」跳过本段'
                      : inputParam.hideInput
                        ? '自动播报中：点击正文、按回车或长按右键推进/快进'
                        : '点击正文、滚轮向下、按任意键或长按右键继续'
                  }}</span>
                  <button
                    v-if="inputParam.pauseCapable"
                    type="button"
                    class="cue-pause-btn"
                    data-carousel-pause-btn
                    :disabled="!inputParam.key"
                    @click.stop="emit('value-return', '__PAUSE_TOGGLE__')"
                  >
                    {{ inputParam.carouselPaused ? '[空格] 继续' : '[空格] 暂停' }}
                  </button>
                  <button
                    v-if="inputParam.pauseCapable"
                    type="button"
                    class="cue-pause-btn"
                    data-carousel-skip-btn
                    :disabled="!inputParam.key"
                    @click.stop="emit('value-return', '__FAST_FORWARD__')"
                  >
                    快进跳过
                  </button>
                </div>
              </div>
            </el-scrollbar>
          </div>
          <button
            v-if="passagePaging.active"
            type="button"
            class="edge-page-btn is-next"
            data-passage-next
            :disabled="
              !inputParam.key ||
              !passagePaging.canNext ||
              passagePaging.nextAcc === null
            "
            :title="
              passagePaging.nextTitle ||
              (passagePaging.nextAcc !== null
                ? `下一页 [${passagePaging.nextAcc}]`
                : '下一页')
            "
            @click.stop="
              triggerPassagePage(passagePaging.nextAcc, !passagePaging.canNext)
            "
          >
            <span class="edge-arrow">→</span>
            <span v-if="passagePaging.nextAcc !== null" class="edge-acc">{{
              passagePaging.nextAcc
            }}</span>
          </button>
        </div>

        <TrainCommandDock
          v-if="isTrainActive && !effectiveAny"
          :train="shellState.choices.train"
          :input-enabled="Boolean(inputParam.key)"
          @trigger-action="emit('value-return', Number($event))"
        />

        <footer class="modern-cmd-dock" @click.stop>
          <div class="cmd-box">
            <span class="cmd-sig">&gt;</span>
            <el-input
              ref="modernInput"
              :model-value="inputParam.val"
              :disabled="!inputParam.key && !heldAnyWait"
              :placeholder="commandPlaceholder"
              autofocus
              class="modern-cli-input"
              @update:model-value="emit('update:input-val', $event)"
              @input="inputParam.any && emit('input-any')"
              @keyup.enter="emit('input-submit')"
            />
            <button
              type="button"
              class="cmd-submit-btn"
              :disabled="!inputParam.key"
              @click="emit('input-submit')"
            >
              执行
            </button>
          </div>
        </footer>
      </div>
    </el-main>

    <aside
      v-if="hasRightPanel"
      class="modern-right-panel"
      :class="{ 'is-open': shellState.rightDrawerOpen }"
      aria-label="参数与辅助面板"
    >
      <div class="rp-head">
        <span>{{ shellState.scene?.rightTitle || '参数与槽位' }}</span>
        <button
          type="button"
          class="rp-close-mobile"
          @click="toggleRightDrawer(false)"
        >
          ✕
        </button>
      </div>
      <TrainStatusPanel v-if="trainStatusData" :status="trainStatusData" />
      <div v-else-if="panelList.length === 0" class="rp-empty">
        暂无辅助参数面板数据。
      </div>
      <div v-for="panel in panelList" :key="panel.id" class="rp-card">
        <h3 v-if="panel.title">{{ panel.title }}</h3>
        <pre v-if="panel.summary" class="rp-summary">{{ panel.summary }}</pre>
      </div>
    </aside>

    <BacklogDrawer
      :open="Boolean(shellState.backlogOpen)"
      :passages="shellState.backlog || []"
      @close="closeOverlaysAndRefocus()"
    />

    <InspectModal
      :modal-id="shellState.activeModal"
      :panels="shellState.panels"
      :active-accelerators="activeAccelerators"
      :input-enabled="Boolean(inputParam.key)"
      @close="closeOverlaysAndRefocus()"
      @jump-action="onModalJump($event)"
    />
  </el-container>
</template>

<style scoped lang="scss">
.era-modern-shell.el-container {
  display: grid;
  grid-template-columns: 296px minmax(0, 1fr);
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  position: relative;
  isolation: isolate;
  color: #ebe4de;

  &.has-right-panel {
    grid-template-columns: 280px minmax(0, 1fr) 360px;
  }
}

.era-modern-backdrop-base {
  position: fixed;
  inset: 0;
  z-index: 0;
  background: radial-gradient(circle at 60% 25%, #1d1526 0%, #0b090e 74%);
  pointer-events: none;
}

.era-modern-scrim {
  position: fixed;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background:
    radial-gradient(
      ellipse at 70% 52%,
      rgba(12, 9, 16, 0.14) 0%,
      rgba(9, 7, 12, 0.58) 82%
    ),
    linear-gradient(
      180deg,
      rgba(8, 6, 11, 0.42) 0%,
      rgba(8, 6, 11, 0.16) 44%,
      rgba(8, 6, 11, 0.6) 100%
    );
}

.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(6, 4, 9, 0.62);
  z-index: 50;
}

.modern-stage.el-main {
  position: relative;
  z-index: 5;
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  padding: 16px 26px 14px;
  box-sizing: border-box;
  overflow: hidden;
}

.stage-inner {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.era-modern-shell.mode-story .stage-inner {
  max-width: 880px;
}

.scene-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 8px;
  margin-bottom: 10px;
  border-bottom: 1px solid rgba(207, 168, 107, 0.28);
  flex: none;
}

.scene-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;

  h1 {
    margin: 0;
    font-family: 'Noto Serif SC', 'Source Han Serif SC', Georgia, serif;
    font-size: calc(22px * var(--era-ui-scale, 1));
    font-weight: 700;
    letter-spacing: 1.5px;
    color: #f6ead6;
    text-shadow: 0 2px 14px rgba(0, 0, 0, 0.92);
  }
}

.scene-sub {
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  color: #c8bdb6;
}

.head-nav {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
  flex: none;
}

.head-btn {
  background: rgba(16, 13, 21, 0.8);
  border: 1px solid rgba(207, 168, 107, 0.3);
  border-radius: 3px;
  padding: 4px 10px;
  color: #e4d8ce;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  cursor: pointer;
  transition: all 0.14s;

  &:hover:not(:disabled) {
    border-color: #cfa86b;
    color: #fff2d6;
    background: rgba(207, 168, 107, 0.18);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  &.subtle {
    color: #b4a9a2;
    border-color: rgba(255, 255, 255, 0.16);
  }

  &.inspect-btn {
    border-color: rgba(207, 168, 107, 0.36);

    .acc {
      font-family: Consolas, 'Cascadia Mono', monospace;
      font-size: calc(11px * var(--era-ui-scale, 1));
      color: #cfa86b;
      margin-right: 3px;
    }

    &.is-star {
      border-color: rgba(241, 211, 153, 0.72);
      background: rgba(207, 168, 107, 0.16);
      color: #fff2d6;
    }

    .star-dot {
      margin-left: 4px;
      color: #ffe285;
    }
  }
}

.font-size-group {
  display: inline-flex;
  gap: 2px;
}

.font-btn {
  padding: 4px 7px;
  font-family: Consolas, monospace;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
}

.left-toggle-btn,
.right-toggle-btn {
  display: none;
}

.passage-stage-band {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: stretch;
  gap: 10px;

  &.is-clear-holding {
    opacity: 0;
    pointer-events: none;
  }
}

.modern-passage-wrap {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.edge-page-btn {
  flex: none;
  width: 46px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 5px;
  font-family: inherit;
  background: rgba(21, 17, 29, 0.84);
  border: 1px solid rgba(207, 168, 107, 0.28);
  color: #f1d399;
  cursor: pointer;
  transition: all 0.14s ease;

  .edge-arrow {
    font-size: calc(20px * var(--era-ui-scale, 1));
    font-weight: 700;
    line-height: 1;
  }

  .edge-acc {
    font-family: Consolas, monospace;
    font-size: calc(10.5px * var(--era-ui-scale, 1));
    color: #9e938d;
  }

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.2);
    border-color: #f1d399;
    color: #fff6e0;

    .edge-acc {
      color: #f1d399;
    }
  }

  &:disabled {
    opacity: 0.28;
    cursor: not-allowed;
  }
}

.modern-passage-scroll {
  flex: 1;
  min-height: 0;
  border-radius: 4px;
  background: linear-gradient(
    180deg,
    rgba(14, 11, 18, 0.86) 0%,
    rgba(14, 11, 18, 0.82) 100%
  );
  border: 1px solid rgba(207, 168, 107, 0.24);
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.48);
  contain: layout style;

  :deep(.el-scrollbar__wrap) {
    overflow-anchor: none;
  }
}

.modern-passage-card {
  padding: 16px 22px 18px;
}

.era-main-content {
  user-select: text;

  :deep(.el-divider) {
    border-top-color: rgba(207, 168, 107, 0.24);
    margin: 12px 0;
  }

  :deep(.el-divider__text) {
    background: #14101a;
    color: #cfa86b;
    padding: 0 10px;
    font-size: 0.875em;
  }

  :deep(.el-button) {
    height: auto;
    min-height: 0;
    line-height: 1.4;
  }

  :deep(.el-button:not(.is-link)) {
    background: rgba(28, 22, 35, 0.88);
    border-color: rgba(207, 168, 107, 0.34);
    color: #ebe4de;

    &:hover:not(:disabled) {
      background: rgba(46, 35, 56, 0.96);
      border-color: #cfa86b;
      color: #fff2d6;
    }

    &.is-disabled {
      opacity: 0.45;
    }
  }

  :deep(.el-button.is-link) {
    padding: 2px 6px;
    border-radius: 3px;
    transition: background-color 0.12s;

    &:hover:not(:disabled) {
      background: rgba(207, 168, 107, 0.14);
    }
  }
}

.train-idle-cue {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.train-hint-banner {
  margin: 0;
  padding: 7px 11px;
  border-radius: 4px;
  background: rgba(255, 215, 94, 0.12);
  border: 1px solid rgba(255, 215, 94, 0.42);
  color: #ffd75e;
  font-size: calc(13px * var(--era-ui-scale, 1));
  line-height: 1.55;
}

.train-idle-sub {
  margin: 0;
  font-size: calc(13px * var(--era-ui-scale, 1));
  color: #a89d96;
}

.continue-cue {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  color: #b4a9a2;

  &.is-paused {
    color: #f3d285;
  }
}

.cue-pause-btn {
  padding: 2px 9px;
  border-radius: 4px;
  font-size: calc(11.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  background: rgba(26, 21, 34, 0.92);
  border: 1px solid rgba(207, 168, 107, 0.45);
  color: #f1d399;
  cursor: pointer;
  transition: all 0.14s ease;

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.22);
    border-color: #f3d285;
    color: #fff6e0;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.cue-arrow {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-right: 2px solid #cfa86b;
  border-bottom: 2px solid #cfa86b;
  transform: rotate(45deg);
  animation: era-cue-bob 1.2s infinite;
}

@keyframes era-cue-bob {
  50% {
    transform: translateY(3px) rotate(45deg);
  }
}

.modern-cmd-dock {
  flex: none;
  padding-top: 10px;
}

.cmd-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(12, 10, 16, 0.9);
  border: 1px solid rgba(207, 168, 107, 0.34);
  border-radius: 4px;
  padding: 4px 10px;

  &:focus-within {
    border-color: #cfa86b;
  }
}

.cmd-sig {
  color: #cfa86b;
  font-family: Consolas, monospace;
  font-weight: 700;
  font-size: calc(15px * var(--era-ui-scale, 1));
}

.modern-cli-input {
  flex: 1;

  :deep(.el-input__wrapper) {
    background: transparent !important;
    box-shadow: none !important;
    padding: 0 4px;
  }

  :deep(.el-input__inner) {
    color: #ffffff;
    font-family: Consolas, 'EraMono SC', monospace;
    font-size: calc(15px * var(--era-ui-scale, 1));
  }
}

.cmd-submit-btn {
  background: rgba(207, 168, 107, 0.18);
  border: 1px solid rgba(207, 168, 107, 0.45);
  color: #f3dfc0;
  border-radius: 3px;
  padding: 5px 12px;
  cursor: pointer;
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  font-family: inherit;
  flex: none;

  &:hover:not(:disabled) {
    background: rgba(207, 168, 107, 0.34);
    color: #fff;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
}

.modern-right-panel {
  position: relative;
  z-index: 5;
  background: linear-gradient(
    180deg,
    rgba(16, 13, 21, 0.95) 0%,
    rgba(11, 9, 15, 0.97) 100%
  );
  border-left: 1px solid rgba(207, 168, 107, 0.28);
  padding: 12px 13px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  overflow-y: auto;
  min-height: 0;
}

.rp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: calc(13px * var(--era-ui-scale, 1));
  font-weight: 600;
  color: #cfa86b;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(207, 168, 107, 0.22);
}

.rp-close-mobile {
  display: none;
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #b4a9a2;
  border-radius: 3px;
  padding: 2px 7px;
  cursor: pointer;
}

.rp-empty {
  font-size: calc(12.5px * var(--era-ui-scale, 1));
  color: #9e938d;
  line-height: 1.5;
}

.rp-card {
  padding: 8px 10px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid rgba(218, 195, 152, 0.17);

  h3 {
    margin: 0 0 6px;
    font-size: calc(12.5px * var(--era-ui-scale, 1));
    color: #cfa86b;
  }
}

.rp-summary {
  margin: 0;
  font-size: calc(12px * var(--era-ui-scale, 1));
  white-space: pre-wrap;
  color: #d6cbc3;
}

@media (max-width: 1420px) {
  .era-modern-shell.el-container,
  .era-modern-shell.has-right-panel {
    grid-template-columns: 268px minmax(0, 1fr);
  }

  .modern-right-panel {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: 360px;
    z-index: 55;
    transform: translateX(102%);
    transition: transform 0.2s ease;
    box-shadow: -16px 0 42px rgba(0, 0, 0, 0.85);

    &.is-open {
      transform: translateX(0);
    }
  }

  .right-toggle-btn,
  .rp-close-mobile {
    display: inline-block;
  }
}

@media (max-width: 1060px) {
  .era-modern-shell,
  .era-modern-shell.has-right-panel {
    grid-template-columns: minmax(0, 1fr);
  }

  .left-toggle-btn {
    display: inline-block;
  }

  .modern-stage {
    padding: 12px 16px;
  }

  .passage-stage-band {
    gap: 6px;
  }

  .edge-page-btn {
    width: 38px;
  }
}

.maou-scene-ribbon {
  position: relative;
  flex: none;
  height: 2px;
  margin-bottom: -2px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(241, 211, 153, 0.92) 50%,
    transparent 100%
  );
  transform-origin: center;
  pointer-events: none;
  z-index: 6;
  animation: maou-gold-ribbon 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.expedition-stage-banner {
  position: relative;
  flex: none;
  overflow: hidden;
  min-height: 62px;
  margin-bottom: 8px;
  padding: 12px 16px;
  border-radius: 6px;
  border: 1px solid rgba(207, 168, 107, 0.36);
  border-left: 3px solid #cfa86b;
  background: rgba(16, 13, 22, 0.9);
  display: flex;
  align-items: center;
}

.expedition-banner-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 42%;
  opacity: 0.52;
  pointer-events: none;
}

.expedition-banner-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(13, 10, 18, 0.92) 0%,
    rgba(16, 12, 22, 0.62) 60%,
    rgba(13, 10, 18, 0.85) 100%
  );
  pointer-events: none;
  z-index: 1;
}

.expedition-banner-meta {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.exp-stage-tag {
  font-size: calc(12px * var(--era-ui-scale, 1));
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 3px;
  background: rgba(207, 168, 107, 0.18);
  border: 1px solid rgba(207, 168, 107, 0.45);
  color: #f1d399;
}

.exp-stage-title {
  font-family: 'Noto Serif SC', Georgia, serif;
  font-size: calc(14px * var(--era-ui-scale, 1));
  font-weight: 700;
  color: #f6ead6;
}
</style>
