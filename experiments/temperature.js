/**
 * 02 · 温度与随机性 —— experiments/temperature.html 页面逻辑（纯静态科普站，无框架无构建）
 *
 * 职责只有三件：
 *   1. 温度滑块 → 用 SCENES 的 logits 实时重算 softmax(logits / T)，写条宽 / 百分比 / top-1 / 数值气泡；
 *   2. 三个场景按钮（单选语义）切换候选词，行序恒等于 SCENES 顺序；
 *   3. 「展开其余」按钮翻转折叠状态（aria-expanded + .is-expanded）。
 * compare 双栏对照、「演示数据」徽章是静态内容，math-fold 是 details/summary 原生折叠——均为零 JS，不碰。
 *
 * ── 数据同步（重要）─────────────────────────────────────────────────────────
 * 下方 [SCENES BEGIN] ~ [SCENES END] 与 docs/DATA-temperature.md「JS 常量同步清单」逐字一致。
 * 改数据流程：先改文档里「候选词与 logits」表 → python3 scripts/verify-data.py 校验
 * → 跑文档末尾的重新生成命令 → 用输出整块替换下方数据块。禁止手抄数值。
 */

// [SCENES BEGIN] —— 机器生成，逐字同步自 docs/DATA-temperature.md「JS 常量同步清单」（勿手改）
const SCENES = [
  { prompt: "今天天气真___", candidates: [
    { word: "好", logits: 4.0, gloss: "好评语气:天气舒服、令人愉快" },
    { word: "棒", logits: 3.2, gloss: "更口语的夸赞,情绪比「好」更足" },
    { word: "冷", logits: 2.1, gloss: "气温低,冬天常见的真实吐槽" },
    { word: "热", logits: 1.5, gloss: "气温高,夏天的常见抱怨" },
    { word: "潮", logits: 0.8, gloss: "潮湿、阴雨,南方梅雨季画风" },
    { word: "糟", logits: 0.3, gloss: "天气很差,情绪负面但通顺" },
    { word: "蓝", logits: -1.2, gloss: "颜色词,日常口语里基本不这么搭配" },
    { word: "甜", logits: -1.8, gloss: "味觉词,用来形容天气就很滑稽" },
  ]},
  { prompt: "人工智能会___", candidates: [
    { word: "改变世界", logits: 3.8, gloss: "最经典的宏观描述,新闻高频句" },
    { word: "帮我写作业", logits: 3.0, gloss: "学生的第一反应,具体又切身" },
    { word: "做饭", logits: 1.6, gloss: "料理机器人,未来感但说得通" },
    { word: "唱歌", logits: 0.9, gloss: "AI 音乐生成,合理但不是第一反应" },
    { word: "飞", logits: 0.3, gloss: "带点科幻想象,勉强说得过去" },
    { word: "睡觉", logits: -0.5, gloss: "拟人化玩笑,机器也需要休息吗" },
    { word: "后退", logits: -1.5, gloss: "动作词,用在这里莫名其妙" },
    { word: "发芽", logits: -1.9, gloss: "植物专属动词,AI 发芽就很离谱" },
  ]},
  { prompt: "早上一杯___", candidates: [
    { word: "咖啡", logits: 3.9, gloss: "打工人早晨标配,提神首选" },
    { word: "茶", logits: 2.9, gloss: "养生派的选择,清清爽爽" },
    { word: "豆浆", logits: 2.7, gloss: "中式早餐经典,配油条更佳" },
    { word: "牛奶", logits: 2.2, gloss: "营养早餐代表,大人小孩都喝" },
    { word: "可乐", logits: 0.7, gloss: "肥宅快乐水,早上喝有点放纵" },
    { word: "海水", logits: -1.2, gloss: "咸且不能喝,靠海吃海的歪解" },
    { word: "机油", logits: -1.4, gloss: "汽车润滑油,人喝了会出事" },
    { word: "墨水", logits: -1.7, gloss: "写字用的,喝墨水 ≈「肚里有墨」的歪梗" },
  ]},
];
// [SCENES END]

