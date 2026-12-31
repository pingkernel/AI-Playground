# js/tokenizer.js 接口契约 v1.1（CONTRACT-tokenizer）

> **作者 scout-interactions · lead 已裁决采纳 · 批 A 验收依据**。
> 依据 [实测]：首页 script.js 现行规则（EN_LEN=4 / T_COUNT=6 / 120ms debounce / 中文按 3 字切，余 4 字切 2+2）、docs/EXPERIMENTS-PLAN.md、experiments/token.html 现状（textarea maxlength=500、两开关 aria-pressed=false）。

## 1) 模块形态：ES module（export），不做 IIFE+window

- token.html 已写死 `<script type="module" src="./token.js">`；GitHub Pages 原生支持、无构建链；首页+三实验页共享同一份，普通 script 靠加载顺序易错。
- ES module 自带 defer 与作用域隔离；代价是 file:// 双击打不开——README 已含本地预览指引（`python3 -m http.server`，GH Pages 为 HTTP 不受影响）。

## 2) 导出签名（5 项）

| 导出 | 签名 | 行为 |
|---|---|---|
| splitTokens | `(text: string) → Array<{text, type}>` | 纯函数、无状态、无随机；type ∈ `zh\|en\|num\|punct\|space\|emoji`；**space 块包含在返回值里**，由渲染层决定丢弃/显示 |
| tokenColorIndex | `(i: number) → number` | 返回 `i % 6`（T_COUNT=6 收进模块）；i 只按 zh/en/num/punct/emoji 递增，space/`␣` 灰块不占轮换 |
| mockTokenId | `(text: string) → number` | FNV-1a 哈希映射到 **1024–9999** 四位数；同文本恒同值、无随机无 Date；UI 注明「模拟编号非官方词表 ID」 |
| countWords | `(text: string) → number` | 连续 `\p{L}\p{N}` 序列算 1 词（中西文同规则，英文长词切 5 块仍算 1 词）；空/纯空白 → 0 |
| attachTokenDemo | `({inputEl, stripEl, showSpaces=false, showIds=false, debounce=120, onRender}) → {update, setOptions, destroy}` | 绑 input 事件；渲染 `.tok t0..t5` 方块（textContent 注入防注入、方块 aria-hidden）；**挂载时执行 `stripEl.removeAttribute('aria-live')`**，live 语义由 strip 尾部**常驻摘要节点**独占承担（自带 `aria-live="polite"`，播报「已切成 N 块」，N 不含 space 块；页面 strip 禁止再自带 aria-live，否则全量重播）；空输入回落 emptyHint，**emptyHint 必须在追加摘要节点之前捕获 strip.textContent**（兼容两页不同提示语）；开关切换走 `setOptions({showSpaces, showIds})`+`update()`，页面卸载 `destroy()` 解绑 |

- **onRender(stats) 补充项（lead 已采纳）**：每次渲染（input 与 update() 同一管线）回调 `stats={tokens, chars, words, atLimit}`；tokens=非 space 块数，chars=`[...text].length` **按码点数计（如 👨‍👩‍👧‍👦=7、👩‍🔬=3）**，atLimit=码元 length 达上限（与 maxlength 口径一致）。
- **渲染结构对齐 HTML 事实来源（token.html :65–68 注释）**：`.tok` 带 `data-i` 且**仅标彩色块**；space 块渲染为 `<span class="tok is-space">␣</span>`，无 data-i、不占 t0..t5 轮换；模拟编号用 `<sup class="tok__id">#2049</sup>` 上标（命名以 style.css 约定注释为准：空格块=.tok.is-space、编号子元素=.tok__id，勿再造名）（替代 v1 的 inline-flex 两行方案）。
- **禁令**：onRender 消费方（token.js）禁止 innerHTML 写计数器容器——textContent only，保 cred（tabindex=0）焦点态持久。
- **开关归属**：aria-pressed 翻转与 setOptions 调用归页面脚本 token.js；模块不感知按钮（契约参数不含开关元素）。
- **MAX_RENDER=2000 软上限**：输入超限正常切分与计数，但不建方块，复用页面上限提示（tokenizer 本身不设上限）。

