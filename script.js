/* AI-Playground · hero「教学模拟 token 切分」演示
 * ⚠️ 确定性规则模拟，仅示意 token 概念，非真实 tokenizer。
 * 切分规则在 js/tokenizer.js（与 scripts/verify-data.py 的复刻同步）；
 * 页面上的可见标注由 HTML 负责。
 */
import { splitTokens, tokenColorIndex, countWords } from './js/tokenizer.js';

(function () {
  'use strict';

  const DEBOUNCE_MS = 120; // 连续打字压一压，避免每敲一键就重建一遍 DOM

  const input = document.getElementById('demo-input');
  const strip = document.getElementById('demo-tokens');
  if (!input || !strip) return; // 防御式：缺关键元素就静默退出，不在别的页面报错

  // v4 演示卡计数器：缺一个只少一项显示，不拖垮演示本体
  const cTok = document.getElementById('c-tok');
  const cChr = document.getElementById('c-chr');
  const cWrd = document.getElementById('c-wrd');
  const initialHintHTML = strip.innerHTML; // v4 提示语是带样式的 .demo-hint，快照留待清空时原样恢复

  /* ── 渲染 ── */

  // 读屏摘要常驻条带末尾：节点不重建、只改文字，aria-live 的播报才稳定
  const summary = document.createElement('span');
  summary.className = 'visually-hidden';
  strip.appendChild(summary);

  function render(chunks) {
    const frag = document.createDocumentFragment();
    if (chunks.length === 0) {
      // 空输入：原样恢复 HTML 的初始提示（v4 为 .demo-hint span）；
      // 只有页面自身的静态标记才走 innerHTML，用户输入一律 textContent
      const hintBox = document.createElement('div');
      hintBox.innerHTML = initialHintHTML;
      while (hintBox.firstChild) frag.appendChild(hintBox.firstChild);
    }
    chunks.forEach(function (chunk, i) {
      const tok = document.createElement('span');
      tok.className = 'tok t' + tokenColorIndex(i); // 颜色交给 CSS 的 t0..t5，轮换规则统一在 tokenizer
      tok.textContent = chunk;                 // 用 textContent 而非 innerHTML，防注入
      tok.setAttribute('aria-hidden', 'true'); // 视觉方块对读屏是噪音，统一交给摘要播报
      frag.appendChild(tok);
    });
    // 只清旧内容，保留末尾摘要节点
    while (strip.firstChild && strip.firstChild !== summary) strip.removeChild(strip.firstChild);
    strip.insertBefore(frag, summary);
    summary.textContent = '已切成 ' + chunks.length + ' 块';
    // 计数器与渲染同管线更新：清空时三项天然归 0
    if (cTok) cTok.textContent = String(chunks.length); // 彩块数（space 块渲染前已被滤掉）
    if (cChr) cChr.textContent = String(input.value.length);
    if (cWrd) cWrd.textContent = String(countWords(input.value));
  }

  function update() {
    // tokenizer 默认返回 space 块；hero 渲染前丢弃，空格也就不占配色轮换
    render(splitTokens(input.value)
      .filter(function (b) { return b.type !== 'space'; })
      .map(function (b) { return b.text; }));
  }

  /* ── 事件 ── */

  // IME 门闸：拼音组合期间 input 给的是未选字的中间态，此刻切分只会把半截
  // 拼音切成块、还让读屏连环播报；compositionend 才是「一句话成型」的时刻
  let composing = false;
  let timer = 0;

  input.addEventListener('compositionstart', function () {
    composing = true;
    clearTimeout(timer); // 撤掉可能已排下的防抖渲染，组合期间条带保持静止
  });
  input.addEventListener('compositionend', function () {
    composing = false;
    update(); // 选字完成立即成型，不等防抖
  });
  input.addEventListener('input', function () {
    if (composing) return; // 组合中：忽略，避免渲染半截拼音
    clearTimeout(timer);
    timer = setTimeout(update, DEBOUNCE_MS);
  });

  function cardFrom(e) {
    const el = e.target;
    return el && el.closest ? el.closest('.card') : null; // 防御：target 异常时不当报错
  }

  // 卡片焦点态：focusin/focusout 会冒泡（focus/blur 不会），委托到 document 一处搞定，
  // 以后卡片动态增删也不用逐个绑定；类加在 .card 根上，CSS 可用 .card.is-focused 命中
  document.addEventListener('focusin', function (e) {
    const card = cardFrom(e);
    if (card) card.classList.add('is-focused');
  });
  document.addEventListener('focusout', function (e) {
    const card = cardFrom(e);
    if (card) card.classList.remove('is-focused');
  });

  // 预设 chip：v4 首页已不内置，改为只绑定页面上真实存在的 .demo-chip[data-preset]，
  // 一枚都没有就静默跳过；不再往新设计里注入旧组件
  [...document.querySelectorAll('.demo-chip[data-preset]')].forEach(function (chip) {
    chip.addEventListener('click', function () {
      input.value = chip.dataset.preset || '';
      update(); // 程序填值不触发 input 事件，直接渲染，不受 composing 门闸影响
    });
  });

  function initDemo() {
    if (!input.value) input.value = '你好 world，AI！'; // 首屏默认演示，条带别空着
    update();
  }

  initDemo();
})();
