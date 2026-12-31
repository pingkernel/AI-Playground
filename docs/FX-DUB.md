# dub.co 设计系统劫掠情报（v4 施工圣经）

> raider-dub 实测 github.com/dubinc/dub main 分支逐文件核对所得。v4 方向：黑底大面积彩色光晕 + 强渐变冲击 + 双主题（维护者 2027-01-01 拍板）。

## A. dub 双主题变量表（原值，RGB 三元组写法 `rgb(var(--x)/<alpha>)`）

机制：`:root,.light` 一套 + `.dark` 一套，类切换。5 级背景 / 4 级边框 / 5 级文字分层。

| 层 | light | dark |
|---|---|---|
| bg-default→muted→subtle→emphasis→inverted | 255/250/245/229/23 | 0/23/38/64/250 |
| border-emphasis→default→muted→subtle | 163/212/245/229 | 115/82/38/64 |
| content-inverted→muted→subtle→default→emphasis | 255/163/115/64/23 | 0/82/163/212/250 |

主题切换事实：dub repo 已删 next-themes；线上首页白底大光晕 + 暗色导航，黑底全靠 .dark 变量翻转。

## B. 可粘贴 CSS（已适配我们的 token 名 + [data-theme=light] 架构）

### ① 主题变量骨架（5 级背景/4 级边框/5 级文字 + 中文字体栈）
```css
:root{--bg:0 0 0;--surface:23 23 23;--surface-2:38 38 38;--content:212 212 212;--strong:250 250 250;--muted:163 163 163;--line:38 38 38;--line-2:64 64 64;--accent:#4C8DFF;--accent-2:#FF5C35}
[data-theme=light]{--bg:255 255 255;--surface:250 250 250;--surface-2:245 245 245;--content:64 64 64;--strong:23 23 23;--muted:115 115 115;--line:229 229 229;--line-2:212 212 212}
body{background:rgb(var(--bg));color:rgb(var(--content));font-family:"MiSans","HarmonyOS Sans SC","PingFang SC","Noto Sans SC",system-ui,sans-serif;transition:background .3s,color .3s}
h1,h2,h3{font-weight:500;letter-spacing:-.01em;line-height:1.15}
```

### ② aurora 光带（6 色等距 stop、双层反向漂移；带高 29px、blur 28px、罩高 80px）
```css
.aurora{position:absolute;inset:0 0 auto;height:80px;pointer-events:none;-webkit-mask-image:linear-gradient(#000,transparent),linear-gradient(90deg,transparent,#000 15%,#000 85%,transparent);mask-image:linear-gradient(#000,transparent),linear-gradient(90deg,transparent,#000 15%,#000 85%,transparent);-webkit-mask-composite:source-in;mask-composite:intersect}
.aurora i{position:absolute;top:-40px;left:-20%;width:140%;height:29px;filter:blur(28px);will-change:transform;background:linear-gradient(var(--d,90deg),transparent,#1200D8 14.3%,#FF5C35 28.6%,#D3DD92 42.9%,#59824F 57.1%,#4C8DFF 71.4%,#99C2FF 85.7%,transparent);animation:aurora-drift 20s ease-in-out infinite alternate,aurora-breathe 9s ease-in-out infinite alternate}
.aurora i:last-child{--d:270deg;opacity:.5;animation-direction:alternate-reverse;animation-duration:26s,12s}
@keyframes aurora-drift{from{translate:-6% 0}to{translate:6% 0}}
@keyframes aurora-breathe{from{scale:1 1}to{scale:1 1.25}}
```

