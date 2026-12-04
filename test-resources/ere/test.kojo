test:
  - 测试口上
  -
  - 这是第一行
  - 这是第二行
  -
  - acc: 0
    content: 点击继续
  -
  - color: '#ffffa0'
    content: 这是第三行
  - content:
      - 这是
      - fontWeight: bold
        content: 第四行
  -
  - acc: 0
    content: 按钮1
    lines:
      - 点了按钮1
      - 然后发生了什么？
      -
      - acc: 0
        content: 点击继续
      -
      - 请继续
  - acc: 100
    content: 按钮2
    lines:
      - 点了按钮2
      - 然后什么都没有发生
  -
  - 测试结束

if:
  - 测试完整差分
  - content:
      - color: '#a0ffff'
        content: 测试
      - 测试
  - if: era.get('base:0:体力') === 0
    acc: 0
    content: 体力归零，方可见我
  - if: era.get('base:0:0') > 0
    acc: 1
    comment: comment:体力不为零
    content: 体力不为零，结束测试

diff:
  - 测试差分
  - %NAME%，你好！
  -
  - acc: 0
    content: 你好，我是 %NAME%
    lines:
      -
      - content:
          - 幸会，%NAME%
      - 再见！
  -
  - 测试结束

sync:
  sync: true
  lines:
    - divider: true
      content: 测试分割线
      position: left
    - 测试条件随机
    - random: true
      if: era.get('base:0:气力') > 500
      lines:
        - color: %-color-%
          content: 我还有气力！
    - random: true
      if: era.get('base:0:气力') > 500
      lines:
        - color: %-color-%
          content: 我生龙活虎！
    - random: true
      if: era.get('base:0:气力') <= 500
      lines:
        - 我没劲了！
    - random: true
      if: era.get('base:0:气力') <= 500
      lines:
        - 好累啊！

key:
  title: key
  lines:
    - acc: 1
      content: 开始
      lines:
        - 测试开始
        - 返回内容应该有名为 C 的键
        - acc: 1
          key: C
          content: C1
        - acc: 2
          content: C2
    - acc: 2
      content: 停止