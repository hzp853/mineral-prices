/* 矿产地质行情台 · 地质图例、化学标本牌与岩性纹样库
 * 零外部依赖，挂在 window.MineGeo，覆盖全站 60+ 真实矿种与 5 大岩矿大类。
 */
(function (global) {
  'use strict';

  /* 60+ 品种精确化学式与矿床/岩性标签（供标本牌与详情页矿样台展示） */
  var SPECIMEN_MAP = {
    'iron-ore':           { sym: 'Fe',     sub: '赤铁/磁铁矿',  tag: 'BIF 铁建造' },
    'ferrosilicon':       { sym: 'FeSi',   sub: '硅铁合金',     tag: '铁合金冶炼' },
    'mn-si':              { sym: 'MnSi',   sub: '锰硅合金',     tag: '铁合金冶炼' },
    'cr':                 { sym: 'Cr',     sub: '金属铬',       tag: '豆荚/层状铬铁矿' },
    'vanadium':           { sym: 'V',      sub: '金属钒/V₂O₅', tag: '钒钛磁铁/黑色岩系' },
    'coking-coal':        { sym: 'Coal',   sub: '炼焦主焦煤',   tag: '海陆交互成煤盆地' },
    'cu':                 { sym: 'Cu',     sub: '阴极铜',       tag: '斑岩/夕卡岩型' },
    'intl-copper':        { sym: 'Cu*',    sub: '保税国际铜',   tag: '跨境保税口径' },
    'lme-cu':             { sym: 'Cu',     sub: 'LME 现货铜',   tag: '伦铜美元口径' },
    'comex-cu':           { sym: 'Cu',     sub: 'COMEX 精铜',   tag: '美铜美分口径' },
    'al':                 { sym: 'Al',     sub: '电解铝',       tag: '铝土矿冶炼' },
    'lme-al':             { sym: 'Al',     sub: 'LME 现货铝',   tag: '伦铝美元口径' },
    'alumina':            { sym: 'Al₂O₃',  sub: '氧化铝',       tag: '红土/喀斯特铝土' },
    'pb':                 { sym: 'Pb',     sub: '精铅',         tag: '方铅矿铅锌床' },
    'lme-pb':             { sym: 'Pb',     sub: 'LME 现货铅',   tag: '伦铅美元口径' },
    'zn':                 { sym: 'Zn',     sub: '精锌',         tag: '闪锌矿铅锌床' },
    'lme-zn':             { sym: 'Zn',     sub: 'LME 现货锌',   tag: '伦锌美元口径' },
    'ni':                 { sym: 'Ni',     sub: '电解镍',       tag: '红土/硫化镍矿' },
    'lme-ni':             { sym: 'Ni',     sub: 'LME 现货镍',   tag: '伦镍美元口径' },
    'sn':                 { sym: 'Sn',     sub: '精锡',         tag: '锡石热液矿脉' },
    'lme-sn':             { sym: 'Sn',     sub: 'LME 现货锡',   tag: '伦锡美元口径' },
    'cobalt':             { sym: 'Co',     sub: '电解钴',       tag: '铜钴/红土伴生' },
    'antimony':           { sym: 'Sb',     sub: '0# 锑锭',      tag: '辉锑矿低温热液' },
    'magnesium':          { sym: 'Mg',     sub: '1# 镁锭',      tag: '白云岩/盐湖镁' },
    'bismuth':            { sym: 'Bi',     sub: '精铋',         tag: '钨钼铅锌伴生' },
    'indium':             { sym: 'In',     sub: '精铟',         tag: '闪锌矿稀散伴生' },
    'gallium':            { sym: 'Ga',     sub: '高纯镓',       tag: '铝土矿伴生稀散' },
    'cadmium':            { sym: 'Cd',     sub: '精镉',         tag: '铅锌冶炼伴生' },
    'tellurium':          { sym: 'Te',     sub: '金属碲',       tag: '铜阳极泥稀散' },
    'germanium':          { sym: 'Ge',     sub: '锗锭',         tag: '褐煤/铅锌伴生稀散' },
    'selenium':           { sym: 'Se',     sub: '硒锭',         tag: '铜阳极泥伴生稀散' },
    'rhenium':            { sym: 'Re',     sub: '高纯铼',       tag: '斑岩辉钼矿伴生' },
    'titanium-sponge':    { sym: 'Ti',     sub: '海绵钛',       tag: '钒钛磁铁/金红石' },
    'electrolytic-mn':    { sym: 'Mn',     sub: '电解金属锰',   tag: '碳酸锰沉积床' },
    'silicon-metal':      { sym: 'Si',     sub: '金属硅 553',   tag: '脉石英电炉冶炼' },
    'au':                 { sym: 'Au',     sub: '现货黄金',     tag: '石英脉/蚀变岩金' },
    'ag':                 { sym: 'Ag',     sub: '现货白银',     tag: '银铅锌热液矿床' },
    'pt':                 { sym: 'Pt',     sub: '铂金',         tag: '岩浆铜镍铂族矿床' },
    'pd':                 { sym: 'Pd',     sub: '钯金',         tag: '岩浆硫化物铂族' },
    'rh':                 { sym: 'Rh',     sub: '铑粉',         tag: '铂族伴生稀贵金属' },
    'ru':                 { sym: 'Ru',     sub: '钌粉',         tag: '铂族伴生稀贵金属' },
    'ir':                 { sym: 'Ir',     sub: '铱粉',         tag: '铬铁矿/铂族伴生' },
    'comex-au':           { sym: 'Au',     sub: 'COMEX 黄金',   tag: '美金美元口径' },
    'comex-ag':           { sym: 'Ag',     sub: 'COMEX 白银',   tag: '美银美元口径' },
    'lithium-carbonate':  { sym: 'Li₂CO₃', sub: '电池级碳锂',   tag: '伟晶岩/盐湖卤水' },
    'lithium-hydroxide':  { sym: 'LiOH',   sub: '单水氢氧锂',   tag: '锂辉石转化产线' },
    'industrial-silicon': { sym: 'Si',     sub: '通氧工业硅',   tag: '高纯石英岩矿' },
    'polysilicon':        { sym: 'Si*',    sub: 'N 型多晶硅',   tag: '光伏硅料产线' },
    'pr-nd-oxide':        { sym: 'PrNd',   sub: '氧化镨钕',     tag: '碳酸岩轻稀土矿' },
    'dy-oxide':           { sym: 'Dy₂O₃',  sub: '氧化镝',       tag: '离子吸附重稀土' },
    'zirconium':          { sym: 'Zr',     sub: '海绵锆',       tag: '滨海锆英石砂矿' },
    'niobium':            { sym: 'Nb',     sub: '金属铌',       tag: '碳酸岩/伟晶岩铌矿' },
    'beryllium':          { sym: 'Be',     sub: '金属铍',       tag: '花岗伟晶岩绿柱石' },
    'tungsten-conc':      { sym: 'WO₃',    sub: '黑钨精矿',     tag: '石英脉型黑钨矿' },
    'apt':                { sym: 'APT',    sub: '仲钨酸铵',     tag: '钨冶炼中间品' },
    'moly-conc':          { sym: 'MoS₂',   sub: '钼精矿',       tag: '斑岩型辉钼矿' },
    'fluorite':           { sym: 'CaF₂',   sub: '萤石精粉',     tag: '热液脉状萤石矿' },
    'phosphate-rock':     { sym: 'P₂O₅',   sub: '磷矿石',       tag: '海相沉积磷块岩' },
    'sulfur':             { sym: 'S',      sub: '工业硫磺',     tag: '硫铁矿/油气伴生硫' },
    'potash':             { sym: 'KCl',    sub: '氯化钾',       tag: '现代盐湖/古代钾盐' },
    'boric-acid':         { sym: 'B₂O₃',   sub: '工业硼酸',     tag: '沉积变质/盐湖硼矿' },
    'soda-ash':           { sym: 'Na₂CO₃', sub: '重质纯碱',     tag: '陆相蒸发天然碱矿' },
    'graphite':           { sym: 'C',      sub: '鳞片石墨',     tag: '晶质变质石墨矿' }
  };

  var CAT_META = {
    ferrous:    { code: 'Fe-Mn',  lithName: '条带铁建造 · 赤铁玄武', deposit: '沉积变质铁矿与铁合金', mat: 'metallic', colorVar: '--geo-ferrous' },
    nonferrous: { code: 'Cu-Al',  lithName: '自然红铜 · 斑岩硫化物', deposit: '热液脉状与有色金属', mat: 'copper', colorVar: '--geo-nonferrous' },
    precious:   { code: 'Au-Ag',  lithName: '含金石英脉 · 黄铜光泽', deposit: '造山带石英脉贵金属', mat: 'gilded', colorVar: '--geo-precious' },
    rare:       { code: 'Li-W-Si',lithName: '伟晶岩晶簇 · 氧化铜绿', deposit: '半透明晶体与新能源矿产', mat: 'crystal', colorVar: '--geo-rare' },
    nonmetal:   { code: 'CaF₂-P', lithName: '洞石石灰岩 · 萤石解理', deposit: '非金属热液与海相沉积', mat: 'travertine', colorVar: '--geo-nonmetal' }
  };

  /* 5 大矿种地质晶体 SVG 图例 */
  var GEO_SVG = {
    ferrous: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"><polygon points="9,1.5 16.5,9 9,16.5 1.5,9"/><line x1="4.4" y1="6.8" x2="13.6" y2="6.8"/><line x1="3.6" y1="9.4" x2="14.4" y2="9.4"/><line x1="5.4" y1="12" x2="12.6" y2="12"/></svg>',
    nonferrous: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"><polygon points="9,1.5 15.4,5.2 15.4,12.8 9,16.5 2.6,12.8 2.6,5.2"/><polyline points="2.6,5.2 9,9 15.4,5.2"/><line x1="9" y1="9" x2="9" y2="16.5"/></svg>',
    precious: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"><polygon points="9,1.4 15.8,9 9,16.6 2.2,9"/><polyline points="9,1.4 12,9 9,16.6"/><polyline points="9,1.4 6,9 9,16.6"/><line x1="2.2" y1="9" x2="15.8" y2="9"/></svg>',
    rare: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"><line x1="9" y1="1.6" x2="9" y2="16.4"/><line x1="2.6" y1="5.3" x2="15.4" y2="12.7"/><line x1="15.4" y1="5.3" x2="2.6" y2="12.7"/><circle cx="9" cy="9" r="2.4" fill="var(--surface)"/></svg>',
    nonmetal: '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"><rect x="2.8" y="2.8" width="12.4" height="12.4" rx="1"/><line x1="2.8" y1="9" x2="9" y2="2.8"/><line x1="9" y1="15.2" x2="15.2" y2="9"/><line x1="2.8" y1="9" x2="9" y2="15.2"/><line x1="9" y1="2.8" x2="15.2" y2="9"/></svg>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function specimenOf(v) {
    if (!v) return { sym: 'Mn', sub: '', tag: '矿产品' };
    if (SPECIMEN_MAP[v.id]) return SPECIMEN_MAP[v.id];
    var aliases = v.aliases || [];
    for (var i = 0; i < aliases.length; i++) {
      if (/^[A-Z][a-zA-Z0-9]{0,5}$/.test(String(aliases[i]))) {
        return { sym: String(aliases[i]), sub: v.name, tag: '矿产品' };
      }
    }
    return { sym: String(v.name || '?').slice(0, 2), sub: v.name, tag: '矿产品' };
  }

  function iconHtml(catId, sizeCls) {
    var k = GEO_SVG[catId] ? catId : 'nonferrous';
    return '<span class="geo-icon geo-' + esc(k) + (sizeCls ? ' ' + sizeCls : '') + '" aria-hidden="true">' + GEO_SVG[k] + '</span>';
  }

  function chemBadgeHtml(v) {
    if (!v) return '';
    var sp = specimenOf(v);
    var id = String(v.id || '');
    var tag = id.indexOf('lme-') === 0 ? '<i>L</i>' : (id.indexOf('comex-') === 0 ? '<i>C</i>' : '');
    return '<span class="chem-badge geo-b-' + esc(v.category || 'nonferrous') + '" title="' + esc(sp.tag) + '">' +
      esc(sp.sym) + tag + '</span>';
  }

  function catMeta(catId) {
    return CAT_META[catId] || CAT_META.nonferrous;
  }

  global.MineGeo = {
    SPECIMEN_MAP: SPECIMEN_MAP,
    specimenOf: specimenOf,
    iconHtml: iconHtml,
    chemBadgeHtml: chemBadgeHtml,
    catMeta: catMeta,
    CAT_META: CAT_META,
    GEO_SVG: GEO_SVG
  };
}(window));