### ③ hero 六层径向光堆（垫 hero 底部，transform:scaleY(-1)）+ conic 大色轮
```css
.hero-glow{position:absolute;left:-40px;right:-40px;bottom:0;height:60%;opacity:.4;filter:blur(100px);transform:translate3d(0,0,0);-webkit-mask-image:radial-gradient(closest-side,#000 100%,transparent 100%);mask-image:radial-gradient(closest-side,#000 100%,transparent 100%);background:radial-gradient(77% 116% at 37% 67%,#EEA5BA,rgba(238,165,186,0) 50%),radial-gradient(56% 84% at 34% 56%,#3A8BFD,rgba(58,139,253,0) 50%),radial-gradient(85% 127% at 100% 100%,#E4C795,rgba(228,199,149,0) 50%),radial-gradient(82% 122% at 3% 29%,#855AFC,rgba(133,90,252,0) 50%),radial-gradient(90% 136% at 52% 100%,#FD3A4E,rgba(253,58,78,0) 50%),radial-gradient(102% 143% at 92% 7%,#72FE7D,rgba(114,254,125,0) 50%)}
.conic-wash{position:absolute;inset:0;width:100%;aspect-ratio:1;filter:saturate(1.5);-webkit-mask-image:radial-gradient(70% 100% at 50% 0,#000 70%,transparent);mask-image:radial-gradient(70% 100% at 50% 0,#000 70%,transparent);background:conic-gradient(from -45deg at 50% -10%,#4C8DFF 0deg,#FF0000 172.98deg,#855AFC 215.14deg,#FF5C35 257.32deg,#4C8DFF 360deg)}
.conic-wash::after{content:"";position:absolute;inset:0;-webkit-backdrop-filter:blur(100px);backdrop-filter:blur(100px)}
```

### ④ 渐变字 / 1px 渐变描边卡 / badge 药丸
```css
.grad-text{font-weight:600;background:linear-gradient(90deg,#4C8DFF,#FF5C35 35%,#FFB56B 60%,#4C8DFF) no-repeat 0 50%/200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:gradient-move 5s linear infinite}
@keyframes gradient-move{0%{background-position:0% 50%}100%{background-position:200% 50%}}
.grad-border{border:1px solid transparent;border-radius:16px;background:linear-gradient(rgb(var(--surface)),rgb(var(--surface))) padding-box,linear-gradient(135deg,var(--accent),var(--accent-2)) border-box}
.pill{display:inline-flex;align-items:center;height:28px;padding:0 16px;border-radius:999px;border:1px solid rgb(var(--line-2));background:rgb(var(--surface));font-size:12px;color:rgb(var(--strong))}
```

### ⑤ 发光按钮（hover ring-4 是 dub 发光感的全部秘密）/ 玻璃导航 / 主题切换钮
```css
.btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 20px;border-radius:8px;border:1px solid rgb(var(--strong));background:rgb(var(--strong));color:rgb(var(--bg));font-size:16px;transition:all .15s}
.btn:hover{box-shadow:0 0 0 4px rgb(var(--line-2)/.35),0 0 24px rgba(76,141,255,.35)}
.btn--ghost{background:transparent;border-color:rgb(var(--line-2));color:rgb(var(--strong))}.btn--ghost:hover{background:rgb(var(--surface-2));box-shadow:none}
.btn--accent{background:linear-gradient(135deg,var(--accent),var(--accent-2));border-color:transparent;color:#fff}
.nav--glass{position:sticky;top:0;z-index:30;background:rgb(var(--bg)/.75);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border-bottom:1px solid rgb(var(--line)/.4)}
.theme-toggle{display:grid;place-items:center;width:36px;height:36px;border-radius:8px;border:1px solid rgb(var(--line-2));background:rgb(var(--surface));color:rgb(var(--strong));cursor:pointer;transition:transform .2s,background .2s}
.theme-toggle:hover{background:rgb(var(--surface-2))}.theme-toggle:active{transform:scale(.9)}
.theme-toggle svg{width:16px;height:16px}.theme-toggle .moon{display:none}[data-theme=light] .theme-toggle .moon{display:block}[data-theme=light] .theme-toggle .sun{display:none}
```
切换 JS：`btn.onclick=()=>{const h=document.documentElement;h.dataset.theme=h.dataset.theme==="light"?"dark":"light";localStorage.setItem("theme",h.dataset.theme)}`，初始化先读 localStorage。

