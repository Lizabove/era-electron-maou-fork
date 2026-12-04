// 允许游戏加载的内置库白名单；engine 运行时（era-start）与构建期（webpack 插件）共用，改此一处即可
module.exports = { safeLibs: { crypto: true } };
