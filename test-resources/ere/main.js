const era = require('#/era-electron');

const line_test = require('#/line-test');

const lines = require('#/test.kojo');

const perfTestCounts = 1000000;

module.exports = async () => {
  let flag = true;
  while (flag) {
    await era.clear();
    era.print('Choose test case:');
    era.printButton('Line Count', 0);
    era.printButton('Resource', 1);
    era.printButton('Blank', 2);
    era.printButton('Performance', 3);
    era.printButton('Kojo', 4);
    era.printButton('Offset & Width', 5);
    era.printButton('Kojo Key', 6);
    era.printButton('Gutter', 7);
    let curr = 0;
    let current;
    let delta;
    let temp;
    switch (await era.input()) {
      case 0:
        curr = era.getLineCount();
        era.drawLine({ content: 'LINE COUNT TEST' });
        era.logger.assert(era.print('line 0', { isParagraph: true }), curr + 2);
        era.logger.assert(
          await era.printAndWait('line 1', { isParagraph: true }),
          curr + 3,
        );
        era.logger.assert(era.replaceText('line 1 replaced'), curr + 3);
        era.logger.assert(era.println(), curr + 4);
        era.printButton('line 3', 1);
        era.printButton('line 4', 2);
        await era.input({ hideInput: true });
        era.logger.assert(era.getLineCount(), curr + 6);
        await era.clear(2);
        era.logger.assert(era.getLineCount(), curr + 4);
        era.print('test done!');
        break;
      case 1:
        era.playMusic('test');
        break;
      case 2:
        era.drawLine({ content: 'BLANK TEST' });
        era.print('check collapsing...');
        era.println();
        era.println();
        era.println();
        era.drawLine();
        era.drawLine();
        era.drawLine();
        era.println();
        era.print('');
        era.println();
        era.drawLine();
        era.drawLine();
        era.drawLine();
        era.drawLine();
        era.drawLine();
        era.println();
        era.println();
        era.print([]);
        era.println();
        era.println();
        era.println();
        era.println();
        era.println();
        era.println();
        era.println();
        era.println();
        era.println();
        era.print('check done!');
        break;
      case 3:
        era.drawLine({ content: 'PERFORMANCE TEST' });
        current = new Date().getTime();
        for (let i = 0; i < perfTestCounts; ++i) {
          era.get('base:0:体力');
        }
        delta = new Date().getTime() - current;
        era.print(
          `${perfTestCounts.toLocaleString()} get api calls: ${delta.toLocaleString()}ms, ${(delta / perfTestCounts).toFixed(2)}ms/per call`,
          { flush: true },
        );
        current = new Date().getTime();
        for (let i = 0; i < perfTestCounts; ++i) {
          era.set('base:0:体力', 1000 - i);
        }
        delta = new Date().getTime() - current;
        era.print(
          `${perfTestCounts.toLocaleString()} set api calls: ${delta.toLocaleString()}ms, ${(delta / perfTestCounts).toFixed(2)}ms/per call`,
          { flush: true },
        );
        current = new Date().getTime();
        for (let i = 0; i < perfTestCounts; ++i) {
          era.add('base:0:体力', 1);
        }
        delta = new Date().getTime() - current;
        era.print(
          `${perfTestCounts.toLocaleString()} add api calls: ${delta.toLocaleString()}ms, ${(delta / perfTestCounts).toFixed(2)}ms/per call`,
          { flush: true },
        );
        break;
      case 4:
        era.drawLine({ content: 'KOJO TEST' });
        era.print('\n按钮点击列表：' + JSON.stringify(await lines['test']()));

        await line_test();

        era.drawLine({ content: 'KOJO DIFF TEST 1' });
        await lines['diff']({ NAME: era.get('callname:0:-1') });

        era.drawLine({ content: 'KOJO DIFF TEST 2' });
        era.print(
          '设置 callname:0:-1 为 ' + era.set('callname:0:-1', '玩家先生'),
          {
            fontSize: '0.75rem',
          },
        );
        await lines['diff']({ NAME: era.get('callname:0:-1') });

        era.drawLine({ content: 'KOJO SYNC & RANDOM TEST 1' });
        era.set('base:0:气力', 600);
        lines['sync']({ '-color-': 'red' });

        era.drawLine({ content: 'KOJO DIFF & RANDOM TEST 2' });
        era.set('base:0:气力', 400);
        lines['sync']();
        break;
      case 5:
        era.print('Offset 0, Width: 24');
        await era.waitAnyKey();
        era.setOffset(8);
        era.setWidth(8);
        await era.printAndWait('Offset 8, Width: 8');
        await era.printAndWait('Offset 0, Width: 16', {
          align: 'right',
          offset: 0,
          width: 16,
        });
        era.setOffset(0);
        era.setWidth(24);
        await era.printAndWait('Offset 0, Width: 24');
        break;
      case 6:
        era.print(lines['key'].title);
        temp = await lines['key']();
        await era.printAndWait('结果：' + temp['C']);
        break;
      case 7:
        for (const gutter of [0, 5, 10, 20]) {
          era.drawLine({ content: `GUTTER ${gutter}: full-width progress` });
          era.printMultiColumns(
            [
              {
                type: 'progress',
                percentage: 60,
                inContent: '60%',
                config: { barWidth: 24 },
              },
            ],
            { gutter },
          );
          era.drawLine({
            content: `GUTTER ${gutter}: two half-width progress`,
          });
          era.printMultiColumns(
            [
              {
                type: 'progress',
                percentage: 40,
                inContent: '40%',
                config: { barWidth: 12 },
              },
              {
                type: 'progress',
                percentage: 80,
                inContent: '80%',
                config: { barWidth: 12 },
              },
            ],
            { gutter },
          );
          era.drawLine({
            content: `GUTTER ${gutter}: col of full-width progress`,
          });
          era.printInColRows({
            columns: [
              {
                type: 'progress',
                percentage: 100,
                inContent: '100%',
                config: { barWidth: 24, gutter },
              },
            ],
            config: {},
          });
        }
        era.drawLine({ content: 'natural overflow (should still scroll)' });
        era.printButton(
          '这是一行特别特别特别特别特别特别特别特别特别特别特别长的按钮文字',
          0,
        );
        break;
    }
    await era.waitAnyKey();
  }
};
