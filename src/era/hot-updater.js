/*
 * Added by Lizabove (2026-12-04) — https://github.com/Lizabove/era-electron-maou-fork
 * Licensed under GNU General Public License v2.0 (GPL-2.0-only).
 * Minimal per-file SHA-256 diff hot-updater for game scripts, resources, and packaged app.asar.
 */
'use strict';

const crypto = require('crypto');
const { spawn } = require('child_process');
const {
  accessSync,
  constants: fsConstants,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} = require('fs');
const os = require('os');
const { dirname, join, resolve } = require('path');

let cachedOriginalFs = undefined;

function getOriginalFs() {
  if (cachedOriginalFs !== undefined) return cachedOriginalFs;
  try {
    // eslint-disable-next-line no-undef
    const runtimeRequire =
      typeof __non_webpack_require__ === 'function'
        ? __non_webpack_require__
        : require;
    cachedOriginalFs = runtimeRequire('original-fs');
  } catch {
    cachedOriginalFs = null;
  }
  return cachedOriginalFs;
}

function withNoAsar(fn) {
  const prev = process.noAsar;
  process.noAsar = true;
  try {
    return fn();
  } finally {
    process.noAsar = prev;
  }
}

function rawReadFileSync(filePath) {
  const ofs = getOriginalFs();
  if (ofs && typeof ofs.readFileSync === 'function') {
    return ofs.readFileSync(filePath);
  }
  return withNoAsar(() => readFileSync(filePath));
}

function rawExistsSync(filePath) {
  const ofs = getOriginalFs();
  if (ofs && typeof ofs.existsSync === 'function') {
    return ofs.existsSync(filePath);
  }
  return withNoAsar(() => existsSync(filePath));
}

const TRACKED_DIRS = ['ere', 'yml', 'res'];
const TRACKED_ROOT_FILES = ['hot-update.json'];
const PROTECTED_TOP_LEVEL = new Set([
  'sav',
  'ere.config.json',
  '.hotupdate-state.json',
  '.hotupdate-staging',
  '.hotupdate-pending',
]);

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256File(filePath) {
  return sha256Buffer(rawReadFileSync(filePath));
}

