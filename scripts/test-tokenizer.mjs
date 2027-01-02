/* scripts/test-tokenizer.mjs — 批 A 验收门禁，改 tokenizer.js 后必跑。
 * 用法：node scripts/test-tokenizer.mjs（任一 ✗ → 退出码 1，可接 CI）。
 * 覆盖：切分边界（GPT4 拆段新行为 / ZWJ 四门禁 / Han 3 与 2+2 / latin+digit 贪心 4 /
 *       纯标点 / 纯空白 / 空串）+ mockTokenId 确定性 + countWords
 *       + attachTokenDemo DOM 桩冒烟（契约 v1.1：aria-live 收敛、data-i、is-space、tok__id、码点计数、maxlength 口径）。
 * DOM 桩说明：attachTokenDemo 只在调用时读 document，桩先挂 globalThis 再调用即可；
 *   片段对象带 isFrag 标记，insertBefore 平铺子节点，模拟真实 DOM 行为。
 */
import { splitTokens, tokenColorIndex, mockTokenId, countWords, attachTokenDemo } from '../js/tokenizer.js';

let pass = 0;
let fail = 0;
function check(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass += 1; else fail += 1;
  console.log(ok ? '✓' : '✗', name, ok ? '' : '→ ' + JSON.stringify(got) + ' 期望 ' + JSON.stringify(want));
}
const blocks = (s) => splitTokens(s).map((b) => b.text);
const types = (s) => splitTokens(s).map((b) => b.type);
// emoji 用转义写死，避免复制粘贴弄丢不可见的 ZWJ
const FAM = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';        // 👨‍👩‍👧
const SCI = '\u{1F469}\u200D\u{1F52C}';                        // 👩‍🔬
const FAM_BOY = FAM + '\u200D\u{1F466}';                       // 👨‍👩‍👧‍👦

/* ── 一、切分边界 ── */
console.log('— 切分边界 —');
check('scout 用Python写代码=4', blocks('用Python写代码').length, 4);
check('scout 3.1415926=4', blocks('3.1415926').length, 4);
check('scout GPT4=2（字母数字拆段新行为）', blocks('GPT4').length, 2);
check('scout 画蛇添足=2', blocks('画蛇添足').length, 2);
check('scout 👩‍🔬在实验室=3', blocks(SCI + '在实验室').length, 3);
check('GPT4 类型 en|num', types('GPT4'), ['en', 'num']);
check('3.1415926 明细（digit 贪心 4）', splitTokens('3.1415926'), [
  { text: '3', type: 'num' }, { text: '.', type: 'punct' },
  { text: '1415', type: 'num' }, { text: '926', type: 'num' }]);
check('unbelievable 贪心 4 = 3 块', blocks('unbelievable'), ['unbe', 'liev', 'able']);
check('用Python写代码 明细（Han 不被 \\p{L} 吞并）', splitTokens('用Python写代码'), [
  { text: '用', type: 'zh' }, { text: 'Pyth', type: 'en' },
  { text: 'on', type: 'en' }, { text: '写代码', type: 'zh' }]);
check('Han 5+ 先切 3（10 字 → 3+3+2+2）', splitTokens('人工智能正在改变世界'), [
  { text: '人工智', type: 'zh' }, { text: '能正在', type: 'zh' },
  { text: '改变', type: 'zh' }, { text: '世界', type: 'zh' }]);
check('Han 剩 4 切 2+2', splitTokens('画蛇添足'), [{ text: '画蛇', type: 'zh' }, { text: '添足', type: 'zh' }]);
check('👩‍🔬在实验室 明细', splitTokens(SCI + '在实验室'), [
  { text: SCI, type: 'emoji' }, { text: '在实', type: 'zh' }, { text: '验室', type: 'zh' }]);
check('门禁 👨‍👩‍👧 整段 1 块', blocks(FAM).length, 1);
check('门禁 👨‍👩‍👧‍👦 连续 ZWJ 1 块', blocks(FAM_BOY).length, 1);
check('门禁 ☀️晴天 = 2 块（VS16 只修饰前块）', splitTokens('\u2600\uFE0F晴天'),
  [{ text: '\u2600\uFE0F', type: 'emoji' }, { text: '晴天', type: 'zh' }]);
check('门禁 👩‍🔬👩‍👩‍👧 = 2 块', splitTokens(SCI + FAM),
  [{ text: SCI, type: 'emoji' }, { text: FAM, type: 'emoji' }]);
check('句尾 ZWJ 防御（并入前块不孤立）', splitTokens('\u{1F468}\u200D').length, 1);
check('句首胶水防御成块', types('\u200Da'), ['punct', 'en']);
check('纯标点 ？！…… = 4 punct 块', types('？！……'), ['punct', 'punct', 'punct', 'punct']);
check('纯空白合并为 1 space 块', splitTokens(' \n '), [{ text: ' \n ', type: 'space' }]);
check('space 连续合并', splitTokens('a  b'), [
  { text: 'a', type: 'en' }, { text: '  ', type: 'space' }, { text: 'b', type: 'en' }]);
check('hero 回归 你好 world，AI！= 6 可见块', blocks('你好 world，AI！').filter((t) => t.trim() !== ''),
  ['你好', 'worl', 'd', '，', 'AI', '！']);
check('空串 = []', splitTokens(''), []);

