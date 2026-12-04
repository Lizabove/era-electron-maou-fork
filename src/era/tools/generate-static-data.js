const { writeFileSync } = require('fs');
const { join } = require('path');

const { resTypeEnum } = require('@/era/const');

/**
 * @param {Record<string,any>} t
 * @returns {Record<string,any>}
 */
function sortTable(t) {
  return Object.entries(t)
    .sort((a, b) => (a[0] > b[0] ? 1 : -1))
    .reduce((p, c) => {
      p[c[0]] = c[1];
      return p;
    }, {});
}

/** @this Era */
function generateStaticData() {
  const filePath = join(this.oldPath, './build/static.json');
  const tables = {
    config: sortTable(this.defaultConfig),
    extend: sortTable(this.extendedTables),
    fixed: sortTable(this.fixedConfig),
    names: sortTable(this.fieldNames),
    static: sortTable(this.staticData),
  };
  tables.res = {};
  for (const k in this.res) {
    tables.res[k] = {};
    Object.assign(tables.res[k], this.res[k]);
    if (!tables.res[k].path.startsWith('http')) {
      if (tables.res[k].type === resTypeEnum.image) {
        tables.res[k].path = tables.res[k].path
          .substring(this.oldPath.length + 8)
          .replace(/\\/g, '/');
      } else if (tables.res[k].type === resTypeEnum.audio) {
        tables.res[k] = {
          path: tables.res[k].path
            .substring(this.oldPath.length + 8)
            .replace(/\\/g, '/'),
          type: resTypeEnum.audio,
        };
      }
    }
  }
  writeFileSync(filePath, JSON.stringify(tables, undefined, 2));
  this.connect('log', { message: `generate file ${filePath}` });
}

module.exports = generateStaticData;
