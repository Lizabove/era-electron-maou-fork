const { mkdirSync, rmSync, writeFileSync } = require('fs');

rmSync('public', { force: true, recursive: true });
mkdirSync('public');

// 生成版本检查用的文件
writeFileSync('public/RELEASE', process.env.CI_COMMIT_TAG);
