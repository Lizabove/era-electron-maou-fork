import { reactive } from 'vue';

import { lineType } from '@/renderer/utils/embedded';

const MAX_RECENT_UI_OPS = 32;
const MAX_BACKLOG_PASSAGES = 40;
const PREFS_STORAGE_KEY = 'maou.modernShellPrefs.v1';

export const MOTION_LEVELS = Object.freeze(['full', 'reduced', 'off']);

function detectDefaultMotionLevel() {
  try {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'reduced';
    }
  } catch (_) {
    // ignore matchMedia issues in test environments
  }
  return 'full';
}

function normalizeMotionLevel(val) {
  return MOTION_LEVELS.includes(val) ? val : detectDefaultMotionLevel();
}

function loadPrefs() {
  const defaults = {
    passageFontSize: 17,
    lineHeight: 1.75,
    motionLevel: detectDefaultMotionLevel(),
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            ...defaults,
            ...parsed,
            motionLevel: normalizeMotionLevel(parsed.motionLevel),
          };
        }
      }
    }
  } catch (_) {
    // ignore storage access issues
  }
  return defaults;
}

export const shellState = reactive({
  uiCount: 0,
  lastOp: null,
  lastPayload: null,
  recentOps: [],
  clearCount: 0,
  scene: null,
  sidebar: null,
  choices: null,
  panels: {},
  hubLineWatermark: 0,
  trainLineWatermark: 0,
  trainSoftClear: false,
  lastTrainRoundLines: [],
  subpageLineWatermark: 0,
  charaDetailBodyEnd: 0,
  activeTrainTab: 'all',
  expeditionStage: 0,
  expeditionTitle: '',
  activeModal: null,
  toasts: [],
  backlog: [],
  backlogSeq: 0,
  backlogOpen: false,
  leftDrawerOpen: false,
  rightDrawerOpen: false,
  prefs: loadPrefs(),
});

function extractListText(contents) {
  let text = '';
  let color;
  for (const span of contents) {
    if (typeof span === 'string') {
      text += span;
      continue;
    }
    if (!span || typeof span !== 'object') {
      continue;
    }
    if (span.isBr > 0) {
      text += '\n'.repeat(Math.max(1, Math.floor(+span.isBr) || 1));
    } else if (span.isBlank > 0) {
      text += ' '.repeat(Math.min(8, Math.floor(+span.isBlank) || 1));
    } else if (span.isDivider) {
      text += span.content ? `—— ${span.content} ——` : '————';
    } else if (span.content !== undefined && span.content !== null) {
      text += String(span.content);
      if (!color && span.color) {
        color = span.color;
      }
    }
  }
  return { text, color };
}

function collectLineItems(line, out) {
  if (!line || line.__uiOnly || line.show === false) {
    return;
  }
  switch (line.type) {
    case lineType.text: {
      if (line.isList && Array.isArray(line.contents)) {
        const { text, color } = extractListText(line.contents);
        if (text.trim()) {
          out.push({
            kind: 'text',
            text: text.trimEnd(),
            color: color || line.color,
          });
        }
      } else if (Array.isArray(line.contents)) {
        const text = line.contents.join('\n').trimEnd();
        if (text.trim()) {
          out.push({
            kind: 'text',
            text,
            color: line.color,
          });
        }
      }
      break;
    }
    case lineType.divider: {
      const label = (line.content || '').trim();
      if (label) {
        out.push({ kind: 'divider', text: label });
      }
      break;
    }
    case lineType.button: {
      if (Array.isArray(line.contents)) {
        const label = line.contents.join(' ').trim();
        if (label) {
          const prev = out[out.length - 1];
          if (prev && prev.kind === 'choices') {
            if (prev.items.length < 12) {
              prev.items.push(label);
            }
          } else {
            out.push({ kind: 'choices', items: [label] });
          }
        }
      }
      break;
    }
    case lineType.multiCol:
    case lineType.inColRows: {
      if (Array.isArray(line.columns)) {
        for (const col of line.columns) {
          collectLineItems(col, out);
        }
      }
      break;
    }
    default:
      break;
  }
}

