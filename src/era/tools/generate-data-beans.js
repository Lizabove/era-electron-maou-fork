const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('fs');
const { join } = require('path');

const EraApi = require('@/era/model/era-api');
const { safelyGetObjectEntry } = require('@/renderer/utils/value-utils');

const rawDataTableNames = {
  gotjewel: 'gotjuel',
  jewel: 'juel',
  param: 'palam',
};

function makeDirWhenNonexistent(path) {
  if (!existsSync(path)) {
    mkdirSync(path);
  }
}

function writeBeanFile(fileName, content) {
  const generated = `// GENERATED START\n${content}// GENERATED END`;
  let replaceFlag = true;
  if (existsSync(fileName)) {
    const origin = readFileSync(fileName, 'utf-8').split('\n');
    const start = origin.findIndex((e) => e.startsWith('// GENERATED START'));
    const end = origin.findIndex((e) => e.startsWith('// GENERATED END'));
    if (start !== -1 && end !== -1) {
      replaceFlag = false;
      origin.splice(start, end - start + 1, generated);
      writeFileSync(fileName, origin.join('\n'));
    }
  }
  if (replaceFlag) {
    writeFileSync(fileName, generated);
  }
}

/** @this Era */
function generateDataBeans() {
  const extendedCharaTables = Object.keys(this.extendedTables).filter(
    (e) => this.extendedTables[e] === EraApi.tableType.chara,
  );
  const utilsPath = join(this.oldPath, './ere/era-utils');
  makeDirWhenNonexistent(utilsPath);
  makeDirWhenNonexistent(join(utilsPath, './chara'));
  makeDirWhenNonexistent(join(utilsPath, './names'));
  const flagTables = [],
    charaTables = [],
    nameTables = [],
    generatedFiles = [];
  let itemTable;
  Object.keys(this.fieldNames).forEach((e) => {
    switch (e) {
      case 'flag':
      case 'global':
      case 'tflag':
        flagTables.push(e);
        nameTables.push(e);
        break;
      case 'abl':
      case 'cflag':
      case 'cstr':
      case 'equip':
      case 'exp':
      case 'mark':
      case 'stain':
      case 'talent':
      case 'tcvar':
      case 'tequip':
      case 'source':
        charaTables.push(e);
        nameTables.push(e);
        break;
      case 'base':
        charaTables.push(
          ...['base', 'maxbase', 'deltabase'].map((e) => [
            e,
            this.fieldNames.base,
          ]),
        );
        nameTables.push(e);
        break;
      case 'train':
        break;
      case 'item':
        itemTable = e;
        nameTables.push(e);
        break;
      case 'ex':
        charaTables.push(
          ...['ex', 'nowex'].map((e) => [e, this.fieldNames.ex]),
        );
        nameTables.push(e);
        break;
      case 'juel':
        charaTables.push(
          ...['param', 'delta', 'jewel', 'gotjewel'].map((e) => [
            e,
            this.fieldNames.juel,
          ]),
        );
        nameTables.push(['param', this.fieldNames.juel]);
        break;
      default:
        (extendedCharaTables.indexOf(e) !== -1 ? charaTables : flagTables).push(
          e,
        );
        nameTables.push(e);
    }
  });
  flagTables.forEach((table) => {
    const fields = this.fieldNames[table],
      fileName = join(utilsPath, `./era-${table}.js`);
    const rawField = table === 'global' ? 'global' : `data['${table}']`;
    writeBeanFile(
      fileName,
      `const era = require('#/era-electron');

/**
 * @param {number|string} param
 * @returns {number}
 */
function get(param) {
  return era.get(\`${table}:\${param}\`) || 0;
}

const era_${table} = {
${Object.entries(fields)
  .map(([id, { n, k, t }]) => {
    const varName = JSON.stringify(k),
      varType = t || 'number';
    return `  /**
   * ${n}
   * @returns {${varType}}
   */
  get ${varName}() {
    return era['raw']().${rawField}[${id}];
  },
  /**
   * ${n}
   * @param {${varType}} v
   */
  set ${varName}(v) {
    era['raw']().${rawField}[${id}] = v;
  },`;
  })
  .join('\n')}
  get,
  /**
   * @param {number|string} param
   * @param {number} val
   * @returns {number}
   */
  set(param, val) {
    return era.set(\`${table}:\${param}\`, val);
  },
  /**
   * @param {number|string} param
   * @param {number} val
   * @returns {number}
   */
  add(param, val) {
    return era.set(\`${table}:\${param}\`, get(param) + val);
  },
};

module.exports = era_${table.toLowerCase()};\n`,
    );
    generatedFiles.push(fileName);
  });

  charaTables.forEach((_table) => {
    const { fields, table } = Array.isArray(_table)
      ? { fields: _table[1], table: _table[0] }
      : { fields: this.fieldNames[_table], table: _table };
    const dataTable = rawDataTableNames[table] ?? table;
    const className = `Era${table[0].toUpperCase()}${table.substring(1)}`,
      fileName = join(utilsPath, `./chara/era-${table}.js`);
    let generateSetter;
    let rawFunc;
    let rawGet;
    if (table === 'cstr') {
      rawFunc = `  /**
   * @param {number|string} param
   * @returns {string}
   */
  get(param) {
    return era.get(\`${table}:$\{this.id}:\${param}\`) || '';
  }
  /**
   * @param {number|string} param
   * @param {string} val
   * @returns {string}
   */
  set(param, val) {
    return era.set(\`${table}:$\{this.id}:\${param}\`, val);
  }`;
      rawGet = '';
    } else {
      rawFunc = `  get = get;
  /**
   * @param {number|string} param
   * @param {number} val
   * @returns {number}
   */
  set(param, val) {
    return era.set(\`${table}:$\{this.id}:\${param}\`, val);
  }
  /**
   * @param {number|string} param
   * @param {number} val
   * @returns {number}
   */
  add(param, val) {
    return era.add(\`${table}:$\{this.id}:\${param}\`, get(param) + val);
  }`;
      rawGet = `/**
 * @param {number|string} param
 * @returns {number}
 */
function get(param) {
  return era.get(\`${table}:$\{this.id}:\${param}\`) || 0;
}`;
    }
    if (table === 'base') {
      rawGet += `\n/**
 * @param {number|string} id
 * @param {number} v
 */
function setBase(id, v) {
  const maxbase = era['raw']().data['maxbase'][this.id][id];
  if (maxbase > 0) {
    if (v < 0) {
      v = 0;
    } else if (v > maxbase) {
      v = maxbase;
    }
  }
  era['raw']().data['base'][this.id][id] = v;
}`;
      generateSetter = (id) => `setBase.call(this, ${id}, v);`;
    } else {
      generateSetter = (id) =>
        `era['raw']().data['${dataTable}'][this.id][${id}] = v;`;
    }
    writeBeanFile(
      fileName,
      `const era = require('#/era-electron');

${rawGet}

class ${className} {
${Object.entries(fields)
  .map(([id, { n, k, t }]) => {
    const varName = JSON.stringify(k),
      varType = t || (table === 'cstr' ? 'string' : 'number');
    return `  /**
   * ${n}
   * @returns {${varType}}
   */
  get ${varName}() {
    return era['raw']().data['${dataTable}'][this.id][${id}];
  }
  /**
   * ${n}
   * @param {${varType}} v
   */
  set ${varName}(v) {
    ${generateSetter(id)}
  }`;
  })
  .join('\n')}
${rawFunc}

  /** @type {number} chara_id */
  constructor(chara_id) {
    this.id = chara_id;
  }
}

module.exports = ${className};\n`,
    );
    generatedFiles.push(fileName);
  });

  if (itemTable !== undefined) {
    const fields = this.fieldNames[itemTable],
      objName = 'era_item',
      fileName = join(utilsPath, './era-item.js'),
      item_variable_names = {};
    Object.entries(fields).forEach((e) => (item_variable_names[e[0]] = e[1].k));
    writeBeanFile(
      fileName,
      `const era = require('#/era-electron');

const item_variable_names = {
${Object.entries(item_variable_names)
  .map((e) => `  ${e[0]}: "${e[1]}",`)
  .join('\n')}
};

const ${objName} = {
${Object.entries(fields)
  .map(
    ([id, { n, k }]) => `  /** ${n} */
  ${JSON.stringify(k)}: {
    /**
     * 持有数
     * @returns {number}
     */
    get count() {
      return era['raw']().data['item']['hold'][${id}];
    },
    /**
     * 持有数
     * @param {number} v
     */
    set count(v) {
      era['raw']().data['item']['hold'][${id}] = v;
    },
    /**
     * 售价
     * @returns {number}
     */
    get price() {
      return era['raw']().data['item']['price'][${id}];
    },
    /**
     * 售价
     * @param {number} v
     */
    set price(v) {
      era['raw']().data['item']['price'][${id}] = v;
    },
    /**
     * 在售数
     * @returns {number}
     */
    get sales() {
      return era['raw']().data['item']['sales'][${id}];
    },
    /**
     * 在售数
     * @param {number} v
     */
    set sales(v) {
      era['raw']().data['item']['sales'][${id}] = v;
    },
  },`,
  )
  .join('\n')}
  /**
   * 之前购买的道具序号
   * @returns {number}
   */
  get bought() {
    return era['raw']().data['item']['bought'];
  },
  /**
   * 之前购买的道具序号
   * @param {number} v
   */
  set bought(v) {
    era['raw']().data['item']['bought'] = v;
  },
  /**
   * 之前购买的道具名
   * @returns {string}
   */
  get bought_name() {
    return era.get('itemname:bought');
  },
  /**
   * 在售卖中的道具对应的变量名数组
   * @returns {string[]}
   */
  get sales() {
    return era
      .get('itemkeys')
      .filter((iid) => era['raw']().data['item']['sales'][iid] > 0)
      .map((iid) => item_variable_names[iid]);
  },
  /**
   * 持有的道具对应的变量名数组
   * @type {string[]}
   */
  get hold() {
    return era
      .get('itemkeys')
      .filter((iid) => era['raw']().data['item']['hold'][iid] > 0)
      .map((iid) => item_variable_names[iid]);
  },
  clear_sales() {
    era.get('itemkeys').forEach((iid) => era['raw']().data['item']['sales'][iid] = 0);
  },
};

module.exports = ${objName};\n`,
    );
    generatedFiles.push(fileName);
  }

  const charaClasses = charaTables
    .map((e) => (Array.isArray(e) ? e[0] : e))
    .map((e) => [e, `Era${e[0].toUpperCase()}${e.substring(1)}`]);
  let fileName = join(utilsPath, './era-chara.js');
  writeBeanFile(
    fileName,
    `const era = require('#/era-electron');

${charaClasses
  .sort((a, b) => (a > b ? 1 : -1))
  .map((e) => `const ${e[1]} = require('./chara/era-${e[0]}.js');`)
  .join('\n')}

class EraChara {
  /**
   * 缓存
   * @type {Record<string,EraChara>}
   */
  static #cache = {};

  /**
   * 获取角色的对象
   * @param {number} id 角色的ID
   * @returns {EraChara}
   */
  static get(id) {
    if (!EraChara.#cache[id]) {
      EraChara.#cache[id] = new EraChara(id);
    }
    return EraChara.#cache[id];
  }

  /**
   * 返回所有角色的 ID 数组
   * @retuns {number}
   */
  static get all() {
    return era.getAllCharacters();
  }

  /**
   * 返回已添加角色的 ID 数组
   * @retuns {number}
   */
  static get added() {
    return era.getAddedCharacters();
  }

  /**
   * 该角色的编号
   * @type {number}
   */
  id;

  /**
   * 该角色的真名
   * @returns {string}
   */
  get name() {
    return era.get(\`callname:\${this.id}:-1\`);
  }

  /**
   * 该角色的真名
   * @param {string} v
   */
  set name(v) {
    era.set(\`callname:\${this.id}:-1\`, v);
  }

  /**
   * 旁白与其他角色对该角色的默认称呼
   * @returns {string}
   */
  get callname() {
    return era.get(\`callname:\${this.id}:-2\`);
  }

  /**
   * 旁白与其他角色对该角色的默认称呼
   * @param {string} v
   */
  set callname(v) {
    era.set(\`callname:\${this.id}:-2\`, v);
  }

  /**
   * 对主角的爱慕
   * @returns {number}
   */
  get love() {
    return era.get(\`love:\${this.id}\`);
  }

  /**
   * 对主角的爱慕
   * @param {number} v
   */
  set love(v) {
    era.set(\`love:\${this.id}\`, v);
  }

  /**
   * 角色的称号，定义在静态数据文件中，只读
   * @returns {string|undefined}
   */
  get title() {
    return era.get(\`static:\${this.id}:title\`);
  }

  /**
   * 获取对其他角色的称呼
   * @param {number|string} chara_id 要获取称呼的目标角色
   * @returns {string}
   */
  callname_to(chara_id) {
    return era.get(\`callname:\${this.id}:\${chara_id}\`);
  }

  /**
   * 设置对其他角色的称呼
   * @param {number|string} chara_id 要设置称呼的目标角色
   * @param {string} callname 对目标角色的新称呼
   * @returns {string}
   */
  set_callname_to(chara_id, callname) {
    return era.set(\`callname:\${this.id}:\${chara_id}\`, callname);
  }

  /**
   * 获取对其他所有角色的称呼
   * @returns {Record<string, string>} 结果Record，键是其他角色ID，值是对该角色的称呼
   */
  get_all_callnames() {
    return era.get(\`callname:\${this.id}\`);
  }

  /**
   * 获取对其他角色的好感/信赖
   * @param {number|string} chara_id 要获取好感/信赖的目标角色
   * @returns {number}
   */
  relation_to(chara_id) {
    return era.get(\`relation:\${this.id}:\${chara_id}\`);
  }

  /**
   * 设置对其他角色的好感/信赖
   * @param {number|string} chara_id 要设置好感/信赖的目标角色
   * @param {number} relation 对目标角色的新好感/信赖
   * @returns {number}
   */
  set_relation_to(chara_id, relation) {
    return era.set(\`relation:\${this.id}:\${chara_id}\`, relation);
  }

  /**
   * 获取对其他所有角色的好感/信赖
   * @returns {Record<string, number>} 结果Record，键是其他角色ID，值是对该角色的好感/信赖
   */
  get_all_relations() {
    return era.get(\`relation:\${this.id}\`);
  }

${charaClasses
  .map(
    (e) => `  /** @type {${e[1]}} */
  ${e[0]};`,
  )
  .join('\n')}

  /** @type {number} chara_id */
  constructor(chara_id) {
    this.id = chara_id;
${charaClasses.map((e) => `    this.${e[0]} = new ${e[1]}(chara_id);`).join('\n')}
  }
}

module.exports = EraChara;\n`,
  );
  generatedFiles.push(fileName);

  fileName = join(utilsPath, './era-info.js');
  writeBeanFile(
    fileName,
    `const era = require('#/era-electron');

/**
 * @typedef GameBase
 * @property {string} title 游戏标题
 * @property {string} author 游戏作者
 * @property {string} info 游戏信息
 * @property {string} year 发布时间
 * @property {number} gameCode 游戏标识
 * @property {number} version 游戏版本号
 * @property {string} [versionName] 自定义游戏版本号
 * @property {number} allowVersion 最低支持版本
 * @property {number} [defaultChara] 默认角色编号
 * @property {string} [site] 发布页网址
 * @property {string} [icon] 游戏图标
 * @property {string} [versionCheck] 版本检查网址
 * @property {string} [baseZip] 程序更新网址
 */

const era_info = {
  /**
   * 游戏的基本数据
   * @returns {GameBase}
   */
  get gamebase() {
    return era.get('gamebase');
  },
  /**
   * 当前游戏存档的版本号
   * @returns {number}
   */
  get version() {
    return era.get('version');
  },
  /**
   * 游戏存档栏位的备注（存档名）<br>
   * 开发套件只支持到游戏设置中的存档数量，栏位号超出存档数量的存档备注请使用 era.get 和 era.set
   * @type {Record<string,string>}
   */
  saves: {
${new Array((safelyGetObjectEntry(this.config, 'system.saveFiles') || 10) + 1)
  .fill(0)
  .map(
    (_, i) => `    /**
     * 存档${i}
     * @returns {string}
     */
    get ${i}() {
      return era['raw']().global['saves'][${i}];
    },
    /**
     * 存档${i}
     * @param {string} v
     */
    set ${i}(v) {
      era['raw']().global['saves'][${i}] = v;
    },`,
  )
  .join('\n')}
  },
};

module.exports = era_info;\n`,
  );
  generatedFiles.push(fileName);

  nameTables.forEach((_table) => {
    const { fields, table } = Array.isArray(_table)
      ? { fields: _table[1], table: _table[0] }
      : { fields: this.fieldNames[_table], table: _table };
    const objName = `era${table[0].toUpperCase()}${table.substring(1)}`,
      fileName = join(utilsPath, `./names/era-${table}-names.js`);

    writeBeanFile(
      fileName,
      `const ${objName}Enum = {
${Object.entries(fields)
  .map((e) => `  ${JSON.stringify(e[1].k)}: ${e[0]},`)
  .join('\n')}
};

const ${objName}Names = {
${Object.entries(fields)
  .map((e) => `  ${JSON.stringify(e[1].k)}: ${JSON.stringify(e[1].n)},`)
  .join('\n')}
};

module.exports = { ${objName}Enum, ${objName}Names };\n`,
    );
    generatedFiles.push(fileName);
  });
  const message = {};
  message['已生成文件列表'] = generatedFiles;
  this.connect('log', { message });
}

module.exports = generateDataBeans;
