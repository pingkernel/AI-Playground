# 实验页实现蓝图 EXPERIMENTS-PLAN v1（2026-12-31）

> 范围：experiments/ 三张页面的实现波开工蓝图。规范依据 docs/DESIGN.md；调研依据 docs/RESEARCH-interactions.md；文案依据 docs/COPY-FINAL.md（最终采用句以它为准）。
> 现状 [实测]：docs/ 已有 DATA-temperature.md；**QA-CHECKLIST.md 与 DATA-attention.md 尚不存在**（下方标「待建」）；experiments/、js/ 目录未建。

## 1) 文件清单与所有权

| 文件 | 状态 | Owner | 批次 | 说明 |
|---|---|---|---|---|
| `js/tokenizer.js` | 新建 | 批 A 实现者 | A | 共享分词模块：确定性切分（中文 2~3 字/英文数字 4 字符/标点独立）+ **ZWJ 合并**（新增，首页现无）+ t0..t5 配色轮换 + 词计数 + 伪 ID 函数 |
| `script.js`（根目录） | 修改 | 批 A 实现者 | A | 首页改为 `import` tokenizer.js（script 标签加 `type="module"`）；删除内联切分逻辑；除新增 ZWJ 合并外行为一致，ZWJ 属修复性变更（👩‍🔬 类序列从拆散变整块） |
| `experiments/token.html` | 新建 | 批 A 实现者（impl-html 启动后移交） | A | 结构六区：页头+教学模拟徽标→一句话结论→比喻卡→演示区→分步讲解→页脚 |
| `experiments/token.js` | 新建 | 批 A 实现者 | A | 演示区全部交互（见 §3） |
| `experiments/temperature.html` | 新建 | impl-html（骨架已交付） | B | 温度实验页骨架 |
| `experiments/temperature.js` | 新建 | impl-tempjs（批 B 已并行开工，规格=temperature.js 接线规格 v1） | B | 读 DATA-temperature.md 的 logits 表驱动可视化 |
| `experiments/attention.html` | 新建 | 批 C 实现者 | C | 注意力实验页骨架 |
| `experiments/attention.js` | 新建 | 批 C 实现者 | C | 读 DATA-attention.md 的权重矩阵驱动可视化；规格=本蓝图 §4-C（impl-html 草案经定稿）+DATA-attention.md 阻塞 |
| `style.css`（根目录） | 追加 | 各批按序 | A→B→C | **结论：并入 style.css，不建 experiments.css**（理由见下） |
| `README.md` | 修改 | 批 A 实现者 | A | 补 file:// 说明与预览指引（`python3 -m http.server`） |
| `docs/DATA-attention.md` | 待建 | 数据作者 | C 前置 | Winograd 等预设例句 + 手工 N×N 权重矩阵 + head 角色说明；**批 C 的硬阻塞** |
| `docs/QA-CHECKLIST.md` | 待建 | QA 波 | 每批验收 | 未建前，验收门暂以 DESIGN.md §7 + 各页规格边界态为准 |

**CSS 结论：并入 style.css 单文件追加。** 理由：①无构建工具静态站，多文件=多请求且易漏引；②三页共享同一批组件（.tok 方块/开关/计数器/徽章/滑块），token 页定义后两页直接复用；③DESIGN.md §0 本就要求 token 单点维护。追加时在文件尾用 `/* ===== experiments ===== */` 注释分区，预计 ~180 行；若未来超 3 页或 400 行再拆。
**JS 模块注意**：统一 `type="module"`（三页都要 import，普通 script 顺序依赖易错）；代价是 file:// 双击打不开——README 需补一行「本地预览 `python3 -m http.server`」，GitHub Pages 为 HTTP 环境不受影响。

## 2) 依赖关系图（先→后）

```
docs/DESIGN.md(token/组件) ──────────────→ 全部页面
js/tokenizer.js ──→ script.js(首页改造) ┐
                ├─→ experiments/token.js ┼─→ 注意力页(C)
                └────────────────────────┘
docs/DATA-temperature.md [已存在] ──→ temperature.js（批 B，与批 A 并行）
docs/DATA-attention.md   [待建!]  ──→ attention.js（批 C，待数据落盘）
style.css experiments 分区 ──→ 三页渲染（批 A 定基础组件，B/C 只追加）
```

**tokenizer.js API 先定稿**（`splitTokens / tokenColorIndex / mockTokenId / countWords / attachTokenDemo` 五个导出；wordCount/pseudoId 作废，命名以 docs/CONTRACT-tokenizer.md 为准），批 A 内其余工作才能并行。

