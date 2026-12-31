# AI 拆解实验室 · 设计规范 v1

> 适用:全站静态页(HTML + CSS + 原生 JS,无框架)。改样式先改这里的 token,组件里禁止写死色值/字号。
> 受众:零基础普通用户。气质:现代暗色科技风、干净、亲和(参考 tiktokenizer 的克制感)。

## 0. 相对基线的微调(及理由)

- 新增 `--border-strong`(255 白 28%):次按钮/输入框描边需要比 8% 分隔线更实,否则控件边界看不清。
- 新增 `--accent-ink #0B1020`:白字在蓝底只有 ≈3.2:1、橙底 ≈3.1:1,过不了 4.5:1;彩底必须配深字。
- 字号/行高 token 化(`--fs-*` / `--lh-*`):移动端缩放只改一处 `@media` 里的变量,组件零改动。
- 阴影只留两档且很轻:暗色主题层级靠 `--border` 区分,大面积阴影显脏。

## 1. 设计原则

1. **对比度先行** —— 任何文字先过 4.5:1 再谈好看;暗底低对比灰字是第一杀手。
2. **双色分工** —— 蓝 `--accent` 只表达"可交互/选中",橙 `--accent-2` 只表达"重点 CTA/高亮",不同屏抢戏。
3. **中文优先排版** —— 正文 ≥16px、行高 ≥1.7;标题加粗;英文标签与数字一律等宽体。
4. **组件少而稳** —— 每个组件只有默认形态 + hover/focus/disabled,不做第四种变体。
5. **移动优先 + 尊重系统** —— CSS 从小屏写起向上增强;动效一律尊重 `prefers-reduced-motion`。

## 2. 色彩 tokens

```css
:root {
  --bg:            #0B1020;                 /* 页面背景 */
  --surface:       #131A2E;                 /* 卡片、输入框、代码块底 */
  --border:        rgba(255,255,255,0.08);  /* 分隔线、卡片描边 */
  --border-strong: rgba(255,255,255,0.28);  /* 次按钮、输入框描边 */
  --text:          #E8ECF4;                 /* 正文、标题 */
  --text-2:        #9AA6BF;                 /* 次级文字、说明、页脚 */
  --accent:        #4C8DFF;                 /* 蓝:链接、focus、主按钮底 */
  --accent-2:      #FF5C35;                 /* 橙:重点 CTA、数字高亮、警示 */
  --accent-ink:    #0B1020;                 /* 彩底上的深色文字 */
}
```

| Token | 值 | 用途 |
|---|---|---|
| `--bg` | `#0B1020` | 页面底色 |
| `--surface` | `#131A2E` | 卡片/输入框/代码块等二级面 |
| `--border` | `rgba(255,255,255,0.08)` | 分隔线、卡片描边、header/页脚边线 |
| `--border-strong` | `rgba(255,255,255,0.28)` | 次按钮、输入框描边 |
| `--text` | `#E8ECF4` | 正文、标题 |
| `--text-2` | `#9AA6BF` | 说明文字、标签、页脚 |
| `--accent` | `#4C8DFF` | 链接、focus 环、主按钮底、交互高亮 |
| `--accent-2` | `#FF5C35` | 重点 CTA、关键数字、警示 |
| `--accent-ink` | `#0B1020` | 蓝/橙底上的按钮文字 |

**对比度实测**(WCAG 相对亮度法):`--text`/`--bg` ≈16.0:1;`--text-2`/`--surface` ≈7.1:1;`--accent`/`--bg` ≈5.9:1;`--accent-2`/`--bg` ≈6.2:1;`--accent-ink`/`--accent` ≈5.9:1;`--accent-ink`/`--accent-2` ≈6.2:1 —— 全部 ≥4.5:1。
**禁止组合**:彩底配白字(蓝底 ≈3.2:1、橙底 ≈3.1:1,仅限 ≥24px 粗体);`--text-2` 用于正文长段落。

## 3. 字体与字号阶梯

```css
:root {
  --font-sans: system-ui, -apple-system, "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace; /* 英文标签/数字/代码 */
  --fs-h1: 32px;   --lh-h1: 1.3;  /* 字重 700 */
  --fs-h2: 22px;   --lh-h2: 1.4;  /* 字重 700 */
  --fs-h3: 18px;   --lh-h3: 1.5;  /* 字重 600 */
  --fs-body: 16px; --lh-body: 1.7; /* 字重 400 */
  --fs-label: 13px; --lh-label: 1.4; /* 字重 500,等宽体;英文标签全大写 letter-spacing: .08em */
}
@media (max-width: 900px) { :root { --fs-h1: 28px; --fs-h2: 20px; } }
@media (max-width: 640px)  { :root { --fs-h1: 26px; --fs-h2: 19px; --fs-h3: 17px; --fs-label: 12px; } }
```

| 层级 | 桌面 >900 | 平板 641-900 | 手机 ≤640 | 行高 | 字重/字体 |
|---|---|---|---|---|---|
| h1 | 32px | 28px | 26px | 1.3 | 700 / sans |
| h2 | 22px | 20px | 19px | 1.4 | 700 / sans |
| h3 | 18px | 17px | 17px | 1.5 | 600 / sans |
| 正文 | 16px | 16px | 16px | 1.7 | 400 / sans |
| 小标签/数字 | 13px | 13px | 12px | 1.4 | 500 / mono |

