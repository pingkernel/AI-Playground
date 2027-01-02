/* AI-Playground · hero「教学模拟 token 切分」演示
 * ⚠️ 确定性规则模拟，仅示意 token 概念，非真实 tokenizer。
 * 切分与渲染/防抖/IME/播报管线统一由 js/tokenizer.js 的 attachTokenDemo 提供；
 * 页面上的可见标注由 HTML 负责。
 */
import { attachTokenDemo } from './js/tokenizer.js';

(function () {
  'use strict';

  const input = document.getElementById('demo-input');
  const strip = document.getElementById('demo-tokens');
  if (!input || !strip) return; // 防御式：缺关键元素静默退出

  // v4 演示卡计数器：缺一个只少一项显示，不拖垮演示本体
  const cTok = document.getElementById('c-tok');
  const cChr = document.getElementById('c-chr');
  const cWrd = document.getElementById('c-wrd');

  // 首屏默认演示，条带别空着；需在 attachTokenDemo 挂载前填入以便首帧直接渲染
  if (!input.value) input.value = '你好 world，AI！';

  const api = attachTokenDemo({
    inputEl: input,
    stripEl: strip,
    showSpaces: false,
    showIds: false,
    debounce: 120,
    onRender(stats) {
      if (cTok) cTok.textContent = String(stats.tokens);
      if (cChr) cChr.textContent = String(stats.chars);
      if (cWrd) cWrd.textContent = String(stats.words);
    },
  });
  if (!api) return;

  // 卡片焦点态：focusin/focusout 会冒泡，委托到 document 一处搞定
  function cardFrom(e) {
    const el = e.target;
    return el && el.closest ? el.closest('.card') : null;
  }
  document.addEventListener('focusin', (e) => {
    const card = cardFrom(e);
    if (card) card.classList.add('is-focused');
  });
  document.addEventListener('focusout', (e) => {
    const card = cardFrom(e);
    if (card) card.classList.remove('is-focused');
  });

  // 预设 chip：仅绑定页面上真实存在的 .demo-chip[data-preset]
  document.querySelectorAll('.demo-chip[data-preset]').forEach((chip) => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.preset || '';
      api.update();
    });
  });
})();