export function extractBacklogItems(lineList) {
  if (!Array.isArray(lineList) || lineList.length === 0) {
    return [];
  }
  const items = [];
  for (const line of lineList) {
    collectLineItems(line, items);
  }
  const hasProse = items.some(
    (it) => it.kind === 'text' || it.kind === 'divider',
  );
  return hasProse ? items : [];
}

export function pushBacklogPassage(lineList, meta = {}) {
  const items = extractBacklogItems(lineList);
  if (items.length === 0) {
    return false;
  }
  shellState.backlogSeq += 1;
  shellState.backlog.push({
    id: shellState.backlogSeq,
    seq: shellState.backlogSeq,
    title: meta.title || shellState.scene?.title || '',
    items,
  });
  if (shellState.backlog.length > MAX_BACKLOG_PASSAGES) {
    shellState.backlog.splice(
      0,
      shellState.backlog.length - MAX_BACKLOG_PASSAGES,
    );
  }
  return true;
}

export function clearBacklog() {
  shellState.backlog = [];
  shellState.backlogSeq = 0;
}

export function dispatchUiIntent(intent, meta = {}) {
  if (!intent || typeof intent !== 'object') {
    return;
  }
  const op = String(intent.op || 'unknown');
  const payload = intent.payload ?? intent;
  shellState.uiCount += 1;
  shellState.lastOp = op;
  shellState.lastPayload = payload;
  shellState.recentOps.push({
    seq: shellState.uiCount,
    op,
    channel: meta.channel || 'print',
    ts: Date.now(),
  });
  if (shellState.recentOps.length > MAX_RECENT_UI_OPS) {
    shellState.recentOps.shift();
  }
  switch (op) {
    case 'scene':
      shellState.scene = payload;
      if (payload?.mode === 'subpage' && shellState.choices?.hub) {
        shellState.choices = null;
      }
      if (payload?.mode !== 'train') {
        shellState.activeTrainTab = 'all';
  shellState.expeditionStage = 0;
  shellState.expeditionTitle = '';
        shellState.lastTrainRoundLines = [];
        shellState.trainSoftClear = false;
      }
      break;
    case 'state':
      if (payload?.slot === 'sidebar') {
        shellState.sidebar = payload.data ?? payload;
      } else if (payload?.slot === 'charaDetailBodyEnd') {
        shellState.charaDetailBodyEnd = Number(meta.totalLines || 0);
      } else if (payload?.slot === 'expedition') {
        shellState.expeditionStage = Math.max(
          0,
          Math.min(10, Number(payload.stage || 0)),
        );
        shellState.expeditionTitle = String(payload.title || '');
      }
      break;
    case 'choices':
      shellState.choices = payload;
      if (payload && payload.hub) {
        shellState.hubLineWatermark = Number(meta.totalLines || 0) + 1;
      }
      if (payload && payload.train) {
        shellState.trainLineWatermark = Number(meta.totalLines || 0) + 1;
        shellState.trainSoftClear = false;
      }
      if (
        payload &&
        (payload.shop ||
          payload.saveload ||
          payload.ablup ||
          payload.wardrobe ||
          payload.charaRoster ||
          payload.charaDetail ||
          payload.quest ||
          payload.atelier ||
          payload.labo ||
          payload.bank ||
          payload.ptj ||
          payload.sovereignTalent ||
          payload.achievement ||
          payload.treasury ||
          payload.dungeon ||
          payload.innerSanctum ||
          payload.infrastructure ||
          payload.ledger ||
          payload.title)
      ) {
        shellState.subpageLineWatermark = Number(meta.totalLines || 0) + 1;
      }
      break;
    case 'panel':
      if (payload?.id) {
        shellState.panels[payload.id] = payload;
      }
      break;
    case 'toast':
      shellState.toasts.push(payload);
      if (shellState.toasts.length > 8) {
        shellState.toasts.shift();
      }
      break;
  }
}

