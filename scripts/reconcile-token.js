#!/usr/bin/env node
/* AI-Playground · scripts/reconcile-token.js — token 教学数据「真 JS 直跑」对账
 * 真 JS 直跑对账，与 scripts/verify-data.py 双保险：
 * verify-data.py 校验的是 Python 复刻的切分算法，本脚本直接 import
 * js/tokenizer.js 的 splitTokens() 跑 docs/DATA-token.md 的全部例句，
 * 专抓「Python 复刻与真 JS 的分歧」——两边规则改动只同步了一处时在此暴露。
 * 运行（仓库根目录）：node scripts/reconcile-token.js
 * 退出码：全部一致 → 0；任一条 ✗ 或解析失败 → 1。
 * 注：仓库无 package.json，本文件按 CommonJS 解析，故用 __dirname +
 *     pathToFileURL 拼模块地址配动态 import()（tokenizer.js 是 ESM）。
 *     若将来加了 package.json 且声明 type:module，__dirname 分支需换成 import.meta.url。
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const DOC = path.join(__dirname, '..', 'docs', 'DATA-token.md');
const TK_URL = pathToFileURL(path.join(__dirname, '..', 'js', 'tokenizer.js')).href;

/* 「例句」条目解析，与 verify-data.py 同口径：
 * 「### 例句」标题开新条目，条目内各找一行「原句」「切分预期」
 * （兼容全/半角冒号、可选反引号、行首 -/* 列表符）。
 * 切分预期的块分隔符同时接受 / 和 |（现文档用 /，块内两者都不出现）；
 * 预期字段为空 → 0 块（对应空原句特例）。 */
function parseCases(md) {
  const cases = [];
  let cur = null;
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith('### 例句')) {
      if (cur) cases.push(cur);
      cur = { title: line.replace(/^#+\s*/, ''), source: null, expect: null };
      continue;
    }
    if (!cur) continue;
    let mo = line.match(/^[-*]?\s*原句\s*[：:]\s*`?([^`]*?)`?\s*$/);
    if (mo) { cur.source = mo[1]; continue; }
    mo = line.match(/^[-*]?\s*切分预期\s*[：:]\s*`?([^`]*?)`?\s*$/);
    if (mo) cur.expect = mo[1];
  }
  if (cur) cases.push(cur);
  return cases;
}

(async function main() {
  let md, splitTokens;
  try {
    md = fs.readFileSync(DOC, 'utf8');
  } catch (e) {
    console.error('读不到 ' + DOC + '：' + e.message);
    process.exit(1);
  }
  try {
    ({ splitTokens } = await import(TK_URL));
  } catch (e) {
    console.error('import js/tokenizer.js 失败：' + e.message);
    process.exit(1);
  }

  const cases = parseCases(md);
  if (cases.length === 0) {
    console.error('DATA-token.md 里没解析到任何「### 例句」条目');
    process.exit(1);
  }

  console.log('真 JS 直跑对账 · docs/DATA-token.md · tokenizer=js/tokenizer.js（非 Python 复刻）');
  console.log('-'.repeat(72));

  let pass = 0;
  let fail = 0;
  for (const c of cases) {
    const label = '  [token] ' + c.title;
    if (c.source === null || c.expect === null) {
      fail += 1;
      console.log(label + '  ✗  缺「原句」或「切分预期」行');
      continue;
    }
    const expected = c.expect === '' ? [] : c.expect.split(/[|\/]/);
    // tokenizer 会返回 space 块，hero 渲染层丢弃（script.js update() 同款过滤），
    // DATA-token.md 的预期口径与之相同（空格不成块），比对前先丢弃
    const actual = splitTokens(c.source)
      .filter(function (b) { return b.type !== 'space'; })
      .map(function (b) { return b.text; });
    const ok = expected.length === actual.length &&
      expected.every(function (t, i) { return t === actual[i]; });
    if (ok) {
      pass += 1;
      console.log(label + '  ✓  ' + actual.length + ' 块全部一致');
    } else {
      fail += 1;
      console.log(label + '  ✗  预期 ' + expected.length + ' 块，JS 实际 ' + actual.length + ' 块');
      console.log('           预期  : ' + JSON.stringify(expected));
      console.log('           JS实际: ' + JSON.stringify(actual));
    }
  }

  console.log('-'.repeat(72));
  console.log('结果: ' + pass + ' PASS / ' + fail + ' FAIL / 共 ' + cases.length + ' 条' +
    (fail === 0 ? ' → 真 JS 与文档预期零分歧' : ' → 存在分歧，先查 js/tokenizer.js 与文档哪边改动未同步'));
  process.exit(fail === 0 ? 0 : 1);
})();
