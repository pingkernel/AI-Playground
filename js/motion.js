/* AI-Playground · js/motion.js — 全站统一交互动效引擎（纯原生 API，零依赖）
 * 灵感：wodniack.dev 的高响应度磁吸与滚动编排动效。
 * 特性：滚动进度细线 / IntersectionObserver 分层入场 / 按钮磁吸 / 卡片光斑跟随 / 计数器跳动 / token 错峰入场。
 * 全面尊重 prefers-reduced-motion: reduce。
 */
import Lenis from './vendor/lenis.mjs';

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
    const sparks = [];
    let raf = 0;

    function startLoop() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function addTrailPoint(x, y) {
      const last = trail[trail.length - 1];
      if (last && Math.hypot(x - last.x, y - last.y) < 2.5) return;
      trail.push({ x, y, life: 1 });
      if (trail.length > 32) trail.shift();
      startLoop();
    }

    function addClickBurst(x, y) {
      // 双圈扩散涟漪 + 8 颗动感微粒子（#A9CDB8 × #123B36）
      ripples.push({ x, y, r: 4, maxR: 54, life: 1, color: '#A9CDB8' });
      ripples.push({ x, y, r: 2, maxR: 32, life: 0.9, color: '#123B36' });
      const count = 8;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.2 + Math.random() * 2.8;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.2 + Math.random() * 2,
          color: i % 2 === 0 ? '#A9CDB8' : '#123B36',
          life: 1,
        });
      }
      startLoop();
    }

    function frame() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // 鼠标拖尾（#A9CDB8 → #123B36 渐细丝带）
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.048;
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
          ctx.globalAlpha = Math.max(0, curr.life * ratio * 0.55);
          ctx.strokeStyle = i > trail.length * 0.55 ? '#A9CDB8' : '#123B36';
          ctx.lineWidth = Math.max(0.8, ratio * curr.life * 5.8);
          ctx.stroke();
        }
      }

      // 点击双圈涟漪
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (rp.maxR - rp.r) * 0.14;
        rp.life -= 0.04;
        if (rp.life <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.globalAlpha = rp.life * 0.65;
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = Math.max(0.8, rp.life * 2.4);
        ctx.stroke();
      }

      // 点击粒子
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.92;
        sp.vy *= 0.92;
        sp.life -= 0.042;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
        ctx.globalAlpha = sp.life * 0.88;
        ctx.fillStyle = sp.color;
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (trail.length > 0 || ripples.length > 0 || sparks.length > 0) {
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

  /* ── 8. 页面切换动画（原生 MPA View Transitions + 全浏览器幕布兜底） ── */
  function initPageTransitions() {
    if (reduced) return;

    const supportsCrossDocVT =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('view-transition-name: site-nav') &&
      'onpagereveal' in window;

    if (supportsCrossDocVT) return;

    const curtain = document.createElement('div');
    curtain.className = 'page-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(curtain);

    window.addEventListener('pageshow', () => {
      curtain.classList.remove('is-active');
    });

    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;

      const raw = link.getAttribute('href') || '';
      if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) return;

      let url;
      try { url = new URL(link.href, window.location.href); } catch (_) { return; }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      e.preventDefault();
      curtain.classList.add('is-active');
      setTimeout(() => { window.location.href = url.href; }, 240);
    });
  }

  /* ── 9. Aceternity 风格流星雨背景 ── */
  function initMeteors() {
    if (reduced) return;

    const layer = document.createElement('div');
    layer.className = 'meteor-layer';
    layer.setAttribute('aria-hidden', 'true');

    const count = window.innerWidth < 640 ? 6 : 12;
    for (let i = 0; i < count; i++) {
      const m = document.createElement('span');
      m.className = 'meteor';
      m.style.top = `${(Math.random() * 55 - 10).toFixed(1)}%`;
      m.style.left = `${(Math.random() * 110 + 10).toFixed(1)}%`;
      m.style.setProperty('--m-dur', `${(3.8 + Math.random() * 4.2).toFixed(2)}s`);
      m.style.setProperty('--m-delay', `${(Math.random() * 6).toFixed(2)}s`);
      layer.appendChild(m);
    }

    document.body.prepend(layer);
  }

  /* ── 10. Aceternity 风格 3D 透视倾斜（小剧场框） ── */
  function initTiltVisuals() {
    if (reduced || !finePointer) return;

    document.querySelectorAll('.card-visual').forEach((el) => {
      let raf = 0;
      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          el.classList.add('is-tilting');
          el.style.transform = `perspective(900px) rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg) scale(1.015)`;
        });
      });

      el.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        el.classList.remove('is-tilting');
        el.style.transform = '';
      });
    });
  }

  /* ── 11. React Bits 风格：入场字符解密闪现（仅首次可见播放一次，hover 不再重复触发） ── */
  function initScrambleText() {
    if (reduced) return;

    const GLYPHS = '01#@%&*+=-/<>';
    const els = Array.from(document.querySelectorAll('.brand, .card h3'));
    if (!els.length) return;

    function playOnce(el) {
      if (el.dataset.scrambled === '1') return;
      el.dataset.scrambled = '1';
      const original = el.textContent;
      if (!original) return;

      let frame = 0;
      const total = original.length + 5;
      const timer = setInterval(() => {
        frame += 1;
        el.textContent = [...original].map((ch, i) => {
          if (ch.trim() === '' || i < frame - 2) return ch;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }).join('');
        if (frame >= total) {
          clearInterval(timer);
          el.textContent = original;
        }
      }, 34);
    }

    if (typeof IntersectionObserver !== 'function') {
      els.forEach(playOnce);
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        playOnce(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.25 });

    els.forEach((el) => io.observe(el));
  }

  function boot() {
    initScrollProgress();
    initSmoothScroll();
    initScrollReveal();
    initMagnetic();
    initCardSpotlight();
    initDynamicPop();
    initPointerFX();
    initCursorGlow();
    initParallax();
    initPageTransitions();
    initMeteors();
    initTiltVisuals();
    initScrambleText();
  }

  /* ── 14. Lenis 平滑滚动：桌面滚轮惯性 + 锚点平滑；触摸与「减少动态效果」保留原生 ── */
  function initSmoothScroll() {
    if (reduced) return;
    try {
      window.__lenis = new Lenis({
        autoRaf: true,
        anchors: true,
        lerp: 0.18,
        wheelMultiplier: 1.8,
        smoothWheel: true,
        syncTouch: false,
        respectReducedMotion: true,
      });
    } catch (_) {}
  }

  /* ── 15. 鼠标跟随光晕：落在内容背后，平滑 lerp，交互元素上提亮 ── */
  function initCursorGlow() {
    if (reduced || !finePointer) return;
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    glow.setAttribute('aria-hidden', 'true');
    glow.style.transform = 'translate3d(-800px,-800px,0)';
    document.body.appendChild(glow);

    let x = -800;
    let y = -800;
    let cx = x;
    let cy = y;
    let raf = 0;

    function frame() {
      cx += (x - cx) * 0.12;
      cy += (y - cy) * 0.12;
      glow.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
      raf = Math.abs(x - cx) > 0.4 || Math.abs(y - cy) > 0.4 ? requestAnimationFrame(frame) : 0;
    }

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      x = e.clientX;
      y = e.clientY;
      glow.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const hit = e.target && e.target.closest ? e.target.closest('a, button, .tok, .demo-chip') : null;
      glow.classList.toggle('is-active', !!hit);
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      x = -800;
      y = -800;
      cx = -800;
      cy = -800;
      glow.style.transform = 'translate3d(-800px,-800px,0)';
      glow.classList.remove('is-active');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