// 以 <script type="module"> 引入（自动延迟执行，运行时 DOM 已就绪），故无需 DOMContentLoaded
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var demo = $('demo');
  var slider = $('temp-slider');
  var tempValue = $('temp-value');
  var probBars = $('prob-bars');
  var expandBtn = $('prob-expand');
  var sceneBtns = [$('scene-1'), $('scene-2'), $('scene-3')];
  var rows = probBars ? Array.prototype.slice.call(probBars.querySelectorAll('.prob-row')) : [];
  var labels = rows.map(function (row) { return row.querySelector('.prob-label'); });
  var fills = rows.map(function (row) { return row.querySelector('.prob-fill'); });
  var pcts = rows.map(function (row) { return row.querySelector('.prob-pct'); });

  // 防御式查空：科普页宁可停在 HTML 静态初始画面（本身即场景1/T=1.0 的正确值），也不抛错白屏
  var ok = demo && slider && tempValue && probBars && expandBtn &&
    rows.length === 8 && sceneBtns.every(Boolean) &&
    labels.every(Boolean) && fills.every(Boolean) && pcts.every(Boolean);
  if (!ok) {
    console.warn('[temperature.js] 关键元素缺失，交互未初始化（页面保持静态初始态）');
    return;
  }

  var currentScene = 1; // 初始场景 1，与 HTML 里 #scene-1 的 aria-pressed="true" 对齐

  /** softmax(logits/T)×100。先减 max 再 exp：logits/T 在低温下可达 ±20+，直接 exp 必上溢成 Infinity。 */
  function softmaxPct(logits, T) {
    var m = Math.max.apply(null, logits);
    var e = logits.map(function (l) { return Math.exp(l / T - m); });
    var sum = e.reduce(function (a, b) { return a + b; }, 0);
    return e.map(function (v) { return v / sum * 100; });
  }

  /** 一帧更新：读 T → 气泡 / .hot / 条宽 / 百分比 / top-1 全部对齐同一份概率，不留中间态。 */
  function update() {
    // 滑块 min=0（防 0/0 除零档位）+ 这里钳 [0.05, 2.5]：超界与 NaN 都兜底成合法温度
    var raw = parseFloat(slider.value);
    var T = Math.min(2.5, Math.max(0.05, isNaN(raw) ? 1.0 : raw));
    tempValue.textContent = T.toFixed(1); // aria-hidden 气泡，纯视觉反馈
    demo.classList.toggle('hot', T >= 1.5); // ≥1.5 整卡进入「放飞自我」视觉段

    var scene = SCENES[currentScene - 1];
    var probs = softmaxPct(scene.candidates.map(function (c) { return c.logits; }), T);

    // top-1 按「当前概率」找最大而不是按 logits：温度压平后第一名可能换人
    var topIdx = 0;
    for (var i = 1; i < probs.length; i++) {
      if (probs[i] > probs[topIdx]) topIdx = i;
    }

    // 先清全部旧标记、再给本帧最大行挂 .is-top——两步保证任何时刻至多一个 top-1
    rows.forEach(function (row) { row.classList.remove('is-top'); });
    rows[topIdx].classList.add('is-top');

    // 行序固定 = SCENES 顺序：切场景只换词不挪行，第 6-8 行的 .prob-row--extra 恒成立
    rows.forEach(function (row, i) {
      var c = scene.candidates[i];
      if (!c) return; // 候选少于行数时该行保持原状（防御，正常数据不会触发）
      labels[i].textContent = c.word;
      // 恒 1 位小数：0 也要显示成 0.0%，与文档概率表口径一致
      fills[i].style.setProperty('--w', probs[i].toFixed(1) + '%');
      pcts[i].textContent = probs[i].toFixed(1) + '%';
    });
  }

  /** 场景切换（单选语义）：点击枚 true 其余 false；换词与重算同帧完成，保留当前 T 不重置滑块。 */
  function selectScene(idx) {
    if (currentScene === idx) return; // 重复点击同一枚不做任何事，aria 状态不抖动
    currentScene = idx;
    sceneBtns.forEach(function (btn, i) {
      btn.setAttribute('aria-pressed', String(i === idx - 1));
    });
    update();
  }

  sceneBtns.forEach(function (btn, i) {
    btn.addEventListener('click', function () { selectScene(i + 1); });
  });

  // input 事件拖动全程连续触发；8 词 softmax 每帧成本可忽略，不需要节流
  slider.addEventListener('input', update);

  // 展开其余 ⇄ 收起：aria-expanded 驱动无障碍语义，#prob-bars 的 .is-expanded 驱动 CSS 显隐第 6-8 行
  expandBtn.addEventListener('click', function () {
    var expanded = expandBtn.getAttribute('aria-expanded') !== 'true';
    expandBtn.setAttribute('aria-expanded', String(expanded));
    probBars.classList.toggle('is-expanded', expanded);
    expandBtn.textContent = expanded ? '收起' : '展开其余';
  });

  update(); // 首帧对齐：补上 HTML 里没写的 .is-top，并保证气泡/条宽/百分比与初始 T=1.0 完全一致
})();
