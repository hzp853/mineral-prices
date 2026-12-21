/* 矿产品价格中枢 · Canvas 2D 实时地形等高线与 LiDAR 激光扫测引擎
 * 零外部依赖，支持昼夜双模式自动配色、鼠标阻尼高程测绘准星、
 * 后台标签页自动休眠、DPR <= 2 性能限幅及 prefers-reduced-motion 静帧降级。
 */
(function (global) {
  'use strict';

  var activeInstances = [];

  function cssVar(name, fallback) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name);
      return (v || '').trim() || fallback;
    } catch (e) { return fallback; }
  }

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* 连续平滑地质褶皱高程函数 H(x, y, t) */
  function elevation(nx, ny, t) {
    var v = 0;
    v += Math.sin(nx * 3.1 + ny * 1.4 + t * 0.22) * 0.42;
    v += Math.cos(nx * 1.9 - ny * 2.8 - t * 0.16) * 0.34;
    v += Math.sin((nx * 4.8 + ny * 3.7) * 0.85 + t * 0.11) * 0.18;
    v += Math.cos(Math.hypot(nx - 0.78, ny - 0.36) * 6.5 - t * 0.12) * 0.28;
    return v;
  }

  function TerrainField(canvas, opts) {
    this.canvas = canvas;
    this.host = canvas.parentElement;
    this.opts = Object.assign({ density: 1, showReticle: true }, opts || {});
    this.ctx = canvas.getContext('2d');
    this.raf = null;
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.t0 = performance.now();
    this.mouse = { active: false, tx: 0.72, ty: 0.38, x: 0.72, y: 0.38 };
    this.destroyed = false;

    var self = this;
    this._onResize = function () { self.resize(); if (reducedMotion()) self.renderFrame(0); };
    this._onMove = function (ev) {
      if (!self.host) return;
      var r = self.host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      self.mouse.active = true;
      self.mouse.tx = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
      self.mouse.ty = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
    };
    this._onLeave = function () { self.mouse.active = false; };

    window.addEventListener('resize', this._onResize);
    if (this.host && this.opts.showReticle && (!window.matchMedia || window.matchMedia('(hover: hover)').matches)) {
      this.host.addEventListener('mousemove', this._onMove, { passive: true });
      this.host.addEventListener('mouseleave', this._onLeave, { passive: true });
    }

    this.resize();
    if (reducedMotion()) {
      this.renderFrame(0);
    } else {
      this.start();
    }
  }

  TerrainField.prototype.resize = function () {
    if (!this.host || !this.canvas) return;
    var r = this.host.getBoundingClientRect();
    var w = Math.max(260, Math.round(r.width || 900));
    var h = Math.max(120, Math.round(r.height || 260));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  };

  TerrainField.prototype.start = function () {
    if (this.destroyed || this.raf) return;
    var self = this;
    var lastDraw = 0;
    function tick(now) {
      if (self.destroyed) return;
      self.raf = requestAnimationFrame(tick);
      if (document.visibilityState === 'hidden') return;
      if (!document.body.contains(self.canvas)) { self.destroy(); return; }
      /* 稳态 36fps 节流：视觉如丝般顺滑且极低功耗 */
      if (now - lastDraw < 27) return;
      lastDraw = now;
      self.renderFrame((now - self.t0) * 0.001);
    }
    this.raf = requestAnimationFrame(tick);
  };

  TerrainField.prototype.renderFrame = function (sec) {
    var ctx = this.ctx;
    if (!ctx || !this.w || !this.h) return;

    var w = this.w, h = this.h, dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    /* 阻尼鼠标插值 */
    this.mouse.x += (this.mouse.tx - this.mouse.x) * 0.1;
    this.mouse.y += (this.mouse.ty - this.mouse.y) * 0.1;

    var dark = isDark();
    var lineBase = dark ? '156,153,145' : '90,87,80';
    var stratumRgb = dark ? '196,163,102' : '158,125,65';
    var lidarRgb = dark ? '196,163,102' : '63,98,120';

    /* LiDAR 周期扫描波位置（每 6.8 秒横扫一次矿区视口） */
    var cycle = (sec % 6.8) / 6.8;
    var scanActive = !reducedMotion() && cycle < 0.62;
    var scanX = (cycle / 0.62) * (w + 180) - 90;

    /* 1. 淡淡的地质经纬控制网（仅 5×3 十字交点） */
    ctx.strokeStyle = 'rgba(' + lineBase + ',' + (dark ? 0.14 : 0.11) + ')';
    ctx.lineWidth = 1;
    var gxStep = Math.max(120, Math.round(w / 6));
    var gyStep = Math.max(84, Math.round(h / 3));
    for (var gx = gxStep * 0.5; gx < w; gx += gxStep) {
      for (var gy = gyStep * 0.5; gy < h; gy += gyStep) {
        var nearScan = scanActive ? Math.max(0, 1 - Math.abs(gx - scanX) / 85) : 0;
        if (nearScan > 0.05) {
          ctx.strokeStyle = 'rgba(' + lidarRgb + ',' + (0.22 + nearScan * 0.45).toFixed(2) + ')';
        } else {
          ctx.strokeStyle = 'rgba(' + lineBase + ',' + (dark ? 0.16 : 0.12) + ')';
        }
        ctx.beginPath();
        ctx.moveTo(gx - 4, gy); ctx.lineTo(gx + 4, gy);
        ctx.moveTo(gx, gy - 4); ctx.lineTo(gx, gy + 4);
        ctx.stroke();
      }
    }

    /* 2. 程序化多层地质等高线（水平扫描步进 + 鼠标微视差） */
    var rows = Math.round(8 * this.opts.density);
    var cols = Math.min(54, Math.max(26, Math.round(w / 24)));
    var pxOff = this.mouse.active ? (this.mouse.x - 0.5) * 0.12 : 0;
    var pyOff = this.mouse.active ? (this.mouse.y - 0.5) * 0.08 : 0;

    for (var r = 0; r < rows; r++) {
      var baseNormY = (r + 0.5) / rows;
      var isIndex = (r % 3 === 1); /* 每 3 条加粗 1 条“计曲线”（古铜色） */
      ctx.beginPath();
      for (var c = 0; c <= cols; c++) {
        var nx = c / cols;
        var e = elevation(nx + pxOff, baseNormY + pyOff, sec);
        var x = nx * w;
        var y = baseNormY * h + e * (h * 0.13);
        if (c === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineWidth = isIndex ? 1.25 : 0.85;
      ctx.strokeStyle = isIndex
        ? 'rgba(' + stratumRgb + ',' + (dark ? 0.22 : 0.17) + ')'
        : 'rgba(' + lineBase + ',' + (dark ? 0.15 : 0.11) + ')';
      ctx.stroke();

      /* 若 LiDAR 光束正经过该层，叠加局部高亮测绘弧段与高程点 */
      if (scanActive) {
        var cStart = Math.max(0, Math.floor(((scanX - 75) / w) * cols));
        var cEnd = Math.min(cols, Math.ceil(((scanX + 45) / w) * cols));
        if (cEnd > cStart) {
          ctx.beginPath();
          for (var sc = cStart; sc <= cEnd; sc++) {
            var snx = sc / cols;
            var se = elevation(snx + pxOff, baseNormY + pyOff, sec);
            var sx = snx * w;
            var sy = baseNormY * h + se * (h * 0.13);
            if (sc === cStart) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          }
          ctx.lineWidth = isIndex ? 1.7 : 1.2;
          ctx.strokeStyle = 'rgba(' + lidarRgb + ',' + (dark ? 0.42 : 0.28) + ')';
          ctx.stroke();

          if (isIndex) {
            var midX = Math.max(12, Math.min(w - 12, scanX));
            var midNx = midX / w;
            var midY = baseNormY * h + elevation(midNx + pxOff, baseNormY + pyOff, sec) * (h * 0.13);
            ctx.fillStyle = 'rgba(' + lidarRgb + ',' + (dark ? 0.72 : 0.5) + ')';
            ctx.beginPath();
            ctx.arc(midX, midY, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    /* 3. LiDAR 扫描激光前沿光幕（极柔和梯度，不刺眼） */
    if (scanActive) {
      var grad = ctx.createLinearGradient(scanX - 90, 0, scanX + 6, 0);
      grad.addColorStop(0, 'rgba(' + lidarRgb + ',0)');
      grad.addColorStop(0.86, 'rgba(' + lidarRgb + ',' + (dark ? 0.09 : 0.055) + ')');
      grad.addColorStop(1, 'rgba(' + lidarRgb + ',' + (dark ? 0.28 : 0.16) + ')');
      ctx.fillStyle = grad;
      ctx.fillRect(scanX - 90, 0, 96, h);
    }

    /* 4. 鼠标高程测绘准星（仅桌面悬停时轻轻浮现） */
    if (this.opts.showReticle && this.mouse.active && !reducedMotion()) {
      var mx = this.mouse.x * w;
      var my = this.mouse.y * h;
      var elVal = Math.round(1240 + elevation(this.mouse.x, this.mouse.y, sec) * 420);
      ctx.save();
      ctx.strokeStyle = 'rgba(' + lidarRgb + ',' + (dark ? 0.42 : 0.28) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.moveTo(mx - 18, my); ctx.lineTo(mx - 7, my);
      ctx.moveTo(mx + 7, my); ctx.lineTo(mx + 18, my);
      ctx.moveTo(mx, my - 18); ctx.lineTo(mx, my - 7);
      ctx.moveTo(mx, my + 7); ctx.lineTo(mx, my + 18);
      ctx.stroke();

      ctx.font = '600 10px ui-monospace, Consolas, monospace';
      ctx.fillStyle = 'rgba(' + stratumRgb + ',' + (dark ? 0.85 : 0.72) + ')';
      var lbl = 'EL +' + elVal + 'm';
      var lx = mx + 18 > w - 76 ? mx - 74 : mx + 16;
      var ly = my - 10 < 14 ? my + 18 : my - 8;
      ctx.fillText(lbl, lx, ly);
      ctx.restore();
    }
  };

  TerrainField.prototype.destroy = function () {
    this.destroyed = true;
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
    window.removeEventListener('resize', this._onResize);
    if (this.host) {
      this.host.removeEventListener('mousemove', this._onMove);
      this.host.removeEventListener('mouseleave', this._onLeave);
    }
  };

  function destroyAll() {
    while (activeInstances.length) {
      activeInstances.pop().destroy();
    }
  }

  function mountAll(root) {
    destroyAll();
    var scope = root || document;
    scope.querySelectorAll('canvas[data-terrain]').forEach(function (cv) {
      var mode = cv.getAttribute('data-terrain') || 'hero';
      var inst = new TerrainField(cv, {
        density: mode === 'detail' ? 0.75 : (mode === 'geo-header' ? 0.68 : 1),
        showReticle: mode === 'hero' || mode === 'geo-header'
      });
      activeInstances.push(inst);
    });
  }

  global.MineTerrain = {
    mountAll: mountAll,
    destroyAll: destroyAll
  };
}(window));
