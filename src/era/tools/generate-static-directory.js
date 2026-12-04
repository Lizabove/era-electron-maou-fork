const { existsSync, mkdirSync, writeFileSync } = require('fs');
const { join } = require('path');

/**
 * @this Era
 * @param {string} format
 * @param {boolean} translate
 */
function generateStaticDirectory(format, translate) {
  if (format === this.config.system.static) {
    this.api.notify('不能覆盖当前读取的静态数据文件！', '警告', 'warning');
    return;
  }
  const generatedFiles = [],
    tables = [];
  Object.entries(this.fieldNames).forEach(([k, v]) => {
    if (k === 'juel') {
      tables.push(['param', v]);
    } else {
      tables.push([k, v]);
    }
  });
  const callnames = Object.entries(
      this.staticData.relationship.callname,
    ).reduce((p, [k, v]) => {
      const [aim, target] = k.split('|');
      (p[aim] ||= {})[target] = v;
      return p;
    }, {}),
    relations = Object.entries(this.staticData.relationship.relation).reduce(
      (p, [k, v]) => {
        const [aim, target] = k.split('|');
        (p[aim] ||= {})[target] = v;
        return p;
      },
      {},
    );
  const directoryPath = join(this.oldPath, format);
  if (!existsSync(directoryPath)) {
    mkdirSync(directoryPath);
  }
  const charaPath = join(directoryPath, 'chara');
  if (!existsSync(charaPath)) {
    mkdirSync(charaPath);
  }
  {
    const fileName = join(directoryPath, '_config.json');
    let sys_static =
      this.config.system !== undefined ? this.config.system.static : undefined;
    if (this.config.system !== undefined) {
      sys_static = this.config.system.static;
      delete this.config.system.static;
    }
    writeFileSync(fileName, JSON.stringify(this.config, undefined, 2));
    if (sys_static !== undefined) {
      this.config.system.static = sys_static;
    }
    generatedFiles.push(fileName);
  }
  {
    const fileName = join(directoryPath, '_fixed.json');
    writeFileSync(fileName, JSON.stringify(this.fixedConfig, undefined, 2));
    generatedFiles.push(fileName);
  }
  switch (format) {
    case 'csv':
      {
        const fileName = join(directoryPath, 'gamebase.' + format);
        writeFileSync(
          fileName,
          Object.entries(this.staticData.gamebase).reduce(
            (p, [k, v]) => `${p}${k},${v}\n`,
            '',
          ),
        );
        generatedFiles.push(fileName);
      }
      if (this.staticData._replace !== undefined) {
        const fileName = join(directoryPath, '_replace.' + format);
        writeFileSync(
          fileName,
          Object.entries(this.staticData._replace).reduce(
            (p, [k, v]) => `${p}${k},${v}\n`,
            '',
          ),
        );
        generatedFiles.push(fileName);
      }
      for (const [name, table] of tables) {
        const fileName = join(directoryPath, name + '.' + format);
        writeFileSync(
          fileName,
          name === 'item'
            ? Object.entries(table).reduce(
                (p, [k, v]) =>
                  `${p}${k},${v.n},${this.staticData.item.price[k]}\n`,
                '',
              )
            : Object.entries(table).reduce(
                (p, [k, v]) => `${p}${k},${v.n}\n`,
                '',
              ),
        );
        generatedFiles.push(fileName);
      }
      if (this.staticData.chara !== undefined) {
        Object.values(this.staticData.chara).forEach((c) => {
          const fileName = join(charaPath, 'chara' + c.id + '.' + format);
          let output = '';
          Object.entries(c).forEach(([k, v]) => {
            const { t: table, tn: tableName } = translate
              ? k === 'juel'
                ? { t: this.fieldNames.juel, tn: 'jewel' }
                : { t: this.fieldNames[k], tn: k }
              : { t: {}, tn: k };
            if (typeof v === 'object') {
              Object.entries(v).forEach(
                ([pn, pv]) =>
                  (output += `${tableName},${table[pn] !== undefined ? table[pn].n : pn},${pv}\n`),
              );
            } else {
              output += `${tableName},${v}\n`;
            }
          });
          if (callnames[c.id] !== undefined) {
            Object.entries(callnames[c.id]).forEach(
              ([id, callname]) => (output += `callname_to,${id},${callname}\n`),
            );
          }
          if (relations[c.id] !== undefined) {
            Object.entries(relations[c.id]).forEach(
              ([id, relation]) => (output += `relation,${id},${relation}\n`),
            );
          }
          writeFileSync(fileName, output);
          generatedFiles.push(fileName);
        });
      }
      break;
    case 'json':
      {
        const fileName = join(directoryPath, 'gamebase.' + format);
        writeFileSync(
          fileName,
          JSON.stringify(this.staticData.gamebase, undefined, 2),
        );
        generatedFiles.push(fileName);
      }
      if (this.staticData._replace !== undefined) {
        const fileName = join(directoryPath, '_replace.' + format);
        writeFileSync(
          fileName,
          JSON.stringify(this.staticData._replace, undefined, 2),
        );
        generatedFiles.push(fileName);
      }
      for (const [name, table] of tables) {
        const fileName = join(directoryPath, name + '.' + format);
        const output = {};
        if (name === 'item') {
          Object.entries(table).forEach(
            ([k, v]) =>
              (output[v.n] = {
                id: Number(k),
                name: v.k,
                price: this.staticData.item.price[k],
              }),
          );
        } else {
          Object.entries(table).forEach(
            ([k, v]) => (output[v.n] = { id: Number(k), name: v.k, type: v.t }),
          );
        }
        writeFileSync(fileName, JSON.stringify(output, undefined, 2));
        generatedFiles.push(fileName);
      }
      if (this.staticData.chara !== undefined) {
        Object.values(this.staticData.chara).forEach((c) => {
          const fileName = join(charaPath, 'chara' + c.id + '.' + format);
          const output = {};
          Object.entries(c).forEach(([k, v]) => {
            const { t: table, tn: tableName } = translate
              ? k === 'juel'
                ? { t: this.fieldNames.juel, tn: 'jewel' }
                : { t: this.fieldNames[k], tn: k }
              : { t: {}, tn: k };
            if (typeof v === 'object') {
              const tmp = {};
              Object.entries(v).forEach(
                ([pn, pv]) =>
                  (tmp[table[pn] !== undefined ? table[pn].n : pn] = pv),
              );
              output[tableName] = tmp;
            } else {
              output[tableName] = v;
            }
          });
          output.callname_to = callnames[c.id];
          output.relation = relations[c.id];
          writeFileSync(fileName, JSON.stringify(output, undefined, 2));
          generatedFiles.push(fileName);
        });
      }
      break;
    case 'yml':
      {
        const fileName = join(directoryPath, 'gamebase.' + format);
        writeFileSync(
          fileName,
          Object.entries(this.staticData.gamebase).reduce(
            (p, [k, v]) => `${p}${k}: ${v}\n`,
            '',
          ),
        );
        generatedFiles.push(fileName);
      }
      if (this.staticData._replace !== undefined) {
        const fileName = join(directoryPath, '_replace.' + format);
        writeFileSync(
          fileName,
          Object.entries(this.staticData._replace).reduce(
            (p, [k, v]) => `${p}${k}: ${v}\n`,
            '',
          ),
        );
        generatedFiles.push(fileName);
      }
      for (const [name, table] of tables) {
        const fileName = join(directoryPath, name + '.' + format);
        writeFileSync(
          fileName,
          name === 'item'
            ? Object.entries(table).reduce(
                (p, [k, v]) =>
                  `${p}${v.n}:\n  id: ${k}\n  name: ${JSON.stringify(v.k)}\n  price: ${this.staticData.item.price[k]}\n`,
                '',
              )
            : Object.entries(table).reduce(
                (p, [k, v]) =>
                  `${p}${v.n}:\n  id: ${k}\n  name: ${JSON.stringify(v.k)}\n  type: ${JSON.stringify(v.t)}\n`,
                '',
              ),
        );
        generatedFiles.push(fileName);
      }
      if (this.staticData.chara !== undefined) {
        Object.values(this.staticData.chara).forEach((c) => {
          const fileName = join(charaPath, 'chara' + c.id + '.' + format);
          let output = '';
          Object.entries(c).forEach(([k, v]) => {
            const { t: table, tn: tableName } = translate
              ? k === 'juel'
                ? { t: this.fieldNames.juel, tn: 'jewel' }
                : { t: this.fieldNames[k], tn: k }
              : { t: {}, tn: k };
            if (typeof v === 'object') {
              output += `${tableName}: \n`;
              Object.entries(v).forEach(
                ([pn, pv]) =>
                  (output += `  ${table[pn] !== undefined ? table[pn].n : pn}: ${k === 'cstr' ? JSON.stringify(pv) : pv}\n`),
              );
            } else if (
              tableName === 'callname' &&
              callnames[c.id] !== undefined
            ) {
              output += `callname: ${JSON.stringify(v)}\n`;
            } else {
              output += `${tableName}: ${typeof v === 'string' ? JSON.stringify(v) : v}\n`;
            }
          });
          if (callnames[c.id] !== undefined) {
            output += 'callname_to:\n';
            Object.entries(callnames[c.id]).forEach(
              ([id, callname]) =>
                (output += `  ${id}: ${JSON.stringify(callname)}\n`),
            );
          }
          if (relations[c.id] !== undefined) {
            output += 'relation:\n';
            Object.entries(relations[c.id]).forEach(
              ([id, relation]) => (output += `  ${id}: ${relation}\n`),
            );
          }
          writeFileSync(fileName, output);
          generatedFiles.push(fileName);
        });
      }
  }
  const message = {};
  message['已生成文件列表'] = generatedFiles;
  this.connect('log', { message });
}

module.exports = generateStaticDirectory;