function toPosixRel(rel) {
  return String(rel || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
}

function isSafeRelativePath(rel) {
  const norm = toPosixRel(rel);
  if (!norm || norm.includes('\0')) return false;
  const parts = norm.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..')) return false;
  if (PROTECTED_TOP_LEVEL.has(parts[0])) return false;
  if (parts.length === 1) {
    return TRACKED_ROOT_FILES.includes(parts[0]);
  }
  return TRACKED_DIRS.includes(parts[0]);
}

function loadHotUpdateConfig(gamePath) {
  if (!gamePath) return null;
  const cfgPath = join(gamePath, 'hot-update.json');
  if (!existsSync(cfgPath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(cfgPath, 'utf8'));
    if (
      !parsed ||
      !Array.isArray(parsed.manifestUrls) ||
      parsed.manifestUrls.length === 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function hasHotUpdateConfig(gamePath) {
  return loadHotUpdateConfig(gamePath) !== null;
}

function isDevWorkspace(gamePath) {
  if (!gamePath) return false;
  if (process.env.ERA_FORCE_HOT_UPDATE === '1') return false;
  const resolved = resolve(gamePath);
  if (existsSync(join(resolved, '.git'))) return true;
  const parent = dirname(resolved);
  if (parent && parent !== resolved && existsSync(join(parent, '.git'))) {
    return true;
  }
  return false;
}

function scanLocalTrackedFiles(gamePath) {
  const result = new Map();
  for (const dirName of TRACKED_DIRS) {
    const rootDir = join(gamePath, dirName);
    if (!existsSync(rootDir)) continue;
    const walk = (absDir, relPrefix) => {
      for (const ent of readdirSync(absDir, { withFileTypes: true })) {
        const rel = `${relPrefix}/${ent.name}`;
        const abs = join(absDir, ent.name);
        if (ent.isDirectory()) {
          walk(abs, rel);
        } else if (ent.isFile() && isSafeRelativePath(rel)) {
          const st = statSync(abs);
          result.set(rel, { size: st.size, absPath: abs });
        }
      }
    };
    walk(rootDir, dirName);
  }
  for (const rootFile of TRACKED_ROOT_FILES) {
    const abs = join(gamePath, rootFile);
    if (existsSync(abs)) {
      const st = statSync(abs);
      if (st.isFile()) {
        result.set(rootFile, { size: st.size, absPath: abs });
      }
    }
  }
  return result;
}

function readHotUpdateState(gamePath) {
  const statePath = join(gamePath, '.hotupdate-state.json');
  if (!existsSync(statePath)) return null;
  try {
    return JSON.parse(readFileSync(statePath, 'utf8'));
  } catch {
    return null;
  }
}

function computeUpdatePlan({
  gamePath,
  manifest,
  localVersion = 0,
  localAsarSha256 = '',
  isPackagedAsar = false,
}) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('Invalid update manifest');
  }
  const remoteVersion = Number(manifest.version || 0);
  const remotePatchRev = Number(manifest.patchRev || 0);
  const versionName = String(manifest.versionName || remoteVersion || '');
  const minAllowVersion = Number(manifest.minAllowVersion || 0);

  if (remoteVersion > 0 && localVersion > 0 && remoteVersion < localVersion) {
    return {
      status: 'up-to-date',
      reason: 'local-newer',
      versionName,
      downloads: [],
      deletions: [],
      needsEngineSwap: false,
      totalBytes: 0,
    };
  }

  if (
    minAllowVersion > 0 &&
    localVersion > 0 &&
    localVersion < minAllowVersion
  ) {
    return {
      status: 'manual-required',
      versionName,
      releasePage: manifest.releasePage || '',
      downloads: [],
      deletions: [],
      needsEngineSwap: false,
      totalBytes: 0,
    };
  }

  const localState = readHotUpdateState(gamePath);
  const localPatchRev =
    localState && Number(localState.version) === remoteVersion
      ? Number(localState.patchRev || 0)
      : 0;

  const filesObj =
    manifest.files && typeof manifest.files === 'object' ? manifest.files : {};
  const localFiles = scanLocalTrackedFiles(gamePath);

  const downloads = [];
  const deletions = [];

  for (const [rawRel, meta] of Object.entries(filesObj)) {
    const rel = toPosixRel(rawRel);
    if (!isSafeRelativePath(rel)) continue;
    const expectedSha = String(meta?.sha256 || '').toLowerCase();
    const expectedSize = Number(meta?.size || 0);
    if (!expectedSha) continue;

    const existing = localFiles.get(rel);
    let matches = false;
    if (existing && (expectedSize === 0 || existing.size === expectedSize)) {
      matches = sha256File(existing.absPath) === expectedSha;
    }
    if (!matches) {
      downloads.push({
        rel,
        sha256: expectedSha,
        size: expectedSize,
      });
    }
  }

  for (const rel of localFiles.keys()) {
    if (!Object.prototype.hasOwnProperty.call(filesObj, rel)) {
      deletions.push(rel);
    }
  }

  const remoteAsarSha = String(
    manifest.engineAsar?.sha256 || '',
  ).toLowerCase();
  const remoteAsarUrls = Array.isArray(manifest.engineAsar?.urls)
    ? manifest.engineAsar.urls.filter(Boolean)
    : [];
  const needsEngineSwap = Boolean(
    isPackagedAsar &&
      remoteAsarSha &&
      localAsarSha256 &&
      remoteAsarUrls.length > 0 &&
      remoteAsarSha !== localAsarSha256.toLowerCase(),
  );

  // If manifest explicitly has an older patchRev than already applied for the same version, skip.
  if (
    remoteVersion > 0 &&
    localVersion === remoteVersion &&
    remotePatchRev < localPatchRev &&
    downloads.length === 0 &&
    !needsEngineSwap
  ) {
    return {
      status: 'up-to-date',
      versionName,
      downloads: [],
      deletions: [],
      needsEngineSwap: false,
      totalBytes: 0,
    };
  }

  const fileBytes = downloads.reduce((sum, item) => sum + (item.size || 0), 0);
  const asarBytes = needsEngineSwap ? Number(manifest.engineAsar?.size || 0) : 0;
  const totalBytes = fileBytes + asarBytes;

  if (downloads.length === 0 && deletions.length === 0 && !needsEngineSwap) {
    return {
      status: 'up-to-date',
      versionName,
      downloads: [],
      deletions: [],
      needsEngineSwap: false,
      totalBytes: 0,
    };
  }

  return {
    status: 'update-available',
    version: remoteVersion,
    patchRev: remotePatchRev,
    versionName,
    downloads,
    deletions,
    needsEngineSwap,
    engineAsar: needsEngineSwap ? manifest.engineAsar : null,
    fileBaseUrls: Array.isArray(manifest.fileBaseUrls)
      ? manifest.fileBaseUrls.filter(Boolean)
      : [],
    totalBytes,
  };
}

function moveFileReplace(src, dest) {
  mkdirSync(dirname(dest), { recursive: true });
  try {
    renameSync(src, dest);
  } catch (err) {
    if (err && (err.code === 'EXDEV' || err.code === 'EPERM' || err.code === 'EEXIST')) {
      copyFileSync(src, dest);
      unlinkSync(src);
    } else {
      throw err;
    }
  }
}

async function readResponseBuffer(res, onChunk) {
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const buf = Buffer.from(value);
      chunks.push(buf);
      if (onChunk) onChunk(buf.length);
    }
    return Buffer.concat(chunks);
  }
  const arr = await res.arrayBuffer();
  const buf = Buffer.from(arr);
  if (onChunk) onChunk(buf.length);
  return buf;
}

