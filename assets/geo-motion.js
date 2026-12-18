/* 矿产品价格中枢 · 地质科技动效总控
 * 负责：3D 矿物晶面微倾与光标折射光泽、IntersectionObserver 滚动露头、
 *       XRF 化验读数滚数定格、岩芯分位标尺滑行、物理阻尼罗盘摆动。
 */
(function (global) {
  'use strict';

  var bound = false;
  var revealObs = null;

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function swingCompass() {
    if (reducedMotion()) return;
    var bm = document.querySelector('.brand-mark');
    if (!bm) return;
    bm.classList.remove('compass-swing');
    void bm.offsetWidth;
    bm.classList.add('compass-swing');
  }

  function bindPointerEffects() {
    if (bound || reducedMotion()) return;
    if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
    bound = true;

    var lastTiltEl = null;

    function resetTilt(el) {
      if (!el) return;
      el.style.transform = '';
    }

    document.addEventListener('mousemove', function (ev) {
      var target = ev.target && ev.target.closest
        ? ev.target.closest('.var-card,.heat-tile,.watch-mini,.strata-layer,.tray-cell')
        : null;

      if (lastTiltEl && lastTiltEl !== target) {
        resetTilt(lastTiltEl);
        lastTiltEl = null;
      }
      if (!target) return;

      var r = target.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var rx = ev.clientX - r.left;
      var ry = ev.clientY - r.top;

      /* 光标矿物晶面高光坐标 */
      target.style.setProperty('--mx', rx.toFixed(1) + 'px');
      target.style.setProperty('--my', ry.toFixed(1) + 'px');

      /* 标本卡 / 热力卡轻度 3D 晶面微倾（±2.2deg，克制不眩晕） */
      if (target.classList.contains('var-card') || target.classList.contains('heat-tile') || target.classList.contains('tray-cell')) {
        var nx = (rx / r.width) - 0.5;
        var ny = (ry / r.height) - 0.5;
        var rotY = (nx * 4.4).toFixed(2);
        var rotX = (-ny * 4.4).toFixed(2);
        target.style.transform = 'perspective(880px) translateY(-2px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg)';
        lastTiltEl = target;
      }
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      resetTilt(lastTiltEl);
      lastTiltEl = null;
    });
  }

  function observeReveals(root) {
    if (revealObs) { revealObs.disconnect(); revealObs = null; }
    var scope = root || document;
    var nodes = scope.querySelectorAll('[data-reveal]');
    if (!nodes.length) return;
    if (reducedMotion() || !('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.remove('reveal-ready'); n.classList.add('reveal-in'); });
      return;
    }
    revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('reveal-in');
        entry.target.classList.remove('reveal-ready');
        revealObs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -30px 0px', threshold: 0.04 });

    nodes.forEach(function (n) {
      var rect = n.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        n.classList.add('reveal-in');
      } else {
        n.classList.add('reveal-ready');
        revealObs.observe(n);
      }
    });
  }

  function animateValues(root, fmtFn, keep) {
    var scope = root || document;

    /* 岩芯 52 周分位菱形标滑行到位 */
    scope.querySelectorAll('.pos-pin[data-target-pct]').forEach(function (pin) {
      var target = pin.getAttribute('data-target-pct') + '%';
      if (reducedMotion() || keep) {
        pin.style.left = target;
      } else {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { pin.style.left = target; });
        });
      }
    });

    /* XRF 化验仪数字滚数定格（380ms 极速） */
    if (reducedMotion() || keep) return;
    scope.querySelectorAll('[data-roll]').forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-roll'));
      var unit = el.getAttribute('data-unit') || '';
      if (!isFinite(target) || target === 0) return;
      var from = target * 0.94;
      var dur = 380;
      var t0 = performance.now();
      function step(now) {
        var p = Math.min(1, (now - t0) / dur);
        var ease = 1 - Math.pow(1 - p, 3);
        var cur = from + (target - from) * ease;
        el.textContent = p >= 1 ? fmtFn(target, unit) : fmtFn(cur, unit);
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  function afterRender(root, fmtFn, keep) {
    bindPointerEffects();
    animateValues(root, fmtFn, keep);
    observeReveals(root);
  }

  global.MineMotion = {
    swingCompass: swingCompass,
    afterRender: afterRender
  };
}(window));
