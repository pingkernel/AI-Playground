# 视觉调研报告（scout-taste 交卷存档）

> 首页重设计的验收标准来源之一。调研对象：Transformer Explainer、MLU-Explain、PAIR Explorables、TensorFlow Playground、distill.pub、Linear、3Blue1Brown、TikTokenizer（侧写）。

## 设计要点（12 条）

1. **Hero 即活演示**：首屏顶部直接放可交互演示，3 秒内产生"第一次亲手触发 AI"的体验（Transformer Explainer / Playground）。
2. **"玩不坏"承诺文案**：CTA 下加一行小字消解心理门槛（学 Playground "You can't break it"）。
3. **卡片缩略图 = 内容预告**：卡顶放实验成果的 SVG 预览（token 色块/概率条形/注意力连线），禁止装饰图（MLU-Explain）。
4. **副标题用提问，主标题保持名词**：问题句制造认知缺口（PAIR 风格）。
5. **双色纪律**：全站一暖一冷两种强调色，图表复用同一对；token 块用同色系透明度阶梯循环，花而不乱。
6. **数字旁标可信度徽章**：「实时计算 / 演示数据 / 近似值」三档（学 TikTokenizer exact/estimated/reference）；页脚写明"所有计算都在浏览器本地完成"。
7. **讲解顺序公式**：一句话结论 → 生活比喻（输入法联想/九宫格等本土语境）→ 玩 → 分步编号。
8. **Hero 纵向公式（Linear）**：眉题 → 两行短标题 → 副 CTA 并排 → 演示框。
9. **留白节奏**：桌面区块间 96px、卡片间 24px、卡内 24px；移动端区块 56px。忌均匀 32px。
10. **微交互三件套 ≤200ms**：卡片 hover 边框亮 + translateY(-2px)；箭头链接 hover 位移 3px；尊重 prefers-reduced-motion。
11. **不可见的东西画出来**：空格显示 `⋅`、token 标数字 ID（TikTokenizer）。
12. **冷蓝黑底 + 暖橙点睛**：科技感来自底色色温和亮度分层，不来自渐变光晕；强调色只出现在链接/主按钮/徽章/图表高亮。

## Tokens 建议值

```css
:root {
  --bg: #0B0E14; --surface: #151A23; --border: #262D3A;
  --text: #E8ECF4; --text-muted: #93A0B4;
  --accent: #6C9EFF; --accent-2: #FFB454;
}
```
- hover 变体提亮 15%；token 色阶 rgba 0.08~0.32 循环
- 状态色 #5BC898 / #F27979 仅表单校验
- 字体栈 `"PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", system-ui`；数字/编号等宽

## 版式基准

- 容器 1120px 居中。Hero：`grid 7fr/5fr`、padding 96px 0；H1 `clamp(40px,4.5vw,56px)`/行高 1.2；副标题 17px/1.75；主按钮 48px 高、圆角 10px、accent 底 + 深字。
- 卡片：3 列 grid gap 24px；缩略图 168px 高；编号 12px 等宽强调色；标题 20px；问题副标题 14px/1.6。
- 移动端：hero 64/48px 留白、H1 30px、按钮全宽堆叠、卡片单列 gap 16px、缩略图 120px。

## 来源

https://poloclub.github.io/transformer-explainer/ · https://mlu-explain.github.io/ · https://pair.withgoogle.com/explorables/ · https://playground.tensorflow.org/ · https://distill.pub/ · https://linear.app/ · https://www.3blue1brown.com/ · https://tiktokenizer.com/（侧写）
