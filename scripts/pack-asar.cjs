/**
 * Build dist_electron/app.asar cleanly from this era-electron-maou-fork source tree.
 *
 * Usage:
 *   node scripts/pack-asar.cjs               # Build renderer & main, then pack dist_electron/app.asar
 *   node scripts/pack-asar.cjs --skip-build  # Pack existing dist_electron/bundled into dist_electron/app.asar
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const BUNDLED_DIR = path.join(ROOT, 'dist_electron', 'bundled');
const OUT_ASAR = path.join(ROOT, 'dist_electron', 'app.asar');
const TMP_ASAR = path.join(ROOT, 'dist_electron', 'app.asar.tmp');

function runPnpm(args, envExtra = {}) {
  const env = { ...process.env, ...envExtra };
  delete env.ELECTRON_RUN_AS_NODE;
  const res =
    process.platform === 'win32'
      ? spawnSync('cmd.exe', ['/d', '/s', '/c', ['pnpm.cmd', ...args].join(' ')], {
          cwd: ROOT,
          env,
          stdio: 'inherit',
        })
      : spawnSync('pnpm', args, {
          cwd: ROOT,
          env,
          stdio: 'inherit',
        });
  if (res.status !== 0) {
    throw new Error(`pnpm ${args.join(' ')} exited with code ${res.status}`);
  }
}

function walkBundled(dir, state) {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  const files = {};
  for (const ent of entries) {
    if (ent.name === 'app.asar' || ent.name === 'node_modules') {
      if (ent.name === 'node_modules') {
        const nmPath = path.join(dir, ent.name);
        if (fs.readdirSync(nmPath).length === 0) continue;
      } else {
        continue;
      }
    }
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      const child = walkBundled(full, state);
      if (Object.keys(child.files).length > 0) {
        files[ent.name] = child;
      }
    } else if (ent.isFile()) {
      const buf = fs.readFileSync(full);
      const offset = String(state.offset);
      state.offset += buf.length;
      state.chunks.push(buf);
      files[ent.name] = { size: buf.length, offset };
    }
  }
  return { files };
}

function buildAsarFromDir(srcDir, outPath, tmpPath) {
  const state = { offset: 0, chunks: [] };
  const headerObj = walkBundled(srcDir, state);
  const jsonBuf = Buffer.from(JSON.stringify(headerObj), 'utf8');
  const alignedLen = Math.ceil(jsonBuf.length / 4) * 4;
  const padLen = alignedLen - jsonBuf.length;

  const preamble = Buffer.alloc(16);
  preamble.writeUInt32LE(4, 0);
  preamble.writeUInt32LE(alignedLen + 8, 4);
  preamble.writeUInt32LE(alignedLen + 4, 8);
  preamble.writeUInt32LE(jsonBuf.length, 12);

  const fd = fs.openSync(tmpPath, 'w');
  try {
    fs.writeSync(fd, preamble);
    fs.writeSync(fd, jsonBuf);
    if (padLen > 0) {
      fs.writeSync(fd, Buffer.alloc(padLen));
    }
    for (const chunk of state.chunks) {
      fs.writeSync(fd, chunk);
    }
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmpPath, outPath);
  return {
    totalBytes: fs.statSync(outPath).size,
    fileCount: state.chunks.length,
    payloadBytes: state.offset,
  };
}

function sha256File(fp) {
  return crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex');
}

function main() {
  const skipBuild = process.argv.includes('--skip-build');
  if (!skipBuild) {
    runPnpm(['exec', 'vue-cli-service', 'electron:build', '--skipElectronBuild'], {
      FORCE_COLOR: '0',
    });
  }
  if (!fs.existsSync(path.join(BUNDLED_DIR, 'background.js'))) {
    throw new Error(`Bundled build output missing at ${BUNDLED_DIR}`);
  }
  const info = buildAsarFromDir(BUNDLED_DIR, OUT_ASAR, TMP_ASAR);
  const hash = sha256File(OUT_ASAR);
  console.log(
    `[pack-asar] Wrote ${path.relative(ROOT, OUT_ASAR)} (${info.totalBytes.toLocaleString('en-US')} B, ${info.fileCount} files, sha256=${hash})`,
  );
}

if (require.main === module) {
  main();
}

module.exports = { buildAsarFromDir };
