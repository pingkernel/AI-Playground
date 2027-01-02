# AI 拆解实验室 · 设计规范 v1

> 适用:全站静态页(HTML + CSS + 原生 JS,无框架)。改样式先改这里的 token,组件里禁止写死色值/字号。
> 受众:零基础普通用户。气质:现代暗色科技风、干净、亲和(参考 tiktokenizer 的克制感)。

## 0. 相对基线的微调(及理由)

- 新增 `--border-strong`(255 白 35%):次按钮/输入框描边需要比 8% 分隔线更实;28% 对 bg 仅 ≈2.5:1,35% ≈3.2:1 才达 WCAG 1.4.11 的 3:1。
- 新增 `--accent-ink #0B1020`:白字在蓝底只有 ≈3.2:1、橙底 ≈3.1:1,过不了 4.5:1;彩底必须配深字。
- 字号/行高 token 化(`--fs-*` / `--lh-*`):移动端缩放只改一处 `@media` 里的变量,组件零改动。
- 阴影只留两档且很轻:暗色主题层级靠 `--border` 区分,大面积阴影显脏。
- v3(raider-method 采纳):三级文字色、`--surface-2` / `--blue-tint`、蓝调边框与层级五规则,详见 §9。

## 1. 设计原则

1. **对比度先行** —— 任何文字先过 4.5:1 再谈好看;暗底低对比灰字是第一杀手。
2. **双色分工** —— 蓝 `--accent` 只表达"可交互/选中",橙 `--accent-2` 只表达"重点 CTA/高亮",不同屏抢戏。
3. **中文优先排版** —— 正文 ≥16px、行高 ≥1.7;标题加粗;英文标签与数字一律等宽体。
4. **组件少而稳** —— 每个组件只有默认形态 + hover/focus/disabled,不做第四种变体。
5. **移动优先 + 尊重系统** —— CSS 从小屏写起向上增强;动效一律尊重 `prefers-reduced-motion`。

## 2. 色彩 tokens

> **本节为 v4 生效版(双主题),v3 单主题值作废。** token 更名:`--surface`→`--card`、`--border`→`--line`(全文旧名按此替换理解);未重列的 v3 token(`--surface-2`、`--blue-tint`、`--heat-1..6`、`--shadow-*`、`--accent-hover` / `--overlay-soft` / `--header-bg`)迁移以 v4 实现为准,未裁决项不在此虚构。

```css
:root { /* dark(默认) */
  --bg:#06080F;   --card:rgba(255,255,255,.035);  --line:rgba(255,255,255,.08);
  --text:#EEF2FA; --text-2:#A9B5CC;               --text-3:#76839E;
  --accent:#4C8DFF; --accent-2:#FF5C35; --gold:#FFB454; --accent-ink:#0B0F1C;
  --border-strong:rgba(255,255,255,.16);
  --glow-opacity:.42;  /* 光晕层不透明度(§10) */
  --tex-op:.10;        /* 噪点/纹理层不透明度(§10) */
}
[data-theme="light"] {
  --bg:#F7F8FC;   --card:#FFFFFF;                 --line:rgba(20,30,60,.10);
  --text:#141828; --text-2:#4E5A73;               --text-3:#5E6A84;
  --accent:#2E63E7; --accent-2:#D2370E; --gold:#8F5A06; --accent-ink:#FFFFFF;
  --border-strong:rgba(20,30,60,.18);
  --glow-opacity:.20;  --tex-op:.06;
}
```