## 3) 每页实现要点（三行摘要）

| 页 | 要点 | 数据来源 | 文案来源 |
|---|---|---|---|
| token 页 | textarea rows=3 maxlength=500 + 彩块实时渲染（120ms debounce、textContent 注入）+ 空格 ␣ 开关与伪 ID 开关 | 无外部数据，纯规则 | 演示区引导语与预设例句（COPY-FINAL §2） |
| token 页 | 三计数器+可信度徽章：实时计算=字符数+词数（蓝）｜近似值=token 数（橙）｜演示数据：本页不出现（档位留给温度/注意力页）；换算句文案保留但不另挂档；静态绑定不随输入变 | — | 演示区引导语与预设例句（COPY-FINAL §2） |
| token 页 | 边界态：空输入回落提示语、超长行内提示（触达 44px）、纯标点逐字符成块、纯空白回落空状态 | — | COPY-FINAL §2（边界态提示语） |
| 温度页 | 温度滑块 0–2 → logits÷T→softmax 条形图即时重算（CSS transition），滑块旁语义标签 | DATA-temperature.md 候选 logits 表 | 以 docs/COPY-FINAL.md §3 为准 |
| 温度页 | 「抽一次」采样按钮→频次直方图逼近理论分布；top-k/top-p 联动把被裁候选置灰虚线框 | DATA-temperature.md 候选 logits 表 | docs/COPY-FINAL.md §3 |
| 温度页 | 低温/高温双栏预写打字机对照 +「查看数学」折叠层（logits→÷T→softmax 三步） | 预写文本入 DATA-temperature.md | 以 docs/COPY-FINAL.md §3 为准 |
| 注意力页 | SVG 连线：hover/点击高亮出边，线宽透明度=权重；点击固定（移动端无 hover 必须支持） | DATA-attention.md 权重矩阵 | COPY-FINAL §4 |
| 注意力页 | 预设场景按钮（Winograd：累了的动物/宽的马路）一键切换例句+矩阵；热力图 hover 展开四步算式+人话结论 | DATA-attention.md（含 head 角色说明） | COPY-FINAL §4（按钮标签以 COPY-FINAL §4：她指谁/一语多义/对调再看 为准，例句非按钮文案） |
| 注意力页 | 注意力温度滑块（0.1 锐利/2.5 弥散）作用于 softmax；页首常驻「手工权重·教学模拟」防伪声明 | DATA-attention.md | COPY-FINAL §4 |

## 4) 实现波批次

> **排期更新 [实测]**：批 A（tokenizer.js + script.js 重构 + token.js）与批 B（temperature.js，impl-tempjs）并行；批 C（attention.js）待 docs/DATA-attention.md 落盘后启动。

