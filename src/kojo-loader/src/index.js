const { readFileSync } = require('fs');

const { parse: parseYaml } = require('yamljs');

const compareVersion = require('./compare-version');
const parseKojo = require('./parse-kojo');
const validateKojo = require('./validate-kojo');

// 本次改动随引擎发布的 SDK 版本，构建时要求工程的 version.sdk 不低于此值
const MIN_SDK = '4.8.5';

module.exports = function loadKojo(source) {
  const sdkPath = (this.query || {}).sdkPath || '#/era-electron';
  const callback = this.async();
  // 显示路径跟随 webpack 风格：相对 compiler context（如 ./i18n/...）
  const displayPath = (p) =>
    this.utils && this.utils.contextify && this.rootContext
      ? this.utils.contextify(this.rootContext, p)
      : p;
  let output;
  try {
    const yaml = parseYaml(source);
    validateKojo(
      yaml,
      source,
      displayPath(this.resourcePath || this.context),
      (message) => console.warn('[kojo-loader] ' + message),
    );
    output = `const era=require(${JSON.stringify(sdkPath)});${parseKojo(yaml)}`;
  } catch (e) {
    return callback(e);
  }
  this.resolve(this.context, sdkPath, (err, sdkFile) => {
    if (err) {
      console.warn(
        `[kojo-loader] 无法解析 SDK 路径 ${sdkPath}: ${err.message}`,
      );
      return callback(null, output);
    }
    this.addDependency(sdkFile);
    const displaySdk = displayPath(sdkFile);
    let sdkVersion;
    try {
      sdkVersion = /version\s*:\s*\{[^}]*\bsdk\s*:\s*['"]([^'"]+)['"]/.exec(
        readFileSync(sdkFile, 'utf-8'),
      )?.[1];
    } catch (e) {
      console.warn(
        `[kojo-loader] 无法读取 SDK 文件 ${displaySdk}: ${e.message}`,
      );
      return callback(null, output);
    }
    if (!sdkVersion) {
      console.warn(`[kojo-loader] 无法从 ${displaySdk} 解析 version.sdk`);
      return callback(null, output);
    }
    if (compareVersion(sdkVersion, MIN_SDK) < 0) {
      return callback(
        new Error(
          `工程 SDK 版本过低! 当前版本: ${sdkVersion}, 需要的最低版本: ${MIN_SDK}, SDK 文件: ${displaySdk}。请更新 ere 文件夹下的 SDK 脚本。`,
        ),
      );
    }
    callback(null, output);
  });
};
