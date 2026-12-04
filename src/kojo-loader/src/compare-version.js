// 版本号按数值分段比较：a > b 返回正数，a < b 返回负数，相等返回 0；kojo-loader 与 engine 共用
module.exports = (a, b) => {
  const x = String(a).split('.');
  const y = String(b).split('.');
  for (let i = 0; i < x.length || i < y.length; i++) {
    const d = (+x[i] || 0) - (+y[i] || 0);
    if (d) {
      return d;
    }
  }
  return 0;
};
