import { describe, expect, it } from 'vitest';

const validateKojo = require('./validate-kojo');

function run(source) {
  const messages = [];
  validateKojo({}, source, 'f.kojo', (m) => messages.push(m));
  return messages;
}

const has = (messages, fragment) => messages.some((m) => m.includes(fragment));

describe('validate-kojo', () => {
  it('accepts a well-formed file', () => {
    expect(run('ok:\n  - hello\n  - acc: 0\n    content: go\n')).toEqual([]);
  });

  it('reports duplicate top-level names', () => {
    expect(has(run('x:\n  - a\nx:\n  - b\n'), '重名')).toBe(true);
  });

  it('reports a top-level entry without an array or lines', () => {
    expect(has(run('bad: hello\n'), '既不是数组也没有 lines 数组')).toBe(true);
  });

  it('reports duplicate accelerators in a button group', () => {
    const source =
      'dup:\n  - acc: 0\n    content: a\n  - acc: 0\n    content: b\n';
    expect(has(run(source), 'acc 0 重复')).toBe(true);
  });

  it('reports likely key typos', () => {
    const source = 'nm:\n  - ac: 0\n    content: a\n';
    expect(has(run(source), '疑似键名拼写错误')).toBe(true);
  });

  it('reports if-conditions containing module/require', () => {
    const source = 'im:\n  - if: module.x\n    content: a\n';
    expect(has(run(source), '条件会被忽略')).toBe(true);
  });

  it('reports random entries without lines', () => {
    const source = 'rw:\n  - random: true\n    content: a\n';
    expect(has(run(source), 'random: true 但缺少 lines')).toBe(true);
  });

  it('reports buttons without content', () => {
    expect(has(run('ac:\n  - acc: 3\n'), '缺少 content 键')).toBe(true);
  });

  it('never lets a throwing reporter break loading', () => {
    expect(() =>
      validateKojo({}, 'ok:\n  - hi\n', 'f.kojo', () => {
        throw new Error('boom');
      }),
    ).not.toThrow();
  });
});