async function fetchWithTimeout(fetchImpl, url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

function encodeUrlPath(baseUrl, rel) {
  const cleanBase = String(baseUrl || '').replace(/\/+$/, '');
  const encodedRel = toPosixRel(rel)
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `${cleanBase}/${encodedRel}`;
}

async function downloadVerifiedFromUrls({
  fetchImpl,
  urls,
  expectedSha256,
  timeoutMs,
  onDeltaBytes,
}) {
  let lastError = null;
  for (const url of urls) {
    let attemptBytes = 0;
    try {
      const res = await fetchWithTimeout(fetchImpl, url, timeoutMs);
      if (!res || !res.ok) {
        throw new Error(`HTTP ${res ? res.status : 'unknown'} for ${url}`);
      }
      const buf = await readResponseBuffer(res, (n) => {
        attemptBytes += n;
        if (onDeltaBytes) onDeltaBytes(n);
      });
      if (expectedSha256) {
        const actual = sha256Buffer(buf);
        if (actual !== expectedSha256.toLowerCase()) {
          throw new Error(
            `SHA-256 mismatch for ${url}: expected ${expectedSha256}, got ${actual}`,
          );
        }
      }
      return buf;
    } catch (err) {
      if (attemptBytes > 0 && onDeltaBytes) {
        onDeltaBytes(-attemptBytes);
      }
      lastError = err;
    }
  }
  throw lastError || new Error('All download mirrors failed');
}

function canWriteDirectory(dirPath) {
  try {
    accessSync(dirPath, fsConstants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function buildWindowsSwapScript(embeddedConfig = null) {
  const lines = [
    'param(',
    '  [int]$ParentPid = 0,',
    '  [string]$PlanPath = "",',
    '  [string]$ExePath = "",',
    '  [string]$WorkDir = "",',
    '  [int]$Relaunch = 0',
    ')',
    '$ErrorActionPreference = "Stop"',
  ];

  if (embeddedConfig && typeof embeddedConfig === 'object') {
    const cfgB64 = Buffer.from(
      JSON.stringify({
        parentPid: Number(embeddedConfig.parentPid || 0),
        planPath: String(embeddedConfig.planPath || ''),
        exePath: String(embeddedConfig.exePath || ''),
        workDir: String(embeddedConfig.workDir || ''),
        relaunch: embeddedConfig.relaunch ? 1 : 0,
      }),
      'utf8',
    ).toString('base64');
    lines.push(
      `$__cfgB64 = "${cfgB64}"`,
      '$__cfg = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($__cfgB64)) | ConvertFrom-Json',
      'if ($ParentPid -le 0 -and $__cfg.parentPid) { $ParentPid = [int]$__cfg.parentPid }',
      'if (-not $PlanPath -and $__cfg.planPath) { $PlanPath = [string]$__cfg.planPath }',
      'if (-not $ExePath -and $__cfg.exePath) { $ExePath = [string]$__cfg.exePath }',
      'if (-not $WorkDir -and $__cfg.workDir) { $WorkDir = [string]$__cfg.workDir }',
      'if ($Relaunch -eq 0 -and $__cfg.relaunch) { $Relaunch = 1 }',
    );
  }

  lines.push(
    'try {',
    '  if ($ParentPid -gt 0) {',
    '    for ($i = 0; $i -lt 100; $i++) {',
    '      if (-not (Get-Process -Id $ParentPid -ErrorAction SilentlyContinue)) { break }',
    '      Start-Sleep -Milliseconds 150',
    '    }',
    '    Start-Sleep -Milliseconds 200',
    '  }',
    '  if (-not $PlanPath -or -not (Test-Path -LiteralPath $PlanPath)) { exit 0 }',
    '  $plan = Get-Content -LiteralPath $PlanPath -Raw -Encoding UTF8 | ConvertFrom-Json',
    '  $asarSwapped = $true',
    '  if ($plan.appAsarNew -and $plan.appAsarTarget -and (Test-Path -LiteralPath $plan.appAsarNew)) {',
    '    $asarSwapped = $false',
    '    $lastErr = ""',
    '    for ($r = 0; $r -lt 40; $r++) {',
    '      try {',
    '        Move-Item -LiteralPath $plan.appAsarNew -Destination $plan.appAsarTarget -Force',
    '        $asarSwapped = $true',
    '        break',
    '      } catch {',
    '        $lastErr = $_.Exception.Message',
    '        Start-Sleep -Milliseconds 250',
    '      }',
    '    }',
    '  }',
    '  if ($asarSwapped) {',
    '    foreach ($mv in $plan.moves) {',
    '      if (Test-Path -LiteralPath $mv.src) {',
    '        $destDir = Split-Path -Parent $mv.dest',
    '        if ($destDir -and -not (Test-Path -LiteralPath $destDir)) {',
    '          New-Item -ItemType Directory -Force -Path $destDir | Out-Null',
    '        }',
    '        $moved = $false',
    '        $mvErr = ""',
    '        for ($m = 0; $m -lt 10; $m++) {',
    '          try {',
    '            Move-Item -LiteralPath $mv.src -Destination $mv.dest -Force',
    '            $moved = $true',
    '            break',
    '          } catch {',
    '            $mvErr = $_.Exception.Message',
    '            Start-Sleep -Milliseconds 150',
    '          }',
    '        }',
    '        if (-not $moved) {',
    '          throw "Failed to move $($mv.src) -> $($mv.dest): $mvErr"',
    '        }',
    '      }',
    '    }',
    '    foreach ($del in $plan.deletions) {',
    '      if (Test-Path -LiteralPath $del) {',
    '        Remove-Item -LiteralPath $del -Force -ErrorAction SilentlyContinue',
    '      }',
    '    }',
    '    if ($plan.stateFile -and $plan.stateJson) {',
    '      [System.IO.File]::WriteAllText($plan.stateFile, $plan.stateJson, [System.Text.UTF8Encoding]::new($false))',
    '    }',
    '    if ($plan.pendingDir -and (Test-Path -LiteralPath $plan.pendingDir)) {',
    '      Remove-Item -LiteralPath $plan.pendingDir -Recurse -Force -ErrorAction SilentlyContinue',
    '    }',
    '  } else {',
    '    $errLog = Join-Path (Split-Path -Parent $PlanPath) "swap-error.log"',
    '    [System.IO.File]::WriteAllText($errLog, "Failed to replace $($plan.appAsarTarget) after 40 attempts: $lastErr", [System.Text.UTF8Encoding]::new($false))',
    '  }',
    '  if ($Relaunch -eq 1 -and $ExePath -and (Test-Path -LiteralPath $ExePath)) {',
    '    $psi = New-Object System.Diagnostics.ProcessStartInfo',
    '    $psi.FileName = $ExePath',
    '    $psi.UseShellExecute = $true',
    '    if ($WorkDir -and (Test-Path -LiteralPath $WorkDir)) {',
    '      $psi.WorkingDirectory = $WorkDir',
    '    }',
    '    [System.Diagnostics.Process]::Start($psi) | Out-Null',
    '  }',
    '} catch {',
    '  $errDir = if ($PlanPath) { Split-Path -Parent $PlanPath } else { $env:TEMP }',
    '  if ($errDir -and (Test-Path -LiteralPath $errDir)) {',
    '    $errLog = Join-Path $errDir "swap-error.log"',
    '  } else {',
    '    $errLog = Join-Path $env:TEMP "maou-hotupdate-swap-error.log"',
    '  }',
    '  [System.IO.File]::WriteAllText($errLog, "Deferred swap exception: $($_.Exception.Message)", [System.Text.UTF8Encoding]::new($false))',
    '} finally {',
    '  Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue',
    '}',
    '',
  );

  return lines.join('\r\n');
}

function buildWindowsSwapSpawnSpec(scriptPath) {
  const sysRoot = process.env.SystemRoot || 'C:\\Windows';
  const comspec =
    process.env.ComSpec || join(sysRoot, 'System32', 'cmd.exe');
  const psExe = join(
    sysRoot,
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe',
  );
  const scriptPathB64 = Buffer.from(String(scriptPath), 'utf8').toString(
    'base64',
  );
  const bootstrapPs = `& ([System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${scriptPathB64}')))`;
  const encodedCmd = Buffer.from(bootstrapPs, 'utf16le').toString('base64');

  return {
    command: comspec,
    args: [
      '/d',
      '/c',
      psExe,
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-WindowStyle',
      'Hidden',
      '-EncodedCommand',
      encodedCmd,
    ],
    options: {
      cwd: os.tmpdir(),
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    },
  };
}

function inspectPendingDeferredPlan(
  resolvedGamePath,
  {
    localAsarSha256 = '',
    remoteVersion = 0,
    remotePatchRev = 0,
    remoteAsarSha256 = '',
    logger = null,
  } = {},
) {
  const pendingDir = join(resolvedGamePath, '.hotupdate-pending');
  if (!existsSync(pendingDir)) return null;

  const errLogPath = join(pendingDir, 'swap-error.log');
  if (existsSync(errLogPath)) {
    try {
      const errText = readFileSync(errLogPath, 'utf8').trim();
      if (errText) {
        logger?.warn?.('[hot-updater] previous swap error:', errText);
      }
    } catch {
      // Ignore unreadable swap-error.log
    }
  }

  const planPath = join(pendingDir, 'plan.json');
  if (!existsSync(planPath)) return null;

  let parsed = null;
  try {
    parsed = JSON.parse(readFileSync(planPath, 'utf8'));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;

  const planAsarSha = String(parsed.targetAsarSha256 || '').toLowerCase();
  const normalizedLocalSha = String(localAsarSha256 || '').toLowerCase();
  if (planAsarSha && normalizedLocalSha && planAsarSha === normalizedLocalSha) {
    rmSync(pendingDir, { force: true, recursive: true });
    if (parsed.appAsarNew && rawExistsSync(parsed.appAsarNew)) {
      withNoAsar(() => rmSync(parsed.appAsarNew, { force: true }));
    }
    return null;
  }

  const normalizedRemoteSha = String(remoteAsarSha256 || '').toLowerCase();
  if (
    Number(parsed.version) !== Number(remoteVersion) ||
    Number(parsed.patchRev || 0) !== Number(remotePatchRev || 0) ||
    !planAsarSha ||
    !normalizedRemoteSha ||
    planAsarSha !== normalizedRemoteSha
  ) {
    return null;
  }

  if (!parsed.appAsarNew || !rawExistsSync(parsed.appAsarNew)) {
    return null;
  }
  if (sha256File(parsed.appAsarNew) !== normalizedRemoteSha) {
    return null;
  }

  const moves = Array.isArray(parsed.moves) ? parsed.moves : [];
  if (!moves.every((mv) => mv?.src && existsSync(mv.src))) {
    return null;
  }

  const deletions = Array.isArray(parsed.deletions) ? parsed.deletions : [];
  return {
    planPath,
    versionName: String(parsed.versionName || remoteVersion),
    changedCount: moves.length + deletions.length + 1,
  };
}

function createHotUpdater(opts = {}) {
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const logger = opts.logger || console;
  const onStatus = opts.onStatus || (() => {});
  const appPid = opts.appPid ?? process.pid;
  const exePath = opts.exePath || process.execPath;
  const appAsarPath = opts.appAsarPath || '';
  const isPackagedAsar =
    opts.isPackagedAsar ??
    Boolean(appAsarPath && appAsarPath.toLowerCase().endsWith('.asar') && rawExistsSync(appAsarPath));
  const quitApp = opts.quitApp || (() => {});
  const manifestTimeoutMs = opts.manifestTimeoutMs ?? 8000;
  const fileTimeoutMs = opts.fileTimeoutMs ?? 60000;
  const concurrency = opts.concurrency ?? 4;

  const checkedThisSession = new Set();
  let inFlightPromise = null;
  let deferredPlanPath = null;
  let deferredVersionName = '';
  let deferredChangedCount = 0;
  let deferredLaunched = false;

  async function fetchManifest(manifestUrls) {
    let lastError = null;
    for (const rawUrl of manifestUrls) {
      try {
        const sep = rawUrl.includes('?') ? '&' : '?';
        const url = `${rawUrl}${sep}t=${Date.now()}`;
        const res = await fetchWithTimeout(fetchImpl, url, manifestTimeoutMs);
        if (!res || !res.ok) {
          throw new Error(`HTTP ${res ? res.status : 'unknown'} for ${rawUrl}`);
        }
        const text = await res.text();
        return JSON.parse(text);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error('Failed to fetch update manifest');
  }

  async function runCheckAndDownload({ gamePath, meta, manual = false }) {
    if (!gamePath || !fetchImpl) {
      return { status: 'skipped', reason: 'missing-args' };
    }
    if (deferredPlanPath && existsSync(deferredPlanPath)) {
      const result = {
        status: 'ready-restart',
        versionName: deferredVersionName,
        changedCount: deferredChangedCount,
        hasEngineUpdate: true,
        planPath: deferredPlanPath,
      };
      onStatus({ stage: 'ready-restart', ...result });
      return result;
    }
    const config = loadHotUpdateConfig(gamePath);
    if (!config) {
      return { status: 'skipped', reason: 'no-config' };
    }
    if (isDevWorkspace(gamePath)) {
      logger.info?.('[hot-updater] skipping in git development workspace');
      return { status: 'skipped', reason: 'dev-workspace' };
    }
    const resolvedGamePath = resolve(gamePath);
    if (!manual && checkedThisSession.has(resolvedGamePath)) {
      return { status: 'skipped', reason: 'already-checked' };
    }
    if (!canWriteDirectory(resolvedGamePath)) {
      return { status: 'skipped', reason: 'read-only-dir' };
    }
    checkedThisSession.add(resolvedGamePath);

    const manifest = await fetchManifest(config.manifestUrls);
    const localVersion = Number(meta?.version || 0);
    const localAsarSha256 = isPackagedAsar ? sha256File(appAsarPath) : '';
    const canSwapAsar =
      isPackagedAsar && canWriteDirectory(dirname(appAsarPath));

    const plan = computeUpdatePlan({
      gamePath: resolvedGamePath,
      manifest,
      localVersion,
      localAsarSha256,
      isPackagedAsar: canSwapAsar,
    });
    logger.info?.(
      `[hot-updater] plan status=${plan.status} local=${localVersion} remote=${manifest?.version || 0} downloads=${plan.downloads.length} deletions=${plan.deletions.length} swapAsar=${plan.needsEngineSwap}`,
    );

    if (plan.status === 'up-to-date') {
      if (manual) {
        onStatus({
          stage: 'up-to-date',
          versionName: plan.versionName,
          manual: true,
        });
      }
      return plan;
    }

    if (plan.status === 'manual-required') {
      onStatus({
        stage: 'manual-required',
        versionName: plan.versionName,
        releasePage: plan.releasePage || config.releasePage || '',
      });
      return plan;
    }

    if (plan.needsEngineSwap) {
      const reused = inspectPendingDeferredPlan(resolvedGamePath, {
        localAsarSha256,
        remoteVersion: plan.version,
        remotePatchRev: plan.patchRev,
        remoteAsarSha256: plan.engineAsar?.sha256 || '',
        logger,
      });
      if (reused) {
        deferredPlanPath = reused.planPath;
        deferredVersionName = reused.versionName;
        deferredChangedCount = reused.changedCount;
        const result = {
          status: 'ready-restart',
          versionName: reused.versionName,
          changedCount: reused.changedCount,
          hasEngineUpdate: true,
          planPath: reused.planPath,
        };
        logger.info?.(
          `[hot-updater] reusing existing pending plan for ${reused.versionName}`,
        );
        onStatus({ stage: 'ready-restart', ...result });
        return result;
      }
    }

    const totalFiles = plan.downloads.length + (plan.needsEngineSwap ? 1 : 0);
    const totalBytes = Math.max(1, plan.totalBytes || totalFiles);
    let receivedBytes = 0;
    let completedFiles = 0;
    let lastEmitAt = 0;
    let lastEmitPct = -1;

    const emitProgress = (force = false) => {
      const pct = Math.min(
        99,
        Math.max(
          0,
          Math.floor(
            ((plan.totalBytes > 0 ? receivedBytes : completedFiles) /
              totalBytes) *
              100,
          ),
        ),
      );
      const now = Date.now();
      if (force || pct !== lastEmitPct || now - lastEmitAt >= 120) {
        lastEmitAt = now;
        lastEmitPct = pct;
        onStatus({
          stage: 'downloading',
          versionName: plan.versionName,
          percent: pct,
          completedFiles,
          totalFiles,
          receivedBytes,
          totalBytes: plan.totalBytes,
        });
      }
    };

    emitProgress(true);

    const stagingDir = join(resolvedGamePath, '.hotupdate-staging');
    rmSync(stagingDir, { force: true, recursive: true });
    mkdirSync(stagingDir, { recursive: true });

    try {
      const stagedMoves = [];
      const queue = plan.downloads.slice();
      const baseUrls = plan.fileBaseUrls;
      if (queue.length > 0 && baseUrls.length === 0) {
        throw new Error('Manifest has changed files but no fileBaseUrls');
      }

      const workerCount = Math.min(concurrency, Math.max(1, queue.length));
      await Promise.all(
        Array.from({ length: workerCount }, async () => {
          while (queue.length > 0) {
            const item = queue.shift();
            if (!item) break;
            const urls = baseUrls.map((b) => encodeUrlPath(b, item.rel));
            const buf = await downloadVerifiedFromUrls({
              fetchImpl,
              urls,
              expectedSha256: item.sha256,
              timeoutMs: fileTimeoutMs,
              onDeltaBytes: (delta) => {
                receivedBytes = Math.max(0, receivedBytes + delta);
                emitProgress(false);
              },
            });
            const stagePath = join(stagingDir, 'game', item.rel);
            mkdirSync(dirname(stagePath), { recursive: true });
            writeFileSync(stagePath, buf);
            stagedMoves.push({
              src: stagePath,
              dest: join(resolvedGamePath, item.rel),
            });
            completedFiles += 1;
            emitProgress(true);
          }
        }),
      );

      let stagedAsarPath = '';
      if (plan.needsEngineSwap && plan.engineAsar) {
        const asarBuf = await downloadVerifiedFromUrls({
          fetchImpl,
          urls: plan.engineAsar.urls,
          expectedSha256: plan.engineAsar.sha256,
          timeoutMs: fileTimeoutMs,
          onDeltaBytes: (delta) => {
            receivedBytes = Math.max(0, receivedBytes + delta);
            emitProgress(false);
          },
        });
        stagedAsarPath = join(stagingDir, 'app.asar.download');
        writeFileSync(stagedAsarPath, asarBuf);
        completedFiles += 1;
      }

      onStatus({
        stage: 'downloading',
        versionName: plan.versionName,
        percent: 100,
        completedFiles: totalFiles,
        totalFiles,
        receivedBytes: plan.totalBytes,
        totalBytes: plan.totalBytes,
      });

      onStatus({
        stage: 'applying',
        versionName: plan.versionName,
      });

      const stateData = {
        version: plan.version,
        versionName: plan.versionName,
        patchRev: plan.patchRev,
        appliedAt: new Date().toISOString(),
      };
      const stateFile = join(resolvedGamePath, '.hotupdate-state.json');
      const stateJson = JSON.stringify(stateData, null, 2);

      if (!plan.needsEngineSwap) {
        for (const mv of stagedMoves) {
          moveFileReplace(mv.src, mv.dest);
        }
        for (const rel of plan.deletions) {
          if (isSafeRelativePath(rel)) {
            rmSync(join(resolvedGamePath, rel), { force: true });
          }
        }
        writeFileSync(stateFile, stateJson, 'utf8');
        rmSync(stagingDir, { force: true, recursive: true });

        const result = {
          status: 'ready-reload',
          versionName: plan.versionName,
          changedCount: plan.downloads.length + plan.deletions.length,
        };
        onStatus({ stage: 'ready-reload', ...result });
        return result;
      }

      // Deferred engine + game swap (app.asar is locked while Electron runs)
      const pendingDir = join(resolvedGamePath, '.hotupdate-pending');
      rmSync(pendingDir, { force: true, recursive: true });
      mkdirSync(pendingDir, { recursive: true });

      const appAsarNew = join(dirname(appAsarPath), 'app.asar.new');
      moveFileReplace(stagedAsarPath, appAsarNew);

      const pendingMoves = [];
      for (const mv of stagedMoves) {
        const relFromStaging = mv.src.slice(join(stagingDir, 'game').length + 1);
        const pendingSrc = join(pendingDir, 'game', relFromStaging);
        moveFileReplace(mv.src, pendingSrc);
        pendingMoves.push({ src: pendingSrc, dest: mv.dest });
      }
      const pendingDeletions = plan.deletions
        .filter((rel) => isSafeRelativePath(rel))
        .map((rel) => join(resolvedGamePath, rel));

      const planPath = join(pendingDir, 'plan.json');
      writeFileSync(
        planPath,
        JSON.stringify(
          {
            version: plan.version,
            patchRev: plan.patchRev,
            versionName: plan.versionName,
            targetAsarSha256: String(
              plan.engineAsar?.sha256 || '',
            ).toLowerCase(),
            appAsarNew,
            appAsarTarget: appAsarPath,
            pendingDir,
            moves: pendingMoves,
            deletions: pendingDeletions,
            stateFile,
            stateJson,
          },
          null,
          2,
        ),
        'utf8',
      );
      rmSync(stagingDir, { force: true, recursive: true });
      deferredPlanPath = planPath;
      deferredVersionName = plan.versionName;
      deferredChangedCount =
        plan.downloads.length + plan.deletions.length + 1;

      const result = {
        status: 'ready-restart',
        versionName: plan.versionName,
        changedCount: plan.downloads.length + plan.deletions.length + 1,
        hasEngineUpdate: true,
        planPath,
      };
      onStatus({ stage: 'ready-restart', ...result });
      return result;
    } catch (err) {
      rmSync(stagingDir, { force: true, recursive: true });
      logger.warn?.('[hot-updater] update failed:', err?.message || err);
      onStatus({
        stage: 'error',
        versionName: plan.versionName,
        message: err?.message || String(err),
      });
      return { status: 'error', message: err?.message || String(err) };
    }
  }

  function checkAndDownload(args) {
    if (inFlightPromise) return inFlightPromise;
    inFlightPromise = runCheckAndDownload(args)
      .catch((err) => {
        logger.warn?.('[hot-updater] check failed:', err?.message || err);
        if (args?.manual) {
          onStatus({
            stage: 'error',
            versionName: '',
            message: err?.message || String(err),
          });
        }
        return { status: 'error', message: err?.message || String(err) };
      })
      .finally(() => {
        inFlightPromise = null;
      });
    return inFlightPromise;
  }

  function launchDeferredSwap({ relaunch = false } = {}) {
    if (deferredLaunched || !deferredPlanPath || !existsSync(deferredPlanPath)) {
      return false;
    }
    if (process.platform !== 'win32') {
      return false;
    }
    deferredLaunched = true;
    const scriptPath = join(os.tmpdir(), `maou-hotupdate-swap-${appPid}.ps1`);
    const scriptContent = buildWindowsSwapScript({
      parentPid: appPid,
      planPath: deferredPlanPath,
      exePath,
      workDir: dirname(exePath),
      relaunch: Boolean(relaunch),
    });
    writeFileSync(scriptPath, scriptContent, 'utf8');
    const spec = buildWindowsSwapSpawnSpec(scriptPath);
    const child = spawn(spec.command, spec.args, spec.options);
    child.on('error', (err) => {
      logger.warn?.(
        '[hot-updater] failed to launch deferred swap helper:',
        err?.message || err,
      );
    });
    logger.info?.(
      `[hot-updater] launched deferred swap helper pid=${child.pid || 'unknown'} relaunch=${Boolean(relaunch)}`,
    );
    child.unref();
    return true;
  }

  function applyDeferredAndQuit({ relaunch = true } = {}) {
    launchDeferredSwap({ relaunch });
    quitApp();
  }

  return {
    applyDeferredAndQuit,
    checkAndDownload,
    hasPendingDeferred: () => Boolean(deferredPlanPath && existsSync(deferredPlanPath)),
    launchDeferredSwap,
  };
}

module.exports = {
  buildWindowsSwapScript,
  buildWindowsSwapSpawnSpec,
  computeUpdatePlan,
  createHotUpdater,
  encodeUrlPath,
  hasHotUpdateConfig,
  inspectPendingDeferredPlan,
  isDevWorkspace,
  isSafeRelativePath,
  loadHotUpdateConfig,
  rawExistsSync,
  rawReadFileSync,
  scanLocalTrackedFiles,
  sha256Buffer,
  sha256File,
  withNoAsar,
};
