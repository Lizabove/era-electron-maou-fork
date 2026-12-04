/*
 * Modified from EraElectron v5.0.0 (GPL-2.0-only)
 * Modified by Lizabove (2026-11-19, 2026-12-04) — https://github.com/Lizabove/era-electron-maou-fork
 * Changes: set default window.fontFamily to 'EraPixel' and add window.shell ('modern') default setting.
 */
/**
 * @param {string} stack
 * @param {string} path
 * @param split
 * @param {(from: string, to: string) => string} [relative] path.relative, injected by the caller to keep this module dependency-free
 */
function replaceStack(stack, path, split = '#', relative) {
  if (!path) {
    return stack;
  }
  if (relative) {
    const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return stack.replace(
      new RegExp(`${escaped}[^\\s()]*`, 'g'),
      (matched) => `${split}/${relative(path, matched).replace(/\\/g, '/')}`,
    );
  }
  return stack.split(path).join(split);
}

module.exports = {
  fuckOffUtf8Bom(content) {
    return content.replace(/^\uFEFF/, '');
  },
  getEmptyConfigForm() {
    return {
      system: {
        _replace: false,
        collapseBlankLines: false,
        disableClear: false,
        extendedCharaTables: [],
        hideUserInput: false,
        resource: false,
        saveCompressedData: false,
        saveFiles: 10,
      },
      window: {
        audio: 100,
        autoMax: false,
        fontFamily: 'EraPixel',
        fontSize: 16,
        height: 880,
        limit: 512,
        orientation: 1,
        shell: 'modern',
        width: 1000,
      },
    };
  },
  getGameVersion(version) {
    if (!version) {
      return '0.001';
    }
    let verStr = version / 1000;
    if (verStr % 1 === 0) {
      verStr = verStr.toFixed(1);
    }
    return verStr.toString();
  },
  getNumber(val) {
    const num = Number(val);
    if (isNaN(num)) {
      return val;
    }
    return num;
  },
  getValidValue(val, lowest, highest, defVal) {
    const num = Number(val);
    if (isNaN(num) || num < lowest || num > highest) {
      return defVal;
    }
    return num;
  },
  replaceStack,
  safeUndefinedCheck(_value, _default) {
    if (_value === undefined) {
      return _default;
    }
    return _value;
  },
  safelyGetObjectEntry(obj, _entry) {
    const entries = _entry.split('.');
    let tmp = obj;
    entries.forEach((e) => {
      if (tmp === undefined) {
        return undefined;
      }
      tmp = tmp[e];
    });
    return tmp;
  },
  simplifiedStack(path, relative) {
    return replaceStack(
      new Error().stack.split('\n')[3].replace(/^\s+/, ''),
      path,
      '#',
      relative,
    );
  },
  simplifiedFullStack(path, stack, relative) {
    if (!stack) {
      stack = new Error().stack.split('\n');
      stack.splice(1, 2);
    } else {
      stack = stack.split('\n');
    }
    return [
      stack[0],
      ...stack.slice(1).map((s) => replaceStack(s, path, '#', relative)),
    ].join('\n');
  },
  toLowerCase(val) {
    if (typeof val === 'string') {
      return val.toLowerCase();
    }
    return val;
  },
};
