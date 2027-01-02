#!/usr/bin/env node
/* check-contrast.js —— A1 对比度门禁（v4 双主题版）：node scripts/check-contrast.js
 * 为什么：暗底文字不能是纯白（halation 光晕刺眼），亮底文字不能贴线。本脚本对 DARK(:root) 与
 *   LIGHT([data-theme=light]) 两套 token 各跑一遍 WCAG 2.x 实算：正文线 4.5:1、非文字描边线 3:1（1.4.11）。
 *   4.50–4.99 标 ⚠ 不阻断（0.5 余量原则），<4.5 才 ✗ 并不通过。
 * 退出码：0=两主题全过｜1=有 <4.5 文字组合或 <3.0 描边组合｜2=结构错误（读不到文件 / 两套 :root 块都缺）
 * 使用：改 --text*／--accent*／--bg／--surface／--border-strong 任一 token 后必跑；发版前必跑。
 * 已知局限：只认不透明 hex 与 rgba()；半透明背景 token（如 --card、--line）不参与，只对 --border-strong 做合成判定。
 */
'use strict';
const fs = require('fs'), path = require('path');
const cssFile = path.join(__dirname, '..', 'style.css');

let css;
try { css = fs.readFileSync(cssFile, 'utf8'); }
catch { console.error('✗ 读不到 style.css：' + cssFile); process.exit(2); }

const cssTop = css.replace(/@media[^{}]*\{(?:[^{}]|\{[^{}]*\})*\}/g, ''); // 剥 @media，防将来 media 内 :root 抢先匹配
const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, '');
const rootM = cssTop.match(/:root\s*\{([\s\S]*?)\}/);                      // 默认主题（暗）
const lightM = cssTop.match(/\[data-theme=light\]\s*\{([\s\S]*?)\}/);     // 亮色覆盖块（可缺，缺则 SKIP）
if (!rootM) { console.error('✗ style.css 中未找到 :root 块'); process.exit(2); }

function parseBlock(block) {
  const t = strip(block);
  const get = name => {
    const m = t.match(new RegExp(name + '\\s*:\\s*([^;\\s]+)'));
    return m ? m[1] : null;
  };
  return { get };
}
function hexRgb(v) {
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) {
    const h = v.length === 4 ? v.slice(1).split('').map(c => c + c).join('') : v.slice(1);
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  }
  return null;
}
function rgba(v) {
  if (!v) return null;
  const h = hexRgb(v); if (h) return { rgb: h, alpha: 1 };
  const r = v.match(/^rgba?\(([^)]+)\)$/i);
  if (r) { const p = r[1].split(',').map(Number); if (p.length >= 3) return { rgb: p.slice(0, 3), alpha: p[3] === undefined ? 1 : p[3] }; }
  return null;
}
const lum = rgb => { const c = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const mix = (fg, bg, a) => fg.map((c, i) => Math.round(c * a + bg[i] * (1 - a)));

const FG = ['--text', '--text-2', '--text-3', '--accent', '--accent-2', '--gold'];
const BG = ['--bg', '--surface']; // --card 为半透明(暗)/纯白(亮)，实时底色由混合得到；surface 是实底档
let fail = 0;

function runTheme(name, block) {
  const { get } = parseBlock(block);
  const T = {};
  for (const n of [...FG, ...BG, '--accent-ink']) T[n] = hexRgb(get(n) || '');
  for (const n of [...FG, ...BG, '--accent-ink']) if (!T[n]) console.warn('⚠ [' + name + '] 缺 token ' + n + '：相关组合跳过');
  console.log('\n== ' + name + ' 对比度（WCAG 2.x 实算） ==');
  console.log('文字＼底色    ｜' + BG.map(b => b.padEnd(12)).join(' ｜ '));
  for (const fg of FG) {
    const r = BG.map(bg => {
      if (!T[fg] || !T[bg]) return '缺token'.padEnd(12);
      const v = ratio(T[fg], T[bg]);
      if (v < 4.5) fail++;
      const mark = v >= 5 ? '✓' : v >= 4.5 ? '⚠' : v >= 3 ? '✗大字' : '✗';
      return (v.toFixed(2) + ' ' + mark).padEnd(12);
    });
    console.log(fg.padEnd(13) + '｜' + r.join(' ｜ '));
  }
  for (const bg of ['--accent', '--accent-2']) { // 实底字（按钮 / token 块）
    if (!T['--accent-ink'] || !T[bg]) continue;
    const v = ratio(T['--accent-ink'], T[bg]);
    if (v < 4.5) fail++;
    console.log('--accent-ink  on ' + bg + ': ' + v.toFixed(2) + (v >= 4.5 ? ' ✓' : ' ✗'));
  }
  const bs = rgba(get('--border-strong')); // 非文字描边：合成到底色后按 3:1（1.4.11）
  if (bs) {
    const cells = BG.map(bg => {
      if (!T[bg]) return '缺token'.padEnd(12);
      const v = ratio(mix(bs.rgb, T[bg], bs.alpha), T[bg]);
      if (v < 3) fail++;
      return (v.toFixed(2) + (v >= 3 ? ' ✓' : ' ✗')).padEnd(12);
    });
    console.log('--border-strong｜' + cells.join(' ｜ ') + '  ← 描边线 3:1');
  }
}

runTheme('DARK (:root)', rootM[1]);
if (lightM) runTheme('LIGHT ([data-theme=light])', lightM[1]);
else console.log('\n⚠ LIGHT：style.css 未找到 [data-theme=light] 块，SKIP');

console.log('\n' + (fail === 0 ? '== 文字全 ≥4.50 且边框全 ≥3.00：PASS ==' : '== 存在 ' + fail + ' 个不达标组合：FAIL =='));
process.exit(fail === 0 ? 0 : 1);
