const knownKeys = ['content', 'lines', 'divider', 'lineUp'];
const nearMissKeys = {
  ac: 'acc',
  devider: 'divider',
  lineup: 'lineUp',
  randon: 'random',
};

const isBlank = (l) => /^\s*$/.test(l);
const isComment = (l) => /^\s*#/.test(l);
const indOf = (l) => l.match(/^\s*/)[0].length;
const isItem = (l) => /^\s*-\s/.test(l) || /^\s*-\s*$/.test(l);
// a mapping key is a bare ascii identifier, so quoted / japanese dialogue is not mistaken for a map
const ITEM_KEY = /^\s*([A-Za-z_][A-Za-z0-9_-]*):\s?(.*)$/;
// 顶层篇目名可含任意字符（含中日文）；排除列 0 的序列项；冒号后须为空白或行尾，避免把 http://x、a:b 这类纯量误判为键
const TOP_KEY = /^(?!-\s)\s*([^:]+?)\s*:(?:\s|$)/;

function nextContent(lines, from, to) {
  for (let i = from; i < to; i++) {
    if (!isBlank(lines[i]) && !isComment(lines[i])) {
      return i;
    }
  }
  return -1;
}

function childSeqInfo(lines, keyLine, end) {
  const kInd = indOf(lines[keyLine]);
  const i = nextContent(lines, keyLine + 1, end);
  // 块序列的子项可以与键同缩进（wiki 的 sync.kojo / button3.kojo 就是这么写的）；只有比键更浅时才是别的层级
  if (i === -1 || indOf(lines[i]) < kInd || !isItem(lines[i])) {
    return null;
  }
  return { line: i, indent: indOf(lines[i]) };
}

function analyze(lines, s, e, mapIndent) {
  const item = {
    s,
    e,
    line: s + 1,
    keys: {},
    acc: null,
    random: false,
    linesHasSeq: false,
    isMap: false,
  };
  const add = (key, value, line) => {
    if (item.keys[key] === undefined) {
      item.keys[key] = { value, line };
    }
  };
  const fk = ITEM_KEY.exec(lines[s].replace(/^\s*-\s*/, ''));
  if (fk) {
    item.isMap = true;
    add(fk[1], fk[2].trim(), s);
  }
  // 同一个条目的键缩进由作者的对齐方式决定（`- acc: 0` 是 +2，`-   acc: 0` 是 +4），不能写死成 +2
  let keyIndent = null;
  for (let i = s + 1; i < e; i++) {
    const l = lines[i];
    if (isBlank(l) || isComment(l) || isItem(l)) {
      continue;
    }
    if (keyIndent === null) {
      keyIndent = ITEM_KEY.test(l) ? indOf(l) : mapIndent;
    }
    if (indOf(l) !== keyIndent) {
      continue;
    }
    const m = ITEM_KEY.exec(l);
    if (m) {
      item.isMap = true;
      add(m[1], m[2].trim(), i);
    }
  }
  if (item.keys.acc !== undefined) {
    item.acc = Number(item.keys.acc.value);
  }
  if (item.keys.random !== undefined && item.keys.random.value === 'true') {
    item.random = true;
  }
  if (item.keys.lines !== undefined) {
    item.linesHasSeq = childSeqInfo(lines, item.keys.lines.line, e) !== null;
  }
  return item;
}