规则:正文任何场景不得 <16px;中文段落行高不低于 1.7;等宽体只用于 token 名、数字、英文小标签和代码,不排中文长文。

## 4. 间距 / 圆角 / 阴影

```css
:root {
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 24px; --space-6: 32px; --space-7: 48px; --space-8: 64px;
  --radius-md: 12px;    /* 按钮、输入框、小卡 */
  --radius-lg: 16px;    /* 卡片、弹层、大容器 */
  --radius-full: 999px; /* 胶囊标签 */
  --shadow-card: 0 8px 24px rgba(0,0,0,.35);
  --shadow-pop:  0 16px 40px rgba(0,0,0,.45);
}
```

- 间距只用这 8 档:组件内部 1-3 档,组件之间 4-5 档,区块之间 6-8 档;禁止出现 4 的倍数以外的值。
- 暗色主题优先用 `--border` 区分层级;静态卡片可不加阴影,悬浮/弹层必配 `--shadow-pop`。

## 5. 组件规范(最小 CSS)

### 主按钮 / 次按钮

```css
.btn { min-height: 44px; padding: 12px 24px; border-radius: var(--radius-md);
       border: 1px solid transparent; cursor: pointer;
       font: 600 var(--fs-body)/1 var(--font-sans);
       transition: background .15s, transform .15s; }
.btn:active   { transform: translateY(1px); }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.btn-primary { background: var(--accent); color: var(--accent-ink); } /* 深字 5.9:1 */
.btn-primary:hover { background: #6BA1FF; }
.btn-secondary { background: transparent; color: var(--text);
                 border-color: var(--border-strong); }
.btn-secondary:hover { background: rgba(255,255,255,.06); }
```

### 卡片

```css
.card { background: var(--surface); border: 1px solid var(--border);
        border-radius: var(--radius-lg); padding: var(--space-5); }
```

### 输入框

```css
.input { min-height: 44px; padding: 10px 14px; border-radius: var(--radius-md);
         background: var(--bg); border: 1px solid var(--border-strong);
         color: var(--text); font: 400 var(--fs-body)/1.5 var(--font-sans); }
.input::placeholder { color: var(--text-2); }
.input:focus-visible { border-color: var(--accent);
                       outline: 2px solid var(--accent); outline-offset: 2px; }
```

### Header(sticky)

```css
.site-header { position: sticky; top: 0; z-index: 10; min-height: 64px;
  display: flex; align-items: center; justify-content: space-between;
  gap: var(--space-4); padding-inline: var(--space-5);
  background: rgba(11,16,32,.8); backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border); }
```

### 页脚

```css
.site-footer { padding: var(--space-6) var(--space-5);
  border-top: 1px solid var(--border);
  color: var(--text-2); font: 400 var(--fs-label)/1.6 var(--font-sans);
  display: flex; flex-wrap: wrap; gap: var(--space-3) var(--space-5); }
.site-footer a { color: var(--text-2); }
.site-footer a:hover, .site-footer a:focus-visible { color: var(--accent); }
```

所有可交互元素统一补 `:focus-visible`(见 §7)。

## 6. 断点与移动端规则

- 断点:手机 ≤640px / 平板 641-900px / 桌面 >900px。**移动优先**:`:root` 默认手机值,用 `@media (min-width: 641px)`、`(min-width: 901px)` 向上增强;字号 token 已内置缩放(见 §3)。
- 手机:网格单列;卡片 padding 降为 `--space-4`;header 保留 logo + 主按钮,导航收进汉堡;全部点击目标 ≥44px。
- 平板:两列网格,header 导航全显。
- 桌面:网格不超过三列;内容区最大宽度 1080px 居中(`margin-inline: auto`)。
- 任何断点禁止横向滚动;`<meta name="viewport" content="width=device-width, initial-scale=1.0">` 必带。

## 7. 可访问性最低要求

1. **对比度 ≥4.5:1**:正文/次级文字对其背景(预设配色已实测达标,见 §2);彩底白字只允许 ≥24px 粗体。
2. **focus 可见**:禁止裸写 `outline: none`;统一用:

```css
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```

3. **点击目标 ≥44×44px**:按钮、链接、输入框触达区不足时用 padding 补(视觉尺寸可以小,触达区不能小)。
4. **动效尊重系统设置**:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
```

5. 图片必带 `alt`,纯装饰图 `alt=""`;表单控件用 `<label>` 关联。

## 附:现状迁移注记 [实测]

- `style.css` 目前硬编码浅色 `#E4EEEA`(body)、`#A9CDB8`(header),且引用了未定义的 `var(--border)`;`*` 通配重置里 `padding: 0%` 写法有误(应为 `0`,缺分号)。
- 迁移步骤:`:root` 全量贴入 §2/§3/§4 token → body/header 换 token → 补 §7 的两段全局规则 → 组件按 §5 重写。
- `index.html` 已有 `.site-header` 命名,与 §5 保持一致。
