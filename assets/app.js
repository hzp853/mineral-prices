/* 矿产品价格中枢 · 应用逻辑 v2.1
 * 两阶段加载（FAST_FILES 秒开首屏 + series.json 后台/按需加载 + bundle.js 离线回退）、
 * hash 路由、格式化、8 大页面增强、多周期统计、分页、自选、导出。
 */
(function () {
  'use strict';

  var DAY = 86400000;
  var FAST_FILES = ['meta', 'categories', 'varieties', 'sources', 'catalog'];
  var ALL_FILES = ['meta', 'categories', 'varieties', 'sources', 'series', 'catalog'];
  var LS_WATCH = 'mine.watchlist.v1';
  var LS_THEME = 'mine.theme';
  var PAGE_SIZE = 30;

  /* 交易日历连续数据源（周末与法定休市不画缺口断线） */
  var TRADING_CAL_SOURCES = { shfe: true, sge: true, sina: true, westmetall: true };

  /* 内外盘直接对应映射 */
  var PAIR_MAP = {
    cu: 'lme-cu', 'lme-cu': 'cu',
    al: 'lme-al', 'lme-al': 'al',
    pb: 'lme-pb', 'lme-pb': 'pb',
    zn: 'lme-zn', 'lme-zn': 'zn',
    ni: 'lme-ni', 'lme-ni': 'ni',
    sn: 'lme-sn', 'lme-sn': 'sn'
  };

  var D = { meta: null, categories: [], varieties: [], sources: [], series: null, catalog: [], stocks: null };
  var MAP = { category: {}, variety: {}, source: {}, series: {}, cat: {} };

  var state = {
    range: '365',
    homeSort: 'chg-desc',
    homeCat: 'all',
    homeQuery: '',
    catSort: 'chg-desc',
    rankTab: 'up',
    rankPeriod: 'latest',
    rankCat: 'all',
    cmpIds: ['cu', 'al', 'iron-ore'],
    cmpRange: '365',
    cmpAlign: true,
    specsCat: 'all',
    specsSource: 'all',
    specsQuery: '',
    ma: [],
    markExtremes: true,
    histPage: 1,
    histAll: false,
    histFilter: '',
    intraday: null
  };

  var chartObj = null;
  var ivChart = null;
  var pendingChart = null;
  var keepScrollFlag = false;
  var curRoute = null;
  var seriesPromise = null;
  var bundlePromise = null;
  var searchIdx = -1;

  /* ---------------------------------------------------------------- 工具 */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function group(v, dec) {
    var s = Number(v).toFixed(dec);
    var neg = s.charAt(0) === '-';
    if (neg) s = s.slice(1);
    var p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + p.join('.');
  }

  function decFor(v, unit) {
    if (v == null || !isFinite(v)) return 0;
    if (String(unit || '').indexOf('/克') >= 0) return 2;
    var s = String(Math.round(v * 100) / 100);
    var i = s.indexOf('.');
    return i < 0 ? 0 : Math.min(2, s.length - i - 1);
  }

  function fmtNum(v, unit) {
    if (v == null || !isFinite(v)) return '—';
    return group(v, decFor(v, unit));
  }

  function fmtPct(v) {
    if (v == null || !isFinite(v)) return '—';
    var a = Math.abs(v);
    if (a < 0.005) return '0.00%';
    return (v > 0 ? '+' : '-') + a.toFixed(2) + '%';
  }

  function fmtSigned(v, unit) {
    if (v == null || !isFinite(v)) return '—';
    var d = decFor(v, unit);
    if (Math.abs(v) < 0.5 * Math.pow(10, -d)) return '0';
    return (v > 0 ? '+' : '-') + group(Math.abs(v), d);
  }

  function trendCls(v) {
    if (v == null || !isFinite(v) || Math.abs(v) < 1e-9) return 'flat';
    return v > 0 ? 'up' : 'down';
  }

  function pillCls(v) {
    if (v == null || !isFinite(v) || Math.abs(v) < 1e-9) return 'pill-flat';
    return v > 0 ? 'pill-up' : 'pill-down';
  }

  function arrow(v) {
    if (v == null || !isFinite(v) || Math.abs(v) < 1e-9) return '';
    return v > 0 ? '▲' : '▼';
  }

  function fmtDateFull(t) {
    var d = new Date(t);
    function p2(n) { return n < 10 ? '0' + n : String(n); }
    return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate());
  }

  var SRC_SHORT = {
    shfe: '上期所', dce: '大商所', gfex: '广期所', sge: '上金所',
    sina: '新浪期货', cnmn: '有色网', kekuang: '科矿网',
    westmetall: 'LME·WM', '100ppi': '生意社',
    smm: 'SMM', baiinfo: '百川盈孚', kq81: '矿权资源网', manual: '内部录入'
  };

  function srcShort(id) {
    if (SRC_SHORT[id]) return SRC_SHORT[id];
    return (MAP.source[id] && MAP.source[id].name) || id || '—';
  }

  var FREQ_NAME = { daily: '日频', weekly: '周频', monthly: '月频', irregular: '不定期', manual: '不定期' };
  function freqName(f) { return FREQ_NAME[f] || f || '—'; }

  var TYPE_NAME = { exchange: '交易所 / 官方', agency: '商业机构', media: '行业媒体 / 报价网', manual: '内部录入' };
  function typeName(t) { return TYPE_NAME[t] || t || '—'; }

  var FRESH_NAME = { normal: '正常', stale: '滞后', stopped: '停报' };

  function isTradingCalendar(sourceId) {
    return !!TRADING_CAL_SOURCES[sourceId];
  }

  function trustBadge(e) {
    if (!e) return '';
    var t = String(e.trust || 'D').toUpperCase();
    return '<span class="badge badge-' + t.toLowerCase() + '" title="数据可信度 ' + t + '">' +
      esc(t + ' · ' + srcShort(e.sourceId)) + '</span>';
  }

  function freshBadge(f) {
    var k = FRESH_NAME[f] ? f : 'normal';
    return '<span class="fresh fresh-' + k + '" title="数据新鲜度">' + FRESH_NAME[k] + '</span>';
  }

  function demoTag(e) {
    if (!e || e.demo !== true) return '';
    return '<span class="badge badge-demo" title="演示数据，非真实行情">示例</span>';
  }

  function starBtn(id, on) {
    return '<button class="star-btn' + (on ? ' on' : '') + '" data-act="star" data-id="' + esc(id) + '" ' +
      'title="' + (on ? '从自选移除' : '加入自选') + '" aria-label="' + (on ? '取消自选' : '加入自选') + '">' +
      (on ? '★' : '☆') + '</button>';
  }

  function trendColor(pct) {
    if (pct > 0) return MineChart.css('--up');
    if (pct < 0) return MineChart.css('--down');
    return MineChart.css('--accent');
  }

  /* ------------------------------------------------------------ 本地存储 */

  function getWatch() {
    try {
      var a = JSON.parse(localStorage.getItem(LS_WATCH) || '[]');
      return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string'; }) : [];
    } catch (e) { return []; }
  }

  function setWatch(arr) {
    try { localStorage.setItem(LS_WATCH, JSON.stringify(arr)); } catch (e) {}
  }

  function isWatched(id) { return getWatch().indexOf(id) >= 0; }

  function toggleWatch(id) {
    var a = getWatch();
    var i = a.indexOf(id);
    if (i >= 0) a.splice(i, 1); else a.push(id);
    setWatch(a);
    return i < 0;
  }

  /* -------------------------------------------------------------- 数据层 */

  function loadBundle() {
    if (bundlePromise) return bundlePromise;
    bundlePromise = new Promise(function (resolve, reject) {
      function use() {
        var b = window.__MINE_BUNDLE__;
        if (!b) { reject(new Error('数据文件缺失')); return; }
        ALL_FILES.forEach(function (f) { if (b[f]) D[f] = b[f]; });
        if (b.stocks && !D.stocks) D.stocks = b.stocks;
        if (b.intradayIndex && !intradayIndex) intradayIndex = b.intradayIndex;
        resolve();
      }
      if (window.__MINE_BUNDLE__) { use(); return; }
      var s = document.createElement('script');
      s.src = 'data/bundle.js';
      s.onload = use;
      s.onerror = function () { reject(new Error('无法加载 data/bundle.js')); };
      document.head.appendChild(s);
    });
    return bundlePromise;
  }

  function loadFastData() {
    return Promise.all(FAST_FILES.map(function (f) {
      return fetch('data/' + f + '.json', { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error(f + '.json ' + r.status);
        return r.json();
      });
    })).then(function (arr) {
      FAST_FILES.forEach(function (f, i) { D[f] = arr[i]; });
    }).catch(function () {
      return loadBundle();
    });
  }

  function ensureSeries() {
    if (Array.isArray(D.series)) return Promise.resolve(D.series);
    if (seriesPromise) return seriesPromise;
    seriesPromise = fetch('data/series.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('series.json ' + r.status);
      return r.json();
    }).then(function (arr) {
      D.series = arr;
      buildSeriesMap();
      return arr;
    }).catch(function () {
      return loadBundle().then(function () {
        buildSeriesMap();
        return D.series;
      });
    });
    return seriesPromise;
  }

  function loadStocks() {
    if (D.stocks) return Promise.resolve(D.stocks);
    return fetch('data/stocks.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('stocks ' + r.status);
      return r.json();
    }).then(function (j) {
      D.stocks = j;
    }).catch(function () {
      if (window.__MINE_BUNDLE__ && window.__MINE_BUNDLE__.stocks) {
        D.stocks = window.__MINE_BUNDLE__.stocks;
      }
    });
  }

  function loadIntradayIndex() {
    if (intradayIndex) return Promise.resolve(intradayIndex);
    return fetch('data/intraday/index.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('no intraday index');
      return r.json();
    }).then(function (j) {
      intradayIndex = j;
    }).catch(function () {
      if (window.__MINE_BUNDLE__ && window.__MINE_BUNDLE__.intradayIndex) {
        intradayIndex = window.__MINE_BUNDLE__.intradayIndex;
      } else {
        intradayIndex = null;
      }
    });
  }

  function buildSeriesMap() {
    MAP.series = {};
    if (Array.isArray(D.series)) {
      D.series.forEach(function (s) { MAP.series[s.id] = s; });
    }
  }

  function buildMaps() {
    MAP.category = {};
    MAP.variety = {};
    MAP.source = {};
    MAP.cat = {};
    D.categories.forEach(function (c) { MAP.category[c.id] = c; });
    D.varieties.forEach(function (v) { MAP.variety[v.id] = v; });
    D.sources.forEach(function (s) { MAP.source[s.id] = s; });
    D.catalog.forEach(function (e) { MAP.cat[e.seriesId] = e; });
    buildSeriesMap();
  }

  /* -------------------------------------------------------------- 股票 & 分时 */

  function companiesOf(vid) {
    if (!D.stocks || !D.stocks.companies) return [];
    return D.stocks.companies.filter(function (c) {
      return c.varieties && c.varieties.indexOf(vid) >= 0;
    });
  }

  function mktLabel(c) { return c.market === 'HK' ? '港股' : 'A股'; }

  function stocksCard(v) {
    var list = companiesOf(v.id);
    if (!list.length) return '';
    var stamp = D.stocks.generatedAt ? D.stocks.generatedAt.replace('T', ' ').slice(0, 16) : '—';
    var rows = list.map(function (c) {
      var cls = trendCls(c.changePct);
      var others = (c.varieties || []).filter(function (oid) { return oid !== v.id && MAP.variety[oid]; }).slice(0, 4);
      var tags = others.length ? '<div class="rel-tags">' + others.map(function (oid) {
        return '<a class="rel-tag" href="#/variety/' + esc(oid) + '">' + esc(MAP.variety[oid].name) + '</a>';
      }).join('') + '</div>' : '';
      return '<tr>' +
        '<td data-label="公司"><div>' + esc(c.name) +
        ' <span class="muted" style="font-size:11px">' + mktLabel(c) + '</span></div>' + tags + '</td>' +
        '<td data-label="代码" class="muted mono">' + esc(c.code.replace(/^(sh|sz|hk)/, '')) + '</td>' +
        '<td data-label="最新价">' + fmtNum(c.price, '') +
          ' <span class="price-unit">' + (c.currency === 'HKD' ? '港元' : '元') + '</span></td>' +
        '<td data-label="涨跌" class="' + cls + '">' + (c.change == null ? '—' : fmtSigned(c.change, '')) + '</td>' +
        '<td data-label="涨跌幅" class="' + cls + '"><span class="' + pillCls(c.changePct) + '">' +
          (c.changePct == null ? '—' : (arrow(c.changePct) ? arrow(c.changePct) + ' ' : '') + fmtPct(c.changePct)) + '</span></td>' +
        '</tr>';
    }).join('');
    return '<div class="card" style="overflow:hidden">' +
      '<div class="toolbar" style="padding:14px 14px 0;margin-bottom:10px">' +
      '<strong style="font-size:13px">相关上市公司</strong>' +
      '<span class="gap-note">共 ' + list.length + ' 家 · 行情 ' + esc(stamp) + '</span>' +
      '<span class="spacer"></span>' +
      '<span class="gap-note">股价来自新浪财经，与矿价不同源、不同口径</span>' +
      '</div>' +
      '<div class="table-wrap"><table class="data stack"><thead><tr>' +
      '<th>公司</th><th>代码</th><th>最新价</th><th>涨跌</th><th>涨跌幅</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  var intradayIndex = null;
  var intradayCache = {};
  var intradayLive = {};
  var intradayTimer = null;

  function parseSinaMinute(rows) {
    var arr = [];
    var tradeDate = null, prevClose = null;
    for (var i = 0; i < rows.length; i++) {
      var c = rows[i];
      if (!c || c.length < 2) continue;
      var hm = String(c[0]);
      if (!/^\d{1,2}:\d{2}$/.test(hm)) continue;
      var v = parseFloat(c[1]);
      if (!isFinite(v) || v <= 0) continue;
      if (c.length >= 7 && !tradeDate) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(c[6]))) tradeDate = String(c[6]);
        var pc = parseFloat(c[5]);
        if (isFinite(pc) && pc > 0) prevClose = pc;
      }
      arr.push([hm, v]);
    }
    if (!tradeDate || !arr.length) return null;
    var base = new Date(tradeDate + 'T00:00:00Z').getTime();
    var pts = arr.map(function (p) {
      var t = p[0] >= '20:00' ? base - 86400000 : base;
      return [fmtDateFull(t) + ' ' + p[0], p[1]];
    });
    return { points: pts, prevClose: prevClose, tradeDate: tradeDate };
  }

  function fetchLiveMinute(sid, cb) {
    var meta = intradayIndex && intradayIndex.series && intradayIndex.series[sid];
    if (!meta || !meta.symbol) { cb(new Error('没有该品种的分时映射')); return; }
    var name = '__mine_mp_' + Math.floor(Math.random() * 1e9);
    var script = document.createElement('script');
    var done = false;
    function cleanup() {
      try { delete window[name]; } catch (e) { window[name] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    }
    window[name] = null;
    script.onload = function () {
      if (done) return;
      done = true;
      var rows = window[name];
      var parsed = null;
      try { parsed = (rows && rows.length) ? parseSinaMinute(rows) : null; } catch (e) { parsed = null; }
      cleanup();
      if (!parsed) cb(new Error('返回数据为空'));
      else cb(null, parsed);
    };
    script.onerror = function () { if (!done) { done = true; cleanup(); cb(new Error('网络错误')); } };
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://stock2.finance.sina.com.cn/futures/api/jsonp.php/var%20' + name +
      '=/InnerFuturesNewService.getMinLine?symbol=' + encodeURIComponent(meta.symbol) + '&_=' + Date.now();
    document.head.appendChild(script);
    setTimeout(function () { if (!done) { done = true; cleanup(); cb(new Error('超时')); } }, 12000);
  }

  function loadIntradayFile(sid) {
    if (intradayCache[sid]) return Promise.resolve(intradayCache[sid]);
    var meta = intradayIndex && intradayIndex.series && intradayIndex.series[sid];
    if (!meta) return Promise.reject(new Error('该序列没有分时数据'));
    return fetch('data/intraday/' + meta.file, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('分时文件 ' + r.status);
      return r.json();
    }).then(function (j) {
      intradayCache[sid] = j;
      return j;
    }).catch(function () {
      /* file:// 本地打开无法 fetch 分时子文件时，直连新浪 JSONP 实时拉取 */
      return new Promise(function (resolve, reject) {
        fetchLiveMinute(sid, function (err, data) {
          if (err || !data) { reject(err || new Error('分时加载失败')); return; }
          data.unit = meta.unit || '';
          data.name = meta.name || '';
          intradayCache[sid] = data;
          intradayLive[sid] = data;
          resolve(data);
        });
      });
    });
  }

  /* -------------------------------------------------------------- 路由 */

  function parseHash() {
    var raw = location.hash.replace(/^#/, '');
    if (!raw) raw = '/';
    var q = {};
    var qi = raw.indexOf('?');
    if (qi >= 0) {
      var qs = raw.slice(qi + 1);
      raw = raw.slice(0, qi);
      qs.split('&').forEach(function (kv) {
        if (!kv) return;
        var i = kv.indexOf('=');
        var k = i < 0 ? kv : kv.slice(0, i);
        var val = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1));
        q[k] = val;
      });
    }
    var parts = raw.split('/').filter(function (p) { return p !== ''; });
    return { name: parts[0] || 'home', arg: parts[1] || null, query: q };
  }

  function applyRouteQuery(loc) {
    if (loc.name === 'compare' && loc.query) {
      if (loc.query.ids) {
        var arr = loc.query.ids.split(',').filter(function (id) { return !!MAP.variety[id]; }).slice(0, 6);
        if (arr.length) state.cmpIds = arr;
      }
      if (loc.query.r && ['30', '90', '365', 'all'].indexOf(loc.query.r) >= 0) {
        state.cmpRange = loc.query.r;
      }
      if (loc.query.align === '0' || loc.query.align === '1') {
        state.cmpAlign = loc.query.align === '1';
      }
    }
  }

  function cleanupChartsAndTimers(loc) {
    if (chartObj) { chartObj.destroy(); chartObj = null; }
    if (ivChart) { ivChart.destroy(); ivChart = null; }
    if (intradayTimer) { clearInterval(intradayTimer); intradayTimer = null; }
    pendingChart = null;
    if (loc.name !== 'variety') {
      state.intraday = null;
    } else if (curRoute && (curRoute.name !== 'variety' || curRoute.arg !== loc.arg)) {
      state.intraday = null;
      state.histPage = 1;
      state.histAll = false;
      state.histFilter = '';
    }
  }

  function needsSeries(name) {
    return name === 'variety' || name === 'compare' || name === 'specs';
  }

  function route(opts) {
    if (!D.meta) return;
    var keep = opts && opts.keepScroll;
    var y = window.scrollY;
    var loc = parseHash();

    cleanupChartsAndTimers(loc);
    curRoute = loc;
    applyRouteQuery(loc);
    setActiveNav(loc);
    document.title = pageTitle(loc);

    var view = document.getElementById('view');
    if (needsSeries(loc.name) && !Array.isArray(D.series)) {
      view.innerHTML = '<div class="card"><div class="empty" style="padding:60px 20px">正在加载历史序列数据…</div></div>';
      ensureSeries().then(function () {
        if (curRoute && curRoute.name === loc.name && curRoute.arg === loc.arg) {
          route({ keepScroll: keep });
        }
      }).catch(function (err) {
        view.innerHTML = '<div class="card"><div class="empty"><div class="big">!</div>历史数据加载失败<br>' +
          '<span class="gap-note">' + esc(err && err.message ? err.message : String(err)) + '</span></div></div>';
      });
      return;
    }

    var html;
    switch (loc.name) {
      case 'home': html = pageHome(); break;
      case 'category': html = pageCategory(loc.arg); break;
      case 'variety': html = pageVariety(loc.arg, loc.query); break;
      case 'compare': html = pageCompare(); break;
      case 'watchlist': html = pageWatchlist(); break;
      case 'ranking': html = pageRanking(); break;
      case 'specs': html = pageSpecs(); break;
      case 'about': html = pageAbout(); break;
      default: html = pageNotFound('页面不存在');
    }

    view.innerHTML = html;
    afterRender(loc);

    if (keep) window.scrollTo(0, y); else window.scrollTo(0, 0);
  }

  function navigate(hash, keep) {
    if (keep) keepScrollFlag = true;
    if (location.hash === hash) route({ keepScroll: keep });
    else location.hash = hash;
  }

  function routeKeep() { route({ keepScroll: true }); }

  function pageTitle(loc) {
    var base = (D.meta && D.meta.siteName) || '矿产品价格中枢';
    if (loc.name === 'variety' && MAP.variety[loc.arg]) return MAP.variety[loc.arg].name + ' · ' + base;
    if (loc.name === 'category' && MAP.category[loc.arg]) return MAP.category[loc.arg].name + ' · ' + base;
    var n = { home: '行情总览', compare: '多品种对比', watchlist: '我的自选', ranking: '涨跌榜', specs: '口径字典', about: '关于本站' }[loc.name];
    return n ? n + ' · ' + base : base;
  }

  function setActiveNav(loc) {
    var map = {
      home: 'home', category: 'home', variety: 'home',
      compare: 'compare', watchlist: 'watchlist', ranking: 'ranking',
      specs: 'specs', about: 'about'
    };
    var key = map[loc.name] || '';
    document.querySelectorAll('#nav a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-route') === key);
    });
    var nav = document.getElementById('nav');
    if (nav) nav.classList.remove('open');
  }

  /* ------------------------------------------------------------ 通用片段 */

  function crumb(items) {
    var h = '<div class="crumb">';
    items.forEach(function (it, i) {
      if (i) h += ' <span class="sep">/</span> ';
      h += it[1] ? '<a href="' + it[1] + '">' + esc(it[0]) + '</a>' : '<span>' + esc(it[0]) + '</span>';
    });
    return h + '</div>';
  }

  function ovItem(label, value) {
    return '<div class="ov-item"><span class="ov-label">' + esc(label) + '</span>' +
      '<span class="ov-value">' + value + '</span></div>';
  }

  function stat(label, valueHtml) {
    return '<div class="stat"><div class="stat-label">' + esc(label) + '</div>' +
      '<div class="stat-value">' + valueHtml + '</div></div>';
  }

  function rangeSeg(act, cur, items) {
    var opts = items || [['7', '7天'], ['30', '30天'], ['90', '90天'], ['365', '1年'], ['all', '全部']];
    return '<div class="seg">' + opts.map(function (o) {
      return '<button data-act="' + act + '" data-v="' + o[0] + '"' +
        (cur === o[0] ? ' class="active"' : '') + '>' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  function specShort(s) {
    var sp = s.spec || {};
    var parts = [];
    if (sp.grade) parts.push(sp.grade);
    if (sp.region) parts.push(sp.region);
    if (sp.currency && sp.currency !== 'CNY') parts.push(sp.currency);
    return parts.join(' · ') || s.label || s.id;
  }

  function filterRange(points, range) {
    if (!points || !points.length) return [];
    if (range === 'all') return points.slice();
    var days = parseInt(range, 10);
    if (!isFinite(days)) return points.slice();
    var last = MineChart.toTime(points[points.length - 1][0]);
    var from = last - days * DAY;
    return points.filter(function (p) { return MineChart.toTime(p[0]) >= from; });
  }

  function computeStats(pts, freq) {
    if (!pts || pts.length < 2) return null;
    var vs = pts.map(function (p) { return p[1]; });
    var hi = -Infinity, lo = Infinity, sum = 0;
    vs.forEach(function (v) { if (v > hi) hi = v; if (v < lo) lo = v; sum += v; });
    var first = vs[0], last = vs[vs.length - 1];
    var chgPct = first ? ((last - first) / first) * 100 : 0;

    var maxDrawdown = 0, peak = vs[0];
    for (var k = 1; k < vs.length; k++) {
      if (vs[k] > peak) peak = vs[k];
      if (peak > 0) {
        var dd = (vs[k] - peak) / peak * 100;
        if (dd < maxDrawdown) maxDrawdown = dd;
      }
    }

    var rets = [];
    for (var i = 1; i < vs.length; i++) if (vs[i - 1]) rets.push(vs[i] / vs[i - 1] - 1);
    var vol = null;
    if (rets.length > 2) {
      var m = rets.reduce(function (a, b) { return a + b; }, 0) / rets.length;
      var vsum = rets.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0);
      var sd = Math.sqrt(vsum / (rets.length - 1));
      var py = freq === 'weekly' ? 52 : freq === 'monthly' ? 12 : 252;
      vol = sd * Math.sqrt(py) * 100;
    }
    return { hi: hi, lo: lo, avg: sum / vs.length, chgPct: chgPct, maxDrawdown: maxDrawdown, vol: vol };
  }

  function varietySeriesCount(vid) {
    if (Array.isArray(D.series)) {
      return D.series.filter(function (s) { return s.varietyId === vid; }).length;
    }
    return D.catalog.filter(function (e) { return e.varietyId === vid; }).length;
  }

  function matchVarietyQuery(v, kw) {
    if (!kw) return true;
    var k = kw.toLowerCase();
    if (String(v.name).toLowerCase().indexOf(k) >= 0) return true;
    if (String(v.id).toLowerCase().indexOf(k) >= 0) return true;
    return (v.aliases || []).some(function (a) { return String(a).toLowerCase().indexOf(k) >= 0; });
  }

  function sortableTh(label, ascKey, descKey, curSort, actName) {
    var isAsc = curSort === ascKey;
    var isDesc = curSort === descKey;
    var active = isAsc || isDesc;
    var next = isDesc ? ascKey : descKey;
    var ind = isDesc ? '▼' : (isAsc ? '▲' : '⇅');
    return '<th class="sortable' + (active ? ' active' : '') + '" data-act="' + actName + '" data-v="' + next + '">' +
      esc(label) + '<span class="sort-ind">' + ind + '</span></th>';
  }

  /* -------------------------------------------------------------- 品种卡 */

  function varCard(v) {
    if (!v) return '';
    var e = MAP.cat[v.defaultSeriesId];
    if (!e) return '';
    var cls = trendCls(e.changePct);
    var nSer = varietySeriesCount(v.id);
    return '<a class="var-card" href="#/variety/' + esc(v.id) + '">' +
      '<div class="top"><span class="nm">' + esc(v.name) + '</span>' +
      '<span class="right">' + (nSer > 1 ? '<span class="tag">' + nSer + ' 口径</span>' : '') +
      trustBadge(e) + starBtn(v.id, isWatched(v.id)) + '</span></div>' +
      '<div class="price-line"><span class="price ' + cls + '">' + fmtNum(e.latest, e.unit) + '</span>' +
      '<span class="u">' + esc(e.unit) + '</span></div>' +
      '<div class="chg ' + cls + '">' + arrow(e.changePct) + ' ' + fmtSigned(e.change, e.unit) +
      '（' + fmtPct(e.changePct) + '）</div>' +
      '<div class="spark" data-spark="' + esc(e.seriesId) + '"></div>' +
      '<div class="foot"><span>' + esc(e.asOf) + '</span>' +
      (e.chg30d != null ? '<span class="' + trendCls(e.chg30d) + '" style="margin-left:auto">30日 ' + fmtPct(e.chg30d) + '</span>' : '<span style="margin-left:auto"></span>') +
      freshBadge(e.freshness) + '</div>' +
      '</a>';
  }

  function catCard(c) {
    var items = D.catalog.filter(function (e) { return e.category === c.id; });
    var vs = D.varieties.filter(function (v) { return v.category === c.id; });
    var u = items.filter(function (e) { return e.changePct > 0; }).length;
    var d = items.filter(function (e) { return e.changePct < 0; }).length;
    var movers = items.filter(function (e) { return e.changePct != null && isFinite(e.changePct); }).slice().sort(function (a, b) {
      return Math.abs(b.changePct) - Math.abs(a.changePct);
    }).slice(0, 2);

    var mv = movers.map(function (e) {
      return '<div class="row"><span>' + esc(e.varietyName) + '</span>' +
        '<span class="' + trendCls(e.changePct) + '">' + fmtPct(e.changePct) + '</span></div>';
    }).join('');

    return '<a class="cat-card" href="#/category/' + esc(c.id) + '">' +
      '<div class="cat-top"><span class="cat-icon">' + esc(c.icon || '•') + '</span>' +
      '<span class="cat-name">' + esc(c.name) + '</span></div>' +
      '<div class="cat-desc">' + esc(c.desc || '') + '</div>' +
      '<div class="cat-count"><b>' + vs.length + '</b> 个品种 · ' + items.length + ' 条序列</div>' +
      '<div class="ud"><span class="up">▲ ' + u + '</span><span class="down">▼ ' + d + '</span></div>' +
      '<div class="movers">' + (mv || '<div class="row"><span>暂无</span></div>') + '</div>' +
      '<div class="cat-enter">进入分类 →</div>' +
      '</a>';
  }

  function asideRank(title, list) {
    var body = list.map(function (e, i) {
      return '<a class="aside-row" href="#/variety/' + esc(e.varietyId) + '">' +
        '<span class="rank">' + (i + 1) + '</span>' +
        '<span class="nm">' + esc(e.varietyName) + '</span>' +
        '<span class="num ' + trendCls(e.changePct) + '">' + fmtPct(e.changePct) + '</span>' +
        '</a>';
    }).join('');
    if (!body) body = '<div class="aside-row"><span class="nm">暂无数据</span></div>';
    return '<div class="card aside-card"><div class="aside-head">' + esc(title) + '</div>' +
      '<div class="aside-body">' + body + '</div></div>';
  }

  function asideHealth() {
    var n = 0, s = 0, p = 0;
    var warns = [];
    D.catalog.forEach(function (e) {
      if (e.freshness === 'stopped') { p++; warns.push(e); }
      else if (e.freshness === 'stale') { s++; warns.push(e); }
      else n++;
    });
    var listHtml = warns.slice(0, 6).map(function (e) {
      return '<a class="aside-row" href="#/variety/' + esc(e.varietyId) + '">' +
        '<span class="nm">' + esc(e.varietyName) + '</span>' +
        '<span class="gap-note" style="margin-right:6px">' + esc(e.asOf) + '</span>' +
        freshBadge(e.freshness) + '</a>';
    }).join('');
    return '<div class="card aside-card"><div class="aside-head">数据新鲜度巡检</div>' +
      '<div class="health-row">' +
      '<span>正常 <b class="up" style="color:var(--accent)">' + n + '</b></span>' +
      '<span>滞后 <b style="color:var(--warn)">' + s + '</b></span>' +
      '<span>停报 <b style="color:var(--stale)">' + p + '</b></span>' +
      '</div>' +
      '<div class="aside-body">' + (listHtml || '<div class="aside-row"><span class="nm muted">全部序列更新正常</span></div>') + '</div></div>';
  }

  /* ---------------------------------------------------------------- 首页 */

  function pageHome() {
    var up = 0, down = 0, flat = 0;
    D.catalog.forEach(function (e) {
      if (e.changePct > 0) up++;
      else if (e.changePct < 0) down++;
      else flat++;
    });
    var watchIds = getWatch().filter(function (id) { return !!MAP.variety[id]; });

    var h = '';
    var demoCount = D.catalog.filter(function (e) { return e.demo === true; }).length;
    var realCount = D.catalog.length - demoCount;
    if (demoCount > 0) {
      if (realCount === 0) {
        h += '<div class="notice"><span>ⓘ</span><div><strong>示例数据：</strong>' +
          '当前价格为程序生成的演示数据，用于验证页面与流程，不代表真实行情。</div></div>';
      } else {
        h += '<div class="notice"><span>ⓘ</span><div><strong>部分示例数据：</strong>' +
          '真实行情 ' + realCount + ' 条；其余 ' + demoCount + ' 条为程序生成的演示数据，卡片上标有「示例」。</div></div>';
      }
    }

    h += '<div class="overview">' +
      ovItem('监测品种', D.varieties.length + ' 个') +
      ovItem('报价序列', D.catalog.length + ' 条') +
      ovItem('涨 / 跌 / 平', '<span class="up">' + up + '</span> <span class="muted">/</span> ' +
        '<span class="down">' + down + '</span> <span class="muted">/</span> <span class="flat">' + flat + '</span>') +
      ovItem('数据截至', D.meta ? esc(D.meta.dataAsOf) : '—') +
      ovItem('数据来源', D.sources.length + ' 家') +
      ovItem('我的自选', '<a href="#/watchlist" style="color:var(--accent)">' + watchIds.length + ' 个</a>') +
      '</div>';

    if (watchIds.length) {
      h += '<div class="section-head"><h2>我的自选速览</h2><span class="hint">星标品种快捷看板</span>' +
        '<a class="more" href="#/watchlist">管理自选 →</a></div>';
      h += '<div class="watch-strip">';
      watchIds.slice(0, 6).forEach(function (vid) {
        var v = MAP.variety[vid];
        var e = v && MAP.cat[v.defaultSeriesId];
        if (!v || !e) return;
        var cls = trendCls(e.changePct);
        h += '<a class="watch-mini" href="#/variety/' + esc(v.id) + '">' +
          '<div class="wm-top"><span>' + esc(v.name) + '</span>' + freshBadge(e.freshness) + '</div>' +
          '<div class="wm-val"><span class="wm-p ' + cls + '">' + fmtNum(e.latest, e.unit) + '</span>' +
          '<span class="wm-u">' + esc(e.unit) + '</span></div>' +
          '<div class="wm-sub ' + cls + '"><span>' + arrow(e.changePct) + ' ' + fmtPct(e.changePct) + '</span>' +
          '<span class="muted" style="font-weight:400">' + esc(e.asOf.slice(5)) + '</span></div>' +
          '</a>';
      });
      h += '</div>';
    }

    h += '<div class="section-head"><h2>分类浏览</h2><span class="hint">按矿种分类查看品种与走势</span></div>';
    h += '<div class="cat-grid">';
    D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); })
      .forEach(function (c) { h += catCard(c); });
    h += '</div>';

    var rows = D.varieties.filter(function (v) {
      if (state.homeCat === 'watch') { if (!isWatched(v.id)) return false; }
      else if (state.homeCat !== 'all' && v.category !== state.homeCat) return false;
      return matchVarietyQuery(v, state.homeQuery);
    }).map(function (v) {
      var e = MAP.cat[v.defaultSeriesId];
      return e ? { v: v, e: e } : null;
    }).filter(Boolean);
    rows = sortRows(rows, state.homeSort);

    var chips = '<div class="chip-bar">' +
      '<button class="chip' + (state.homeCat === 'all' ? ' active' : '') + '" data-act="home-cat" data-v="all">全部 (' + D.varieties.length + ')</button>';
    D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).forEach(function (c) {
      var cnt = D.varieties.filter(function (v) { return v.category === c.id; }).length;
      chips += '<button class="chip' + (state.homeCat === c.id ? ' active' : '') + '" data-act="home-cat" data-v="' + esc(c.id) + '">' +
        esc(c.name) + ' (' + cnt + ')</button>';
    });
    chips += '<button class="chip' + (state.homeCat === 'watch' ? ' active' : '') + '" data-act="home-cat" data-v="watch">★ 自选 (' + watchIds.length + ')</button>';
    chips += '</div>';

    h += '<div class="section-head"><h2>全部品种速览</h2>' +
      '<span class="hint">点品种名进入详情，点表头可排序；多口径品种可在详情页切换</span>' +
      '<a class="more" href="#/ranking">完整涨跌榜 →</a></div>';
    h += '<div class="home-grid">';

    h += '<div class="card" style="overflow:hidden">' +
      '<div class="toolbar" style="padding:12px 14px 0;margin-bottom:10px">' +
      chips +
      '<span class="spacer"></span>' +
      '<input class="filter-input" id="homeFilter" type="search" value="' + esc(state.homeQuery) + '" placeholder="表内筛选品种/符号…">' +
      '<select class="sortsel" data-act="home-sort">' + sortOptions(state.homeSort) + '</select>' +
      '</div>' +
      '<div class="table-wrap"><table class="data stack"><thead><tr>' +
      '<th style="width:28px;text-align:center">★</th>' +
      sortableTh('品种', 'name', 'name-desc', state.homeSort, 'home-col-sort') +
      sortableTh('最新价', 'price-asc', 'price-desc', state.homeSort, 'home-col-sort') +
      '<th>涨跌</th>' +
      sortableTh('涨跌幅', 'chg-asc', 'chg-desc', state.homeSort, 'home-col-sort') +
      sortableTh('近30日', 'chg30-asc', 'chg30-desc', state.homeSort, 'home-col-sort') +
      '<th style="text-align:center">近期走势</th>' +
      sortableTh('数据截至', 'date-asc', 'date', state.homeSort, 'home-col-sort') +
      '<th>来源</th><th>状态</th>' +
      '</tr></thead><tbody>';

    if (!rows.length) {
      h += '<tr><td colspan="10"><div class="empty" style="padding:28px">没有符合筛选条件的品种</div></td></tr>';
    } else {
      rows.forEach(function (r) {
        var e = r.e, v = r.v;
        var cls = trendCls(e.changePct);
        var cls30 = trendCls(e.chg30d);
        h += '<tr>' +
          '<td data-label="自选" style="text-align:center">' + starBtn(v.id, isWatched(v.id)) + '</td>' +
          '<td data-label="品种"><a href="#/variety/' + esc(v.id) + '"><span class="name">' + esc(v.name) + '</span></a>' + demoTag(e) + '</td>' +
          '<td data-label="最新价"><span class="' + cls + '">' + fmtNum(e.latest, e.unit) + '</span>' +
          '<span class="unit">' + esc(e.unit) + '</span></td>' +
          '<td data-label="涨跌" class="' + cls + '">' + fmtSigned(e.change, e.unit) + '</td>' +
          '<td data-label="涨跌幅" class="' + cls + '"><span class="' + pillCls(e.changePct) + '">' +
          (arrow(e.changePct) ? arrow(e.changePct) + ' ' : '') + fmtPct(e.changePct) + '</span></td>' +
          '<td data-label="近30日" class="' + cls30 + '">' + fmtPct(e.chg30d) + '</td>' +
          '<td data-label="近期走势" style="text-align:center"><span class="tbl-spark" data-spark="' + esc(e.seriesId) + '"></span></td>' +
          '<td data-label="数据截至">' + esc(e.asOf) + '</td>' +
          '<td data-label="来源" style="text-align:left">' + trustBadge(e) + '</td>' +
          '<td data-label="状态" style="text-align:left">' + freshBadge(e.freshness) + '</td>' +
          '</tr>';
      });
    }
    h += '</tbody></table></div></div>';

    var sorted = D.catalog.filter(function (e) {
      return e.changePct != null && isFinite(e.changePct) && e.freshness !== 'stopped';
    });
    var top = sorted.slice().sort(function (a, b) { return b.changePct - a.changePct; }).slice(0, 5);
    var bot = sorted.slice().sort(function (a, b) { return a.changePct - b.changePct; }).slice(0, 5);

    h += '<div class="detail-col">' + asideRank('涨幅前 5', top) + asideRank('跌幅前 5', bot) + asideHealth() + '</div>';
    h += '</div>';

    return h;
  }

  function sortOptions(cur) {
    var opts = [
      ['chg-desc', '涨跌幅 高 → 低'],
      ['chg-asc', '涨跌幅 低 → 高'],
      ['chg30-desc', '近30日 高 → 低'],
      ['chg30-asc', '近30日 低 → 高'],
      ['price-desc', '最新价 高 → 低'],
      ['name', '品种名称 A → Z'],
      ['date', '数据截至 新 → 旧']
    ];
    return opts.map(function (o) {
      return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>';
    }).join('');
  }

  function numVal(v, fallback) {
    return (v != null && isFinite(v)) ? v : fallback;
  }

  function sortRows(rows, mode) {
    var out = rows.slice();
    if (mode === 'chg-asc') out.sort(function (a, b) { return numVal(a.e.changePct, 1e9) - numVal(b.e.changePct, 1e9); });
    else if (mode === 'chg30-desc') out.sort(function (a, b) { return numVal(b.e.chg30d, -1e9) - numVal(a.e.chg30d, -1e9); });
    else if (mode === 'chg30-asc') out.sort(function (a, b) { return numVal(a.e.chg30d, 1e9) - numVal(b.e.chg30d, 1e9); });
    else if (mode === 'price-desc') out.sort(function (a, b) { return numVal(b.e.latest, -1e9) - numVal(a.e.latest, -1e9); });
    else if (mode === 'price-asc') out.sort(function (a, b) { return numVal(a.e.latest, 1e9) - numVal(b.e.latest, 1e9); });
    else if (mode === 'name') out.sort(function (a, b) { return String(a.v.name).localeCompare(String(b.v.name), 'zh-CN'); });
    else if (mode === 'name-desc') out.sort(function (a, b) { return String(b.v.name).localeCompare(String(a.v.name), 'zh-CN'); });
    else if (mode === 'date') out.sort(function (a, b) { return String(b.e.asOf).localeCompare(String(a.e.asOf)); });
    else if (mode === 'date-asc') out.sort(function (a, b) { return String(a.e.asOf).localeCompare(String(b.e.asOf)); });
    else out.sort(function (a, b) { return numVal(b.e.changePct, -1e9) - numVal(a.e.changePct, -1e9); });
    return out;
  }

  /* ------------------------------------------------------------ 分类页 */

  function pageCategory(id) {
    var c = MAP.category[id];
    if (!c) return pageNotFound('分类不存在');

    var vs = D.varieties.filter(function (v) { return v.category === id; }).map(function (v) {
      return { v: v, e: MAP.cat[v.defaultSeriesId] };
    }).filter(function (x) { return !!x.e; });
    vs = sortRows(vs, state.catSort);

    var entries = D.catalog.filter(function (e) { return e.category === id; });
    var u = entries.filter(function (e) { return e.changePct > 0; }).length;
    var d = entries.filter(function (e) { return e.changePct < 0; }).length;

    var h = crumb([['首页', '#/'], [c.name, null]]);
    h += '<div class="page-title"><h1>' + esc(c.name) + '</h1>' +
      '<span class="tag">' + vs.length + ' 个品种</span>' +
      '<span class="tag up">▲ ' + u + '</span><span class="tag down">▼ ' + d + '</span>' +
      '<span style="margin-left:auto"></span>' +
      '<select class="sortsel" data-act="cat-sort">' + sortOptions(state.catSort) + '</select>' +
      '</div>';
    h += '<div class="page-sub">' + esc(c.desc || '') + ' · 共 ' + entries.length + ' 条报价序列</div>';

    if (!vs.length) {
      return h + '<div class="card"><div class="empty"><div class="big">∅</div>该分类下暂无品种</div></div>';
    }

    h += '<div class="var-grid">' + vs.map(function (x) { return varCard(x.v); }).join('') + '</div>';

    if (entries.length) {
      h += '<div class="section-head"><h2>本分类全部报价序列</h2>' +
        '<span class="hint">同一品种的不同口径分行列出，点击查看该口径走势</span></div>';
      h += '<div class="card table-wrap"><table class="data stack"><thead><tr>' +
        '<th>品种</th><th>口径</th><th>最新价</th><th>涨跌</th><th>涨跌幅</th><th>近30日</th><th>数据截至</th><th>来源</th><th>状态</th>' +
        '</tr></thead><tbody>';
      entries.forEach(function (e) {
        var cls = trendCls(e.changePct);
        h += '<tr>' +
          '<td data-label="品种"><a href="#/variety/' + esc(e.varietyId) + '?series=' + esc(e.seriesId) + '">' +
          '<span class="name">' + esc(e.varietyName) + '</span></a></td>' +
          '<td data-label="口径" style="text-align:left"><span class="gap-note">' + esc(srcShort(e.sourceId)) +
          ' · ' + esc(seriesLabel(e.seriesId)) + '</span></td>' +
          '<td data-label="最新价" class="' + cls + '">' + fmtNum(e.latest, e.unit) + '<span class="unit">' + esc(e.unit) + '</span></td>' +
          '<td data-label="涨跌" class="' + cls + '">' + fmtSigned(e.change, e.unit) + '</td>' +
          '<td data-label="涨跌幅" class="' + cls + '"><span class="' + pillCls(e.changePct) + '">' +
          (arrow(e.changePct) ? arrow(e.changePct) + ' ' : '') + fmtPct(e.changePct) + '</span></td>' +
          '<td data-label="近30日" class="' + trendCls(e.chg30d) + '">' + fmtPct(e.chg30d) + '</td>' +
          '<td data-label="数据截至">' + esc(e.asOf) + '</td>' +
          '<td data-label="来源" style="text-align:left">' + trustBadge(e) + '</td>' +
          '<td data-label="状态" style="text-align:left">' + freshBadge(e.freshness) + '</td>' +
          '</tr>';
      });
      h += '</tbody></table></div>';
    }
    return h;
  }

  function seriesLabel(sid) {
    var s = MAP.series[sid];
    if (!s) return '—';
    if (s.label) return s.label;
    var sp = s.spec || {};
    return [sp.grade, sp.region].filter(Boolean).join(' · ') || '—';
  }

  /* ------------------------------------------------------------ 详情页 */

  function posBarHtml(e) {
    if (e.hi365 == null || e.lo365 == null || e.hi365 <= e.lo365 || e.latest == null) return '';
    var pct = Math.max(0, Math.min(100, ((e.latest - e.lo365) / (e.hi365 - e.lo365)) * 100));
    return '<div class="pos-wrap">' +
      '<div class="pos-head">' +
      '<span>近 1 年价格区间位置</span>' +
      '<span>处于近 1 年 <b>' + pct.toFixed(1) + '%</b> 分位</span>' +
      '</div>' +
      '<div class="pos-track"><div class="pos-pin" style="left:' + pct.toFixed(1) + '%"></div></div>' +
      '<div class="pos-labels">' +
      '<span>1年最低 ' + fmtNum(e.lo365, e.unit) + '</span>' +
      '<span>当前 ' + fmtNum(e.latest, e.unit) + '</span>' +
      '<span>1年最高 ' + fmtNum(e.hi365, e.unit) + '</span>' +
      '</div></div>';
  }

  function perfStripHtml(e) {
    var items = [
      ['最新一期', e.changePct],
      ['近 7 日', e.chg7d],
      ['近 30 日', e.chg30d],
      ['近 90 日', e.chg90d],
      ['近 1 年', e.chg365d],
      ['年初至今', e.chgYtd]
    ];
    return '<div class="perf-strip">' + items.map(function (it) {
      var val = it[1];
      return '<div class="perf-item"><div class="pk">' + it[0] + '</div>' +
        '<div class="pv ' + trendCls(val) + '">' + fmtPct(val) + '</div></div>';
    }).join('') + '</div>';
  }

  function pageVariety(id, query) {
    var v = MAP.variety[id];
    if (!v) return pageNotFound('品种不存在');

    var list = D.series.filter(function (s) { return s.varietyId === id; });
    if (!list.length) return pageNotFound('该品种暂无报价序列');

    var sid = v.defaultSeriesId;
    if (query && query.series && MAP.series[query.series] && MAP.series[query.series].varietyId === id) {
      sid = query.series;
    }
    var s = MAP.series[sid];
    var e = MAP.cat[sid];
    if (!s || !e) return pageNotFound('序列数据缺失');

    var cat = MAP.category[v.category];
    var pts = filterRange(s.points, state.range);
    var st = computeStats(pts, s.freq);
    var gaps = MineChart.findGaps(pts, s.freq);
    var cls = trendCls(e.changePct);
    var tradingCal = isTradingCalendar(s.sourceId);
    var pairId = PAIR_MAP[v.id];
    var pairV = pairId && MAP.variety[pairId];

    var h = crumb([['首页', '#/'], [cat ? cat.name : '分类', '#/category/' + v.category], [v.name, null]]);

    h += '<div class="page-title"><h1>' + esc(v.name) + '</h1>';
    if (cat) h += '<a class="tag" href="#/category/' + esc(cat.id) + '">' + esc(cat.name) + '</a>';
    h += v.hasFutures
      ? '<span class="tag" title="有期货或连续撮合交易，可做到近实时">有期货</span>'
      : '<span class="tag" title="无期货，价格依赖机构或媒体报价">无期货</span>';
    if ((v.aliases || []).length) {
      h += '<span class="gap-note">别名：' + esc(v.aliases.slice(0, 4).join(' / ')) + '</span>';
    }
    h += '<span style="margin-left:auto"></span>';
    if (pairV) {
      h += '<a class="btn btn-sm btn-link" href="#/variety/' + esc(pairV.id) + '">看' + esc(pairV.name) + '</a>';
      h += '<button class="btn btn-sm btn-link" data-act="cmp-pair" data-a="' + esc(v.id) + '" data-b="' + esc(pairV.id) + '">内外盘对比</button>';
    }
    h += '<button class="btn btn-sm" data-act="add-cmp" data-id="' + esc(v.id) + '">+ 加入对比</button>';
    h += '</div>';
    h += '<div class="page-sub">' + esc(v.description || s.label || '') + '</div>';

    h += '<div class="detail-top">';

    /* --- 左列 --- */
    h += '<div class="detail-col">';

    h += '<div class="card price-card">' +
      '<div class="price-main">' +
      '<span class="price-big ' + cls + '">' + fmtNum(e.latest, e.unit) + '</span>' +
      '<span class="price-unit">' + esc(e.unit) + '</span>' +
      '<span class="price-change ' + cls + '">' + arrow(e.changePct) + ' ' +
      fmtSigned(e.change, e.unit) + '（' + fmtPct(e.changePct) + '）</span>' +
      '</div>' +
      '<div class="price-meta">' +
      '<span>数据截至 <b>' + esc(e.asOf) + '</b></span>' +
      '<span>' + trustBadge(e) + '</span>' +
      freshBadge(e.freshness) +
      demoTag(e) +
      '<span style="margin-left:auto"></span>' +
      '<span class="gap-note">' + (isWatched(v.id) ? '已自选' : '加入自选') + '</span>' +
      starBtn(v.id, isWatched(v.id)) +
      '</div>' +
      posBarHtml(e) +
      '</div>';

    h += perfStripHtml(e);

    if (list.length > 1) {
      h += '<div class="card" style="padding:12px 14px">' +
        '<div style="font-size:12px;color:var(--text-2);margin-bottom:8px">口径 / 来源切换（同一品种的不同口径分别成线，不做合并）</div>' +
        '<div class="tabs">' + list.map(function (x) {
          var on = x.id === sid;
          return '<button class="tab' + (on ? ' active' : '') + '" data-act="series" data-id="' + esc(x.id) + '">' +
            esc(srcShort(x.sourceId)) + ' · ' + esc(specShort(x)) + '</button>';
        }).join('') + '</div></div>';
    }

    var maCfg = [
      { n: 5, c: MineChart.maColors[0] },
      { n: 20, c: MineChart.maColors[1] },
      { n: 60, c: MineChart.maColors[2] }
    ];
    var maBar = '<div class="ma-bar"><span class="gap-note">均线叠加：</span>' +
      maCfg.map(function (m) {
        var on = state.ma.indexOf(m.n) >= 0;
        return '<button class="ma-chip' + (on ? ' active' : '') + '" data-act="ma-toggle" data-v="' + m.n + '">' +
          '<i style="background:' + m.c + '"></i>MA' + m.n + '</button>';
      }).join('') +
      '<button class="ma-chip' + (state.markExtremes ? ' active' : '') + '" data-act="extreme-toggle">高低点标注</button>' +
      '<span class="spacer" style="margin-left:auto"></span>' +
      '<button class="btn btn-sm" data-act="export-png" data-name="' + esc(v.name + '_' + e.asOf) + '">导出图片 PNG</button>' +
      '</div>';

    h += '<div class="card chart-card" style="margin-top:0">' +
      '<div class="chart-head">' + rangeSeg('range', state.range) +
      '<span class="gap-note" style="margin-left:auto">' +
      (tradingCal
        ? '按交易日排列，周末与法定休市不算作缺口'
        : (gaps.length
          ? '⚠ 区间内 ' + gaps.length + ' 处缺口，最长约 ' +
            Math.max.apply(null, gaps.map(function (g) { return g.missing; })) + ' 天，已断开不连线'
          : '区间内数据连续')) +
      '</span></div>' +
      '<div class="chart-host" id="chart"></div>' +
      maBar +
      '</div>';

    if (st) {
      h += '<div class="stats-grid" style="margin-top:0">' +
        stat('区间最高', fmtNum(st.hi, e.unit)) +
        stat('区间最低', fmtNum(st.lo, e.unit)) +
        stat('区间均价', fmtNum(st.avg, e.unit)) +
        stat('区间涨跌', '<span class="' + trendCls(st.chgPct) + '">' + fmtPct(st.chgPct) + '</span>') +
        stat('年化波动率', st.vol == null ? '—' : st.vol.toFixed(1) + '%') +
        '</div>';
    } else {
      h += '<div class="card"><div class="empty">所选区间内数据点不足，无法统计</div></div>';
    }

    h += stocksCard(v);

    /* --- 日内分时（仅当该序列有分钟数据时出现） --- */
    var ivMeta = intradayIndex && intradayIndex.series && intradayIndex.series[sid];
    if (ivMeta && query && query.iv && state.intraday !== sid) {
      loadIntradayFile(sid).then(function () {
        state.intraday = sid;
        routeKeep();
      }).catch(function () {});
    }
    if (ivMeta) {
      var iv = intradayLive[sid] || intradayCache[sid];
      var ivOn = !!(state.intraday && state.intraday === sid && iv);
      h += '<div class="card chart-card" id="iv-card" style="margin-top:0">' +
        '<div class="chart-head">' +
        '<span class="seg">' +
        '<button data-act="intraday" data-id="' + esc(sid) + '"' + (ivOn ? ' class="active"' : '') + '>' +
        (ivOn ? '收起分时' : '日内分时') + '</button>' +
        '</span>' +
        '<span class="gap-note" style="margin-left:8px">' +
        '<span id="iv-date">' + esc(ivMeta.date) + '</span> · ' + esc(ivMeta.name) + ' ' + esc(ivMeta.symbol) +
        ' · ' + esc(ivMeta.unit) +
        (ivMeta.prevClose ? ' · 昨结 ' + fmtNum(ivMeta.prevClose, ivMeta.unit) : '') +
        '</span>' +
        (ivOn
          ? '<span class="gap-note live" id="iv-live">连接实时…</span>'
          : '<span class="gap-note" id="iv-live">点击展开实时分时（1 分钟线）</span>') +
        '<span class="gap-note" style="margin-left:auto">数据源：新浪财经（期货主力连续，与上方日线口径不同）</span>' +
        '</div>' +
        '<div class="chart-host" id="chart-iv">' +
        (ivOn ? '' : '<div class="empty" style="padding:30px 0">' +
          '<button class="btn" data-act="intraday" data-id="' + esc(sid) + '">加载今日分时（' + (ivMeta.count || 0) + ' 点，支持实时刷新）</button>' +
          '</div>') +
        '</div>' +
        '</div>';
    }

    /* 历史数据表（分页 + 日期过滤 + 导出） */
    var revPts = [];
    for (var idx = pts.length - 1; idx >= 0; idx--) {
      var cur = pts[idx];
      var prev = idx > 0 ? pts[idx - 1][1] : null;
      var ch = prev == null ? null : cur[1] - prev;
      var cp = prev ? (ch / prev) * 100 : null;
      if (!state.histFilter || String(cur[0]).indexOf(state.histFilter) >= 0) {
        revPts.push({ d: cur[0], v: cur[1], ch: ch, cp: cp });
      }
    }
    var totalRows = revPts.length;
    var totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
    if (state.histPage > totalPages) state.histPage = totalPages;
    if (state.histPage < 1) state.histPage = 1;
    var startIdx = state.histAll ? 0 : (state.histPage - 1) * PAGE_SIZE;
    var endIdx = state.histAll ? totalRows : Math.min(totalRows, startIdx + PAGE_SIZE);
    var sliceRows = revPts.slice(startIdx, endIdx);

    var rowsHtml = sliceRows.map(function (r) {
      return '<tr>' +
        '<td data-label="日期">' + esc(r.d) + '</td>' +
        '<td data-label="价格">' + fmtNum(r.v, e.unit) + '</td>' +
        '<td data-label="涨跌" class="' + trendCls(r.ch) + '">' + (r.ch == null ? '—' : fmtSigned(r.ch, e.unit)) + '</td>' +
        '<td data-label="涨跌幅" class="' + trendCls(r.cp) + '">' + (r.cp == null ? '—' : arrow(r.cp) + ' ' + fmtPct(r.cp)) + '</td>' +
        '</tr>';
    }).join('');
    if (!rowsHtml) {
      rowsHtml = '<tr><td colspan="4"><div class="empty" style="padding:20px">该过滤条件下无历史记录</div></td></tr>';
    }

    var pagerHtml = '<div class="pager" style="padding:10px 14px">' +
      '<span>显示 ' + (totalRows ? (startIdx + 1) + '–' + endIdx : 0) + ' / 共 ' + totalRows + ' 条</span>' +
      '<span class="spacer"></span>' +
      (totalRows > PAGE_SIZE
        ? (!state.histAll
          ? '<button class="btn btn-sm" data-act="hist-page" data-v="' + (state.histPage - 1) + '"' + (state.histPage <= 1 ? ' disabled' : '') + '>上一页</button>' +
            '<span>' + state.histPage + ' / ' + totalPages + '</span>' +
            '<button class="btn btn-sm" data-act="hist-page" data-v="' + (state.histPage + 1) + '"' + (state.histPage >= totalPages ? ' disabled' : '') + '>下一页</button>' +
            '<button class="btn btn-sm" data-act="hist-all">展开全部</button>'
          : '<button class="btn btn-sm" data-act="hist-all">恢复分页</button>')
        : '') +
      '</div>';

    h += '<div class="card" style="overflow:hidden">' +
      '<div class="toolbar" style="padding:12px 14px 0;margin-bottom:10px">' +
      '<strong style="font-size:13px">历史数据</strong>' +
      '<span class="gap-note">当前区间 ' + pts.length + ' 条 / 全量 ' + s.points.length + ' 条</span>' +
      '<span class="spacer"></span>' +
      '<input class="filter-input" id="histFilter" type="search" value="' + esc(state.histFilter) + '" placeholder="按日期过滤 如 2026-11">' +
      '<button class="btn btn-sm" data-act="csv-range" data-id="' + esc(s.id) + '">导出当前区间</button>' +
      '<button class="btn btn-sm" data-act="csv" data-id="' + esc(s.id) + '">导出全部 CSV</button>' +
      '</div>' +
      '<div class="table-wrap"><table class="data stack"><thead><tr>' +
      '<th>日期</th><th>价格</th><th>涨跌</th><th>涨跌幅</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      pagerHtml + '</div>';

    h += '</div>';

    /* --- 右列 --- */
    h += '<div class="detail-col">';
    h += '<div class="card side-card"><h3>口径说明</h3>' + specTable(s) + '</div>';
    h += '<div class="card side-card"><h3>数据来源</h3>' + sourceCard(s, e) + '</div>';
    h += '<div class="card side-card"><h3>相关品种</h3>' + relatedHtml(v) + '</div>';
    h += '</div>';

    h += '</div>';

    pendingChart = {
      kind: 'detail',
      series: [{ points: pts, label: v.name, noGap: tradingCal, color: trendColor(e.changePct) }],
      freq: s.freq,
      unit: e.unit,
      minDecimals: decFor(e.latest, e.unit),
      ma: state.ma.slice(),
      markExtremes: state.markExtremes
    };

    return h;
  }

  function specTable(s) {
    var sp = s.spec || {};
    var names = { grade: '品位/牌号', tax: '税费', region: '地区', delivery: '交货', currency: '币种', quote: '原报价' };
    var items = '';
    Object.keys(names).forEach(function (k) {
      if (sp[k]) {
        items += '<div class="spec-item"><span class="k">' + names[k] + '</span>' +
          '<span class="v">' + esc(sp[k]) + '</span></div>';
      }
    });
    items += '<div class="spec-item"><span class="k">计价单位</span><span class="v">' + esc(s.unit) + '</span></div>';
    items += '<div class="spec-item"><span class="k">更新频率</span><span class="v">' + esc(freqName(s.freq)) + '</span></div>';
    items += '<div class="spec-item"><span class="k">数据点</span><span class="v">' + s.points.length + ' 个</span></div>';
    items += '<div class="spec-item"><span class="k">起始日期</span><span class="v">' + esc(s.historyStart || s.points[0][0]) + '</span></div>';
    items += '<div class="spec-item"><span class="k">最新更新</span><span class="v">' + esc(s.updatedAt) + '</span></div>';
    return '<div class="spec-list" style="grid-template-columns:1fr">' + items + '</div>' +
      '<div class="gap-note" style="margin-top:10px">' + esc(s.label || '') + '</div>';
  }

  function sourceCard(s, e) {
    var src = MAP.source[s.sourceId] || {};
    return '<div class="spec-list" style="grid-template-columns:1fr">' +
      '<div class="spec-item"><span class="k">来源</span><span class="v">' + esc(src.name || s.sourceId) + '</span></div>' +
      '<div class="spec-item"><span class="k">可信度</span><span class="v">' + trustBadge(e) + '</span></div>' +
      '<div class="spec-item"><span class="k">类型</span><span class="v">' + esc(typeName(src.type)) + '</span></div>' +
      '</div>' +
      (src.note ? '<div class="gap-note" style="margin-top:8px">' + esc(src.note) + '</div>' : '') +
      (src.url ? '<div style="margin-top:8px"><a class="btn btn-sm" href="' + esc(src.url) +
        '" target="_blank" rel="noopener">访问来源 ↗</a></div>' : '');
  }

  function relatedHtml(v) {
    var list = D.varieties.filter(function (x) {
      return x.category === v.category && x.id !== v.id;
    }).slice(0, 6);
    if (!list.length) return '<div class="gap-note">该分类下暂无其他品种</div>';
    return list.map(function (x) {
      var e = MAP.cat[x.defaultSeriesId];
      return '<a class="aside-row" href="#/variety/' + esc(x.id) + '" style="padding-left:0;padding-right:0">' +
        '<span class="nm">' + esc(x.name) + '</span>' +
        (e ? '<span class="num ' + trendCls(e.changePct) + '">' + fmtPct(e.changePct) + '</span>' : '') +
        '</a>';
    }).join('');
  }

  /* ------------------------------------------------------------ 对比页 */

  function compareShareHash() {
    var q = [];
    if (state.cmpIds.length) q.push('ids=' + encodeURIComponent(state.cmpIds.join(',')));
    q.push('r=' + encodeURIComponent(state.cmpRange));
    q.push('align=' + (state.cmpAlign ? '1' : '0'));
    return '#/compare?' + q.join('&');
  }

  function pageCompare() {
    var ids = state.cmpIds.filter(function (id) { return MAP.variety[id]; });
    var watchIds = getWatch().filter(function (id) { return MAP.variety[id]; }).slice(0, 6);

    var h = '<div class="page-title"><h1>多品种对比</h1><span class="tag">最多 6 个</span></div>';
    h += '<div class="page-sub">统一归一到 100（区间首个数据点 = 100）。不同品种单位不同，只看相对涨跌与形状，不做单位换算。</div>';

    h += '<div class="card" style="padding:14px;margin-bottom:14px">';
    var catsSorted = D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    catsSorted.forEach(function (c) {
      var vs = D.varieties.filter(function (v) { return v.category === c.id; });
      if (!vs.length) return;
      h += '<div class="picker-group"><div class="picker-cat">' + esc(c.icon || '') + ' ' + esc(c.name) + '</div><div class="picker" style="margin-bottom:0">';
      vs.forEach(function (v) {
        var on = ids.indexOf(v.id) >= 0;
        var dis = !on && ids.length >= 6;
        h += '<button class="pick' + (on ? ' on' : '') + '" data-act="pick" data-id="' + esc(v.id) + '"' +
          (dis ? ' disabled' : '') + '>' + esc(v.name) + '</button>';
      });
      h += '</div></div>';
    });

    h += '<div style="display:flex;gap:10px;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid var(--border);flex-wrap:wrap">' +
      rangeSeg('cmp-range', state.cmpRange, [['30', '30天'], ['90', '90天'], ['365', '1年'], ['all', '全部']]) +
      '<button class="ma-chip' + (state.cmpAlign ? ' active' : '') + '" data-act="cmp-align" title="截取所有所选品种均有数据的共同起点">共同起始日对齐</button>' +
      '<span class="spacer" style="margin-left:auto"></span>' +
      (watchIds.length >= 2 ? '<button class="btn btn-sm" data-act="cmp-watch">载入自选 (' + watchIds.length + ')</button>' : '') +
      '<button class="btn btn-sm" data-act="cmp-copy-link">复制对比链接</button>' +
      '<button class="btn btn-sm" data-act="cmp-clear">清空</button>' +
      '</div></div>';

    if (ids.length < 2) {
      return h + '<div class="card"><div class="empty"><div class="big">⇅</div>' +
        '请至少选择 2 个品种进行对比</div></div>';
    }

    var rawList = [];
    ids.forEach(function (id, i) {
      var v = MAP.variety[id];
      var s = MAP.series[v.defaultSeriesId];
      if (!s) return;
      var pts = filterRange(s.points, state.cmpRange);
      if (pts.length < 2) return;
      rawList.push({ id: id, v: v, s: s, pts: pts, color: MineChart.palette[i % MineChart.palette.length] });
    });

    var alignedFrom = null;
    var alignFallback = false;
    if (state.cmpAlign && rawList.length >= 2) {
      var maxStart = '';
      rawList.forEach(function (item) {
        if (item.pts[0][0] > maxStart) maxStart = item.pts[0][0];
      });
      var cutList = rawList.map(function (item) {
        return item.pts.filter(function (p) { return p[0] >= maxStart; });
      });
      var ok = cutList.every(function (arr) { return arr.length >= 2; });
      if (ok) {
        alignedFrom = maxStart;
        rawList.forEach(function (item, idx) { item.pts = cutList[idx]; });
      } else {
        alignFallback = true;
      }
    }

    var cfgSeries = rawList.map(function (item) {
      return {
        points: item.pts,
        label: item.v.name,
        freq: item.s.freq,
        noGap: isTradingCalendar(item.s.sourceId),
        color: item.color
      };
    });

    h += '<div class="card chart-card" style="margin-top:0">' +
      '<div class="chart-head"><strong style="font-size:13px">归一化走势（base = 100）</strong>' +
      '<span class="gap-note">' +
      (alignedFrom ? '已按共同起点 ' + esc(alignedFrom) + ' 对齐' :
        (alignFallback ? '所选品种时间交集不足，已回退各自起始日' : '按各自区间首点 = 100')) +
      '</span>' +
      '<span class="spacer" style="margin-left:auto"></span>' +
      '<button class="btn btn-sm" data-act="export-png" data-name="多品种对比_' + esc(state.cmpRange) + '">导出图片 PNG</button>' +
      '</div>' +
      '<div class="chart-host" id="chart"></div>' +
      '<div class="legend">' + cfgSeries.map(function (s) {
        return '<span><i style="background:' + s.color + '"></i>' + esc(s.label) + '</span>';
      }).join('') + '</div></div>';

    h += '<div class="section-head"><h2>区间表现</h2><span class="hint">按上述图表实际起点计算</span></div>';
    h += '<div class="card table-wrap"><table class="data stack"><thead><tr>' +
      '<th>品种</th><th>区间涨跌幅</th><th>区间最高/最低</th><th>最大回撤</th><th>年化波动率</th><th>最新价</th><th>单位</th></tr></thead><tbody>';

    rawList.forEach(function (item) {
      var v = item.v, s = item.s, pts = item.pts;
      var e = MAP.cat[v.defaultSeriesId];
      var st = computeStats(pts, s.freq);
      var pct = st ? st.chgPct : null;
      h += '<tr>' +
        '<td data-label="品种"><a href="#/variety/' + esc(item.id) + '">' +
        '<span class="name" style="border-left:3px solid ' + item.color + ';padding-left:6px">' + esc(v.name) + '</span></a></td>' +
        '<td data-label="区间涨跌幅" class="' + trendCls(pct) + '"><span class="' + pillCls(pct) + '">' + fmtPct(pct) + '</span></td>' +
        '<td data-label="最高 / 最低">' + (st ? fmtNum(st.hi, s.unit) + ' / ' + fmtNum(st.lo, s.unit) : '—') + '</td>' +
        '<td data-label="最大回撤" class="down">' + (st ? st.maxDrawdown.toFixed(2) + '%' : '—') + '</td>' +
        '<td data-label="年化波动率">' + (st && st.vol != null ? st.vol.toFixed(1) + '%' : '—') + '</td>' +
        '<td data-label="最新价">' + (e ? fmtNum(e.latest, e.unit) : '—') + '</td>' +
        '<td data-label="单位" style="text-align:left">' + (e ? esc(e.unit) : '—') + '</td>' +
        '</tr>';
    });
    h += '</tbody></table></div>';

    if (cfgSeries.length >= 2) {
      pendingChart = { kind: 'compare', series: cfgSeries };
    }

    return h;
  }

  /* ------------------------------------------------------------ 自选页 */

  function pageWatchlist() {
    var ids = getWatch().filter(function (id) { return MAP.variety[id]; });

    var h = '<div class="page-title"><h1>我的自选</h1><span class="tag">' + ids.length + ' 个品种</span>' +
      '<span style="margin-left:auto"></span>';
    if (ids.length >= 2) {
      h += '<button class="btn btn-sm btn-primary" data-act="watch-compare">一键对比（前 ' + Math.min(6, ids.length) + ' 个）</button>';
    }
    if (ids.length) {
      h += '<button class="btn btn-sm" data-act="watch-clear">清空自选</button>';
    }
    h += '</div>';
    h += '<div class="page-sub">自选保存在本机浏览器（localStorage），不上传、不同步。</div>';

    if (!ids.length) {
      return h + '<div class="card"><div class="empty"><div class="big">☆</div>' +
        '还没有自选品种<br><a href="#/">去首页挑选</a></div></div>';
    }

    h += '<div class="var-grid">' + ids.map(function (id) { return varCard(MAP.variety[id]); }).join('') + '</div>';
    return h;
  }

  /* ------------------------------------------------------------ 涨跌榜 */

  var RANK_PERIODS = [
    ['latest', '最新一期', 'changePct'],
    ['7d', '近 7 日', 'chg7d'],
    ['30d', '近 30 日', 'chg30d'],
    ['90d', '近 90 日', 'chg90d'],
    ['365d', '近 1 年', 'chg365d'],
    ['ytd', '年初至今', 'chgYtd']
  ];

  function pageRanking() {
    var tab = state.rankTab;
    var pMeta = RANK_PERIODS.filter(function (x) { return x[0] === state.rankPeriod; })[0] || RANK_PERIODS[0];
    var field = pMeta[2];

    var activeAll = D.catalog.filter(function (e) {
      if (e.freshness === 'stopped') return false;
      if (state.rankCat !== 'all' && e.category !== state.rankCat) return false;
      return true;
    });

    var list = activeAll.filter(function (e) {
      var val = e[field];
      return val != null && isFinite(val);
    });
    list.sort(function (a, b) {
      return tab === 'down' ? a[field] - b[field] : b[field] - a[field];
    });
    var excluded = activeAll.length - list.length;

    var h = '<div class="page-title"><h1>涨跌榜</h1><span class="tag">' + esc(pMeta[1]) + '</span></div>';
    h += '<div class="page-sub">同一品种的不同口径分别参与排名，不做合并。已排除已停报序列' +
      (excluded > 0 ? '，另有 ' + excluded + ' 条历史长度不足「' + pMeta[1] + '」未列入' : '') + '。</div>';

    h += '<div class="toolbar">' +
      '<div class="tabs">' +
      '<button class="tab' + (tab === 'up' ? ' active' : '') + '" data-act="rank-tab" data-v="up">涨幅榜</button>' +
      '<button class="tab' + (tab === 'down' ? ' active' : '') + '" data-act="rank-tab" data-v="down">跌幅榜</button>' +
      '</div>' +
      rangeSeg('rank-period', state.rankPeriod, RANK_PERIODS.map(function (x) { return [x[0], x[1]]; })) +
      '</div>';

    h += '<div class="chip-bar" style="margin-bottom:14px">' +
      '<button class="chip' + (state.rankCat === 'all' ? ' active' : '') + '" data-act="rank-cat" data-v="all">全部分类</button>' +
      D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (c) {
        return '<button class="chip' + (state.rankCat === c.id ? ' active' : '') + '" data-act="rank-cat" data-v="' + esc(c.id) + '">' + esc(c.name) + '</button>';
      }).join('') +
      '</div>';

    h += '<div class="card table-wrap"><table class="data stack"><thead><tr>' +
      '<th>#</th><th>品种</th><th>口径</th><th>最新价</th><th>单期涨跌</th><th>' + esc(pMeta[1]) + '涨幅</th><th>近30日</th><th>数据截至</th><th>来源</th><th>状态</th>' +
      '</tr></thead><tbody>';

    if (!list.length) {
      h += '<tr><td colspan="10"><div class="empty" style="padding:28px">当前筛选与周期下暂无可用排名数据</div></td></tr>';
    } else {
      list.forEach(function (e, i) {
        var val = e[field];
        var cls = trendCls(val);
        h += '<tr>' +
          '<td data-label="#" style="text-align:left;color:var(--text-3)">' + (i + 1) + '</td>' +
          '<td data-label="品种"><a href="#/variety/' + esc(e.varietyId) + '?series=' + esc(e.seriesId) + '"><span class="name">' + esc(e.varietyName) + '</span></a>' + demoTag(e) + '</td>' +
          '<td data-label="口径" style="text-align:left"><span class="gap-note">' + esc(srcShort(e.sourceId)) + '</span></td>' +
          '<td data-label="最新价">' + fmtNum(e.latest, e.unit) + '<span class="unit">' + esc(e.unit) + '</span></td>' +
          '<td data-label="单期涨跌" class="' + trendCls(e.change) + '">' + fmtSigned(e.change, e.unit) + '</td>' +
          '<td data-label="' + esc(pMeta[1]) + '" class="' + cls + '"><span class="' + pillCls(val) + '">' +
          (arrow(val) ? arrow(val) + ' ' : '') + fmtPct(val) + '</span></td>' +
          '<td data-label="近30日" class="' + trendCls(e.chg30d) + '">' + fmtPct(e.chg30d) + '</td>' +
          '<td data-label="数据截至">' + esc(e.asOf) + '</td>' +
          '<td data-label="来源" style="text-align:left">' + trustBadge(e) + '</td>' +
          '<td data-label="状态" style="text-align:left">' + freshBadge(e.freshness) + '</td>' +
          '</tr>';
      });
    }
    h += '</tbody></table></div>';
    return h;
  }

  /* ------------------------------------------------------------ 口径字典 */

  function seriesNature(s, e) {
    if (e && e.demo === true) return demoTag(e);
    var src = MAP.source[s.sourceId] || {};
    if (src.type === 'exchange') return '<span class="muted">交易所行情</span>';
    if (s.sourceId === 'sina') return '<span class="muted">期货主力连续</span>';
    if (s.sourceId === 'westmetall') return '<span class="muted">LME 现货镜像</span>';
    if (s.sourceId === '100ppi') return '<span class="muted">交易指导基准价</span>';
    return '<span class="muted">机构/网站报价</span>';
  }

  function pageSpecs() {
    var kw = state.specsQuery.trim().toLowerCase();
    var filtered = D.series.filter(function (s) {
      var v = MAP.variety[s.varietyId] || {};
      if (state.specsCat !== 'all' && v.category !== state.specsCat) return false;
      if (state.specsSource !== 'all' && s.sourceId !== state.specsSource) return false;
      if (kw) {
        var hitV = matchVarietyQuery(v, kw);
        var hitL = String(s.label || '').toLowerCase().indexOf(kw) >= 0;
        if (!hitV && !hitL) return false;
      }
      return true;
    });

    var h = '<div class="page-title"><h1>口径字典</h1><span class="tag">共 ' + D.series.length + ' 条 · 当前 ' + filtered.length + ' 条</span></div>';
    h += '<div class="page-sub">一条序列 = 一个品种 + 一个口径 + 一个来源。不同口径或不同来源的数据永远不合并成一条线。</div>';

    h += '<div class="toolbar">' +
      '<div class="chip-bar">' +
      '<button class="chip' + (state.specsCat === 'all' ? ' active' : '') + '" data-act="specs-cat" data-v="all">全部分类</button>' +
      D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (c) {
        return '<button class="chip' + (state.specsCat === c.id ? ' active' : '') + '" data-act="specs-cat" data-v="' + esc(c.id) + '">' + esc(c.name) + '</button>';
      }).join('') +
      '</div>' +
      '<span class="spacer"></span>' +
      '<select class="sortsel" data-act="specs-source">' +
      '<option value="all"' + (state.specsSource === 'all' ? ' selected' : '') + '>全部来源</option>' +
      D.sources.map(function (src) {
        return '<option value="' + esc(src.id) + '"' + (state.specsSource === src.id ? ' selected' : '') + '>' + esc(src.name) + '</option>';
      }).join('') +
      '</select>' +
      '<input class="filter-input" id="specsFilter" type="search" value="' + esc(state.specsQuery) + '" placeholder="筛选品种 / 口径…">' +
      '</div>';

    h += '<div class="card table-wrap"><table class="data stack"><thead><tr>' +
      '<th>品种</th><th>口径描述</th><th>单位</th><th>频率</th><th>来源</th><th>可信度</th><th>状态</th><th>数据点</th><th>起始</th><th>最新</th><th>数据性质</th>' +
      '</tr></thead><tbody>';

    if (!filtered.length) {
      h += '<tr><td colspan="11"><div class="empty" style="padding:28px">无匹配的报价序列</div></td></tr>';
    } else {
      filtered.forEach(function (s) {
        var v = MAP.variety[s.varietyId] || {};
        var e = MAP.cat[s.id];
        h += '<tr>' +
          '<td data-label="品种"><a href="#/variety/' + esc(s.varietyId) + '?series=' + esc(s.id) + '">' +
          '<span class="name">' + esc(v.name || s.varietyId) + '</span></a></td>' +
          '<td data-label="口径" style="text-align:left">' + esc(s.label || '') + '</td>' +
          '<td data-label="单位" style="text-align:left">' + esc(s.unit) + '</td>' +
          '<td data-label="频率" style="text-align:left">' + esc(freqName(s.freq)) + '</td>' +
          '<td data-label="来源" style="text-align:left">' + esc(srcShort(s.sourceId)) + '</td>' +
          '<td data-label="可信度" style="text-align:left">' + (e ? trustBadge(e) : '—') + '</td>' +
          '<td data-label="状态" style="text-align:left">' + (e ? freshBadge(e.freshness) : '—') + '</td>' +
          '<td data-label="数据点">' + s.points.length + '</td>' +
          '<td data-label="起始">' + esc(s.historyStart || (s.points[0] && s.points[0][0]) || '—') + '</td>' +
          '<td data-label="最新">' + esc(s.updatedAt) + '</td>' +
          '<td data-label="数据性质" style="text-align:left">' + seriesNature(s, e) + '</td>' +
          '</tr>';
      });
    }
    h += '</tbody></table></div>';
    return h;
  }

  /* -------------------------------------------------------------- 关于 */

  function pageAbout() {
    var h = '<div class="page-title"><h1>关于本站</h1><span class="tag">v' + esc((D.meta && D.meta.version) || '2.1.0') + '</span></div>';
    h += '<div class="page-sub">金属与非金属矿产品价格走势看板 · 数据说明与使用约定</div>';

    h += '<div class="detail-top"><div class="detail-col">';

    h += '<div class="card side-card"><h3>这个站点解决什么问题</h3>' +
      '<p style="margin:0 0 10px;font-size:13px;line-height:1.8">' +
      '矿产品价格的三个麻烦：<b>频率不齐</b>（有的分钟级、有的一周或一月一次）、<b>口径不一</b>（品位、含税、交货地、币种各不相同）、' +
      '<b>可信度参差</b>（交易所官方、商业机构、行业媒体、内部询价差别很大）。' +
      '本站把不同来源的报价放进同一套数据结构里，用统一的展示规则呈现，而不是把它们混成一条看似连续的价格曲线。</p>' +
      '<p style="margin:0;font-size:13px;line-height:1.8">三条硬规则：一条线只对应一个「品种 + 口径 + 来源」；' +
      '缺失的数据不补点、不插值，图上直接断开；每条价格都标注数据截止时间和来源可信度。</p>' +
      '</div>';

    h += '<div class="card side-card"><h3>数据来源一览（当前 ' + D.sources.length + ' 家）</h3>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>来源</th><th>等级</th><th>说明</th></tr></thead><tbody>' +
      D.sources.map(function (src) {
        return '<tr><td style="text-align:left"><b>' + esc(src.name) + '</b></td>' +
          '<td style="text-align:left"><span class="badge badge-' + String(src.trust || 'D').toLowerCase() + '">' + esc(src.trust) + '</span></td>' +
          '<td style="text-align:left;white-space:normal">' + esc(src.note || '') + '</td></tr>';
      }).join('') +
      '</tbody></table></div></div>';

    h += '<div class="card side-card"><h3>新鲜度判定</h3>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>频率</th><th>正常</th><th>滞后</th><th>停报</th></tr></thead><tbody>' +
      '<tr><td style="text-align:left">日频（工作日）</td><td>≤1 个工作日</td><td>2–5 个工作日</td><td>&gt;5 个工作日</td></tr>' +
      '<tr><td style="text-align:left">周频</td><td>≤7 天</td><td>8–21 天</td><td>&gt;21 天</td></tr>' +
      '<tr><td style="text-align:left">不定期</td><td>≤21 天</td><td>22–45 天</td><td>&gt;45 天</td></tr>' +
      '<tr><td style="text-align:left">月频</td><td>≤31 天</td><td>32–62 天</td><td>&gt;62 天</td></tr>' +
      '</tbody></table></div>' +
      '<div class="gap-note" style="margin-top:8px">滞后与停报的品种在列表和详情页都会显式标注，避免把旧价格当成今天的最新价；停报序列自动排除出涨跌榜。</div>' +
      '</div>';

    h += '</div><div class="detail-col">';

    h += '<div class="card side-card"><h3>可信度分级</h3>' +
      '<div class="spec-list" style="grid-template-columns:1fr">' +
      '<div class="spec-item"><span class="v"><span class="badge badge-a">A</span></span><span>交易所、官方机构发布</span></div>' +
      '<div class="spec-item"><span class="v"><span class="badge badge-b">B</span></span><span>商业报价机构与权威行情镜像</span></div>' +
      '<div class="spec-item"><span class="v"><span class="badge badge-c">C</span></span><span>行业媒体转载或公开报价</span></div>' +
      '<div class="spec-item"><span class="v"><span class="badge badge-d">D</span></span><span>内部询价、人工录入，仅供参考</span></div>' +
      '</div></div>';

    h += '<div class="card side-card"><h3>离线与实时能力</h3>' +
      '<div style="font-size:13px;line-height:1.85">' +
      '<div>1. 首屏仅拉取轻量摘要，双击 <code class="mono">index.html</code> 也可通过 <code class="mono">bundle.js</code> 完整运行。</div>' +
      '<div>2. 16 个有期货对应关系的品种支持在详情页直连新浪期货分钟线，每 60 秒自动刷新。</div>' +
      '<div>3. 支持历史 CSV 导出、图表 2× 高清 PNG 导出与 URL 参数分享对比视图。</div>' +
      '</div></div>';

    h += '<div class="card side-card"><h3>免责声明</h3>' +
      '<p style="margin:0;font-size:13px;line-height:1.8">' +
      (D.meta && D.meta.disclaimer ? esc(D.meta.disclaimer) : '价格口径以各来源为准，本站不构成任何交易或投资建议。') +
      '</p><div class="gap-note" style="margin-top:10px">版本 ' +
      (D.meta ? esc(D.meta.version) : '2.1.0') + ' · 生成于 ' + (D.meta ? esc(D.meta.generatedAt) : '—') + '</div></div>';

    h += '<div class="card side-card"><h3>快捷入口</h3>' +
      '<div class="spec-list" style="grid-template-columns:1fr">' +
      '<div class="spec-item"><a href="#/ranking">→ 涨跌榜</a></div>' +
      '<div class="spec-item"><a href="#/compare">→ 多品种对比</a></div>' +
      '<div class="spec-item"><a href="#/specs">→ 口径字典</a></div>' +
      '<div class="spec-item"><a href="#/watchlist">→ 我的自选</a></div>' +
      '</div></div>';

    h += '</div></div>';
    return h;
  }

  function pageNotFound(msg) {
    return '<div class="card"><div class="empty"><div class="big">∅</div>' +
      esc(msg || '页面不存在') + '<br><a href="#/">返回首页</a></div></div>';
  }

  /* ------------------------------------------------------------ 渲染后处理 */

  function afterRender(loc) {
    document.querySelectorAll('[data-spark]').forEach(function (host) {
      var e = MAP.cat[host.getAttribute('data-spark')];
      if (!e || !e.spark) return;
      var color = trendColor(e.changePct);
      MineChart.spark(host, e.spark, color);
    });

    bindInlineFilters(loc);
    drawIntraday();

    if (!pendingChart) return;
    var host = document.getElementById('chart');
    if (!host) { pendingChart = null; return; }

    var cfg = { series: pendingChart.series };

    if (pendingChart.kind === 'compare') {
      cfg.normalize = true;
      cfg.area = false;
      cfg.height = 360;
      cfg.freq = 'daily';
      cfg.minDecimals = 0;
      cfg.maxDecimals = 0;
      cfg.tipRender = function (t, rows) {
        var html = '<div class="tt-date">' + fmtDateFull(t) + '</div>';
        rows.forEach(function (r) {
          var diffDays = Math.round(Math.abs(r.point.t - t) / DAY);
          html += '<div class="tt-row"><span class="tt-dot" style="background:' + r.color + '"></span>' +
            '<span class="tt-k">' + esc(r.label) +
            (diffDays > 1 ? ' <span style="opacity:.65">(' + fmtDateFull(r.point.t).slice(5) + ')</span>' : '') + '</span>' +
            '<span class="tt-v">' + group(r.point.v, 1) + ' · ' + fmtPct(r.point.v - 100) + '</span></div>';
        });
        return html;
      };
    } else {
      cfg.area = true;
      cfg.height = 320;
      cfg.freq = pendingChart.freq;
      cfg.unit = pendingChart.unit;
      cfg.minDecimals = pendingChart.minDecimals || 0;
      cfg.ma = pendingChart.ma;
      cfg.markExtremes = pendingChart.markExtremes;
    }

    chartObj = MineChart.line(host, cfg);
    pendingChart = null;
  }

  function bindInlineFilters(loc) {
    var bindInput = function (id, getter, setter) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () {
        var pos = el.selectionStart;
        setter(el.value);
        routeKeep();
        var nextEl = document.getElementById(id);
        if (nextEl) {
          nextEl.focus();
          try { nextEl.setSelectionRange(pos, pos); } catch (e) {}
        }
      });
    };
    if (loc.name === 'home') {
      bindInput('homeFilter', function () { return state.homeQuery; }, function (v) { state.homeQuery = v; });
    } else if (loc.name === 'variety') {
      bindInput('histFilter', function () { return state.histFilter; }, function (v) { state.histFilter = v; state.histPage = 1; });
    } else if (loc.name === 'specs') {
      bindInput('specsFilter', function () { return state.specsQuery; }, function (v) { state.specsQuery = v; });
    }
  }

  function pad2n(n) { return n < 10 ? '0' + n : String(n); }
  function fmtHM(d) { return pad2n(d.getHours()) + ':' + pad2n(d.getMinutes()) + ':' + pad2n(d.getSeconds()); }

  function redrawIntraday() {
    var host = document.getElementById('chart-iv');
    if (!host || !state.intraday) return;
    var sid = state.intraday;
    var iv = intradayLive[sid] || intradayCache[sid];
    if (!iv || !iv.points || !iv.points.length) return;
    var up = iv.prevClose ? iv.points[iv.points.length - 1][1] >= iv.prevClose : true;
    if (iv.tradeDate) {
      var dt = document.getElementById('iv-date');
      if (dt) dt.textContent = iv.tradeDate;
    }
    if (ivChart) { ivChart.destroy(); ivChart = null; }
    ivChart = MineChart.line(host, {
      series: [{
        points: iv.points,
        label: iv.name || '',
        color: trendColor(up ? 1 : -1),
        noGap: false
      }],
      freq: 'intraday',
      unit: iv.unit,
      height: 320,
      area: false,
      minDecimals: decFor(iv.points[0][1], iv.unit),
      refLine: iv.prevClose ? { value: iv.prevClose, label: '昨结', decimals: decFor(iv.prevClose, iv.unit) } : null
    });
  }

  function setIvLiveTag(text, isLive) {
    var tag = document.getElementById('iv-live');
    if (!tag) return;
    tag.textContent = text;
    tag.className = 'gap-note' + (isLive ? ' live' : '');
  }

  function drawIntraday() {
    if (intradayTimer) { clearInterval(intradayTimer); intradayTimer = null; }
    if (!state.intraday) return;
    var sid = state.intraday;
    var meta = intradayIndex && intradayIndex.series && intradayIndex.series[sid];

    redrawIntraday();

    var apply = function (err, data) {
      if (state.intraday !== sid) return;
      if (!err && data) {
        data.at = new Date();
        data.unit = (meta && meta.unit) || (intradayCache[sid] && intradayCache[sid].unit) || '';
        data.name = (meta && meta.name) || '';
        intradayLive[sid] = data;
        redrawIntraday();
        setIvLiveTag('实时 · ' + fmtHM(new Date()) + ' 更新', true);
      } else {
        setIvLiveTag('实时接口不可用，显示每日快照' + (meta && meta.date ? '（' + meta.date + '）' : ''), false);
      }
    };

    fetchLiveMinute(sid, apply);

    intradayTimer = setInterval(function () {
      if (!state.intraday || document.visibilityState === 'hidden') return;
      var cur = state.intraday;
      fetchLiveMinute(cur, function (err, data) {
        if (err || !data || state.intraday !== cur) return;
        data.at = new Date();
        data.unit = (meta && meta.unit) || (intradayCache[cur] && intradayCache[cur].unit) || '';
        data.name = (meta && meta.name) || '';
        intradayLive[cur] = data;
        redrawIntraday();
        setIvLiveTag('实时 · ' + fmtHM(new Date()) + ' 更新', true);
      });
    }, 60000);
  }

  /* -------------------------------------------------------------- 事件 */

  function onClick(ev) {
    var t = ev.target;
    var btn = t && t.closest ? t.closest('[data-act]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-act');

    if (act === 'star') {
      ev.preventDefault();
      ev.stopPropagation();
      toggleWatch(btn.getAttribute('data-id'));
      routeKeep();
      return;
    }

    if (act === 'home-cat') {
      state.homeCat = btn.getAttribute('data-v');
      routeKeep();
      return;
    }

    if (act === 'home-col-sort') {
      state.homeSort = btn.getAttribute('data-v');
      routeKeep();
      return;
    }

    if (act === 'series') {
      var sid = btn.getAttribute('data-id');
      var s = MAP.series[sid];
      if (!s) return;
      state.histPage = 1;
      navigate('#/variety/' + s.varietyId + '?series=' + encodeURIComponent(sid), true);
      return;
    }

    if (act === 'range') {
      state.range = btn.getAttribute('data-v');
      state.histPage = 1;
      routeKeep();
      return;
    }

    if (act === 'ma-toggle') {
      var n = parseInt(btn.getAttribute('data-v'), 10);
      var idx = state.ma.indexOf(n);
      if (idx >= 0) state.ma.splice(idx, 1); else state.ma.push(n);
      routeKeep();
      return;
    }

    if (act === 'extreme-toggle') {
      state.markExtremes = !state.markExtremes;
      routeKeep();
      return;
    }

    if (act === 'export-png') {
      if (chartObj) chartObj.exportPng((btn.getAttribute('data-name') || 'chart') + '.png');
      return;
    }

    if (act === 'hist-page') {
      var p = parseInt(btn.getAttribute('data-v'), 10);
      if (isFinite(p) && p >= 1) { state.histPage = p; routeKeep(); }
      return;
    }

    if (act === 'hist-all') {
      state.histAll = !state.histAll;
      state.histPage = 1;
      routeKeep();
      return;
    }

    if (act === 'add-cmp') {
      var vid = btn.getAttribute('data-id');
      if (vid && state.cmpIds.indexOf(vid) < 0) {
        if (state.cmpIds.length >= 6) state.cmpIds.shift();
        state.cmpIds.push(vid);
      }
      navigate(compareShareHash());
      return;
    }

    if (act === 'cmp-pair') {
      var va = btn.getAttribute('data-a');
      var vb = btn.getAttribute('data-b');
      state.cmpIds = [va, vb].filter(Boolean);
      navigate(compareShareHash());
      return;
    }

    if (act === 'intraday') {
      var ivId = btn.getAttribute('data-id');
      if (!ivId) return;
      if (state.intraday === ivId) {
        state.intraday = null;
        routeKeep();
        return;
      }
      btn.disabled = true;
      loadIntradayFile(ivId).then(function () {
        state.intraday = ivId;
        routeKeep();
      }).catch(function (err) {
        btn.disabled = false;
        alert('日内数据加载失败：' + (err && err.message ? err.message : err));
      });
      return;
    }

    if (act === 'cmp-range') {
      state.cmpRange = btn.getAttribute('data-v');
      navigate(compareShareHash(), true);
      return;
    }

    if (act === 'cmp-align') {
      state.cmpAlign = !state.cmpAlign;
      navigate(compareShareHash(), true);
      return;
    }

    if (act === 'cmp-watch') {
      var w = getWatch().filter(function (id) { return MAP.variety[id]; }).slice(0, 6);
      if (w.length >= 2) { state.cmpIds = w; navigate(compareShareHash(), true); }
      return;
    }

    if (act === 'cmp-copy-link') {
      var full = location.href.split('#')[0] + compareShareHash();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(full).then(function () {
          var old = btn.textContent;
          btn.textContent = '已复制链接 ✓';
          setTimeout(function () { btn.textContent = old; }, 1600);
        }).catch(function () { prompt('复制下方链接分享：', full); });
      } else {
        prompt('复制下方链接分享：', full);
      }
      return;
    }

    if (act === 'pick') {
      var id = btn.getAttribute('data-id');
      var i = state.cmpIds.indexOf(id);
      if (i >= 0) state.cmpIds.splice(i, 1);
      else if (state.cmpIds.length < 6) state.cmpIds.push(id);
      navigate(compareShareHash(), true);
      return;
    }

    if (act === 'cmp-clear') {
      state.cmpIds = [];
      navigate(compareShareHash(), true);
      return;
    }

    if (act === 'watch-compare') {
      var w2 = getWatch().filter(function (id) { return MAP.variety[id]; }).slice(0, 6);
      if (w2.length >= 2) { state.cmpIds = w2; navigate(compareShareHash()); }
      return;
    }

    if (act === 'watch-clear') {
      setWatch([]);
      routeKeep();
      return;
    }

    if (act === 'rank-tab') {
      state.rankTab = btn.getAttribute('data-v');
      routeKeep();
      return;
    }

    if (act === 'rank-period') {
      state.rankPeriod = btn.getAttribute('data-v');
      routeKeep();
      return;
    }

    if (act === 'rank-cat') {
      state.rankCat = btn.getAttribute('data-v');
      routeKeep();
      return;
    }

    if (act === 'specs-cat') {
      state.specsCat = btn.getAttribute('data-v');
      routeKeep();
      return;
    }

    if (act === 'csv') {
      exportCSV(btn.getAttribute('data-id'), false);
      return;
    }

    if (act === 'csv-range') {
      exportCSV(btn.getAttribute('data-id'), true);
      return;
    }
  }

  function onChange(ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var act = t.getAttribute('data-act');
    if (act === 'home-sort') {
      state.homeSort = t.value;
      routeKeep();
    } else if (act === 'cat-sort') {
      state.catSort = t.value;
      routeKeep();
    } else if (act === 'specs-source') {
      state.specsSource = t.value;
      routeKeep();
    }
  }

  function exportCSV(sid, onlyRange) {
    var s = MAP.series[sid];
    if (!s) return;
    var v = MAP.variety[s.varietyId] || {};
    var pts = onlyRange ? filterRange(s.points, state.range) : s.points;
    var lines = ['日期,价格,单位,品种,口径'];
    pts.forEach(function (p) {
      lines.push([p[0], p[1], s.unit, v.name || '', String(s.label || '').replace(/,/g, '；')].join(','));
    });
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = (v.name || s.varietyId) + '_' + s.id + (onlyRange ? '_' + state.range : '') + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }

  /* ------------------------------------------------------------ 主题/搜索 */

  function applyTheme(t) {
    var dark = t === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var b = document.getElementById('themeBtn');
    if (b) b.textContent = dark ? '☀' : '◐';
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark';
    var next = cur ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(LS_THEME, next); } catch (e) {}
    if (D.meta) routeKeep();
  }

  function searchHits(kw) {
    var k = kw.toLowerCase();
    var out = [];
    var seen = {};
    D.varieties.forEach(function (x) {
      if (matchVarietyQuery(x, k)) {
        seen[x.id] = true;
        out.push({ v: x, via: null });
      }
    });
    if (D.stocks && D.stocks.companies) {
      D.stocks.companies.forEach(function (c) {
        var hitCo = String(c.name).toLowerCase().indexOf(k) >= 0 ||
          String(c.code).toLowerCase().indexOf(k) >= 0;
        if (!hitCo) return;
        (c.varieties || []).forEach(function (vid) {
          var v = MAP.variety[vid];
          if (v && !seen[v.id]) {
            seen[v.id] = true;
            out.push({ v: v, via: c.name });
          }
        });
      });
    }
    return out.slice(0, 8);
  }

  function highlightSearchItem(box) {
    var btns = box.querySelectorAll('[data-goto]');
    btns.forEach(function (b, i) { b.classList.toggle('active', i === searchIdx); });
  }

  function bindSearch() {
    var q = document.getElementById('q');
    var box = document.getElementById('qres');
    if (!q || !box) return;

    q.addEventListener('input', function () {
      var kw = q.value.trim();
      searchIdx = -1;
      if (!kw) { box.hidden = true; box.innerHTML = ''; return; }
      var hits = searchHits(kw);
      if (!hits.length) {
        box.innerHTML = '<div class="search-empty">未找到匹配品种或上市公司</div>';
        box.hidden = false;
        return;
      }
      box.innerHTML = hits.map(function (it) {
        var x = it.v;
        var c = MAP.category[x.category] || {};
        var e = MAP.cat[x.defaultSeriesId];
        var via = it.via ? '<span class="sr-tag">(' + esc(it.via) + ')</span>' : '';
        var pHtml = e ? '<span class="sr-price ' + trendCls(e.changePct) + '">' + fmtNum(e.latest, e.unit) + '</span>' : '';
        return '<button data-goto="' + esc(x.id) + '">' +
          '<span class="sr-name">' + esc(x.name) + '</span>' + via +
          pHtml +
          '<span class="sr-meta">' + esc(c.name || '') + '</span></button>';
      }).join('');
      box.hidden = false;
    });

    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-goto]');
      if (!b) return;
      q.value = '';
      box.hidden = true;
      searchIdx = -1;
      navigate('#/variety/' + b.getAttribute('data-goto'));
    });

    document.addEventListener('click', function (ev) {
      if (!ev.target.closest || !ev.target.closest('#search')) box.hidden = true;
    });

    q.addEventListener('keydown', function (ev) {
      var btns = box.querySelectorAll('[data-goto]');
      if (ev.key === 'ArrowDown' && btns.length) {
        ev.preventDefault();
        searchIdx = (searchIdx + 1) % btns.length;
        highlightSearchItem(box);
      } else if (ev.key === 'ArrowUp' && btns.length) {
        ev.preventDefault();
        searchIdx = searchIdx <= 0 ? btns.length - 1 : searchIdx - 1;
        highlightSearchItem(box);
      } else if (ev.key === 'Enter') {
        var target = (searchIdx >= 0 && btns[searchIdx]) ? btns[searchIdx] : btns[0];
        if (target) target.click();
      } else if (ev.key === 'Escape') {
        box.hidden = true;
        searchIdx = -1;
        q.blur();
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        var tag = document.activeElement && document.activeElement.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          ev.preventDefault();
          q.focus();
          q.select();
        }
      }
    });
  }

  /* ---------------------------------------------------------------- 启动 */

  function updateChrome() {
    var ds = document.getElementById('datestamp');
    if (ds && D.meta) ds.innerHTML = '截至 <b>' + esc(D.meta.dataAsOf) + '</b>';
    var flag = document.getElementById('demoFlag');
    if (flag) flag.hidden = !(D.meta && D.meta.demoData);
    var ver = document.getElementById('ver');
    if (ver && D.meta) ver.textContent = D.meta.version;
  }

  function init() {
    var saved = 'light';
    try { saved = localStorage.getItem(LS_THEME) || 'light'; } catch (e) {}
    var forced = (location.hash.match(/[?&]theme=(dark|light)/) || [])[1];
    applyTheme(forced || saved);

    document.getElementById('themeBtn').addEventListener('click', toggleTheme);
    document.getElementById('menuBtn').addEventListener('click', function (ev) {
      ev.stopPropagation();
      document.getElementById('nav').classList.toggle('open');
    });

    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    window.addEventListener('hashchange', function () {
      var k = keepScrollFlag;
      keepScrollFlag = false;
      route({ keepScroll: k });
    });

    bindSearch();

    Promise.all([loadFastData(), loadStocks(), loadIntradayIndex()]).then(function () {
      buildMaps();
      updateChrome();
      route();
      setTimeout(function () { ensureSeries().catch(function () {}); }, 200);
    }).catch(function (err) {
      document.getElementById('view').innerHTML =
        '<div class="card"><div class="empty"><div class="big">!</div>数据加载失败<br>' +
        '<span class="gap-note">' + esc(err && err.message ? err.message : String(err)) + '</span><br>' +
        '<span class="gap-note">请确认 data/ 目录下 JSON 或 data/bundle.js 存在。</span></div></div>';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
