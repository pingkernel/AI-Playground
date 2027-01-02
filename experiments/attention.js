/**
 * 03 · 注意力 —— experiments/attention.html 页面逻辑（纯静态科普站，无框架无构建）
 *
 * 职责：场景切换 · 词块三态与 SVG 弧线 · N×N 热力表重建 · 温度滑块 softmax 重归一 · math-pop 开合与焦点管理 · aria-live 播报（热力表+摘要=双替代通道）。
 * 数学：p = softmax(w/T)，w 为 DATA-attention 行权重（行和≈1.00），先减 max 防 exp 上溢；T∈[0.1,2.5]。
 * 口径：线宽/透明度/热力色阶/播报百分比全用重归一后的 p；三态阈值 attended 用原始权重 w≥0.05（规格硬定）。
 * 裁决：不 import tokenizer；下方 TOKEN_CLASSES 与 js/tokenizer.js 的 t0..t5 保持同步，改一处须同步另一处。
 */

import { clampNumber, softmax } from '../js/math.js';

// [SCENES BEGIN] —— 手工转写自 docs/DATA-attention.md 三张矩阵（写完已用临时脚本与 md 逐值对账 ±0.02，输出见交付报告）
const SCENES = [
  { prompt: "小明把书递给小红，因为她没带书。", tokens: ["小明", "把书", "递给", "小红", "因为", "她", "没带", "书"], matrix: [
    [0.13, 0.22, 0.20, 0.15, 0.05, 0.08, 0.09, 0.08], [0.25, 0.13, 0.25, 0.10, 0.04, 0.05, 0.08, 0.10],
    [0.28, 0.15, 0.11, 0.25, 0.05, 0.05, 0.06, 0.05], [0.20, 0.08, 0.28, 0.13, 0.06, 0.10, 0.08, 0.07],
    [0.06, 0.06, 0.18, 0.12, 0.12, 0.15, 0.20, 0.11], [0.05, 0.03, 0.06, 0.62, 0.10, 0.10, 0.02, 0.02],
    [0.10, 0.06, 0.05, 0.12, 0.06, 0.18, 0.11, 0.32], [0.10, 0.22, 0.20, 0.08, 0.05, 0.06, 0.14, 0.15] ],
    conclusion: "「她」把 0.62 的注意力压在小红身上，小明只分到 0.05——因为\"没带书的收书人\"才是递书的理由，常识把代词钉在了小红身上。",
    question: "先猜「她」最该注意句中哪个词？再看「她」那一行：0.62 落在谁头上？为什么只给小明 0.05？" },
  { prompt: "这苹果很甜，那款苹果手机很贵。", tokens: ["这", "苹果", "很甜", "那款", "苹果", "手机", "很贵"], matrix: [
    [0.12, 0.35, 0.20, 0.06, 0.05, 0.10, 0.12], [0.20, 0.13, 0.35, 0.08, 0.05, 0.06, 0.13],
    [0.20, 0.35, 0.12, 0.07, 0.05, 0.08, 0.13], [0.08, 0.08, 0.08, 0.12, 0.35, 0.20, 0.09],
    [0.06, 0.04, 0.04, 0.18, 0.12, 0.32, 0.24], [0.06, 0.06, 0.08, 0.20, 0.30, 0.12, 0.18],
    [0.06, 0.05, 0.08, 0.10, 0.25, 0.30, 0.16] ],
    conclusion: "两个\"苹果\"一个盯着「很甜」（水果），一个盯着「手机」和「很贵」（公司产品）——词义不在词本身，在它注意到的上下文里。",
    question: "先猜两个「苹果」行（第 2 行、第 5 行）的高亮格子会落在同一列吗？看完再想：把周围词全遮住，模型还能分清这两个苹果吗？" },
  { prompt: "小红把书递给小明，因为她没带书。", tokens: ["小红", "把书", "递给", "小明", "因为", "她", "没带", "书"], matrix: [
    [0.13, 0.22, 0.20, 0.15, 0.05, 0.08, 0.09, 0.08], [0.25, 0.13, 0.25, 0.10, 0.04, 0.05, 0.08, 0.10],
    [0.28, 0.15, 0.11, 0.25, 0.05, 0.05, 0.06, 0.05], [0.20, 0.08, 0.28, 0.13, 0.06, 0.10, 0.08, 0.07],
    [0.06, 0.06, 0.18, 0.12, 0.12, 0.15, 0.20, 0.11], [0.05, 0.03, 0.06, 0.62, 0.10, 0.10, 0.02, 0.02],
    [0.10, 0.06, 0.05, 0.12, 0.06, 0.18, 0.11, 0.32], [0.10, 0.22, 0.20, 0.08, 0.05, 0.06, 0.14, 0.15] ],
    conclusion: "和例句 1 是同一张数值表，只把两个人名换了位置，「她」的 0.62 就从\"第 4 列的小红\"变成\"第 4 列的小明\"——注意力跟的是\"没带书的那个角色\"，不是名字本身。",
    question: "先猜这次「她」会看谁？再对比例句 1 的矩阵：哪些格子变了、哪些没变？为什么数值一模一样意思却反过来了？" },
];
// [SCENES END]

