# AI 拆解实验室（AI Playground）

面向普通用户的中文 AI 互动科普网站。通过亲手操作实验，理解 AI 的基本原理，而不是干读理论。

AI 拆解实验室：写给零基础的中文 AI 互动科普站。把 Token、温度、注意力做成能上手拆的小实验——玩→猜→操作→理解，打开浏览器就能玩。

体验路径：玩 → 猜 → 操作 → 观察 → 理解 → 分享。

**在线体验：<https://1231234567812.github.io/AI-Playground/>**

> 项目处于早期开发阶段，页面和实验会逐步补齐。

## 首期功能

- 项目首页
- Token 切分实验
- 温度与随机性实验
- 注意力实验

## 技术栈

- HTML5、CSS3、原生 JavaScript
- SVG
- 无框架、无后端、无数据库、无构建步骤
- 部署：GitHub Pages（部署中，仓库 Settings → Pages 开启后生效）

## 本地运行

项目是纯静态网站，没有构建步骤。注意：实验页使用 ES module（`<script type="module">`），直接双击 `index.html`（file:// 协议）会打不开或功能异常，请用本地静态服务器：

```bash
python3 -m http.server 8000
```

然后访问 <http://localhost:8000>。

## 项目结构

```text
.
├── index.html
├── style.css
├── script.js
├── docs/                   # 设计规范、调研、蓝图、文案、教学数据
├── experiments/            # 实验页与页面脚本（token/temperature 已含 JS，attention.js 在途）
├── scripts/                # 数据校验脚本
├── js/                     # 共享 JS 模块
├── README.md
└── LICENSE
```

## 项目文档

- [docs/DESIGN.md](docs/DESIGN.md) —— 设计规范：色彩/字号/间距 token 与组件最小 CSS
- [docs/EXPERIMENTS-PLAN.md](docs/EXPERIMENTS-PLAN.md) —— 实验页实现蓝图：批次、依赖与文件所有权
- [docs/COPY-FINAL.md](docs/COPY-FINAL.md) —— 全站文案单一事实来源
- docs/QA-CHECKLIST.md —— 验收清单（生成中）

## 许可

[MIT](LICENSE)

## 发布素材

供 GitHub About 与 index.html meta 使用（lead 已裁决，2026-12-31）。

- GitHub About（终稿）：AI 拆解实验室：写给零基础的中文 AI 互动科普站。把 Token、温度、注意力做成能上手拆的小实验——玩→猜→操作→理解，打开浏览器就能玩。
- OG/meta description（主推，≤80 字）：AI 拆解实验室：零基础也能玩的中文 AI 科普站——把 Token、温度、注意力做成能上手拆的小实验，打开浏览器就能玩。
- OG/meta description（备选，≤80 字）：不用写代码：玩一玩、猜一猜，亲手拆开 Token、温度与注意力，弄懂 AI 的基本原理。纯浏览器本地运行。
