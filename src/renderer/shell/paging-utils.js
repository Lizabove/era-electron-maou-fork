import { lineType } from '@/renderer/utils/embedded';

const PREV_LABEL_RE = /^(?:上一页|前一页|前页)(?:\s*[（(][^）)]*[）)])?$/u;
const NEXT_LABEL_RE = /^(?:下一页|后一页|后页)(?:\s*[（(][^）)]*[）)])?$/u;

export function normalizePagingLabel(rawText) {
  return String(rawText || '')
    .trim()
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/^[\s\-◀▶]+/, '')
    .replace(/[\s\-◀▶]+$/, '')
    .trim();
}

function getRawButtonText(item) {
  if (!item) return '';
  if (Array.isArray(item.contents)) {
    return item.contents.join(' ');
  }
  return String(item.content || '');
}

export function classifyPagingButton(item, minValCount = 0) {
  if (
    !item ||
    item.show === false ||
    item.__uiOnly ||
    item.type !== lineType.button ||
    item.disabled ||
    item.accelerator === undefined
  ) {
    return null;
  }
  const valCount = Number(item.valCount ?? 0);
  if (valCount < Number(minValCount || 0)) {
    return null;
  }
  const label = normalizePagingLabel(getRawButtonText(item));
  if (!label) return null;
  if (PREV_LABEL_RE.test(label)) return 'prev';
  if (NEXT_LABEL_RE.test(label)) return 'next';
  return null;
}

function collectPagingButtons(items, minValCount, out) {
  if (!Array.isArray(items)) return;
  for (const item of items) {
    if (!item || item.show === false || item.__uiOnly) continue;
    const role = classifyPagingButton(item, minValCount);
    if (role) {
      out[role] = {
        acc: Number(item.accelerator),
        title: String(
          item.title || normalizePagingLabel(getRawButtonText(item)),
        ),
      };
    } else if (
      (item.type === lineType.multiCol || item.type === lineType.inColRows) &&
      Array.isArray(item.columns)
    ) {
      collectPagingButtons(item.columns, minValCount, out);
    }
  }
}

export function detectPassagePaging(
  lines,
  minValCount = 0,
  explicitPaging = null,
) {
  const found = { prev: null, next: null };
  collectPagingButtons(lines, minValCount, found);
  if (!found.prev && !found.next) {
    return {
      active: false,
      prevAcc: null,
      nextAcc: null,
      canPrev: false,
      canNext: false,
      prevTitle: '',
      nextTitle: '',
    };
  }
  const prevAcc = found.prev
    ? found.prev.acc
    : explicitPaging?.prevAcc !== undefined
      ? Number(explicitPaging.prevAcc)
      : null;
  const nextAcc = found.next
    ? found.next.acc
    : explicitPaging?.nextAcc !== undefined
      ? Number(explicitPaging.nextAcc)
      : null;
  const canPrev = found.prev
    ? explicitPaging && typeof explicitPaging.canPrev === 'boolean'
      ? explicitPaging.canPrev
      : true
    : false;
  const canNext = found.next
    ? explicitPaging && typeof explicitPaging.canNext === 'boolean'
      ? explicitPaging.canNext
      : true
    : false;

  return {
    active: true,
    prevAcc,
    nextAcc,
    canPrev,
    canNext,
    prevTitle: found.prev?.title || '',
    nextTitle: found.next?.title || '',
  };
}

function filterColumns(columns, minValCount) {
  let changed = false;
  const kept = [];
  for (const col of columns) {
    if (!col) continue;
    if (classifyPagingButton(col, minValCount)) {
      changed = true;
      continue;
    }
    if (
      (col.type === lineType.multiCol || col.type === lineType.inColRows) &&
      Array.isArray(col.columns)
    ) {
      const sub = filterColumns(col.columns, minValCount);
      if (sub.changed) {
        changed = true;
        if (sub.kept.length > 0) {
          kept.push({ ...col, columns: sub.kept });
        }
        continue;
      }
    }
    kept.push(col);
  }
  return { changed, kept };
}

export function stripInlinePagingLines(lines, minValCount = 0, paging = null) {
  if (!Array.isArray(lines) || !paging?.active) {
    return lines;
  }
  const result = [];
  for (const line of lines) {
    if (!line) continue;
    if (classifyPagingButton(line, minValCount)) {
      continue;
    }
    if (
      (line.type === lineType.multiCol || line.type === lineType.inColRows) &&
      Array.isArray(line.columns)
    ) {
      const filtered = filterColumns(line.columns, minValCount);
      if (filtered.changed) {
        if (filtered.kept.length > 0) {
          result.push({ ...line, columns: filtered.kept });
        }
        continue;
      }
    }
    result.push(line);
  }
  return result;
}

function isPromotedActionButton(item, minValCount, promotedAccSet) {
  if (
    !item ||
    item.show === false ||
    item.__uiOnly ||
    item.type !== lineType.button ||
    item.disabled ||
    item.accelerator === undefined
  ) {
    return false;
  }
  const valCount = Number(item.valCount ?? 0);
  if (valCount < Number(minValCount || 0)) {
    return false;
  }
  return promotedAccSet.has(String(item.accelerator));
}

function filterPromotedColumns(columns, minValCount, promotedAccSet) {
  let changed = false;
  const kept = [];
  for (const col of columns) {
    if (!col) continue;
    if (isPromotedActionButton(col, minValCount, promotedAccSet)) {
      changed = true;
      continue;
    }
    if (
      (col.type === lineType.multiCol || col.type === lineType.inColRows) &&
      Array.isArray(col.columns)
    ) {
      const sub = filterPromotedColumns(col.columns, minValCount, promotedAccSet);
      if (sub.changed) {
        changed = true;
        if (sub.kept.length > 0) {
          kept.push({ ...col, columns: sub.kept });
        }
        continue;
      }
    }
    kept.push(col);
  }
  return { changed, kept };
}

export function stripPromotedHeaderActions(
  lines,
  minValCount = 0,
  promotedActions = [],
) {
  if (!Array.isArray(lines) || !Array.isArray(promotedActions) || promotedActions.length === 0) {
    return lines;
  }
  const promotedAccSet = new Set(
    promotedActions
      .filter((act) => act && act.acc !== undefined && act.acc !== null)
      .map((act) => String(act.acc)),
  );
  if (promotedAccSet.size === 0) {
    return lines;
  }
  let strippedAny = false;
  const result = [];
  for (const line of lines) {
    if (!line) continue;
    if (isPromotedActionButton(line, minValCount, promotedAccSet)) {
      strippedAny = true;
      continue;
    }
    if (
      (line.type === lineType.multiCol || line.type === lineType.inColRows) &&
      Array.isArray(line.columns)
    ) {
      const filtered = filterPromotedColumns(
        line.columns,
        minValCount,
        promotedAccSet,
      );
      if (filtered.changed) {
        strippedAny = true;
        if (filtered.kept.length > 0) {
          result.push({ ...line, columns: filtered.kept });
        }
        continue;
      }
    }
    result.push(line);
  }
  if (strippedAny) {
    while (result.length > 0) {
      const tail = result[result.length - 1];
      if (
        tail &&
        (tail.type === lineType.divider ||
          tail.type === lineType.lineUp ||
          tail.type === lineType.empty)
      ) {
        result.pop();
      } else {
        break;
      }
    }
  }
  return result;
}
