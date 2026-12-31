#!/usr/bin/env node
/* check-contrast.js —— A1 对比度一键门禁：node scripts/check-contrast.js
 * 为什么：1) halation 防线——暗底纯白 #fff 光晕刺眼，故文字全用柔化浅色 token，本脚本保证最弱的 --text-3 在任何一档底上仍达标，防"再暗一点"悄悄压线
 *   2) AA 线——WCAG 2.x 正文 4.5:1、大字(≥24px) 3:1；本站正文恒 16px 一律按 4.5 收口，不设大字豁免（豁免会被当遮羞布滥用）
 *   3) 0.5 余量——贴线 4.51 在抗锯齿/子像素渲染下实测常更低；4.50–4.99 标 ⚠ 不阻断，≥5.00 才算稳
 *   4) 只解析 :root——token 是唯一事实源（DESIGN.md 纪律）；组件写死色值由"组件内禁止写死色值"兜底，本脚本管不着
 * 使用约定：
 *   · 何时跑：每次改 --text*／--accent*／--bg／--surface*／--accent-ink 等 token 后必跑；每次发版前必跑（与 grep 类初筛一起构成发版门禁）
 *   · ⚠ 处置：不阻断，但必须人工确认用途——蓝/橙(--accent/--accent-2)做文字时优先换 --text 或低一档底面；做图标/边框/底色不受 4.5 约束，⚠ 可接受
 *   · 退出码：0=全部组合 ≥4.5｜1=存在 <4.5 组合，CI/钩子以 exit code 判定、无需解析输出｜2=结构错误（文件/:root 缺失）
 *   · 挂载点建议：pre-commit 钩子（仅 style.css 变更时才跑，秒级）或发版脚本第一步
 * 已知局限（均不阻断；解析逻辑 bug 由 reviewer-design 复验发现后另行派单）：
 *   1) @media 块整体剥离后再取 :root——防断点块里的同名 token 抢先匹配；当前两处 @media 只改字号阶梯，若将来断点里改色，需扩解析逻辑
 *   2) 半透明色：--border(α.08) 保持跳过，合成底色后暂由 DESIGN §0 兜底，别为过门禁把边框改成实色；--border-strong(α.35) 走合成公式按非文字 3:1 判（WCAG 1.4.11）
 */
'use strict';
const fs = require('fs'), path = require('path');
const cssFile = path.join(__dirname, '..', 'style.css');

let css;
try { css = fs.readFileSync(cssFile, 'utf8'); }
catch { console.error('✗ 读不到 style.css：' + cssFile); process.exit(2); }

const cssTop = css.replace(/@media[^{}]*\{(?:[^{}]|\{[^{}]*\})*\}/g, ''); // 先剥 @media（防将来 media 里出现 :root 抢先匹配），再取顶层 :root
const rootM = cssTop.match(/:root\s*\{([\s\S]*?)\}/); // token 是唯一事实源
if (!rootM) { console.error('✗ style.css 中未找到 :root 块'); process.exit(2); }
const rootCss = rootM[1].replace(/\/\*[\s\S]*?\*\//g, ''); // 先去行内注释再解析，防注释干扰

function token(name) { // 解析 #RGB/#RRGGBB 与不透明 rgba()；半透明色无法单独判对比 → 视为缺失
  const m = rootCss.match(new RegExp(name + '\\s*:\\s*([^;\\s]+)'));
  if (!m) return null;
  const v = m[1];
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) {
    const h = v.length === 4 ? v.slice(1).split('').map(c => c + c).join('') : v.slice(1);
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  }
  const r = v.match(/^rgba?\(([^)]+)\)$/i);
  if (r) { const p = r[1].split(',').map(Number); if (p.length >= 3 && (p[3] === undefined || p[3] === 1)) return p.slice(0, 3); }
  return null;
}

