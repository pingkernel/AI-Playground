# AI 拆解实验室（AI Playground）

写给零基础用户的中文 AI 原理互动站。打开浏览器就能动手拆解 **Token 切分**、**温度与随机性**、**注意力机制**——不装环境、不写代码、不上传数据。

**在线体验：[pingkernel.github.io/AI-Playground](https://pingkernel.github.io/AI-Playground/)**

当前主版本：**v1.0**（2027-01-02）

![Version](https://img.shields.io/badge/Version-1.0-A9CDB8?style=flat-square)
![MIT License](https://img.shields.io/badge/License-MIT-387C6D?style=flat-square)
![Static Site](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20Vanilla%20JS-343F56?style=flat-square)
![No Build](https://img.shields.io/badge/Build-Zero-E9896A?style=flat-square)

---

## 三个交互实验

| 实验 | 你可以做什么 | 你能直接看到什么 |
| --- | --- | --- |
| **01 · Token 切分** | 输入中文、英文、数字、emoji，或点示例句；开关空格与模拟编号 | 句子被切成哪几块，为什么块数和字数常常对不上 |
| **02 · 温度与随机性** | 拖动温度滑块（`0` → `2.5`），切换三个场景 | 候选词概率如何从「几乎只选第一个」变成「冷门词也有机会」 |
| **03 · 注意力** | 点击或悬停句中任意词，调高/调低注意力温度，点开热力表 | 「她」指谁、两个「苹果」怎么区分，以及完整的词对权重分布 |

首页还内置了实时切分演示框和三个会自动播放的微型原理动画，点开网页就能先看明白再进实验页细玩。

---

## 本地运行

纯静态站点，无构建步骤。实验页使用 ES Module（`<script type="module">`），请通过本地 HTTP 服务器打开（不要直接双击 `index.html`）：

```bash
git clone https://github.com/pingkernel/AI-Playground.git
cd AI-Playground
python3 -m http.server 8000
```

浏览器访问 `http://localhost:8000`。

---

## 技术与设计

- **纯静态架构**：HTML5 + CSS3 + 原生 ES Module JavaScript + SVG，部署于 GitHub Pages；唯一第三方脚本是 MIT 协议的 [Lenis](https://github.com/darkroomengineering/lenis)（本地 vendored 于 `js/vendor/`，无构建、无 CDN 依赖）。
- **视觉与排版**：参考 [`dsh-guizang-design`](https://github.com/op7418/dsh-guizang-design) 编辑排版思路——衬线标题、清晰中文无衬线正文（`17px / 1.85`）、等宽数字与发丝细线分隔，减少冗余重卡片。
- **配色方案**：深色墨蓝 `#1C2331` / 浅色暖纸 `#F8F5F1`，强调色统一为鼠尾草 `#A9CDB8` × 松针 `#123B36`；双主题均通过 WCAG AA 对比度校验。
- **细节与动效**：
  - 连续曲线圆角（`corner-shape: squircle`，老浏览器平滑回退）
  - 主题切换圆形扩散（View Transitions API）
  - 跨页原生过渡（`@view-transition { navigation: auto; }`）
  - Lenis 平滑滚动（桌面滚轮惯性 + 锚点平滑，触摸保留原生）
  - 背景柔光 + 鼠标跟随光晕、分层滚动/指针视差、轻盈水墨拖尾与点击涟漪
  - 全面尊重 `prefers-reduced-motion: reduce`

---

## 目录结构

```text
.
├── index.html                    # 首页（实时演示 + 三组原理小剧场）
├── style.css                     # 全站设计系统（双主题令牌 + Squircle + 实验页组件）
├── script.js                     # 首页 Token 演示接线
├── assets/
│   └── favicon.svg               # 站点图标
├── experiments/
│   ├── token.html / token.js     # 实验 01：Token 切分
│   ├── temperature.html / .js    # 实验 02：温度与随机性
│   └── attention.html / .js      # 实验 03：注意力机制
├── js/
│   ├── theme.js                  # 主题防 FOUC + View Transition 圆形扩散切换
│   ├── tokenizer.js              # 教学模拟分词核心与 attachTokenDemo 控件
│   ├── math.js                   # 共享数值工具（数值稳定 softmax / clampNumber）
│   └── motion.js                 # 滚动进度、分层视差、磁吸按钮、拖尾与点击涟漪
├── scripts/                      # 自动化测试与数据对账门禁
└── docs/                         # 设计规范、教学数据文档与验收记录
```

---

## 校验与测试

修改代码或教学数据后，可运行以下门禁（均零第三方依赖）：

```bash
node scripts/test-tokenizer.mjs       # 分词边界与控件冒烟测试
node scripts/check-contrast.js        # 深/浅双主题 WCAG 对比度检查
python3 scripts/verify-data.py        # 教学数据文档结构与数学校验
node scripts/reconcile-token.js       # Token 文档与真 JS 对账
node scripts/reconcile-temperature.js # 温度 logits/概率对账
node scripts/reconcile-attention.js   # 注意力矩阵逐值对账
```

---

## 数据与隐私

- **全部计算在浏览器本地完成**，不发送任何输入，无追踪脚本，无账号体系。
- **教学模拟声明**：本站分词规则、温度候选 logits 和注意力权重矩阵均为教学模拟数据，仅用于直观理解原理，不代表任何真实大模型的官方计算结果。

---

## 开源许可

[MIT License](LICENSE) © 2027 ping