export function toggleBacklog(force) {
  shellState.backlogOpen =
    typeof force === 'boolean' ? force : !shellState.backlogOpen;
  if (shellState.backlogOpen) {
    shellState.leftDrawerOpen = false;
    shellState.rightDrawerOpen = false;
  }
}

export function toggleLeftDrawer(force) {
  shellState.leftDrawerOpen =
    typeof force === 'boolean' ? force : !shellState.leftDrawerOpen;
  if (shellState.leftDrawerOpen) {
    shellState.rightDrawerOpen = false;
  }
}

export function toggleRightDrawer(force) {
  shellState.rightDrawerOpen =
    typeof force === 'boolean' ? force : !shellState.rightDrawerOpen;
  if (shellState.rightDrawerOpen) {
    shellState.leftDrawerOpen = false;
  }
}

export function closeDrawers() {
  shellState.backlogOpen = false;
  shellState.leftDrawerOpen = false;
  shellState.rightDrawerOpen = false;
  shellState.activeModal = null;
}

export function openModal(id) {
  shellState.backlogOpen = false;
  shellState.leftDrawerOpen = false;
  shellState.rightDrawerOpen = false;
  shellState.activeModal = id || null;
}

export function closeModal() {
  shellState.activeModal = null;
}

export function setActiveTrainTab(tab) {
  shellState.activeTrainTab = tab || 'all';
}

export function cycleMotionLevel() {
  const cur = normalizeMotionLevel(shellState.prefs?.motionLevel);
  const idx = MOTION_LEVELS.indexOf(cur);
  const next = MOTION_LEVELS[(idx + 1) % MOTION_LEVELS.length];
  updateShellPrefs({ motionLevel: next });
  return next;
}

export function updateShellPrefs(patch) {
  if (!patch || typeof patch !== 'object') {
    return;
  }
  Object.assign(shellState.prefs, patch);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify(shellState.prefs),
      );
    }
  } catch (_) {
    // ignore storage access issues
  }
}

export function notifyShellClear(options = {}) {
  const {
    preserveTrainShell = false,
    keepTrainRoundCache = false,
    trainRoundLines = null,
  } = options || {};
  shellState.clearCount += 1;
  shellState.hubLineWatermark = 0;
  shellState.trainLineWatermark = 0;
  shellState.subpageLineWatermark = 0;
  shellState.charaDetailBodyEnd = 0;
  shellState.activeModal = null;
  if (Array.isArray(trainRoundLines) && trainRoundLines.length > 0) {
    shellState.lastTrainRoundLines = trainRoundLines;
  }
  if (preserveTrainShell) {
    shellState.trainSoftClear = true;
    return;
  }
  shellState.scene = null;
  shellState.choices = null;
  shellState.trainSoftClear = false;
  if (!keepTrainRoundCache) {
    shellState.lastTrainRoundLines = [];
  }
}

export function finalizePendingTrainSoftClear() {
  if (!shellState.trainSoftClear) {
    return;
  }
  shellState.scene = null;
  shellState.choices = null;
  shellState.trainSoftClear = false;
  // Keep lastTrainRoundLines alive across mid-turn source_check clears;
  // cleared only when entering a non-train scene or resetting shell state.
}

export function getShellSnapshot(mode) {
  return JSON.parse(
    JSON.stringify({
      mode,
      ...shellState,
      backlogCount: shellState.backlog.length,
    }),
  );
}

export function resetShellState() {
  shellState.uiCount = 0;
  shellState.lastOp = null;
  shellState.lastPayload = null;
  shellState.recentOps = [];
  shellState.clearCount = 0;
  shellState.scene = null;
  shellState.sidebar = null;
  shellState.choices = null;
  shellState.panels = {};
  shellState.hubLineWatermark = 0;
  shellState.trainLineWatermark = 0;
  shellState.subpageLineWatermark = 0;
  shellState.charaDetailBodyEnd = 0;
  shellState.activeTrainTab = 'all';
  shellState.activeModal = null;
  shellState.toasts = [];
  shellState.backlog = [];
  shellState.backlogSeq = 0;
  closeDrawers();
}
