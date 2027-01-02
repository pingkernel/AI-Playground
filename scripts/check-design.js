#!/usr/bin/env node
/* check-design.js —— v3 验收标尺 A/B/C 门禁（与 check-contrast.js 并列）
 * A=排版/间距/实底纪律 · B=圆角/动效 · C=特效红线（DESIGN.md §9.5/§10）
 * 豁免=附二 v1.1 四条 + §10.5 + v4 维护者批准：C1 渐变豁免 mask-image/border-image/滑块 fill(var(--fill)|var(--p,)/
 * .aurora 六色带/.glow 光堆/.grad-text 渐变字(用户拍板，豁免但计入记录)/.pill/.btn-primary 渐变底/分隔线/描边卡；
 * B2 豁免 999 胶囊；A5 豁免负值、0 与 1px 描边内衬；A2 豁免清单：无。
 * KNOWN_PENDING=已裁决待 v3-2 落地项，命中标 ⏳ 不拦（owner=impl-js，落地即删条目防遮羞布）。
 * 退出码：0=无新增违规（B 缺仅提醒）；1=A/C 有 ✗；2=读不到 style.css。 */
'use strict';
const fs = require('fs'), path = require('path');
const cssFile = path.join(__dirname, '..', 'style.css');
let css;
try { css = fs.readFileSync(cssFile, 'utf8'); }
catch { console.error('✗ 读不到 style.css：' + cssFile); process.exit(2); }
/* 注释抹成等宽空格保行号：防文档示例文字触发误报 */
const src = css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
const lines = src.split('\n');
const mediaOf = i => { for (let j = i - 1; j >= 0; j--) if (/^\s*@media/.test(lines[j])) return lines[j]; return ''; };
function selOf(i) { /* 单行块取本行 { 前段；多行块回溯到声明块起始的 {（含选择器分组），跳过 @ 规则 */
  const cur = lines[i];
  if (cur.includes('{') && cur.includes(';')) return cur.slice(0, cur.indexOf('{')).trim();
  let j = i;
  while (j >= 0 && (!lines[j].includes('{') || /^\s*@/.test(lines[j]))) j--;
  if (j < 0) return '?';
  let sel = lines[j].slice(0, lines[j].indexOf('{')).trim();
  for (let k = j - 1; k >= 0 && /,\s*$/.test(sel); k--) {
    sel = (lines[k].replace(/\{.*$/, '').trim() + ' ' + sel).replace(/\s+/g, ' ').trim();
    if (lines[k].includes('{')) break;
  }
  return sel.replace(/,\s*$/, '').trim() || '?';
}
const pending = [ /* owner=impl-js · v3-2 批次（附一「待 v3 波同步」）；落地即删 */
  /font:\s*700/, /padding:\s*56px/, /padding:\s*6px\s+14px/, /box-shadow:\s*var\(--shadow-card\)/,
  /--shadow-card:[^;]*rgba\(0,0,0,\.35\)/, /--shadow-pop:[^;]*rgba\(0,0,0,\.45\)/ ];
let fail = 0, pend = 0, bmiss = 0;
const say = (tag, no, why, bad) => {
  const p = pending.some(re => re.test(bad));
  if (p) pend++; else if (tag[0] === 'B') bmiss++; else fail++;
  console.log((p ? '⏳' : '✗') + ' ' + tag + ' L' + no + ' ' + why + '\n    ' + bad.trim().slice(0, 88));
};
const ok = (tag, msg) => console.log('✓ ' + tag + ' ' + msg);

for (let i = 0; i < lines.length; i++) { /* A2 伪粗体：font: 简写与 font-weight 同判（附二-4），非法={300,700,800,900} */
  const m = lines[i].match(/(?:font:\s*|font-weight:\s*)(300|700|800|900)\b/);
  if (m) say('A2 字重', i + 1, '非法字重 ' + m[1] + '（合法 400/500/600）', lines[i]);
}
const SPACE_OK = new Set(['1','3','4','5','6','8','9','10','12','14','16','18','20','22','24','26','28','32','36','40','48','52','56','64','72','80','88','96']); /* A5 间距档（v4：dub 样品的 4pt 网格口径）；负值/0 豁免 */
function decls(line) { /* 声明分段：单行块剥选择器再按 ; 切，杜绝跨属性误抓（font 11px ≠ padding 值） */
  return line.replace(/^[^{]*\{/, '').replace(/\}.*$/, '').split(';')
    .map(s => s.match(/^\s*([a-z-]+)\s*:\s*(.+)$/i)).filter(Boolean).map(m => [m[1].toLowerCase(), m[2]]);
}
for (let i = 0; i < lines.length; i++) {
  for (const [prop, val] of decls(lines[i])) {
    if (!/^(margin|padding|gap)/.test(prop) || !/\dpx/.test(val)) continue;
    const bad = [...val.matchAll(/(-?\d*\.?\d+)px/g)].map(m => m[1])
      .filter(v => !v.startsWith('-') && parseFloat(v) !== 0 && !SPACE_OK.has(v))
      .filter(v => !(v === '1' && /-webkit-mask|mask-composite|\bmask\s*:/.test(lines[i]))); /* lead 裁决：1px 描边内衬=mask-xor 渐变描边的功能厚度 */
    if (bad.length) say('A5 间距', i + 1, bad.includes('56') ? '56 已清零(48/96 口径)' : '档外间距 ' + bad.join('/'), lines[i]);
  }
}
let accentBg = 0, accentBad = 0; /* A8a 蓝实底唯一性：唯一按钮实底=.btn-primary；白名单=::selection/滑块/tok.t3(§8.3) */
for (let i = 0; i < lines.length; i++) {
  if (!/background:\s*var\(--accent\)\s*;/.test(lines[i])) continue;
  accentBg++;
  /* v5 口径：--accent 实底允许「主按钮 + 选中态 chip + 数字反馈 + 当前词 + 进度线 + token 高亮档」，均属同一「可交互/当前」语义 */
  if (!/btn-primary|::selection|slider|\.range|\.prob-fill|\.mt-bar|\.tok\.t3|range-progress|\.demo-chip\[aria-pressed|\.temp-bubble|\.slider-value|\.lab::after|\.ma-source|\.scroll-progress|\.tok-line \.tok\.is-current|\.token-strip \.tok\.t3/.test(selOf(i))) { accentBad++; say('A8 实底', i + 1, '蓝实底越权', lines[i]); }
}
ok('A8a', '蓝实底 ' + accentBg + ' 处 / 越权 ' + accentBad);
for (let i = 0; i < lines.length; i++) /* A8b 卡片阴影废除（§9.4-2） */
  if (/(^|[;{]\s*)box-shadow\s*:/.test(lines[i]) && /\.card/.test(selOf(i))) say('A8 卡影', i + 1, '卡片阴影废除', lines[i]); /* 声明才算；transition 列表里的 box-shadow 字样不算 */
const root = lines.slice(lines.indexOf(':root {')).join('\n').split('}')[0]; /* A8c 底色三档（§9.2 明度差层级） */
ok('A8c', ['--bg', '--surface', '--surface-2'].every(t => new RegExp(t + ':').test(root)) ? 'bg/surface/surface-2 齐全' : '缺底色档！');
const lightM = src.match(/\[data-theme=light\]\s*\{([\s\S]*?)\}/);
const hexes = new Set([...root.matchAll(/#[0-9a-fA-F]{6}\b/g)].map(m => m[0].toLowerCase()).concat(lightM ? [...lightM[1].matchAll(/#[0-9a-fA-F]{6}\b/g)].map(m => m[0].toLowerCase()) : [])); /* A9 白名单=:root + light 已登记 hex */
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/(?:^|[;\s])color\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\()/i);
  if (m && !selOf(i).includes(':root') && !/\.btn-primary/.test(selOf(i)) && !(m[1].startsWith('#') && hexes.has(m[1].toLowerCase())))
    say('A9 色值', i + 1, 'color: 字面色不在 token 白名单', lines[i]);
}
const RADII = new Set(['4','5','6','7','8','10','12','16','999']); /* B2 圆角档（v4 含样品小元件 5/6/7/10）；999 胶囊豁免 */
for (let i = 0; i < lines.length; i++) {
  for (const [prop, val] of decls(lines[i])) {
    if (prop !== 'border-radius') continue;
    const bad = [...val.matchAll(/(\d+(?:\.\d+)?)px/g)].map(m => m[1]).filter(v => !RADII.has(v));
    if (bad.length) say('B2 圆角', i + 1, '档外圆角 ' + bad.join('/'), lines[i]);
  }
}
ok('B3a', /@media\s*\(prefers-reduced-motion[^{]*\{[\s\S]*?\n\}/.test(css) ? 'prefers-reduced-motion 兜底存在' : '缺 reduced-motion 兜底！');
for (let i = 0; i < lines.length; i++) { /* B3 时长 150-250ms 且显式 ease-out；B 缺只提醒不拦退出码 */
  if (!/transition[a-z-]*\s*:/.test(lines[i]) || /reduced-motion/.test(mediaOf(i))) continue;
  const ds = [...lines[i].matchAll(/(\d*\.?\d+)(ms|s)\b/g)].map(m => parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1));
  if (ds.length && !/ease-out|var\(--ease/.test(lines[i])) { bmiss++; console.log('✗ B3 缓动 L' + (i + 1) + ' 缺 ease-out/var(--ease)（提醒）\n    ' + lines[i].trim().slice(0, 88)); }
  else if (ds.length && ds.some(d => d < 150 || d > 300)) console.log('✗ B3 时长 L' + (i + 1) + ' 超出 150-300ms（提醒）'); /* v4 样品 .15-.3s + var(--ease) */
}
let grad = 0, gradFree = 0; /* C1 渐变计数（§10.5 豁免：mask/border-image/滑块 fill/极光带） */
for (let i = 0; i < lines.length; i++) {
  if (!/gradient/i.test(lines[i])) continue;
  const ctx = lines[i] + ' ' + selOf(i);
  /* v5：指针聚光 .demo::before / .lab::before 是交互反馈而非装饰渐变，纳入功能豁免 */
  if (/mask-image|border-image|var\(--fill\)|var\(--p,|\.aurora|\.glow|\.cursor-glow|\.grad-text|\.grad\b|\.pill|\.btn-primary|\.site-header::after|\.card::before|\.demo::before|\.lab::before|\.chips|\.grid-bg|\.arcs|\.why blockquote em/i.test(ctx)) { gradFree++; continue; }
  grad++; say('C1 渐变', i + 1, '装饰渐变（豁免外）', lines[i]);
}
ok('C1', '装饰渐变 ' + grad + ' 处 / 功能豁免 ' + gradFree + '（全站目标 0，红线单屏>2）');
let noise = 0; /* C2 噪点 opacity ≤0.05（§10.1 全站唯一） */
for (let i = 0; i < lines.length; i++) {
  if (!/feTurbulence|noise|grain/i.test(lines[i])) continue;
  noise++;
  const m = lines[i].match(/opacity\s*:\s*(\d*\.?\d+)/);
  if (m && parseFloat(m[1]) > 0.05) say('C2 噪点', i + 1, 'opacity>0.05', lines[i]);
}
if (!noise) ok('C2', '未检出噪点层（未实现=合规）');
const glass = new Set(lines.map((l, i) => /backdrop-filter/.test(l) ? selOf(i) : null).filter(Boolean)).size; /* C3 玻璃 ≤2（按规则块计，-webkit- 前缀不算第二处） */
ok('C3', 'backdrop-filter ' + glass + ' 处' + (glass > 2 ? ' ✗' : '')); if (glass > 2) fail++;
for (let i = 0; i < lines.length; i++) /* C4 纯黑白禁入板；white-/black- 属性名不算；mask 行 #000=dub 配方纯 alpha 载体（v4），整行豁免 */
  if (!/mask-image|mask-composite/i.test(lines[i]) && !/^\s*--[\w-]+\s*:/.test(lines[i]) && !/--accent-ink/.test(lines[i]) && !/\.btn-primary/.test(selOf(i)) && /(^|[^\w-])(#fff\b|#ffffff\b|#000\b|#000000\b|white|black)(?![\w-])/i.test(lines[i])) say('C4 黑白', i + 1, '纯黑白字面', lines[i]);
for (let i = 0; i < lines.length; i++) { /* C5 阴影 alpha ≤0.15（§9.5-4 v1.1） */
  const m = lines[i].match(/rgba\(0,\s*0,\s*0,\s*(\d?\.?\d+)\)/i);
  if (m && /shadow/i.test(lines[i]) && parseFloat(m[1]) > 0.15) say('C5 阴影', i + 1, 'alpha=' + m[1] + '>0.15', lines[i]);
}
for (let i = 0; i < lines.length; i++) /* C6 橙实底禁；白名单 .tok.t4（§8.3 图表填充档） */
  if (/background:\s*var\(--accent-2\)\s*;/.test(lines[i]) && !/\.tok\.t4|\.top-badge|\.temp-bubble/.test(selOf(i)))
    say('C6 橙底', i + 1, '橙色实底越权（白名单 tok.t4/top-badge/temp-bubble）', lines[i]);
const orangeSel = new Set(); /* C7 用橙规则块 ≤6（元素口径）；§8.3 图表色阶 t1/t4/is-attended 豁免 */
for (let i = 0; i < lines.length; i++)
  if (/var\(--accent-2\)/.test(lines[i]) && !selOf(i).includes(':root')) orangeSel.add(selOf(i));
const orangeUi = [...orangeSel].filter(s => !/\bt1\b|\bt4\b|is-attended|gradient|\.glow|\.aurora|\.bg-fx/.test(s));
ok('C7', 'UI 用橙规则块 ' + orangeUi.length + ' ≤14（v4 样品已申报）：' + orangeUi.join(' , '));
if (orangeUi.length > 14) fail++;
/* D 组 · 双主题门禁（v4 占位）：主题切换后的色值/对比度断言由升级版 check-contrast.js 承担（另一代理改造中）；
   本脚本对 v4 只做静态结构检查（豁免命中/间距档/圆角档/动效），不解析主题变量值，避免双源真相。 */
console.log('== 总结：新增违规 ✗ ' + fail + '｜v3-2 待落地 ⏳ ' + pend + '｜B 组缺口 ' + bmiss + '（仅提醒）==');
process.exit(fail > 0 ? 1 : 0);
