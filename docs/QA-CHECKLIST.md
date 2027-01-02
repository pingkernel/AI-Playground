# QA-CHECKLIST · 首页发布门禁（v1 → v4）

> **用途：lead 在每个提交前的发布门禁。** 逐条执行「验证方法」，全部「通过□」打勾才允许 commit；
> 任何一条「未过□」即打回，不许带病提交。判据来源：两位审查员对 v1（commit 6bc50ab，2026-12-31）的评审结论合并。
>
> - 执行位置：仓库根目录 `/home/ping/AI-Playground`，命令可直接粘贴；`node` ≥ 14。
> - 状态标记：**「复验」** = v1 已达标项，防回归，每次提交前照跑；**「待修复后验」** = v1 遗留问题 + v2 新增项，随 v2 批次落地后、本提交前必须复验。
> - 基线说明：截至本清单落盘，v2 各项已在工作树实现（未提交）。若此刻跑出「未过」，说明出现回归，直接按未过处理。
> - 排序：先易后难 —— 01–07 一行命令/简单手测；08–13 结构与交互联动；14–16 计算复核与 IME 手测，最易漏。
> - **17–26 = v4 双主题断言**（2027-01-02 扩充）。标「v4 待落地」= 截至扩充时仅在 `preview/index.html` 原型或 `js/theme.js` 中存在、尚未接入四页/style.css，落地后逐条复验。

