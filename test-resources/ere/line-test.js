const era = require('#/era-electron');

const lines = require('#/test.kojo');

module.exports = async () => {
  era.drawLine({ content: 'KOJO IF TEST 1' });
  await lines['if']();

  era.drawLine({ content: 'KOJO IF TEST 2' });
  era.set('base:0:体力', 0);
  await lines['if']();
};
