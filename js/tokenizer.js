/* AI-Playground · js/tokenizer.js — 教学模拟切分核心（hero 与 token 实验页共用）
 * ⚠️ 确定性规则模拟，仅示意 token 概念，非真实 tokenizer。
 * 胶水/中文/硬切规则与 scripts/verify-data.py 的 tokenize() 复刻保持同步
 * （改规则须两边同步）；在其基础上细分类型并返回块对象。
 */

// 主分段正则，捕获组按序 = 1 emoji | 2 中文 | 3 字母 | 4 数字 | 5 空白 | 6 其他单字符。
// 顺序即优先级：emoji 最先吃掉胶水序列；字母组用逐字前瞻排除汉字——
// 汉字本身属于 \p{L}，不加前瞻的话 Python写代码 会被 \p{L}+ 一口吞成 en 段
const SEG_RE = /(\p{Extended_Pictographic}(?:[\u{1F3FB}-\u{1F3FF}\uFE0F]|\u200D\p{Extended_Pictographic})*)|(\p{Script=Han}+)|((?:(?!\p{Script=Han})\p{L})+)|(\p{N}+)|(\s+)|([^\s\p{L}\p{N}])/gu;

// 胶水字符：ZWJ/变体选择符/肤色修饰符。emoji 序列内的胶水已被 SEG_RE 吃掉，
// 落到标点分支的是序列外的漏网胶水（句尾、夹在非 emoji 字符间），要粘回前块
const GLUE_RE = /^[\u200D\uFE0F\u{1F3FB}-\u{1F3FF}]$/u;

const EN_LEN = 4;        // 字母/数字每 4 字符硬切
const COLOR_COUNT = 6;   // t0..t5 六个配色类
const MAX_RENDER = 2000; // 渲染上限：超限只更新统计不建方块，防大文本卡页面

export function splitTokens(text) {
  const out = [];
  let m;
  SEG_RE.lastIndex = 0; // 全局正则会记住上次位置，复用前先归零
  while ((m = SEG_RE.exec(text)) !== null) {
    if (m[1]) out.push({ text: m[1], type: 'emoji' });
    else if (m[2]) pushAll(out, chunkZh(m[2]), 'zh');
    else if (m[3]) pushAll(out, hardChunk(m[3]), 'en');
    else if (m[4]) pushAll(out, hardChunk(m[4]), 'num');
    else if (m[5]) out.push({ text: m[5], type: 'space' }); // 默认返回，渲染层丢弃
    else if (out.length && GLUE_RE.test(m[6])) {
      out[out.length - 1].text += m[6]; // 漏网胶水粘回前块，消灭看不见的空块
      if (m[6] === '\u200D' && m.index + 1 < text.length) {
        // ZWJ 连同其后紧邻字符一起粘（与门禁复刻一致，只粘一个字符）；
        // 拨动 lastIndex 跳过已粘字符，防止它再被切成独立块
        out[out.length - 1].text += text[m.index + 1];
        SEG_RE.lastIndex = m.index + 2;
      }
    } else {
      out.push({ text: m[6], type: 'punct' }); // 标点一字符一块
    }
  }
  return out;
}

// 中文 2~3 字一组：剩 5+ 先切 3，剩 4 切成 2+2，剩 2/3 整块收尾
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

// 字母/数字每 4 字符硬切，不足一块原样保留（world → worl|d；GPT4 的 GPT|4 分属两段）
function hardChunk(s) {
  const out = [];
  for (let i = 0; i < s.length; i += EN_LEN) out.push(s.slice(i, i + EN_LEN));
  return out;
}

function pushAll(out, texts, type) {
  for (const t of texts) out.push({ text: t, type });
  return out;
}

// 配色下标 i%6；space 不占轮换——调用方只对 zh/en/num/punct/emoji 递增 i
export function tokenColorIndex(i) {
  return i % COLOR_COUNT;
}

// FNV-1a 32 位散列映射到四位数 1024..9999；纯函数，无 Date/Math.random，确定性
export function mockTokenId(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return 1024 + (h % 8976);
}

// 连续 \p{L}\p{N} 序列计数（你好 world，AI！→ 3）
export function countWords(text) {
  return (text.match(/[\p{L}\p{N}]+/gu) || []).length;
}

