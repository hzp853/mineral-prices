/* 矿产品价格中枢 · 地质科技动效总控 v3.6
 * 负责：3D 矿物晶面微倾与光学折射光斑（rAF 合帧）、滑动游标卡尺（Vernier Slider）、
 *       地质档案章节滚动联动（Scroll Spy）、锚点定位黄铜脉动、规模三阶标尺生长、
 *       IntersectionObserver 滚动露头、XRF 化验读数滚数定格、物理阻尼罗盘摆动。
 */
(function (global) {
  'use strict';

  var bound = false;
  var revealObs = null;
  var spyObs = null;
  var resizeTimer = null;
  var spySuppressUntil = 0;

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
    var rafPending = false;
    var lastEv = null;
    var sel = '.var-card,.heat-tile,.watch-mini,.strata-layer,.tray-cell,.atlas-card,.geo-type-card,.geo-belt-item,.geo-side-digest';

    function resetTilt(el) {
      if (!el) return;
      el.style.transform = '';
    }

    function applyMove() {
      rafPending = false;
      var ev = lastEv;
      if (!ev) return;
      var target = ev.target && ev.target.closest ? ev.target.closest(sel) : null;

      if (lastTiltEl && lastTiltEl !== target) {
        resetTilt(lastTiltEl);
        lastTiltEl = null;
      }
      if (!target) return;

      var r = target.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var rx = ev.clientX - r.left;
      var ry = ev.clientY - r.top;

      /* 光标矿物晶面折射高光坐标 */
      target.style.setProperty('--mx', rx.toFixed(1) + 'px');
      target.style.setProperty('--my', ry.toFixed(1) + 'px');

      /* 标本卡 / 热力卡 / 矿种档案卡 轻度 3D 晶面微倾（±2.0deg，丝滑克制） */
      if (
        target.classList.contains('var-card') ||
        target.classList.contains('heat-tile') ||
        target.classList.contains('tray-cell') ||
        target.classList.contains('atlas-card')
      ) {
        var nx = (rx / r.width) - 0.5;
        var ny = (ry / r.height) - 0.5;
        var rotY = (nx * 4.0).toFixed(2);
        var rotX = (-ny * 4.0).toFixed(2);
        target.style.transform = 'perspective(900px) translateY(-2px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg)';
        lastTiltEl = target;
      }
    }

    document.addEventListener('mousemove', function (ev) {
      lastEv = ev;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(applyMove);
      }
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      lastEv = null;
      resetTilt(lastTiltEl);
      lastTiltEl = null;
    });

    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { syncVernier(document); }, 80);
    }, { passive: true });
  }

  /* 滑动游标卡尺：为带 [data-vernier] 的分段切换栏驱动 GPU 滑块 */
  function syncVernier(root, instant) {
    var scope = root || document;
    var bars = [];
    if (scope.matches && scope.matches('[data-vernier]')) bars.push(scope);
    scope.querySelectorAll('[data-vernier]').forEach(function (b) { bars.push(b); });

    bars.forEach(function (bar) {
      var slider = bar.querySelector(':scope > .vernier-slider');
      if (!slider) {
        slider = document.createElement('span');
        slider.className = 'vernier-slider';
        slider.setAttribute('aria-hidden', 'true');
        bar.insertBefore(slider, bar.firstChild);
        bar.dataset.vernierReady = '0';
      }
      var active = bar.querySelector('.active');
      if (!active) {
        slider.style.opacity = '0';
        return;
      }
      var x = active.offsetLeft;
      var w = active.offsetWidth;
      if (!w) return;

      var firstInit = bar.dataset.vernierReady !== '1' || instant || reducedMotion();
      if (firstInit) {
        slider.style.transition = 'none';
        slider.style.width = w + 'px';
        slider.style.transform = 'translate3d(' + x + 'px, 0, 0)';
        slider.style.opacity = '1';
        void slider.offsetWidth;
        slider.style.transition = '';
        bar.dataset.vernierReady = '1';
      } else {
        slider.style.opacity = '1';
        slider.style.width = w + 'px';
        slider.style.transform = 'translate3d(' + x + 'px, 0, 0)';
      }
    });
  }

  function destroyScrollSpy() {
    if (spyObs) {
      spyObs.disconnect();
      spyObs = null;
    }
  }

  /* 地质档案页内章节滚动联动：自动高亮锚点并驱动游标滑行 */
  function bindGeoScrollSpy(root) {
    destroyScrollSpy();
    var scope = root || document;
    var bar = scope.querySelector('.geo-anchor-bar');
    if (!bar) return;
    var sections = scope.querySelectorAll('[data-geo-sec]');
    if (!sections.length || !('IntersectionObserver' in window)) return;

    var ratioMap = {};
    spyObs = new IntersectionObserver(function (entries) {
      if (Date.now() < spySuppressUntil) return;
      entries.forEach(function (entry) {
        var key = entry.target.getAttribute('data-geo-sec');
        ratioMap[key] = entry.isIntersecting ? entry.intersectionRatio : 0;
      });
      var bestKey = null, bestScore = 0;
      sections.forEach(function (sec) {
        var k = sec.getAttribute('data-geo-sec');
        var sc = ratioMap[k] || 0;
        if (sc > bestScore) { bestScore = sc; bestKey = k; }
      });
      if (!bestKey) return;
      var curActive = bar.querySelector('.geo-anchor-btn.active');
      var targetBtn = bar.querySelector('.geo-anchor-btn[data-v="' + bestKey + '"]');
      if (targetBtn && targetBtn !== curActive) {
        bar.querySelectorAll('.geo-anchor-btn').forEach(function (b) { b.classList.remove('active'); });
        targetBtn.classList.add('active');
        syncVernier(bar);
      }
    }, {
      rootMargin: '-120px 0px -48% 0px',
      threshold: [0, 0.15, 0.35, 0.65, 1]
    });

    sections.forEach(function (sec) { spyObs.observe(sec); });
  }

  /* 锚点点击后给目标章节施加黄铜脉动描边 */
  function pulseTarget(el, anchorKey) {
    if (!el) return;
    spySuppressUntil = Date.now() + 720;
    if (anchorKey) {
      var bar = document.querySelector('.geo-anchor-bar');
      if (bar) {
        bar.querySelectorAll('.geo-anchor-btn').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-v') === anchorKey);
        });
        syncVernier(bar);
      }
    }
    if (reducedMotion()) return;
    el.classList.remove('geo-target-pulse');
    void el.offsetWidth;
    el.classList.add('geo-target-pulse');
    setTimeout(function () { el.classList.remove('geo-target-pulse'); }, 900);
  }

  function animateScaleTiers(root) {
    var scope = root || document;
    var fills = scope.querySelectorAll('.geo-scale-fill[data-w]');
    if (!fills.length) return;
    fills.forEach(function (f) {
      var target = f.getAttribute('data-w') + '%';
      if (reducedMotion()) {
        f.style.transform = 'scaleX(' + (parseFloat(f.getAttribute('data-w')) / 100) + ')';
        f.style.width = '100%';
      } else {
        f.style.width = target;
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { f.classList.add('is-grown'); });
        });
      }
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
    }, { rootMargin: '0px 0px -28px 0px', threshold: 0.04 });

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
    animateScaleTiers(root);
    observeReveals(root);
    /* 等字体与布局稳定一帧后定位所有游标卡尺 */
    requestAnimationFrame(function () {
      syncVernier(root, true);
      bindGeoScrollSpy(root);
    });
  }

  global.MineMotion = {
    swingCompass: swingCompass,
    afterRender: afterRender,
    syncVernier: syncVernier,
    pulseTarget: pulseTarget,
    destroyScrollSpy: destroyScrollSpy
  };
}(window));