| 编号 | 项目 | 验证方法 | 预期结果 | 通过□/未过□ |
|---|---|---|---|---|
| 01 | 零 innerHTML（复验） | `grep -n "\.innerHTML" script.js index.html` | 无输出、退出码 1。注：全文 grep `innerHTML` 会命中 script.js:33 注释一处，属正常，非使用 | 通过□ / 未过□ |
| 02 | 教学模拟标注两处（复验） | `grep -n "教学模拟\|非真实" index.html script.js` | ≥2 处：index.html:34 页面可见标注「教学模拟切分，非真实 tokenizer」+ script.js:1–2 头注释 | 通过□ / 未过□ |
| 03 | 页脚本地计算声明（待修复后验；2026-12-31 冒烟发现回退） | `grep -n "本地" index.html` | footer-note 含「所有实验与计算都在浏览器本地完成…」，读屏可读。冒烟实测：footer-note 已回退为 v1 文案「本站实验用于理解原理…」→ 当前未过，须补回 | 通过□ / 未过□ |
| 04 | landmark 完整（复验） | `grep -n -e "<header" -e "<main" -e "<nav" -e "<footer" index.html` | header / nav（aria-label="站点导航"）/ main / footer 各恰 1 个；读屏地标列表一致 | 通过□ / 未过□ |
| 05 | prefers-reduced-motion 降级（复验） | `grep -n -A3 "prefers-reduced-motion" style.css`；手测：系统开「减少动态效果」后刷新 | @media 块存在（当前 ≈772 行，行号随 v2 改动漂移）：动画压到 .01ms、`scroll-behavior: auto`；开启后页面无动画/平滑滚动 | 通过□ / 未过□ |
| 06 | 触达 ≥44px（复验） | `grep -c "min-height: 44px" style.css`；手测 DevTools 量 .btn、.nav-link、.card-btn、.demo-chip | ≥4 处 min-height 规则；上述元素可点区域均 ≥44×44px | 通过□ / 未过□ |
| 07 | 防抖无泄漏（复验） | 手测：输入框 200ms 内连敲 10 键，停手 120ms 后观察；`grep -n "clearTimeout" script.js` | 停手后 token 条只刷新一次、控制台无报错；每次 input 回调先清旧 timer（DEBOUNCE_MS=120），无 setInterval 残留 | 通过□ / 未过□ |
| 08 | .card.is-focused 有 CSS 规则（待修复后验） | `grep -n "card.is-focused" style.css`；手测 Tab 聚焦卡片内按钮 | style.css:367 起存在焦点态规则（描边/阴影可见）；聚焦时卡片出现明显焦点样式 | 通过□ / 未过□ |
| 09 | 卡片死链已消（待修复后验） | `ls experiments/*.html`；手测逐一点击 3 张卡片按钮 | token.html / temperature.html / attention.html 均存在；点击各自进入页面，控制台无 404 | 通过□ / 未过□ |
| 10 | 玩不坏文案（待修复后验） | `grep -n "玩不坏" index.html` | hero-assure 一句「放心乱试，演示跑在你浏览器里，玩不坏任何东西。」可见且读屏可读 | 通过□ / 未过□ |
| 11 | SVG 缩略图 ×3（待修复后验） | `grep -c "<svg" index.html`；`grep -n "card-thumb" index.html` | 计数 = 3（每张卡片一内联 SVG），外层 .card-thumb 容器带 `aria-hidden="true"`，读屏不播报图形 | 通过□ / 未过□ |
| 12 | aria-disabled 禁用按钮（待修复后验） | `grep -c 'aria-disabled="true"' index.html`；手测 Tab + 读屏；点击按钮 | 与 09 联动：实验页不存在 ⇒ 计数 = 3 且点击不跳转、读屏报「不可用」；实验页已存在 ⇒ 按钮须摘掉 aria-disabled 且可正常导航。**两态不得混用**（活的禁用按钮 = 未过） | 通过□ / 未过□ |
| 13 | 默认演示 chips（待修复后验） | 手测：首屏不输入任何内容观察 #hero-tokens；点击任一 chip；`grep -n "demo-chip" script.js style.css` | 首屏即显示预设演示分块（非空提示语）；点击 chip 把对应例句填入输入框并触发切分；script.js 动态创建 + CSS .demo-chip 样式均在 | 通过□ / 未过□ |
| 14 | --border-strong 非文字对比 ≥3:1（待修复后验） | 门禁：`node scripts/check-contrast.js`（以退出码判定）；独立复核单行：`node -e 'const L=c=>{const f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};const mix=(a,b)=>b.map(x=>Math.round(a*255+(1-a)*x));const cr=(x,y)=>+(((Math.max(L(x),L(y))+.05)/(Math.min(L(x),L(y))+.05)).toFixed(2));const s=[19,26,46],g=[11,16,32];console.log("over surface",cr(mix(.35,s),s),"over bg",cr(mix(.35,g),g))'` | 脚本退出码 0、末行 PASS、--border-strong 行 ≥3.00；独立复核两值均 ≥3.00（α=0.35 实测 3.2 / 3.2）。改回 α=0.28 会得 2.51 / 2.46 → 未过 | 通过□ / 未过□ |
| 15 | ZWJ emoji 合并（待修复后验） | 手测：向输入框粘贴「👨‍👩‍👧‍👦」（家庭 emoji，内含 U+200D）；`grep -n "200D" script.js` | 整串合为 **1 块**，不按码点碎成 5+ 块；script.js 有 ZWJ 序列处理逻辑（≈:92） | 通过□ / 未过□ |
| 16 | IME 拼音组合期碎块（待修复后验） | 手测（真实中文拼音输入法，如 fcitx5）：聚焦输入框连续键入 `nihao`，观察组合期；上屏确认后再看；`grep -n "composition" script.js` | 组合期（候选未上屏）token 条不逐键碎裂重排、aria-live 不连环播报；上屏后按最终文本一次切分。代码层 compositionstart 置标志、compositionend 才 render（script.js:57–61）。**headless 测不出 IME，必须真手测** | 通过□ / 未过□ |
| 17 | 双主题切换 + 持久化（v4 已接线，可验语义层） | 手测点 `#theme-toggle`；控制台读 `document.documentElement.dataset.theme` 与 `localStorage.getItem('gz-theme')`；刷新后重读；`grep -n "js/theme.js" index.html experiments/*.html` | 每点一次 `html[data-theme]` 在 light/dark 间翻转，`gz-theme` 同步写入；刷新后主题保持、无暗→亮闪跳（theme.js 在 style.css 之前加载，index.html:5 / experiments:11 已核）。视觉翻面依赖 24 的 light token——24 未过前 17 仅语义层生效 | 通过□ / 未过□ |
| 18 | 首访跟随系统（v4 待落地） | 控制台 `localStorage.removeItem('gz-theme')` 后刷新；系统外观分别设亮色/暗色各刷新一次；`grep -n "prefers-color-scheme: light" js/theme.js` | 无存储时：系统亮色 → data-theme=light；系统暗色或无偏好 → 默认 dark。theme.js 命中 matchMedia light 判定 | 通过□ / 未过□ |
| 19 | 对比度脚本双主题两段全 PASS | `node scripts/check-contrast.js; echo "exit=$?"` | 输出含 DARK 与 LIGHT 两段，每段末行均 PASS（文字 ≥4.50、边框 ≥3.00），退出码 0。当前仅 DARK 一段 → 未过，须扩脚本解析 `[data-theme="light"]` token 块 | 通过□ / 未过□ |
| 20 | .grad-text 渐变字两主题可读（v4 待落地） | 手测两主题目测 h1 等渐变字；`grep -n "grad-text" style.css`；`grep -n "text-shadow" style.css` | `.grad-text` 规则存在，两主题下渐变首尾色对底色均可读、无发灰糊边；text-shadow 命中处均**不**作用于 .grad-text（渐变字靠 background-clip:text，不用阴影描边补对比）。当前 .grad-text 0 命中 → 未过 | 通过□ / 未过□ |
| 21 | 四页均有 #theme-toggle 且日月图标随主题切换（v4 结构就位，CSS 待补） | `grep -c 'id="theme-toggle"' index.html experiments/*.html`；手测两主题看图标；`grep -n "\.sun\|\.moon" style.css` | 四页各恰 1 个 #theme-toggle（aria-label="切换深浅色主题" + sun/moon 双 SVG 已核，各页 2 个）✓；**显隐规则须在 style.css：亮色 .moon 显示 .sun 隐、暗色反之**。当前 style.css 0 命中 → 两图标同显，未过 | 通过□ / 未过□ |
| 22 | 三张实验卡无 aria-disabled、徽章均「可玩」（v4 已落地，随提交复验） | `grep -c "aria-disabled" index.html`；`grep -n 'class="badge"' index.html` | aria-disabled 计数 = 0；三条 badge 文案均为「可玩」。冒烟已核：计数 0、三徽章均「可玩」（index.html:63/70/77） | 通过□ / 未过□ |
| 23 | .card hover 渐变描边过渡 + reduced-motion 直接显形 | 手测：悬停卡片看描边 150ms 由淡变亮、移开复原；系统开「减少动态效果」再悬停；`grep -n -A3 "prefers-reduced-motion" style.css` | 常态 `.card::before` opacity .5 → hover/.is-focused 1（transition .15s，style.css:376–377）；reduced-motion 下无过渡、悬停**即刻显形**（块内 transition-duration .01ms 或 transition:none）。只去过渡不去显形——描边消失即未过 | 通过□ / 未过□ |
| 24 | 极光带/光堆亮色下不刺眼（v4 待落地） | 手测切亮色：观察 hero 顶部极光带（.hero::before/::after）与卡片光堆，对比暗色；`grep -n "data-theme=.light" style.css` | 亮色下 `.hero::before`/`.hero::after` 等发光层 opacity 明显低于暗色（或改用不刺眼的 blur/色值），目测无大片泛白；规则位于 `[data-theme="light"]` 作用域。当前 style.css 零命中 → 未过 | 通过□ / 未过□ |
| 25 | .prob-bars.is-expanded 展开收起三态同步 | 手测 experiments/temperature.html：点 `#prob-expand` 两次，每次读 `document.getElementById('prob-expand').getAttribute('aria-expanded')` 与 `document.getElementById('prob-bars').className`；`grep -c "prob-row--extra" experiments/temperature.html` | 三态同步翻转：① aria-expanded false→true→false；② #prob-bars 的 .is-expanded 加→去，.prob-row--extra 隐藏行（6 条）随之显/隐；③ 按钮文案「展开其余」⇄「收起」。任一不同步 = 未过 | 通过□ / 未过□ |
| 26 | meta description 为 v4 发布主推句 | `grep -n 'name="description"' index.html` | content 为「AI 拆解实验室：零基础也能玩的中文 AI 科普站——把 Token、温度、注意力做成能上手拆的小实验，打开浏览器就能玩。」一字不差 | 通过□ / 未过□ |

