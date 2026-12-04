import path from 'node:path';

import Module from 'node:module';

// Vitest resolves `@/...` for ESM imports via `resolve.alias`, but the engine's
// main-process code is CommonJS and calls `require('@/...')`, which Node resolves
// on its own. Patch the resolver so those requires hit `engine/src` too.
const srcDir = path.resolve(import.meta.dirname, 'src');
const originalResolve = Module._resolveFilename;

Module._resolveFilename = function resolveFilename(request, ...rest) {
  if (typeof request === 'string' && request.startsWith('@/')) {
    request = path.resolve(srcDir, request.slice(2));
  }
  return originalResolve.call(this, request, ...rest);
};
