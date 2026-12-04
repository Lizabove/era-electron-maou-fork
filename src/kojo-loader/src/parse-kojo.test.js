import { describe, expect, it } from 'vitest';

const parseKojo = require('./parse-kojo');

describe('parse-kojo', () => {
  it('wraps everything in era.proxyKojo and returns the button values', () => {
    const out = parseKojo({ demo: ['hi'] });
    expect(out).toContain('module.exports=era.proxyKojo(');
    expect(out).toContain('async "demo"(r,d)');
    expect(out).toContain('const a=[];');
    expect(out).toContain('await era.printAndWait("hi",{dict:r});');
    expect(out).toContain('return a;');
  });

  it('renders plain lines, dividers and line breaks', () => {
    expect(parseKojo({ d: [{ divider: true }] })).toContain(
      'era.drawLine({});',
    );
    expect(parseKojo({ l: [null] })).toContain('era.println();');
    expect(parseKojo({ c: [{ content: 'msg', color: 'red' }] })).toContain(
      'await era.printAndWait("msg",{"color":"red",dict:r});',
    );
  });

  it('groups buttons and de-duplicates accelerators', () => {
    const out = parseKojo({
      b: [
        { acc: 0, content: 'A' },
        { acc: 0, content: 'B' },
      ],
    });
    expect(out).toContain('era.printButton("A",0,{dict:r})');
    expect(out).toContain('era.printButton("B",1,{dict:r})');
    expect(out).toContain('await era.dispatchButton(b0,');
  });

  it('builds random line groups with filters', () => {
    const out = parseKojo({
      r: [
        { lines: ['x'], random: true },
        { lines: ['y'], random: true },
      ],
    });
    expect(out).toContain('b0f');
    expect(out).toContain('.filter((_,i)=>b0f[i](d))');
    expect(out).toContain('Math.random()');
  });

  it('compiles sync篇目 to a sync factory and async lines to an async factory', () => {
    const sync = parseKojo({ s: { lines: ['x'], sync: true, title: 'T' } });
    expect(sync).toContain('const f=(r,d)=>{');
    expect(sync).toContain('f.title="T";');
    expect(sync).toContain('return f})()');

    const asyncOut = parseKojo({ n: { lines: ['x'] } });
    expect(asyncOut).toContain('const f=async(r,d)=>{');
  });
});
