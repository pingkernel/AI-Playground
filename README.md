# AI 拆解实验室（AI Playground）

面向普通用户的中文 AI 互动科普网站。通过亲手操作实验，理解 AI 的基本原理，而不是只读理论。

体验路径：玩 → 猜 → 操作 → 观察 → 理解 → 分享。

**在线体验：<https://1231234567812.github.io/AI-Playground/>**

> 项目处于早期开发阶段，页面和实验会逐步补齐。

## 首期功能

- 项目首页
- Token 切分实验
- Temperature 温度与随机性实验
- Attention 注意力机制实验

## 技术栈

- HTML5、CSS3、原生 JavaScript
- SVG
- 无框架、无后端、无数据库、无构建步骤
- 部署：GitHub Pages（已上线）

## 本地运行

项目是纯静态网站，没有构建步骤，直接打开 `index.html` 即可。

也可以起一个本地静态服务器：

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
├── README.md
└── LICENSE
```

## 许可

[MIT](LICENSE)
