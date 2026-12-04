const { existsSync, readFileSync, writeFileSync } = require('fs');
const { builtinModules } = require('module');
const { relative, resolve } = require('path');

const babel = require('@babel/core');
const semver = require('semver');

const { safeLibs } = require('./safe-libs');

const requireVersion = '4.7.0';

// 安卓版引擎基于 WebView：Android 7.1（API 25）出厂 WebView 基于 Chromium 55。
// 以 chrome 55 为目标时：
//   - preset-env 会把 WebView 55 不认识的“语法糖”全部降级（?. ?? ||= 类字段 对象展开 等）；
//   - 但内建方法（Array.prototype.at / String.prototype.replaceAll 等）不属于语法，Babel
//     不会补，必须靠运行时 polyfill，因此这里前置一份完整 core-js。
const legacyTargets = { chrome: '55' };

const stripSourceMap = (code) =>
  code.replace(/\/\/# sourceMappingURL=\S+\s*$/m, '');

// 依赖懒加载：只有真正需要降级时才读取 polyfill，且给出可操作的报错
const readPolyfill = (request) => {
  try {
    return stripSourceMap(readFileSync(require.resolve(request), 'utf-8'));
  } catch (e) {
    throw new Error(
      `[EreWebpackPlugin] 缺少依赖 ${request.split('/')[0]}，请在插件目录执行 pnpm install 后再构建。(${e.message})`,
    );
  }
};
let corejsBundle;
let regeneratorRuntime;

// 前置补丁：整段只执行一次（用全局标记去重），core-js 自身带特性检测，安全重复。
// Babel 为 chrome 55 降级异步生成器时会用到 regeneratorRuntime，按需追加。
const buildLegacyPrelude = (needsRegenerator) => {
  corejsBundle = corejsBundle || readPolyfill('core-js-bundle/minified.js');
  if (needsRegenerator) {
    regeneratorRuntime =
      regeneratorRuntime || readPolyfill('regenerator-runtime/runtime.js');
  }
  return [
    '(function(){',
    'var g=typeof globalThis!=="undefined"?globalThis:' +
      'typeof self!=="undefined"?self:typeof window!=="undefined"?window:this;',
    'if(g&&g.__ereLegacyPolyfilled){return;}',
    'if(g){g.__ereLegacyPolyfilled=1;}',
    corejsBundle,
    needsRegenerator ? regeneratorRuntime : '',
    '})();',
  ].join('\n');
};

const builtinSet = new Set(builtinModules);

// 构建工具（babel 等）自动注入的 polyfill / 运行时，非游戏自身依赖，视为放行
const toolingPackages = [
  'core-js',
  'core-js-pure',
  '@babel/runtime',
  'regenerator-runtime',
  'tslib',
];
const isToolingPackage = (request) =>
  toolingPackages.some((p) => request === p || request.startsWith(`${p}/`));

const checkImport = (request) => {
  if (isToolingPackage(request)) {
    return null;
  }
  const bare = request.startsWith('node:') ? request.slice(5) : request;
  if (request.startsWith('node:') || builtinSet.has(request)) {
    return Object.prototype.hasOwnProperty.call(safeLibs, bare)
      ? null
      : `游戏不允许加载内置库: ${request}`;
  }
  if (request[0] === '.' || request[0] === '/' || request[0] === '#') {
    return null;
  }
  return `游戏不允许加载第三方库: ${request}`;
};

class EreWebpackPlugin {
  constructor(options = {}) {
    this.source = resolve(options.source || './build/static.json');
    // 默认面向低版本 WebView 降级；传 targets 可覆盖，传 legacy: false 可关闭
    this.legacy = options.legacy !== false;
    this.targets = options.targets || legacyTargets;
    // polyfill 只注入到这个入口（era 是 SDK 基础包，其它入口 dependOn 它，必然先加载）
    this.polyfillEntry = options.polyfillEntry || 'era';
  }

  // 找出基础入口产物；找不到则返回 null，调用方回退为「所有 bundle 都注入」
  resolveBaseAssets(compilation) {
    const entry = compilation.compiler.options.entry;
    if (
      !entry ||
      !Object.prototype.hasOwnProperty.call(entry, this.polyfillEntry)
    ) {
      return null;
    }
    const names = new Set();
    for (const chunk of compilation.chunks) {
      if (chunk.name !== this.polyfillEntry) {
        continue;
      }
      for (const file of chunk.files) {
        names.add(file);
      }
    }
    return names.size ? names : null;
  }

  transpileLegacy(compilation) {
    const {
      Compilation: { PROCESS_ASSETS_STAGE_OPTIMIZE_INLINE },
      sources,
    } = compilation.compiler.webpack;
    compilation.hooks.processAssets.tap(
      {
        name: 'EreWebpackPlugin',
        stage: PROCESS_ASSETS_STAGE_OPTIMIZE_INLINE,
      },
      (assets) => {
        const transformed = new Map();
        let needsRegenerator = false;
        for (const name of Object.keys(assets)) {
          if (!/\.js$/i.test(name)) {
            continue;
          }
          const asset = compilation.getAsset(name);
          if (!asset) {
            continue;
          }
          const original = asset.source.source();
          const code =
            typeof original === 'string'
              ? original
              : original.toString('utf-8');
          let result;
          try {
            result = babel.transformSync(code, {
              babelrc: false,
              comments: false,
              compact: true,
              configFile: false,
              sourceMaps: false,
              sourceType: 'script',
              presets: [
                [
                  require.resolve('@babel/preset-env'),
                  {
                    bugfixes: true,
                    modules: false,
                    targets: this.targets,
                    useBuiltIns: false,
                  },
                ],
              ],
            });
          } catch (e) {
            compilation.errors.push(
              new Error(
                `[EreWebpackPlugin] Legacy transpile failed for ${name}: ${e.message}`,
              ),
            );
            continue;
          }
          if (result.code.includes('regeneratorRuntime')) {
            needsRegenerator = true;
          }
          transformed.set(name, result.code);
        }
        const baseAssets = this.resolveBaseAssets(compilation);
        const prelude = buildLegacyPrelude(needsRegenerator);
        for (const [name, code] of transformed) {
          // baseAssets 为 null（未识别入口）时保守回退为每个 bundle 都注入
          const inject = baseAssets === null || baseAssets.has(name);
          compilation.updateAsset(
            name,
            inject
              ? new sources.ConcatSource(prelude, '\n', code)
              : new sources.RawSource(code),
          );
        }
      },
    );
  }

  apply(compiler) {
    compiler.hooks.beforeRun.tap('EreWebpackPlugin', () => {
      if (!existsSync(this.source)) {
        throw new Error('Build failed: no static.json!');
      }
      if (
        compiler.options.module.rules.findIndex((r) =>
          Array.isArray(r.use)
            ? r.use.findIndex((u) => u?.loader.includes('kojo-loader')) !== -1
            : r.use?.loader.includes('kojo-loader'),
        ) === -1
      ) {
        console.log(
          '[EreWebpackPlugin] Do not find kojo-loader, skip checking sdk version.',
        );
      } else {
        try {
          const { context: webpackContext, entry } = compiler.options;
          if (!webpackContext) {
            throw new Error('[EreWebpackPlugin] Cannot find webpack context!');
          }
          if (!entry || !entry.era) {
            throw new Error('[EreWebpackPlugin] Cannot find era entry!');
          }
          const eraPath = resolve(
            webpackContext,
            Array.isArray(entry.era.import)
              ? entry.era.import[0]
              : entry.era.import,
          );
          if (!existsSync(eraPath)) {
            throw new Error('[EreWebpackPlugin] Cannot find ere sdk file!');
          }
          const eraModule = { exports: {} };
          try {
            new Function('module', 'exports', readFileSync(eraPath, 'utf-8'))(
              eraModule,
              eraModule.exports,
            );
          } catch (e) {
            throw new Error(
              '[EreWebpackPlugin] Load era sdk failed! ' + e.message,
            );
          }
          if (!semver.valid(eraModule.exports.version?.sdk)) {
            throw new Error('[EreWebpackPlugin] Cannot find version in sdk!');
          }
          if (
            !semver.satisfies(
              eraModule.exports.version.sdk,
              `>=${requireVersion}`,
            )
          ) {
            throw new Error(
              `[EreWebpackPlugin] Requires sdk version >=${requireVersion}! (read ${eraModule.exports.version.sdk})`,
            );
          }
        } catch (e) {
          throw new Error(
            '[EreWebpackPlugin] Validate sdk version failed! ' + e.message,
          );
        }
      }
    });
    compiler.hooks.compilation.tap('EreWebpackPlugin', (compilation) => {
      if (this.legacy) {
        this.transpileLegacy(compilation);
      }
      compilation.hooks.finishModules.tap('EreWebpackPlugin', (modules) => {
        const context = compiler.options.context || process.cwd();
        for (const mod of modules) {
          if (
            typeof mod.resource !== 'string' ||
            mod.resource.includes('node_modules')
          ) {
            continue;
          }
          const deps = [
            ...(mod.dependencies || []),
            ...(mod.presentationalDependencies || []),
          ];
          for (const dep of deps) {
            const request = dep.request;
            if (typeof request !== 'string') {
              continue;
            }
            const reason = checkImport(request);
            if (!reason) {
              continue;
            }
            const line = dep.loc && dep.loc.start ? dep.loc.start.line : void 0;
            compilation.errors.push(
              new Error(
                `[EreWebpackPlugin] ${relative(context, mod.resource)}${line ? ':' + line : ''}: ${reason}`,
              ),
            );
          }
        }
      });
    });
    compiler.hooks.afterEmit.tap('EreWebpackPlugin', (compilation) => {
      const outputPath = compilation.outputOptions.path || 'dist';
      const target = resolve(outputPath, 'static.json');
      const staticJson = JSON.parse(readFileSync(this.source, 'utf-8'));
      writeFileSync(target, JSON.stringify(staticJson));
    });
  }
}

module.exports = EreWebpackPlugin;
module.exports.checkImport = checkImport;
module.exports.isToolingPackage = isToolingPackage;
module.exports.stripSourceMap = stripSourceMap;