function checkItems(items, file, title, report) {
  const seen = new Set();
  for (const it of items) {
    if (it.acc !== null && !Number.isNaN(it.acc)) {
      let v = it.acc;
      while (seen.has(v)) {
        v++;
      }
      if (v !== it.acc) {
        report(
          `${file}:${it.line}: 篇目「${title}」: 同一按钮组内 acc ${it.acc} 重复`,
        );
      }
      seen.add(v);
    } else {
      seen.clear();
    }
    if (!it.isMap) {
      continue;
    }
    const ifk = it.keys.if;
    if (
      ifk &&
      (ifk.value.indexOf('module') !== -1 ||
        ifk.value.indexOf('require') !== -1)
    ) {
      report(
        `${file}:${it.line}: 篇目「${title}」: if 含 module/require 子串，条件会被忽略、分支恒真: ${ifk.value}`,
      );
    }
    Object.keys(nearMissKeys).forEach((k) => {
      if (it.keys[k] !== undefined) {
        report(
          `${file}:${it.line}: 篇目「${title}」: 疑似键名拼写错误「${k}」，应为「${nearMissKeys[k]}」`,
        );
      }
    });
    if (it.random && !it.linesHasSeq) {
      report(`${file}:${it.line}: 篇目「${title}」: random: true 但缺少 lines`);
    }
    if (
      it.acc === null &&
      it.random !== true &&
      Object.keys(it.keys).length > 0 &&
      !knownKeys.some((k) => it.keys[k] !== undefined)
    ) {
      report(
        `${file}:${it.line}: 篇目「${title}」: 不含已知键 (content/lines/divider/lineUp)，其 JSON 会被当台词打印: 键 ${Object.keys(it.keys).join(', ')}`,
      );
    }
    // 按钮的标签来自 content，缺了就会 printButton(undefined, ...)；content 拼错时由这条兜住
    if (it.acc !== null && it.keys.content === undefined) {
      report(
        `${file}:${it.line}: 篇目「${title}」: 按钮 (acc) 缺少 content 键，标签会变成 undefined（现有键: ${Object.keys(it.keys).join(', ') || '无'}）`,
      );
    }
  }
}

function checkSeq(lines, start, end, indent, file, title, report) {
  const items = [];
  let i = start;
  while (i < end) {
    const l = lines[i];
    if (isBlank(l) || isComment(l)) {
      i++;
      continue;
    }
    if (indOf(l) !== indent || !isItem(l)) {
      break;
    }
    const s = i;
    let j = i + 1;
    while (j < end) {
      const lj = lines[j];
      if (isBlank(lj) || isComment(lj)) {
        j++;
        continue;
      }
      if (indOf(lj) <= indent) {
        break;
      }
      j++;
    }
    items.push(analyze(lines, s, j, indent + 2));
    i = j;
  }
  checkItems(items, file, title, report);
  for (const it of items) {
    if (it.keys.lines) {
      const info = childSeqInfo(lines, it.keys.lines.line, it.e);
      if (info) {
        checkSeq(lines, info.line, it.e, info.indent, file, title, report);
      }
    }
  }
}

function validateKojo(yamlObject, source, file, report) {
  const safeReport = (message) => {
    try {
      report(message);
    } catch (_) {
      // never let reporting interrupt loading
    }
  };
  try {
    const lines = String(source).split(/\r?\n/);
    const seen = {};
    const tops = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (isBlank(l) || isComment(l) || indOf(l) !== 0) {
        continue;
      }
      const m = TOP_KEY.exec(l);
      if (!m) {
        continue;
      }
      const name = m[1].trim();
      if (seen[name]) {
        safeReport(`${file}:${i + 1}: 顶层篇目「${name}」重名，后者会覆盖前者`);
      }
      seen[name] = true;
      let j = i + 1;
      while (j < lines.length) {
        const lj = lines[j];
        if (isBlank(lj) || isComment(lj)) {
          j++;
          continue;
        }
        // 列 0 的序列项（篇目自身的数组，或写在列 0 的 lines: 子项）属于当前篇目，不是下一个篇目的开始
        if (indOf(lj) === 0 && !isItem(lj)) {
          break;
        }
        j++;
      }
      tops.push({ name, keyLine: i, start: i + 1, end: j });
    }
    for (const t of tops) {
      let seq = null;
      const c = nextContent(lines, t.start, t.end);
      // 顶层序列既可写在列 0（wiki 基本写法），也可缩进（test.kojo 写法），两者都是合法 YAML
      if (c !== -1 && isItem(lines[c])) {
        seq = { line: c, indent: indOf(lines[c]) };
      } else {
        for (let x = t.start; x < t.end && !seq; x++) {
          const l = lines[x];
          if (isBlank(l) || isComment(l)) {
            continue;
          }
          const m = ITEM_KEY.exec(l);
          if (m && m[1] === 'lines') {
            seq = childSeqInfo(lines, x, t.end);
          }
        }
      }
      if (!seq) {
        safeReport(
          `${file}:${t.keyLine + 1}: 顶层篇目「${t.name}」既不是数组也没有 lines 数组，不会被生成`,
        );
      } else {
        checkSeq(lines, seq.line, t.end, seq.indent, file, t.name, safeReport);
      }
    }
  } catch (e) {
    safeReport(`${file}: .kojo 校验失败 (已忽略): ${e.message}`);
  }
}

module.exports = validateKojo;
