function removeIf(_if) {
  return (
    typeof _if !== 'string' ||
    _if.indexOf('module') !== -1 ||
    _if.indexOf('require') !== -1
  );
}

function parseLine(lines, buttons, filters, isRoot) {
  const mergedLines = lines.reduce((p, c) => {
    if (c !== null) {
      if (removeIf(c.if)) {
        delete c.if;
      }
      if (c.acc !== void 0) {
        if (Array.isArray(p.at(-1)) && p.at(-1)[0].acc !== void 0) {
          p.at(-1).push(c);
        } else {
          p.push([c]);
        }
      } else if (c.random === true) {
        if (Array.isArray(p.at(-1)) && p.at(-1)[0].random === true) {
          p.at(-1).push(c);
        } else {
          p.push([c]);
        }
      } else {
        p.push(c);
      }
    } else {
      p.push(c);
    }
    return p;
  }, []);
  let ret = 'let t;';
  if (isRoot) {
    ret += 'const a=[];';
  }
  for (const l of mergedLines) {
    if (!l || l.lineUp === true) {
      if (l && l.if !== void 0) {
        ret += `if(${l.if})`;
      }
      ret += 'era.println();';
    } else if (l.divider === true) {
      if (l.if !== void 0) {
        ret += `if(${l.if})`;
      }
      const config = { ...l };
      delete config.if;
      delete config.divider;
      ret += `era.drawLine(${JSON.stringify(config)});`;
    } else if (Array.isArray(l)) {
      const buttonGroupKey = `b${Object.keys(buttons).length}`;
      if (l[0].acc !== void 0) {
        const obj = (buttons[buttonGroupKey] = {});
        for (const b of l) {
          while (obj[b.acc] !== void 0) {
            b.acc += 1;
          }
          obj[b.acc] =
            `async ${JSON.stringify(b.acc)}(a,r,d){${parseLine(b.lines || [], buttons, filters)}}`;
          if (b.if !== void 0) {
            ret += `if(${b.if})`;
          }
          ret += `era.printButton(${JSON.stringify(b.content)},${b.acc},{dict:r})`;
          if (b.comment !== void 0) {
            ret += `,era.print(${JSON.stringify(b.comment)},{dict:r});`;
          } else {
            ret += ';';
          }
        }
        if (l[0].key !== void 0) {
          ret += `a.push(a[${JSON.stringify(l[0].key)}]=await era.input());`;
        } else {
          ret += `a.push(await era.input());`;
        }
        ret += `await era.dispatchButton(${buttonGroupKey},a[a.length-1],a,r,d);`;
      } else if (l[0].random === true) {
        const arr = (buttons[buttonGroupKey] = []);
        l.forEach((b) =>
          arr.push(
            `async(a,r,d)=>{${parseLine(b.lines || [], buttons, filters)}}`,
          ),
        );
        filters[buttonGroupKey] = l.map(
          (b) => `(d)=>${b.if !== void 0 ? `(${b.if})` : true}`,
        );
        ret += `t=${buttonGroupKey}.filter((_,i)=>${buttonGroupKey}f[i](d));await (t[Math.floor(t.length*Math.random())]||${buttonGroupKey}[Math.floor(${buttonGroupKey}.length*Math.random())])(a,r,d);`;
      }
    } else if (Array.isArray(l.lines)) {
      if (l.if !== void 0) {
        ret += `if(${l.if})`;
      }
      ret += `{${parseLine(l.lines, buttons, filters)}}`;
    } else if (l.content !== void 0) {
      if (l.if !== void 0) {
        ret += `if(${l.if})`;
      }
      const config = { ...l };
      delete config.if;
      delete config.content;
      const color = config.color;
      delete config.color;
      Object.keys(config).forEach(
        (k) => (config[k] = JSON.stringify(config[k])),
      );
      if (typeof color === 'string') {
        if (color.startsWith('%')) {
          config.color =
            'd[' + JSON.stringify(color.substring(1, color.length - 1)) + ']';
        } else {
          config.color = JSON.stringify(color);
        }
      }
      ret += `await era.printAndWait(${JSON.stringify(l.content)},{${Object.entries(
        config,
      )
        .map(([k, v]) => `${JSON.stringify(k)}:${v},`)
        .join('')}dict:r});`;
    } else {
      ret += `await era.printAndWait(${JSON.stringify(l)},{dict:r});`;
    }
  }
  if (isRoot) {
    ret += `return a;`;
  }
  return ret;
}

