# 交互模式调研报告（scout-interactions 交卷存档）

> 三页实验与 hero 演示的交互选型依据。原则：首屏就有能玩的东西；零后端、零付费 API；模拟数据必须标注。

## A. 首页"活的小样例"清单（纯前端可行）

| 做法 | 参考来源 | 难度/代码量 |
|---|---|---|
| A1 输入实时切彩色 token 方块 + 计数（防抖） | TikTokenizer | 低 / JS 100-200 行 |
| A2 温度滑块实时改概率条形图（硬编码 logits，exp(logit/T) 归一） | Transformer Explainer | 低 / 150-250 行 |
| A3 两词注意力连线 SVG，线宽/透明度=权重（手工矩阵） | LLM Attention Lab | 中 / 200-350 行 |
| A4 打字机逐 token 生成动画（标注"预写演示"） | Transformer Explainer | 低 / 80-120 行 |
| A5 抽签采样动画 + 频次直方图逼近分布 | Seeing Theory | 中 / 200-300 行 |
| A6 滚动叙事（sticky + IntersectionObserver，无需库） | MLU-Explain | 中 / 100-200 行 |
| A7 "弄不坏"文案 + 默认态自动演示 + "换一句试试" | Playground | 低 / 纯文案 |

放弃/降级：真 GPT-2 浏览器推理（ONNX 大权重）→ 硬编码 logits + 教学模拟徽标；真实分词器词表（1-2MB×多厂商）→ 自写规则分词 + 明确标"近似演示"，可信度标签学 TikTokenizer 的 exact/estimate/reference；浏览器内训练 nn、对话/生图/联网 → 不做。

## B. 三个实验页交互建议

### 页 1 Token 切分
1. 实时 token 方块 + token/字符/单词三计数器（低，100-200 行）
2. 悬停 token 显示构成说明 + "显示空格"开关（`·` 可视化）（低，60-100 行）
3. 可信度三级标签固定显示（低，30-50 行）
4. 一键填入对照样本：成语、英文生僻词、数字串、emoji——制造"一个汉字≠一个 token"的惊讶点（低，50-80 行）
5. 页首固定徽标"教学模拟分词器"+ 页尾链官方工具验证（纯文案）

### 页 2 温度与随机性
1. 温度滑块 0-2 + 语义标签（"0.2 几乎必选/1.0 标准/1.8 靠运气"）+ 条形图即时重算（低，150-250 行）
2. "抽一次"采样按钮 + 连抽 10/100 次直方图逼近分布（中，200-300 行）
3. Top-k/Top-p 联动：被裁候选置灰虚线框（低-中，100-150 行）
4. 低温 vs 高温双栏预写文风对照（标注预写）（中，150-200 行）
5. "查看数学"折叠层：logits→÷T→softmax→概率（低，50-80 行）

### 页 3 注意力
1. SVG 注意力连线 + hover 高亮出边；移动端支持点击固定（中，200-350 行）
2. 预设场景切换（Winograd 例句："累了的动物 vs 宽的马路"）（中）
3. N×N 热力图矩阵 + hover 展开逐步算式 + 一句人话结论（中，250-400 行）
4. 注意力温度滑块 0.1 锐利 / 2.5 弥散（低-中，60-100 行）
5. 防伪声明："权重矩阵为手工构造的教学模拟，非真实模型计算结果"（纯文案）

## C. 排期参考

- 首版组合：hero A1+A2+A3 三件套；三页各取低难度条目打底，中难度二期。
- 全站统一防伪规范：每个可视化角落常驻「教学模拟」徽标 + 可信度三级标签 + 「查看数学」折叠层。

## D. 来源

https://poloclub.github.io/transformer-explainer/ · https://mlu-explain.github.io/ · https://playground.tensorflow.org/ · https://pair.withgoogle.com/explorables/ · https://martianunlimited.github.io/llm_attention/ · https://seeing-theory.brown.edu/ · https://tiktokenizer.com/ · https://github.com/dqbd/tiktokenizer · https://github.com/dqbd/tiktoken · https://dl.acm.org/doi/full/10.1145/3772318.3791725 · https://github.com/aws-samples/aws-mlu-explain · https://jalammar.github.io/illustrated-transformer/