// 注意力温度：对行权重做数值稳定的 softmax(w/T) 重归一（实现见 js/math.js）
const softmaxRow = softmax;

const TOKEN_CLASSES = ['t0', 't1', 't2', 't3', 't4', 't5']; // 与 js/tokenizer.js 的 t0..t5 保持同步（裁决：不 import tokenizer）
const DEFAULT_FOCUS = [5, 1, 5]; // 默认聚焦词（UI 决策，非 md 数据）：场景1/3「她」/场景2 首个「苹果」
const SVG_NS = 'http://www.w3.org/2000/svg';
const ATTEND_MIN = 0.05;

(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const demo = $('demo');
  const tokLine = document.querySelector('.tok-line');
  const arcWrap = document.querySelector('.arc-wrap');
  const arcSvg = $('arc-svg');
  const swapNote = document.querySelector('.swap-note');
  const heatTable = $('heat-table');
  const slider = $('attn-slider');
  const attnValue = $('attn-value');
  const mathOpen = $('math-open');
  const mathPop = $('math-pop');
  const sceneBtns = [$('scene-1'), $('scene-2'), $('scene-3')];

  // 防御式查空：任一关键元素缺失就停在 HTML 静态态并告警，不抛错白屏
  const ready = demo && tokLine && arcWrap && arcSvg && swapNote &&
    heatTable && heatTable.tHead && slider && attnValue &&
    mathOpen && mathPop && sceneBtns.every(Boolean);
  if (!ready) {
    console.warn('[attention.js] 关键元素缺失，交互未初始化');
    return;
  }

  let currentScene = 1;
  let pinned = null;      // 点击固定词
  let previewIdx = null;  // hover/focus 预览词
  let toks = [];
  let live = null;
  let hitEls = [];

  const scene = () => SCENES[currentScene - 1];
  const temp = () => clampNumber(slider.value, 0.1, 2.5, 1);
  const cur = () => (previewIdx !== null ? previewIdx : (pinned !== null ? pinned : DEFAULT_FOCUS[currentScene - 1]));
  const pct = (p) => Math.round(p * 100) + '%';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    n.className = cls || '';
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function renderTokens() {
    // 词块交互化（硬契约）：<button type="button"> 原生 Enter/Space 可达，禁纯 span
    toks = scene().tokens.map((word, i) => {
      const b = el('button', 'tok ' + TOKEN_CLASSES[i % TOKEN_CLASSES.length], word);
      b.type = 'button';
      b.dataset.i = String(i);
      return b;
    });
    tokLine.replaceChildren(...toks);
  }

  function applyStates() {
    // 三态互斥：current > attended > dimmed
    const ci = cur();
    const row = scene().matrix[ci];
    toks.forEach((b, i) => {
      b.classList.remove('is-current', 'is-attended', 'is-dimmed');
      b.classList.add(i === ci ? 'is-current' : row[i] >= ATTEND_MIN ? 'is-attended' : 'is-dimmed');
    });
  }

  function redrawArcs() {
    // 弧线端点取 .tok getBoundingClientRect，以 .arc-wrap 为参照系换算；viewBox/宽高由 JS 自设
    arcSvg.replaceChildren();
    const ci = cur();
    const s = scene();
    const probs = softmaxRow(s.matrix[ci], temp());
    const wrap = arcWrap.getBoundingClientRect();
    const W = Math.max(wrap.width, tokLine.scrollWidth);
    const H = 88;
    arcSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    arcSvg.setAttribute('width', W);
    arcSvg.setAttribute('height', H);

    const xs = toks.map((b) => {
      const r = b.getBoundingClientRect();
      return r.left - wrap.left + r.width / 2;
    });
    s.tokens.forEach((_, j) => {
      if (j === ci) return; // 自环退化为一个点，不画线（自注意力看热力表对角线）
      const p = probs[j];
      const x1 = xs[ci];
      const x2 = xs[j];
      const d = Math.min(H - 10, 14 + Math.abs(x2 - x1) * 0.3);
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', `M ${x1} 0 Q ${(x1 + x2) / 2} ${d} ${x2} 0`);
      // 线宽 1+3w、透明度 0.15+0.85w，一律 var(--accent)（DESIGN §8.10）
      path.style.cssText =
        `stroke:var(--accent);fill:none;stroke-linecap:round;` +
        `stroke-width:${(1 + 3 * p).toFixed(2)};stroke-opacity:${(0.15 + 0.85 * p).toFixed(2)}`;
      arcSvg.appendChild(path);
    });
  }

  function buildHeat() {
    // 重建 N×N：格底色 --heat-1..6 六档；格内必带文字值（硬契约：任何格子无文字值 = 验收 FAIL）
    const s = scene();
    const t = temp();
    const headRow = heatTable.tHead.rows[0];
    const tbody = heatTable.tBodies[0];

    const corner = el('th');
    corner.scope = 'col';
    headRow.replaceChildren(corner);
    s.tokens.forEach((w) => {
      const th = el('th', null, w);
      th.scope = 'col';
      headRow.appendChild(th);
    });

    tbody.replaceChildren();
    s.matrix.forEach((row, i) => {
      const probs = softmaxRow(row, t);
      const tr = el('tr');
      const th = el('th', null, s.tokens[i]);
      th.scope = 'row';
      tr.appendChild(th);
      probs.forEach((p, j) => {
        const td = el('td', 'heat-cell');
        td.style.background = `var(--heat-${Math.min(6, Math.max(1, Math.ceil(p * 6)))})`;
        td.appendChild(el('span', 'visually-hidden', `${s.tokens[i]}对${s.tokens[j]} ${pct(p)}`));
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function clearHit() {
    hitEls.forEach((x) => x.classList.remove('is-hit'));
    hitEls = [];
  }

  function crosshair(td) {
    // 格 hover：当前格 + 行头 + 列头挂 .is-hit（行列双向定位）
    clearHit();
    [td, td.parentElement.cells[0], heatTable.tHead.rows[0].cells[td.cellIndex]].forEach((x) => {
      if (x) {
        x.classList.add('is-hit');
        hitEls.push(x);
      }
    });
  }

  heatTable.addEventListener('mouseover', (e) => {
    const td = e.target.closest('.heat-cell');
    if (td) crosshair(td);
  });
  heatTable.addEventListener('mouseleave', clearHit);
  heatTable.addEventListener('click', (e) => {
    if (e.target.closest('.heat-cell')) {
      e.stopPropagation(); // 阻断冒泡：防「点空白关闭」立刻关掉刚开的弹层
      openPop();
    }
  });

  function ensureLive() {
    // aria-live 摘要（复用 .visually-hidden），热力表 + 摘要构成双替代通道
    live = el('p', 'visually-hidden');
    live.setAttribute('aria-live', 'polite');
    (demo.querySelector('article') || demo).appendChild(live);
  }

  function announce() {
    // 点击词块播报「{词} 的目光：{目标} {p}%」清单，按重归一权重降序
    const ci = cur();
    const s = scene();
    const row = s.matrix[ci];
    const probs = softmaxRow(row, temp());
    const pairs = s.tokens
      .map((w, j) => (row[j] >= ATTEND_MIN ? [w, probs[j]] : null))
      .filter(Boolean)
      .sort((a, b) => b[1] - a[1]);
    const list = pairs.length
      ? pairs.map(([w, p]) => `${w} ${pct(p)}`).join('、')
      : '无明确注视目标';
    live.textContent = `${s.tokens[ci]} 的目光：${list}`;
  }

  function openPop() {
    // 弹层定位归 JS：打开设 fixed 居中，关闭清除 inline
    if (!mathPop.hidden) return;
    mathPop.hidden = false;
    mathPop.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30';
    mathOpen.setAttribute('aria-expanded', 'true');
    mathPop.focus();
  }

  function closePop() {
    if (mathPop.hidden) return;
    mathPop.hidden = true;
    mathPop.style.cssText = '';
    mathOpen.setAttribute('aria-expanded', 'false');
    mathOpen.focus(); // 焦点归还触发按钮
  }

  mathOpen.addEventListener('click', () => (mathPop.hidden ? openPop() : closePop()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !mathPop.hidden) closePop();
  });
  document.addEventListener('click', (e) => {
    if (!mathPop.hidden && !mathPop.contains(e.target) && !mathOpen.contains(e.target)) closePop();
  });

  function togglePin(i) {
    pinned = pinned === i ? null : i;
    applyStates();
    redrawArcs();
    announce();
  }

  function preview(i) {
    previewIdx = i;
    applyStates();
    redrawArcs();
  }

  tokLine.addEventListener('click', (e) => {
    const b = e.target.closest('.tok');
    if (b) togglePin(+b.dataset.i);
  });
  tokLine.addEventListener('mouseover', (e) => {
    const b = e.target.closest('.tok');
    if (b) preview(+b.dataset.i);
  });
  tokLine.addEventListener('mouseleave', () => preview(null));
  tokLine.addEventListener('focusin', (e) => {
    const b = e.target.closest('.tok');
    if (b) preview(+b.dataset.i);
  });
  tokLine.addEventListener('focusout', () => preview(null));

  function selectScene(idx) {
    if (currentScene === idx) return;
    currentScene = idx;
    sceneBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx - 1)));
    swapNote.hidden = idx !== 3;
    pinned = null;
    previewIdx = null;
    renderAll();
  }
  sceneBtns.forEach((b, i) => b.addEventListener('click', () => selectScene(i + 1)));

  slider.addEventListener('input', () => {
    // 重算不播报（防 aria-live 刷屏）；气泡与 aria 值同步
    const t = temp();
    attnValue.textContent = t.toFixed(1);
    slider.setAttribute('aria-valuetext', t.toFixed(1));
    buildHeat();
    redrawArcs();
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(redrawArcs, 150);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(redrawArcs);
  }

  function renderAll() {
    renderTokens();
    buildHeat();
    applyStates();
    redrawArcs();
    announce();
  }

  ensureLive();
  renderAll();
})();
