<script setup>
/*
 * Modified from EraElectron v5.0.0 (GPL-2.0-only)
 * Modified by Lizabove (2026-11-19 ~ 2026-12-06) — https://github.com/Lizabove/era-electron-maou-fork
 * Changes: ModernShell switching, __ui intent dispatch, backlog/soft-clear watermarks, right-hold fast-forward, cursor busy state, and defensive null guards.
 */
import { ElMessage, ElMessageBox, ElNotification } from 'element-plus';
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

import {
  CategoryScale,
  Chart as ChartJS,
  Colors,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import AnnotationPlugin from 'chartjs-plugin-annotation';

import ConfigDialog from '@/renderer/components/config-dialog.vue';
import CopyrightDialog from '@/renderer/components/copyright-dialog.vue';
import PrintBlock from '@/renderer/components/print-block.vue';
import ModernShell from '@/renderer/shell/ModernShell.vue';
import {
  dispatchUiIntent,
  finalizePendingTrainSoftClear,
  getShellSnapshot,
  notifyShellClear,
  pushBacklogPassage,
  resetShellState,
  shellState,
} from '@/renderer/shell/shell-store';
import {
  getGameVersion,
  getValidValue,
  safelyGetObjectEntry,
  safeUndefinedCheck,
} from '@/renderer/utils/value-utils';
import connector from '@/renderer/utils/connector';
import { engineCommand, lineType } from '@/renderer/utils/embedded';
import { setCursorBusy } from '@/renderer/utils/maou-cursor-controller';
import { loggerLevelEnum } from '@/era/const';

// -----------------------
// Chart registration & feature probes
// -----------------------
ChartJS.register(
  AnnotationPlugin,
  CategoryScale,
  Colors,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
);

// Theme probe: attempt to detect dark mode fallback
let darkDisabled;
try {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = window.getComputedStyle(document.documentElement, null).color;
  darkDisabled = ctx.fillStyle !== '#ffffff';
} catch (_) {
  darkDisabled = true;
}

if (darkDisabled) {
  document.documentElement.style.color = 'white';
  document.documentElement.style.backgroundColor = '#121212';
  document.documentElement.style.setProperty(
    '--el-border-color-lighter',
    '#363637',
  );
  document.documentElement.style.setProperty(
    '--el-fill-color-blank',
    'transparent',
  );
  document.documentElement.style.setProperty('--el-bg-color', '#141414');
  document.documentElement.style.setProperty(
    '--el-text-color-primary',
    '#e5eaf3',
  );
}

// -----------------------
// Reactive state
// -----------------------
const appVersion = ref('');
const buttonValCount = ref(0);
const copyrightVisible = ref(false);
const configVisible = ref(false);
const defaultSetting = ref({});
const hotUpdateState = ref({ stage: 'idle' });
const hotUpdateDismissed = ref(false);
const inputParam = ref({});
const lines = ref([]);
const gameBase = ref({});
const gameConfig = ref({});
const backSetting = ref({
  url: undefined,
  opacity: 1,
  posX: '',
  posY: '',
  size: '',
});
const overSetting = ref({
  url: undefined,
  opacity: 1,
  posX: '',
  posY: '',
  size: '',
});
const mainScrollbar = useTemplateRef('mainScrollbar');
const mainInput = useTemplateRef('mainInput');
const modernShellRef = useTemplateRef('modernShellRef');
const _location = location;
const currentFont = ref('');

let clearFlag = false;
let subpageTopPending = false;
let hasUnretiredButtons = false;
let buffer = [];
let pendingUiIntents = [];
let loadingFlag = true;
let lineSeq = 0;
let audioControl = new Audio();
let busyTimer;

function scheduleCursorBusy(delayMs = 150) {
  if (busyTimer !== undefined) {
    clearTimeout(busyTimer);
  }
  busyTimer = setTimeout(() => {
    busyTimer = undefined;
    setCursorBusy(true);
  }, delayMs);
}

function clearCursorBusy() {
  if (busyTimer !== undefined) {
    clearTimeout(busyTimer);
    busyTimer = undefined;
  }
  setCursorBusy(false);
}

function tagLine(obj) {
  if (obj.id === undefined) {
    obj.id = ++lineSeq;
  }
  return obj;
}

const stableLineKeys = computed(() =>
  Boolean(safelyGetObjectEntry(gameConfig.value, 'config.system.disableClear')),
);

function getLineKeyRoot(line, index) {
  return stableLineKeys.value ? line.id : index;
}

// keep #app's --app-font in sync: set when currentFont has a value, remove when empty
watch(
  currentFont,
  (v) => {
    const host = document.getElementById('app');
    if (!host) return;
    if (v) {
      host.style.setProperty('--app-font', v);
    } else {
      host.style.removeProperty('--app-font');
    }
  },
  { immediate: true },
);

// -----------------------
// Computed styles
// -----------------------
const getMainStyle = computed(() => ({
  '--el-font-size-base': `${safelyGetObjectEntry(gameConfig.value, 'config.window.fontSize') || 16}px`,
}));

// -----------------------
// Basic UI helpers
// -----------------------
function scrollToInput(fromInput = false) {
  const scrollbar =
    shellMode.value === 'modern'
      ? modernShellRef.value?.getScrollbar()
      : mainScrollbar.value;
  const stayTop =
    shellMode.value === 'modern' &&
    shellState.scene?.mode === 'subpage' &&
    subpageTopPending;
  if (scrollbar && scrollbar.wrapRef) {
    if (stayTop) {
      scrollbar.setScrollTop(0);
    } else {
      const viewHeight =
        scrollbar.wrapRef.clientHeight || defaultSetting.value['height'] || 0;
      const targetTop = Math.max(
        0,
        scrollbar.wrapRef.scrollHeight - viewHeight,
      );
      if (Math.abs((scrollbar.wrapRef.scrollTop || 0) - targetTop) > 1) {
        scrollbar.setScrollTop(targetTop);
      }
    }
  }
  if (fromInput || (shellState.scene && shellState.scene.mode !== 'subpage')) {
    subpageTopPending = false;
  }
  /** @type {{focus:function}} */
  const input =
    shellMode.value === 'modern'
      ? modernShellRef.value?.getInput()
      : mainInput.value;
  if (input) {
    input.focus();
  }
}

/** @param {{[lineCount]:number,clearKey:string}} [param] */
function clear(param) {
  const hasLineCount =
    param?.lineCount !== undefined && param?.lineCount !== null;
  const lineCount = hasLineCount ? Number(param.lineCount) : NaN;
  const isFullClear = !hasLineCount || isNaN(lineCount);
  let ret = lines.value.length + buffer.length;
  if (isFullClear) {
    let trainRoundLines = null;
    const wasTrainMode = shellState.scene?.mode === 'train';
    const hasTrainCache =
      Array.isArray(shellState.lastTrainRoundLines) &&
      shellState.lastTrainRoundLines.length > 0;
    if (!clearFlag && lines.value.length > 0) {
      let backlogSource = lines.value;
      if (
        shellState.trainLineWatermark > 0 &&
        lines.value.length > shellState.trainLineWatermark
      ) {
        backlogSource = lines.value.slice(shellState.trainLineWatermark);
        const meaningful = backlogSource.filter(
          (line) =>
            line &&
            !line.__uiOnly &&
            line.show !== false &&
            line.type !== lineType.empty &&
            line.type !== lineType.lineUp,
        );
        if (meaningful.length > 0) {
          trainRoundLines = backlogSource.slice();
        }
      } else if (
        shellState.hubLineWatermark > 0 &&
        lines.value.length > shellState.hubLineWatermark
      ) {
        backlogSource = lines.value.slice(shellState.hubLineWatermark);
      } else if (
        shellState.subpageLineWatermark > 0 &&
        lines.value.length > shellState.subpageLineWatermark
      ) {
        backlogSource = lines.value.slice(shellState.subpageLineWatermark);
      } else if (
        shellState.trainLineWatermark > 0 ||
        shellState.hubLineWatermark > 0 ||
        shellState.subpageLineWatermark > 0
      ) {
        backlogSource = [];
      }
      pushBacklogPassage(backlogSource);
    }
    const hadCustomStage =
      shellState.hubLineWatermark > 0 ||
      shellState.trainLineWatermark > 0 ||
      shellState.subpageLineWatermark > 0 ||
      shellState.scene?.mode === 'hub' ||
      shellState.scene?.mode === 'train' ||
      shellState.scene?.mode === 'subpage';
    clearFlag = true;
    subpageTopPending = true;
    buffer = [];
    pendingUiIntents = [];
    buttonValCount.value = 0;
    hasUnretiredButtons = false;
    notifyShellClear({
      preserveTrainShell: wasTrainMode,
      keepTrainRoundCache: wasTrainMode || hasTrainCache,
      trainRoundLines,
    });
    if (hadCustomStage) {
      lines.value.splice(0, lines.value.length);
    }
    ret = 0;
  } else if (lineCount > 0) {
    if (buffer.length > lineCount) {
      buffer.splice(buffer.length - lineCount, lineCount);
      pendingUiIntents = pendingUiIntents.filter(
        (item) => item.bufferIndex < buffer.length,
      );
    } else {
      const fromLines = Math.min(lines.value.length, lineCount - buffer.length);
      if (fromLines > 0) {
        lines.value.splice(lines.value.length - fromLines, fromLines);
      }
      buffer = [];
      pendingUiIntents = [];
    }
    ret = lines.value.length + buffer.length;
  }
  if (param?.clearKey) {
    connector.returnInput(param.clearKey, ret);
  }
}

const shellMode = computed(() =>
  safelyGetObjectEntry(gameConfig.value, 'config.window.shell') === 'modern'
    ? 'modern'
    : 'classic',
);

watch(
  shellMode,
  (mode) => {
    if (typeof document === 'undefined') return;
    const isModern = mode === 'modern';
    document.documentElement.classList.toggle('era-shell-modern', isModern);
    if (document.body) {
      document.body.classList.toggle('era-shell-modern', isModern);
    }
  },
  { immediate: true },
);

function enqueueUiPayload(data, channel, bufferIndex) {
  const uiIntent = data?.config?.__ui;
  if (uiIntent && typeof uiIntent === 'object') {
    pendingUiIntents.push({
      intent: uiIntent,
      channel,
      bufferIndex,
    });
    return uiIntent;
  }
  return undefined;
}

function isPureUiControl(data) {
  const content = data?.content;
  return (
    Boolean(data?.config?.__ui) &&
    (content === '' ||
      content === undefined ||
      content === null ||
      (Array.isArray(content) && content.length === 0))
  );
}

function getHiddenUiPlaceholder(data) {
  return {
    _s: data?._s,
    contents: [],
    isList: false,
    show: false,
    type: lineType.text,
    __uiOnly: true,
  };
}

function pushWithUi(channel, data, buildObj) {
  enqueueUiPayload(data, channel, buffer.length);
  if (channel === 'print' && isPureUiControl(data)) {
    handlePush(getHiddenUiPlaceholder(data), data?.config?.flush);
    return;
  }
  const obj = buildObj(data);
  if (data?.config?.__ui) {
    obj.__ui = data.config.__ui;
  }
  if (data?.config?.__legacyBattleHud) {
    obj.__legacyBattleHud = true;
  }
  handlePush(obj, data?.config?.flush);
}

let rightHoldDelayTimer;
let rightHoldTickTimer;

function stopRightHold() {
  if (rightHoldDelayTimer !== undefined) {
    clearTimeout(rightHoldDelayTimer);
    rightHoldDelayTimer = undefined;
  }
  if (rightHoldTickTimer !== undefined) {
    clearInterval(rightHoldTickTimer);
    rightHoldTickTimer = undefined;
  }
}

function advanceRightHold() {
  if (copyrightVisible.value || configVisible.value || loadingFlag) {
    stopRightHold();
    return;
  }
  if (!inputParam.value['key'] || !inputParam.value['any']) {
    return;
  }
  inputParam.value['continue'] = false;
  if (!inputParam.value['rule'] || Array.isArray(inputParam.value['rule'])) {
    returnFromButton(' ');
  } else {
    returnFromDefault();
  }
}

function onWindowMouseDown(event) {
  if (event.button !== 2) {
    return;
  }
  if (
    copyrightVisible.value ||
    configVisible.value ||
    loadingFlag ||
    shellState.backlogOpen ||
    Boolean(shellState.activeModal)
  ) {
    return;
  }
  const target = event.target;
  if (target && typeof target.closest === 'function') {
    if (
      target.closest(
        '.el-dialog,.el-message-box,.el-overlay,.el-popper,.backlog-mask,.inspect-mask,.story-sidebar,.modern-right-panel,.modern-cmd-dock,.train-command-dock',
      )
    ) {
      return;
    }
    const tag = target.tagName ? target.tagName.toLowerCase() : '';
    if (!inputParam.value['any'] && (tag === 'input' || tag === 'textarea')) {
      return;
    }
  }
  stopRightHold();
  if (inputParam.value['any']) {
    advanceRightHold();
  }
  rightHoldDelayTimer = setTimeout(() => {
    rightHoldDelayTimer = undefined;
    advanceRightHold();
    rightHoldTickTimer = setInterval(advanceRightHold, 30);
  }, 150);
}

function onWindowMouseUp(event) {
  if (event.button === 2) {
    stopRightHold();
  }
}

function getValidOffset(offset, defVal) {
  return getValidValue(
    offset,
    0,
    23,
    defVal || defaultSetting.value['colOffset'],
  );
}

function getValidWidth(width, defVal) {
  return getValidValue(
    width,
    1,
    24,
    defVal || defaultSetting.value['colWidth'],
  );
}

// -----------------------
// Object builders (line representations)
// -----------------------
function getButtonObject(data) {
  hasUnretiredButtons = true;
  if (!data.config.disabled) {
    if (Array.isArray(inputParam.value['rule'])) {
      if (inputParam.value['rule'].includes(data.accelerator)) {
        !data.config['disableWarning'] &&
          console.log(
            `[WARNING (ENGINE)]\n\tduplicate accelerator ${data.accelerator} of buttons!`,
          );
      } else {
        inputParam.value['rule'].push(data.accelerator);
      }
    }
    if (data.config['disableContinue']) {
      inputParam.value['continue'] = false;
    }
  }
  return {
    _s: data._s,
    accelerator: data.accelerator,
    badge: data.config.badge,
    buttonType: safeUndefinedCheck(
      data.config.buttonType,
      data.config.isButton ? '' : 'warning',
    ),
    color: data.config.color,
    contents: (data.config['showAcc'] !== false
      ? `[${data.accelerator}] ${data.content}`
      : `[${data.content}]`
    )
      .split('\n')
      .map((e) => e.replace(/\s+/g, ' ')),
    disabled: data.config.disabled,
    fontSize: data.config.fontSize,
    inTextAlign: data.config.inTextAlign || 'center',
    isButton: data.config.isButton,
    offset: getValidOffset(data.config.offset),
    title: data.config.title,
    textAlign: safeUndefinedCheck(
      data.config.align,
      defaultSetting.value['textAlign'],
    ),
    type: lineType.button,
    valCount: buttonValCount.value,
    width: getValidWidth(data.config.width),
  };
}

function getDividerObject(data) {
  return {
    _s: data._s,
    border: data.config.isSolid ? 'solid' : 'dashed',
    content: data.config.content || '',
    offset: getValidOffset(data.config.offset),
    position: safeUndefinedCheck(data.config.position, 'center'),
    type: lineType.divider,
    width: getValidWidth(data.config.width),
  };
}

function getImageObject(data) {
  const imageHeight = Math.max(0, ...data.images.map((e) => e.height + e.posY));
  const imageWidth = Math.max(0, ...data.images.map((e) => e.width + e.posX));
  return {
    _s: data._s,
    iHeight: Math.max(imageHeight, 0),
    iWidth: Math.max(imageWidth, 0),
    images: data.images,
    offset: getValidOffset(data.config.offset),
    type: lineType.image,
    width: getValidWidth(data.config.width),
  };
}

function getMultiColumnObjects(data) {
  return {
    _s: data._s,
    align: data.config.verticalAlign || 'top',
    columns: data.columns
      .map((x) => {
        if (!x.config) {
          x.config = {};
        }
        switch (lineType[x.type]) {
          case lineType.button:
            return getButtonObject(x);
          case lineType.divider:
            return getDividerObject(x);
          case lineType.image:
            return getImageObject(x);
          case lineType['image.whole']:
            return getWholeImageObject(x);
          case lineType.progress:
            return getProgressObject(x);
          case lineType.text:
            return getTextObject(x);
          default:
            return undefined;
        }
      })
      .filter((x) => x),
    gutter: safeUndefinedCheck(
      data.config.gutter,
      defaultSetting.value['gutter'],
    ),
    justify: data.config.horizontalAlign || 'start',
    offset: data.config.offset || 0,
    type: lineType.multiCol,
    width: data.config.width || 24,
  };
}

function getInColRowObject(data) {
  return {
    _s: data._s,
    align: defaultSetting.value['verticalAlign'],
    columns: data.columns.map(getMultiColumnObjects),
    gutter: defaultSetting.value['gutter'],
    justify: defaultSetting.value['horizontalAlign'],
    type: lineType.inColRows,
  };
}

const paragraphStyle = {
  marginBottom: '1rem',
  marginTop: '1rem',
  lineHeight: 1.7,
};
const plainParagraphStyle = {};

function getParagraphStyle(line) {
  return line.isParagraph ? paragraphStyle : plainParagraphStyle;
}

function getProgressObject(data) {
  const percentage = getValidValue(data.percentage, 0, 100, 100);
  const height = getValidValue(data.config.height, 6, 30, 24);
  const duration = getValidValue(
    data.config.duration,
    0,
    Number.MAX_SAFE_INTEGER,
    0.6,
  );
  return {
    _s: data._s,
    barColor: data.config.color,
    barWidth: data.config.barWidth ?? 24,
    fontColor: data.config.fontColor,
    height,
    inContent: data.inContent,
    offset: getValidOffset(data.config.offset),
    outContent: data.outContent,
    percentage,
    textAlign: safeUndefinedCheck(
      data.config.align,
      defaultSetting.value['textAlign'],
    ),
    transition:
      duration > 0
        ? `width ${duration}s ${safeUndefinedCheck(data.config.easing, 'ease')}`
        : 'none',
    type: lineType.progress,
    width: getValidWidth(data.config.width),
  };
}

function getTextObject(data) {
  if (Array.isArray(data?.content)) {
    data.config.isList = true;
  }
  return {
    _s: data._s,
    color: safeUndefinedCheck(data.config.color, defaultSetting.value['color']),
    contents: data.config.isList
      ? data.content.map((e) =>
          e && typeof e === 'object' ? e : { content: e ?? '' },
        )
      : (data?.content ?? '').toString().split('\n'),
    fontSize: data.config.fontSize,
    fontStyle: data.config.fontStyle,
    fontWeight: data.config.fontWeight,
    isList: data.config.isList,
    isParagraph: data.config.isParagraph,
    offset: getValidOffset(data.config.offset),
    textAlign: safeUndefinedCheck(
      data.config.align,
      defaultSetting.value['textAlign'],
    ),
    type: lineType.text,
    width: getValidWidth(data.config.width),
  };
}

function getWholeImageObject(data) {
  const ratio = Math.max(
    0,
    ...data.images.map((img) => img.height / img.width),
  );
  return {
    _s: data._s,
    fit: safeUndefinedCheck(data.config.fit, 'contain'),
    images: data.images,
    offset: getValidOffset(data.config.offset),
    ratio: ratio * 100,
    type: lineType['image.whole'],
    width: getValidWidth(data.config.width),
  };
}

// -----------------------
// State mutation & rendering helpers
// -----------------------
function handleChange(obj) {
  showLines();
  obj.id = lines.value.at(-1)?.id ?? tagLine(obj).id;
  lines.value.splice(lines.value.length - 1, 1, obj);
  nextTick(scrollToInput);
}

function handlePush(obj, flush) {
  if (obj.__uiOnly) {
    obj.show = false;
  } else if (
    safelyGetObjectEntry(gameConfig.value, 'config.system.collapseBlankLines')
  ) {
    const total = lines.value.length + buffer.length;
    if (total > 0) {
      const at = (offset) =>
        offset < buffer.length
          ? buffer[buffer.length - 1 - offset]
          : lines.value[lines.value.length - 1 - (offset - buffer.length)];
      const lastLine = at(0);
      if (obj.type === lineType.lineUp) {
        obj['show'] =
          lastLine.type !== lineType.lineUp &&
          lastLine.type !== lineType.divider;
      } else if (obj.type === lineType.divider) {
        if (lastLine.type === lineType.divider) {
          obj['show'] = !!obj.content;
        } else {
          let offset = 0;
          while (offset < total && at(offset).type === lineType.lineUp) {
            at(offset)['show'] = false;
            ++offset;
          }
          obj['show'] = offset >= total || at(offset).type !== lineType.divider;
        }
      }
    } else {
      obj['show'] = obj.type !== lineType.lineUp;
    }
  }
  buffer.push(tagLine(obj));
  if (loadingFlag || flush) {
    showLines();
  }
}

const logCbArr = [];
logCbArr[loggerLevelEnum.info] = console.log;
logCbArr[loggerLevelEnum.warn] = console.warn;
logCbArr[loggerLevelEnum.debug] = console.log;
logCbArr[loggerLevelEnum.error] = console.error;

function log(data) {
  const level =
    '[' + (loggerLevelEnum.keys[data.level] ?? 'info').toUpperCase() + ']';
  const date = new Date();
  const timestamp = `${date.toLocaleString('zh-CN')}.${date.getMilliseconds().toString().padStart(3, '0')}`;
  const logCb = logCbArr[data.level ?? loggerLevelEnum.info];
  if (data.stack) {
    if (typeof data.message === 'string') {
      logCb(timestamp, level, data.message, '\n ', data.stack);
    } else {
      logCb(timestamp, level, data.message, data.stack);
    }
  } else {
    logCb(timestamp, level, data.message);
  }
}

function resetData() {
  buttonValCount.value = 0;
  hasUnretiredButtons = false;
  defaultSetting.value = {
    colOffset: 0,
    colWidth: 24,
    gutter: 0,
    height: defaultSetting.value['height'],
    textAlign: 'left',
    verticalAlign: 'top',
    horizontalAlign: 'start',
  };
  inputParam.value = {
    any: false,
    carouselPaused: false,
    continue: false,
    disableBefore: true,
    hideInput: false,
    key: '',
    pauseCapable: false,
    rule: [],
    useRule: true,
    val: '',
  };
  pendingUiIntents = [];
  clear();
  stopRightHold();
  resetShellState();
}

function returnFromButton(val) {
  if (inputParam.value['useRule']) {
    if (inputParam.value['rule'].length === undefined) {
      if (!inputParam.value['rule'].test(val.toString())) {
        ElMessage({
          grouping: true,
          message: `输入不合法！输入规范：${inputParam.value['rule'].source.substring(1, inputParam.value['rule'].source.length - 1)}`,
          type: 'error',
        });
        return;
      }
    } else if (
      inputParam.value['rule'].length > 0 &&
      inputParam.value['rule'].indexOf(Number(val)) === -1
    ) {
      ElMessage({
        grouping: true,
        message: `输入不合法！请输入以下值之一：${inputParam.value['rule'].join(', ')}`,
        type: 'error',
      });
      return;
    }
  }
  inputParam.value.any = false;
  inputParam.value.carouselPaused = false;
  inputParam.value.hideInput = false;
  inputParam.value.pauseCapable = false;
  inputParam.value.rule = [];
  inputParam.value.useRule = true;
  inputParam.value.val = '';
  if (inputParam.value['disableBefore']) {
    if (hasUnretiredButtons) {
      buttonValCount.value++;
      hasUnretiredButtons = false;
    }
  } else {
    inputParam.value.disableBefore = true;
  }
  connector.returnInput(inputParam.value['key'], {
    val,
    continue: inputParam.value['continue'],
  });
  inputParam.value['key'] = undefined;
  scheduleCursorBusy();
}

function returnFromDefault() {
  if (!inputParam.value['key']) {
    return;
  }
  if (inputParam.value['any']) {
    returnFromInput();
  } else if (inputParam.value['rule'].length === 1) {
    returnFromButton(inputParam.value['rule'][0]);
  } else {
    inputParam.value['continue'] = false;
  }
}

function returnFromInput() {
  if (!inputParam.value['key']) {
    return;
  }
  if (!inputParam.value['any'] && !inputParam.value['val']) {
    return;
  }
  returnFromButton(inputParam.value['val']);
}

function setImage(setting, _set) {
  setting.value.url = _set.url;
  if (typeof setting.value.url === 'string' && setting.value.url.length > 0) {
    setting.value.url = `url(${setting.value.url.replace(/\\/g, '\\\\')})`;
  }
  setting.value.opacity = _set.opacity || 1;
  switch (_set.position) {
    case 1:
    case 'topleft':
      setting.value.posX = 'left';
      setting.value.posY = 'top';
      break;
    case 2:
    case 'topcenter':
    case 'top':
      setting.value.posX = 'center';
      setting.value.posY = 'top';
      break;
    case 3:
    case 'topright':
      setting.value.posX = 'right';
      setting.value.posY = 'top';
      break;
    case 4:
    case 'centerleft':
    case 'left':
      setting.value.posX = 'left';
      setting.value.posY = 'center';
      break;
    case 5:
    case 'center':
    default:
      setting.value.posX = setting.value.posY = 'center';
      break;
    case 6:
    case 'centerright':
    case 'right':
      setting.value.posX = 'right';
      setting.value.posY = 'center';
      break;
    case 7:
    case 'bottomleft':
      setting.value.posX = 'left';
      setting.value.posY = 'bottom';
      break;
    case 8:
    case 'bottomcenter':
    case 'bottom':
      setting.value.posX = 'center';
      setting.value.posY = 'bottom';
      break;
    case 9:
    case 'bottomright':
      setting.value.posX = 'right';
      setting.value.posY = 'bottom';
  }
  if (_set.fit === 'fit') {
    setting.value.size = '100% 100%';
    setting.value.posX = setting.value.posY = undefined;
  } else {
    setting.value.size = _set.fit;
  }
}

function setHorizontalAlign(align) {
  if (
    align === 'start' ||
    align === 'end' ||
    align === 'center' ||
    align === 'space-around' ||
    align === 'space-between' ||
    align === 'space-evenly'
  ) {
    defaultSetting.value.horizontalAlign = align;
  }
}

function setVerticalAlign(align) {
  if (align === 'top' || align === 'bottom' || align === 'middle') {
    defaultSetting.value.verticalAlign = align;
  }
}

function setToBottom() {
  handlePush({ type: lineType.empty }, true);
}

function showInput(data) {
  clearCursorBusy();
  inputParam.value.val = '';
  inputParam.value.key = data.inputKey;
  inputParam.value.disableBefore = safeUndefinedCheck(
    data.config.disableBefore,
    true,
  );
  if (data.config.rule) {
    inputParam.value.rule = new RegExp(`^${data.config.rule}$`);
  }
  inputParam.value.useRule = safeUndefinedCheck(data.config.useRule, true);
  inputParam.value.any = data.config.any;
  inputParam.value.hideInput = Boolean(data.config?.hideInput);
  inputParam.value.pauseCapable = Boolean(data.config?.pauseCapable);
  inputParam.value.carouselPaused = Boolean(data.config?.carouselPaused);
  if (data.config?.fromClear) {
    inputParam.value['continue'] = false;
  }
  if (inputParam.value['continue']) {
    returnFromDefault();
  }
  showLines(true);
}

function showLines(fromInput = false) {
  const baseLen = clearFlag ? 0 : lines.value.length;
  const intentsToDispatch = pendingUiIntents;
  pendingUiIntents = [];
  if (clearFlag) {
    clearFlag = false;
    lines.value.splice(0, lines.value.length, ...buffer);
  } else {
    lines.value.push(...buffer);
  }
  for (const item of intentsToDispatch) {
    dispatchUiIntent(item.intent, {
      channel: item.channel,
      totalLines: baseLen + item.bufferIndex,
    });
  }
  if (shellState.trainSoftClear) {
    finalizePendingTrainSoftClear();
  }
  if (safelyGetObjectEntry(gameConfig.value, 'config.system.disableClear')) {
    const limit =
      safelyGetObjectEntry(gameConfig.value, 'config.window.limit') ?? 512;
    if (lines.value.length > limit) {
      lines.value.splice(0, lines.value.length - limit);
    }
  }
  buffer = [];
  nextTick(() => scrollToInput(fromInput));
}

function throwError(data) {
  clearCursorBusy();
  log(data);
  ElNotification({
    customClass: 'maou-log-notification',
    duration: 0,
    message: data.message.toString(),
    title: '脚本错误',
    type: 'error',
  });
}

// -----------------------
// Styles for overlays
// -----------------------
const contentMargin = 56;

const getCommonStyle = (_setting) => ({
  backgroundImage: _setting.url,
  backgroundPositionX: _setting.posX,
  backgroundPositionY: _setting.posY,
  backgroundRepeat: 'no-repeat',
  backgroundSize: _setting.size,
  height: `${defaultSetting.value.height + contentMargin}px`,
  marginLeft: '-8px',
  marginTop: '-8px',
  opacity: _setting.opacity,
  pointerEvents: 'none',
  position: 'absolute',
  width: '100%',
});

const overStyle = computed(() => ({
  ...getCommonStyle(overSetting.value),
  zIndex: 99,
}));

const backStyle = computed(() => ({
  ...getCommonStyle(backSetting.value),
  zIndex: -1,
}));

// -----------------------
// Connector registrations
// -----------------------
resetData();
connector.registerMenu((command) => {
  switch (command.action) {
    case engineCommand.copyright:
      copyrightVisible.value = true;
      break;
    case engineCommand.resize:
      defaultSetting.value.height =
        command.arg - contentMargin || defaultSetting.value.height;
      break;
    case engineCommand.restart:
      resetData();
      scheduleCursorBusy();
      connector.restart();
      break;
    case engineCommand.version:
      appVersion.value = command.arg;
      break;
    case engineCommand.config:
      configVisible.value = true;
      break;
    case engineCommand.newVersion:
      ElNotification({
        dangerouslyUseHTMLString: true,
        duration: 15000,
        message: `发现新引擎版本 v${command.arg.new}（现在为 v${command.arg.now}）！请前往 <a href="https://gitgud.io/umaera/engine/era-electron/-/releases/permalink/latest" target="_blank">发布页</a> 下载最新版本！`,
        title: '发现新版本',
        type: 'success',
      });
      break;
    case engineCommand.downloadStart:
      ElMessage.info('开始下载，请勿关闭程序……');
      break;
    case engineCommand.downloadEnd:
      ElMessage.success('下载完成，将在下次重载游戏后生效……');
      break;
    case engineCommand.downloadFailed:
      ElMessage.error('下载失败！请检查网络连接！');
  }
});

connector.register('clear', clear);
connector.register('drawLine', (data) =>
  pushWithUi('drawLine', data, getDividerObject),
);
connector.register('error', throwError);
connector.register('findNewVersion', (data) => {
  let message = `发现新游戏版本 v${getGameVersion(data.new)}（现在为 v${getGameVersion(data.now)}）！请前往 ${data.update ? `<a href="${data.update}" target="_blank">发布页</a>` : '发布页'} 下载最新版本！`;
  if (data['baseZip']) {
    message += `或者 <a href="era://${data['baseZip'].replace('${VERSION}', getGameVersion(data.new))}" target="_blank">点击此处</a> 仅下载最新版本游戏程序（不包括资源）！`;
  }
  ElNotification({
    dangerouslyUseHTMLString: true,
    duration: 15000,
    message,
    title: '发现新版本',
    type: 'success',
  });
});
connector.register('input', showInput);
connector.register('log', log);
connector.register('notify', (data) => {
  let message = '';
  if (Array.isArray(data?.content)) {
    data.content.forEach((e) => {
      if (e !== null && typeof e === 'object') {
        if (e.content !== undefined) {
          message += `<span style="color: ${e.color}; font-size: ${e.fontSize}; font-weight: ${e.fontWeight}">${String(e.content ?? '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`;
        } else if (e.isBr > 0) {
          for (let i = 0; i < e.isBr; ++i) message += '<br/>';
        } else if (e.isBlank > 0) {
          for (let i = 0; i < e.isBlank; ++i) message += '&nbsp;';
        }
      } else {
        message += `<span>${String(e ?? '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`;
      }
    });
  } else {
    String(data?.content ?? '')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .split('\n')
      .forEach((e, i) => {
        if (i > 0) message += '<br/>';
        message += e;
      });
  }
  ElNotification({
    dangerouslyUseHTMLString: true,
    duration: data.duration >= 0 ? data.duration : 5000,
    message,
    title: data.title || '',
    type: data.type || '',
  });
});
connector.register('prepare', () => {
  loadingFlag = false;
  clearCursorBusy();
});

let intervalId = undefined;
connector.register('playMusic', ({ path, config }) => {
  if (config.fade === true) {
    if (typeof config.fadeInternal === 'number') {
      config.fadeInternal = Math.min(Math.max(config.fadeInternal, 100), 500);
    } else {
      config.fadeInternal = 100;
    }
    if (intervalId !== undefined) {
      clearInterval(intervalId);
    }
    const volume = audioControl.volume,
      delta = Math.max(0.05, audioControl.volume / 5);
    let isFadeOut = true;
    intervalId = setInterval(() => {
      if (isFadeOut) {
        if (
          (audioControl.volume = Math.max(audioControl.volume - delta, 0)) === 0
        ) {
          audioControl.loop = !!config.loop;
          audioControl.src = path;
          audioControl.load();
          audioControl.play();
          isFadeOut = false;
        }
      } else if (
        (audioControl.volume = Math.min(
          audioControl.volume + delta,
          volume,
        )) === volume
      ) {
        audioControl.volume = volume;
        clearInterval(intervalId);
        intervalId = undefined;
      }
    }, config.fadeInternal);
  } else {
    audioControl.loop = !!config.loop;
    audioControl.src = path;
    audioControl.load();
    audioControl.play();
  }
});

connector.register('print', (data) => pushWithUi('print', data, getTextObject));
connector.register('printButton', (data) =>
  pushWithUi('printButton', data, getButtonObject),
);
connector.register('printImage', (data) =>
  handlePush(getImageObject(data), data.config?.flush),
);
connector.register('printLineChart', (data) => {
  data.type = lineType.lineChart;
  try {
    if (Array.isArray(data.options.scales?.x?.ticks?.callback)) {
      data.options.scales.x.ticks.callback = new Function(
        ...data.options.scales.x.ticks.callback,
      );
    }
  } catch (_) {
    // empty
  }
  try {
    if (Array.isArray(data.options.scales?.y?.ticks?.callback)) {
      data.options.scales.y.ticks.callback = new Function(
        ...data.options.scales.y.ticks.callback,
      );
    }
  } catch (_) {
    // empty
  }
  handlePush(data);
});
connector.register('println', (data) =>
  handlePush({ _s: data._s, type: lineType.lineUp }),
);
connector.register('printMultiCols', (data) =>
  pushWithUi('printMultiCols', data, getMultiColumnObjects),
);
connector.register('printInColRows', (data) =>
  pushWithUi('printInColRows', data, getInColRowObject),
);
connector.register('printProgress', (data) =>
  handlePush(getProgressObject(data), data.config?.flush),
);
connector.register('printWholeImage', (data) =>
  handlePush(getWholeImageObject(data), data.config?.flush),
);
connector.register('replaceInColRows', (data) =>
  handleChange(getInColRowObject(data)),
);
connector.register('replaceText', (data) => handleChange(getTextObject(data)));
connector.register('resumeMusic', () => {
  if (audioControl.readyState > 0) audioControl.play();
});
connector.register(
  'setAlign',
  (align) => (defaultSetting.value.textAlign = align),
);
connector.register('setBack', (_set) => setImage(backSetting, _set));
connector.register('setColor', (color) => (defaultSetting.value.color = color));
connector.register('setConfig', (_config) => {
  gameConfig.value = _config;
  document.documentElement.style.fontSize = `${safelyGetObjectEntry(gameConfig.value, 'config.window.fontSize') || 16}px`;
  audioControl.volume =
    (safelyGetObjectEntry(gameConfig.value, 'config.window.audio') ?? 100) /
    100;
  currentFont.value =
    safelyGetObjectEntry(gameConfig.value, 'config.window.fontFamily') ||
    'EraMono SC';
});
connector.register(
  'setGameBase',
  /** @param {EraGameBase} _gameBase */
  (_gameBase) => {
    gameBase.value = _gameBase;
    if (_gameBase.author) {
      document.title = `${_gameBase.title} v${_gameBase.versionName ?? getGameVersion(_gameBase.version)} @ ${_gameBase.gameCode}`;
    }
  },
);
connector.register('setHorizontalAlign', setHorizontalAlign);
connector.register(
  'setOffset',
  (offset) => (defaultSetting.value.colOffset = getValidOffset(offset)),
);
connector.register('setOverlay', (_set) => setImage(overSetting, _set));
connector.register(
  'setWidth',
  (width) => (defaultSetting.value.colWidth = getValidWidth(width)),
);
connector.register('setTitle', (title) => (document.title = title));
connector.register('setToBottom', setToBottom);
connector.register('setVerticalAlign', setVerticalAlign);
connector.register('stopMusic', () => audioControl.pause());
connector.register('warn', (data) => {
  log(data);
  ElNotification({
    customClass: 'maou-log-notification',
    duration: 0,
    message: data.message.toString(),
    title: '脚本警告',
    type: 'warning',
  });
});
connector.ready();

// -----------------------
// Window API & helpers
// -----------------------
let flagFindInPage = true;
let keyword = '';
let stopHotUpdateListener = null;
let hotUpdateAutoHideTimer;

const hotUpdateText = computed(() => {
  if (hotUpdateDismissed.value) return '';
  const st = hotUpdateState.value || {};
  const ver = st.versionName ? `v${st.versionName}` : '';
  switch (st.stage) {
    case 'downloading':
      return `检测到更新 ${ver} · ${Number(st.percent || 0)}%`.trim();
    case 'applying':
      return `正在校验更新 ${ver}…`.trim();
    case 'ready-reload':
      return `${ver} 已就绪 · 点击重载`.trim();
    case 'ready-restart':
      return `${ver} 已就绪（含界面） · 点击重启`.trim();
    case 'manual-required':
      return `发现大版本 ${ver} · 前往下载`.trim();
    case 'up-to-date':
      return st.manual ? `已是最新版本 ${ver}`.trim() : '';
    case 'error':
      return '热更新失败，下次启动重试';
    default:
      return '';
  }
});

const hotUpdateTooltip = computed(() => {
  const st = hotUpdateState.value || {};
  if (st.stage === 'downloading') {
    return `正在后台静默下载（${st.completedFiles || 0}/${st.totalFiles || 0}）`;
  }
  if (st.stage === 'ready-reload') {
    return '点击立即重载游戏以应用最新热更新';
  }
  if (st.stage === 'ready-restart') {
    return '包含界面/引擎更新，点击立即重启并自动生效';
  }
  if (st.stage === 'manual-required') {
    return '当前版本跨度较大，点击前往发布页下载整合包';
  }
  if (st.stage === 'error' && st.message) {
    return st.message;
  }
  return '';
});

const hotUpdateClickable = computed(() =>
  ['ready-reload', 'ready-restart', 'manual-required'].includes(
    hotUpdateState.value?.stage,
  ),
);

const hotUpdateDismissable = computed(() =>
  ['ready-reload', 'ready-restart', 'manual-required', 'error'].includes(
    hotUpdateState.value?.stage,
  ),
);

function onHotUpdateStatus(status) {
  if (hotUpdateAutoHideTimer !== undefined) {
    clearTimeout(hotUpdateAutoHideTimer);
    hotUpdateAutoHideTimer = undefined;
  }
  hotUpdateDismissed.value = false;
  hotUpdateState.value = status || { stage: 'idle' };
  if (
    status?.stage === 'error' ||
    (status?.stage === 'up-to-date' && status?.manual)
  ) {
    hotUpdateAutoHideTimer = setTimeout(() => {
      hotUpdateAutoHideTimer = undefined;
      hotUpdateState.value = { stage: 'idle' };
    }, 4500);
  }
}

function handleHotUpdateClick() {
  const st = hotUpdateState.value;
  if (!st) return;
  if (st.stage === 'ready-reload') {
    window.hotUpdate?.reloadGame?.();
  } else if (st.stage === 'ready-restart') {
    window.hotUpdate?.restartToApply?.();
  } else if (st.stage === 'manual-required' && st.releasePage) {
    window.open(st.releasePage, '_blank');
  }
}

onMounted(() => {
  if (loadingFlag) {
    scheduleCursorBusy();
  }
  if (typeof window !== 'undefined' && window.hotUpdate?.onStatus) {
    stopHotUpdateListener = window.hotUpdate.onStatus(onHotUpdateStatus);
  }
  window.addEventListener('mousedown', onWindowMouseDown);
  window.addEventListener('mouseup', onWindowMouseUp);
  window.addEventListener('blur', stopRightHold);
  document.addEventListener('mouseleave', stopRightHold);
});

onBeforeUnmount(() => {
  clearCursorBusy();
  stopRightHold();
  if (hotUpdateAutoHideTimer !== undefined) {
    clearTimeout(hotUpdateAutoHideTimer);
    hotUpdateAutoHideTimer = undefined;
  }
  if (typeof stopHotUpdateListener === 'function') {
    stopHotUpdateListener();
    stopHotUpdateListener = null;
  }
  window.removeEventListener('mousedown', onWindowMouseDown);
  window.removeEventListener('mouseup', onWindowMouseUp);
  window.removeEventListener('blur', stopRightHold);
  document.removeEventListener('mouseleave', stopRightHold);
  if (typeof document !== 'undefined') {
    document.documentElement.classList.remove('era-shell-modern');
    if (document.body) {
      document.body.classList.remove('era-shell-modern');
    }
  }
});

window.ere = {
  showLines() {
    return lines.value;
  },
  showShellState() {
    return getShellSnapshot(shellMode.value);
  },
};
window['findInPage'].listen(async () => {
  if (flagFindInPage) {
    flagFindInPage = false;
    try {
      keyword = (
        await ElMessageBox.prompt('', '请输入查找关键词', {
          cancelButtonText: '取消',
          center: true,
          confirmButtonText: '查找',
          distinguishCancelAndClose: true,
          inputValue: keyword,
          roundButton: true,
          type: 'info',
        })
      ).value;
      window['findInPage'].find(keyword);
    } catch (action) {
      if ('cancel' === action) {
        keyword = '';
        window['findInPage'].find(keyword);
      }
    } finally {
      flagFindInPage = true;
    }
  }
});
</script>

<template>
  <ModernShell
    v-if="shellMode === 'modern'"
    ref="modernShellRef"
    :back-style="backStyle"
    :button-val-count="buttonValCount"
    :default-setting="defaultSetting"
    :dialog-open="Boolean(configVisible || copyrightVisible)"
    :game-base="gameBase"
    :game-config="gameConfig"
    :get-line-key-root="getLineKeyRoot"
    :get-main-style="getMainStyle"
    :get-paragraph-style="getParagraphStyle"
    :input-param="inputParam"
    :lines="lines"
    :over-style="overStyle"
    :shell-state="shellState"
    @value-return="returnFromButton($event)"
    @input-submit="returnFromInput()"
    @input-any="inputParam.any && returnFromInput()"
    @update:input-val="inputParam.val = $event"
    @open-config="configVisible = true"
    @open-copyright="copyrightVisible = true"
  />
  <el-container v-else data-shell="classic">
    <div :style="overStyle" />
    <div :style="backStyle" />
    <el-main :style="getMainStyle">
      <el-scrollbar
        ref="mainScrollbar"
        :height="`${defaultSetting.height}px`"
        @click.left="returnFromInput()"
        @contextmenu.prevent
      >
        <div class="era-main-content">
          <el-row
            v-for="(line, i) in lines"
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
                    @value-return="returnFromButton"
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
                    @value-return="returnFromButton"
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
              @value-return="returnFromButton"
            />
          </el-row>
          <el-row>
            <el-col>
              <p>
                <el-input
                  ref="mainInput"
                  v-model="inputParam.val"
                  :disabled="!inputParam.key"
                  :placeholder="`${inputParam.any ? '按任意键继续……' : ''}`"
                  autofocus
                  style="height: calc(var(--el-font-size-base) * 2)"
                  @input="inputParam.any && returnFromInput()"
                  @keyup.enter="returnFromInput()"
                />
              </p>
            </el-col>
          </el-row>
        </div>
      </el-scrollbar>
    </el-main>
  </el-container>
  <copyright-dialog
    :app-version="appVersion"
    :game-base="gameBase"
    :visible="copyrightVisible"
    @copyright-close="copyrightVisible = false"
  />
  <config-dialog
    :game-config="gameConfig"
    :visible="configVisible"
    @config-close="configVisible = false"
    @save-and-close="
      connector.saveConfig($event);
      configVisible = false;
    "
    @save-and-reload="
      connector.saveConfig($event);
      _location.reload();
    "
  />
  <div
    v-if="hotUpdateText"
    class="era-hotupdate-badge"
    :class="{
      'is-clickable': hotUpdateClickable,
      'is-ready':
        hotUpdateState.stage === 'ready-reload' ||
        hotUpdateState.stage === 'ready-restart',
      'is-error': hotUpdateState.stage === 'error',
    }"
    :title="hotUpdateTooltip"
    data-hotupdate-badge
  >
    <span class="era-hotupdate-text" @click="handleHotUpdateClick">{{
      hotUpdateText
    }}</span>
    <button
      v-if="hotUpdateDismissable"
      type="button"
      class="era-hotupdate-close"
      aria-label="关闭热更新提示"
      @click.stop="hotUpdateDismissed = true"
    >
      ×
    </button>
  </div>