| 批 | 内容 | 并行面 | 串行点 |
|---|---|---|---|
| **A** | tokenizer.js 抽取 + 首页 script.js 改造回归 + token 页 JS + style.css experiments 基础组件 | 首页改造（script.js）∥ token 页（experiments/*）∥ impl-html 的 token.html 骨架，write_scopes 互不重叠 | **tokenizer.js API 定稿**是批内一切的前置；style.css 分区由批 A 独占建立 |
| **B** | temperature.js + style.css 追加温度页样式（temperature.html 骨架已由 impl-html 交付） | **已与批 A 并行开工**：temperature.js 不依赖 tokenizer.js，SCENES 逐字粘贴 DATA-temperature.md 同步清单 | DATA-temperature.md 已存在，无数据阻塞；style.css 追加需等批 A 分区落笔（避免同文件冲突） |
| **C** | attention.js/html + style.css 追加注意力页样式（工序清单见 §4-C） | 同批 B 逻辑 | **硬阻塞：docs/DATA-attention.md 落盘后批 C 才启动**（例句+矩阵+head 说明）；style.css 追加排在批 B 完成之后 |

每批完成即跑验收门，不攒批。

### 4-C) attention.js 工序清单（批 C 定稿规格 v1，收编 impl-html 草案）

1. **挂载**：预设句 tokens 由 DATA-attention.md 作者定稿为**机器生成常量**（流程同温度页：改例句→重跑生成脚本→整块替换代码块，禁止手抄）；softmax 公式以 DATA-attention.md 头部为准，禁止自创变体。
2. **场景切换**：场景按钮单选（aria-pressed 互斥翻转，模式同温度页 scene-1/2/3）→ 换例句与矩阵 → 立即重渲染；场景 3 解除 `#swap-note` 的 hidden。
3. **连线三态互斥**：current（当前词）> attended（被关注词）> dimmed（其余），hover 与点击同源；点击固定选择、再点取消。
4. **弧线重算**：SVG 弧线端点随文本 wrap 重算，`resize` 监听带 120ms debounce（与 tokenizer debounce 口径一致）。
5. **热力重建**：矩阵格随场景与注意力温度重渲；hover 单元格展开四步算式（点积→÷√dk→÷T→softmax→权重%）。
6. **hover-tap 降级**：`pointer:coarse` 设备用点击固定等价替代 hover；样式走 `:hover` 与 `.is-current` 类双轨。
7. **math-pop 焦点管理**：热力格点击或 `#math-open` 打开；打开时焦点移入弹层（role/aria 以 impl-html 骨架为准），ESC 关闭并**焦点归还触发元素**。
8. **热力格文字值（reviewer-design 硬契约）**：每个 `<td class="heat-cell">` 必须内嵌可读文字值，如 `<span class="visually-hidden">她对小红 72%</span>`；**任何格子无文字值=验收 FAIL**。（注记：请 qa-writer 将本条并入 QA-CHECKLIST.md）
9. **点击播报（双替代通道）**：点击词块向 aria-live 摘要播报「{词} 的目光：{目标} {百分比}%」（复用首页 `.visually-hidden` + aria-live 模式）；弧线 SVG 保持 aria-hidden，热力表+摘要构成双替代通道。
10. **词块交互化（硬契约）**：批 C 渲染 `.tok` 用 `<button type="button" class="tok">` 或 `tabindex=0 + role=button` + Enter/Space 触发；纯 span 键盘不可达，禁止。

**裁决**：attention.js 不 import tokenizer；`TOKEN_CLASSES` 在 attention.js 本地定义，文件头注释「与 js/tokenizer.js 的 t0..t5 保持同步，改一处须同步另一处」。
**命名漂移裁决**：`.range` 类名漂移已裁决——style.css 将落 `.slider, .range` 并组选择器（impl-css 在途），DESIGN §8.1 与现有 HTML 无需再改。
**唯一剩余阻塞**：docs/DATA-attention.md（例句+矩阵+head 说明+头部公式）落盘后批 C 才启动。

## 5) v4 视觉重构波（进行中）

- **背景**：维护者拍板 dub.co 风格 + 双主题；规范见 docs/FX-DUB.md 与 DESIGN.md v4 令牌表；视觉基准 preview/index.html。

| 文件 | Owner | 内容 |
|---|---|---|
| `style.css` | impl-css | v4 令牌 + 特效 + bento + 双主题 |
| `index.html` | impl-html | 样品结构移植；**演示卡契约不变** |
| `js/theme.js` | impl-html | 新建（主题切换） |
| `experiments/` 三页 | impl-exp-html | 主题切换 + favicon 引用接入 |
| `assets/favicon.svg` | favicon-svg | 新建 |
| `scripts/check-design.js` | reviewer-design | v4 白名单 |
| `scripts/check-contrast.js` | qa-contrast | 双主题断言 |
| `docs/DESIGN.md` | design-tokens | v4 令牌表 |
| `docs/COPY-FINAL.md` §7.5 | copy-zh | v4 文案补录 |
| 本节（EXPERIMENTS-PLAN §5） | scout | 排期登记 |

- **验收门**：三道既有门禁 + 双主题对比度断言 + ID 契约核对 + 维护者目验。
- **边界**：页面 JS（tokenizer.js / token.js / temperature.js / attention.js / script.js）与数据文件（DATA-*.md）本波**零改动**。

## 6) 验收门

- 统一引用 **docs/QA-CHECKLIST.md**（待建，QA 波产出后为唯一验收标准）。
- 未建前的临时门 [实测推断]：① DESIGN.md §7 全项（对比度 4.5:1、focus-visible、44px 触达、prefers-reduced-motion、label/alt）；② 各页规格 §边界态逐条可演示；③ 首页回归：中文/英文/标点切分与改造前逐条一致 + ZWJ 序列成单块；④ 三档徽章词汇全站一致、教学模拟声明每页可见。
- 每批收尾：git 提交信息前缀 `feat(experiments):`；禁止改动本蓝图清单外的文件（write_scopes 按 §1 表执行）。