function tokenA(name) { // 半透明版解析：返回 {rgb, alpha}；hex 视为 α=1
  const m = rootCss.match(new RegExp(name + '\\s*:\\s*([^;\\s]+)'));
  if (!m) return null;
  const v = m[1];
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) {
    const h = v.length === 4 ? v.slice(1).split('').map(c => c + c).join('') : v.slice(1);
    return { rgb: [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), alpha: 1 };
  }
  const r = v.match(/^rgba?\(([^)]+)\)$/i);
  if (r) { const p = r[1].split(',').map(Number); if (p.length >= 3) return { rgb: p.slice(0, 3), alpha: p[3] === undefined ? 1 : p[3] }; }
  return null;
}
const mix = (fg, bg, a) => fg.map((c, i) => Math.round(c * a + bg[i] * (1 - a))); // 半透明色先按所在底色合成有效色再比，否则对比度无从谈起

const lum = rgb => { // WCAG 相对亮度：人眼对绿光最敏感，故 G 权重 0.7152 最大
  const c = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

const FG = ['--text', '--text-2', '--text-3', '--accent', '--accent-2']; // 前景=所有会当文字用的 token
const BG = ['--bg', '--surface', '--surface-2'];                          // 三档底色阶梯
const EDGE = ['--border-strong']; // 非文字要素（描边）按 WCAG 1.4.11 用 3:1 判；--border(α.08) 半透明保持跳过，合成后暂由 DESIGN §0 兜底
const T = {};
const TA = {};
for (const n of [...FG, ...BG, '--accent-ink']) {
  T[n] = token(n);
  if (!T[n]) console.error('⚠ 缺 token ' + n + '：相关组合跳过不阻断，补上后自动纳入门禁');
}
for (const n of EDGE) { TA[n] = tokenA(n); if (!TA[n]) console.error('⚠ 缺 token ' + n + '：边框行跳过不阻断'); }

console.log('== A1 对比度门禁：文字 token × 三档底色（WCAG 2.x，实算） ==');
console.log('图例：✓ ≥5.00 稳过｜⚠ 4.50–4.99 过线但余量<0.5｜✗大字 3.00–4.49｜✗ <3.00；EDGE 行按非文字 3:1 判（1.4.11）');
console.log('文字＼底色    ｜' + BG.map(b => b.padEnd(12)).join(' ｜ '));
let fail = 0;
for (const fg of FG) {
  const cells = BG.map(bg => {
    if (!T[fg] || !T[bg]) return '缺token'.padEnd(12);
    const r = ratio(T[fg], T[bg]);
    if (r < 4.5) fail++;
    const mark = r >= 5 ? '✓' : r >= 4.5 ? '⚠' : r >= 3 ? '✗大字' : '✗';
    return (r.toFixed(2) + ' ' + mark).padEnd(12);
  });
  console.log(fg.padEnd(13) + '｜' + cells.join(' ｜ '));
}
for (const bg of ['--accent', '--accent-2']) { // --accent-ink 只落在蓝/橙实底上（主按钮 / .tok.t3·.t4 色块字），共两种组合
  if (!T['--accent-ink'] || !T[bg]) continue;
  const r = ratio(T['--accent-ink'], T[bg]);
  if (r < 4.5) fail++;
  const mark = r >= 5 ? '✓' : r >= 4.5 ? '⚠' : '✗';
  console.log('--accent-ink  ｜(实底字 on ' + bg + ')  ' + r.toFixed(2) + ' ' + mark);
}
for (const e of EDGE) { // 半透明描边：先按所在底色合成有效色，再按非文字 3:1 判
  if (!TA[e]) continue;
  const cells = BG.map(bg => {
    if (!T[bg]) return '缺token'.padEnd(12);
    const r = ratio(mix(TA[e].rgb, T[bg], TA[e].alpha), T[bg]);
    if (r < 3) fail++;
    return (r.toFixed(2) + (r >= 3 ? ' ✓' : ' ✗')).padEnd(12);
  });
  console.log(e.padEnd(13) + '｜' + cells.join(' ｜ ') + '   ← 半透明边框合成后按 3:1');
}
console.log(fail === 0 ? '== 文字全 ≥4.50 且边框全 ≥3.00：PASS ==' : '== 存在 ' + fail + ' 个不达标组合：FAIL ==');
process.exit(fail === 0 ? 0 : 1);