function parseSyncLine(lines, buttons, filters) {
  const mergedLines = lines.reduce((p, c) => {
    if (c !== null) {
      if (removeIf(c.if)) {
        delete c.if;
      }
      if (c.random === true) {
        if (Array.isArray(p.at(-1)) && p.at(-1)[0].random === true) {
          p.at(-1).push(c);
        } else {
          p.push([c]);
        }
      } else {
        p.push(c);
      }
    } else {
      p.push(c);
    }
    return p;
  }, []);
  let ret = 'let t;';
  for (const l of mergedLines) {
    if (!l || l.lineUp === true) {
      if (l && l.if !== void 0) {
        ret += `if(${l.if})`;
      }
      ret += 'era.println();';
    } else if (l.divider === true) {
      if (l.if !== void 0) {
        ret += `if(${l.if})`;
      }
      const config = { ...l };
      delete config.if;
      delete config.divider;
      ret += `era.drawLine(${JSON.stringify(config)});`;
    } else if (Array.isArray(l) && l[0].random === true) {
      const buttonGroupKey = `b${Object.keys(buttons).length}`;
      const arr = (buttons[buttonGroupKey] = []);
      l.forEach((b) =>
        arr.push(`(r,d)=>{${parseSyncLine(b.lines || [], buttons, filters)}}`),
      );
      filters[buttonGroupKey] = l.map(
        (b) => `(d)=>${b.if !== void 0 ? `(${b.if})` : true}`,
      );
      ret += `t=${buttonGroupKey}.filter((_,i)=>${buttonGroupKey}f[i](d));(t[Math.floor(t.length*Math.random())]||${buttonGroupKey}[Math.floor(${buttonGroupKey}.length*Math.random())])(r,d);`;
    } else if (Array.isArray(l.lines)) {
      if (l.if !== void 0) {
        ret += `if(${l.if})`;
      }
      ret += `{${parseSyncLine(l.lines, buttons, filters)}}`;
    } else if (l.acc === void 0 && l.content !== void 0) {
      if (l.if !== void 0) {
        ret += `if(${l.if})`;
      }
      const config = { ...l };
      delete config.if;
      delete config.content;
      const color = config.color;
      delete config.color;
      Object.keys(config).forEach(
        (k) => (config[k] = JSON.stringify(config[k])),
      );
      if (typeof color === 'string') {
        if (color.startsWith('%')) {
          config.color =
            'd[' + JSON.stringify(color.substring(1, color.length - 1)) + ']';
        } else {
          config.color = JSON.stringify(color);
        }
      }
      ret += `era.print(${JSON.stringify(l.content)},{${Object.entries(config)
        .map(([k, v]) => `${JSON.stringify(k)}:${v},`)
        .join('')}dict:r});`;
    } else if (typeof l === 'string') {
      ret += `era.print(${JSON.stringify(l)},{dict:r});`;
    }
  }
  return ret;
}

function parseKojo(yamlObject) {
  /** @type {Record<string,string>} */
  const out = {};
  /** @type {Record<string,Record<string,string>>} */
  const buttons = {};
  /** @type {Record<string,string[]>} */
  const filters = {};
  for (const k in yamlObject) {
    const lines = yamlObject[k];
    if (Array.isArray(lines)) {
      out[k] =
        `async ${JSON.stringify(k)}(r,d){${parseLine(lines, buttons, filters, true)}}`;
    } else if (lines && Array.isArray(lines.lines)) {
      if (lines.sync === true) {
        out[k] =
          `${JSON.stringify(k)}:(()=>{const f=(r,d)=>{${parseSyncLine(lines.lines, buttons, filters)}};`;
      } else {
        out[k] =
          `${JSON.stringify(k)}:(()=>{const f=async(r,d)=>{${parseLine(lines.lines, buttons, filters, true)}};`;
      }
      Object.entries(lines)
        .filter(([t]) => t !== 'lines' && t !== 'sync')
        .forEach(([t, v]) => (out[k] += `f.${t}=${JSON.stringify(v)};`));
      out[k] += 'return f})()';
    }
  }
  return `${Object.entries(filters)
    .map(([b, l]) => `const ${b}f=[${l.join(',')}]`)
    .join(';')};${Object.entries(buttons)
    .map(([b, l]) =>
      Array.isArray(l)
        ? `const ${b}=[${l.join(',')}]`
        : `const ${b}={${Object.values(l).join(',')}}`,
    )
    .join(
      ';',
    )};module.exports=era.proxyKojo({${Object.values(out).join(',')}});`;
}

module.exports = parseKojo;