/* ── 二、mockTokenId 确定性 ── */
console.log('— mockTokenId —');
check('同输入两次一致', mockTokenId('你好') === mockTokenId('你好'), true);
check('范围 1024..9999', (() => {
  const ids = ['a', '你好', FAM, 'xyzzy', '1234', SCI].map(mockTokenId);
  return ids.every((n) => Number.isInteger(n) && n >= 1024 && n <= 9999);
})(), true);
check('不同串不同值', mockTokenId('你好') !== mockTokenId('世界'), true);

/* ── 三、countWords ── */
console.log('— countWords —');
check('混排计数 你好 world，AI！= 3', countWords('你好 world，AI！'), 3);
check('空串 = 0', countWords(''), 0);
check('纯空白 = 0', countWords(' \n '), 0);
check('GPT4 = 1 词（切 2 块仍算 1 词）', countWords('GPT4'), 1);

/* ── 四、attachTokenDemo DOM 桩冒烟（契约 v1.1）── */
console.log('— attachTokenDemo 冒烟 —');
function fakeNode() {
  return {
    className: '', textContent: '', dataset: {}, attrs: {}, kids: [],
    setAttribute(k, v) { this.attrs[k] = v; },
    remove() {},
    appendChild(c) { this.kids.push(c); },
  };
}
globalThis.document = {
  createElement: () => fakeNode(),
  createTextNode: (t) => Object.assign(fakeNode(), { textContent: t }),
  createDocumentFragment: () => ({ isFrag: true, kids: [], appendChild(c) { this.kids.push(c); } }),
};
function fakeEl() {
  const el = {
    value: '', children: [], listeners: {}, attrs: { 'aria-live': 'polite' }, maxLength: 500,
    appendChild(c) { this.children.push(c); },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); },
    insertBefore(c, ref) { const i = ref ? this.children.indexOf(ref) : this.children.length; this.children.splice(i, 0, ...(c.isFrag ? c.kids : [c])); },
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    removeEventListener(t, f) { this.listeners[t] = (this.listeners[t] || []).filter((x) => x !== f); },
    removeAttribute(k) { delete this.attrs[k]; },
  };
  Object.defineProperty(el, 'firstChild', { get: () => el.children[0] || null });
  return el;
}
const input = fakeEl();
const strip = fakeEl();
strip.textContent = '在上面打一句试试，这里会出现一排彩色 token 块'; // 模拟 token.html 初始提示语
const statsLog = [];
const api = attachTokenDemo({ inputEl: input, stripEl: strip, onRender: (s) => statsLog.push(s) });
check('挂载移除 strip aria-live（live 收敛到摘要）', strip.attrs['aria-live'], undefined);
check('摘要节点常驻末尾且自带 aria-live=polite', strip.children[strip.children.length - 1].attrs['aria-live'], 'polite');
check('空输入回落初始提示语（先捕获后挂摘要）', strip.children.length, 2);
input.value = 'GPT4';
api.update();
const toks = strip.children.filter((c) => c.className.indexOf('tok') === 0);
check('GPT4 渲染两彩块+摘要', strip.children.length, 3);
check('tok 类名 t0..t5 轮换', toks.map((c) => c.className), ['tok t0', 'tok t1']);
check('data-i 仅彩色块且递增', toks.map((c) => c.attrs['data-i']), ['0', '1']);
check('onRender stats 口径', statsLog[statsLog.length - 1], { tokens: 2, chars: 4, words: 1, atLimit: false });
input.value = FAM_BOY;
api.update();
check('chars 按码点计 👨‍👩‍👧‍👦=7', statsLog[statsLog.length - 1], { tokens: 1, chars: 7, words: 0, atLimit: false });
input.maxLength = 5;
input.value = '12345';
api.update();
check('atLimit 码元口径达 maxlength', statsLog[statsLog.length - 1].atLimit, true);
input.maxLength = 500;
api.setOptions({ showSpaces: true });
input.value = 'a b';
api.update();
const toksSpace = strip.children.filter((c) => c.className.indexOf('tok') === 0);
check('is-space 渲染 ␣ 且无 data-i', toksSpace.map((c) => [c.className, c.textContent, c.attrs['data-i'] === undefined]),
  [['tok t0', 'a', false], ['tok is-space', '\u2423', true], ['tok t1', 'b', false]]);
check('showSpaces 下 stats.tokens 不含空格', statsLog[statsLog.length - 1].tokens, 2);
api.setOptions({ showIds: true });
const tokIds = strip.children.filter((c) => c.className.indexOf('tok') === 0);
check('sup.tok__id 只挂彩色块', tokIds.map((c) => c.kids.length), [1, 0, 1]);
check('tok__id 文本 = #1024..9999',
  tokIds[0].kids[0].className === 'tok__id' && /^#(1[0-9]{3}|[2-9][0-9]{3})$/.test(tokIds[0].kids[0].textContent), true);
api.setOptions({ showSpaces: false, showIds: false });
input.value = '你好';
input.listeners.compositionstart[0]();  // IME 门闸：组合期间 input 事件被吞
input.listeners.input[0]();
input.listeners.compositionend[0]();    // 选字完成立即成型，不等防抖
check('IME end 后一次成型', strip.children.filter((c) => c.className.indexOf('tok') === 0).length, 1);
api.destroy();
check('destroy 移除监听', input.listeners.input.length, 0);
check('destroy 后 update 不抛错', (api.update(), true), true);
check('缺元素返回 null', attachTokenDemo({}), null);

console.log('\n' + pass + ' PASS / ' + fail + ' FAIL');
process.exit(fail === 0 ? 0 : 1);