| Token | dark(`:root`) | light(`[data-theme=light]`) | 用途 |
|---|---|---|---|
| `--bg` | `#06080F` | `#F7F8FC` | 页面底色 |
| `--card` | `rgba(255,255,255,.035)` | `#FFFFFF` | 卡片/输入框/代码块面(原 `--surface`) |
| `--line` | `rgba(255,255,255,.08)` | `rgba(20,30,60,.10)` | 分隔线、细描边(原 `--border`) |
| `--border-strong` | `rgba(255,255,255,.16)` | `rgba(20,30,60,.18)` | 次按钮、输入框描边 |
| `--text` | `#EEF2FA` | `#141828` | 正文、标题 |
| `--text-2` | `#A9B5CC` | `#4E5A73` | 次级文字、说明、页脚 |
| `--text-3` | `#76839E` | `#5E6A84` | 弱文/标签专用 |
| `--accent` | `#4C8DFF` | `#2E63E7` | 蓝:链接、focus、主按钮底 |
| `--accent-2` | `#FF5C35` | `#D2370E` | 橙:重点 CTA、数字高亮、警示 |
| `--gold` | `#FFB454` | `#8F5A06` | (v4 新增)金色强调 |
| `--accent-ink` | `#0B0F1C` | `#FFFFFF` | 彩底上的文字 |
| `--glow-opacity` | `.42` | `.20` | (v4 新增)光晕层不透明度(§10) |
| `--tex-op` | `.10` | `.06` | (v4 新增)噪点/纹理层不透明度(§10) |

### 2.1 主题机制

- **切换**:`<html data-theme="dark|light">` 属性驱动;组件只写 token,零主题分支。
- **持久**:localStorage 键 **`gz-theme`**;首访无存储时读 `prefers-color-scheme` 初始化。
- **防 FOUC**:`js/theme.js` 四页共享,置于 `<head>` 最早执行,渲染前定 `data-theme`。
- **对比度**:亮色文字按 ≥4.5:1 目标选值(v4 亮色三值已重定稿,实算见下;`--accent-2` 白字余量 ⚠ 见下)。

