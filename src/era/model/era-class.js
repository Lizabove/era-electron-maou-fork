const { writeFileSync } = require('fs');
const { join, relative, resolve } = require('path');

const { loggerLevelEnum } = require('@/era/const');
const EraApi = require('@/era/model/era-api');
const eraStart = require('@/era/model/era-start');
const {
  getGameVersion,
  simplifiedFullStack,
  simplifiedStack,
} = require('@/renderer/utils/value-utils');

class Era {
  /** @type {EraConfig} */
  config = {};
  /** @type {EraData} */
  data = {};
  /** @type {EraConfig} */
  defaultConfig = {};
  /** @type {Record<string,1|2>} */
  extendedTables = {};
  fieldNames = {};
  /** @type {EraConfig} */
  fixedConfig = {};
  /** @type {EraGlobal} */
  global = {};
  /** @type {EraStatic} */
  staticData = {};
  /** @type {Record<string,EraResource>} */
  res = {};
  /** @type {string} */
  path;
  /** @type {string} */
  oldPath = 'old-path';
  /** @type {string} */
  erePath;

  /**
   * @param {string} path
   * @param {function} connect
   * @param {function} listen
   * @param {function} cleanListener
   * @param {function} configPath
   * @param {function} resizeWindow
   * @param {function} setIcon
   * @param {function} setProgressBar
   * @param {function} checkEngineVersion
   * @param {function} quit
   * @param {{debug:function,error:function,info:function,warn:function,level:string}} logger
   * @param {boolean} isDev
   */
  constructor(
    path,
    connect,
    listen,
    cleanListener,
    configPath,
    resizeWindow,
    setIcon,
    setProgressBar,
    checkEngineVersion,
    quit,
    logger,
    isDev,
  ) {
    this.setPath(resolve(path));
    this.api = new EraApi(this);
    this.connect = connect;
    this.listen = listen;
    this.cleanListener = cleanListener;
    this.configPath = configPath;
    this.resizeWindow = resizeWindow;
    this.setIcon = setIcon;
    this.setProgressBar = setProgressBar;
    this.checkEngineVersion = checkEngineVersion;
    this.quit = quit;
    this.logger = logger;
    this.apiNames = Object.getOwnPropertyNames(Object.getPrototypeOf(this.api))
      .filter((f) => f !== 'constructor')
      .sort();
    if ((this.isDev = isDev)) {
      this.api.debug = true;
      logger.debug(this.apiNames);
    }
    this._module = require('module');
    this._require = this._module.prototype.require;
    const _era = this;
    const _load = this._module.prototype.constructor['_load'];
    this._module.prototype.constructor._load = function (path, _this) {
      const caller = new Error().stack.split('\n')[2].replace(/^\s+/, '');
      if (caller.startsWith('at Module.require (node')) {
        return _load(path, _this);
      }
      _era.error('请不要直接访问 module.constructor._load！');
      return {};
    };
    console.lDebug = console.debug;
    console.debug = (...args) => {
      if (this.api.debug) {
        this.log(
          args.length === 1 ? args[0] : args.join(' '),
          simplifiedStack(this.erePath, relative),
          loggerLevelEnum.debug,
        );
      }
    };
    console.lInfo = console.log;
    console.log = (...args) =>
      this.log(
        args.length === 1 ? args[0] : args.join(' '),
        simplifiedStack(this.erePath, relative),
      );
    console.lWarn = console.warn;
    console.warn = (...args) => {
      const stack = new Error().stack.split('\n');
      stack.splice(1, 1);
      this.log(
        args.length === 1 ? args[0] : args.join(' '),
        simplifiedFullStack(this.erePath, stack.join('\n'), relative),
        loggerLevelEnum.warn,
      );
    };
    console.lErr = console.error;
    console.error = (...args) => {
      const stack = new Error().stack.split('\n');
      stack.splice(1, 1);
      this.error(
        args.length === 1 ? args[0] : args.join(' '),
        stack.join('\n'),
      );
    };
  }

  error(msg, stack) {
    stack = simplifiedFullStack(this.erePath, stack, relative);
    this.logger.error(msg, stack);
    this.connect('error', {
      level: loggerLevelEnum.error,
      message: msg,
      stack,
    });
  }

  /**
   * @param msg
   * @param {string} [stack]
   * @param {number} [level]
   */
  log(msg, stack, level = loggerLevelEnum.info) {
    if (level === loggerLevelEnum.warn) {
      this.logger.warn(msg, stack);
    }
    this.connect('log', { level, message: msg, stack });
  }

  logCache() {
    const cache = Object.keys(this._module._cache)
      .filter((e) => e.startsWith(this.oldPath))
      .map((e) => '#' + e.substring(this.oldPath.length + 4));
    if (cache.length > 0) {
      cache.forEach((e) => {
        this.logger.info('cache file: ' + e);
      });
      const info = {};
      info['已读取文件列表'] = cache;
      this.log(info);
    } else {
      this.logger.info('cache: none');
      this.log('cache: none');
    }
  }

  logData() {
    this.log({ data: this.data, global: this.global });
  }

  logStatic() {
    this.log({
      names: this.fieldNames,
      resources: this.res,
      static: this.staticData,
    });
  }

  reloadFiles(_path) {
    Object.keys(this._module._cache)
      .filter((e) => e.startsWith(_path))
      .forEach((e) => delete this._module._cache[e]);
  }

  async restart() {
    if (!this.game) {
      this.api.print('还没有载入游戏，无法重启！请先选择游戏文件夹。', {
        flush: true,
        isParagraph: true,
      });
      return;
    }
    this.api.resetParams();
    this.api.resetData();
    await this.api.loadGlobal();
    this.configPath(
      `${
        this.staticData.gamebase.title
          ? this.staticData.gamebase.title.length > 18
            ? `${this.staticData.gamebase.title.substring(0, 15)}...`
            : this.staticData.gamebase.title
          : ''
      } v${this.staticData.gamebase.versionName ?? getGameVersion(this.staticData.gamebase.version)}`,
      this.oldPath,
      false,
      this.staticData.gamebase,
    );
    this.api
      .clear()
      .then(this.game)
      .catch((e) => {
        if (e.message !== 'quit') {
          this.error(e.message, e.stack);
        }
      })
      .then(() => this.api.print([], { flush: true }));
  }

  saveConfig() {
    writeFileSync(
      join(this.path, './ere.config.json'),
      JSON.stringify(this.config, undefined, 2),
    );
  }

  setPath(path) {
    this.path = path;
    this.erePath = join(this.path, 'ere');
  }

  async start() {
    await eraStart.call(this);
  }
}

module.exports = Era;
