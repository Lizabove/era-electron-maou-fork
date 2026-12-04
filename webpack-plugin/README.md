# ere-webpack-plugin

webpack 的 ere 游戏插件，用于将 ere 游戏项目打包为安卓游戏包。

The plugin of ere games for webpack, for packing ere game project into android bundle.

## 开始/Getting Started

使用 npm 安装 ere-webpack-plugin:

To begin, you'll need to install ere-webpack-plugin:

`npm install -save-dev git+https://gitgud.io/umaera/engine/ere-webpack-plugin.git`

然后在 webpack.config.js 中注册：

Then register it in webpack.config.js:

```javascript
// webpack.config.js
const EreWebpackPlugin = require('ere-webpack-plugin');
// ...
plugins: [new EreWebpackPlugin()]
// ...
```

## 低版本安卓 WebView 兼容

安卓版引擎基于 WebView 运行。Android 7.1（API 25）出厂 WebView 基于 Chromium 55，不支持 `?.`、`??`、`||=` 等语法，也不支持 `Array.prototype.at`、`String.prototype.replaceAll` 等内建方法。

插件默认会在产物落盘前对每个 `.js` bundle 做一次兼容处理：

- 用 `@babel/preset-env`（默认目标 `chrome: '55'`）把**每个** JS bundle 的新语法糖降级为 WebView 55 认识的形式（`?.`、`??`、`||=`、类字段、对象展开、可选 catch 绑定等）；
- 把一份 `core-js-bundle`（带特性检测的完整 ES3+ polyfill）前置到**基础入口** `era` 的产物最前面，补齐所有标准内建方法/对象（`Array.prototype.at`、`String.prototype.replaceAll`、`Object.hasOwn`、`Promise.allSettled`、`structuredClone` 等）；其它入口 `dependOn` 它、必然后加载，因此只注入一次，避免重复增大体积。若降级结果用到 `regeneratorRuntime`，会一并前置 `regenerator-runtime`。

> 若工程里基础入口不叫 `era`，用 `polyfillEntry` 指定；实在找不到基础入口时会保守地给每个 bundle 都注入。

两者相加即可覆盖「Android 7.1 出厂 WebView（Chromium 55）→ WebView 80」之间所有标准语法与内建 API 的差异。

> 注意：整包会在构建时经过一次 Babel，几十 MB 的 bundle 需要较大的 Node 堆内存，构建时可加 `NODE_OPTIONS=--max-old-space-size=8192`。

可用选项覆盖默认行为：

```javascript
new EreWebpackPlugin({
  // 自定义降级目标（preset-env targets 格式）；如设备含 Android 7.0，可降到 { chrome: '51' }
  targets: { chrome: '55' },
  // polyfill 注入到哪个入口（默认 era，是其它入口 dependOn 的基础包）
  polyfillEntry: 'era',
  // 关闭兼容处理
  legacy: false,
});
```