**对比度实算**(python,WCAG 亮度法,文字色对 `--bg`):dark `--text` ≈17.8:1、`--text-2` ≈9.7:1、`--text-3` ≈5.3:1、`--gold` ≈11.4:1;light `--text` ≈16.6:1、`--text-2` ≈6.5:1、`--text-3`(#5E6A84)≈5.1:1、`--gold`(#8F5A06)≈5.5:1 —— 全部 ≥4.5:1。
**彩底配字实算**:dark `--accent-ink` 对 `--accent` ≈6.0:1、对 `--accent-2` ≈6.2:1,达标,dark 彩底禁配白字(≈3.1-3.2:1);light `--accent-ink`(#FFF)对 `--accent`(#2E63E7)≈5.2:1 达标、对 `--accent-2`(#D2370E)≈4.9:1 过线但余量 0.39<0.5 —— **⚠ light `--accent-2` 仅用于渐变底/边框/大字,勿作小号正文文字色**(该色作文字色对 `--bg` ≈4.6:1 达标);需要更稳用 `#CC3305`(白字 ≈5.2:1)。
> 注:v4 亮色三值(text-3 / gold / accent-2)经 node WCAG 实算定稿,2027-01-02。

## 3. 字体与字号阶梯

```css
:root {
  --font-sans: system-ui, -apple-system, "Noto Sans SC", "Microsoft YaHei", sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace; /* 英文标签/数字/代码 */
  --fs-h1: 32px;   --lh-h1: 1.3;  /* 字重 700 */
  --fs-h2: 22px;   --lh-h2: 1.4;  /* 字重 700 */
  --fs-h3: 18px;   --lh-h3: 1.5;  /* 字重 600 */
  --fs-body: 16px; --lh-body: 1.7; /* 字重 400 */
  --fs-label: 13px; --lh-label: 1.4; /* 纯 ASCII mono 标签 500;中文承载标签 400;英文标签全大写 letter-spacing: .08em */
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

**伪粗体防线(v3)**:中文承载文本禁用 font-weight 500 / 700(中文字体缺真实字重,合成加粗 = 伪粗体);`.brand` 用 600,`.cred` / `.toggle` / `.badge` 等 Chinese-bearing 标签用 400;纯 ASCII mono 标签允许 500。表格中 h1/h2 的 700 按此降为 600,与 raider-typo 排版稿合并时同步表格。

## 4. 间距 / 圆角 / 阴影

```css
:root {
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 24px; --space-6: 32px; --space-7: 48px; --space-8: 64px;
  --space-9: 96px;      /* 区块间留白(桌面);≤640 用 --space-7 */
  --radius-md: 12px;    /* 按钮、输入框、小卡 */
  --radius-lg: 16px;    /* 卡片、弹层、大容器 */
  --radius-full: 999px; /* 胶囊标签 */
  --shadow-pop:  0 8px 24px rgba(0,0,0,.15);      /* 浮层专用:暗色阴影 alpha ≤.15、blur ≤24px */
  --shadow-glow: 0 8px 32px rgba(76,141,255,.15); /* hover 发光,仅 hover 态(§10) */
}
```

- 间距只用这 9 档:组件内部 1-3 档,组件之间 4-5 档,区块之间一律 `--space-9`;禁止出现 4 的倍数以外的值。
- 暗色主题优先用 `--border` 区分层级;**卡片阴影废除**——浮起效果 = `translateY` + `border-color` 变化;阴影仅两档:浮层 `--shadow-pop`、hover 发光 `--shadow-glow`(§10)。

**区块间留白**:桌面 96px(`--space-9`)、≤640 48px(`--space-7`);56px 废除——不在 8pt 档(4/8/12/16/24/32/48/64/96),纪律优先于调研原值。实现口径(impl-css 实读确认):移动优先,基础规则用 `var(--space-7)`,`@media (min-width: 641px)` 切 `var(--space-9)`:

```css
/* ≤640 基础:区块间留白 = var(--space-7) 48px */
@media (min-width: 641px) { :root { --space-9: 96px; } }  /* ≥641:var(--space-9) 96px */
```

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

注:主按钮视觉调研建议 48px 高,为与触达规范(≥44px)统一取 44px。

### 开关 `.toggle`

归 §5(边界划法:通用交互部件,不携带数据语义;§8 只收实验页专属的图表/状态/数据语义)。状态由 `aria-pressed` 表达,样式不另造 `.is-on`:

```css
.toggle { position: relative; min-height: 44px; padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-full); border: 1px solid var(--border-strong);
  background: transparent; color: var(--text); cursor: pointer;
  font: 400 var(--fs-label)/1 var(--font-sans);
  transition: border-color .15s, background .15s; }
.toggle[aria-pressed="true"] { border-color: var(--accent); color: var(--accent); }
.toggle:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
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
- 桌面:网格不超过三列;内容区最大宽度 1080px 居中(`margin-inline: auto`;实现为 `var(--max-w)`,style.css 已同步)。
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

## 8. 实验页组件规范

> **边界划法**:按钮/卡片/输入框/header 等**部件级**组件归 §5;本节只收实验页专属的**图表、状态与数据语义**。§5 与 §7 的通用规则(focus 可见、≥44px 触达、对比度)对本节全部组件继续生效。

### 8.1 滑块 `input[type=range]`

统一规格:轨道 8px、把手 24px、整条高 44px(即触达区);未填充轨道用 `var(--border)`(纯凹槽,信息由走段与把手承载),走段与把手 `var(--accent)`;T≥1.5 时数值与语义标签转 `var(--accent-2)`(高温警示)。

```css
.slider { appearance: none; width: 100%; height: 44px; background: transparent; cursor: pointer; }
.slider::-webkit-slider-runnable-track { height: 8px; border-radius: var(--radius-full);
  background: linear-gradient(to right, var(--accent) var(--p,50%), var(--border) var(--p,50%)); }
.slider::-webkit-slider-thumb { appearance: none; width: 24px; height: 24px; margin-top: -8px;
  border-radius: var(--radius-full); background: var(--accent); }
.slider::-moz-range-track { height: 8px; border-radius: var(--radius-full); background: var(--border); }
.slider::-moz-range-progress { height: 8px; border-radius: var(--radius-full); background: var(--accent); }
.slider::-moz-range-thumb { width: 24px; height: 24px; border: none;
  border-radius: var(--radius-full); background: var(--accent); }
.slider:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```

WebKit 无走段伪元素,由 JS 更新 `--p`(当前值百分比);Firefox 用 `::-moz-range-progress` 自动走段。

刻度:min=0,五档 0 / 0.5 / 1.0 / 1.5 / 2.0 全落网格(step 0.5);0.05 仅作 JS 钳制下限,不入 UI。

### 8.2 概率条形 `.prob-row`(行式;列式 `.bar` 已裁决作废)

```css
.prob-row { display: flex; align-items: center; gap: var(--space-2); transition: opacity .15s ease; }
.prob-row:nth-child(1) { opacity: 1;   }
.prob-row:nth-child(2) { opacity: .75; }
.prob-row:nth-child(3) { opacity: .5;  }
.prob-row:nth-child(n+4){ opacity: .35; }
.prob-row:nth-child(n+6){ opacity: .2;  }
.prob-label { min-width: 6em; color: var(--text);
              font: 400 var(--fs-label)/1 var(--font-sans); }
.prob-track { flex: 1; height: 8px; border-radius: var(--radius-full); background: var(--border); }
.prob-fill  { height: 100%; width: var(--w, 0%); border-radius: var(--radius-full);
              background: var(--accent); transition: width .15s ease; }
.prob-pct   { min-width: 4em; color: var(--text-2); text-align: right;
              font: 400 var(--fs-label)/1 var(--font-mono); }
@media (max-width: 640px) { .prob-row--extra { display: none; } } /* 折叠钩子:JS 标注第 6 名起的行 */
```

规则:填充宽度由 JS 写 `--w`(0-100%),数值由 `.prob-pct` 承载;透明度按排名阶梯 1 / .75 / .5 / .35(4-5 名)/ .2(第 6 名起);轨道 `var(--border)` 与 §8.1 滑块同语言;`.prob-row--extra` 仅 ≤640 折叠,桌面全显。

### 8.3 热力档 `--heat-1..6` 与 `.tok t0..t5` 对应

```css
:root {
  --heat-1: color-mix(in srgb, var(--accent)   8%, transparent);
  --heat-2: color-mix(in srgb, var(--accent)  20%, transparent);
  --heat-3: color-mix(in srgb, var(--accent)  40%, transparent);
  --heat-4: color-mix(in srgb, var(--accent)  60%, transparent);
  --heat-5: color-mix(in srgb, var(--accent)  80%, transparent);
  --heat-6: color-mix(in srgb, var(--accent) 100%, transparent);
}
```

对应说明:`--heat-1..6` 表达连续概率/权重的背景填充(低→高);离散 token 块沿用 `.tok t0..t5` 三描边 + 三填充轮换(t3/t4 填充档 ≈ `--heat-5/6` 量级,t0/t1 描边档 ≈ `--heat-2/3`,t2/t5 ≈ `--heat-1`);同一块上热力背景与描边档不叠加。

`.tok` 基类与 t0..t5(复用 style.css 既有实现,规范固化):

```css
.tok { padding: var(--space-2) var(--space-3); border: 1px solid var(--border-strong);
       border-radius: var(--radius-md); background: var(--bg); color: var(--text);
       font: 400 var(--fs-label)/var(--lh-label) var(--font-mono); overflow-wrap: anywhere; }
.tok.t0 { color: var(--accent);   border-color: var(--accent); }   /* 蓝描边 */
.tok.t1 { color: var(--accent-2); border-color: var(--accent-2); } /* 橙描边 */
.tok.t2 { color: var(--text); }                                     /* 默认 */
.tok.t3 { background: var(--accent);   border-color: var(--accent);   color: var(--accent-ink); }
.tok.t4 { background: var(--accent-2); border-color: var(--accent-2); color: var(--accent-ink); }
.tok.t5 { background: var(--surface);  border-color: var(--border-strong); }
```

### 8.4 `.tok` 三态

```css
.tok.is-current  { border-color: var(--accent); color: var(--accent);
                   box-shadow: 0 0 0 2px var(--heat-2); }  /* 当前聚焦,同屏至多 1 块 */
.tok.is-attended { background: var(--heat-3); }           /* 注意力命中 */
.tok.is-dimmed   { opacity: .4; }                         /* 非命中,弱化 */
```

三态互斥;同时命中时优先级 current > attended > dimmed。

补充状态与子元素:

```css
.tok.is-space { opacity: .4; }                    /* 空格/分隔块:占位示意,不参与编号 */
.tok__id { margin-right: var(--space-1); color: var(--text-3);
           font: 400 10px/1 var(--font-mono); }   /* 模拟编号,弱化 */
```

命名约定:**状态一律 `is-*`,全站弃用 BEM 双横表达状态**;子元素用 `__`(如 `.tok__id`);数据档用 `data-tier` 属性;变体限定名(`.badge--sim`)为既有裁决保留。

### 8.5 可信度徽章 `.cred[data-tier]`

```css
.cred { position: relative; display: inline-flex; align-items: center; padding: var(--space-1) var(--space-2);
        border-radius: var(--radius-full); border: 1px solid var(--border-strong); /* 灰边 = approx 默认 */
        color: var(--text-2); font: 400 10px/1 var(--font-mono); letter-spacing: .04em; }
.cred[data-tier="live"] { border-color: var(--accent);   color: var(--accent); }
.cred[data-tier="demo"] { border-color: var(--accent-2); color: var(--accent-2); }
.cred::after { content: ""; position: absolute; inset: -10px; } /* 触达区外扩至 ≥44px */
```

10px 仅用于徽章 2-4 字短词,不承载唯一信息。触达靠 `::after` 外扩;语义信息由 HTML 侧承担(`tabindex` / `aria-label`),`title` 仅作增强、不作唯一载体。三档与页面固定绑定,页面不得自行升格:

| 页面 / 数据项 | data-tier | 文案 |
|---|---|---|
| 首页 hero 输入 | `approx` | 近似值 |
| token 页 | `approx` | 近似值 |
| temperature 页 | `demo` | 演示数据 |
| attention 页 | `demo` | 演示数据 |
| 字符数 / 词数(各页) | `live` | 实时计算 |
| token 数(token 页) | `approx` | 近似值 |
| 未来真 tokenizer 页 | `live` | 实时计算(预留) |

反例:token 页不出现 `demo` 档(该页只有「近似值」一种口径);同一页面并存两档即绑定错位,按本表纠回。
数据项锁定:字符数 / 词数恒属 `live`(真实统计,实时可得),token 数恒属 `approx`(近似切分);词数不得随 token 近似降级,杜绝再反弹。

### 8.6 页内模拟徽标 `.badge--sim`

沿用 `.badge` 基类参数(style.css 已定义:橙描边胶囊、`--fs-label`),`.badge--sim` 仅作语义限定名,不加新样式。文案按页面固定:

| 页面 | 徽标文案 |
|---|---|
| 首页 | 教学模拟 · 近似切分 |
| token 页 | 教学模拟 · 近似分词 |
| temperature 页 | 教学模拟 · 硬编码数据 |
| attention 页 | 教学模拟 · 手工权重 |

HTML 实现(COPY-FINAL v1.3 已落齐的两层制):胶囊入 sticky header,长句说明入演示卡说明行;字重按 §3 伪粗体防线取 400(Chinese-bearing)。

### 8.7 预设 chips

```css
.demo-presets { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.demo-chip { position: relative; min-height: 36px; padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-full); border: 1px solid var(--border-strong);
  background: transparent; color: var(--text); cursor: pointer;
  font: 400 var(--fs-label)/1 var(--font-sans);
  transition: background .15s, border-color .15s; }
.demo-chip:hover { background: rgba(255,255,255,.06); }
.demo-chip[aria-pressed="true"] { border-color: var(--accent); color: var(--accent); }
.demo-chip::after { content: ""; position: absolute; inset: -4px; } /* 触达区外扩至 ≥44px */
```

### 8.8 卡片缩略图 `.card-thumb`

```css
.card-thumb { width: 168px; height: 168px; padding: var(--space-3);
  border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--bg); }
@media (max-width: 640px) { .card-thumb { width: 120px; height: 120px; } }
```

### 8.9 横滚容器 `.scroll-x` 与公式弹层 `.math-pop`

```css
.scroll-x { position: relative; overflow-x: auto; -webkit-overflow-scrolling: touch; }
.scroll-x th:first-child, .scroll-x td:first-child { position: sticky; left: 0; /* 行头固定 */
  background: var(--surface); }
.scroll-x::after { content: ""; position: absolute; top: 0; right: 0; bottom: 0; width: 48px;
  background: linear-gradient(to left, var(--bg), transparent); pointer-events: none; } /* 右缘渐隐 */

.math-pop { width: 280px; padding: var(--space-4); background: var(--surface);
  border: 1px solid var(--border); border-radius: var(--radius-lg);
  box-shadow: var(--shadow-pop); }
.math-pop[hidden] { display: none; }
```

规则:`.math-pop` 加 `role="dialog"` + `aria-label`,JS 监听 `keydown Escape` 关闭并还原焦点;`.scroll-x::after` 在滚到底时可由 JS 移除,避免常年遮罩。

### 8.10 注意力弧线映射

弧线宽与透明度由权重 w∈[0,1] 线性映射,JS 写入内联样式(SVG):`stroke-width = 1 + 3w`(px)、`stroke-opacity = 0.15 + 0.85w`;线色一律 `var(--accent)`,不引入第三色。例:w=0 → 1px / 0.15,w=1 → 4px / 1.0。

## 9. 暗色层级与质感(raider-method 采纳)

> v3 裁决回写(调研:raider-method)。§9 只收「层级与质感」方法论;token 权威值仍在 §2,组件写法归 §5/§8。§3(排版)本轮不动,劫掠稿由 raider-typo 另行成稿实现。

### 9.1 三级文字色(v3 调整)

| Token | v3 值 | 旧值 | 对 surface 实测 | 用途 |
|---|---|---|---|---|
| `--text` | `#E9EEF8` | `#E8ECF4` | ≈14.9:1 | 正文、标题 |
| `--text-2` | `#B7C3DA` | `#9AA6BF` | ≈9.7:1 | 次级文字 |
| `--text-3` | `#8FA0BD` | 新增 | ≈6.5:1 | 弱文、标签专用 |

实算(python,WCAG 亮度法):对 surface 14.86 / 9.74 / 6.53:1,对 bg 16.27 / 10.67 / 7.15:1 —— 全部 ≥4.5:1(AA);`--text-3` 未到 AAA(7:1),只许用于 ≤`--fs-label` 短标签,不排段落。

### 9.2 新增面与 tint(v3 调整)

```css
--surface-2: #1B2440;              /* 卡内嵌块、浮层:surface 之上的再嵌套面 */
--blue-tint: rgba(76,141,255,.08); /* 强调色大面积铺底一律用 tint,不用实色 */
```

规则:层级升一档 = 换更亮的面(`--surface` → `--surface-2`);`--accent` 实色只留给小面积交互元素(按钮/链接/focus/走段),大面积背景高亮一律 `--blue-tint`。

### 9.3 边框带蓝调(v3 调整)

`--border` 由 `rgba(255,255,255,.08)` 改 `rgba(148,170,255,.10)`:纯灰白描边在蓝暗底上显「死」,带蓝调与底色同族。`--border-strong` 维持白色 35%(控件描边,§2 实测 ≥3:1),不带蓝调以保证辨识。

### 9.4 层级规则(五条)

1. **三杠杆不叠加**:明度差、边框、阴影一次只用一个杠杆表达一层层级。
2. **表面变亮不靠阴影**:层级升高换更亮的面;阴影只留给真正的悬浮(弹层)。
3. **次级信息降级**:辅助信息用 `--text-2` / `--text-3` 降级,不缩小字号、不画框。
4. **组外 > 组内**:分组靠留白,区块间距(`--space-9`)必须大于组内任何间距。
5. **少边框多明度差**:能用背景明度差分区就不画线;一屏可见的边框线越少越好。

### 9.5 翻车点自检表(十条)

| # | 翻车点 | 红线 |
|---|---|---|
| 1 | 纯黑白入板 | 禁用 `#000` / `#FFF`;底用 `--bg` 系,文字用 `--text` 系 |
| 2 | 对比压线 | 正文对比贴着 4.5:1 做 = 翻车;正文目标 ≥7:1 |
| 3 | 渐变过多 | 单屏渐变背景 >2 处;渐变只做氛围,不做结构 |
| 4 | 阴影过重 | 暗底阴影 alpha ≤ .15、blur ≤24px;v3 已裁决:卡片阴影废除,`--shadow-pop` 降为 .15/24px,发光档 `--shadow-glow` .15 合规 |
| 5 | 字号比不足 | 相邻层级字号比 <1.2;现阶梯 h3→正文 18/16=1.13 为已知例外(正文 16px 是硬下限),其余逐级 ≥1.22 |
| 6 | 框中框 | 卡片内再嵌带边框块;嵌套用 `--surface-2` 明度差,不再加框 |
| 7 | 行长失控 | 中文正文行长超出 28-38 字;容器 `max-width` ≤38em(现 `.why-text` 34em) |
| 8 | 伪粗体 | 用 letter-spacing / 文字阴影伪造字重;加粗只用 font-weight 500/600/700 |
| 9 | 玻璃噪点过度 | backdrop-blur / 噪点叠加超过 sticky header 一处;噪点纹理不进正式版 |
| 10 | 强调色一色多职 | 蓝既做链接又做装饰底又做状态;蓝=可交互、橙=强调(§1-2),大面积一律 `--blue-tint` |

## 10. v3 视觉特效(裁决清单)

> 裁决回写;实现细则以 `docs/FX-NOTES.md` 为准(raider-ui 出稿,impl-css 执行),数值差以 FX-NOTES 为准。否决项不得复活;全部特效受 §7 与 §10.6 reduced-motion 约束。

### 10.1 采纳项(判据与约束)

| 特效 | 采用判据 | 硬约束 |
|---|---|---|
| 极光带 | hero 氛围 | 挂 `.hero` 双伪元素(不建容器);`.hero` 必须补 `position:relative; overflow-x:clip`(band 宽 -20%/140%,clip 防横向滚动,老浏览器整条忽略=优雅退化);30px 高、`blur(28px)`;`fx-drift`(20s/26s)+ `fx-breathe`(9s/12s)双周期,第二层 opacity .5、alternate-reverse;`will-change:transform` 仅此 2 层;mask-composite 不支持时 `@supports` 降级隐藏(防实心色条);reduced-motion 静置首帧 |
| hero 网格 | 科技感底纹 | 唯一 DOM 新增 `.hero-grid`(aria-hidden,伪元素被极光占满);60px 线格;mask 四向渐隐;纯静态一次栅格化 |
| body 噪点 | 消除色带 | 无 DOM,挂 `body::after`:`position:fixed; z-index:5; opacity:.05; pointer-events:none`;`feTurbulence` data-URI;全站唯一,不得二次叠加 |
| 卡片渐变描边 | hover 反馈 | `.card` 必须补 `position:relative`(伪元素锚定前提);`::before` mask-exclude 1px 渐变描边,**基态 opacity .5 → hover / `.is-focused` 1**(过渡 .15s);发光 `--shadow-glow` .15 压线合规 |
| shimmer 主按钮 | CTA 吸引 | `.btn-primary` 补 `position:relative; overflow:hidden; isolation:isolate`;火花 `::before` `inset:-40%; z-index:-1; blur(6px)`,conic-gradient 白火花 `color-mix(in srgb, var(--text) 45%, transparent)`(压 accent 实底上、字下,不动实底/字色);`fx-spin` 3.5s linear infinite(`rotate:360deg`);**门控触发:默认 `animation-play-state:paused`,:hover / :focus-visible 时 running**(触屏无 hover 天然无效);reduced-motion 下 `display:none` 不变 |
| header 渐变分隔线 | 替代实线 | `.site-header::after` 1px 渐变线,`bottom:-1px` 叠盖原 border-bottom(退化安全);色走 accent / accent-2 的 color-mix |
| fade-up | 内容入场 | `fx-rise` `.6s cubic-bezier(.16,1,.3,1) both`;stagger .1s(`.d2` / `.d3`);入场类挂 4 处:.hero-badge / h1 / .hero-sub / .hero-actions |

keyframes 一律 `fx-` 前缀:`fx-drift`(translate ±6%)、`fx-breathe`(scale 1→1.25)、`fx-rise`(opacity + translateY 16px)、`fx-spin`(rotate 360°)。

**v4 修订**:极光带升级 6 色(`#1200D8` / `#FF5C35` / `#D3DD92` / `#59824F` / `#4C8DFF` / `#99C2FF`),光晕 6 层径向堆,实现照 `docs/FX-DUB.md`;6 色为 hero 区专属特许调色板(豁免 §1-2 双色分工),组件层仍蓝橙。

### 10.2 否决项(理由存档)

| 否决项 | 理由 |
|---|---|
| 渐变大标题 | 跨色相渐变字 = AI 生成站指纹 |
| 边框流光 | 廉价感,与克制气质冲突 |
| bento 网格 | 待页面内容差异化后再议,现在上会显得模板化 |
| 四色 token | 与 `.tok t0..t5` 体系冲突(§8.3) |

### 10.3 层级裁决

特效层(极光/网格/描边/火花)在内容之下、header(z:10)之下;**例外:噪点层 `body::after` 为 `z-index:5` 全屏颗粒覆盖(`pointer-events:none`),盖内容、header 之下**。所有内容锁定 `--max-w` 容器,特效只做背景,不参与布局。

### 10.4 性能红线(收编 reviewer 预案六条)

1. 动画只许 translate / scale / rotate / opacity;禁动画 `filter`、`background-position`、`mask`。
2. `will-change` 禁通配:仅极光双伪元素与按钮 spark,不给 `.card` / `.fade-up`。
3. 发光用伪元素 opacity 过渡,不过渡 `box-shadow`。
4. 噪点 data-URI ≤50KB;网格/噪点纯静态一次栅格化,噪点 opacity 锁 .05。
5. 中端机实测 ≥55fps,不达标先砍特效不砍内容;验收用 Paint flashing(除极光/spark 外无绿闪)。
6. ≤640 一律 blur 减半(极光带 28px→14px)。

### 10.5 性能豁免注记

装饰渐变计数(§9.5-3)豁免清单更新:mask / fill(功能性)、极光带、header 渐变分隔线(已裁决特效)不计入「单屏渐变 >2 处」红线。

### 10.6 reduced-motion(FX-NOTES ⑤ 五行版,整体替换现有块)

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
  .hero::before, .hero::after { animation: none; translate: -6% 0; scale: 1 1; }
  .btn-primary::before { display: none; }
  .fade-up { animation: none; }
}
```

要点:`animation-iteration-count:1` 封口防循环残留;极光静置首帧(`translate:-6% 0` / `scale:1 1`);shimmer 火花 `display:none`;fade-up 直显(去动画即自然可见)。§7-4 的全局块以本版为准(增量 = iteration-count 封口),style.css 落地时整体替换。

## 附一:现状注记 [实测]

- `style.css` v2 已落地 `--border-strong` 0.35、`--max-w` 1080px 与 §5/§6 组件,自注「唯一样式来源 docs/DESIGN.md」;§2 的 v3 值(`--text` / `--text-2` / `--text-3` / `--surface-2` / `--blue-tint`、蓝调 `--border`)、`--space-9` 48/96 口径、阴影三档(pop .15 / glow .15 / 卡片阴影废除)待 v3 波同步。
- 机制:§4 已定移动优先口径(≤640 用 `--space-7`,≥641 用 `--space-9`);§3 文档示例仍为桌面默认 + max-width 下调,数值与断点结果一致,待 raider-typo 排版稿统一时对齐;字重伪粗体防线已入档,h1/h2 表值降 600 同步合并。
- 待落码:§8 组件(`.slider` / `.prob-row` / `.tok` 基类与三态 / `.cred` / `.badge--sim` / `--heat-*` / `.scroll-x` / `.math-pop`)、§5 `.toggle`、§9 token、§10 特效(极光带/网格/噪点/描边卡/shimmer/渐变分隔线/fade-up),以对应章节为准。

## 附二:v3 验收标尺 v1.1 修订(供 reviewer-design 合并)

四条修订由 raider-method 预检提出,条目编号沿用 reviewer-design 验收标尺:

1. **C1 豁免**:mask / fill 用途的渐变不计入「装饰渐变计数」(功能性)。
2. **B2 豁免**:`--radius-full` 胶囊形豁免圆角/描边类红线。
3. **A5 豁免**:负值豁免(触达外扩 `inset: -10px` / `inset: -4px`、负 margin 补触达区)。
4. **A2 抓法补充**:`font:` 简写纳入检查——`font: 500 10px/1 ...` 与独立 `font-weight` 同判(伪粗体防线,§3)。
