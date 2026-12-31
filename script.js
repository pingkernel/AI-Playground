/* AI-Playground · hero「教学模拟 token 切分」演示
 * ⚠️ 确定性规则模拟，仅示意 token 概念，非真实 tokenizer。
 * 真实分词器（BPE/WordPiece）按语料统计合并子词，这里换成拍定的固定规则，
 * 换来「同一输入永远切成同一组块」，方便对照讲解；页面上的可见标注由 HTML 负责。
 */
(function () {
  'use strict';

  const EN_LEN = 4;        // 英文/数字每 4 字符一块
  const T_COUNT = 6;       // t0..t5 六个配色类，按序轮换
  const DEBOUNCE_MS = 120; // 连续打字压一压，避免每敲一键就重建一遍 DOM

  const input = document.getElementById('hero-input');
  const strip = document.getElementById('hero-tokens');
  if (!input || !strip) return; // 防御式：缺关键元素就静默退出，不在别的页面报错

  /* ── 切分：纯函数、无随机、无状态，保证同一输入永远同一结果 ── */

  // 空格/标点是分隔符：标点一字符一块，空格不占块；
  // 三个捕获组对应「中文 / 英文数字 / 其他符号」，分组后走各自的细切规则
  const SEG_RE = /(\p{Script=Han}+)|([\p{L}\p{N}]+)|([^\s\p{L}\p{N}])/gu;

  function splitTokens(text) {
    const out = [];
    let m;
    SEG_RE.lastIndex = 0; // 全局正则会记住上次位置，复用前先归零
    while ((m = SEG_RE.exec(text)) !== null) {
      if (m[1]) addAll(out, chunkZh(m[1]));      // 中文：2~3 字一组
      else if (m[2]) addAll(out, chunkEn(m[2])); // 英文/数字：每 4 字符一块
      else out.push(m[3]);                       // 标点：单独成块
    }
    return out;
  }

  // 中文按 2~3 字一组：剩 5+ 字先切 3，剩 4 切成 2+2，剩 2/3 整块收尾
  function chunkZh(s) {
    const out = [];
    let i = 0;
    while (i < s.length) {
      const rest = s.length - i;
      const n = rest > 4 ? 3 : (rest === 4 ? 2 : rest);
      out.push(s.slice(i, i + n));
      i += n;
    }
    return out;
  }

  // 英文/数字按每 4 字符硬切，不足一块原样保留（world → worl|d）
  function chunkEn(s) {
    const out = [];
    for (let i = 0; i < s.length; i += EN_LEN) out.push(s.slice(i, i + EN_LEN));
    return out;
  }

  function addAll(out, items) {
    for (const it of items) out.push(it);
    return out;
  }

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
      tok.className = 'tok t' + (i % T_COUNT); // 颜色交给 CSS 的 t0..t5，JS 只管类名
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
    render(splitTokens(input.value));
  }

  /* ── 事件 ── */

  let timer = 0;
  input.addEventListener('input', function () {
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

  update(); // 首屏渲染：空输入 → 恢复提示语 + 摘要「已切成 0 块」
})();