### ⑥ 网格/点阵纹理 + 特性卡 hover（网格 80px 黑 10% 纵向渐隐；点阵 2px 点 12px 节距）
```css
.grid-bg{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgb(var(--strong)/.1) 1px,transparent 1px),linear-gradient(90deg,rgb(var(--strong)/.1) 1px,transparent 1px);background-size:80px 80px;-webkit-mask-image:linear-gradient(transparent,#000 70%);mask-image:linear-gradient(transparent,#000 70%)}
.dots{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(rgb(var(--strong)/.1) 2px,transparent 2px);background-size:12px 12px;background-position:1px 1px;-webkit-mask-image:radial-gradient(40% 80%,transparent 50%,#000);mask-image:radial-gradient(40% 80%,transparent 50%,#000)}
.feature::before{content:"";position:absolute;left:50%;top:33%;width:50%;height:50%;transform:translate(-50%,-50%);border-radius:999px;opacity:.1;filter:blur(50px);background:conic-gradient(from 270deg,#F4950C,#EB5C0C,transparent,transparent)}
.feature .graphic{transition:filter .3s,opacity .3s}.feature:hover .graphic{opacity:.7;filter:blur(3px)}
.feature .tip{position:absolute;inset:0;display:grid;place-items:center;opacity:0;transition:opacity .3s}.feature:hover .tip{opacity:1}
```

### ⑦ 通用动效（缓动标配 cubic-bezier(.16,1,.3,1)；hero 进场拉长到 1s offset 20px）
```css
@keyframes slide-up-fade{from{opacity:0;translate:0 20px}to{opacity:1;translate:0 0}}
.slide-up-fade{animation:slide-up-fade .4s cubic-bezier(.16,1,.3,1) both}
@keyframes fade-in-blur{0%{opacity:0;filter:blur(4px)}100%{opacity:1;filter:blur(0)}}
@keyframes text-appear{from{opacity:0;transform:rotateX(45deg) scale(.95)}to{opacity:1;transform:rotateX(0) scale(1)}}
@keyframes float{0%,100%{transform:scale(1) rotate(0) translateX(5%)}50%{transform:scale(1.05) rotate(180deg) translateX(5%) rotate(-180deg)}}
@keyframes pulse-scale{0%{transform:scale(.8);opacity:0}30%{opacity:1}100%{transform:scale(2);opacity:0}}
```

## C. v3 → dub 感差距清单（10 条）
1. 光晕量级：单层低透明 → hero 6 层 radial（56–143%）+ blur 100px + opacity .4；光晕占 hero 版面 ≥60%
2. 主题：单主题 → 18 变量双层分层；黑底版 --bg 定 0 0 0（dub .dark 原值），光晕配方原样迁移
3. 字重：600 封顶 → 标题 500（可变字重中档），仅渐变字/强调 600；标题别一水 600
4. 排版：h1 48px(sm) leading 1.15 + text-balance；h2 40px；正文 16-20px 用 muted 灰；行高 1.5
5. 间距：section 80px、卡内 56px、hero 内 80px；分栏用 1px 分隔线而非大 gap
6. 容器：1280（nav/footer）/1024（hero/卡片栅格）/576px（标题文案列）三档
7. 圆角：卡 16 / 按钮输入 8 / toast 10 / pill 999
8. 动效：aurora 双层反向永不同相 + slide-up-fade .4s + hover 图形 blur(3px) opacity .7 + 按钮 ring 4px
9. 纹理：80px 网格 + 12px 点阵
10. 玻璃/描边：nav 75% blur 16px；强调卡 padding-box/border-box 双背景渐变描边

## D. 来源（前缀 https://github.com/dubinc/dub/blob/main/）
packages/tailwind-config/themes.css · tailwind.config.ts · apps/web/ui/shared/aurora-gradient.tsx · new-background.tsx · ui/placeholders/hero.tsx · cta.tsx · features-section.tsx · packages/ui/src/button.tsx · max-width-wrapper.tsx · grid.tsx · dots-pattern.tsx · nav/nav.tsx · apps/web/styles/fonts.ts · ui/colors.ts · shared/modal-hero.tsx

## E. v4 裁决（lead）
- 光晕层（极光 6 色带/6 层光堆/conic 洗底/渐变字）= hero 区专属特许调色板，不受双色纪律约束；组件层（按钮/卡/徽章/图表）仍蓝橙双色
- H1 关键词用 .grad-text（v3 的否决翻转：dub 风格渐变字是签名，用户拍板 dub.co）
- 双主题：`<html data-theme="dark">` 默认；:root=dark，[data-theme=light] 覆盖；localStorage 持久；首访读 prefers-color-scheme；js/theme.js 同步早期脚本防 FOUC，四页 <head> 均引
- 亮色主题对比度硬门禁：文字色对 bg ≥4.5（design-tokens 出表，check-contrast.js 扩展双主题断言）
- 字体不引 webfont（中文栈系统字），Satoshi 列为可选二期
