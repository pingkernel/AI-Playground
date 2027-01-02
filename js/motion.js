/* AI-Playground · js/motion.js — 全站统一交互动效引擎（纯原生 API，零依赖）
 * 灵感：wodniack.dev 的高响应度磁吸与滚动编排动效。
 * 特性：滚动进度细线 / IntersectionObserver 分层入场 / 按钮磁吸 / 卡片光斑跟随 / 计数器跳动 / token 错峰入场。
 * 全面尊重 prefers-reduced-motion: reduce。
 */
(function () {
  'use strict';

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ── 1. 顶部滚动进度条 ── */
  function initScrollProgress() {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let ticking = false;
    function update() {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / max));
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ── 2. 滚动分层入场（IntersectionObserver） ── */
  function initScrollReveal() {
    const selector = [
      '.sec-head',
      '.bento > .card',
      '.why blockquote',
      '.page-intro',
      '.metaphor',
      '.playground',
      '.presets',
      '.steps',
      '.steps-list > .step',
      '.compare-card',
      '.heatmap',
      '.attn-temp',
      '.math',
      '.counters > .counter',
      '.site-footer',
    ].join(',');

    const targets = Array.from(document.querySelectorAll(selector));
    if (!targets.length) return;

    // 跳过已带 .rise 的元素及首屏可见元素，防止页面加载时乱跳
    const foldY = window.innerHeight * 0.92;
    const list = targets.filter((el) => {
      if (el.classList.contains('rise')) return false;
      const rect = el.getBoundingClientRect();
      return rect.top >= foldY;
    });

    if (reduced || typeof IntersectionObserver !== 'function') {
      list.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    list.forEach((el) => el.classList.add('reveal'));

    const io = new IntersectionObserver((entries) => {
      let idx = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.style.setProperty('--reveal-delay', `${Math.min(idx * 55, 220)}ms`);
        el.classList.add('is-revealed');
        io.unobserve(el);
        idx += 1;
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    list.forEach((el) => io.observe(el));
  }

  /* ── 3. 磁吸按钮（桌面精准指针） ── */
  function initMagnetic() {
    if (reduced || !finePointer) return;

    const els = document.querySelectorAll('.btn, .theme-toggle');
    els.forEach((el) => {
      const strength = el.classList.contains('theme-toggle') ? 0.22 : 0.14;
      let raf = 0;

      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          el.style.setProperty('--mag-x', `${dx.toFixed(1)}px`);
          el.style.setProperty('--mag-y', `${dy.toFixed(1)}px`);
          el.classList.add('is-magnetic');
        });
      });

      el.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        el.style.setProperty('--mag-x', '0px');
        el.style.setProperty('--mag-y', '0px');
        el.classList.remove('is-magnetic');
      });
    });
  }

  /* ── 4. 卡片纸面高光跟随（鼠标光斑） ── */
  function initCardSpotlight() {
    if (reduced || !finePointer) return;

    document.addEventListener('pointermove', (e) => {
      const card = e.target && e.target.closest ? e.target.closest('.card, .demo') : null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    }, { passive: true });
  }

  /* ── 5. 计数器数值变化轻跳 + Token 块错峰入场 ── */
  function initDynamicPop() {
    if (reduced || typeof MutationObserver !== 'function') return;

    const counters = document.querySelectorAll('#c-tok, #c-chr, #c-wrd, #n-token, #n-char, #n-word');
    counters.forEach((node) => {
      const mo = new MutationObserver(() => {
        node.classList.remove('is-bump');
        void node.offsetWidth; // 触发重排以重播关键帧
        node.classList.add('is-bump');
      });
      mo.observe(node, { childList: true, characterData: true, subtree: true });
    });

    const strips = document.querySelectorAll('#demo-tokens, #token-strip');
    strips.forEach((strip) => {
      const mo = new MutationObserver(() => {
        const toks = strip.querySelectorAll('.tok');
        toks.forEach((tok, i) => {
          // 前 18 块做错峰，长文本封顶保持干脆
          tok.style.animationDelay = `${Math.min(i * 28, 360)}ms`;
        });
      });
      mo.observe(strip, { childList: true });
    });
  }

  /* ── 6. 鼠标拖尾 + 点击涟漪/粒子（单一 Canvas，空闲自动休眠） ── */
  function initPointerFX() {
    if (reduced) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'cursor-trail';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }

    let dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    function readColors() {
      const s = getComputedStyle(document.documentElement);
      return {
        accent: (s.getPropertyValue('--accent') || '#387C6D').trim(),
        accent2: (s.getPropertyValue('--accent-2') || '#E9896A').trim(),
      };
    }

    let colors = readColors();
    // 主题切换时同步更新拖尾与点击配色
    const themeMo = new MutationObserver(() => {
      colors = readColors();
    });
    themeMo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const trail = [];
    const ripples = [];
    let raf = 0;

    function startLoop() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function addTrailPoint(x, y) {
      const last = trail[trail.length - 1];
      if (last && Math.hypot(x - last.x, y - last.y) < 3) return;
      trail.push({ x, y, life: 1 });
      if (trail.length > 26) trail.shift();
      startLoop();
    }

    function addClickBurst(x, y) {
      // 克制的单圈水墨涟漪，去掉廉价的彩色粒子爆裂
      ripples.push({ x, y, r: 4, maxR: 38, life: 1 });
      startLoop();
    }

    function frame() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // 鼠标拖尾（极细单色墨迹，不抢视觉重心）
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.068;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }
      if (trail.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const ratio = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.globalAlpha = Math.max(0, curr.life * ratio * 0.28);
          ctx.strokeStyle = colors.accent;
          ctx.lineWidth = Math.max(0.6, ratio * curr.life * 2.6);
          ctx.stroke();
        }
      }

      // 点击扩散涟漪
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (rp.maxR - rp.r) * 0.14;
        rp.life -= 0.05;
        if (rp.life <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.globalAlpha = rp.life * 0.42;
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = Math.max(0.8, rp.life * 1.6);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;

      if (trail.length > 0 || ripples.length > 0) {
        raf = requestAnimationFrame(frame);
      } else {
        raf = 0; // 空闲自动停止渲染循环
      }
    }

    if (finePointer) {
      window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
          addTrailPoint(e.clientX, e.clientY);
        }
      }, { passive: true });
    }

    window.addEventListener('pointerdown', (e) => {
      addClickBurst(e.clientX, e.clientY);
    }, { passive: true });
  }

  /* ── 7. 分层视差效果（滚动深度 + 轻微指针漂移，纯 transform） ── */
  function initParallax() {
    if (reduced) return;

    const glow = document.querySelector('.glow');
    const grid = document.querySelector('.grid-bg');
    const hero = document.querySelector('.hero');
    const heroDemo = document.querySelector('.hero .demo');
    const heroTitle = document.querySelector('.hero h1');
    const heroSub = document.querySelector('.hero .hero-sub');

    let px = 0;
    let py = 0;
    let targetPx = 0;
    let targetPy = 0;
    let scrollY = window.scrollY;
    let ticking = false;

    function render() {
      px += (targetPx - px) * 0.1;
      py += (targetPy - py) * 0.1;

      if (glow) {
        glow.style.transform = `translate3d(${(px * 18).toFixed(1)}px, ${(scrollY * 0.2 + py * 14).toFixed(1)}px, 0)`;
      }
      if (grid) {
        grid.style.transform = `translate3d(${(px * 6).toFixed(1)}px, ${(scrollY * 0.08).toFixed(1)}px, 0)`;
      }
      if (hero && scrollY < window.innerHeight * 1.2) {
        if (heroTitle) {
          heroTitle.style.transform = `translate3d(0, ${(scrollY * 0.07).toFixed(1)}px, 0)`;
        }
        if (heroSub) {
          heroSub.style.transform = `translate3d(0, ${(scrollY * 0.045).toFixed(1)}px, 0)`;
        }
        if (heroDemo) {
          heroDemo.style.transform = `translate3d(0, ${(scrollY * -0.045).toFixed(1)}px, 0)`;
        }
      }

      if (Math.abs(targetPx - px) > 0.002 || Math.abs(targetPy - py) > 0.002) {
        requestAnimationFrame(render);
      } else {
        ticking = false;
      }
    }

    function schedule() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(render);
      }
    }

    window.addEventListener('scroll', () => {
      scrollY = window.scrollY;
      schedule();
    }, { passive: true });

    if (finePointer) {
      window.addEventListener('pointermove', (e) => {
        targetPx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        targetPy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        schedule();
      }, { passive: true });
    }

    schedule();
  }

  function boot() {
    initScrollProgress();
    initScrollReveal();
    initMagnetic();
    initCardSpotlight();
    initDynamicPop();
    initPointerFX();
    initParallax();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
