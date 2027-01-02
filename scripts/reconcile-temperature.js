#!/usr/bin/env node
/**
 * temperature.js 的 SCENES 常量与 docs/DATA-temperature.md 的自动对账门禁，改数据后必跑。
 *
 * 运行（任何目录均可）：node scripts/reconcile-temperature.js
 * 链路：docs/DATA-temperature.md → python3 scripts/verify-data.py --dump-json（单一解析源，
 * 与数据校验同一段解析逻辑，防「验 A 吃 B」）→ 本脚本用交付文件里的 softmax 复算 → 逐值比对。
 * 退出码：全部一致 → 0；任何不一致或基础设施故障（缺标记/python 失败）→ 1。
 * 容差：≤0.1 个百分点（文档概率表保留 1 位小数，舍入偏差被容差覆盖）。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const JS_PATH = path.join(__dirname, '..', 'experiments', 'temperature.js');
const PY = path.join(__dirname, 'verify-data.py');
const TEMPS = ['0.2', '1.0', '1.8'];
const TOL = 0.1; // 百分点

/** 取 SCENES。为什么用标记块 + new Function 而不是 import：temperature.js 是浏览器 IIFE，无
 * export，ESM import 拿不到内部常量；而 [SCENES BEGIN]~[SCENES END] 是「与文档逐字同步」的
 * 契约锚点（脚本和文档双端都认这两个标记），只求值这一小段纯数据、不执行页面逻辑（无 document
 * 依赖）——比 import 整个文件再 stub DOM 可靠得多，也不会因页面代码演化而误伤。 */
function loadScenes() {
  const src = fs.readFileSync(JS_PATH, 'utf8');
  const b = src.indexOf('// [SCENES BEGIN]');
  const e = src.indexOf('// [SCENES END]');
  if (b < 0 || e < 0 || e < b) throw new Error(`${JS_PATH} 缺少 [SCENES BEGIN]/[SCENES END] 标记块，无法提取 SCENES`);
  const block = src.slice(b, e).split('\n').filter((l) => !l.startsWith('//')).join('\n');
  return new Function(block + '\n;return SCENES;')();
}

/** 期望值来自 verify-data.py --dump-json：{prompt: {T: [百分比...]}}，与门禁同源。 */
function loadExpected() {
  const r = spawnSync('python3', [PY, '--dump-json'], { encoding: 'utf8' });
  if (r.error) throw new Error(`无法启动 python3：${r.error.message}`);
  if (r.status !== 0) throw new Error(`verify-data.py --dump-json 退出码 ${r.status}：${(r.stderr || '').trim()}`);
  try {
    return JSON.parse(r.stdout);
  } catch (_) {
    throw new Error(`verify-data.py 输出不是合法 JSON：${(r.stdout || '').slice(0, 200)}`);
  }
}

/** softmax(logits/T)×100，先减 max 再 exp：低温下 logits/T 可达 ±20+，直接 exp 必上溢成 Infinity（与 temperature.js 同式）。 */
function softmaxPct(logits, t) {
  const m = Math.max(...logits);
  const e = logits.map((l) => Math.exp(l / t - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => (v / s) * 100);
}

let scenes, expected;
try {
  scenes = loadScenes();
} catch (err) {
  console.error(`✗ ${err.message}`);
  process.exit(1);
}
try {
  expected = loadExpected();
} catch (err) {
  console.error(`✗ ${err.message}`);
  process.exit(1);
}

console.log('温度数据对账门禁 · temperature.js SCENES ↔ docs/DATA-temperature.md（经 verify-data.py --dump-json）');
let fail = 0;
let checked = 0;
if (scenes.length !== 3) {
  fail++;
  console.error(`✗ 场景数 ${scenes.length} ≠ 3`);
}
scenes.forEach((scene, si) => {
  const head = `场景${si + 1}「${scene.prompt}」`;
  const row = expected[scene.prompt];
  if (!row) {
    fail++;
    console.error(`✗ ${head}：文档侧无此场景（prompt 对不上或缺概率表）`);
    return;
  }
  const logits = scene.candidates.map((c) => c.logits);
  const cells = [];
  for (const t of TEMPS) {
    const exp = row[t];
    if (!exp) {
      fail++;
      cells.push(`T=${t} ✗ 缺列`);
      continue;
    }
    if (exp.length !== logits.length) {
      fail++;
      cells.push(`T=${t} ✗ 候选数 ${exp.length} ≠ ${logits.length}`);
      continue;
    }
    const got = softmaxPct(logits, Number(t)).map((v) => Math.round(v * 10) / 10);
    const bads = [];
    got.forEach((p, i) => {
      checked++;
      const d = Math.abs(p - exp[i]);
      if (d > TOL) bads.push(`${scene.candidates[i].word} ${p.toFixed(1)} ≠ ${exp[i].toFixed(1)}（差 ${d.toFixed(2)}）`);
    });
    const sum = Math.round(got.reduce((a, b) => a + b, 0) * 10) / 10;
    cells.push(`T=${t} ${bads.length ? '✗ ' + bads.join('; ') : `✓ ${exp.length}/${exp.length}`}`);
    fail += bads.length;
    if (Math.abs(sum - 100) > 0.1) {
      fail++;
      cells.push(`⚠ 列和 ${sum.toFixed(1)} ≠ 100.0`);
    }
  }
  console.log(`${head}  ${cells.join('  |  ')}`);
});

console.log(`对账：${scenes.length} 场景 × ${TEMPS.length} 温度 × ${scenes[0] ? scenes[0].candidates.length : '?'} 候选 = ${checked} 个值，容差 ±${TOL}pp，最大允许舍入偏差已含`);
if (fail > 0) {
  console.error(`❌ 对账失败：${fail} 处不一致——temperature.js 的 SCENES 与文档漂移，请按 DATA-temperature.md「JS 常量同步清单」流程整块替换`);
  process.exit(1);
}
console.log('✅ 对账全部一致：SCENES 常量与文档概率表逐值相符');
