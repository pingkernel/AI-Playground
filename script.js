/* AI-Playground · hero「教学模拟 token 切分」演示
 * ⚠️ 确定性规则模拟，仅示意 token 概念，非真实 tokenizer。
 * 切分规则在 js/tokenizer.js（与 scripts/verify-data.py 的复刻同步）；
 * 页面上的可见标注由 HTML 负责。
 */
import { splitTokens, tokenColorIndex } from './js/tokenizer.js';

(function () {
  'use strict';

  const DEBOUNCE_MS = 120; // 连续打字压一压，避免每敲一键就重建一遍 DOM

  const input = document.getElementById('hero-input');
  const strip = document.getElementById('hero-tokens');
  if (!input || !strip) return; // 防御式：缺关键元素就静默退出，不在别的页面报错

  /* ── 渲染 ── */

  // 读屏摘要常驻条带末尾：节点不重建、只改文字，aria-live 的播报才稳定
  const summary = document.createElement('span');
  summary.className = 'visually-hidden';
  strip.appendChild(summary);

  function render(chunks) {
    const frag = document.createDocumentFragment();
    if (chunks.length === 0) {
      // 空输入：恢复 HTML 的初始提示（纯文本、不带 .tok、不 aria-hidden，读屏可读）
      frag.appendChild(document.createTextNode('在上面打一句话试试'));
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

  // 预设例句：样式由 CSS 的 .demo-presets/.demo-chip 负责，这里只造 DOM
  function initPresets() {
    const box = input.closest('.hero-demo');
    if (!box) return; // 防御式：容器不在就跳过预设，不影响主功能
    // 家庭 emoji 用转义写死（男+ZWJ+女+ZWJ+女），避免复制粘贴弄丢不可见的 ZWJ
    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467} 会切成几块？';
    const group = document.createElement('div');
    group.className = 'demo-presets';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '预设例句');
    ['你好 world，AI！', '人工智能正在改变世界', family].forEach(function (text) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'demo-chip';
      chip.textContent = text;
      chip.addEventListener('click', function () {
        input.value = text;
        update(); // 程序填值不触发 input 事件，直接渲染，不受 composing 门闸影响
      });
      group.appendChild(chip);
    });
    box.insertBefore(group, strip.nextSibling); // 放在 token 条之后
  }

  function initDemo() {
    if (!input.value) input.value = '你好 world，AI！'; // 首屏默认演示，条带别空着
    initPresets();
    update();
  }

  initDemo();
})();
