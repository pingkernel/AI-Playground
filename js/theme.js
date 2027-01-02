/* 主题早置 + 丝滑扩散切换（View Transitions API 圆形扩散动画）。
 * 经典同步脚本，须在 style.css 之前加载以防 FOUC。
 * 灵感：wodniack.dev 的高响应度过渡动效（纯原生 API，零依赖）。
 */
(function () {
  var root = document.documentElement;
  var STORAGE_KEY = 'gz-theme';
  var EASE_OUT_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var FALLBACK_MS = 380;
  var fallbackTimer = 0;

  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      root.dataset.theme = saved;
    }
  } catch (e) {}

  function applyTheme(next) {
    root.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (e) {}
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function switchWithTransition(btn) {
    var next = root.dataset.theme === 'light' ? 'dark' : 'light';

    if (prefersReducedMotion()) {
      applyTheme(next);
      return;
    }

    // 现代浏览器：以点击按钮中心为原点做圆形扩散 View Transition
    if (typeof document.startViewTransition === 'function') {
      var rect = btn.getBoundingClientRect();
      var x = rect.left + rect.width / 2;
      var y = rect.top + rect.height / 2;
      var endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      root.classList.add('is-theme-vt');
      var transition = document.startViewTransition(function () {
        applyTheme(next);
      });

      transition.ready.then(function () {
        var clipPath = [
          'circle(0px at ' + x + 'px ' + y + 'px)',
          'circle(' + endRadius + 'px at ' + x + 'px ' + y + 'px)'
        ];
        document.documentElement.animate(
          { clipPath: clipPath },
          {
            duration: 620,
            easing: EASE_OUT_EXPO,
            pseudoElement: '::view-transition-new(root)'
          }
        );
      }).catch(function () {});

      transition.finished.finally(function () {
        root.classList.remove('is-theme-vt');
      });
      return;
    }

    // 老浏览器回退：临时开启颜色平滑过渡
    clearTimeout(fallbackTimer);
    root.classList.add('is-theme-switching');
    applyTheme(next);
    fallbackTimer = setTimeout(function () {
      root.classList.remove('is-theme-switching');
    }, FALLBACK_MS);
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('#theme-toggle') : null;
      if (!btn) return;
      switchWithTransition(btn);
    });
  });
})();
