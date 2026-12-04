const {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
  writeFileSync,
} = require('fs');
const {
  dirname,
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} = require('path');
const vm = require('vm');

const { app } = require('electron');
const getImageSize = require('image-size');
const { parse: parseYaml } = require('yamljs');

const { safeLibs } = require('../../../webpack-plugin/src/safe-libs');
const {
  embeddedTableNames,
  loggerLevelEnum,
  resTypeEnum,
  staticFormatPriority,
  staticFormatRegex,
} = require('@/era/const');
const EraApi = require('@/era/model/era-api');
const EraResource = require('@/era/model/era-resource');
const nameMapping = require('@/era/name-mapping.json');
const parseDataFile = require('@/era/static-file-utils');
const compareVersion = require('@/kojo-loader/src/compare-version');
const parseKojo = require('@/kojo-loader/src/parse-kojo');
const validateKojo = require('@/kojo-loader/src/validate-kojo');
const {
  fuckOffUtf8Bom,
  getEmptyConfigForm,
  getGameVersion,
  replaceStack,
  safeUndefinedCheck,
  safelyGetObjectEntry,
  toLowerCase,
} = require('@/renderer/utils/value-utils');

const toHashPath = (base, file) =>
  `#/${relative(base, file).split(sep).join('/')}`;

// 目标（字面路径）是否位于 root 之内，用于阻止 ../ 越界；不解析软链，以免误伤指向引擎 SDK 的符号链接
const isInsideRoot = (root, target) => {
  const rel = relative(resolve(root), resolve(target));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

// Node 的 require.cache 以真实路径为键：游戏路径含软链时，用字面路径删不掉缓存
const dropModuleCache = (moduleCache, file) => {
  try {
    delete moduleCache[realpathSync(file)];
  } catch (_) {
    // 文件不存在：本来就没有缓存可清
  }
  delete moduleCache[file];
};

[nameMapping.gamebase, nameMapping._replace].forEach((t) =>
  Object.values(t).forEach(
    (p) => toLowerCase(p) !== p && (t[toLowerCase(p)] = p),
  ),
);

function addProxyFunc(eraModule) {
  eraModule.proxyKojo = (kojo) => {
    return new Proxy(kojo, {
      get(t, p) {
        if (p in t) {
          const r = (d = {}) =>
            t[p](
              typeof d === 'object'
                ? Object.entries(d)
                    .filter((e) => typeof e[1] === 'string')
                    .map(([k, v]) => [
                      new RegExp(`%${k}%`, 'g'),
                      (v ?? 'void 0').toString(),
                    ])
                : [],
              d,
            );
          Object.entries(t[p]).forEach(([k, v]) => (r[k] = v));
          return r;
        }
        return async () => eraModule.logger.error('invalid key! ' + p);
      },
      set() {
        eraModule.logger.warn('cannot set properties in .kojo!');
      },
      deleteProperty() {
        eraModule.logger.warn('cannot delete properties in .kojo!');
      },
    });
  };
  eraModule.proxyKojo._s = true;
  eraModule.dispatchButton = (buttonGroup, accelerator, ...args) => {
    const button = buttonGroup[accelerator];
    return typeof button === 'function'
      ? button(...args)
      : eraModule.logger.warn('invalid accelerator: ' + accelerator);
  };
  eraModule.dispatchButton._s = true;
}

/** @this Era */
async function eraStart() {
  function setSdkModule(modules) {
    if (!modules.era) {
      modules.era = Object.values(modules.this._module._cache).find(
        (m) => m.exports.isEra,
      );
      addProxyFunc(modules.era.exports);
    }
  }
  this.ready = false;
  this.game = void 0;
  this.api.resetParams();
  await this.api.clear();
  this.setIcon();
  let current = new Date().getTime();
  if (!existsSync(this.path)) {
    this.api.print(`路径 ${this.path} 不正确！请选择待载入游戏文件夹！`, {
      flush: true,
      isParagraph: true,
    });
    this.configPath(void 0, this.path, true);
    return;
  }
  Object.keys(this._module._cache).forEach((e) => {
    if (e.startsWith(this.oldPath) || this._module._cache[e].exports.isEra) {
      delete this._module._cache[e];
    }
  });

  let staticPath,
    suffix,
    showInfo = true;

  this.config = void 0;
  if (existsSync(join(this.path, './ere.config.json'))) {
    this.config = JSON.parse(
      fuckOffUtf8Bom(
        readFileSync(join(this.path, './ere.config.json'), 'utf-8'),
      ),
    );
  }
  this.staticData = {};
  this.staticData.relationship = { callname: {}, relation: {} };
  this.fieldNames = {};
  this.res = {};
  this.extendedTables = {};
  this.fixedConfig = {};

  const getSuffix = (preferred) => {
    let formatIndex = preferred ? staticFormatPriority.indexOf(preferred) : 0;
    if (formatIndex < 0) {
      formatIndex = 0;
    }
    while (formatIndex < staticFormatPriority.length) {
      staticPath = join(this.path, `./${staticFormatPriority[formatIndex]}`);
      if (existsSync(staticPath) && statSync(staticPath).isDirectory()) {
        break;
      }
      formatIndex++;
    }
    suffix = staticFormatPriority[formatIndex];
  };

  const syncConfig = () => {
    this.resizeWindow();
    this.connect('setConfig', {
      config: this.config,
      fixed: this.fixedConfig,
    });
    Object.entries(this.fixedConfig).forEach(
      /** @param {[string, any]} kv */
      (kv) => {
        if (typeof kv[1] === 'object') {
          Object.entries(kv[1]).forEach((kv1) => {
            (this.config[kv[0]] ||= {})[kv1[0]] = kv1[1];
          });
        } else {
          this.config[kv[0]] = kv[1];
        }
      },
    );
    writeFileSync(
      join(this.path, './ere.config.json'),
      JSON.stringify(this.config, null, 2),
    );
    getSuffix(this.config.system.static);
    this.logger.info(
      `loaded game config in ${-(
        current - (current = new Date().getTime())
      )}ms`,
    );
    this.setProgressBar(0.01);
  };

  const checkShowInfo = () => {
    if (
      safelyGetObjectEntry(
        this.staticData,
        '_replace.briefInformationOnLoading',
      )
    ) {
      this.api.print(
        [
          this.staticData._replace.briefInformationOnLoading,
          this.staticData._replace.briefInformationAfterLoading ? '' : '...',
        ],
        { flush: true },
      );
      showInfo = false;
    }
  };

  if (
    existsSync(join(this.path, './static.json')) &&
    existsSync(join(this.path, './era.bundle.js')) &&
    existsSync(join(this.path, './main.bundle.js'))
  ) {
    this.erePath = this.path;
    this._module.prototype.require = this._require;
    try {
      const tmp = JSON.parse(
        readFileSync(join(this.path, './static.json'), 'utf-8'),
      );
      this.staticData = tmp.static;
      this.fieldNames = tmp.names;
      this.res = tmp.res;
      this.extendedTables = tmp.extend;
      this.config ||= tmp.config || getEmptyConfigForm();
      this.fixedConfig = tmp.fixed || {};
      this.connect('setGameBase', this.staticData.gamebase);
      this.staticData.gamebase.versionName ??= getGameVersion(
        this.staticData.gamebase.version,
      );
      this.setIcon(join(this.path, this.staticData.gamebase.icon || ''));
    } catch (_) {
      this.api.print(
        '静态数据文件 ./static.json 格式不正确! 游戏数据载入失败! ',
        {
          flush: true,
          isParagraph: true,
        },
      );
      return;
    }
    syncConfig();
    checkShowInfo();
    showInfo && this.api.print('Bundle 模式: 开始加载...');
    const self = {};
    global.self = self;
    if (safelyGetObjectEntry(this.config, 'system.resource')) {
      const onResourceInfo = (
          safelyGetObjectEntry(
            this.staticData,
            '_replace.briefInformationOnResources',
          ) || ''
        )
          .split('|')
          .filter((e) => e),
        reportTimes = showInfo ? 100 : onResourceInfo.length,
        resCount = Object.keys(this.res).length,
        delta = reportTimes > 0 ? Math.floor(resCount / reportTimes) : 0;
      let count = 0;
      for (const resKey in this.res) {
        count++;
        if (!this.res[resKey].path.startsWith('http')) {
          this.res[resKey].path =
            (this.res[resKey].type === resTypeEnum.image
              ? 'eeip://'
              : 'emip://') + resolve(this.path, this.res[resKey].path);
        }
        if (delta > 0 && count % delta === 0) {
          if (showInfo) {
            this.api.print(`\n加载资源：${count}/${resCount} ...`, {
              flush: true,
            });
          } else {
            this.api.print([{ isBr: true }, onResourceInfo.shift()], {
              flush: true,
            });
          }
        }
      }
      showInfo && this.api.print(`\n${count} 项资源已加载.`, { flush: true });
    } else {
      this.res = {};
    }
    showInfo &&
      this.api.print('\n静态数据已成功从 ./static.json 加载.', { flush: true });
    this.setProgressBar(0.5);
    try {
      const eraBundle = join(this.path, './era.bundle.js');
      dropModuleCache(this._module._cache, eraBundle);
      eval(`require('${eraBundle.replace(/\\/g, '\\\\')}')`);
      // 注入的 polyfill（core-js）会把 global.self 重定义成指向 globalThis 的 getter，
      // 此时 SDK 实际挂在 global.self 上，读取本地 self 会拿到 undefined
      self._era = (global.self && global.self._era) || self._era;
      global._era = self._era;
      const sdkVersion = safelyGetObjectEntry(self._era, 'version.sdk');
      const engineVersion = app.getVersion();
      if (!sdkVersion || compareVersion(engineVersion, sdkVersion) < 0) {
        this.game = void 0;
        this.api.print(
          `游戏引擎版本过低! 请下载新版本引擎! 游戏SDK版本: ${sdkVersion}, 当前引擎版本: ${engineVersion}`,
          { flush: true, isParagraph: true },
        );
        this.checkEngineVersion();
        return;
      }
      this.apiNames.forEach((f) => {
        self._era[f] = this.api[f].bind(this.api);
        self._era[f]._s = true;
      });
      self._era.logger.debug = this.api.logger.debug.bind(this.api);
      self._era.logger.assert = this.api.logger.assert.bind(this.api);
      self._era.logger.info = this.api.logger.info.bind(this.api);
      self._era.logger.warn = this.api.logger.warn.bind(this.api);
      self._era.logger.error = this.api.logger.error.bind(this);
      self._era.raw = this.api.raw.bind(this.api);
      addProxyFunc(self._era);
      const mainBundle = join(this.path, './main.bundle.js');
      dropModuleCache(this._module._cache, mainBundle);
      eval(`require('${mainBundle.replace(/\\/g, '\\\\')}')`);
      self._era.version.engine = app.getVersion();
      this.erePath = this.oldPath = dirname(
        Object.keys(this._module._cache).find((e) =>
          e.endsWith('main.bundle.js'),
        ),
      );
      showInfo &&
        this.api.print(
          `\n游戏加载成功 ${join(this.path, './main.bundle.js')} .`,
          { flush: true },
        );
      // 与 _era 同理：注入的 polyfill 会把 global.self 指向 globalThis，main.bundle.js 里的
      // self.game 也落在全局上；只读本地 self.game 会拿到 undefined，导致 start() 结尾的
      // restart() 走进 !this.game 分支、误报「路径 … 不正确」
      this.game = (global.self && global.self.game) || self.game;
    } catch (e) {
      this.game = void 0;
      this.error(e.message, e.stack);
      return;
    }
  } else {
    getSuffix(safelyGetObjectEntry(this.config, 'system.static'));
    if (suffix === void 0) {
      this.api.print(
        '静态数据文件夹 (yml / json / csv) 不存在! 游戏数据载入失败! ',
        { flush: true, isParagraph: true },
      );
      this.game = void 0;
      return;
    }
    try {
      this.defaultConfig = JSON.parse(
        fuckOffUtf8Bom(
          readFileSync(join(staticPath, './_config.json'), 'utf-8'),
        ),
      );
    } catch (_) {
      this.defaultConfig = getEmptyConfigForm();
    }
    if (!this.config) {
      this.config = JSON.parse(JSON.stringify(this.defaultConfig));
    }
    this.fixedConfig = {};
    if (existsSync(join(staticPath, './_fixed.json'))) {
      try {
        this.fixedConfig = JSON.parse(
          fuckOffUtf8Bom(
            readFileSync(join(staticPath, './_fixed.json'), 'utf-8'),
          ),
        );
      } catch (e) {
        this.error(e.message, e.stack);
      }
    }
    (this.config.system ||= {}).static = suffix;
    syncConfig();
    (
      safelyGetObjectEntry(this.config, 'system.extendedCharaTables') || []
    ).forEach(
      (e) => (this.extendedTables[e.toLowerCase()] = EraApi.tableType.chara),
    );
    let fileList = {};

    const loadPath = (_path, _suffix) => {
      const l = readdirSync(_path);
      l.forEach((f) => {
        const filePath = join(_path, `./${f}`);
        if (statSync(filePath).isDirectory()) {
          loadPath(filePath, _suffix);
        } else if (
          toLowerCase(extname(filePath)) === `.${_suffix}` &&
          !f.startsWith('_config') &&
          !f.startsWith('_fixed')
        ) {
          fileList[filePath] = toLowerCase(f.replace(/\..*$/, ''));
        }
      });
    };

    loadPath(staticPath, suffix);
    const normalDataList = [],
      charaDataList = [];
    const charaReg = staticFormatRegex[staticFormatPriority.indexOf(suffix)];
    Object.keys(fileList).forEach((_path) => {
      const x = toLowerCase(_path);
      if (
        x.endsWith(`_replace.${suffix}`) &&
        safelyGetObjectEntry(this.config, 'system._replace')
      ) {
        const contentList = parseDataFile(
          fuckOffUtf8Bom(readFileSync(_path, 'utf-8')),
          suffix,
          '_replace',
        );
        this.staticData._replace = {};
        contentList.forEach(
          (a) =>
            (this.staticData._replace[
              nameMapping._replace[toLowerCase(a[0])] || a[0]
            ] = a[1]),
        );
      } else if (charaReg.test(x)) {
        charaDataList.push(_path);
      } else {
        normalDataList.push(_path);
      }
    });

    checkShowInfo();
    showInfo &&
      this.api.print(`加载静态数据 (./${suffix}) ...`, {
        flush: true,
      });

    const generateUniqueKey = (table, originKey, tableName, strKey) => {
      let key = originKey;
      while (table[key]) {
        key++;
      }
      if (originKey !== key) {
        this.log(
          `${tableName}.${suffix} 出现重复变量序号! 变量 ${strKey} 的序号 ${originKey} 已被分配给 ${table[originKey].n}! 序号重置为 ${key}`,
          'from engine',
          loggerLevelEnum.warn,
        );
      }
      return key;
    };

    this.setProgressBar(0.03);
    const resPath = join(this.path, './res');
    const isResDirExists =
      existsSync(resPath) && lstatSync(resPath).isDirectory();
    const phaseProgress = isResDirExists ? 0.32 : 0.48;
    normalDataList.forEach((_path, i) => {
      const k = toLowerCase(fileList[_path]);
      let contentList;
      switch (k) {
        case 'variablesize':
        case 'str':
        case 'strname':
        case 'globals':
        case 'train':
          this.log(`已弃用表名: ${k}!`, 'from engine', loggerLevelEnum.warn);
          break;
        case 'maxbase':
        case 'deltabase':
        case 'juel':
        case 'jewel':
        case 'delta':
        case 'gotjuel':
        case 'gotjewel':
        case 'nowex':
        case 'no':
        case 'static':
        case 'callname':
        case 'love':
        case 'relation':
        case 'code':
        case 'version':
        case 'res':
          this.log(`受保护表名: ${k}!`, 'from engine', loggerLevelEnum.warn);
          break;
        case '_replace':
          break;
        default:
          if (
            ((k.endsWith('name') || k.endsWith('keys')) &&
              this.staticData[k.substring(0, k.length - 4)]) ||
            (k.endsWith('values') &&
              this.staticData[k.substring(0, k.length - 6)]) ||
            (k.endsWith('entries') &&
              this.staticData[k.substring(0, k.length - 7)])
          ) {
            this.log(`受保护表名: ${k}!`, 'from engine', loggerLevelEnum.warn);
            break;
          }
          contentList = parseDataFile(
            fuckOffUtf8Bom(readFileSync(_path, 'utf-8')),
            suffix,
            k,
          );
          switch (k) {
            case '_rename':
            case 'gamebase':
              this.staticData[k] = {};
              contentList.forEach(
                (a) =>
                  (this.staticData[k][
                    nameMapping[k] !== void 0
                      ? nameMapping[k][toLowerCase(a[0])] || toLowerCase(a[0])
                      : toLowerCase(a[0])
                  ] = a[1]),
              );
              break;
            default:
              contentList = contentList.map((a) => {
                a[1] = toLowerCase(a[1]);
                return a;
              });
              switch (k) {
                case 'param':
                case 'palam':
                  this.staticData.juel = {};
                  this.fieldNames.juel = {};
                  contentList.forEach((a) => {
                    let numKey = a[0],
                      strKey = a[1];
                    numKey = generateUniqueKey(
                      this.fieldNames.juel,
                      numKey,
                      k,
                      strKey,
                    );
                    this.staticData.juel[strKey] = numKey;
                    this.fieldNames.juel[numKey] = {
                      n: strKey,
                      k: a[3] ?? `param${numKey}`,
                      t: a[4] ?? 'number',
                    };
                  });
                  break;
                case 'item':
                  this.staticData.item = { name: {}, price: {} };
                  this.fieldNames[k] = {};
                  contentList.forEach((a) => {
                    let numKey = a[0],
                      strKey = a[1],
                      val = a[2];
                    numKey = generateUniqueKey(
                      this.fieldNames[k],
                      numKey,
                      k,
                      strKey,
                    );
                    this.staticData.item.name[strKey] = numKey;
                    this.staticData.item.price[numKey] = val;
                    this.fieldNames[k][numKey] = {
                      n: strKey,
                      k: a[3] ?? `item${numKey}`,
                      t: 'number',
                    };
                  });
                  break;
                default:
                  this.staticData[k] = {};
                  this.fieldNames[k] = {};
                  contentList.forEach((a) => {
                    let numKey = a[0],
                      strKey = a[1];
                    numKey = generateUniqueKey(
                      this.fieldNames[k],
                      numKey,
                      k,
                      strKey,
                    );
                    this.staticData[k][strKey] = numKey;
                    this.fieldNames[k][numKey] = {
                      n: strKey,
                      k: a[3] ?? `${k}${numKey}`,
                      t: a[4] ?? (k === 'cstr' ? 'string' : 'number'),
                    };
                  });
                  if (
                    !embeddedTableNames[k] &&
                    this.extendedTables[k] !== EraApi.tableType.chara
                  ) {
                    this.extendedTables[k] = EraApi.tableType.normal;
                  }
              }
          }
          showInfo && this.api.print(`已加载: ${k}`, { flush: true });
      }
      this.setProgressBar(
        0.15 + (phaseProgress * (i + 1)) / normalDataList.length,
      );
    });
    if (!this.staticData.gamebase) {
      this.api.print(`GameBase.${suffix} 不存在! 游戏数据载入失败! `, {
        flush: true,
        isParagraph: true,
      });
      this.game = void 0;
      return;
    }
    this.connect('setGameBase', this.staticData.gamebase);
    this.staticData.gamebase.versionName ??= getGameVersion(
      this.staticData.gamebase.version,
    );
    this.setIcon(join(this.path, this.staticData.gamebase.icon || ''));
    this.setProgressBar(0.15 + phaseProgress);

    showInfo &&
      this.api.print(`\n加载角色数据 (./${suffix}) ...`, {
        flush: true,
      });
    this.staticData.chara = {};
    charaDataList.forEach((_path, i) => {
      const tmp = {};
      let tableName, valueIndex, value;
      parseDataFile(
        fuckOffUtf8Bom(readFileSync(_path, 'utf-8')),
        suffix,
        'chara',
      ).forEach((a) => {
        a[0] = toLowerCase(a[0]);
        tableName = safeUndefinedCheck(nameMapping.chara[a[0]], a[0]);
        if (
          tableName === 'item' ||
          tableName === 'flag' ||
          tableName === 'global' ||
          this.extendedTables[tableName] === EraApi.tableType.normal
        ) {
          this.log(
            `角色定义中使用了错误的表名 ${tableName} (${a[0]})!`,
            'at ' + replaceStack(_path, this.path, '.', relative),
            loggerLevelEnum.warn,
          );
          return;
        }
        switch (tableName) {
          case 'id':
          case 'name':
          case 'title':
            tmp[tableName] = a[1];
            break;
          case 'callname':
            if (!a[2]) {
              tmp[tableName] = a[1];
              break;
            }
          // eslint-disable-next-line no-fallthrough
          case 'relation':
            this.staticData.relationship[tableName][`${tmp.id}|${a[1]}`] = a[2];
            break;
          default:
            valueIndex = toLowerCase(a[1]);
            value = a[2];
            value ??= tableName === 'cstr' ? '' : 1;
            if (this.staticData[tableName]) {
              valueIndex = safeUndefinedCheck(
                this.staticData[tableName][valueIndex],
                valueIndex,
              );
              (tmp[tableName] ||= {})[valueIndex] = value;
            } else {
              this.error(`角色数据表不存在: ${tableName}!`, 'from engine');
            }
        }
      });
      if (tmp.id !== void 0) {
        if (!this.staticData.chara[tmp.id]) {
          this.staticData.chara[tmp.id] = tmp;
        } else {
          const charaTable = this.staticData.chara[tmp.id];
          Object.keys(tmp).forEach((k) => {
            if (typeof tmp[k] === 'object') {
              if (!charaTable[k]) {
                charaTable[k] = tmp[k];
              } else {
                Object.keys(tmp[k]).forEach((k2) => {
                  charaTable[k][k2] = tmp[k][k2];
                });
              }
            } else {
              charaTable[k] = tmp[k];
            }
          });
        }
      }
      showInfo &&
        this.api.print(`已加载: ${relative(staticPath, _path)}`, {
          flush: true,
        });
      this.setProgressBar(
        0.15 + phaseProgress + (phaseProgress * (i + 1)) / charaDataList.length,
      );
    });
    this.logger.info(
      `loaded ${suffix} files in ${-(current - (current = new Date().getTime()))}ms`,
    );
    this.setProgressBar(0.15 + phaseProgress * 2);
    if (isResDirExists) {
      if (safelyGetObjectEntry(this.config, 'system.resource')) {
        fileList = {};
        loadPath(resPath, 'csv');
        showInfo &&
          this.api.print('\n加载资源 (./res) ...', {
            flush: true,
          });
        Object.keys(fileList).forEach((_path, i) => {
          const parent = dirname(_path);
          let count = 0;
          parseDataFile(
            fuckOffUtf8Bom(readFileSync(_path, 'utf-8')),
            'csv',
            'res',
          ).forEach((a, i) => {
            if (a[0] && a[1]) {
              const key = toLowerCase(a[0]);
              if (this.res[key]) {
                this.log(
                  `${_path} 第 ${i + 1} 行注册名 ${key} 重复！`,
                  'from engine',
                  loggerLevelEnum.warn,
                );
              } else {
                try {
                  let temp = (this.res[key] = new EraResource(
                    a[1],
                    a[2],
                    a[3],
                    a[4],
                    a[5],
                    a[6],
                    a[7],
                  ));
                  temp.generateUrl(parent);
                  if (!temp.width && temp.type === resTypeEnum.image) {
                    temp = getImageSize(temp.path.substring(7));
                    this.res[key].width = temp.width;
                    this.res[key].height = temp.height;
                  }
                } catch (e) {
                  this.logger.error(e.message, e.stack);
                  delete this.res[key];
                }
                if (this.res[key]) {
                  count++;
                }
              }
            }
          });
          showInfo &&
            this.api.print(
              `已加载: ${count} 项资源 (${relative(resPath, _path)})`,
              { flush: true },
            );
          this.setProgressBar(
            0.15 +
              phaseProgress * 2 +
              (phaseProgress * (i + 1)) / charaDataList.length,
          );
        });
        this.logger.info(
          `loaded resources in ${-(
            current - (current = new Date().getTime())
          )}ms`,
        );
      } else {
        showInfo && this.api.print('\n加载资源...资源已禁用', { flush: true });
      }
    } else {
      showInfo &&
        this.api.print('\n加载资源...不存在可用的资源', { flush: true });
    }
    this.setProgressBar(0.99);
    try {
      showInfo &&
        this.api.print('\n加载程序集 (./ere) ...', {
          flush: true,
        });
      const cacheDict = {};
      if (
        !existsSync(this.erePath) ||
        !lstatSync(this.erePath).isDirectory() ||
        !existsSync(join(this.erePath, 'main.js'))
      ) {
        this.api.print('没有合法的ERE入口文件 (ere/main.js)! 游戏载入失败!', {
          flush: true,
          isParagraph: true,
        });
        this.game = void 0;
        return;
      }
      const _this = this;
      const modules = { this: _this, era: void 0 };
      this._module.prototype.require = function (path) {
        let dir = path;
        const cacheFlag = cacheDict[path];
        switch (cacheFlag) {
          case 1:
            _this.logger.warn('circular! requiring ' + path);
            _this.log.call(
              _this,
              `环形依赖: ${path}!`,
              replaceStack(
                new Error().stack.split('\n')[3].replace(/^\s+/, ''),
                _this.erePath,
                '#',
                relative,
              ),
              loggerLevelEnum.warn,
            );
            break;
          case void 0:
            _this.logger.debug('requiring ' + path);
            cacheDict[path] = 1;
        }
        // 仅允许白名单内的内置库；用 hasOwnProperty 避免 Object.prototype 上的键被误判为白名单
        if (Object.prototype.hasOwnProperty.call(safeLibs, path)) {
          return _this._require.call(this, path);
        }
        if (path[0] === '.') {
          dir = resolve((this && this.path) || _this.path, path);
        } else if (path[0] === '#') {
          dir = resolve(_this.erePath, '.' + path.substring(1));
        } else {
          _this.error.call(
            _this,
            `游戏在试图加载内置库: ${path}! 请确认游戏来自安全的来源或了解游戏的行为!`,
            replaceStack(
              new Error().stack.split('\n')[3].replace(/^\s+/, ''),
              _this.erePath,
              '#',
              relative,
            ),
          );
          return {};
        }
        // 解析出 Node 实际加载的文件（省略后缀 / index / package main 等），只用于下面的后缀白名单判定；
        // 越界判定用的是 dir（见 isInsideRoot 的注释：不解析软链，以免误伤指向引擎 SDK 的符号链接）
        let file = dir;
        if (extname(dir) !== '.kojo') {
          try {
            file = _this._module._resolveFilename(
              dir,
              this instanceof _this._module ? this : void 0,
              false,
            );
          } catch (_) {
            file = dir;
          }
        }
        if (!isInsideRoot(_this.path, dir)) {
          _this.error.call(
            _this,
            `游戏在试图访问游戏目录外的文件: ${path}! 已阻止`,
            replaceStack(
              new Error().stack.split('\n')[3].replace(/^\s+/, ''),
              _this.erePath,
              '#',
              relative,
            ),
          );
          return {};
        }
        let ret = {};
        try {
          if (extname(dir) === '.kojo') {
            const absolute = resolve(dir);
            if (_this._module._cache[absolute]) {
              return _this._module._cache[absolute].exports;
            }
            setSdkModule(modules);
            if (modules.era) {
              let yaml = void 0,
                source = void 0;
              try {
                source = readFileSync(dir, 'utf-8');
                yaml = parseYaml(source);
              } catch (e) {
                _this.error.call(
                  _this,
                  `[.kojo 解析失败] ${e.message} (#${dir.substring(_this.path.length + 4)})${e.parsedLine !== void 0 ? `\n第 ${e.parsedLine} 行: ${e.snippet}` : ''}`,
                  'from engine',
                );
              }
              if (yaml) {
                validateKojo(
                  yaml,
                  source,
                  toHashPath(_this.erePath, dir),
                  (message) => _this.error.call(_this, message, 'from engine'),
                );
                const code = `(function(exports,require,module,__filename,__dirname){const era=require(${JSON.stringify(modules.era.id)});${parseKojo(yaml)}});`;
                const compiledCode = vm.runInThisContext(code, {
                  displayErrors: true,
                  filename: path,
                  lineOffset: 0,
                });
                const module = new _this._module(absolute, this);
                // .kojo 体内只放行 SDK 模块，其余仍走受守卫的 require
                const requireForKojo = (request) =>
                  request === modules.era.id
                    ? _this._require.call(module, request)
                    : _this._module.prototype.require.call(module, request);
                compiledCode.call(
                  module.exports,
                  module.exports,
                  requireForKojo,
                  module,
                  path,
                  dirname(path),
                );
                _this._module._cache[absolute] = module;
                ret = module.exports;
              }
            }
          } else if (extname(file) === '.js' || extname(file) === '.json') {
            ret = _this._require.call(this, file);
          } else {
            _this.error.call(
              _this,
              `游戏在试图加载不允许的文件类型: ${path}! 已阻止`,
              'from engine',
            );
          }
        } finally {
          if (cacheDict[path] === 1) {
            cacheDict[path] = 2;
          }
        }
        return ret;
      };
      const context = vm.createContext({
        main: void 0,
        require: this._module.prototype.require,
      });
      vm.runInContext("main = require('#/main')", context);
      setSdkModule(modules);
      const eraModule = modules.era;
      this.oldPath = dirname(
        dirname(
          Object.keys(this._module._cache).find(
            (x) => x.endsWith('ere/main.js') || x.endsWith('ere\\main.js'),
          ),
        ),
      );
      this.erePath = join(this.oldPath, 'ere');
      if (eraModule) {
        const sdkVersion = safelyGetObjectEntry(
          eraModule.exports,
          'version.sdk',
        );
        const engineVersion = app.getVersion();
        if (!sdkVersion || compareVersion(engineVersion, sdkVersion) < 0) {
          this.game = void 0;
          this.api.print(
            `游戏引擎版本过低! 请下载新版本引擎! 游戏SDK版本: ${sdkVersion}, 当前引擎版本: ${engineVersion}`,
            {
              flush: true,
              isParagraph: true,
            },
          );
          this.checkEngineVersion();
          return;
        }
        this.apiNames.forEach((f) => {
          if (!eraModule.exports[f]) {
            this.log(
              `API ${f} 不存在! 请检查 SDK 版本!`,
              'from engine',
              loggerLevelEnum.warn,
            );
          }
          eraModule.exports[f] = this.api[f].bind(this.api);
          eraModule.exports[f]._s = true;
        });
        eraModule.exports.logger.debug = this.api.logger.debug.bind(this.api);
        eraModule.exports.logger.assert = this.api.logger.assert.bind(this.api);
        eraModule.exports.logger.info = this.api.logger.info.bind(this.api);
        eraModule.exports.logger.warn = this.api.logger.warn.bind(this.api);
        eraModule.exports.logger.error = this.api.logger.error.bind(this);
        eraModule.exports.raw = this.api.raw.bind(this.api);
        eraModule.exports.version.engine = app.getVersion();
      } else {
        this.game = void 0;
        this.api.print(`游戏没有引入正确的 ere sdk (era-electron.js)!`, {
          flush: true,
        });
        return;
      }
      this.game = context.main;
    } catch (e) {
      this.game = void 0;
      this.error(e.message, e.stack);
      return;
    }
  }
  this.staticData.global ??= {};
  this.logger.info(
    `loaded ere from ${this.oldPath} in ${new Date().getTime() - current}ms`,
  );
  this.log(
    `游戏加载成功 (${this.oldPath}): ${new Date().getTime() - current}ms`,
  );
  this.setProgressBar(1.0);
  this.connect('prepare');
  if (showInfo) {
    this.api.print(
      `\n游戏【${this.staticData.gamebase.title} v${this.staticData.gamebase.versionName} @ ${this.staticData.gamebase.gameCode}】加载成功!`,
    );
  } else if (
    safelyGetObjectEntry(
      this.staticData,
      '_replace.briefInformationAfterLoading',
    )
  ) {
    this.api.print([
      { isBr: true },
      this.staticData._replace.briefInformationAfterLoading,
    ]);
  } else {
    this.api.replaceText([
      this.staticData._replace.briefInformationOnLoading,
      '.',
    ]);
  }
  await this.api.waitAnyKey();
  if (this.isDev) {
    this.logStatic();
  }
  this.setProgressBar(-1);
  this.ready = true;
  await this.restart();
}

module.exports = eraStart;
module.exports.addProxyFunc = addProxyFunc;
module.exports.dropModuleCache = dropModuleCache;
module.exports.isInsideRoot = isInsideRoot;
module.exports.toHashPath = toHashPath;