// 把切分演示挂到一对 input/strip 上，返回 {update,setOptions,destroy}；
// token 实验页与 hero 共用。DOM 缺元素时返回 null，不报错
export function attachTokenDemo(options) {
  const inputEl = options && options.inputEl;
  const stripEl = options && options.stripEl;
  if (!inputEl || !stripEl) return null; // 防御式：缺关键元素直接放弃

  const opts = {
    showSpaces: !!(options.showSpaces),
    showIds: !!(options.showIds),
    debounce: typeof options.debounce === 'number' ? options.debounce : 120,
    onRender: typeof options.onRender === 'function' ? options.onRender : null,
  };
  // 契约 v1.1：条带不再自带 aria-live（重建子节点会让读屏全量重播），
  // 播报语义收敛到末尾常驻摘要节点；摘要在提示语捕获之后才挂载
  stripEl.removeAttribute('aria-live');
  // 克隆初始子节点（保留如首页 .demo-hint span 的样式标记），必须在摘要节点挂载前捕获；
  // 缺 childNodes 时回退到 textContent（兼容极简 DOM 桩）
  const initialHintNodes = stripEl.childNodes && stripEl.childNodes.length > 0
    ? Array.from(stripEl.childNodes, function (n) { return n.cloneNode(true); })
    : null;
  const initialHintText = stripEl.textContent;
  const summary = document.createElement('span');
  summary.className = 'visually-hidden'; // 视觉隐藏样式归 CSS
  summary.setAttribute('aria-live', 'polite'); // 「已切成 N 块」的唯一播报出口
  stripEl.appendChild(summary);

  function render(blocks) {
    const colored = blocks.filter(function (b) { return b.type !== 'space'; });
    const visible = opts.showSpaces ? blocks : colored; // space 块默认丢弃，开开关才显示
    const overLimit = visible.length > MAX_RENDER;
    const frag = document.createDocumentFragment();
    let colorI = 0;
    if (visible.length === 0) {
      if (initialHintNodes) {
        initialHintNodes.forEach(function (n) { frag.appendChild(n.cloneNode(true)); });
      } else {
        frag.appendChild(document.createTextNode(initialHintText));
      }
    } else if (!overLimit) {
      visible.forEach(function (b) {
        const tok = document.createElement('span');
        if (b.type === 'space') {
          tok.className = 'tok is-space'; // 灰块样式归 CSS；␣ 让空格肉眼可见
          tok.textContent = '\u2423';
        } else {
          tok.className = 'tok t' + tokenColorIndex(colorI);
          tok.setAttribute('data-i', String(colorI)); // 波浪动画用下标，仅彩色块携带（契约）
          tok.textContent = b.text; // textContent 而非 innerHTML，防注入
          if (opts.showIds) {
            const sup = document.createElement('sup');
            sup.className = 'tok__id'; // 类名以 style.css 命名约定为准（勿再造名）
            sup.textContent = '#' + mockTokenId(b.text);
            tok.appendChild(sup);
          }
          colorI += 1; // space 不占配色轮换
        }
        tok.setAttribute('aria-hidden', 'true'); // 方块对读屏是噪音，统一交给摘要播报
        frag.appendChild(tok);
      });
    }
    while (stripEl.firstChild && stripEl.firstChild !== summary) stripEl.removeChild(stripEl.firstChild);
    stripEl.insertBefore(frag, summary);
    // 播报的 N 不含 space 块（契约）；超限附注解释为何只有计数没有方块
    summary.textContent = '已切成 ' + colored.length + ' 块' + (overLimit ? '（超过 ' + MAX_RENDER + '，仅统计）' : '');
    if (opts.onRender) {
      const maxLen = inputEl.maxLength; // DOM 属性反映 maxlength，未设为 -1
      opts.onRender({
        tokens: colored.length,           // 非 space 块数（契约）
        chars: [...inputEl.value].length, // 码点计数：👨‍👩‍👧‍👦=7、👩‍🔬=3
        words: countWords(inputEl.value),
        atLimit: typeof maxLen === 'number' && maxLen > -1 && inputEl.value.length >= maxLen, // 码元口径同 maxlength
      });
    }
  }

  function update() { render(splitTokens(inputEl.value)); }

  // 防抖 + IME 门闸：拼音组合期间是未选字的中间态，不渲染半截拼音
  let timer = 0;
  let composing = false;
  function onInput() {
    if (composing) return;
    clearTimeout(timer);
    timer = setTimeout(update, opts.debounce);
  }
  function onCompositionStart() {
    composing = true;
    clearTimeout(timer); // 组合期间条带保持静止
  }
  function onCompositionEnd() {
    composing = false;
    update(); // 选字完成立即成型
  }

  inputEl.addEventListener('input', onInput);
  inputEl.addEventListener('compositionstart', onCompositionStart);
  inputEl.addEventListener('compositionend', onCompositionEnd);
  update(); // 挂载即渲染首屏（空输入 → 恢复提示语）

  return {
    update: update,
    setOptions: function (patch) {
      if (!patch || typeof patch !== 'object') return;
      if (typeof patch.showSpaces === 'boolean') opts.showSpaces = patch.showSpaces;
      if (typeof patch.showIds === 'boolean') opts.showIds = patch.showIds;
      if (typeof patch.debounce === 'number') opts.debounce = patch.debounce;
      if (patch.onRender === null || typeof patch.onRender === 'function') opts.onRender = patch.onRender;
      update();
    },
    destroy: function () {
      clearTimeout(timer);
      inputEl.removeEventListener('input', onInput);
      inputEl.removeEventListener('compositionstart', onCompositionStart);
      inputEl.removeEventListener('compositionend', onCompositionEnd);
      summary.remove();
    },
  };
}
