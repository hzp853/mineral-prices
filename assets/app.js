/* 矿产地质行情台 · 应用核心 v3.6
 * 自然地质图志 × 现代矿山调度台 × 物探遥测终端
 * 特性：遥测跑马灯、全局 Ctrl+K 指令检索舱、Canvas 地形 LiDAR 挂载、
 *       交互式五层地层柱、三视图行情总账、矿石标本主价台、双向条形涨跌榜、
 *       产业链预设对比与曲线显隐、口径字典 CSV 导出、地质图例手册。
 */
(function () {
  'use strict';

  var DAY = 86400000;
  var SITE_NAME = '矿产地质行情台';
  var FAST_FILES = ['meta', 'categories', 'varieties', 'sources', 'catalog'];
  var ALL_FILES = ['meta', 'categories', 'varieties', 'sources', 'series', 'catalog'];
  var LS_WATCH = 'mine.watchlist.v1';
  var LS_THEME = 'mine.theme';
  var LS_TICKER_HIDE = 'mine.ticker.hidden';
  var PAGE_SIZE = 30;

  var TRADING_CAL_SOURCES = { shfe: true, sge: true, czce: true, sina: true, 'sina-global': true, westmetall: true };

  var PAIR_MAP = {
    cu: 'lme-cu', 'lme-cu': 'cu',
    al: 'lme-al', 'lme-al': 'al',
    pb: 'lme-pb', 'lme-pb': 'pb',
    zn: 'lme-zn', 'lme-zn': 'zn',
    ni: 'lme-ni', 'lme-ni': 'ni',
    sn: 'lme-sn', 'lme-sn': 'sn',
    au: 'comex-au', 'comex-au': 'au',
    ag: 'comex-ag', 'comex-ag': 'ag'
  };

  var CMP_PRESETS = [
    { label: '基本金属', ids: ['cu', 'al', 'zn', 'ni'] },
    { label: '新能源锂硅链', ids: ['lithium-carbonate', 'industrial-silicon', 'polysilicon'] },
    { label: '黑色炉料', ids: ['iron-ore', 'ferrosilicon', 'mn-si', 'coking-coal'] },
    { label: '贵金属与铂族', ids: ['au', 'ag', 'pt', 'pd'] },
    { label: '稀土与钨钼', ids: ['pr-nd-oxide', 'dy-oxide', 'tungsten-conc', 'moly-conc'] },
    { label: '沪伦铜铝', ids: ['cu', 'lme-cu', 'al', 'lme-al'] }
  ];

  var D = { meta: null, categories: [], varieties: [], sources: [], series: null, catalog: [], stocks: null };
  var MAP = { category: {}, variety: {}, source: {}, series: {}, cat: {} };

  var state = {
    range: '365',
    homeSort: 'chg-desc',
    homeCat: 'all',
    homeQuery: '',
    homeView: 'table', /* table | cards | heat */
    catSort: 'chg-desc',
    rankTab: 'up',
    rankPeriod: 'latest',
    rankCat: 'all',
    cmpIds: ['cu', 'al', 'iron-ore'],
    cmpHidden: {},
    cmpRange: '365',
    cmpAlign: true,
    specsCat: 'all',
    specsSource: 'all',
    specsTrust: 'all',
    specsAbnormal: false,
    specsQuery: '',
    ma: [],
    markExtremes: true,
    histPage: 1,
    histAll: false,
    histFilter: '',
    intraday: null,
    intradayError: null,
    geoCat: 'all',
    geoScope: 'all',
    geoGenesis: 'all',
    geoQuery: '',
    geoView: 'cards',
    geoGridIdx: {}
  };

  var chartObj = null;
  var ivChart = null;
  var pendingChart = null;
  var keepScrollFlag = false;
  var curRoute = null;
  var seriesPromise = null;
  var bundlePromise = null;
  var cmdIdx = 0;

  /* ---------------------------------------------------------------- 工具函数 */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 清洗上游数据文本中的常见 HTML 实体（如 &ge; -> ≥） */
  function cleanText(s) {
    return String(s == null ? '' : s)
      .replace(/&ge;/g, '≥').replace(/&le;/g, '≤')
      .replace(/&deg;/g, '°').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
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
    shfe: '上期所', dce: '大商所', czce: '郑商所', gfex: '广期所', sge: '上金所',
    sina: '新浪期货', 'sina-global': '新浪外盘', cnmn: '有色网', ccmn: '长江现货', kekuang: '科矿网',
    westmetall: 'LME·WM', '100ppi': '生意社',
    smm: 'SMM', baiinfo: '百川盈孚', kq81: '矿权资源网', manual: '内部录入'
  };
  function srcShort(id) { return SRC_SHORT[id] || (MAP.source[id] && MAP.source[id].name) || id || '—'; }

  var FREQ_NAME = { daily: '日频', weekly: '周频', monthly: '月频', irregular: '不定期', manual: '不定期' };
  function freqName(f) { return FREQ_NAME[f] || f || '—'; }

  var TYPE_NAME = { exchange: '交易所 / 官方', agency: '商业机构', media: '行业媒体 / 报价网', manual: '内部录入' };
  function typeName(t) { return TYPE_NAME[t] || t || '—'; }

  var FRESH_NAME = { normal: '正常', stale: '滞后', stopped: '停报' };

  function isTradingCalendar(sourceId) { return !!TRADING_CAL_SOURCES[sourceId]; }

  function trustBadge(e) {
    if (!e) return '';
    var t = String(e.trust || 'D').toUpperCase();
    return '<span class="trust-pair" title="数据可信度 ' + t + ' 级，来源：' + esc(srcShort(e.sourceId)) + '">' +
      '<span class="badge badge-' + t.toLowerCase() + '">' + esc(t) + '</span>' +
      '<span>' + esc(srcShort(e.sourceId)) + '</span></span>';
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

  function divBarHtml(val, maxAbs) {
    var cls = trendCls(val);
    var pctStr = (arrow(val) ? arrow(val) + ' ' : '') + fmtPct(val);
    var w = (val != null && isFinite(val) && maxAbs > 0) ? Math.min(50, (Math.abs(val) / maxAbs) * 50) : 0;
    var fill = (cls === 'up' || cls === 'down') && w > 0.6
      ? '<span class="div-fill ' + cls + '" style="width:' + w.toFixed(1) + '%"></span>'
      : '';
    return '<span class="div-cell">' +
      '<span class="div-track" aria-hidden="true">' + fill + '</span>' +
      '<span class="' + pillCls(val) + '">' + pctStr + '</span></span>';
  }

  /* ------------------------------------------------------------ 本地存储 */

  function getWatch() {
    try {
      var a = JSON.parse(localStorage.getItem(LS_WATCH) || '[]');
      return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string'; }) : [];
    } catch (e) { return []; }
  }
  function setWatch(arr) { try { localStorage.setItem(LS_WATCH, JSON.stringify(arr)); } catch (e) {} }
  function isWatched(id) { return getWatch().indexOf(id) >= 0; }
  function toggleWatch(id) {
    var a = getWatch();
    var i = a.indexOf(id);
    if (i >= 0) a.splice(i, 1); else a.push(id);
    setWatch(a);
    return i < 0;
  }

  /* -------------------------------------------------------------- 数据加载 */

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
    }).catch(function () { return loadBundle(); });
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
      return loadBundle().then(function () { buildSeriesMap(); return D.series; });
    });
    return seriesPromise;
  }

  function loadStocks() {
    if (D.stocks) return Promise.resolve(D.stocks);
    return fetch('data/stocks.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('stocks ' + r.status);
      return r.json();
    }).then(function (j) { D.stocks = j; }).catch(function () {
      if (window.__MINE_BUNDLE__ && window.__MINE_BUNDLE__.stocks) D.stocks = window.__MINE_BUNDLE__.stocks;
    });
  }

  function loadIntradayIndex() {
    if (intradayIndex) return Promise.resolve(intradayIndex);
    return fetch('data/intraday/index.json', { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('no intraday index');
      return r.json();
    }).then(function (j) { intradayIndex = j; }).catch(function () {
      intradayIndex = (window.__MINE_BUNDLE__ && window.__MINE_BUNDLE__.intradayIndex) || null;
    });
  }

  function buildSeriesMap() {
    MAP.series = {};
    if (Array.isArray(D.series)) D.series.forEach(function (s) { MAP.series[s.id] = s; });
  }

  function buildMaps() {
    MAP.category = {}; MAP.variety = {}; MAP.source = {}; MAP.cat = {};
    D.categories.forEach(function (c) { MAP.category[c.id] = c; });
    D.varieties.forEach(function (v) { MAP.variety[v.id] = v; });
    D.sources.forEach(function (s) { MAP.source[s.id] = s; });
    D.catalog.forEach(function (e) { MAP.cat[e.seriesId] = e; });
    buildSeriesMap();
  }

  /* ------------------------------------------------------------ 顶部遥测跑马灯 */

  function renderTicker() {
    var track = document.getElementById('tickerTrack');
    if (!track || !D.catalog.length) return;
    var active = D.catalog.filter(function (e) { return e.freshness !== 'stopped'; });
    /* 优先主力期货与高波动在报品种，最多 18 条 */
    active.sort(function (a, b) {
      var va = MAP.variety[a.varietyId], vb = MAP.variety[b.varietyId];
      var fa = (va && va.hasFutures) ? 1 : 0;
      var fb = (vb && vb.hasFutures) ? 1 : 0;
      if (fb !== fa) return fb - fa;
      return Math.abs(b.changePct || 0) - Math.abs(a.changePct || 0);
    });
    var list = active.slice(0, 18);
    var buildItems = function () {
      return list.map(function (e) {
        var v = MAP.variety[e.varietyId];
        var sp = window.MineGeo ? MineGeo.specimenOf(v) : { sym: '' };
        var cls = trendCls(e.changePct);
        return '<a class="tk-item" href="#/variety/' + esc(e.varietyId) + '">' +
          '<span class="tk-sym">' + esc(sp.sym) + '</span>' +
          '<span class="tk-name">' + esc(e.varietyName) + '</span>' +
          '<span class="tk-price">' + fmtNum(e.latest, e.unit) + '</span>' +
          '<span class="tk-chg ' + cls + '">' + (arrow(e.changePct) ? arrow(e.changePct) + ' ' : '') + fmtPct(e.changePct) + '</span>' +
          '</a>';
      }).join('');
    };
    /* 双份拼接实现无缝无限滚动 */
    var seg = buildItems();
    track.innerHTML = seg + seg;
  }

  function bindTickerControls() {
    var bar = document.getElementById('tickerBar');
    var pauseBtn = document.getElementById('tickerPauseBtn');
    var hideBtn = document.getElementById('tickerHideBtn');
    var showBtn = document.getElementById('tickerShowBtn');
    if (!bar) return;

    function setHidden(hidden) {
      bar.classList.toggle('collapsed', hidden);
      if (showBtn) showBtn.hidden = !hidden;
      try { localStorage.setItem(LS_TICKER_HIDE, hidden ? '1' : '0'); } catch (e) {}
    }

    try { if (localStorage.getItem(LS_TICKER_HIDE) === '1') setHidden(true); } catch (e) {}

    if (pauseBtn) {
      pauseBtn.addEventListener('click', function () {
        var p = bar.classList.toggle('paused');
        pauseBtn.textContent = p ? '继续' : '暂停';
      });
    }
    if (hideBtn) hideBtn.addEventListener('click', function () { setHidden(true); });
    if (showBtn) showBtn.addEventListener('click', function () { setHidden(false); });
  }

  /* ------------------------------------------------------------ 股票 & 分时 */

  function companiesOf(vid) {
    if (!D.stocks || !D.stocks.companies) return [];
    return D.stocks.companies.filter(function (c) { return c.varieties && c.varieties.indexOf(vid) >= 0; });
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
        '<td data-label="公司"><div><b>' + esc(c.name) + '</b> <span class="tag">' + mktLabel(c) + '</span></div>' + tags + '</td>' +
        '<td data-label="代码" class="muted mono">' + esc(c.code.replace(/^(sh|sz|hk)/, '')) + '</td>' +
        '<td data-label="最新价">' + fmtNum(c.price, '') + ' <span class="price-unit">' + (c.currency === 'HKD' ? '港元' : '元') + '</span></td>' +
        '<td data-label="涨跌" class="' + cls + '">' + (c.change == null ? '—' : fmtSigned(c.change, '')) + '</td>' +
        '<td data-label="涨跌幅" class="' + cls + '"><span class="' + pillCls(c.changePct) + '">' +
          (c.changePct == null ? '—' : (arrow(c.changePct) ? arrow(c.changePct) + ' ' : '') + fmtPct(c.changePct)) + '</span></td>' +
        '</tr>';
    }).join('');
    return '<div class="card" style="overflow:hidden" data-reveal>' +
      '<div class="toolbar" style="padding:12px 14px 0;margin-bottom:10px">' +
      '<strong style="font-size:13.5px">相关上市矿企</strong>' +
      '<span class="gap-note">共 ' + list.length + ' 家，行情更新于 ' + esc(stamp) + '</span>' +
      '<span class="spacer"></span>' +
      '<span class="gap-note">股价来自新浪财经，与矿产品报价不同源、不同口径</span>' +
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
    var arr = [], tradeDate = null, prevClose = null;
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
      if (!parsed) cb(new Error('返回数据为空')); else cb(null, parsed);
    };
    script.onerror = function () { if (!done) { done = true; cleanup(); cb(new Error('网络请求失败')); } };
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://stock2.finance.sina.com.cn/futures/api/jsonp.php/var%20' + name +
      '=/InnerFuturesNewService.getMinLine?symbol=' + encodeURIComponent(meta.symbol) + '&_=' + Date.now();
    document.head.appendChild(script);
    setTimeout(function () { if (!done) { done = true; cleanup(); cb(new Error('连接超时')); } }, 12000);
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
      if (loc.query.r && ['30', '90', '365', 'all'].indexOf(loc.query.r) >= 0) state.cmpRange = loc.query.r;
      if (loc.query.align === '0' || loc.query.align === '1') state.cmpAlign = loc.query.align === '1';
    }
  }

  function cleanupChartsAndTimers(loc) {
    if (chartObj) { chartObj.destroy(); chartObj = null; }
    if (ivChart) { ivChart.destroy(); ivChart = null; }
    if (intradayTimer) { clearInterval(intradayTimer); intradayTimer = null; }
    if (window.MineTerrain) MineTerrain.destroyAll();
    if (window.MineMotion && MineMotion.destroyScrollSpy) MineMotion.destroyScrollSpy();
    pendingChart = null;
    if (loc.name !== 'variety') {
      state.intraday = null;
      state.intradayError = null;
    } else if (curRoute && (curRoute.name !== 'variety' || curRoute.arg !== loc.arg)) {
      state.intraday = null;
      state.intradayError = null;
      state.histPage = 1;
      state.histAll = false;
      state.histFilter = '';
    }
  }

  function needsSeries(name) { return name === 'variety' || name === 'compare' || name === 'specs'; }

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
    var skipSeriesForGeo = loc.name === 'variety' && loc.query && loc.query.tab === 'geo';
    if (needsSeries(loc.name) && !skipSeriesForGeo && !Array.isArray(D.series)) {
      view.innerHTML = '<div class="card"><div class="empty" style="padding:56px 20px">' +
        '<div class="empty-title">正在读取历史价格序列</div>' +
        '<div class="empty-desc">首次打开详情、对比或口径页时载入完整历史数据。</div></div></div>';
      ensureSeries().then(function () {
        if (curRoute && curRoute.name === loc.name && curRoute.arg === loc.arg) route({ keepScroll: keep });
      }).catch(function (err) {
        view.innerHTML = '<div class="card"><div class="empty">' +
          '<div class="empty-title">未能加载历史价格序列</div>' +
          '<div class="empty-desc">原因：' + esc(err && err.message ? err.message : String(err)) + '。</div>' +
          '<div class="empty-actions"><button class="btn btn-sm btn-primary" data-act="reload-page">重新加载数据</button></div>' +
          '</div></div>';
      });
      return;
    }

    var html;
    switch (loc.name) {
      case 'home': html = pageHome(); break;
      case 'category': html = pageCategory(loc.arg); break;
      case 'variety': html = pageVariety(loc.arg, loc.query); break;
      case 'compare': html = pageCompare(); break;
      case 'geology': html = loc.arg ? pageGeologyDetail(loc.arg) : pageGeology(); break;
      case 'watchlist': html = pageWatchlist(); break;
      case 'ranking': html = pageRanking(); break;
      case 'specs': html = pageSpecs(); break;
      case 'about': html = pageAbout(); break;
      default: html = pageNotFound('找不到请求的页面');
    }

    if (keep) {
      view.classList.remove('geo-enter');
      view.innerHTML = html;
    } else {
      view.innerHTML = html;
      view.classList.remove('geo-enter');
      void view.offsetWidth;
      view.classList.add('geo-enter');
      if (window.MineMotion) MineMotion.swingCompass();
    }
    afterRender(loc, keep);
    if (keep) window.scrollTo(0, y); else window.scrollTo(0, 0);
  }

  function navigate(hash, keep) {
    if (keep) keepScrollFlag = true;
    if (location.hash === hash) route({ keepScroll: keep });
    else location.hash = hash;
  }
  function routeKeep() { route({ keepScroll: true }); }

  function pageTitle(loc) {
    var base = SITE_NAME;
    if (loc.name === 'variety' && MAP.variety[loc.arg]) {
      var suffix = (loc.query && loc.query.tab === 'geo') ? ' 地质档案' : '';
      return MAP.variety[loc.arg].name + suffix + ' · ' + base;
    }
    if (loc.name === 'category' && MAP.category[loc.arg]) return MAP.category[loc.arg].name + ' · ' + base;
    if (loc.name === 'geology' && loc.arg && window.MineGeoAtlas && MineGeoAtlas.getProfile(loc.arg)) {
      return MineGeoAtlas.getProfile(loc.arg).name + ' 地质档案 · ' + base;
    }
    var n = { home: '矿脉行情总览', compare: '多品种对比', geology: '矿产地质手册', watchlist: '我的自选', ranking: '涨跌榜', specs: '口径字典', about: '图例与说明' }[loc.name];
    return n ? n + ' · ' + base : base;
  }

  function setActiveNav(loc) {
    var map = { home: 'home', category: 'home', variety: 'home', compare: 'compare', geology: 'geology', watchlist: 'watchlist', ranking: 'ranking', specs: 'specs', about: 'about' };
    var key = map[loc.name] || '';
    document.querySelectorAll('#nav a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-route') === key);
    });
    var nav = document.getElementById('nav');
    if (nav) nav.classList.remove('open');
    var mb = document.getElementById('menuBtn');
    if (mb) mb.setAttribute('aria-expanded', 'false');
  }

  /* ------------------------------------------------------------ 通用片段与计算 */

  function crumb(items) {
    var h = '<div class="crumb">';
    items.forEach(function (it, i) {
      if (i) h += ' <span class="sep">/</span> ';
      h += it[1] ? '<a href="' + it[1] + '">' + esc(it[0]) + '</a>' : '<span>' + esc(it[0]) + '</span>';
    });
    return h + '</div>';
  }

  function stat(label, valueHtml) {
    return '<div class="stat"><div class="stat-label">' + esc(label) + '</div><div class="stat-value">' + valueHtml + '</div></div>';
  }

  function rangeSeg(act, cur, items) {
    var opts = items || [['7', '7天'], ['30', '30天'], ['90', '90天'], ['365', '1年'], ['all', '全部']];
    return '<div class="seg">' + opts.map(function (o) {
      return '<button data-act="' + act + '" data-v="' + o[0] + '"' + (cur === o[0] ? ' class="active"' : '') + '>' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  function specShort(s) {
    var sp = s.spec || {};
    var parts = [];
    if (sp.grade) parts.push(sp.grade);
    if (sp.region) parts.push(sp.region);
    if (sp.currency && sp.currency !== 'CNY') parts.push(sp.currency);
    return parts.join(' / ') || s.label || s.id;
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
    if (Array.isArray(D.series)) return D.series.filter(function (s) { return s.varietyId === vid; }).length;
    return D.catalog.filter(function (e) { return e.varietyId === vid; }).length;
  }

  function matchVarietyQuery(v, kw) {
    if (!kw) return true;
    var k = kw.toLowerCase();
    if (String(v.name).toLowerCase().indexOf(k) >= 0) return true;
    if (String(v.id).toLowerCase().indexOf(k) >= 0) return true;
    var sp = window.MineGeo ? MineGeo.specimenOf(v) : null;
    if (sp && sp.sym.toLowerCase().indexOf(k) >= 0) return true;
    return (v.aliases || []).some(function (a) { return String(a).toLowerCase().indexOf(k) >= 0; });
  }

  function sortableTh(label, ascKey, descKey, curSort, actName) {
    var isAsc = curSort === ascKey, isDesc = curSort === descKey;
    var active = isAsc || isDesc;
    var next = isDesc ? ascKey : descKey;
    var ind = isDesc ? '▼' : (isAsc ? '▲' : '⇅');
    return '<th class="sortable' + (active ? ' active' : '') + '" data-act="' + actName + '" data-v="' + next + '">' +
      esc(label) + '<span class="sort-ind">' + ind + '</span></th>';
  }

  function sortOptions(cur) {
    var opts = [
      ['chg-desc', '单期涨幅 高 → 低'],
      ['chg-asc', '单期涨幅 低 → 高'],
      ['chg30-desc', '近 30 日 高 → 低'],
      ['chg30-asc', '近 30 日 低 → 高'],
      ['price-desc', '最新价 高 → 低'],
      ['name', '品种名称 A → Z'],
      ['date', '数据截至 新 → 旧']
    ];
    return opts.map(function (o) {
      return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + o[1] + '</option>';
    }).join('');
  }

  function numVal(v, fallback) { return (v != null && isFinite(v)) ? v : fallback; }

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

  /* -------------------------------------------------------------- 标本卡与侧栏 */

  function varCard(v) {
    if (!v) return '';
    var e = MAP.cat[v.defaultSeriesId];
    if (!e) return '';
    var cls = trendCls(e.changePct);
    var nSer = varietySeriesCount(v.id);
    return '<a class="var-card" href="#/variety/' + esc(v.id) + '">' +
      '<div class="top">' + (window.MineGeo ? MineGeo.chemBadgeHtml(v) : '') +
      '<span class="nm">' + esc(v.name) + '</span>' +
      '<span class="right">' + (nSer > 1 ? '<span class="tag">' + nSer + ' 口径</span>' : '') +
      starBtn(v.id, isWatched(v.id)) + '</span></div>' +
      '<div class="price-line"><span class="price ' + cls + '">' + fmtNum(e.latest, e.unit) + '</span>' +
      '<span class="u">' + esc(e.unit) + '</span></div>' +
      '<div class="chg ' + cls + '">' + arrow(e.changePct) + ' ' + fmtSigned(e.change, e.unit) +
      '（' + fmtPct(e.changePct) + '）</div>' +
      '<div class="spark" data-spark="' + esc(e.seriesId) + '"></div>' +
      '<div class="foot">' + trustBadge(e) +
      (e.chg30d != null ? '<span class="' + trendCls(e.chg30d) + '" style="margin-left:auto">30日 ' + fmtPct(e.chg30d) + '</span>' : '<span style="margin-left:auto"></span>') +
      freshBadge(e.freshness) + '</div>' +
      '</a>';
  }

  function asideRank(title, list) {
    var body = list.map(function (e, i) {
      var v = MAP.variety[e.varietyId];
      return '<a class="aside-row" href="#/variety/' + esc(e.varietyId) + '">' +
        '<span class="rank">' + (i + 1) + '</span>' +
        (v && window.MineGeo ? MineGeo.chemBadgeHtml(v) : '') +
        '<span class="nm">' + esc(e.varietyName) + '</span>' +
        '<span class="num ' + trendCls(e.changePct) + '">' + fmtPct(e.changePct) + '</span>' +
        '</a>';
    }).join('');
    if (!body) body = '<div class="aside-row"><span class="nm muted">暂无数据</span></div>';
    return '<div class="card aside-card"><div class="aside-head"><span>' + esc(title) + '</span></div>' +
      '<div class="aside-body">' + body + '</div></div>';
  }

  function asideHealth() {
    var n = 0, s = 0, p = 0, warns = [];
    D.catalog.forEach(function (e) {
      if (e.freshness === 'stopped') { p++; warns.push(e); }
      else if (e.freshness === 'stale') { s++; warns.push(e); }
      else n++;
    });
    var listHtml = warns.slice(0, 6).map(function (e) {
      return '<a class="aside-row" href="#/variety/' + esc(e.varietyId) + '">' +
        '<span class="nm">' + esc(e.varietyName) + '</span>' +
        '<span class="gap-note" style="margin-right:6px">' + esc(e.asOf.slice(5)) + '</span>' +
        freshBadge(e.freshness) + '</a>';
    }).join('');
    return '<div class="card aside-card"><div class="aside-head"><span>新鲜度巡检</span><a href="#/specs" style="font-size:11.5px;color:var(--accent);font-weight:600">全部明细</a></div>' +
      '<div class="aside-body">' + (listHtml || '<div class="aside-row"><span class="nm muted">全部序列更新正常</span></div>') + '</div></div>';
  }

  /* ---------------------------------------------------------------- 旗舰首页 */

  function heatClass(e) {
    if (e.freshness === 'stopped') return 'heat-stopped';
    var p = e.changePct;
    if (p == null || !isFinite(p) || Math.abs(p) < 0.05) return '';
    if (p >= 2) return 'heat-up-hi';
    if (p > 0) return 'heat-up-lo';
    if (p <= -2) return 'heat-down-hi';
    return 'heat-down-lo';
  }

  function heatTileHtml(e) {
    var v = MAP.variety[e.varietyId];
    var cls = trendCls(e.changePct);
    return '<a class="heat-tile ' + heatClass(e) + '" href="#/variety/' + esc(e.varietyId) + '">' +
      '<div class="ht-top"><span class="ht-name">' + (v && window.MineGeo ? MineGeo.chemBadgeHtml(v) : '') + esc(e.varietyName) + '</span>' +
      '<span class="ht-pct ' + cls + '">' + fmtPct(e.changePct) + '</span></div>' +
      '<div class="ht-price">' + fmtNum(e.latest, e.unit) + '<span class="ht-unit">' + esc(e.unit) + '</span></div>' +
      '<div class="ht-spark" data-spark="' + esc(e.seriesId) + '"></div>' +
      '<div class="ht-foot"><span>' + esc(e.asOf.slice(5)) + '</span>' + freshBadge(e.freshness) + '</div>' +
      '</a>';
  }

  function sectorBlockHtml(cat, items) {
    var sorted = items.slice().sort(function (a, b) { return Math.abs(b.changePct || 0) - Math.abs(a.changePct || 0); });
    var active = items.filter(function (e) { return e.freshness !== 'stopped'; });
    var stoppedCnt = items.length - active.length;
    var u = active.filter(function (e) { return e.changePct > 0; }).length;
    var d = active.filter(function (e) { return e.changePct < 0; }).length;
    return '<section class="sector-block" data-reveal>' +
      '<div class="sector-head">' +
      '<h2>' + (window.MineGeo ? MineGeo.iconHtml(cat.id) : '') + esc(cat.name) +
      '<span class="sector-meta">' + items.length + ' 品种，涨 ' + u + ' 跌 ' + d + (stoppedCnt ? '，停报 ' + stoppedCnt : '') + '</span></h2>' +
      '<a class="more" href="#/category/' + esc(cat.id) + '" style="font-size:12px;color:var(--accent);font-weight:600">进入分类页</a>' +
      '</div>' +
      '<div class="heat-grid">' + sorted.map(heatTileHtml).join('') + '</div></section>';
  }

  function pageHome() {
    var up = 0, down = 0, flat = 0, normal = 0, stale = 0, stopped = 0;
    var active = [];
    D.catalog.forEach(function (e) {
      if (e.freshness === 'stopped') stopped++;
      else if (e.freshness === 'stale') stale++;
      else normal++;

      if (e.freshness !== 'stopped') {
        if (e.changePct > 0) up++;
        else if (e.changePct < 0) down++;
        else flat++;
        if (e.changePct != null && isFinite(e.changePct)) active.push(e);
      }
    });
    var activeTot = active.length || 1;
    var top = active.slice().sort(function (a, b) { return b.changePct - a.changePct; });
    var bot = active.slice().sort(function (a, b) { return a.changePct - b.changePct; });
    var watchIds = getWatch().filter(function (id) { return !!MAP.variety[id]; });
    var cats = D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });

    var h = '';
    var demoCount = D.catalog.filter(function (e) { return e.demo === true; }).length;
    if (demoCount > 0) {
      h += '<div class="notice"><strong>演示数据提示：</strong>当前包含 ' + demoCount + ' 条演示序列（行内已标「示例」）。</div>';
    }

    /* --- 1. 自然地貌 × 工程几何主视口 --- */
    h += '<section class="terrain-hero" aria-label="矿脉行情与地质剖面总览">';
    h += '<div class="hero-photo" aria-hidden="true"></div>';
    h += '<canvas class="terrain-canvas" data-terrain="hero" aria-hidden="true"></canvas>';
    h += '<div class="terrain-hero-body">';

    /* 左侧：标题 + 交互式五层地层柱状剖面 */
    h += '<div class="th-left">';
    h += '<div><div class="th-head"><h1 class="th-title">矿产行情与地质勘查总览</h1>' +
      '<span class="th-stamp">AS OF ' + (D.meta ? esc(D.meta.dataAsOf) : '—') + '</span></div>' +
      '<p class="th-fact">收录 ' + D.varieties.length + ' 个行情品种、' +
      (window.MineGeoAtlas ? MineGeoAtlas.allProfiles().length : 25) + ' 份规范地质档案与 ' + D.sources.length +
      ' 家公开来源；各口径独立成线，缺失日按断层断开不插值，停报序列不参与涨跌统计。</p></div>';

    h += '<div class="strata-stage">';
    h += '<div class="strata-stage-head"><span><strong>五矿种地层剖面</strong>（点击岩层直接过滤下方行情）</span>' +
      (state.homeCat !== 'all' ? '<button class="btn btn-sm" data-act="home-cat" data-v="all">恢复全部矿种</button>' : '<span class="gap-note">在报分母 ' + active.length + ' 条，停报 ' + stopped + ' 条</span>') +
      '</div>';

    h += '<div class="strata-col">';
    cats.forEach(function (c) {
      var items = D.catalog.filter(function (e) { return e.category === c.id; });
      var actItems = items.filter(function (e) { return e.freshness !== 'stopped'; });
      var stCnt = items.length - actItems.length;
      var cu = actItems.filter(function (e) { return e.changePct > 0; }).length;
      var cd = actItems.filter(function (e) { return e.changePct < 0; }).length;
      var cf = Math.max(0, actItems.length - cu - cd);
      var ctot = actItems.length || 1;
      var lead = actItems.slice().sort(function (a, b) { return Math.abs(b.changePct || 0) - Math.abs(a.changePct || 0); })[0];
      var isOn = state.homeCat === c.id;

      h += '<button type="button" class="strata-layer lith-' + esc(c.id) + ' geo-cat-' + esc(c.id) + (isOn ? ' active' : '') +
        '" data-act="home-cat" data-v="' + (isOn ? 'all' : esc(c.id)) + '">' +
        '<div class="sl-top"><span class="sl-name">' + (window.MineGeo ? MineGeo.iconHtml(c.id) : '') + esc(c.name) + '</span>' +
        '<span class="sl-cnt">' + items.length + '</span></div>' +
        '<div class="sl-bar" aria-hidden="true">' +
        '<span class="breadth-up" style="width:' + (cu / ctot * 100).toFixed(1) + '%"></span>' +
        '<span class="breadth-flat" style="width:' + (cf / ctot * 100).toFixed(1) + '%"></span>' +
        '<span class="breadth-down" style="width:' + (cd / ctot * 100).toFixed(1) + '%"></span></div>' +
        '<div class="sl-ud"><span class="up">涨 ' + cu + '</span><span class="down">跌 ' + cd + '</span>' +
        (stCnt ? '<span class="flat">停 ' + stCnt + '</span>' : '') + '</div>' +
        '<div class="sl-lead">' + (lead
          ? '<span>' + esc(lead.varietyName) + '</span><span class="num ' + trendCls(lead.changePct) + '">' + fmtPct(lead.changePct) + '</span>'
          : '<span>' + (stCnt ? '全部已停报' : '暂无异动') + '</span>') + '</div>' +
        '</button>';
    });
    h += '</div>';

    h += '<div class="breadth-row">' +
      '<span>在报涨跌结构</span>' +
      '<div class="breadth-bar" aria-hidden="true">' +
      '<span class="breadth-up" style="width:' + (up / activeTot * 100).toFixed(1) + '%"></span>' +
      '<span class="breadth-flat" style="width:' + (flat / activeTot * 100).toFixed(1) + '%"></span>' +
      '<span class="breadth-down" style="width:' + (down / activeTot * 100).toFixed(1) + '%"></span>' +
      '</div>' +
      '<span class="up">上涨 <b>' + up + '</b></span>' +
      '<span class="down">下跌 <b>' + down + '</b></span>' +
      '<span class="flat">持平 <b>' + flat + '</b></span>' +
      '</div>';
    h += '</div></div>';

    /* 右侧：今日矿情遥测舱 */
    var leadUp = top[0], leadDn = bot[0];
    h += '<div class="th-right">';
    h += '<div class="telemetry-head"><span>今日矿情遥测</span><span class="telemetry-live"><i></i>SURVEY DESK</span></div>';
    h += '<div class="mover-pair">';
    if (leadUp) {
      h += '<a class="mover-box up-box" href="#/variety/' + esc(leadUp.varietyId) + '">' +
        '<div class="mb-k"><span>本期领涨</span><span>' + esc(leadUp.asOf.slice(5)) + '</span></div>' +
        '<div class="mb-v"><span>' + esc(leadUp.varietyName) + '</span><span class="up num">' + fmtPct(leadUp.changePct) + '</span></div>' +
        '<div class="mb-p">' + fmtNum(leadUp.latest, leadUp.unit) + ' ' + esc(leadUp.unit) + '</div></a>';
    }
    if (leadDn) {
      h += '<a class="mover-box down-box" href="#/variety/' + esc(leadDn.varietyId) + '">' +
        '<div class="mb-k"><span>本期领跌</span><span>' + esc(leadDn.asOf.slice(5)) + '</span></div>' +
        '<div class="mb-v"><span>' + esc(leadDn.varietyName) + '</span><span class="down num">' + fmtPct(leadDn.changePct) + '</span></div>' +
        '<div class="mb-p">' + fmtNum(leadDn.latest, leadDn.unit) + ' ' + esc(leadDn.unit) + '</div></a>';
    }
    h += '</div>';

    h += '<div class="health-panel">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text-2)">' +
      '<span>序列新鲜度监测（点击筛选）</span><a href="#/ranking" style="color:var(--accent);font-weight:600">涨跌榜</a></div>' +
      '<div class="health-kpis">' +
      '<button type="button" class="hk-btn" data-act="home-cat" data-v="all"><span>正常更新</span><b style="color:var(--moss)">' + normal + '</b></button>' +
      '<button type="button" class="hk-btn" data-act="home-cat" data-v="stale"><span>滞后预警</span><b style="color:var(--warn)">' + stale + '</b></button>' +
      '<button type="button" class="hk-btn" data-act="home-cat" data-v="stopped"><span>已停报</span><b style="color:var(--stale)">' + stopped + '</b></button>' +
      '</div></div>';

    h += '</div></div><div class="caliper-rule" aria-hidden="true"></div></section>';

    /* --- 2. 我的自选速览 --- */
    if (watchIds.length) {
      h += '<div class="section-head"><h2>我的自选</h2><span class="hint">已固定 ' + watchIds.length + ' 个常看矿种</span>' +
        '<a class="more" href="#/watchlist">管理自选</a></div>';
      h += '<div class="watch-strip">';
      watchIds.slice(0, 6).forEach(function (vid) {
        var v = MAP.variety[vid], e = v && MAP.cat[v.defaultSeriesId];
        if (!v || !e) return;
        var cls = trendCls(e.changePct);
        h += '<a class="watch-mini" href="#/variety/' + esc(v.id) + '">' +
          '<div class="wm-top"><span style="display:inline-flex;align-items:center;gap:5px">' +
          (window.MineGeo ? MineGeo.chemBadgeHtml(v) : '') + esc(v.name) + '</span>' + freshBadge(e.freshness) + '</div>' +
          '<div class="wm-val"><span class="wm-p ' + cls + '">' + fmtNum(e.latest, e.unit) + '</span>' +
          '<span class="wm-u">' + esc(e.unit) + '</span></div>' +
          '<div class="wm-sub ' + cls + '"><span>' + arrow(e.changePct) + ' ' + fmtPct(e.changePct) + '</span>' +
          '<span class="muted" style="font-weight:400">' + esc(e.asOf.slice(5)) + '</span></div></a>';
      });
      h += '</div>';
    }

    /* --- 3. 主行情工作区（三视图无缝切换：编录总表 / 矿石标本卡 / 板块热力） --- */
    var rows = D.varieties.filter(function (v) {
      var e0 = MAP.cat[v.defaultSeriesId];
      if (!e0) return false;
      if (state.homeCat === 'watch') { if (!isWatched(v.id)) return false; }
      else if (state.homeCat === 'stale') { if (e0.freshness !== 'stale') return false; }
      else if (state.homeCat === 'stopped') { if (e0.freshness !== 'stopped') return false; }
      else if (state.homeCat !== 'all' && v.category !== state.homeCat) return false;
      return matchVarietyQuery(v, state.homeQuery);
    }).map(function (v) { return { v: v, e: MAP.cat[v.defaultSeriesId] }; });
    rows = sortRows(rows, state.homeSort);

    var maxAbs = 1;
    rows.forEach(function (r) {
      if (r.e.changePct != null && isFinite(r.e.changePct) && Math.abs(r.e.changePct) > maxAbs) {
        maxAbs = Math.abs(r.e.changePct);
      }
    });

    h += '<div class="section-head"><h2>全站矿产品行情编录</h2>' +
      '<span class="hint">当前匹配 ' + rows.length + ' / ' + D.varieties.length + ' 个矿种</span>' +
      '<div class="seg" style="margin-left:auto" role="tablist" aria-label="行情展示视图">' +
      '<button data-act="home-view" data-v="table"' + (state.homeView === 'table' ? ' class="active"' : '') + '>编录总表</button>' +
      '<button data-act="home-view" data-v="cards"' + (state.homeView === 'cards' ? ' class="active"' : '') + '>标本阵列</button>' +
      '<button data-act="home-view" data-v="heat"' + (state.homeView === 'heat' ? ' class="active"' : '') + '>板块热力</button>' +
      '</div></div>';

    var chips = '<div class="chip-bar">' +
      '<button class="chip' + (state.homeCat === 'all' ? ' active' : '') + '" data-act="home-cat" data-v="all">全部 (' + D.varieties.length + ')</button>';
    cats.forEach(function (c) {
      var cnt = D.varieties.filter(function (v) { return v.category === c.id; }).length;
      chips += '<button class="chip' + (state.homeCat === c.id ? ' active' : '') + '" data-act="home-cat" data-v="' + esc(c.id) + '">' + esc(c.name) + ' (' + cnt + ')</button>';
    });
    chips += '<button class="chip' + (state.homeCat === 'watch' ? ' active' : '') + '" data-act="home-cat" data-v="watch">自选 (' + watchIds.length + ')</button>';
    if (stale + stopped > 0) {
      chips += '<button class="chip' + (state.homeCat === 'stale' ? ' active' : '') + '" data-act="home-cat" data-v="stale">滞后 (' + stale + ')</button>';
      chips += '<button class="chip' + (state.homeCat === 'stopped' ? ' active' : '') + '" data-act="home-cat" data-v="stopped">停报 (' + stopped + ')</button>';
    }
    chips += '</div>';

    if (state.homeView === 'heat') {
      /* 板块热力视图 */
      var bigCats = [], smallCats = [];
      cats.forEach(function (c) {
        var cItems = D.catalog.filter(function (e) { return e.category === c.id; });
        if (cItems.length >= 5) bigCats.push({ c: c, items: cItems });
        else smallCats.push({ c: c, items: cItems });
      });
      bigCats.forEach(function (g) { h += sectorBlockHtml(g.c, g.items); });
      if (smallCats.length) {
        h += '<div class="sector-split">';
        smallCats.forEach(function (g) { h += sectorBlockHtml(g.c, g.items); });
        h += '</div>';
      }
      return h;
    }

    if (state.homeView === 'cards') {
      /* 图 5 风格：CNC 哑光阳极氧化铝多矿种标本矩阵 */
      h += '<div class="toolbar">' + chips + '<span class="spacer"></span>' +
        '<input class="filter-input" id="homeFilter" type="search" value="' + esc(state.homeQuery) + '" placeholder="筛选矿种或化学符号">' +
        '<select class="sortsel" data-act="home-sort" aria-label="排序方式">' + sortOptions(state.homeSort) + '</select></div>';
      if (!rows.length) {
        h += '<div class="card"><div class="empty"><div class="empty-title">没有匹配的矿产品</div>' +
          '<div class="empty-actions"><button class="btn btn-sm" data-act="home-reset">清除筛选</button></div></div></div>';
      } else {
        h += '<div class="specimen-tray">' +
          '<div class="tray-meta"><span><strong>SPECIMEN TRAY · CNC-AL</strong> 哑光阳极氧化铝多矿种标本阵列</span>' +
          '<span>收纳 ' + rows.length + ' 格 · 点击任意矿样进入岩芯化验页</span></div>' +
          '<div class="tray-grid">' + rows.map(function (r) {
            var v = r.v, e = r.e;
            var sp = window.MineGeo ? MineGeo.specimenOf(v) : { sym: v.name.slice(0, 2) };
            var cls = trendCls(e.changePct);
            return '<a class="tray-cell" href="#/variety/' + esc(v.id) + '">' +
              '<div class="tc-bar geo-cat-' + esc(v.category) + '"></div>' +
              '<div class="tc-top"><span class="tc-sym">' + esc(sp.sym) + '</span>' +
              '<span class="tc-name">' + esc(v.name) + '</span>' + starBtn(v.id, isWatched(v.id)) + '</div>' +
              '<div class="tc-price"><b>' + fmtNum(e.latest, e.unit) + '</b><span>' + esc(e.unit) + '</span></div>' +
              '<div class="tc-chg ' + cls + '">' + arrow(e.changePct) + ' ' + fmtSigned(e.change, e.unit) + '（' + fmtPct(e.changePct) + '）</div>' +
              '<div class="tc-spark" data-spark="' + esc(e.seriesId) + '"></div>' +
              '<div class="tc-foot"><span>' + esc(srcShort(e.sourceId)) + ' · ' + esc(e.asOf.slice(5)) + '</span>' +
              freshBadge(e.freshness) + '</div></a>';
          }).join('') + '</div></div>';
      }
      return h;
    }

    /* 编录总表视图（主表 + 右侧领涨领跌与巡检轨） */
    h += '<div class="home-grid">';
    h += '<div class="card" style="overflow:hidden">' +
      '<div class="toolbar" style="padding:12px 14px 0;margin-bottom:10px">' + chips + '<span class="spacer"></span>' +
      '<input class="filter-input" id="homeFilter" type="search" value="' + esc(state.homeQuery) + '" placeholder="筛选矿种或化学符号">' +
      '<select class="sortsel" data-act="home-sort" aria-label="排序方式">' + sortOptions(state.homeSort) + '</select></div>' +
      '<div class="table-wrap"><table class="data stack"><thead><tr>' +
      '<th style="width:32px;text-align:center" aria-label="自选">★</th>' +
      sortableTh('矿种标本', 'name', 'name-desc', state.homeSort, 'home-col-sort') +
      sortableTh('最新价', 'price-asc', 'price-desc', state.homeSort, 'home-col-sort') +
      sortableTh('单期涨跌幅', 'chg-asc', 'chg-desc', state.homeSort, 'home-col-sort') +
      sortableTh('近 30 日', 'chg30-asc', 'chg30-desc', state.homeSort, 'home-col-sort') +
      '<th style="text-align:center">近期波形</th>' +
      sortableTh('数据截至', 'date-asc', 'date', state.homeSort, 'home-col-sort') +
      '<th>来源</th><th>新鲜度</th>' +
      '</tr></thead><tbody>';

    if (!rows.length) {
      h += '<tr><td colspan="9"><div class="empty"><div class="empty-title">没有匹配的矿产品</div>' +
        '<div class="empty-desc">当前分类或关键词下无记录，请清除筛选条件重试。</div>' +
        '<div class="empty-actions"><button class="btn btn-sm" data-act="home-reset">清除筛选</button></div></div></td></tr>';
    } else {
      rows.forEach(function (r) {
        var e = r.e, v = r.v;
        var cls = trendCls(e.changePct);
        var cls30 = trendCls(e.chg30d);
        h += '<tr>' +
          '<td data-label="自选" style="text-align:center">' + starBtn(v.id, isWatched(v.id)) + '</td>' +
          '<td data-label="矿种"><a class="name-cell" href="#/variety/' + esc(v.id) + '">' +
          (window.MineGeo ? MineGeo.chemBadgeHtml(v) : '') +
          '<span class="name">' + esc(v.name) + '</span></a>' + demoTag(e) + '</td>' +
          '<td data-label="最新价"><span class="' + cls + '" style="font-weight:600">' + fmtNum(e.latest, e.unit) + '</span>' +
          '<span class="unit">' + esc(e.unit) + '</span></td>' +
          '<td data-label="单期涨跌幅">' + divBarHtml(e.changePct, maxAbs) + '</td>' +
          '<td data-label="近 30 日" class="' + cls30 + '">' + fmtPct(e.chg30d) + '</td>' +
          '<td data-label="近期波形" style="text-align:center"><span class="tbl-spark" data-spark="' + esc(e.seriesId) + '"></span></td>' +
          '<td data-label="数据截至">' + esc(e.asOf) + '</td>' +
          '<td data-label="来源" style="text-align:left">' + trustBadge(e) + '</td>' +
          '<td data-label="新鲜度" style="text-align:left">' + freshBadge(e.freshness) + '</td>' +
          '</tr>';
      });
    }
    h += '</tbody></table></div></div>';

    h += '<div class="detail-col">' +
      asideRank('涨幅前 5（不含停报）', top.slice(0, 5)) +
      asideRank('跌幅前 5（不含停报）', bot.slice(0, 5)) +
      asideHealth() +
      '</div></div>';

    return h;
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
    var actEntries = entries.filter(function (e) { return e.freshness !== 'stopped'; });
    var stoppedCnt = entries.length - actEntries.length;
    var u = actEntries.filter(function (e) { return e.changePct > 0; }).length;
    var d = actEntries.filter(function (e) { return e.changePct < 0; }).length;
    var cm = window.MineGeo ? MineGeo.catMeta(id) : { lithName: '', deposit: '' };

    var h = crumb([['总览', '#/'], [c.name, null]]);
    h += '<section class="cat-banner lith-' + esc(id) + ' geo-cat-' + esc(id) + '">' +
      '<div style="display:flex;align-items:center;gap:14px">' +
      (window.MineGeo ? MineGeo.iconHtml(id, 'geo-lg') : '') +
      '<div><div class="page-title" style="margin:0"><h1>' + esc(c.name) + '</h1>' +
      '<span class="tag">' + vs.length + ' 个品种</span>' +
      '<span class="tag up">涨 ' + u + '</span><span class="tag down">跌 ' + d + '</span>' +
      (stoppedCnt ? '<span class="tag">停报 ' + stoppedCnt + '</span>' : '') + '</div>' +
      '<div class="gap-note" style="margin-top:4px">' + esc(cm.lithName + ' · ' + (c.desc || '')) + '</div></div></div>' +
      '<select class="sortsel" data-act="cat-sort" aria-label="分类内排序">' + sortOptions(state.catSort) + '</select>' +
      '</section>';

    if (!vs.length) {
      return h + '<div class="card"><div class="empty"><div class="empty-title">该分类下暂无品种</div>' +
        '<div class="empty-actions"><a class="btn btn-sm" href="#/">返回总览</a></div></div></div>';
    }

    h += '<div class="var-grid">' + vs.map(function (x) { return varCard(x.v); }).join('') + '</div>';

    h += '<div class="section-head" data-reveal><h2>本大类全部报价序列</h2>' +
      '<span class="hint">同一品种的不同口径分行列出，点击进入对应走势</span></div>';
    h += '<div class="card table-wrap" data-reveal><table class="data stack"><thead><tr>' +
      '<th>品种</th><th>口径</th><th>最新价</th><th>单期涨跌</th><th>单期涨跌幅</th><th>近 30 日</th><th>数据截至</th><th>来源</th><th>新鲜度</th>' +
      '</tr></thead><tbody>';
    entries.forEach(function (e) {
      var cls = trendCls(e.changePct);
      var v = MAP.variety[e.varietyId];
      h += '<tr>' +
        '<td data-label="品种"><a class="name-cell" href="#/variety/' + esc(e.varietyId) + '?series=' + esc(e.seriesId) + '">' +
        (v && window.MineGeo ? MineGeo.chemBadgeHtml(v) : '') + '<span class="name">' + esc(e.varietyName) + '</span></a></td>' +
        '<td data-label="口径" style="text-align:left"><span class="gap-note">' + esc(srcShort(e.sourceId) + ' / ' + seriesLabel(e.seriesId)) + '</span></td>' +
        '<td data-label="最新价" class="' + cls + '">' + fmtNum(e.latest, e.unit) + '<span class="unit">' + esc(e.unit) + '</span></td>' +
        '<td data-label="单期涨跌" class="' + cls + '">' + fmtSigned(e.change, e.unit) + '</td>' +
        '<td data-label="单期涨跌幅" class="' + cls + '"><span class="' + pillCls(e.changePct) + '">' +
        (arrow(e.changePct) ? arrow(e.changePct) + ' ' : '') + fmtPct(e.changePct) + '</span></td>' +
        '<td data-label="近 30 日" class="' + trendCls(e.chg30d) + '">' + fmtPct(e.chg30d) + '</td>' +
        '<td data-label="数据截至">' + esc(e.asOf) + '</td>' +
        '<td data-label="来源" style="text-align:left">' + trustBadge(e) + '</td>' +
        '<td data-label="新鲜度" style="text-align:left">' + freshBadge(e.freshness) + '</td>' +
        '</tr>';
    });
    h += '</tbody></table></div>';
    return h;
  }

  function seriesLabel(sid) {
    var s = MAP.series[sid];
    if (!s) return '—';
    if (s.label) return cleanText(s.label);
    var sp = s.spec || {};
    return cleanText([sp.grade, sp.region].filter(Boolean).join(' / ') || '—');
  }

  /* ------------------------------------------------------------ 品种详情页 */

  function posBarHtml(e) {
    if (e.hi365 == null || e.lo365 == null || e.hi365 <= e.lo365 || e.latest == null) return '';
    var pct = Math.max(0, Math.min(100, ((e.latest - e.lo365) / (e.hi365 - e.lo365)) * 100));
    return '<div class="pos-wrap">' +
      '<div class="pos-head"><span>钻孔岩芯 · 近 1 年价格区间测深尺</span>' +
      '<span>位于近 1 年 <b>' + pct.toFixed(1) + '%</b> 分位</span></div>' +
      '<div class="pos-track"><div class="pos-pin" data-target-pct="' + pct.toFixed(1) + '" style="left:0%"></div></div>' +
      '<div class="pos-labels"><span>1年最低 ' + fmtNum(e.lo365, e.unit) + '</span>' +
      '<span>当前 ' + fmtNum(e.latest, e.unit) + '</span>' +
      '<span>1年最高 ' + fmtNum(e.hi365, e.unit) + '</span></div></div>';
  }

  function perfStripHtml(e) {
    var items = [
      ['最新一期', e.changePct], ['近 7 日', e.chg7d], ['近 30 日', e.chg30d],
      ['近 90 日', e.chg90d], ['近 1 年', e.chg365d], ['年初至今', e.chgYtd]
    ];
    return '<div class="perf-strip">' + items.map(function (it) {
      return '<div class="perf-item"><div class="pk">' + it[0] + '</div>' +
        '<div class="pv ' + trendCls(it[1]) + '">' + fmtPct(it[1]) + '</div></div>';
    }).join('') + '</div>';
  }

  function pageVariety(id, query) {
    var v = MAP.variety[id];
    if (!v) return pageNotFound('品种不存在');
    var geoInfo = window.MineGeoAtlas ? MineGeoAtlas.forVariety(v.id) : null;
    var isGeoTab = !!(query && query.tab === 'geo' && geoInfo && geoInfo.profile);
    var cat = MAP.category[v.category];
    var sp = window.MineGeo ? MineGeo.specimenOf(v) : { sym: v.name.slice(0, 2), sub: v.name, tag: '' };
    var pairId = PAIR_MAP[v.id], pairV = pairId && MAP.variety[pairId];
    var inCmp = state.cmpIds.indexOf(v.id) >= 0;

    var h = crumb([['总览', '#/'], [cat ? cat.name : '分类', '#/category/' + v.category], [v.name, isGeoTab ? '#/variety/' + v.id : null]].concat(isGeoTab ? [['矿床地质档案', null]] : []));

    h += '<div class="page-title"><h1>' + esc(v.name) + '</h1>';
    if (cat) h += '<a class="tag" href="#/category/' + esc(cat.id) + '">' + esc(cat.name) + '</a>';
    h += v.hasFutures ? '<span class="tag">有期货参考</span>' : '<span class="tag">仅现货报价</span>';
    if (sp.tag) h += '<span class="tag">' + esc(sp.tag) + '</span>';
    if ((v.aliases || []).length) h += '<span class="gap-note">别名：' + esc(v.aliases.slice(0, 4).join(' / ')) + '</span>';
    h += '<span style="margin-left:auto"></span>';
    if (pairV) {
      h += '<a class="btn btn-sm btn-link" href="#/variety/' + esc(pairV.id) + '">查看 ' + esc(pairV.name) + '</a>';
      h += '<button class="btn btn-sm btn-link" data-act="cmp-pair" data-a="' + esc(v.id) + '" data-b="' + esc(pairV.id) + '">内外盘对比</button>';
    }
    h += '<button class="btn btn-sm' + (inCmp ? ' btn-primary' : '') + '" data-act="add-cmp" data-id="' + esc(v.id) + '">' +
      (inCmp ? '查看对比' : '加入对比') + '</button></div>';

    var e0 = MAP.cat[v.defaultSeriesId];
    var priceHref = '#/variety/' + esc(v.id) + (query && query.series ? '?series=' + encodeURIComponent(query.series) : '');
    var geoHref = '#/variety/' + esc(v.id) + '?tab=geo';
    var primaryStd = (geoInfo && geoInfo.profile && geoInfo.profile.standards && geoInfo.profile.standards[0]) ? geoInfo.profile.standards[0].code : '';

    if (geoInfo && geoInfo.profile) {
      h += '<div class="detail-mode-bar" data-vernier role="tablist" aria-label="品种视图切换">' +
        '<a class="mode-tab' + (!isGeoTab ? ' active' : '') + '" href="' + priceHref + '" role="tab" aria-selected="' + (!isGeoTab) + '">行情走势与历史</a>' +
        '<a class="mode-tab' + (isGeoTab ? ' active' : '') + '" href="' + geoHref + '" role="tab" aria-selected="' + isGeoTab + '">矿床地质档案' +
        (primaryStd ? ' <span class="mode-std">' + esc(primaryStd) + '</span>' : '') + '</a>' +
        '<span class="mode-meta">' + esc(isGeoTab ? '成因 · 工业指标 · 勘查网度 · 分布' : geoInfo.profile.quickDigest.mainType) + '</span>' +
        '</div>';
    }

    if (isGeoTab) {
      return h + renderVarietyGeology(v, e0, geoInfo);
    }

    var list = (D.series || []).filter(function (s) { return s.varietyId === id; });
    if (!list.length) return pageNotFound('该品种暂无报价序列');

    var sid = v.defaultSeriesId;
    if (query && query.series && MAP.series[query.series] && MAP.series[query.series].varietyId === id) sid = query.series;
    var s = MAP.series[sid], e = MAP.cat[sid];
    if (!s || !e) return pageNotFound('序列数据缺失');

    var pts = filterRange(s.points, state.range);
    var st = computeStats(pts, s.freq);
    var gaps = MineChart.findGaps(pts, s.freq);
    var cls = trendCls(e.changePct);
    var tradingCal = isTradingCalendar(s.sourceId);

    h += '<div class="page-sub">' + esc(v.description || s.label || '') + '</div>';

    h += '<div class="detail-top"><div class="detail-col">';

    /* 矿石标本主价台（Canvas 地形 + 化学标本徽章 + XRF 滚数 + 岩芯标尺） */
    h += '<div class="card price-card">' +
      '<canvas class="terrain-canvas" data-terrain="detail" aria-hidden="true"></canvas>' +
      '<div class="specimen-stage">' +
      '<div class="specimen-emblem lith-' + esc(v.category) + '" aria-hidden="true">' +
      '<span class="se-sym">' + esc(sp.sym) + '</span>' +
      '<span class="se-tag">' + esc(sp.sub || v.name) + '</span></div>' +
      '<div style="flex:1;min-width:220px">' +
      '<div class="price-main">' +
      '<span class="price-big ' + cls + '" data-roll="' + esc(e.latest) + '" data-unit="' + esc(e.unit) + '">' + fmtNum(e.latest, e.unit) + '</span>' +
      '<span class="price-unit">' + esc(e.unit) + '</span>' +
      '<span class="price-change ' + cls + '">' + arrow(e.changePct) + ' ' + fmtSigned(e.change, e.unit) + '（' + fmtPct(e.changePct) + '）</span>' +
      '</div>' +
      '<div class="price-meta">' +
      '<span>数据截至 <b>' + esc(e.asOf) + '</b></span>' +
      '<span>' + trustBadge(e) + '</span>' + freshBadge(e.freshness) + demoTag(e) +
      '<span style="margin-left:auto"></span>' +
      '<span class="gap-note">' + (isWatched(v.id) ? '已加入自选' : '加入自选') + '</span>' +
      starBtn(v.id, isWatched(v.id)) +
      '</div></div></div>' +
      posBarHtml(e) + '<div class="caliper-rule" aria-hidden="true"></div></div>';

    h += perfStripHtml(e);

    if (list.length > 1) {
      h += '<div class="card" style="padding:12px 14px">' +
        '<div style="font-size:12px;color:var(--text-2);margin-bottom:8px">口径 / 来源切换（不同口径独立成线，不做合并）</div>' +
        '<div class="tabs">' + list.map(function (x) {
          return '<button class="tab' + (x.id === sid ? ' active' : '') + '" data-act="series" data-id="' + esc(x.id) + '">' +
            esc(srcShort(x.sourceId) + ' / ' + specShort(x)) + '</button>';
        }).join('') + '</div></div>';
    }

    var maCfg = [
      { n: 5, c: MineChart.maColors[0] },
      { n: 20, c: MineChart.maColors[1] },
      { n: 60, c: MineChart.maColors[2] }
    ];
    var exportCap = v.name + '（' + (s.label || e.unit) + '）· 来源：' + srcShort(s.sourceId) + ' · 截至 ' + e.asOf;
    var maBar = '<div class="ma-bar"><span class="gap-note">均线叠加：</span>' +
      maCfg.map(function (m) {
        var on = state.ma.indexOf(m.n) >= 0;
        return '<button class="ma-chip' + (on ? ' active' : '') + '" data-act="ma-toggle" data-v="' + m.n + '">' +
          '<i style="background:' + m.c + '"></i>MA' + m.n + '</button>';
      }).join('') +
      '<button class="ma-chip' + (state.markExtremes ? ' active' : '') + '" data-act="extreme-toggle">标注区间极值</button>' +
      '<span class="gap-note" style="margin-left:6px">按住图表左右拖动可测算任意区间涨跌</span>' +
      '<span class="spacer" style="margin-left:auto"></span>' +
      '<button class="btn btn-sm" data-act="export-png" data-name="' + esc(v.name + '_' + e.asOf) + '" data-caption="' + esc(exportCap) + '">保存带图签 PNG</button>' +
      '</div>';

    h += '<div class="card chart-card">' +
      '<div class="chart-head">' + rangeSeg('range', state.range) +
      '<span class="gap-note" style="margin-left:auto">' +
      (tradingCal ? '交易日历连续数据源，周末与法定休市不作断层' :
        (gaps.length ? '⚠ 区间内存在 ' + gaps.length + ' 处地质断层缺口，最长约 ' + Math.max.apply(null, gaps.map(function (g) { return g.missing; })) + ' 天，已斜纹标注且不插值' : '所选区间数据连续无缺口')) +
      '</span></div>' +
      '<div class="chart-host" id="chart"></div>' + maBar + '</div>';

    if (st) {
      h += '<div class="stats-grid">' +
        stat('区间最高', fmtNum(st.hi, e.unit)) +
        stat('区间最低', fmtNum(st.lo, e.unit)) +
        stat('区间均价', fmtNum(st.avg, e.unit)) +
        stat('区间涨跌', '<span class="' + trendCls(st.chgPct) + '">' + fmtPct(st.chgPct) + '</span>') +
        stat('年化波动率', st.vol == null ? '—' : st.vol.toFixed(1) + '%') + '</div>';
    } else {
      h += '<div class="card"><div class="empty"><div class="empty-title">所选区间数据点不足</div></div></div>';
    }

    h += stocksCard(v);

    /* 日内分时仪 */
    var ivMeta = intradayIndex && intradayIndex.series && intradayIndex.series[sid];
    if (ivMeta && query && query.iv && state.intraday !== sid) {
      loadIntradayFile(sid).then(function () { state.intraday = sid; routeKeep(); }).catch(function () {});
    }
    if (ivMeta) {
      var iv = intradayLive[sid] || intradayCache[sid];
      var ivOn = !!(state.intraday && state.intraday === sid && iv);
      var ivErr = state.intradayError && state.intradayError.sid === sid ? state.intradayError.msg : '';
      h += '<div class="card chart-card" id="iv-card" data-reveal>' +
        '<div class="chart-head">' +
        '<span class="seg"><button data-act="intraday" data-id="' + esc(sid) + '"' + (ivOn ? ' class="active"' : '') + '>' +
        (ivOn ? '收起分时' : '展开今日分时') + '</button></span>' +
        '<span class="gap-note"><span id="iv-date">' + esc(ivMeta.date) + '</span> ' + esc(ivMeta.name) + '（' + esc(ivMeta.symbol) + '，' + esc(ivMeta.unit) +
        (ivMeta.prevClose ? '，昨结 ' + fmtNum(ivMeta.prevClose, ivMeta.unit) : '') + '）</span>' +
        (ivOn ? '<span class="gap-note live" id="iv-live">正在获取最新分钟线…</span>' : '<span class="gap-note" id="iv-live">1 分钟线，每 60 秒尝试刷新</span>') +
        '<span class="gap-note" style="margin-left:auto">新浪期货主力连续（与上方日线口径不同）</span></div>' +
        '<div class="chart-host" id="chart-iv">' +
        (ivErr ? '<div class="inline-error"><span>未获取到「' + esc(v.name) + '」的今日分时：' + esc(ivErr) + '</span>' +
          '<button class="btn btn-sm" data-act="intraday" data-id="' + esc(sid) + '">重试加载分时</button></div>' :
          (ivOn ? '' : '<div class="empty" style="padding:24px 0"><button class="btn" data-act="intraday" data-id="' + esc(sid) + '">展开今日分时（' + (ivMeta.count || 0) + ' 个分钟点）</button></div>')) +
        '</div></div>';
    }

    /* 历史数据表 */
    var revPts = [];
    for (var idx = pts.length - 1; idx >= 0; idx--) {
      var cur = pts[idx], prev = idx > 0 ? pts[idx - 1][1] : null;
      var ch = prev == null ? null : cur[1] - prev;
      var cp = prev ? (ch / prev) * 100 : null;
      if (!state.histFilter || String(cur[0]).indexOf(state.histFilter) >= 0) {
        revPts.push({ d: cur[0], v: cur[1], ch: ch, cp: cp });
      }
    }
    var totalRows = revPts.length, totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
    if (state.histPage > totalPages) state.histPage = totalPages;
    if (state.histPage < 1) state.histPage = 1;
    var startIdx = state.histAll ? 0 : (state.histPage - 1) * PAGE_SIZE;
    var endIdx = state.histAll ? totalRows : Math.min(totalRows, startIdx + PAGE_SIZE);
    var rowsHtml = revPts.slice(startIdx, endIdx).map(function (r) {
      return '<tr><td data-label="日期">' + esc(r.d) + '</td><td data-label="价格">' + fmtNum(r.v, e.unit) + '</td>' +
        '<td data-label="涨跌" class="' + trendCls(r.ch) + '">' + (r.ch == null ? '—' : fmtSigned(r.ch, e.unit)) + '</td>' +
        '<td data-label="涨跌幅" class="' + trendCls(r.cp) + '">' + (r.cp == null ? '—' : arrow(r.cp) + ' ' + fmtPct(r.cp)) + '</td></tr>';
    }).join('');
    if (!rowsHtml) {
      rowsHtml = '<tr><td colspan="4"><div class="empty" style="padding:20px"><div class="empty-title">没有匹配日期的历史记录</div>' +
        '<div class="empty-actions"><button class="btn btn-sm" data-act="hist-reset">清除日期过滤</button></div></div></td></tr>';
    }

    var pagerHtml = '<div class="pager"><span>显示第 ' + (totalRows ? (startIdx + 1) + '–' + endIdx : 0) + ' 条，共 ' + totalRows + ' 条</span><span class="spacer"></span>' +
      (totalRows > PAGE_SIZE ? (!state.histAll
        ? '<button class="btn btn-sm" data-act="hist-page" data-v="' + (state.histPage - 1) + '"' + (state.histPage <= 1 ? ' disabled' : '') + '>上一页</button>' +
          '<span>' + state.histPage + ' / ' + totalPages + '</span>' +
          '<button class="btn btn-sm" data-act="hist-page" data-v="' + (state.histPage + 1) + '"' + (state.histPage >= totalPages ? ' disabled' : '') + '>下一页</button>' +
          '<button class="btn btn-sm" data-act="hist-all">显示全部记录</button>'
        : '<button class="btn btn-sm" data-act="hist-all">分页显示</button>') : '') + '</div>';

    h += '<div class="card" style="overflow:hidden" data-reveal>' +
      '<div class="toolbar" style="padding:12px 14px 0;margin-bottom:10px">' +
      '<strong style="font-size:13.5px">历史报价记录</strong><span class="gap-note">当前区间 ' + pts.length + ' 条，全量 ' + s.points.length + ' 条</span>' +
      '<span class="spacer"></span>' +
      '<input class="filter-input" id="histFilter" type="search" value="' + esc(state.histFilter) + '" placeholder="按日期过滤，如 2026-11">' +
      '<button class="btn btn-sm" data-act="csv-range" data-id="' + esc(s.id) + '">导出区间 CSV</button>' +
      '<button class="btn btn-sm" data-act="csv" data-id="' + esc(s.id) + '">导出全部 CSV</button></div>' +
      '<div class="table-wrap"><table class="data stack"><thead><tr><th>日期</th><th>价格</th><th>涨跌</th><th>涨跌幅</th></tr></thead><tbody>' +
      rowsHtml + '</tbody></table></div>' + pagerHtml + '</div>';

    h += '</div><div class="detail-col">';
    h += '<div class="card side-card"><h3>口径说明</h3>' + specTable(s) + '</div>';
    h += '<div class="card side-card"><h3>数据来源</h3>' + sourceCard(s, e) + '</div>';
    if (geoInfo && geoInfo.profile) h += geoSideDigestCard(v, geoInfo);
    h += '<div class="card side-card"><h3>同类矿种</h3>' + relatedHtml(v) + '</div>';
    h += '</div></div>';

    pendingChart = {
      kind: 'detail',
      series: [{ points: pts, label: v.name, noGap: tradingCal, color: trendColor(e.changePct) }],
      freq: s.freq,
      unit: e.unit,
      minDecimals: decFor(e.latest, e.unit),
      ma: state.ma.slice(),
      markExtremes: state.markExtremes,
      exportTitle: exportCap
    };
    return h;
  }

  function specTable(s) {
    var sp = s.spec || {};
    var names = { grade: '品位/牌号', tax: '税费', region: '地区', delivery: '交货', currency: '币种', quote: '原报价' };
    var items = '';
    Object.keys(names).forEach(function (k) {
      if (sp[k]) items += '<div class="spec-item"><span class="k">' + names[k] + '</span><span class="v">' + esc(sp[k]) + '</span></div>';
    });
    items += '<div class="spec-item"><span class="k">计价单位</span><span class="v">' + esc(s.unit) + '</span></div>';
    items += '<div class="spec-item"><span class="k">更新频率</span><span class="v">' + esc(freqName(s.freq)) + '</span></div>';
    items += '<div class="spec-item"><span class="k">数据点</span><span class="v">' + s.points.length + ' 个</span></div>';
    items += '<div class="spec-item"><span class="k">起始日期</span><span class="v">' + esc(s.historyStart || s.points[0][0]) + '</span></div>';
    items += '<div class="spec-item"><span class="k">最新更新</span><span class="v">' + esc(s.updatedAt) + '</span></div>';
    return '<div class="spec-list">' + items + '</div><div class="gap-note" style="margin-top:10px">' + esc(cleanText(s.label || '')) + '</div>';
  }

  function sourceCard(s, e) {
    var src = MAP.source[s.sourceId] || {};
    return '<div class="spec-list">' +
      '<div class="spec-item"><span class="k">来源</span><span class="v">' + esc(src.name || s.sourceId) + '</span></div>' +
      '<div class="spec-item"><span class="k">可信度</span><span class="v">' + trustBadge(e) + '</span></div>' +
      '<div class="spec-item"><span class="k">类型</span><span class="v">' + esc(typeName(src.type)) + '</span></div></div>' +
      (src.note ? '<div class="gap-note" style="margin-top:8px">' + esc(src.note) + '</div>' : '') +
      (src.url ? '<div style="margin-top:10px"><a class="btn btn-sm" href="' + esc(src.url) + '" target="_blank" rel="noopener">打开来源网站</a></div>' : '');
  }

  function relatedHtml(v) {
    var list = D.varieties.filter(function (x) { return x.category === v.category && x.id !== v.id; }).slice(0, 6);
    if (!list.length) return '<div class="gap-note">该分类下暂无其他品种</div>';
    return list.map(function (x) {
      var e = MAP.cat[x.defaultSeriesId];
      return '<a class="aside-row" href="#/variety/' + esc(x.id) + '" style="padding-left:0;padding-right:0">' +
        (window.MineGeo ? MineGeo.chemBadgeHtml(x) : '') +
        '<span class="nm">' + esc(x.name) + '</span>' +
        (e ? '<span class="num ' + trendCls(e.changePct) + '">' + fmtPct(e.changePct) + '</span>' : '') + '</a>';
    }).join('');
  }

  /* ------------------------------------------------------------ 矿床地质档案与手册 */

  function geoSideDigestCard(v, geoInfo) {
    var p = geoInfo.profile;
    var primaryStd = (p.standards && p.standards[0]) ? p.standards[0].code : '';
    return '<div class="card side-card geo-side-digest">' +
      '<h3>矿床地质速览' + (primaryStd ? '<span class="geo-std-mini">' + esc(primaryStd) + '</span>' : '') + '</h3>' +
      '<div class="spec-list">' +
      '<div class="spec-item"><span class="k">主要类型</span><span class="v">' + esc(p.quickDigest.mainType) + '</span></div>' +
      '<div class="spec-item"><span class="k">工业指标</span><span class="v">' + esc(p.quickDigest.gradeBrief) + '</span></div>' +
      '<div class="spec-item"><span class="k">勘查网度</span><span class="v">' + esc(p.quickDigest.gridBrief) + '</span></div>' +
      '<div class="spec-item"><span class="k">大型规模</span><span class="v">' + esc(p.quickDigest.scaleBrief) + '</span></div>' +
      '</div>' +
      '<div style="margin-top:11px;display:flex;gap:8px;align-items:center">' +
      '<a class="btn btn-sm btn-primary" style="flex:1" href="#/variety/' + esc(v.id) + '?tab=geo">查阅完整地质档案</a>' +
      '<a class="btn btn-sm" href="#/geology">地质手册</a>' +
      '</div></div>';
  }

  function renderGeoGridBody(p, idx) {
    var ex = p.exploration;
    if (!ex || ex.mode !== 'independent' || !ex.types || !ex.types.length) return '';
    var safeIdx = (idx >= 0 && idx < ex.types.length) ? idx : 0;
    var t = ex.types[safeIdx];
    return MineGeoAtlas.gridSvg(t, p.category) +
      '<div class="geo-grid-caption">' +
      '<div><strong>' + esc(MineGeoAtlas.gridMetaText(t)) + '</strong>' +
      '<span class="gap-note" style="display:block;margin-top:2px">' + esc(t.features) + '</span></div>' +
      '<span class="tag">' + esc(t.examples) + '</span></div>';
  }

  function renderVarietyGeology(v, e, geoInfo) {
    var p = geoInfo.profile;
    var ex = p.exploration || {};
    var hasGrid = ex.mode === 'independent' && ex.types && ex.types.length > 0;
    var defaultIdx = hasGrid ? (ex.types.length > 1 ? 1 : 0) : 0;
    var curGridIdx = state.geoGridIdx[p.id];
    if (curGridIdx == null || !hasGrid || curGridIdx >= ex.types.length) curGridIdx = defaultIdx;

    var primaryStd = (p.standards && p.standards[0]) ? p.standards[0].code : '';
    var h = '';

    /* 1. LiDAR 扫测地质档案抬头卡 */
    h += '<section class="card geo-dossier-head lith-' + esc(p.category) + ' geo-cat-' + esc(p.category) + '">' +
      '<canvas class="terrain-canvas" data-terrain="geo-header" aria-hidden="true"></canvas>' +
      '<div class="gdh-inner">' +
      '<div class="specimen-emblem lith-' + esc(p.category) + '" aria-hidden="true">' +
      '<span class="se-sym">' + esc(p.symbol) + '</span>' +
      '<span class="se-tag">' + esc(p.name.replace(/（.*）/, '')) + '</span></div>' +
      '<div class="gdh-main">' +
      '<div class="gdh-title-row"><h2>' + esc(p.name) + ' · 矿床地质档案</h2>' +
      (primaryStd ? '<span class="geo-std-chip">' + esc(primaryStd) + '</span>' : '') + '</div>' +
      '<p class="gdh-summary">' + esc(p.summary) + '</p>' +
      '<div class="gdh-tags">' + p.genesisTags.map(function (tg) {
        return '<span class="geo-genesis-tag">' + esc(tg) + '</span>';
      }).join('') + '</div></div></div>' +
      '<div class="caliper-rule" aria-hidden="true"></div></section>';

    /* 2. 衍生品 / 冶炼中间品 / LME 上游衔接说明条 */
    if (geoInfo.linkNote) {
      h += '<div class="geo-link-banner">' +
        '<div><strong>矿源与商品衔接：</strong>' + esc(geoInfo.linkNote) +
        (geoInfo.relatedVarietyId && MAP.variety[geoInfo.relatedVarietyId]
          ? ' <a class="geo-inline-link" href="#/variety/' + esc(geoInfo.relatedVarietyId) + '?tab=geo">' + esc(geoInfo.relatedLabel || '查看关联矿种') + '</a>'
          : '') +
        '</div></div>';
    }

    /* 3. 粘性页内锚点速跳条（带滚动联动黄铜游标） */
    h += '<div class="geo-anchor-bar" data-vernier role="navigation" aria-label="地质档案章节导航">' +
      '<button type="button" class="geo-anchor-btn active" data-act="geo-jump" data-v="types">矿床类型</button>' +
      '<button type="button" class="geo-anchor-btn" data-act="geo-jump" data-v="genesis">成因与找矿</button>' +
      '<button type="button" class="geo-anchor-btn" data-act="geo-jump" data-v="indicators">一般工业指标</button>' +
      '<button type="button" class="geo-anchor-btn" data-act="geo-jump" data-v="grid">勘查工程间距</button>' +
      '<button type="button" class="geo-anchor-btn" data-act="geo-jump" data-v="distribution">矿床分布</button>' +
      '</div>';

    h += '<div class="detail-top"><div class="detail-col">';

    /* 章节 1：主要矿床类型 */
    h += '<section class="card geo-section-card" data-geo-sec="types" data-reveal>' +
      '<div class="geo-sec-head"><h3>主要矿床类型</h3><span class="gap-note">共收录 ' + p.depositTypes.length + ' 类核心工业/成因类型</span></div>' +
      '<div class="geo-type-grid">' + p.depositTypes.map(function (d) {
        return '<article class="geo-type-card geo-cat-' + esc(p.category) + '">' +
          '<div class="gtc-top"><strong>' + esc(d.name) + '</strong>' +
          '<span class="gtc-imp">' + esc(d.importance) + '</span></div>' +
          '<div class="gtc-row"><span class="gtc-k">赋矿围岩</span><span class="gtc-v">' + esc(d.hostRock) + '</span></div>' +
          '<p class="gtc-desc">' + esc(d.features) + '</p>' +
          '<div class="gtc-ex"><span class="gtc-k">典型矿床</span><span>' + esc(d.examples) + '</span></div>' +
          '</article>';
      }).join('') + '</div></section>';

    /* 章节 2：矿床成因与控矿地质条件 */
    h += '<section class="card geo-section-card" data-geo-sec="genesis" data-reveal>' +
      '<div class="geo-sec-head"><h3>矿床成因与控矿地质条件</h3><span class="gap-note">成矿作用 · 控矿要素 · 找矿标志</span></div>' +
      '<div class="geo-genesis-grid">' +
      '<div class="geo-genesis-cell"><div class="ggc-label">成矿作用机理</div><p>' + esc(p.genesis.mechanism) + '</p></div>' +
      '<div class="geo-genesis-cell"><div class="ggc-label">控矿地质条件</div><p>' + esc(p.genesis.controls) + '</p></div>' +
      '<div class="geo-genesis-cell"><div class="ggc-label">主要成矿时代</div><p>' + esc(p.genesis.epoch) + '</p></div>' +
      '<div class="geo-genesis-cell"><div class="ggc-label">找矿与识别标志</div><p>' + esc(p.genesis.indicators) + '</p></div>' +
      '</div></section>';

    /* 章节 3：一般工业指标 */
    var ind = p.indicators;
    h += '<section class="card geo-section-card" data-geo-sec="indicators" data-reveal>' +
      '<div class="geo-sec-head"><h3>一般工业指标与共伴生评价</h3><span class="gap-note">' + esc(primaryStd || '行业参考标准') + '</span></div>' +
      '<div class="table-wrap"><table class="data stack geo-ind-table"><thead><tr>' +
      ind.columns.map(function (col) { return '<th style="text-align:left">' + esc(col) + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      ind.rows.map(function (row) {
        return '<tr>' + row.map(function (cell, ci) {
          return '<td data-label="' + esc(ind.columns[ci]) + '" style="text-align:left;white-space:normal">' +
            (ci === 0 ? '<b>' + esc(cell) + '</b>' : esc(cell)) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      (ind.associatedNote ? '<div class="geo-assoc-note"><strong>共伴生与工艺说明：</strong>' + esc(ind.associatedNote) + '</div>' : '') +
      '<div class="geo-caveat">' + esc(ind.caveat) + '</div></section>';

    /* 章节 4：勘查类型与基本勘查工程间距 */
    h += '<section class="card geo-section-card" data-geo-sec="grid" data-reveal>' +
      '<div class="geo-sec-head"><h3>勘查类型与基本勘查工程间距</h3><span class="gap-note">' + esc(ex.basis || '') + '</span></div>';

    if (hasGrid) {
      h += '<div class="table-wrap" style="margin-bottom:14px"><table class="data stack geo-ind-table"><thead><tr>' +
        '<th style="text-align:left">勘查类型</th><th style="text-align:left">复杂程度</th><th style="text-align:left">沿走向间距</th><th style="text-align:left">沿倾向间距</th><th style="text-align:left">典型矿床实例</th>' +
        '</tr></thead><tbody>' +
        ex.types.map(function (t) {
          return '<tr>' +
            '<td data-label="勘查类型" style="text-align:left"><b>' + esc(t.type) + '</b></td>' +
            '<td data-label="复杂程度" style="text-align:left"><span class="tag">' + esc(t.level) + '</span></td>' +
            '<td data-label="沿走向" style="text-align:left" class="mono">' + esc(t.strike) + '</td>' +
            '<td data-label="沿倾向" style="text-align:left" class="mono">' + esc(t.dip) + '</td>' +
            '<td data-label="典型实例" style="text-align:left;white-space:normal">' + esc(t.examples) + '</td></tr>';
        }).join('') + '</tbody></table></div>';

      /* 交互式工程网度展板（原地局部更新 + 绘图仪划线 + 钻孔落点 + 激光扫测） */
      h += '<div class="geo-grid-stage">' +
        '<div class="geo-grid-head">' +
        '<span style="font-size:12.5px;font-weight:700">勘查工程网度平面示意（控制资源量）</span>' +
        '<div class="geo-grid-tabs" data-vernier data-pid="' + esc(p.id) + '" role="tablist" aria-label="切换勘查类型网度">' +
        ex.types.map(function (t, idx) {
          return '<button type="button" class="geo-grid-tab' + (idx === curGridIdx ? ' active' : '') + '" ' +
            'data-act="geo-grid-tab" data-pid="' + esc(p.id) + '" data-idx="' + idx + '">' + esc(t.type) + '</button>';
        }).join('') + '</div></div>' +
        '<div class="geo-grid-body" id="geoGridBody">' + renderGeoGridBody(p, curGridIdx) + '</div>' +
        '</div>';
    } else {
      h += '<div class="geo-assoc-panel">' +
        '<div class="gap-note" style="color:var(--text);font-size:13px;line-height:1.75">' +
        '<strong>伴生控制原则：</strong>该元素通常不形成独立规模化工业矿床，<strong>不设独立勘查工程间距表</strong>，在地质勘查中随主矿产工程网度同步控制。</div>' +
        ((ex.carrierLinks && ex.carrierLinks.length)
          ? '<div class="geo-carrier-links">' + ex.carrierLinks.map(function (cl) {
              return '<a class="geo-carrier-chip" href="#/variety/' + esc(cl.varietyId) + '?tab=geo">' +
                '<strong>' + esc(cl.label) + '</strong><span>' + esc(cl.reason) + '</span></a>';
            }).join('') + '</div>'
          : '') +
        '</div>';
    }

    if (ex.methods) h += '<p class="geo-methods-note"><strong>常用勘查手段：</strong>' + esc(ex.methods) + '</p>';
    if (ex.note) h += '<div class="gap-note" style="margin-top:6px">' + esc(ex.note) + '</div>';
    h += '</section>';

    /* 章节 5：国内外矿床分布 */
    h += '<section class="card geo-section-card" data-geo-sec="distribution" data-reveal>' +
      '<div class="geo-sec-head"><h3>国内外矿床分布与典型矿床</h3><span class="gap-note">中国成矿带 · 全球主力产区</span></div>' +
      '<div class="geo-dist-sub">中国主要成矿带与代表矿床</div>' +
      '<div class="geo-belt-list">' + p.distribution.china.map(function (b) {
        return '<div class="geo-belt-item">' +
          '<div class="gbi-head"><strong>' + esc(b.belt) + '</strong><span class="tag">' + esc(b.provinces) + '</span></div>' +
          '<div class="gbi-meta"><span class="muted">矿床类型：</span>' + esc(b.types) + '</div>' +
          '<div class="gbi-meta"><span class="muted">代表矿床：</span>' + esc(b.examples) + '</div>' +
          '</div>';
      }).join('') + '</div>' +
      '<div class="geo-dist-sub" style="margin-top:16px">世界主要分布区</div>' +
      '<div class="table-wrap"><table class="data stack geo-ind-table"><thead><tr>' +
      '<th style="text-align:left">成矿区 / 地区</th><th style="text-align:left">主要国家</th><th style="text-align:left">资源特点</th>' +
      '</tr></thead><tbody>' +
      p.distribution.global.map(function (g) {
        return '<tr><td data-label="地区" style="text-align:left"><b>' + esc(g.region) + '</b></td>' +
          '<td data-label="国家" style="text-align:left;white-space:normal">' + esc(g.countries) + '</td>' +
          '<td data-label="特点" style="text-align:left;white-space:normal">' + esc(g.notes) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';

    /* 左侧结尾 */
    h += '</div><div class="detail-col">';

    /* 右侧栏 1：行情锚点卡（纯规范档案则显示标准收录说明） */
    if (e && v) {
      var cls = trendCls(e.changePct);
      h += '<div class="card side-card geo-price-anchor">' +
        '<h3>关联实时行情</h3>' +
        '<div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">' +
        '<span class="gpa-val ' + cls + '">' + fmtNum(e.latest, e.unit) + '</span>' +
        '<span class="price-unit">' + esc(e.unit) + '</span>' +
        '<span class="' + pillCls(e.changePct) + '">' + (arrow(e.changePct) ? arrow(e.changePct) + ' ' : '') + fmtPct(e.changePct) + '</span></div>' +
        '<div class="gap-note" style="margin-top:6px">数据截至 ' + esc(e.asOf) + ' · ' + trustBadge(e) + '</div>' +
        '<div style="margin-top:11px;display:flex;gap:8px">' +
        '<a class="btn btn-sm btn-primary" style="flex:1" href="#/variety/' + esc(v.id) + '">查看行情走势</a>' +
        '<a class="btn btn-sm" href="#/geology">地质手册</a>' +
        '</div></div>';
    } else {
      h += '<div class="card side-card geo-price-anchor">' +
        '<h3>地质标准档案</h3>' +
        '<div class="gap-note" style="font-size:12.5px;line-height:1.7">该矿种为国家/行业地质勘查规范全覆盖收录，暂未接入公开日频连续价格序列。</div>' +
        '<div style="margin-top:11px;display:flex;gap:8px">' +
        '<a class="btn btn-sm btn-primary" style="width:100%" href="#/geology">返回矿产地质手册</a>' +
        '</div></div>';
    }

    /* 右侧栏 2：主要矿石矿物与共伴生组分 */
    h += '<div class="card side-card"><h3>主要矿石矿物与共伴生组分</h3>' +
      '<div class="geo-mineral-group"><div class="gmg-label">主要工业 / 载体矿物</div>' +
      '<div class="geo-mineral-tags">' + p.oreMinerals.primary.map(function (m) {
        return '<span class="geo-mineral-chip primary">' + esc(m) + '</span>';
      }).join('') + '</div></div>' +
      '<div class="geo-mineral-group" style="margin-top:10px"><div class="gmg-label">常见共伴生组分</div>' +
      '<div class="geo-mineral-tags">' + p.oreMinerals.associated.map(function (m) {
        return '<span class="geo-mineral-chip">' + esc(m) + '</span>';
      }).join('') + '</div></div></div>';

    /* 右侧栏 3：矿床规模划分三阶标尺（DZ/T 0400-2022） */
    var sc = p.scale;
    h += '<div class="card side-card"><h3>矿床规模划分标准<span class="geo-std-mini">' + esc(sc.source) + '</span></h3>' +
      '<div class="gap-note" style="margin-bottom:8px">计量单位：' + esc(sc.unit) + '</div>' +
      '<div class="geo-scale-tiers">' +
      '<div class="geo-scale-row"><div class="gsr-top"><span>大型</span><b class="mono">' + esc(sc.large) + '</b></div>' +
      '<div class="geo-scale-bar"><span class="geo-scale-fill tier-l geo-cat-' + esc(p.category) + '" data-w="100"></span></div></div>' +
      '<div class="geo-scale-row"><div class="gsr-top"><span>中型</span><b class="mono">' + esc(sc.medium) + '</b></div>' +
      '<div class="geo-scale-bar"><span class="geo-scale-fill tier-m geo-cat-' + esc(p.category) + '" data-w="60"></span></div></div>' +
      '<div class="geo-scale-row"><div class="gsr-top"><span>小型</span><b class="mono">' + esc(sc.small) + '</b></div>' +
      '<div class="geo-scale-bar"><span class="geo-scale-fill tier-s geo-cat-' + esc(p.category) + '" data-w="28"></span></div></div>' +
      '</div>' +
      (sc.extra ? '<div class="gap-note" style="margin-top:9px">' + esc(sc.extra) + '</div>' : '') +
      '</div>';

    /* 右侧栏 4：执行规范与参考依据 */
    h += '<div class="card side-card"><h3>执行规范与参考依据</h3>' +
      '<div class="spec-list">' + p.standards.map(function (st) {
        return '<div class="spec-item" style="flex-direction:column;gap:2px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">' +
          '<span class="mono" style="font-weight:700;font-size:12px">' + esc(st.code) + '</span>' +
          '<span class="tag">' + esc(st.role) + '</span></div>' +
          '<span class="gap-note">' + esc(st.title) + '</span></div>';
      }).join('') + '</div></div>';

    /* 右侧栏 5：同矿源关联行情品种 */
    var linkedVs = (p.varietyIds || []).filter(function (vid) { return !!MAP.variety[vid]; });
    if (linkedVs.length > 1) {
      h += '<div class="card side-card"><h3>同矿源关联行情品种</h3>' +
        linkedVs.map(function (vid) {
          var xv = MAP.variety[vid], xe = MAP.cat[xv.defaultSeriesId];
          return '<a class="aside-row" href="#/variety/' + esc(xv.id) + '?tab=geo" style="padding-left:0;padding-right:0">' +
            (window.MineGeo ? MineGeo.chemBadgeHtml(xv) : '') +
            '<span class="nm">' + esc(xv.name) + (v && xv.id === v.id ? ' <span class="tag">当前</span>' : '') + '</span>' +
            (xe ? '<span class="num ' + trendCls(xe.changePct) + '">' + fmtNum(xe.latest, xe.unit) + '</span>' : '') + '</a>';
        }).join('') + '</div>';
    }

    h += '</div></div>';
    return h;
  }

  function hasLivePrice(p) {
    return !!(p && p.primaryVarietyId && MAP.variety[p.primaryVarietyId] && MAP.cat[MAP.variety[p.primaryVarietyId].defaultSeriesId]);
  }

  function geoHrefOf(p) {
    if (p && p.primaryVarietyId && MAP.variety[p.primaryVarietyId]) return '#/variety/' + esc(p.primaryVarietyId) + '?tab=geo';
    return '#/geology/' + esc(p ? p.id : '');
  }

  function pageGeologyDetail(pid) {
    if (!window.MineGeoAtlas) return pageNotFound('地质知识库未加载');
    var p = MineGeoAtlas.getProfile(pid);
    if (!p) return pageNotFound('找不到该矿种地质档案');
    var v = (p.primaryVarietyId && MAP.variety[p.primaryVarietyId]) || null;
    var e = v ? MAP.cat[v.defaultSeriesId] : null;
    var geoInfo = v ? MineGeoAtlas.forVariety(v.id) : { profile: p, linkNote: '' };
    var catName = (MAP.category[p.category] && MAP.category[p.category].name) || '矿产';
    var h = '<div class="crumb"><a href="#/">首页</a> / <a href="#/geology">矿产地质手册</a> / <span>' + esc(p.name) + '</span></div>' +
      '<div class="page-title"><h1>' + esc(p.name) + '</h1>' +
      '<span class="tag">' + esc(catName) + '</span>' +
      (!e ? '<span class="tag">地质标准全覆盖收录</span>' : '') +
      '<span style="flex:1"></span>' +
      '<a class="btn btn-sm" href="#/geology">返回地质手册</a>' +
      (v ? '<a class="btn btn-sm btn-primary" href="#/variety/' + esc(v.id) + '">看实时行情</a>' : '') +
      '</div>';
    return h + renderVarietyGeology(v, e, geoInfo);
  }

  function filteredGeoProfiles() {
    if (!window.MineGeoAtlas) return [];
    return MineGeoAtlas.allProfiles().filter(function (p) {
      if (state.geoCat !== 'all' && p.category !== state.geoCat) return false;
      if (state.geoScope === 'priced' && !hasLivePrice(p)) return false;
      if (state.geoScope === 'atlas' && hasLivePrice(p)) return false;
      if (state.geoGenesis !== 'all' && p.genesisTags.indexOf(state.geoGenesis) < 0) return false;
      return MineGeoAtlas.matchQuery(p, state.geoQuery);
    });
  }

  function renderGeologyResults() {
    var all = MineGeoAtlas.allProfiles();
    var list = filteredGeoProfiles();
    if (!list.length) {
      return '<div class="card"><div class="empty"><div class="empty-title">没有匹配的矿种地质档案</div>' +
        '<div class="empty-desc">可尝试切换范围、成因类型、大类或清空搜索词（支持搜“斑岩”“高岭土”“0326”“石墨”“重晶石”等）。</div>' +
        '<div class="empty-actions"><button type="button" class="btn btn-sm btn-primary" data-act="geo-reset">清除筛选条件</button></div></div></div>';
    }

    if (state.geoView === 'table') {
      return '<div class="card table-wrap"><table class="data stack geo-ind-table"><thead><tr>' +
        '<th style="text-align:left">矿种</th><th style="text-align:left">主规范</th><th style="text-align:left">主要矿床类型</th>' +
        '<th style="text-align:left">一般工业指标摘要</th><th style="text-align:left">基本勘查工程间距（控制）</th>' +
        '<th style="text-align:left">大型规模下限</th><th>参考价 / 收录</th>' +
        '</tr></thead><tbody>' +
        list.map(function (p) {
          var pv = p.primaryVarietyId ? MAP.variety[p.primaryVarietyId] : null;
          var pe = pv && MAP.cat[pv.defaultSeriesId];
          var std = (p.standards && p.standards[0]) ? p.standards[0].code : '—';
          return '<tr>' +
            '<td data-label="矿种" style="text-align:left"><a class="name-cell" href="' + geoHrefOf(p) + '">' +
            '<span class="chem-badge geo-b-' + esc(p.category) + '">' + esc(p.symbol) + '</span>' +
            '<span class="name">' + esc(p.name) + '</span></a></td>' +
            '<td data-label="主规范" style="text-align:left" class="mono">' + esc(std) + '</td>' +
            '<td data-label="矿床类型" style="text-align:left;white-space:normal">' + esc(p.quickDigest.mainType) + '</td>' +
            '<td data-label="工业指标" style="text-align:left;white-space:normal">' + esc(p.quickDigest.gradeBrief) + '</td>' +
            '<td data-label="勘查网度" style="text-align:left;white-space:normal">' + esc(p.quickDigest.gridBrief) + '</td>' +
            '<td data-label="大型规模" style="text-align:left;white-space:normal">' + esc(p.quickDigest.scaleBrief) + '</td>' +
            '<td data-label="参考价">' + (pe ? '<span class="' + trendCls(pe.changePct) + '" style="font-weight:600">' + fmtNum(pe.latest, pe.unit) + '</span><span class="unit">' + esc(pe.unit) + '</span>' : '<span class="tag">标准收录</span>') + '</td>' +
            '</tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="geo-caveat" style="margin-top:12px">' + esc(MineGeoAtlas.STANDARD_CAVEAT) + '</div>';
    }

    return '<div class="atlas-grid">' + list.map(function (p, idx) {
      var pv = p.primaryVarietyId ? MAP.variety[p.primaryVarietyId] : null;
      var pe = pv && MAP.cat[pv.defaultSeriesId];
      var std = (p.standards && p.standards[0]) ? p.standards[0].code : '';
      var delay = Math.min(idx * 18, 300);
      return '<article class="card atlas-card atlas-stagger geo-cat-' + esc(p.category) + '" style="--i-delay:' + delay + 'ms">' +
        '<div class="ac-top">' +
        '<span class="chem-badge geo-b-' + esc(p.category) + '">' + esc(p.symbol) + '</span>' +
        '<div class="ac-title"><strong>' + esc(p.name) + '</strong>' +
        (std ? '<span class="mono ac-std">' + esc(std) + '</span>' : '') + '</div>' +
        (pe ? '<div class="ac-price"><b class="' + trendCls(pe.changePct) + '">' + fmtNum(pe.latest, pe.unit) + '</b>' +
          '<span class="' + trendCls(pe.changePct) + '">' + fmtPct(pe.changePct) + '</span></div>'
          : '<span class="tag">标准收录</span>') +
        '</div>' +
        '<div class="ac-tags">' + p.genesisTags.slice(0, 3).map(function (tg) {
          return '<span class="geo-genesis-tag">' + esc(tg) + '</span>';
        }).join('') + '</div>' +
        '<div class="ac-specs">' +
        '<div><span class="ac-k">矿床类型</span><span>' + esc(p.quickDigest.mainType) + '</span></div>' +
        '<div><span class="ac-k">工业指标</span><span>' + esc(p.quickDigest.gradeBrief) + '</span></div>' +
        '<div><span class="ac-k">勘查网度</span><span>' + esc(p.quickDigest.gridBrief) + '</span></div>' +
        '<div><span class="ac-k">大型规模</span><span>' + esc(p.quickDigest.scaleBrief) + '</span></div>' +
        '</div>' +
        '<div class="ac-foot">' +
        '<a class="btn btn-sm btn-primary" style="flex:1" href="' + geoHrefOf(p) + '">查阅地质档案</a>' +
        (pe && pv ? '<a class="btn btn-sm" href="#/variety/' + esc(pv.id) + '">看行情</a>' : '') +
        '</div></article>';
    }).join('') + '</div>' +
      '<div class="geo-caveat" style="margin-top:14px">' + esc(MineGeoAtlas.STANDARD_CAVEAT) + '</div>';
  }

  function pageGeology() {
    if (!window.MineGeoAtlas) return pageNotFound('地质知识库未加载');
    var all = MineGeoAtlas.allProfiles();
    var pricedCnt = all.filter(hasLivePrice).length;
    var atlasCnt = all.length - pricedCnt;
    var list = filteredGeoProfiles();
    var cats = D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var genesisList = MineGeoAtlas.allGenesisTags();

    var h = '<section class="geo-atlas-hero">' +
      '<canvas class="terrain-canvas" data-terrain="geo-header" aria-hidden="true"></canvas>' +
      '<div class="gah-body">' +
      '<div><div class="page-title" style="margin:0"><h1>矿产地质手册</h1>' +
      '<span class="tag">' + all.length + ' 份全覆盖档案 · ' + pricedCnt + ' 行情联动 + ' + atlasCnt + ' 规范补全</span></div>' +
      '<p class="gah-sub">全覆盖全部 ' + D.varieties.length + ' 个行情矿种及现行国家/行业固体矿产勘查规范（DZ/T 0200~0462、GB/T 25283、DZ/T 0400-2022），一站速查主要矿床类型、成因、一般工业指标、勘查网度与规模划分。</p></div>' +
      '<div class="gah-actions">' +
      '<div class="seg" role="tablist" aria-label="地质手册视图">' +
      '<button type="button" data-act="geo-view" data-v="cards"' + (state.geoView === 'cards' ? ' class="active"' : '') + '>矿种档案卡</button>' +
      '<button type="button" data-act="geo-view" data-v="table"' + (state.geoView === 'table' ? ' class="active"' : '') + '>指标与网度总表</button></div>' +
      '<button type="button" class="btn btn-sm" data-act="geo-csv">导出速查 CSV</button>' +
      '</div></div><div class="caliper-rule" aria-hidden="true"></div></section>';

    /* 三维筛选栏：范围 + 矿类 + 成因 */
    h += '<div class="card geo-filter-card">' +
      '<div class="toolbar" style="margin-bottom:8px"><div class="chip-bar">' +
      '<button type="button" class="chip' + (state.geoScope === 'all' ? ' active' : '') + '" data-act="geo-scope" data-v="all">全部档案 (' + all.length + ')</button>' +
      '<button type="button" class="chip' + (state.geoScope === 'priced' ? ' active' : '') + '" data-act="geo-scope" data-v="priced">含实时行情 (' + pricedCnt + ')</button>' +
      '<button type="button" class="chip' + (state.geoScope === 'atlas' ? ' active' : '') + '" data-act="geo-scope" data-v="atlas">纯地质规范 (' + atlasCnt + ')</button>' +
      '<span style="width:1px;height:16px;background:var(--border-strong);margin:0 4px"></span>' +
      '<button type="button" class="chip' + (state.geoCat === 'all' ? ' active' : '') + '" data-act="geo-cat" data-v="all">全部矿类</button>' +
      cats.map(function (c) {
        var cnt = all.filter(function (p) { return p.category === c.id; }).length;
        return '<button type="button" class="chip' + (state.geoCat === c.id ? ' active' : '') + '" data-act="geo-cat" data-v="' + esc(c.id) + '">' + esc(c.name) + ' (' + cnt + ')</button>';
      }).join('') +
      '</div><span class="spacer"></span>' +
      '<input class="filter-input" id="geoFilter" type="search" value="' + esc(state.geoQuery) + '" placeholder="搜矿种 / 矿床 / 典型矿床 / 规范号" style="min-width:230px"></div>' +
      '<div class="chip-bar">' +
      genesisList.map(function (g) {
        return '<button type="button" class="chip geo-gchip' + (state.geoGenesis === g.id ? ' active' : '') + '" data-act="geo-genesis" data-v="' + esc(g.id) + '">' + esc(g.label) + '</button>';
      }).join('') +
      '<span class="gap-note" id="geoMatchCount" style="margin-left:auto">匹配 ' + list.length + ' / ' + all.length + ' 个矿种档案</span>' +
      ((state.geoCat !== 'all' || state.geoScope !== 'all' || state.geoGenesis !== 'all' || state.geoQuery)
        ? '<button type="button" class="btn btn-sm" data-act="geo-reset">重置筛选</button>'
        : '') +
      '</div></div>';

    h += '<div id="geoResults">' + renderGeologyResults() + '</div>';
    return h;
  }

  /* ------------------------------------------------------------ 多品种对比页 */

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

    var h = '<div class="page-title"><h1>多品种归一化对比</h1><span class="tag">最多 6 个</span></div>';
    h += '<div class="page-sub">区间首个数据点统一归一为 100，比较相对强弱与走势形态，不做跨单位换算。</div>';

    /* 矿产产业链一键组合 */
    var validPresets = CMP_PRESETS.filter(function (p) { return p.ids.every(function (x) { return !!MAP.variety[x]; }); });
    h += '<div class="card" style="padding:14px;margin-bottom:14px">';
    if (validPresets.length) {
      h += '<div class="toolbar" style="margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--border)">' +
        '<span class="gap-note">矿产产业链预设：</span>' +
        validPresets.map(function (p) {
          return '<button class="chip" data-act="cmp-preset" data-ids="' + esc(p.ids.join(',')) + '">' + esc(p.label) + '</button>';
        }).join('') + '</div>';
    }

    var catsSorted = D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    catsSorted.forEach(function (c) {
      var vs = D.varieties.filter(function (v) { return v.category === c.id; });
      if (!vs.length) return;
      h += '<div class="picker-group"><div class="picker-cat">' + (window.MineGeo ? MineGeo.iconHtml(c.id) : '') +
        '<span>' + esc(c.name) + '</span></div><div class="picker">';
      vs.forEach(function (v) {
        var on = ids.indexOf(v.id) >= 0;
        var dis = !on && ids.length >= 6;
        h += '<button class="pick' + (on ? ' on' : '') + '" data-act="pick" data-id="' + esc(v.id) + '"' + (dis ? ' disabled' : '') + '>' + esc(v.name) + '</button>';
      });
      h += '</div></div>';
    });

    h += '<div style="display:flex;gap:10px;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid var(--border);flex-wrap:wrap">' +
      rangeSeg('cmp-range', state.cmpRange, [['30', '30天'], ['90', '90天'], ['365', '1年'], ['all', '全部']]) +
      '<button class="ma-chip' + (state.cmpAlign ? ' active' : '') + '" data-act="cmp-align">共同起始日对齐</button>' +
      '<span class="spacer" style="margin-left:auto"></span>' +
      (watchIds.length >= 2 ? '<button class="btn btn-sm" data-act="cmp-watch">载入自选品种</button>' : '') +
      '<button class="btn btn-sm" data-act="cmp-copy-link">复制对比链接</button>' +
      '<button class="btn btn-sm" data-act="cmp-clear">清空所选</button></div></div>';

    if (ids.length < 2) {
      return h + '<div class="card"><div class="empty">' +
        '<div class="empty-title">' + (ids.length === 1 ? '再选 1 个品种即可生成对比图' : '选择 2 至 6 个品种开始对比') + '</div>' +
        '<div class="empty-desc">点击上方矿产产业链预设组，或自行点选任意品种。</div></div></div>';
    }

    var rawList = [];
    ids.forEach(function (id, i) {
      var v = MAP.variety[id], s = MAP.series[v.defaultSeriesId];
      if (!s) return;
      var pts = filterRange(s.points, state.cmpRange);
      if (pts.length < 2) return;
      rawList.push({ id: id, v: v, s: s, pts: pts, color: MineChart.palette[i % MineChart.palette.length], hidden: !!state.cmpHidden[id] });
    });

    var alignedFrom = null, alignFallback = false;
    if (state.cmpAlign && rawList.length >= 2) {
      var maxStart = '';
      rawList.forEach(function (item) { if (item.pts[0][0] > maxStart) maxStart = item.pts[0][0]; });
      var cutList = rawList.map(function (item) { return item.pts.filter(function (p) { return p[0] >= maxStart; }); });
      if (cutList.every(function (arr) { return arr.length >= 2; })) {
        alignedFrom = maxStart;
        rawList.forEach(function (item, idx) { item.pts = cutList[idx]; });
      } else alignFallback = true;
    }

    var cfgSeries = rawList.map(function (item) {
      return {
        points: item.pts, label: item.v.name, freq: item.s.freq,
        noGap: isTradingCalendar(item.s.sourceId), color: item.color, hidden: item.hidden
      };
    });

    var cmpCaption = '多品种归一化对比（' + rawList.map(function (x) { return x.v.name; }).join(' / ') + '）· 基准=100';
    h += '<div class="card chart-card">' +
      '<div class="chart-head"><strong style="font-size:13.5px">归一化走势（基准 = 100）</strong>' +
      '<span class="gap-note">' + (alignedFrom ? '已按共同起点 ' + esc(alignedFrom) + ' 对齐' : (alignFallback ? '时间交集不足，已回退各自起始日' : '按各自区间首点 = 100')) + '</span>' +
      '<span class="spacer" style="margin-left:auto"></span>' +
      '<button class="btn btn-sm" data-act="export-png" data-name="多品种对比_' + esc(state.cmpRange) + '" data-caption="' + esc(cmpCaption) + '">保存带图签 PNG</button></div>' +
      '<div class="chart-host" id="chart"></div>' +
      '<div class="legend">' + rawList.map(function (item) {
        return '<button type="button" class="legend-btn' + (item.hidden ? ' off' : '') + '" data-act="cmp-toggle-line" data-id="' + esc(item.id) + '" title="点击隐藏或显示该曲线">' +
          '<i style="background:' + item.color + '"></i>' + esc(item.v.name) + '</button>';
      }).join('') + '</div></div>';

    var maxCmpAbs = 1;
    var rowStats = rawList.map(function (item) {
      var st = computeStats(item.pts, item.s.freq);
      if (st && Math.abs(st.chgPct) > maxCmpAbs) maxCmpAbs = Math.abs(st.chgPct);
      return { item: item, st: st };
    });

    h += '<div class="section-head"><h2>区间相对表现</h2><span class="hint">按上方图表实际起点测算</span></div>';
    h += '<div class="card table-wrap"><table class="data stack"><thead><tr>' +
      '<th>品种</th><th>区间涨跌幅</th><th>区间最高 / 最低</th><th>最大回撤</th><th>年化波动率</th><th>最新价</th><th>单位</th></tr></thead><tbody>';
    rowStats.forEach(function (rs) {
      var item = rs.item, v = item.v, s = item.s, st = rs.st, e = MAP.cat[v.defaultSeriesId];
      h += '<tr>' +
        '<td data-label="品种"><a class="name-cell" href="#/variety/' + esc(item.id) + '">' +
        '<span class="name" style="border-left:3px solid ' + item.color + ';padding-left:7px">' + esc(v.name) + '</span></a></td>' +
        '<td data-label="区间涨跌幅">' + divBarHtml(st ? st.chgPct : null, maxCmpAbs) + '</td>' +
        '<td data-label="最高 / 最低">' + (st ? fmtNum(st.hi, s.unit) + ' / ' + fmtNum(st.lo, s.unit) : '—') + '</td>' +
        '<td data-label="最大回撤" class="down">' + (st ? st.maxDrawdown.toFixed(2) + '%' : '—') + '</td>' +
        '<td data-label="年化波动率">' + (st && st.vol != null ? st.vol.toFixed(1) + '%' : '—') + '</td>' +
        '<td data-label="最新价">' + (e ? fmtNum(e.latest, e.unit) : '—') + '</td>' +
        '<td data-label="单位" style="text-align:left">' + (e ? esc(e.unit) : '—') + '</td></tr>';
    });
    h += '</tbody></table></div>';

    if (cfgSeries.length >= 1) {
      pendingChart = { kind: 'compare', series: cfgSeries, exportTitle: cmpCaption };
    }
    return h;
  }

  /* ------------------------------------------------------------ 自选页 */

  function pageWatchlist() {
    var ids = getWatch().filter(function (id) { return MAP.variety[id]; });
    var h = '<div class="page-title"><h1>我的自选</h1><span class="tag">' + ids.length + ' 个品种</span><span style="margin-left:auto"></span>';
    if (ids.length >= 2) h += '<button class="btn btn-sm btn-primary" data-act="watch-compare">对比前 ' + Math.min(6, ids.length) + ' 个自选</button>';
    if (ids.length) h += '<button class="btn btn-sm" data-act="watch-clear">清空自选</button>';
    h += '</div><div class="page-sub">自选清单只保存在当前浏览器本地，不上传也不跨设备同步。</div>';

    if (!ids.length) {
      return h + '<div class="card"><div class="empty"><div class="empty-title">自选列表为空</div>' +
        '<div class="empty-desc">在总览表或品种详情点击星标，即可把常看矿种固定到这里。</div>' +
        '<div class="empty-actions"><a class="btn btn-sm btn-primary" href="#/">去总览挑选品种</a></div></div></div>';
    }
    return h + '<div class="var-grid">' + ids.map(function (id) { return varCard(MAP.variety[id]); }).join('') + '</div>';
  }

  /* ------------------------------------------------------------ 涨跌榜（内嵌双向柱状条） */

  var RANK_PERIODS = [
    ['latest', '最新一期', 'changePct'], ['7d', '近 7 日', 'chg7d'], ['30d', '近 30 日', 'chg30d'],
    ['90d', '近 90 日', 'chg90d'], ['365d', '近 1 年', 'chg365d'], ['ytd', '年初至今', 'chgYtd']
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
    var list = activeAll.filter(function (e) { return e[field] != null && isFinite(e[field]); });
    list.sort(function (a, b) { return tab === 'down' ? a[field] - b[field] : b[field] - a[field]; });
    var excluded = activeAll.length - list.length;

    var maxAbs = 1;
    list.forEach(function (e) { if (Math.abs(e[field]) > maxAbs) maxAbs = Math.abs(e[field]); });

    var h = '<div class="page-title"><h1>矿产品涨跌榜</h1><span class="tag">' + esc(pMeta[1]) + '</span></div>';
    h += '<div class="page-sub">不同口径独立参与排名，已自动排除停报序列' +
      (excluded > 0 ? '，另有 ' + excluded + ' 条历史长度不足「' + pMeta[1] + '」未列入' : '') + '。</div>';

    h += '<div class="toolbar"><div class="tabs">' +
      '<button class="tab' + (tab === 'up' ? ' active' : '') + '" data-act="rank-tab" data-v="up">涨幅榜</button>' +
      '<button class="tab' + (tab === 'down' ? ' active' : '') + '" data-act="rank-tab" data-v="down">跌幅榜</button></div>' +
      rangeSeg('rank-period', state.rankPeriod, RANK_PERIODS.map(function (x) { return [x[0], x[1]]; })) + '</div>';

    h += '<div class="chip-bar" style="margin-bottom:14px">' +
      '<button class="chip' + (state.rankCat === 'all' ? ' active' : '') + '" data-act="rank-cat" data-v="all">全部分类</button>' +
      D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (c) {
        return '<button class="chip' + (state.rankCat === c.id ? ' active' : '') + '" data-act="rank-cat" data-v="' + esc(c.id) + '">' + esc(c.name) + '</button>';
      }).join('') + '</div>';

    h += '<div class="card table-wrap"><table class="data stack"><thead><tr>' +
      '<th>#</th><th>矿种标本</th><th>最新价</th><th>单期涨跌</th><th>' + esc(pMeta[1]) + '涨跌幅（含强度条）</th><th>近 30 日</th><th>数据截至</th><th>来源</th><th>新鲜度</th>' +
      '</tr></thead><tbody>';

    if (!list.length) {
      h += '<tr><td colspan="9"><div class="empty"><div class="empty-title">当前筛选与周期下暂无可用排名</div></div></td></tr>';
    } else {
      list.forEach(function (e, i) {
        var v = MAP.variety[e.varietyId];
        h += '<tr>' +
          '<td data-label="#" style="text-align:left;color:var(--text-3)">' + (i + 1) + '</td>' +
          '<td data-label="矿种"><a class="name-cell" href="#/variety/' + esc(e.varietyId) + '?series=' + esc(e.seriesId) + '">' +
          (v && window.MineGeo ? MineGeo.chemBadgeHtml(v) : '') + '<span class="name">' + esc(e.varietyName) + '</span></a>' + demoTag(e) + '</td>' +
          '<td data-label="最新价">' + fmtNum(e.latest, e.unit) + '<span class="unit">' + esc(e.unit) + '</span></td>' +
          '<td data-label="单期涨跌" class="' + trendCls(e.change) + '">' + fmtSigned(e.change, e.unit) + '</td>' +
          '<td data-label="' + esc(pMeta[1]) + '">' + divBarHtml(e[field], maxAbs) + '</td>' +
          '<td data-label="近 30 日" class="' + trendCls(e.chg30d) + '">' + fmtPct(e.chg30d) + '</td>' +
          '<td data-label="数据截至">' + esc(e.asOf) + '</td>' +
          '<td data-label="来源" style="text-align:left">' + trustBadge(e) + '</td>' +
          '<td data-label="新鲜度" style="text-align:left">' + freshBadge(e.freshness) + '</td></tr>';
      });
    }
    return h + '</tbody></table></div>';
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

  function filteredSpecsList() {
    var kw = state.specsQuery.trim().toLowerCase();
    return D.series.filter(function (s) {
      var v = MAP.variety[s.varietyId] || {};
      var e = MAP.cat[s.id];
      if (state.specsCat !== 'all' && v.category !== state.specsCat) return false;
      if (state.specsSource !== 'all' && s.sourceId !== state.specsSource) return false;
      if (state.specsTrust !== 'all' && (!e || String(e.trust || '').toUpperCase() !== state.specsTrust)) return false;
      if (state.specsAbnormal && (!e || e.freshness === 'normal')) return false;
      if (kw) {
        var hitV = matchVarietyQuery(v, kw);
        var hitL = String(s.label || '').toLowerCase().indexOf(kw) >= 0;
        if (!hitV && !hitL) return false;
      }
      return true;
    });
  }

  function pageSpecs() {
    var filtered = filteredSpecsList();
    var h = '<div class="page-title"><h1>口径字典</h1><span class="tag">显示 ' + filtered.length + ' / 共 ' + D.series.length + ' 条</span>' +
      '<span style="margin-left:auto"></span><button class="btn btn-sm" data-act="specs-csv">导出口径清单 CSV</button></div>';
    h += '<div class="page-sub">一条序列对应唯一的「品种 + 口径 + 来源」。不同口径或不同来源的数据永不合并成一条线。</div>';

    h += '<div class="toolbar"><div class="chip-bar">' +
      '<button class="chip' + (state.specsCat === 'all' ? ' active' : '') + '" data-act="specs-cat" data-v="all">全部分类</button>' +
      D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (c) {
        return '<button class="chip' + (state.specsCat === c.id ? ' active' : '') + '" data-act="specs-cat" data-v="' + esc(c.id) + '">' + esc(c.name) + '</button>';
      }).join('') +
      '</div><span class="spacer"></span>' +
      '<button class="ma-chip' + (state.specsAbnormal ? ' active' : '') + '" data-act="specs-abnormal">仅看滞后/停报</button>' +
      '<select class="sortsel" data-act="specs-trust" aria-label="按可信度筛选">' +
      ['all', 'A', 'B', 'C', 'D'].map(function (t) {
        return '<option value="' + t + '"' + (state.specsTrust === t ? ' selected' : '') + '>' + (t === 'all' ? '全部等级' : t + ' 级可信度') + '</option>';
      }).join('') + '</select>' +
      '<select class="sortsel" data-act="specs-source" aria-label="按来源筛选"><option value="all"' + (state.specsSource === 'all' ? ' selected' : '') + '>全部来源</option>' +
      D.sources.map(function (src) {
        return '<option value="' + esc(src.id) + '"' + (state.specsSource === src.id ? ' selected' : '') + '>' + esc(src.name) + '</option>';
      }).join('') + '</select>' +
      '<input class="filter-input" id="specsFilter" type="search" value="' + esc(state.specsQuery) + '" placeholder="筛选品种或口径"></div>';

    h += '<div class="card table-wrap"><table class="data stack"><thead><tr>' +
      '<th>品种</th><th>口径描述</th><th>单位</th><th>频率</th><th>来源与等级</th><th>新鲜度</th><th>数据点</th><th>起始</th><th>最新</th><th>数据性质</th>' +
      '</tr></thead><tbody>';

    if (!filtered.length) {
      h += '<tr><td colspan="10"><div class="empty"><div class="empty-title">没有匹配的报价序列</div>' +
        '<div class="empty-actions"><button class="btn btn-sm" data-act="specs-reset">清除筛选条件</button></div></div></td></tr>';
    } else {
      filtered.forEach(function (s) {
        var v = MAP.variety[s.varietyId] || {}, e = MAP.cat[s.id];
        h += '<tr>' +
          '<td data-label="品种"><a class="name-cell" href="#/variety/' + esc(s.varietyId) + '?series=' + esc(s.id) + '">' +
          (window.MineGeo ? MineGeo.chemBadgeHtml(v) : '') + '<span class="name">' + esc(v.name || s.varietyId) + '</span></a></td>' +
          '<td data-label="口径" style="text-align:left">' + esc(cleanText(s.label || '')) + '</td>' +
          '<td data-label="单位" style="text-align:left">' + esc(s.unit) + '</td>' +
          '<td data-label="频率" style="text-align:left">' + esc(freqName(s.freq)) + '</td>' +
          '<td data-label="来源" style="text-align:left">' + (e ? trustBadge(e) : esc(srcShort(s.sourceId))) + '</td>' +
          '<td data-label="新鲜度" style="text-align:left">' + (e ? freshBadge(e.freshness) : '—') + '</td>' +
          '<td data-label="数据点">' + s.points.length + '</td>' +
          '<td data-label="起始">' + esc(s.historyStart || (s.points[0] && s.points[0][0]) || '—') + '</td>' +
          '<td data-label="最新">' + esc(s.updatedAt) + '</td>' +
          '<td data-label="数据性质" style="text-align:left">' + seriesNature(s, e) + '</td></tr>';
      });
    }
    return h + '</tbody></table></div>';
  }

  /* ------------------------------------------------------------ 地质图例与数据说明页 */

  function pageAbout() {
    var cats = D.categories.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var h = '<div class="page-title"><h1>地质图例与数据说明</h1><span class="tag">界面 v3.8 · 数据 v' + esc((D.meta && D.meta.version) || '3.7.0') + '</span></div>';
    h += '<div class="page-sub">五大矿种岩性图例、公开来源可信度分级、断层缺口规则与新鲜度判定标尺。</div>';

    /* 五大矿种可视化图例卡 + 设计材质与图谱溯源展板 */
    h += '<div class="card side-card" style="margin-bottom:16px"><h3>五大矿种岩性图例与天然矿物色谱</h3><div class="legend-grid">';
    cats.forEach(function (c) {
      var cm = window.MineGeo ? MineGeo.catMeta(c.id) : { code: '', lithName: '', deposit: '' };
      h += '<a class="legend-card" href="#/category/' + esc(c.id) + '">' +
        '<div class="legend-swatch lith-' + esc(c.id) + '" style="border-top:3px solid var(' + esc(cm.colorVar || '--accent') + ')"></div>' +
        '<div class="legend-info"><strong>' + (window.MineGeo ? MineGeo.iconHtml(c.id) : '') + esc(c.name) + '</strong>' +
        '<span class="gap-note">' + esc(cm.lithName) + '</span>' +
        '<span class="gap-note">' + esc(cm.deposit) + '</span></div></a>';
    });
    h += '</div>' +
      '<div class="ref-gallery">' +
      '<figure class="ref-figure"><img src="assets/img/material-moodboard.jpg" alt="地质、自然与工程三合一材质情绪板" loading="lazy">' +
      '<figcaption><b>材质基调 · 地质 × 自然 × 工程</b> — 洞石石灰岩、深板岩、拉丝铝、做旧铜与等高线棉纸构成全站表面与发丝线秩序。</figcaption></figure>' +
      '<figure class="ref-figure"><img src="assets/img/cartography-plate.jpg" alt="地质图谱与天然矿物七色谱" loading="lazy">' +
      '<figcaption><b>色谱与图例 · 矿石切片与手绘剖面</b> — 五大矿种与涨跌语义均取自天然铁红陶土、生赭黄、氧化铜绿、板岩钴蓝与黄铜色系。</figcaption></figure>' +
      '</div></div>';

    h += '<div class="detail-top"><div class="detail-col">';
    h += '<div class="card side-card"><h3>核心数据铁律</h3>' +
      '<p style="margin:0 0 10px;font-size:13px;line-height:1.75;max-width:66ch">' +
      '不同矿种在更新频率、品位含税口径与来源权威度上差异很大。本站把各家公开行情统一到同一套结构，绝不把不同口径取平均合成一条假曲线。</p>' +
      '<p style="margin:0;font-size:13px;line-height:1.75;max-width:66ch">' +
      '三条硬约束：一条走势线只对应唯一的「品种 + 口径 + 来源」；缺失日以地质断层斜纹显式断开，绝不插值或前值填充；每条报价同步标明截止日、来源等级与新鲜度。</p></div>';

    h += '<div class="card side-card"><h3>公开数据来源（共 ' + D.sources.length + ' 家）</h3>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>来源</th><th>等级</th><th>说明</th></tr></thead><tbody>' +
      D.sources.map(function (src) {
        return '<tr><td style="text-align:left"><b>' + esc(src.name) + '</b></td>' +
          '<td style="text-align:left"><span class="badge badge-' + String(src.trust || 'D').toLowerCase() + '">' + esc(src.trust) + '</span></td>' +
          '<td style="text-align:left;white-space:normal">' + esc(src.note || '') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';

    h += '<div class="card side-card"><h3>新鲜度判定标尺</h3>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>更新频率</th><th>正常</th><th>滞后</th><th>停报</th></tr></thead><tbody>' +
      '<tr><td style="text-align:left">日频（按工作日计）</td><td>≤ 1 个工作日</td><td>2–5 个工作日</td><td>&gt; 5 个工作日</td></tr>' +
      '<tr><td style="text-align:left">周频</td><td>≤ 7 天</td><td>8–21 天</td><td>&gt; 21 天</td></tr>' +
      '<tr><td style="text-align:left">不定期</td><td>≤ 21 天</td><td>22–45 天</td><td>&gt; 45 天</td></tr>' +
      '<tr><td style="text-align:left">月频</td><td>≤ 31 天</td><td>32–62 天</td><td>&gt; 62 天</td></tr>' +
      '</tbody></table></div>' +
      '<div class="gap-note" style="margin-top:8px">滞后与停报序列全站显式提示，停报序列自动排除出涨跌榜与领涨领跌播报。</div></div>';

    h += '</div><div class="detail-col">';
    h += '<div class="card side-card"><h3>可信度分级</h3><div class="spec-list">' +
      '<div class="spec-item"><span class="k"><span class="badge badge-a">A</span></span><span class="v">交易所或官方机构发布</span></div>' +
      '<div class="spec-item"><span class="k"><span class="badge badge-b">B</span></span><span class="v">商业报价机构与权威镜像</span></div>' +
      '<div class="spec-item"><span class="k"><span class="badge badge-c">C</span></span><span class="v">行业媒体转载或公开报价</span></div>' +
      '<div class="spec-item"><span class="k"><span class="badge badge-d">D</span></span><span class="v">内部询价与人工录入</span></div>' +
      '</div></div>';

    h += '<div class="card side-card"><h3>物探交互与离线能力</h3><div style="font-size:13px;line-height:1.85">' +
      '<div>1. 按 <code>Ctrl+K</code> 或 <code>/</code> 呼出全局矿产指令检索舱，支持化学式与股票代码秒检。</div>' +
      '<div>2. 在详情页主走势图上按住左右拖动，可拉出激光区间测距带，即时测算任意两日价差与涨幅。</div>' +
      '<div>3. 支持导出区间/全量 CSV、保存带矿种图签的 2× 高清 PNG，并支持双击 <code>index.html</code> 离线运行。</div>' +
      '</div></div>';

    h += '<div class="card side-card"><h3>免责声明</h3><p style="margin:0;font-size:13px;line-height:1.75">' +
      (D.meta && D.meta.disclaimer ? esc(D.meta.disclaimer) : '价格口径以各来源为准，本站不构成任何交易或投资建议。') +
      '</p><div class="gap-note" style="margin-top:10px">版本 ' + (D.meta ? esc(D.meta.version) : '3.0.0') +
      '，生成于 ' + (D.meta ? esc(D.meta.generatedAt) : '—') + '</div></div>';
    h += '</div></div>';
    return h;
  }

  function pageNotFound(msg) {
    return '<div class="card"><div class="empty"><div class="empty-title">' + esc(msg || '找不到该页面') + '</div>' +
      '<div class="empty-desc">链接可能已失效，或品种编号不存在。</div>' +
      '<div class="empty-actions"><a class="btn btn-sm btn-primary" href="#/">返回总览</a></div></div></div>';
  }

  /* ------------------------------------------------------------ 渲染后处理 */

  function afterRender(loc, keep) {
    document.querySelectorAll('[data-spark]').forEach(function (host) {
      var e = MAP.cat[host.getAttribute('data-spark')];
      if (!e || !e.spark) return;
      MineChart.spark(host, e.spark, trendColor(e.changePct));
    });

    if (window.MineTerrain) MineTerrain.mountAll(document.getElementById('view'));
    if (window.MineMotion) MineMotion.afterRender(document.getElementById('view'), fmtNum, keep);

    bindInlineFilters(loc);
    drawIntraday();

    if (!pendingChart) return;
    var host = document.getElementById('chart');
    if (!host) { pendingChart = null; return; }

    var cfg = { series: pendingChart.series, exportTitle: pendingChart.exportTitle };
    if (pendingChart.kind === 'compare') {
      cfg.normalize = true;
      cfg.area = false;
      cfg.height = 360;
      cfg.freq = 'daily';
      cfg.minDecimals = 0;
      cfg.maxDecimals = 0;
      cfg.measurable = false;
      cfg.tipRender = function (t, rows) {
        var html = '<div class="tt-date">' + fmtDateFull(t) + '</div>';
        rows.forEach(function (r) {
          var diffDays = Math.round(Math.abs(r.point.t - t) / DAY);
          html += '<div class="tt-row"><span class="tt-dot" style="background:' + r.color + '"></span>' +
            '<span class="tt-k">' + esc(r.label) +
            (diffDays > 1 ? ' <span style="opacity:.65">(' + fmtDateFull(r.point.t).slice(5) + ')</span>' : '') + '</span>' +
            '<span class="tt-v">' + group(r.point.v, 1) + ' (' + fmtPct(r.point.v - 100) + ')</span></div>';
        });
        return html;
      };
    } else {
      cfg.area = true;
      cfg.height = 330;
      cfg.freq = pendingChart.freq;
      cfg.unit = pendingChart.unit;
      cfg.minDecimals = pendingChart.minDecimals || 0;
      cfg.ma = pendingChart.ma;
      cfg.markExtremes = pendingChart.markExtremes;
      cfg.measurable = true;
    }

    chartObj = MineChart.line(host, cfg);
    pendingChart = null;
  }

  function bindInlineFilters(loc) {
    var bindInput = function (id, setter) {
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
    if (loc.name === 'home') bindInput('homeFilter', function (v) { state.homeQuery = v; });
    else if (loc.name === 'variety') bindInput('histFilter', function (v) { state.histFilter = v; state.histPage = 1; });
    else if (loc.name === 'specs') bindInput('specsFilter', function (v) { state.specsQuery = v; });
    else if (loc.name === 'geology') {
      var geoEl = document.getElementById('geoFilter');
      if (geoEl) {
        var composing = false;
        var refreshGeo = function () {
          state.geoQuery = geoEl.value;
          var resEl = document.getElementById('geoResults');
          if (resEl) {
            resEl.innerHTML = renderGeologyResults();
            if (window.MineMotion) MineMotion.afterRender(resEl, fmtNum, true);
          }
          var cntEl = document.getElementById('geoMatchCount');
          if (cntEl && window.MineGeoAtlas) {
            cntEl.textContent = '匹配 ' + filteredGeoProfiles().length + ' / ' + MineGeoAtlas.allProfiles().length + ' 个矿种档案';
          }
        };
        geoEl.addEventListener('compositionstart', function () { composing = true; });
        geoEl.addEventListener('compositionend', function () { composing = false; refreshGeo(); });
        geoEl.addEventListener('input', function () { if (!composing) refreshGeo(); });
      }
    }
  }

  function pad2n(n) { return n < 10 ? '0' + n : String(n); }
  function fmtHM(d) { return pad2n(d.getHours()) + ':' + pad2n(d.getMinutes()) + ':' + pad2n(d.getSeconds()); }

  function redrawIntraday() {
    var host = document.getElementById('chart-iv');
    if (!host || !state.intraday) return;
    var sid = state.intraday, iv = intradayLive[sid] || intradayCache[sid];
    if (!iv || !iv.points || !iv.points.length) return;
    var up = iv.prevClose ? iv.points[iv.points.length - 1][1] >= iv.prevClose : true;
    if (iv.tradeDate) {
      var dt = document.getElementById('iv-date');
      if (dt) dt.textContent = iv.tradeDate;
    }
    if (ivChart) { ivChart.destroy(); ivChart = null; }
    ivChart = MineChart.line(host, {
      series: [{ points: iv.points, label: iv.name || '', color: trendColor(up ? 1 : -1), noGap: false }],
      freq: 'intraday', unit: iv.unit, height: 310, area: false, measurable: true,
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

  /* -------------------------------------------------------------- 事件分发 */

  function onClick(ev) {
    var t = ev.target;
    var btn = t && t.closest ? t.closest('[data-act]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-act');

    if (act === 'star') {
      ev.preventDefault(); ev.stopPropagation();
      toggleWatch(btn.getAttribute('data-id'));
      routeKeep(); return;
    }
    if (act === 'home-cat') { state.homeCat = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'home-view') { state.homeView = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'home-col-sort') { state.homeSort = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'home-reset') { state.homeCat = 'all'; state.homeQuery = ''; routeKeep(); return; }
    if (act === 'specs-cat') { state.specsCat = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'specs-abnormal') { state.specsAbnormal = !state.specsAbnormal; routeKeep(); return; }
    if (act === 'specs-reset') {
      state.specsCat = 'all'; state.specsSource = 'all'; state.specsTrust = 'all'; state.specsAbnormal = false; state.specsQuery = '';
      routeKeep(); return;
    }
    if (act === 'specs-csv') { exportSpecsCSV(); return; }
    if (act === 'geo-cat') { state.geoCat = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'geo-scope') { state.geoScope = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'geo-genesis') { state.geoGenesis = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'geo-view') { state.geoView = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'geo-reset') { state.geoCat = 'all'; state.geoScope = 'all'; state.geoGenesis = 'all'; state.geoQuery = ''; routeKeep(); return; }
    if (act === 'geo-csv') { exportGeologyCSV(); return; }
    if (act === 'geo-grid-tab') {
      var gPid = btn.getAttribute('data-pid');
      var gIdx = parseInt(btn.getAttribute('data-idx'), 10);
      var gProf = window.MineGeoAtlas ? MineGeoAtlas.getProfile(gPid) : null;
      if (!gProf || !isFinite(gIdx)) return;
      state.geoGridIdx[gPid] = gIdx;
      var gBar = btn.closest('.geo-grid-tabs');
      if (gBar) {
        gBar.querySelectorAll('.geo-grid-tab').forEach(function (b) { b.classList.toggle('active', b === btn); });
        if (window.MineMotion && MineMotion.syncVernier) MineMotion.syncVernier(gBar);
      }
      var gBody = document.getElementById('geoGridBody');
      if (gBody) {
        gBody.innerHTML = renderGeoGridBody(gProf, gIdx);
      }
      return;
    }
    if (act === 'geo-jump') {
      var secKey = btn.getAttribute('data-v');
      var secEl = document.querySelector('[data-geo-sec="' + secKey + '"]');
      if (secEl) {
        var headerH = 122;
        var targetTop = Math.max(0, secEl.getBoundingClientRect().top + window.scrollY - headerH);
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
        if (window.MineMotion && MineMotion.pulseTarget) MineMotion.pulseTarget(secEl, secKey);
      }
      return;
    }
    if (act === 'hist-reset') { state.histFilter = ''; state.histPage = 1; routeKeep(); return; }
    if (act === 'reload-page') { location.reload(); return; }

    if (act === 'series') {
      var sid = btn.getAttribute('data-id'), s = MAP.series[sid];
      if (!s) return;
      state.histPage = 1;
      navigate('#/variety/' + s.varietyId + '?series=' + encodeURIComponent(sid), true); return;
    }
    if (act === 'range') { state.range = btn.getAttribute('data-v'); state.histPage = 1; routeKeep(); return; }
    if (act === 'ma-toggle') {
      var n = parseInt(btn.getAttribute('data-v'), 10), idx = state.ma.indexOf(n);
      if (idx >= 0) state.ma.splice(idx, 1); else state.ma.push(n);
      routeKeep(); return;
    }
    if (act === 'extreme-toggle') { state.markExtremes = !state.markExtremes; routeKeep(); return; }
    if (act === 'export-png') {
      if (chartObj) chartObj.exportPng((btn.getAttribute('data-name') || 'chart') + '.png', btn.getAttribute('data-caption') || '');
      return;
    }
    if (act === 'hist-page') {
      var p = parseInt(btn.getAttribute('data-v'), 10);
      if (isFinite(p) && p >= 1) { state.histPage = p; routeKeep(); } return;
    }
    if (act === 'hist-all') { state.histAll = !state.histAll; state.histPage = 1; routeKeep(); return; }
    if (act === 'add-cmp') {
      var vid = btn.getAttribute('data-id');
      if (vid && state.cmpIds.indexOf(vid) < 0) {
        if (state.cmpIds.length >= 6) state.cmpIds.shift();
        state.cmpIds.push(vid);
      }
      navigate(compareShareHash()); return;
    }
    if (act === 'cmp-pair') {
      state.cmpIds = [btn.getAttribute('data-a'), btn.getAttribute('data-b')].filter(Boolean);
      state.cmpHidden = {};
      navigate(compareShareHash()); return;
    }
    if (act === 'cmp-preset') {
      var arrP = (btn.getAttribute('data-ids') || '').split(',').filter(function (x) { return !!MAP.variety[x]; }).slice(0, 6);
      if (arrP.length >= 2) { state.cmpIds = arrP; state.cmpHidden = {}; navigate(compareShareHash(), true); }
      return;
    }
    if (act === 'cmp-toggle-line') {
      var lid = btn.getAttribute('data-id');
      if (lid) { state.cmpHidden[lid] = !state.cmpHidden[lid]; routeKeep(); }
      return;
    }
    if (act === 'intraday') {
      var ivId = btn.getAttribute('data-id');
      if (!ivId) return;
      if (state.intraday === ivId) { state.intraday = null; state.intradayError = null; routeKeep(); return; }
      state.intradayError = null;
      btn.disabled = true;
      loadIntradayFile(ivId).then(function () {
        state.intraday = ivId; state.intradayError = null; routeKeep();
      }).catch(function (err) {
        state.intraday = null;
        state.intradayError = { sid: ivId, msg: (err && err.message) ? err.message : '网络请求未返回有效分钟数据' };
        routeKeep();
      });
      return;
    }
    if (act === 'cmp-range') { state.cmpRange = btn.getAttribute('data-v'); navigate(compareShareHash(), true); return; }
    if (act === 'cmp-align') { state.cmpAlign = !state.cmpAlign; navigate(compareShareHash(), true); return; }
    if (act === 'cmp-watch') {
      var w = getWatch().filter(function (id) { return MAP.variety[id]; }).slice(0, 6);
      if (w.length >= 2) { state.cmpIds = w; state.cmpHidden = {}; navigate(compareShareHash(), true); } return;
    }
    if (act === 'cmp-copy-link') {
      var full = location.href.split('#')[0] + compareShareHash();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(full).then(function () {
          var old = btn.textContent; btn.textContent = '已复制对比链接';
          setTimeout(function () { btn.textContent = old; }, 1600);
        }).catch(function () { prompt('复制下方链接分享：', full); });
      } else prompt('复制下方链接分享：', full);
      return;
    }
    if (act === 'pick') {
      var id = btn.getAttribute('data-id'), i = state.cmpIds.indexOf(id);
      if (i >= 0) { state.cmpIds.splice(i, 1); delete state.cmpHidden[id]; }
      else if (state.cmpIds.length < 6) state.cmpIds.push(id);
      navigate(compareShareHash(), true); return;
    }
    if (act === 'cmp-clear') { state.cmpIds = []; state.cmpHidden = {}; navigate(compareShareHash(), true); return; }
    if (act === 'watch-compare') {
      var w2 = getWatch().filter(function (id) { return MAP.variety[id]; }).slice(0, 6);
      if (w2.length >= 2) { state.cmpIds = w2; state.cmpHidden = {}; navigate(compareShareHash()); } return;
    }
    if (act === 'watch-clear') { setWatch([]); routeKeep(); return; }
    if (act === 'rank-tab') { state.rankTab = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'rank-period') { state.rankPeriod = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'rank-cat') { state.rankCat = btn.getAttribute('data-v'); routeKeep(); return; }
    if (act === 'csv') { exportCSV(btn.getAttribute('data-id'), false); return; }
    if (act === 'csv-range') { exportCSV(btn.getAttribute('data-id'), true); return; }
  }

  function onChange(ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var act = t.getAttribute('data-act');
    if (act === 'home-sort') { state.homeSort = t.value; routeKeep(); }
    else if (act === 'cat-sort') { state.catSort = t.value; routeKeep(); }
    else if (act === 'specs-source') { state.specsSource = t.value; routeKeep(); }
    else if (act === 'specs-trust') { state.specsTrust = t.value; routeKeep(); }
  }

  function downloadCsv(filename, lines) {
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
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
    downloadCsv((v.name || s.varietyId) + '_' + s.id + (onlyRange ? '_' + state.range : '') + '.csv', lines);
  }

  function exportSpecsCSV() {
    var list = filteredSpecsList();
    var lines = ['品种,化学式,口径描述,单位,频率,来源,可信度,新鲜度,数据点,起始日期,最新更新'];
    list.forEach(function (s) {
      var v = MAP.variety[s.varietyId] || {}, e = MAP.cat[s.id] || {};
      var sp = window.MineGeo ? MineGeo.specimenOf(v) : { sym: '' };
      lines.push([
        v.name || s.varietyId, sp.sym, String(s.label || '').replace(/,/g, '；'), s.unit,
        freqName(s.freq), srcShort(s.sourceId), e.trust || '', FRESH_NAME[e.freshness] || '',
        s.points.length, s.historyStart || (s.points[0] && s.points[0][0]) || '', s.updatedAt
      ].join(','));
    });
    downloadCsv('矿产品口径字典_' + (D.meta ? D.meta.dataAsOf : 'export') + '.csv', lines);
  }

  function exportGeologyCSV() {
    var list = filteredGeoProfiles();
    var lines = ['矿种,化学式,大类,主规范,主要矿床类型,一般工业指标摘要,基本勘查工程间距(控制),大型规模下限(DZ/T 0400-2022),代表中国矿床'];
    list.forEach(function (p) {
      var catName = (MAP.category[p.category] && MAP.category[p.category].name) || p.category;
      var std = (p.standards && p.standards[0]) ? p.standards[0].code : '';
      var exStr = (p.distribution.china || []).map(function (b) { return b.examples; }).join('；').replace(/,/g, '、');
      var clean = function (s) { return String(s || '').replace(/,/g, '，').replace(/\r?\n/g, ' '); };
      lines.push([
        clean(p.name), clean(p.symbol), clean(catName), clean(std),
        clean(p.quickDigest.mainType), clean(p.quickDigest.gradeBrief),
        clean(p.quickDigest.gridBrief), clean(p.quickDigest.scaleBrief), clean(exStr)
      ].join(','));
    });
    downloadCsv('矿产地质与勘查指标速查_' + (D.meta ? D.meta.dataAsOf : 'export') + '.csv', lines);
  }

  /* ------------------------------------------------------------ 主题 & 全局指令舱 */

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
    var out = [], seen = {};
    D.varieties.forEach(function (x) {
      if (matchVarietyQuery(x, k)) { seen[x.id] = true; out.push({ v: x, via: null, toGeo: false }); }
    });
    if (D.stocks && D.stocks.companies) {
      D.stocks.companies.forEach(function (c) {
        if (String(c.name).toLowerCase().indexOf(k) < 0 && String(c.code).toLowerCase().indexOf(k) < 0) return;
        (c.varieties || []).forEach(function (vid) {
          var v = MAP.variety[vid];
          if (v && !seen[v.id]) { seen[v.id] = true; out.push({ v: v, via: c.name + ' ' + c.code.replace(/^(sh|sz|hk)/, ''), toGeo: false }); }
        });
      });
    }
    if (window.MineGeoAtlas && k.length >= 2) {
      MineGeoAtlas.allProfiles().forEach(function (p) {
        if (!MineGeoAtlas.matchQuery(p, k)) return;
        var vid = p.primaryVarietyId;
        var v = vid ? MAP.variety[vid] : null;
        if (v) {
          if (!seen[v.id]) {
            seen[v.id] = true;
            out.push({ v: v, via: '地质档案 · ' + p.name, toGeo: true });
          }
        } else if (!seen['geo:' + p.id]) {
          seen['geo:' + p.id] = true;
          var std = (p.standards && p.standards[0]) ? p.standards[0].code : '地质规范';
          out.push({ profile: p, via: '地质手册 · ' + std });
        }
      });
    }
    return out.slice(0, 14);
  }

  function bindCommandPalette() {
    var backdrop = document.getElementById('cmdBackdrop');
    var input = document.getElementById('cmdInput');
    var listEl = document.getElementById('cmdList');
    var openBtn = document.getElementById('cmdOpenBtn');
    var closeBtn = document.getElementById('cmdCloseBtn');
    if (!backdrop || !input || !listEl) return;

    function highlight() {
      var btns = listEl.querySelectorAll('[data-cmd-href]');
      btns.forEach(function (b, i) { b.classList.toggle('active', i === cmdIdx); });
      if (btns[cmdIdx] && btns[cmdIdx].scrollIntoView) btns[cmdIdx].scrollIntoView({ block: 'nearest' });
    }

    function renderList(kw) {
      cmdIdx = 0;
      var q = kw.trim();
      var h = '';
      if (!q) {
        h += '<div class="cmd-sec-label">重点矿种直达</div>';
        ['cu', 'au', 'iron-ore', 'lithium-carbonate', 'al', 'fluorite'].forEach(function (id) {
          var v = MAP.variety[id], e = v && MAP.cat[v.defaultSeriesId];
          if (!v || !e) return;
          h += cmdVarietyItem(v, e, null);
        });
        h += '<div class="cmd-sec-label">功能页面</div>' +
          '<button class="cmd-item" data-cmd-href="#/geology"><div class="cmd-item-main"><span class="cmd-item-name">矿产地质手册</span><span class="cmd-item-sub">' + (window.MineGeoAtlas ? MineGeoAtlas.allProfiles().length : 66) + ' 矿种全覆盖床型、成因、工业指标、工程间距与分布</span></div></button>' +
          '<button class="cmd-item" data-cmd-href="#/ranking"><div class="cmd-item-main"><span class="cmd-item-name">矿产品涨跌榜</span><span class="cmd-item-sub">多周期双向强度排名</span></div></button>' +
          '<button class="cmd-item" data-cmd-href="#/compare"><div class="cmd-item-main"><span class="cmd-item-name">多品种归一化对比</span><span class="cmd-item-sub">最多 6 品种归 100 对比与产业链预设</span></div></button>' +
          '<button class="cmd-item" data-cmd-href="#/specs"><div class="cmd-item-main"><span class="cmd-item-name">口径字典</span><span class="cmd-item-sub">按来源、可信度、新鲜度检索全部序列</span></div></button>' +
          '<button class="cmd-item" data-cmd-href="#/about"><div class="cmd-item-main"><span class="cmd-item-name">图例与说明</span><span class="cmd-item-sub">五大岩性图例与断层缺口规范</span></div></button>';
      } else {
        var hits = searchHits(q);
        if (!hits.length) {
          h = '<div class="empty" style="padding:26px 16px"><div class="empty-title">未找到“' + esc(q) + '”</div>' +
            '<div class="empty-desc">可尝试中文名、化学符号（Cu、CaF2、Li2CO3）、矿床类型（斑岩/卡林/BIF）、规范号（0214）或上市矿企代码。</div></div>';
        } else {
          h += '<div class="cmd-sec-label">匹配结果（' + hits.length + '）</div>';
          hits.forEach(function (it) {
            if (it.profile) h += cmdGeoItem(it.profile, it.via);
            else h += cmdVarietyItem(it.v, MAP.cat[it.v.defaultSeriesId], it.via, it.toGeo);
          });
        }
      }
      listEl.innerHTML = h;
      highlight();
    }

    function cmdGeoItem(p, via) {
      var cat = MAP.category[p.category] || {};
      return '<button class="cmd-item" data-cmd-href="#/geology/' + esc(p.id) + '">' +
        '<span class="chem-badge geo-b-' + esc(p.category || 'nonmetal') + '">' + esc(p.symbol) + '</span>' +
        '<div class="cmd-item-main"><span class="cmd-item-name">' + esc(p.name) +
        (via ? ' <span class="tag">' + esc(via) + '</span>' : '') + '</span>' +
        '<span class="cmd-item-sub">' + esc(cat.name || '') + ' · ' + esc(p.quickDigest.mainType) + '</span></div>' +
        '<div class="cmd-item-right"><span class="tag">标准收录</span></div></button>';
    }

    function cmdVarietyItem(v, e, via, toGeo) {
      var cat = MAP.category[v.category] || {};
      var targetHref = '#/variety/' + esc(v.id) + (toGeo ? '?tab=geo' : '');
      return '<button class="cmd-item" data-cmd-href="' + targetHref + '">' +
        (window.MineGeo ? MineGeo.chemBadgeHtml(v) : '') +
        '<div class="cmd-item-main"><span class="cmd-item-name">' + esc(v.name) +
        (via ? ' <span class="tag">' + esc(via) + '</span>' : '') + '</span>' +
        '<span class="cmd-item-sub">' + esc(cat.name || '') + (e ? ' · ' + esc(srcShort(e.sourceId)) + ' · ' + esc(e.asOf) : '') + '</span></div>' +
        (e ? '<div class="cmd-item-right"><span style="font-weight:700">' + fmtNum(e.latest, e.unit) + '</span>' +
          '<span class="' + pillCls(e.changePct) + '">' + fmtPct(e.changePct) + '</span></div>' : '') +
        '</button>';
    }

    function openCmd() {
      backdrop.hidden = false;
      input.value = '';
      var cntEl = document.getElementById('cmdCount');
      if (cntEl) cntEl.textContent = D.varieties.length + ' 个矿种 · ' + (D.stocks && D.stocks.companies ? D.stocks.companies.length : 0) + ' 家上市矿企';
      renderList('');
      setTimeout(function () { input.focus(); }, 20);
    }

    function closeCmd() {
      backdrop.hidden = true;
      input.blur();
    }

    if (openBtn) openBtn.addEventListener('click', openCmd);
    if (closeBtn) closeBtn.addEventListener('click', closeCmd);
    backdrop.addEventListener('click', function (ev) { if (ev.target === backdrop) closeCmd(); });
    input.addEventListener('input', function () { renderList(input.value); });

    listEl.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-cmd-href]');
      if (!b) return;
      var href = b.getAttribute('data-cmd-href');
      closeCmd();
      navigate(href);
    });

    input.addEventListener('keydown', function (ev) {
      var btns = listEl.querySelectorAll('[data-cmd-href]');
      if (ev.key === 'ArrowDown' && btns.length) { ev.preventDefault(); cmdIdx = (cmdIdx + 1) % btns.length; highlight(); }
      else if (ev.key === 'ArrowUp' && btns.length) { ev.preventDefault(); cmdIdx = (cmdIdx - 1 + btns.length) % btns.length; highlight(); }
      else if (ev.key === 'Enter' && btns[cmdIdx]) { ev.preventDefault(); btns[cmdIdx].click(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); closeCmd(); }
    });

    document.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        if (backdrop.hidden) openCmd(); else closeCmd();
        return;
      }
      if (ev.key === 'Escape' && !backdrop.hidden) { closeCmd(); return; }
      if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && backdrop.hidden) {
        var ae = document.activeElement, tag = ae && ae.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !(ae && ae.isContentEditable)) {
          ev.preventDefault(); openCmd();
        }
      }
    });
  }

  /* ---------------------------------------------------------------- 启动 */

  function updateChrome() {
    var ds = document.getElementById('datestamp');
    if (ds && D.meta) ds.innerHTML = '数据截至 <b>' + esc(D.meta.dataAsOf) + '</b>';
    var flag = document.getElementById('demoFlag');
    if (flag) flag.hidden = !(D.meta && D.meta.demoData);
    var ver = document.getElementById('ver');
    if (ver) ver.textContent = '3.6.0';
  }

  function init() {
    var saved = 'light';
    try { saved = localStorage.getItem(LS_THEME) || 'light'; } catch (e) {}
    var forced = (location.hash.match(/[?&]theme=(dark|light)/) || [])[1];
    applyTheme(forced || saved);

    document.getElementById('themeBtn').addEventListener('click', toggleTheme);
    document.getElementById('menuBtn').addEventListener('click', function (ev) {
      ev.stopPropagation();
      var nav = document.getElementById('nav');
      var open = nav.classList.toggle('open');
      ev.currentTarget.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    window.addEventListener('hashchange', function () {
      var k = keepScrollFlag;
      keepScrollFlag = false;
      route({ keepScroll: k });
    });

    bindTickerControls();
    bindCommandPalette();

    Promise.all([loadFastData(), loadStocks(), loadIntradayIndex()]).then(function () {
      buildMaps();
      updateChrome();
      renderTicker();
      route();
      setTimeout(function () { ensureSeries().catch(function () {}); }, 200);
    }).catch(function (err) {
      document.getElementById('view').innerHTML =
        '<div class="card"><div class="empty"><div class="empty-title">未能加载行情数据</div>' +
        '<div class="empty-desc">原因：' + esc(err && err.message ? err.message : String(err)) + '。请确认 data/ 下 JSON 或 data/bundle.js 可正常访问。</div>' +
        '<div class="empty-actions"><button class="btn btn-sm btn-primary" data-act="reload-page">重新加载数据</button></div></div></div>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