## 3) 切分规则表（定稿）

| 输入类 | 判定 | 切分 | type |
|---|---|---|---|
| 中文 | `\p{Script=Han}+` 连段 | 段内：剩 5+ 先切 3，剩 4 切 2+2，剩 2/3 整块 | zh |
| 英文字母 | `\p{L}+` | 每 4 字符硬切，不足整块（worl\|d） | en |
| 数字 | `\p{N}+` | 每 4 字符硬切（2026\|1231） | num |
| 标点 | 非空白非字母数字单字符 | 一字符一块（…… = 2 块） | punct |
| 空白 | `\s+` 连续合并为一段 | **默认不占块但 splitTokens 返回**；渲染层默认丢弃，showSpaces 时渲染 `␣`（U+2423）灰块 | space |
| emoji | `\p{Extended_Pictographic}` + ZWJ(U+200D)/肤色(U+1F3FB–FF)/VS16 连接的序列 | 贪婪整段一块（👩‍🔬、👨‍👩‍👧‍👦 各 = 1 块） | emoji |
| 其他文字 | 假名/谚文/西里尔等落 `\p{L}` 兜底 | 按 en 每 4 字符切 | en |

- **与旧 script.js 的唯一规则差异（新行为，已裁决接受）**：字母与数字从同一捕获组拆为两段——`GPT4` 由 1 块变 GPT|4 两块、`v2` 变 v|2；纯中文/纯英文/纯数字/纯标点/标点空格分隔的混排完全不变；ZWJ 吸收（absorb）属修复性变更（👩‍🔬 类序列从拆散 3 块变整块）。回归用例见 docs/REGRESSION-homepage.md。

## 4) 首页 script.js 改造说明

- index.html 底部 script 标签 `<script src="script.js">` → `<script type="module" src="./script.js"></script>`；**module 自带 defer，勿再叠 defer 属性**；DOM 解析完才执行，现有防御式 getElementById 逻辑不动。
- script.js 删除 SEG_RE/chunkZh/chunkEn/splitTokens 本地实现，头部 `import { splitTokens } from './js/tokenizer.js';`，渲染前过滤 space 块。
- **相对路径基准 = HTML 所在目录**：首页用 `./js/tokenizer.js`，experiments/*.js 用 `../js/tokenizer.js`。

## 5) 边界行为表

| 输入 | splitTokens | 计数器 | 渲染 |
|---|---|---|---|
| 空串 `''` | `[]` | 全 0 | 回落 emptyHint（纯文本、无 .tok、读屏可读） |
| 纯空白 `' \n '` | 1 个 space 块 | tokens=0、chars>0 | 同空串回落（space 默认丢弃） |
| 达上限（实验页 500 / 首页 40） | 正常切满 | atLimit=true | 实验页 limit-note 显示；首页无提示元素 |
| 纯标点 `？！……` | 4 个 punct 块 | 正常 | 正常彩块，非异常态 |
| 全 ZWJ emoji `👩‍🔬` | 1 个 emoji 块 | tokens=1 | 一整块彩块 |
| 超过 MAX_RENDER=2000 字符 | 正常切分 | 计数正常更新 | 只更新计数不建方块，复用上限提示 |

## 6) 首页回归结论

**采纳 lead 裁决：接受字母数字拆段新行为**（首页无预设句可换、placeholder 不含字母数字相邻串）；ZWJ 吸收为修复性变更一并接受。首页改造放行以 docs/REGRESSION-homepage.md 为准：R1–R6 行为项 + C1–C5 手抄用例（必含「用Python写代码」「3.1415926」「GPT4」）全部通过。