---

## 交付记录

- 2026-12-31 qa-writer 落盘。核对过的事实：experiments/ 三页已存在；.card.is-focused 规则在 style.css:367 起；--border-strong 已改 α=0.35 且 `node scripts/check-contrast.js` PASS（3.20/3.20/3.14）；IME composition 处理、ZWJ 处理（script.js:92）、.demo-chip 均已在工作树；innerHTML 仅 script.js:33 注释命中。
- 2026-12-31 冒烟验证（16 条粘贴命令逐条跑过）发现 **03 页脚声明已回退**（footer-note 回到 v1 文案，grep「本地」零命中）——队友并行改写 index.html 时丢了该句，提交前须补回。本清单即为门禁抓回归的实例。
- 最易漏测：**12 与 09 的联动**——两条单独看都能「过」，合起来却可能出现「页面已存在但按钮仍挂着 aria-disabled」的活的禁用按钮；门禁时必须两态对照检查。
- 2027-01-02 qa-writer 扩 v4 双主题断言 17–26（仓库为并行改动中的活靶，状态以冒烟时点为准）。核对事实：`js/theme.js` 已接线四页（index:5 / experiments:11）；`#theme-toggle` 四页各 1，aria-label + sun/moon 双 SVG 就位；aria-disabled 清零、三徽章均「可玩」；meta description 已是 v4 主推句；prob-bars 开关已实现（temperature.js:135–139）。**仍缺：style.css 零 light 主题规则**（`[data-theme=light]`、.sun/.moon 显隐、发光层降 opacity 全部 0 命中，仅 preview/index.html 原型有）；check-contrast.js 仅 DARK 一段；`.grad-text` 无。→ 19/20/24 未过；21 的 CSS 显隐未过（结构已过）；17 可验语义层；18/22/23/25/26 可直接验。
