/* AI-Playground · experiments/token.js — 实验 01「Token 切分」页面接线
 * 切分核心来自 ../js/tokenizer.js（教学模拟，非真实 tokenizer，页面文案由 HTML 负责）。
 * 接线依据 docs/CONTRACT-tokenizer.md v1.1 + token.html 的元素 id 与 8 枚 data-preset。
 */
import { attachTokenDemo } from '../js/tokenizer.js';

(function () {
  'use strict';

  const input = document.getElementById('token-input');
  const strip = document.getElementById('token-strip');
  const nToken = document.getElementById('n-token');
  const nChar = document.getElementById('n-char');
  const nWord = document.getElementById('n-word');
  const limitNote = document.getElementById('limit-note');
  const toggleSpace = document.getElementById('toggle-space');
  const toggleId = document.getElementById('toggle-id');
  // 防御式：缺任一关键元素直接放弃，静默退出不影响其他页面
  if (!input || !strip || !nToken || !nChar || !nWord || !limitNote || !toggleSpace || !toggleId) return null;

  const api = attachTokenDemo({
    inputEl: input,
    stripEl: strip,
    showSpaces: false, // 与 HTML 两枚开关的 aria-pressed="false" 初始态一致
    showIds: false,
    debounce: 120,
    onRender: function (stats) {
      // 契约禁令：计数器只许 textContent——innerHTML 会把 cred 徽标和焦点态一起冲掉
      nToken.textContent = String(stats.tokens);
      nChar.textContent = String(stats.chars);
      nWord.textContent = String(stats.words);
      limitNote.hidden = !stats.atLimit; // 提示文案预写在 HTML，JS 只控显隐
    },
  });
  if (!api) return null;

  // 开关归属页面脚本（契约）：aria-pressed 翻转 → setOptions（内部会 update 重渲染，无需再调）
  function bindToggle(btn, optionKey) {
    btn.addEventListener('click', function () {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      api.setOptions({ [optionKey]: on });
    });
  }
  bindToggle(toggleSpace, 'showSpaces');
  bindToggle(toggleId, 'showIds');

  // 预设 chip：程序填值不触发 input 事件，update() 立即渲染绕过防抖；焦点回输入框接着打字
  [...document.querySelectorAll('.demo-chip[data-preset]')].forEach(function (chip) {
    chip.addEventListener('click', function () {
      input.value = chip.dataset.preset || '';
      api.update();
      input.focus();
    });
  });
})();
