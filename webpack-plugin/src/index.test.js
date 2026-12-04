import { describe, expect, it } from 'vitest';

const EreWebpackPlugin = require('./index');
const { checkImport, isToolingPackage, stripSourceMap } = EreWebpackPlugin;

describe('stripSourceMap', () => {
  it('removes a trailing sourceMappingURL comment', () => {
    const out = stripSourceMap('var a=1;\n//# sourceMappingURL=a.js.map');
    expect(out).toContain('var a=1;');
    expect(out).not.toContain('sourceMappingURL');
  });

  it('leaves code without a source map untouched', () => {
    expect(stripSourceMap('var a=1;')).toBe('var a=1;');
  });
});

describe('isToolingPackage', () => {
  it('recognises build-tooling packages and their sub-paths', () => {
    expect(isToolingPackage('core-js')).toBe(true);
    expect(isToolingPackage('@babel/runtime/helpers/x')).toBe(true);
    expect(isToolingPackage('regenerator-runtime')).toBe(true);
  });

  it('rejects game dependencies', () => {
    expect(isToolingPackage('lodash')).toBe(false);
  });
});

describe('checkImport', () => {
  it('allows relative, absolute, aliased and tooling imports', () => {
    expect(checkImport('./x')).toBeNull();
    expect(checkImport('../x')).toBeNull();
    expect(checkImport('/abs/x')).toBeNull();
    expect(checkImport('#/era-electron')).toBeNull();
    expect(checkImport('core-js')).toBeNull();
  });

  it('allows whitelisted builtins', () => {
    expect(checkImport('crypto')).toBeNull();
    expect(checkImport('node:crypto')).toBeNull();
  });

  it('rejects other builtins', () => {
    expect(checkImport('fs')).toBe('游戏不允许加载内置库: fs');
    expect(checkImport('node:fs')).toBe('游戏不允许加载内置库: node:fs');
  });

  it('rejects third-party packages', () => {
    expect(checkImport('lodash')).toBe('游戏不允许加载第三方库: lodash');
  });
});
