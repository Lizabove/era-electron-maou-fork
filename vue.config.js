const { defineConfig } = require('@vue/cli-service');

module.exports = defineConfig({
  pluginOptions: {
    electronBuilder: {
      builderOptions: {
        appId: 'io.fan.ere',
        mac: {
          artifactName: 'ere-${version}-mac-${arch}.${ext}',
          bundleVersion: 'x',
          icon: 'icons/icon.icns',
          target: [{ arch: ['x64', 'arm64'], target: 'dmg' }],
        },
        productName: 'ERA-Electron - 重量级ERA引擎',
        win: {
          artifactName: 'ere-${version}-win-${arch}.${ext}',
          icon: 'public/icon.ico',
          target: [{ arch: ['x64'], target: '7z' }],
        },
        linux: {
          artifactName: 'ere-${version}-linux-${arch}.${ext}',
          icon: 'icons/256x256.png',
          target: '7z',
        },
      },
      chainWebpackMainProcess: (config) => {
        config.module
          .rule('js')
          .test(/\.js$/)
          .use('babel-loader')
          .loader('babel-loader')
          .options({
            presets: ['@babel/preset-env', '@vue/cli-plugin-babel/preset'],
            plugins: [
              '@babel/plugin-proposal-logical-assignment-operators',
              '@babel/plugin-transform-nullish-coalescing-operator',
              '@babel/plugin-transform-optional-chaining',
            ],
          });
        return config;
      },
      customFileProtocol: './',
      mainProcessWatch: ['src/era/**', 'src/kojo-loader/src/**'],
      nodeIntegration: false,
      preload: 'src/preload.js',
    },
  },
  transpileDependencies: true,
});
