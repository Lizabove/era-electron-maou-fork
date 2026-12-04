const YAML = require('yamljs');

const { getNumber } = require('@/renderer/utils/value-utils');

/**
 * @param {string} content
 * @param {string} table
 */
function parseCSV(content, table) {
  const toParsed = content.replace(/\s*;[^\n]*/g, '');
  const ret = [];
  for (const line of toParsed.split('\n')) {
    const arr = line
      .split(',')
      .map((x) => x.replace(/(^\s+|\s+$)/, ''))
      .map((e) => (e === '' ? undefined : getNumber(e)));
    if (arr.length > 1 && arr.some((e) => e !== undefined)) {
      ret.push(arr);
    }
  }
  if (table !== 'chara' && table !== 'item' && table !== 'res') {
    ret.forEach((a) => a.splice(2));
  }
  return ret;
}

/**
 * @param {Record<string,any>} content
 * @param {string} table
 * @returns {*[][]}
 */
function parseObject(content, table) {
  const ret = [];
  switch (table) {
    case '_rename':
    case '_replace':
    case 'gamebase':
      Object.entries(content).forEach((e) => ret.push(e));
      break;
    case 'chara':
      Object.entries(content).forEach((e0) => {
        if (typeof e0[1] === 'object') {
          Object.entries(e0[1]).forEach((e1) => {
            ret.push([e0[0], ...e1]);
          });
        } else {
          ret.push(e0);
        }
      });
      break;
    default:
      Object.entries(content).forEach((e) =>
        ret.push([e[1].id, e[0], e[1].price, e[1].name, e[1].type]),
      );
  }
  return ret.map((entry) =>
    entry.map((e) => (typeof e === 'string' ? getNumber(e) : e)),
  );
}

/**
 * @param {string} content
 * @param {string} format
 * @param {string} [table]
 * @returns {*[][]}
 */
function parseDataFile(content, format, table) {
  switch (format) {
    case 'csv':
      return parseCSV(content, table);
    case 'json':
      try {
        return parseObject(JSON.parse(content), table);
      } catch (_) {
        return parseObject({}, table);
      }
    case 'yml':
      return parseObject(YAML.parse(content) || {}, table);
  }
}

module.exports = parseDataFile;
