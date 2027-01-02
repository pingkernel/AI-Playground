#!/usr/bin/env node
/**
 * scripts/reconcile-attention.js —— attention.js 的 SCENES 常量与 docs/DATA-attention.md 的自动对账门禁
 *
 * 用途：把「03 实验页数据」的双源一致性固化为可重复执行的门禁——
 *   A 侧 experiments/attention.js 的 [SCENES BEGIN]~[SCENES END] 常量块（页面实际消费的数据）
 *   B 侧 docs/DATA-attention.md 的三张矩阵（权威数据文档）
 * 防止手工转写漂移：tokens 逐词、矩阵形状、逐格数值（±0.005）、每行行和（1.00±0.02）、
 * 关键教学行（她/苹果 的注意力指向）任一不符即 ✗。
 *
 * 关键行规格（按 docs/DATA-attention.md「自检记录」节的权威口径锚定，与两份文件当前实际一致）：
 *   例句 1「小明把书递给小红，因为她没带书」→ 她→小红 0.62±0.02 且 她→小明 ≤0.05
 *   例句 3「小红把书递给小明，因为她没带书」→ 她→小明 0.62±0.02 且 她→小红 ≤0.05（与例句 1 翻转对称）
 *   例句 2「这苹果很甜，那款苹果手机很贵」→ 苹果₁→很甜 0.35±0.02、苹果₂→手机 0.32±0.02，互看对方 ≤0.05
 *   （注意：与派单口述"例句 1 她→小明 0.62"方向相反——以两份已对账文件与 md 自检记录为准，见上方规格。）
 *
 * 实现取舍：
 *   1) SCENES 块用「标记行切片 + new Function 求值」而非手写解析器：块内是受控仓库代码的合法 JS
 *      字面量，交给 V8 解析最可靠（不必重写转义规则）；标记行把求值范围限定在受控块内，
 *      不执行 attention.js 其余部分（页面脚本依赖 document，整体执行会崩）。
 *   2) 期望值用 spawnSync 调 python3 -c 解析 md 而非内嵌 JS 解析器：md→矩阵的解析逻辑在数据交付时
 *      已用 python3 写过并全量验证过一轮，复用同一实现避免 JS/Python 两份解析器各自演化出偏差；
 *      python 端只输出 JSON，node 端只做比对。
 *
 * 退出码：0 = 全绿；1 = 对账有 ✗（数据漂移）；2 = 门禁自身无法运行（文件/标记缺失、求值异常、python3 不可用）。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const spawnSync = require('child_process').spawnSync;

const ROOT = path.join(__dirname, '..');
const JS_PATH = path.join(ROOT, 'experiments', 'attention.js');
const MD_PATH = path.join(ROOT, 'docs', 'DATA-attention.md');

const EPS_CELL = 0.005;   // 逐格容差：两侧均为两位小数，理论差为 0，容差仅防浮点尾差
const EPS_SUM = 0.02;     // 行和约束：1.00±0.02
const EPS_KEY = 0.02;     // 关键行高权重容差：0.62±0.02 / 0.35±0.02 / 0.32±0.02
const LO_MAX = 0.05;      // 关键行错误候选上限（≤0.05）

function die(code, msg) {
  process.stderr.write('[reconcile-attention] ' + msg + '\n');
  process.exit(code);
}

// ---------- A 侧：从 attention.js 提取并求值 SCENES ----------
function loadScenes() {
  let src;
  try {
    src = fs.readFileSync(JS_PATH, 'utf8');
  } catch (e) {
    die(2, '无法读取 ' + JS_PATH + '：' + e.message);
  }
  const beginMark = '// [SCENES BEGIN]';
  const endMark = '// [SCENES END]';
  const begin = src.indexOf(beginMark);
  const end = src.indexOf(endMark);
  if (begin < 0 || end < 0 || end < begin) {
    die(2, 'attention.js 缺少 [SCENES BEGIN]/[SCENES END] 标记或顺序有误');
  }
  const blockStart = src.indexOf('\n', begin) + 1; // 跳过 BEGIN 标记行
  const block = src.slice(blockStart, end);
  let scenes;
  try {
    scenes = new Function(block + '\nreturn SCENES;')();
  } catch (e) {
    die(2, 'SCENES 块求值失败：' + e.message);
  }
  if (!Array.isArray(scenes) || scenes.length === 0) {
    die(2, 'SCENES 块求值结果不是非空数组');
  }
  return { scenes: scenes, blockLines: block.split('\n').length };
}

// ---------- B 侧：python3 -c 解析 md 的三个矩阵，输出 JSON ----------
const PY_PARSE = [
  "import json, re, sys",
  "text = open(sys.argv[1], encoding='utf-8').read()",
  "sections = re.findall(r'### (例句 \\d)：(.+?)\\n(.*?)(?=\\n---|\\n## |\\Z)', text, re.S)",
  "out = []",
  "for num, title, body in sections:",
  "    m = re.search(r'(.+?)。（', title)",
  "    if not m:",
  "        raise SystemExit(num + ' 标题中提取不到句干（形如 …。（场景名））')",
  "    prompt = m.group(1) + '。'",
  "    toks = None",
  "    rows = []",
  "    for line in body.splitlines():",
  "        if line.startswith('| 词 |') and toks is None:",
  "            toks = [c.strip() for c in line.strip('|').split('|')][1:]",
  "        elif line.startswith('|') and toks is not None and '---' not in line:",
  "            cells = [c.strip() for c in line.strip('|').split('|')]",
  "            if cells[0] == '词':  # 重复表头防御",
  "                continue",
  "            if len(cells) == len(toks) + 1:",
  "                rows.append((cells[0], [float(v) for v in cells[1:]]))",
  "    if not toks or len(rows) != len(toks):",
  "        raise SystemExit(num + ' 矩阵非方阵或表体解析失败: toks=' + str(toks) + ' rows=' + str(len(rows)))",
  "    if [w for w, _ in rows] != toks:",
  "        raise SystemExit(num + ' 数据行首列与表头 token 顺序不一致')",
  "    out.append({'num': num, 'prompt': prompt, 'tokens': toks,",
  "                'matrix': [vals for _, vals in rows]})",
  "if not out:",
  "    raise SystemExit('md 中解析不到任何「### 例句 N：」矩阵节')",
  "print(json.dumps(out, ensure_ascii=False))",
].join('\n');

function loadMd() {
  const res = spawnSync('python3', ['-c', PY_PARSE, MD_PATH], { encoding: 'utf8' });
  if (res.error) {
    die(2, 'python3 启动失败（' + res.error.message + '）：本门禁依赖 python3 解析 md');
  }
  if (res.status !== 0) {
    // md 数据坏了属于对账不过（数据问题），不是门禁自身故障
    die(1, 'python3 解析 docs/DATA-attention.md 失败（退出码 ' + res.status + '）：\n' + (res.stderr || '').trim());
  }
  try {
    return JSON.parse(res.stdout);
  } catch (e) {
    die(2, 'python3 输出不是合法 JSON：' + e.message);
  }
}

// ---------- 比对 ----------
let anyFail = false;

function check(parts, label, ok, actual) {
  const mark = ok ? '✓' : '✗';
  parts.push('  ' + mark + ' ' + label + (ok ? '' : '（实际 ' + actual + '）'));
  if (!ok) anyFail = true;
  return ok;
}

function near(a, b, eps) { return Math.abs(a - b) <= eps + 1e-9; }

function rowSumsOk(matrix) {
  return matrix.every(function (row) {
    return Math.abs(row.reduce(function (a, b) { return a + b; }, 0) - 1) <= EPS_SUM + 1e-9;
  });
}

// 关键行断言（按词名定位，适用于句中唯一的指代词）：row=查询词、hi=应获高权重的目标词、lo=错误候选（≤LO_MAX）
function keyRow(tokens, matrix, spec, parts) {
  const ri = tokens.indexOf(spec.row);
  const hiCi = tokens.indexOf(spec.hi);
  const loCi = spec.lo !== undefined ? tokens.indexOf(spec.lo) : -1;
  if (ri < 0 || hiCi < 0 || (spec.lo !== undefined && loCi < 0)) {
    return check(parts, '关键行', false,
      '定位失败：' + spec.row + '→' + spec.hi + (spec.lo !== undefined ? '/' + spec.lo : '') +
      '（行' + ri + ' 列' + hiCi + (spec.lo !== undefined ? '/' + loCi : '') + '）');
  }
  const hi = matrix[ri][hiCi];
  const lo = spec.lo !== undefined ? matrix[ri][loCi] : null;
  const ok = near(hi, spec.hiVal, EPS_KEY) && (spec.lo === undefined || lo <= LO_MAX + 1e-9);
  let label = '关键行 ' + spec.row + '→' + spec.hi + ' ' + spec.hiVal.toFixed(2) + '±' + EPS_KEY.toFixed(2);
  if (spec.lo !== undefined) label += '，且 ' + spec.row + '→' + spec.lo + ' ≤' + LO_MAX.toFixed(2);
  const actual = spec.row + '→' + spec.hi + ' ' + hi.toFixed(2) +
    (spec.lo !== undefined ? '，' + spec.row + '→' + spec.lo + ' ' + lo.toFixed(2) : '');
  return check(parts, label, ok, actual);
}

// 关键行断言（按列号定位，用于例句 2 的两个同名「苹果」：indexOf 只能命中第一个，必须显式给行号/列号）
function keyRowByIndex(tokens, matrix, rowIdx, rowLabel, spec, parts) {
  if (rowIdx < 0 || rowIdx >= tokens.length || tokens.indexOf(spec.hi) < 0 ||
      (spec.loCol !== undefined && (spec.loCol < 0 || spec.loCol >= tokens.length))) {
    return check(parts, '关键行', false, '定位失败：行 ' + rowIdx + ' 或目标词 ' + spec.hi + ' 不存在');
  }
  const hi = matrix[rowIdx][tokens.indexOf(spec.hi)];
  const lo = spec.loCol !== undefined ? matrix[rowIdx][spec.loCol] : null;
  const ok = near(hi, spec.hiVal, EPS_KEY) && (spec.loCol === undefined || lo <= LO_MAX + 1e-9);
  let label = '关键行 ' + rowLabel + '→' + spec.hi + ' ' + spec.hiVal.toFixed(2) + '±' + EPS_KEY.toFixed(2);
  if (spec.loCol !== undefined) label += '，且 ' + rowLabel + '→' + tokens[spec.loCol] + ' ≤' + LO_MAX.toFixed(2);
  const actual = rowLabel + '→' + spec.hi + ' ' + hi.toFixed(2) +
    (spec.loCol !== undefined ? '，' + rowLabel + '→' + tokens[spec.loCol] + ' ' + lo.toFixed(2) : '');
  return check(parts, label, ok, actual);
}

function reconcileScene(js, md, keySpecs) {
  const parts = [];
  const head = md.num + '「' + md.prompt + '」';
  check(parts, 'prompt 与 md 标题句干一致', js.prompt === md.prompt, 'SCENES.prompt=' + JSON.stringify(js.prompt));

  // tokens 逐词一致
  const tOk = Array.isArray(js.tokens) && js.tokens.length === md.tokens.length &&
    js.tokens.every(function (t, i) { return t === md.tokens[i]; });
  check(parts, 'tokens ' + md.tokens.length + ' 词逐词一致', tOk,
    'SCENES=' + JSON.stringify(js.tokens) + ' md=' + JSON.stringify(md.tokens));

  // 形状：两侧均为方阵且行列一致
  const n = md.tokens.length;
  const mdSquare = md.matrix.length === n && md.matrix.every(function (r) { return r.length === n; });
  const jsSquare = Array.isArray(js.matrix) && js.matrix.length === n &&
    js.matrix.every(function (r) { return Array.isArray(r) && r.length === n; });
  check(parts, '矩阵形状 ' + n + '×' + n + '（两侧均为方阵）', mdSquare && jsSquare,
    'md ' + md.matrix.length + ' 行 / SCENES ' + (js.matrix || []).length + ' 行');

  // 逐格比对
  let cellBad = null, cellOk = 0;
  if (jsSquare && mdSquare) {
    for (let i = 0; i < n && !cellBad; i++) {
      for (let j = 0; j < n; j++) {
        if (near(js.matrix[i][j], md.matrix[i][j], EPS_CELL)) { cellOk++; continue; }
        cellBad = '行' + i + '(' + md.tokens[i] + ') 列' + j + '(' + md.tokens[j] + ')：md ' +
          md.matrix[i][j].toFixed(2) + ' vs SCENES ' + js.matrix[i][j].toFixed(2);
        break;
      }
    }
  }
  check(parts, n * n + '/' + (n * n) + ' 格逐值一致（±' + EPS_CELL.toFixed(3) + '）', !cellBad && cellOk === n * n,
    cellBad || cellOk + '/' + (n * n));

  // 行和（两侧分别验，共 2n 行）
  const mdSumOk = mdSquare && rowSumsOk(md.matrix);
  const jsSumOk = jsSquare && rowSumsOk(js.matrix);
  check(parts, '行和 1.00±' + EPS_SUM.toFixed(2) + '：md ' + n + '/' + n + '、SCENES ' + n + '/' + n, mdSumOk && jsSumOk,
    'md ' + (mdSumOk ? '满足' : '越界') + '、SCENES ' + (jsSumOk ? '满足' : '越界'));

  // 关键教学行（md 侧与 SCENES 侧各断言一遍；tokens 一致性已在上方锁定）
  for (const spec of keySpecs) {
    keyRow(md.tokens, md.matrix, spec, parts);
    keyRow(js.tokens, js.matrix, spec, parts);
  }

  const fail = parts.some(function (p) { return p.charAt(2) === '✗'; });
  console.log(head);
  console.log(parts.join('\n'));
  console.log(fail ? '  ⇒ ' + md.num + ' ✗ 存在不一致' : '  ⇒ ' + md.num + ' ✓ 全部检查通过');
  console.log('');
  return !fail;
}

function main() {
  const a = loadScenes();
  const mdScenes = loadMd();
  const jsScenes = a.scenes;

  console.log('[对账门禁] experiments/attention.js [SCENES] ↔ docs/DATA-attention.md');
  console.log('  A 侧 SCENES 块：' + a.blockLines + ' 行，' + jsScenes.length + ' 个场景');
  console.log('  B 侧 md 解析：' + mdScenes.length + ' 个例句');
  console.log('');

  if (jsScenes.length !== mdScenes.length) {
    die(1, '场景数量不一致：SCENES ' + jsScenes.length + ' vs md ' + mdScenes.length);
  }

  // 关键行规格表（按 md「自检记录」权威口径；例句 1/3 翻转对称）。
  // 例句 2 不在此表：两个「苹果」同名，indexOf 只能命中第一个，走下方按行号的专用断言。
  const KEY_SPECS = {
    '例句 1': [{ row: '她', hi: '小红', lo: '小明', hiVal: 0.62 }],
    '例句 2': [],
    '例句 3': [{ row: '她', hi: '小明', lo: '小红', hiVal: 0.62 }],
  };

  let allOk = true;
  for (let i = 0; i < mdScenes.length; i++) {
    allOk = reconcileScene(jsScenes[i], mdScenes[i], KEY_SPECS[mdScenes[i].num] || []) && allOk;
  }

  // 例句 2 专用：两个同名「苹果」按行号断言（md 侧 + SCENES 侧各一遍）
  const md2 = mdScenes.find(function (s) { return s.num === '例句 2'; });
  if (md2) {
    const js2 = jsScenes[mdScenes.indexOf(md2)];
    const a1 = md2.tokens.indexOf('苹果');           // 苹果₁ 行号（= 苹果₁ 列号）
    const a2 = md2.tokens.indexOf('苹果', a1 + 1);   // 苹果₂ 行号（= 苹果₂ 列号）
    const parts = [];
    check(parts, '苹果行定位：₁=' + a1 + '、₂=' + a2, a1 >= 0 && a2 > a1, 'a1=' + a1 + ' a2=' + a2);
    keyRowByIndex(md2.tokens, md2.matrix, a1, '苹果₁', { hi: '很甜', hiVal: 0.35, loCol: a2 }, parts);
    keyRowByIndex(js2.tokens, js2.matrix, a1, '苹果₁', { hi: '很甜', hiVal: 0.35, loCol: a2 }, parts);
    keyRowByIndex(md2.tokens, md2.matrix, a2, '苹果₂', { hi: '手机', hiVal: 0.32, loCol: a1 }, parts);
    keyRowByIndex(js2.tokens, js2.matrix, a2, '苹果₂', { hi: '手机', hiVal: 0.32, loCol: a1 }, parts);
    const ok2 = parts.every(function (p) { return p.charAt(2) !== '✗'; });
    console.log('例句 2 补充断言（两个同名「苹果」按行号区分，md 侧 + SCENES 侧）');
    console.log(parts.join('\n'));
    console.log(ok2 ? '  ⇒ 例句 2 关键行 ✓' : '  ⇒ 例句 2 关键行 ✗');
    console.log('');
    allOk = ok2 && allOk;
  }

  if (allOk) {
    console.log('ALL GREEN —— ' + mdScenes.length + ' 例句 tokens/形状/逐值/行和/关键行全部一致（退出码 0）');
    process.exit(0);
  } else {
    console.log('FAIL —— 对账存在 ✗ 项（退出码 1）');
    process.exit(1);
  }
}

main();
