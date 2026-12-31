# v3-2 特效实现细则（raider-ui 出稿，lead 放行 impl-css 执行）

> 实况基线：style.css 637 行；`.hero::before/::after`、`.card::before`、`.site-header::after` 空闲；仅 `.cred::after` 与 reset 用伪元素；0 个 @keyframes；L631-637 已有 reduced-motion 块但缺 iteration-count 封口。

## 结论
1. 极光带挂 `.hero` 双伪元素，不建 `.hero-fx` 容器。但 `.hero` 现无 position/overflow，body 无 overflow-x 防线——band 是 -20%/140% 宽，必须补 `position:relative; overflow-x:clip`（clip 不产生滚动容器，老浏览器整条忽略=优雅退化）。
2. 网格层需要 1 行 DOM（伪元素被极光占满）；噪点不需要 DOM，挂 `body::after`。
3. 卡片唯一真冲突：`.card` 现无 position，::before 会锚错祖先，必须补 relative。
4. shimmer 不动 .btn-primary 的 accent 实底/accent-ink 字色，火花用 isolation+z-index:-1 压在实底上、文字下。

## ① style.css：紧接 .hero-assure 之后插入
```css
/* v3-2：极光带(dub 等价)+网格+噪点+入场；色全走 color-mix(token)，keyframes 加 fx- 前缀 */
.hero { position: relative; overflow-x: clip; }
.hero::before, .hero::after { content: ""; position: absolute; top: -40px; left: -20%; width: 140%; height: 30px; pointer-events: none; filter: blur(28px); will-change: transform; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--accent) 90%, transparent) 30%, color-mix(in srgb, var(--accent-2) 90%, transparent) 50%, color-mix(in srgb, var(--accent) 90%, transparent) 70%, transparent); -webkit-mask-image: linear-gradient(#000,transparent),linear-gradient(90deg,transparent,#000 15%,#000 85%,transparent); -webkit-mask-composite: source-in; mask-image: linear-gradient(#000,transparent),linear-gradient(90deg,transparent,#000 15%,#000 85%,transparent); mask-composite: intersect; }
.hero::before { animation: fx-drift 20s ease-in-out infinite alternate, fx-breathe 9s ease-in-out infinite alternate; }
.hero::after { opacity: .5; animation: fx-drift 26s ease-in-out infinite alternate-reverse, fx-breathe 12s ease-in-out infinite alternate-reverse; }
@keyframes fx-drift { from { translate: -6% 0; } to { translate: 6% 0; } }
@keyframes fx-breathe { from { scale: 1 1; } to { scale: 1 1.25; } }
.hero-grid { position: absolute; inset: 0; pointer-events: none; background-image: linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px); background-size: 60px 60px; -webkit-mask-image: linear-gradient(#000 40%, transparent), linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent); -webkit-mask-composite: source-in; mask-image: linear-gradient(#000 40%, transparent), linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent); mask-composite: intersect; }
body::after { content: ""; position: fixed; inset: 0; z-index: 5; opacity: .05; pointer-events: none; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E"); }
@keyframes fx-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
.fade-up { animation: fx-rise .6s cubic-bezier(.16,1,.3,1) both; }
.fade-up.d2 { animation-delay: .1s; }
.fade-up.d3 { animation-delay: .2s; }
```

## ② 卡片：在 .card:hover,.card.is-focused 块之后插入
```css
.card { position: relative; }
.card::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; pointer-events: none; background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 40%, transparent), var(--border) 45%, color-mix(in srgb, var(--accent-2) 30%, transparent)); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; opacity: .5; transition: opacity .15s ease; }
.card:hover::before, .card.is-focused::before { opacity: 1; }
```

## ③ shimmer：在 .btn-primary:hover 之后插入
```css
.btn-primary { position: relative; overflow: hidden; isolation: isolate; }
.btn-primary::before { content: ""; position: absolute; inset: -40%; z-index: -1; filter: blur(6px); will-change: transform; background: conic-gradient(from calc(270deg - 45deg), transparent 0deg, color-mix(in srgb, var(--text) 45%, transparent) 90deg, transparent 180deg); animation: fx-spin 3.5s linear infinite; animation-play-state: paused; /* lead 终审：常驻旋转否决，改 hover 门控（见下） */ }
.btn-primary:hover::before, .btn-primary:focus-visible::before { animation-play-state: running; }
@keyframes fx-spin { to { rotate: 360deg; } }
```

## ④ header：在 .site-header 规则之后插入（-1px 叠盖原 border-bottom，退化安全）
```css
.site-header::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 1px; pointer-events: none; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--accent) 45%, transparent) 30%, color-mix(in srgb, var(--accent-2) 45%, transparent) 70%, transparent); }
```

## ⑤ reduced-motion：整体替换现有块
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
  .hero::before, .hero::after { animation: none; translate: -6% 0; scale: 1 1; }
  .btn-primary::before { display: none; }
  .fade-up { animation: none; }
}
```

## ⑥ index.html（impl-html）：唯一 DOM 新增
- 首个子元素位插 `<div class="hero-grid" aria-hidden="true"></div>`
- 入场类挂 4 处：.hero-badge→fade-up；h1→fade-up d2；.hero-sub→fade-up d3；.hero-actions→fade-up d3

## ⑦ 性能红线（实现者自查）
1. 动画只许 translate/scale/rotate/opacity；禁动 background-position/mask。
2. blur 全站仅两处：极光带与 header backdrop-filter。
3. will-change:transform 只给极光双伪元素+按钮 spark；禁给 .card/.fade-up。
4. 网格/噪点纯静态一次栅格化；噪点 opacity 锁 .05。
5. 验收：Paint flashing 滚全页除极光/spark 外无绿闪；极光呈实心色条=mask-composite 不支持，用 @supports 包裹降级；系统「减弱动态效果」逐条核对⑤。
