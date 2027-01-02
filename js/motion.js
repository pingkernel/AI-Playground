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

  /* 2b · 滚轮惯性：只接管桌面像素滚轮；锚点、键盘、缩放、触摸全保留原生 */
  function initSmoothScroll() {
    if (reduced || !finePointer) return;
    const root = document.documentElement;
    let target = window.scrollY;
    let current = target;
    let raf = 0;
    let active = false;

    function step() {
      const diff = target - current;
      if (Math.abs(diff) < 0.4) {
        current = target;
        window.scrollTo(0, current);
        raf = 0;
        active = false;
        root.style.scrollBehavior = '';
        return;
      }
      current += diff * 0.12;
      window.scrollTo(0, current);
      raf = requestAnimationFrame(step);
    }

    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.deltaMode !== 0) return;
      const max = Math.max(0, root.scrollHeight - window.innerHeight);
      if (max <= 0) return;
      e.preventDefault();
      if (!active) {
        target = window.scrollY;
        current = target;
        active = true;
        root.style.scrollBehavior = 'auto'; // 关掉 CSS smooth，避免双层缓动
      }
      target = Math.min(max, Math.max(0, target + e.deltaY * 0.9));
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: false });

    document.addEventListener('click', (e) => {
      const link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      root.style.scrollBehavior = '';
    });

    window.addEventListener('scroll', () => {
      if (!active) {
        target = window.scrollY;
        current = target;
      }
    }, { passive: true });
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

  /* 4 · 跟随光晕：落在内容背后，交互元素上放大 */
  function initCursorGlow() {
    if (reduced || !finePointer) return;
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    glow.setAttribute('aria-hidden', 'true');
    glow.style.transform = 'translate3d(-600px,-600px,0)';
    document.body.appendChild(glow);

    let x = -600;
    let y = -600;
    let cx = x;
    let cy = y;
    let raf = 0;

    function frame() {
      cx += (x - cx) * 0.14;
      cy += (y - cy) * 0.14;
      glow.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      raf = Math.abs(x - cx) > 0.4 || Math.abs(y - cy) > 0.4 ? requestAnimationFrame(frame) : 0;
    }

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      x = e.clientX;
      y = e.clientY;
      glow.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const hit = e.target && e.target.closest ? e.target.closest('a, button, .lab, .tok') : null;
      glow.classList.toggle('is-active', !!hit);
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      x = -600;
      y = -600;
      cx = -600;
      cy = -600;
      glow.style.transform = 'translate3d(-600px,-600px,0)';
    });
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
    initSmoothScroll();
    initReveal();
    initSpotlight();
    initCursorGlow();
    initFeedback();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
