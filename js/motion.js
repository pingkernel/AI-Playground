/* AI-Playground · js/motion.js — v5 轻量动效（原生 API，零依赖）
 * 只做四件事：滚动进度、离屏入场、指针聚光、数字/方块轻反馈。
 * 首屏元素不动、不隐藏，加载时不跳；全面尊重 prefers-reduced-motion。
 */
(function () {
  'use strict';

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* 1 · 顶部细进度线 */
  function initProgress() {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let ticking = false;
    function update() {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, window.scrollY / max)).toFixed(4) + ')';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* 2 · 离屏入场：首屏可见的直接跳过，只有真正离屏才先隐藏 */
  function initReveal() {
    const nodes = Array.from(document.querySelectorAll('[data-reveal]'));
    if (reduced || typeof IntersectionObserver !== 'function' || !nodes.length) return;

    const fold = window.innerHeight * 0.95;
    const offscreen = nodes.filter((el) => el.getBoundingClientRect().top >= fold);
    if (!offscreen.length) return; // 全在首屏：不加 has-reveal，零闪烁

    document.documentElement.classList.add('has-reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -12px 0px' });
    offscreen.forEach((el) => io.observe(el));
  }

  /* 3 · 指针聚光：只更新 CSS 变量，不做重排 */
  function initSpotlight() {
    if (reduced || !finePointer) return;
    document.addEventListener('pointermove', (e) => {
      const el = e.target && e.target.closest ? e.target.closest('.demo, .lab') : null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left).toFixed(1) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top).toFixed(1) + 'px');
    }, { passive: true });
  }

  /* 4 · 细指针环：只看不抢焦点，交互元素上放大 */
  function initCursorRing() {
    if (reduced || !finePointer) return;
    const ring = document.createElement('div');
    ring.className = 'cursor-ring';
    ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ring);

    let x = -100;
    let y = -100;
    let cx = -100;
    let cy = -100;
    let raf = 0;

    function frame() {
      cx += (x - cx) * 0.28;
      cy += (y - cy) * 0.28;
      ring.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      raf = Math.abs(x - cx) > 0.3 || Math.abs(y - cy) > 0.3 ? requestAnimationFrame(frame) : 0;
    }

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      x = e.clientX;
      y = e.clientY;
      ring.classList.add('is-on');
      if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const hit = e.target && e.target.closest ? e.target.closest('a, button, .tok') : null;
      ring.classList.toggle('is-active', !!hit);
    }, { passive: true });

    document.addEventListener('mouseleave', () => ring.classList.remove('is-on'));
  }

  /* 5 · 计数器轻跳 + token 错峰 */
  function initFeedback() {
    if (reduced || typeof MutationObserver !== 'function') return;

    document.querySelectorAll('#c-tok, #c-chr, #c-wrd, #n-token, #n-char, #n-word').forEach((node) => {
      const mo = new MutationObserver(() => {
        node.classList.remove('is-bump');
        void node.offsetWidth;
        node.classList.add('is-bump');
      });
      mo.observe(node, { childList: true, characterData: true, subtree: true });
    });

    document.querySelectorAll('#demo-tokens, #token-strip').forEach((strip) => {
      const mo = new MutationObserver(() => {
        strip.querySelectorAll('.tok').forEach((tok, i) => {
          tok.style.animationDelay = Math.min(i * 24, 320) + 'ms';
        });
      });
      mo.observe(strip, { childList: true });
    });
  }

  function boot() {
    initProgress();
    initReveal();
    initSpotlight();
    initCursorRing();
    initFeedback();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