</template>

<style lang="scss">
#app,
#app .el-button,
#app input,
.era-tooltip {
  font-family:
    var(--app-font, 'EraMono SC'), 'MS Mincho', Arial, 'Helvetica Neue',
    Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', '微软雅黑',
    sans-serif;
}

div.el-divider__text {
  font-size: 0.875rem;
}

.era-main-content > .el-row {
  margin-left: 0 !important;
  margin-right: 0 !important;
}

.el-progress-bar__inner {
  transition: var(--era-progress-transition, width 0.6s ease);
}

html.era-shell-modern,
body.era-shell-modern {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0b090e;
}

body.era-shell-modern #app {
  width: 100%;
  height: 100%;
}

body.era-shell-modern *,
body.era-shell-modern *::before,
body.era-shell-modern *::after {
  box-sizing: border-box;
}

.era-hotupdate-badge {
  position: fixed;
  top: 10px;
  right: 14px;
  z-index: 9999;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 4px;
  background: rgba(14, 11, 18, 0.82);
  border: 1px solid rgba(212, 175, 108, 0.35);
  color: #e6dcc8;
  font-size: 12px;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  pointer-events: none;
  user-select: none;
}

.era-hotupdate-badge.is-clickable,
.era-hotupdate-badge .era-hotupdate-close {
  pointer-events: auto;
  cursor: pointer;
}

.era-hotupdate-badge.is-ready {
  border-color: rgba(114, 196, 130, 0.72);
  color: #b9f3c4;
}

.era-hotupdate-badge.is-error {
  border-color: rgba(226, 106, 106, 0.6);
  color: #f4b2b2;
}

.era-hotupdate-close {
  border: 0;
  padding: 0 2px;
  background: transparent;
  color: inherit;
  font-size: 13px;
  line-height: 1;
  opacity: 0.75;
}

.era-hotupdate-close:hover {
  opacity: 1;
}
</style>
