/* 矿产地质行情台 · 矿产地质档案与勘查指标图谱库 v3.8（全覆盖版）
 * 零外部依赖，挂在 window.MineGeoAtlas，离线 file:// 与 GitHub Pages 均可直接加载。
 * 全覆盖 66 份标准矿种地质档案 = 62 个行情品种 100% 联动（41 份行情联动档案）
 *                              + 25 份国家/行业规范独立矿种补全档案。
 * 数据口径严格源自现行国家/行业标准（DZ/T 0200~0215、0291、0321~0326、0341、0348、0349、
 * 0400-2022、0433-2023、0462、GB/T 25283-2023）及《新编矿山采矿设计手册》第一篇第 11/12 章。
 * 一般工业指标仅供参考，详查/勘探阶段须以按 DZ/T 0339-2020 经评审论证的矿床工业指标为准。
 */
(function (global) {
  'use strict';

  var STANDARD_CAVEAT = '一般工业指标仅适用于普查及预可行性研究阶段参考，详查/勘探阶段以按 DZ/T 0339-2020 经评审论证的矿床工业指标为准。';

  var GENESIS_GROUPS = [
    { id: 'all', label: '全部成因' },
    { id: '斑岩型', label: '斑岩型' },
    { id: '夕卡岩型', label: '夕卡岩型' },
    { id: '热液脉型', label: '热液脉型' },
    { id: '沉积/层控型', label: '沉积/层控型' },
    { id: '岩浆型', label: '岩浆型' },
    { id: '伟晶岩/盐湖型', label: '伟晶岩/盐湖型' },
    { id: '风化壳/砂矿型', label: '风化壳/砂矿型' },
    { id: '共伴生稀散', label: '共伴生稀散' }
  ];

  var PROFILES = {
    /* ------------------------------------------------------------ 黑色金属 */
    iron: {
      id: 'iron',
      name: '铁矿',
      symbol: 'Fe',
      category: 'ferrous',
      primaryVarietyId: 'iron-ore',
      varietyIds: ['iron-ore'],
      summary: '钢铁工业基础原料，我国以沉积变质贫磁/赤铁矿（BIF）为主，需经选矿富集后入炉冶炼。',
      genesisTags: ['沉积/层控型', '夕卡岩型', '岩浆型'],
      standards: [
        { code: 'DZ/T 0200-2020', title: '矿产地质勘查规范 铁、锰、铬', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '沉积变质型（BIF）、夕卡岩型、岩浆型',
        gradeBrief: '需选磁铁矿边界 TFe 20% / mFe 15%，工业 TFe 25% / mFe 20%',
        gridBrief: 'II 类 200 × 100–200 m',
        scaleBrief: '贫矿 ≥ 1 亿吨 / 富矿 ≥ 0.5 亿吨'
      },
      depositTypes: [
        {
          name: '沉积变质型铁矿（BIF 条带状铁建造）',
          importance: '核心主类型（占我国铁矿资源量半数以上）',
          hostRock: '前寒武纪变质火山—沉积岩系（鞍山群、五台群等）',
          features: '矿体呈层状、似层状巨大延续，条带状构造明显；以贫磁铁矿、赤铁矿石为主（TFe 25%–35%），储量大、稳定性好，适宜大规模露采。',
          examples: '辽宁鞍山—本溪（南芬、大孤山）、冀东迁安、河北司家营、澳洲哈默斯利'
        },
        {
          name: '接触交代—热液（夕卡岩型）铁矿',
          importance: '富铁矿重要来源（多为中小型，少数大型）',
          hostRock: '中酸性侵入体与碳酸盐岩接触带',
          features: '形态受接触带控制，呈似层状、扁豆状、巢状，常伴生铜、钴、硫等有益组分；矿石以致密块状磁铁矿为主，含铁品位普遍较高。',
          examples: '湖北大冶、河北邯邢、山东莱芜、山东金岭'
        },
        {
          name: '与火山—侵入活动有关的铁矿（玢岩铁矿）',
          importance: '重要富矿类型（陆相/海相）',
          hostRock: '辉长闪长玢岩体顶部及火山碎屑岩接触带',
          features: '矿体呈似层状、钟状、饼状或透镜状，常含磷灰石与钒；大型矿体厚几十米至二三百米。',
          examples: '安徽姑山、安徽梅山、南京宁芜铁矿带、云南大红山'
        },
        {
          name: '岩浆晚期分异/贯入型钒钛磁铁矿',
          importance: '多金属综合大矿',
          hostRock: '辉长岩—橄辉岩、斜长岩等基性超基性岩体',
          features: '多层似层状产于岩体中下部韵律层底部，含钛磁铁矿、粒状钛铁矿及五氧化二钒，常可综合回收 Ti、V、Co、Ni。',
          examples: '四川攀枝花、河北承德大庙、辽宁建平'
        }
      ],
      genesis: {
        mechanism: '前寒武纪古海洋富铁硅质化学沉淀经区域变质作用形成 BIF 铁建造；中生代岩浆侵位与碳酸盐岩交代形成夕卡岩富铁矿；基性岩浆晚期结晶分异形成钒钛磁铁矿。',
        controls: '前寒武纪变质杂岩建造、区域深断裂与中酸性岩体接触带、中生代陆相火山机构及层状基性超基性杂岩体。',
        epoch: '新太古代—古元古代（BIF 主期）、海西期（攀枝花）、燕山期（邯邢/大冶/宁芜）',
        indicators: '强磁异常（高梯度正负伴生磁异常）、铁帽与红褐色氧化带、磁铁石英岩转石、夕卡岩矿物组合（石榴子石—透辉石）。'
      },
      oreMinerals: {
        primary: ['磁铁矿', '赤铁矿 / 假象赤铁矿', '菱铁矿', '褐铁矿', '钛磁铁矿'],
        associated: ['钒 (V₂O₅)', '钛 (TiO₂)', '钴 (Co)', '铜 (Cu)', '硫 (S)', '磷灰石 (P₂O₅)', '稀土']
      },
      indicators: {
        columns: ['矿石类型 / 用途', '边界品位', '最低工业品位', '有害杂质 / 厚度要求'],
        rows: [
          ['需选磁铁矿石', 'TFe 20%（mFe 15%）', 'TFe 25%（mFe 20%）', '高硅酸铁/硫化铁时采用 mFe'],
          ['需选赤铁矿石', 'TFe 25%', 'TFe 28%–30%', '可采厚：露 2–4 m / 坑 1–2 m'],
          ['需选菱铁矿石', 'TFe 20%', 'TFe 25%', '夹石剔除：露 1–2 m / 坑 1 m'],
          ['需选褐铁矿石', 'TFe 25%', 'TFe 30%', '扣烧失量评价'],
          ['炼铁富矿（直接入炉）', '—', 'TFe ≥ 50%', 'SiO₂≤18%，S≤0.30%，P≤0.25%'],
          ['炼钢富矿（直接入炉）', '—', 'TFe ≥ 56%', 'SiO₂≤13%，S≤0.15%，P≤0.15%']
        ],
        associatedNote: '伴生综合评价参考指标（DZ/T 0200-2020 表 F.5）：V₂O₅ 0.15%–0.20%、TiO₂ 3%–5%、Co 0.02%、Cu/Ni 0.1%–0.2%、S 2%–4%、P₂O₅ 1%–2%、Au 0.1–0.2 g/t、Ag 5 g/t。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0200-2020 附录 F 表 F.1–F.5。'
      },
      scale: {
        unit: '亿吨（矿石量）',
        large: '≥ 1（贫矿）/ ≥ 0.5（富矿）',
        medium: '0.1 ～ <1（贫）/ 0.05 ～ <0.5（富）',
        small: '< 0.1（贫）/ < 0.05（富）',
        source: 'DZ/T 0400-2022',
        extra: '贫富矿分别按 TFe 质量分数划分规模下限。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0200-2020 表 A.10 圈定控制资源量参考基本勘查工程间距',
        methods: '地面高精度磁测与地质填图先行，地表探槽/浅井揭露，深部以岩心钻探为主；急倾斜复杂盲矿体辅以坑探验证与井中磁测。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大至巨大、形态规整的层状/似层状矿体，厚度和品位稳定，构造破坏小。',
            strike: '400 m', dip: '200–400 m', strikeNum: 400, dipNum: 300,
            examples: '辽宁南芬铁矿、大孤山铁矿（部分区段）'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大至中型，似层状或大透镜状，厚度与品位较稳定，构造破坏中等。',
            strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150,
            examples: '攀枝花钒钛磁铁矿（I–II类）、海南石碌铁矿'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模较小、形态不规则（扁豆/囊状/脉状），产状多变、断裂切割频繁。',
            strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75,
            examples: '河北大庙钒钛磁铁矿、小型夕卡岩铁矿体'
          }
        ],
        note: '表 A.10 为控制资源量参考网度；探明资源量一般加密 1 倍，推断资源量可放稀 1 倍。'
      },
      distribution: {
        china: [
          { belt: '鞍本—冀东前寒武纪铁矿带', provinces: '辽宁、河北', types: '沉积变质型（BIF）', examples: '鞍山、本溪南芬、迁安、司家营' },
          { belt: '攀西钒钛磁铁矿带', provinces: '四川', types: '岩浆晚期分异型', examples: '攀枝花、红格、白马、太和' },
          { belt: '邯邢—莱芜夕卡岩铁矿区', provinces: '河北、山东、河南', types: '接触交代夕卡岩型', examples: '邯邢、莱芜、金岭' },
          { belt: '长江中下游—宁芜铁矿带', provinces: '湖北、安徽、江苏', types: '夕卡岩型、玢岩型', examples: '大冶、梅山、姑山' }
        ],
        global: [
          { region: '西澳皮尔巴拉地区', countries: '澳大利亚', notes: '全球最主要高品位 BIF 铁矿石出口基地（哈默斯利盆地）' },
          { region: '卡拉加斯与铁四角', countries: '巴西', notes: '前寒武纪高品位赤铁矿富矿带' },
          { region: '苏必利尔湖与库尔斯克', countries: '美国/加拿大、俄罗斯', notes: '经典前寒武纪条带状磁铁石英岩产区' }
        ]
      }
    },

    manganese: {
      id: 'manganese',
      name: '锰矿',
      symbol: 'Mn',
      category: 'ferrous',
      primaryVarietyId: 'electrolytic-mn',
      varietyIds: ['electrolytic-mn', 'mn-si'],
      summary: '钢铁脱氧脱硫与电解锰核心原料，我国以海相沉积型中低品位碳酸锰矿石为主。',
      genesisTags: ['沉积/层控型', '风化壳/砂矿型'],
      standards: [
        { code: 'DZ/T 0200-2020', title: '矿产地质勘查规范 铁、锰、铬', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '海相沉积碳酸锰、风化淋滤氧化锰',
        gradeBrief: '贫碳酸锰边界 Mn 10% / 工业 15%；富碳酸锰 ≥25%',
        gridBrief: 'II 类 200–300 × 100–200 m',
        scaleBrief: '大型 ≥ 2,000 万吨（矿石量）'
      },
      depositTypes: [
        {
          name: '海相沉积型碳酸锰矿床',
          importance: '核心主类型（占我国锰矿资源量 70% 以上）',
          hostRock: '南华系大塘坡组、二叠系、泥盆系黑色页岩与碳酸盐岩',
          features: '层状、似层状产出，常具多期韵律成矿与“气液喷溢—盆地沉积”特征；矿石以菱锰矿、钙菱锰矿为主，品位多在 15%–22%。',
          examples: '贵州松桃（道坨、西溪堡）、湖南花垣、重庆秀山、广西下雷'
        },
        {
          name: '表生风化淋滤型氧化锰矿床',
          importance: '高品位富锰矿重要来源',
          hostRock: '原生含锰地层顶部风化壳、残坡积黏土层',
          features: '矿体呈囊状、帽状、透镜状覆盖于原生碳酸锰之上，经氧化淋滤去杂富集形成软锰矿、硬锰矿，易于露天开采。',
          examples: '广西钦州、广西木圭、云南鹤庆、湖南湘潭氧化带'
        },
        {
          name: '沉积变质型锰矿床',
          importance: '局部重要工业类型',
          hostRock: '变质大理岩、片岩与含锰硅质岩',
          features: '原沉积锰层经区域变质重结晶形成蔷薇辉石、褐锰矿及铁锰矿石，矿石硬度较高、需焙烧或选矿加工。',
          examples: '陕西汉中、辽宁瓦房子、南非卡拉哈里（受后期作用改造）'
        }
      ],
      genesis: {
        mechanism: '深部含锰热液喷溢或陆源风化供应进入缺氧滞留海盆，与有机碳和碳酸盐协同沉淀形成菱锰矿层；抬升出露后经热带亚热带风化淋滤氧化次生富集成氧化锰帽。',
        controls: '同沉积断裂控制的次级地堑/拉分盆地、特定含矿岩系（大塘坡组/泥盆系）、有利的古气候风化地貌。',
        epoch: '新元古代南华纪（“锰三角”大塘坡期）、泥盆纪、二叠纪、第四纪风化期',
        indicators: '黑色含锰炭质页岩与标志灰岩层位、地表褐黑色“锰帽”与软锰矿硬壳、高 Mn/Fe 地球化学异常。'
      },
      oreMinerals: {
        primary: ['菱锰矿', '钙菱锰矿', '软锰矿', '硬锰矿', '偏锰酸矿'],
        associated: ['铁 (Fe)', '磷 (P)', '硫铁矿', '钴 (Co)', '镍 (Ni)', '银 (Ag)']
      },
      indicators: {
        columns: ['自然类型', '工业分类 / 品级', '边界品位 Mn', '单工程平均 Mn', '磷与硅质限制'],
        rows: [
          ['碳酸锰矿石', '富锰矿石', '—', '≥ 25%', 'Mn/Fe≥3，P/Mn≤0.005%，SiO₂≤25%'],
          ['碳酸锰矿石', '贫锰矿石', '10%', '15%', '国内电解锰主供矿石类型'],
          ['碳酸锰矿石', '铁锰矿石 / 含锰灰岩', '10% / 8%', '15% / 12%', '铁锰矿 Mn+Fe≥25%；灰岩为碱性矿石'],
          ['氧化锰矿石', '富锰矿石（I / II / III）', '—', '40% / 35% / 30%', 'Mn/Fe≥6/4/3，SiO₂≤15%/25%/35%'],
          ['氧化锰矿石', '贫锰矿石', '10%–15%', '18%', '需选矿或配矿使用']
        ],
        associatedNote: '自熔性或碱性锰矿石及高烧失量碳酸锰（焙烧后达富锰标准者）指标可酌情放宽。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0200-2020 附录 F 表 F.6（冶金用锰矿石一般工业指标）。'
      },
      scale: {
        unit: '万吨（矿石量）',
        large: '≥ 2,000',
        medium: '200 ～ <2,000',
        small: '< 200',
        source: 'DZ/T 0400-2022',
        extra: '以原矿石资源量总计判定规模。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0200-2020 表 A.11 锰矿基本勘查工程间距（控制资源量）',
        methods: '层位追索与路线填图控制含锰层，风化氧化锰采用浅井/探槽密网控制，隐伏层状碳酸锰采用岩心钻探沿倾向系统控制。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大，层状连续稳定，厚度及品位变化小，构造简单。',
            strike: '400–600 m', dip: '200–400 m', strikeNum: 500, dipNum: 300,
            examples: '贵州松桃超大型隐伏锰矿（部分稳矿段）'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，似层状或透镜状，局部厚度品位有起伏，具一定断层破坏。',
            strike: '200–300 m', dip: '100–200 m', strikeNum: 250, dipNum: 150,
            examples: '广西下雷、湖南花垣碳酸锰矿床'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '形态不规则、透镜/囊状，厚度品位变化大或风化带剧烈起伏。',
            strike: '100–150 m', dip: '50–100 m', strikeNum: 125, dipNum: 75,
            examples: '残坡积风化淋滤型氧化锰矿体'
          }
        ],
        note: '南华纪大塘坡式隐伏矿体因厚度受古地堑微地貌控制明显，实际常按 II 类甚至局部加密控制。'
      },
      distribution: {
        china: [
          { belt: '黔湘渝“锰三角”成矿带', provinces: '贵州松桃、湖南花垣、重庆秀山', types: '海相沉积碳酸锰', examples: '道坨、西溪堡、高地、民乐' },
          { belt: '桂西南—桂中锰矿带', provinces: '广西大新、崇左、钦州', types: '沉积碳酸锰、风化氧化锰', examples: '下雷、木圭、东平' },
          { belt: '云南及湖南其他产区', provinces: '云南、湖南湘潭、陕西', types: '沉积型、变质型', examples: '鹤庆、斗南、湘潭' }
        ],
        global: [
          { region: '卡拉哈里锰矿盆地', countries: '南非', notes: '全球储量与高品位冶金锰矿出口第一' },
          { region: '莫安达矿区', countries: '加蓬', notes: '高品位风化富集氧化锰主力矿山' },
          { region: '格鲁特岛与巴西', countries: '澳大利亚、巴西、加纳', notes: '全球海运锰矿主要供应源' }
        ]
      }
    },

    /* ------------------------------------------------------------ 有色金属 */
    copper: {
      id: 'copper',
      name: '铜矿',
      symbol: 'Cu',
      category: 'nonferrous',
      primaryVarietyId: 'cu',
      varietyIds: ['cu', 'intl-copper', 'lme-cu'],
      summary: '电力与工业核心基本金属，斑岩型与夕卡岩型贡献了我国及全球绝大部分铜资源储量。',
      genesisTags: ['斑岩型', '夕卡岩型', '沉积/层控型'],
      standards: [
        { code: 'DZ/T 0214-2020', title: '矿产地质勘查规范 铜、铅、锌、银、镍、钼', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '斑岩型、夕卡岩型、海相火山岩型',
        gradeBrief: '硫化矿边界 0.2%–0.3% / 工业 0.4%–0.5%',
        gridBrief: 'II 类 120–160 × 80–100 m',
        scaleBrief: '大型 ≥ 50 万吨（Cu 金属量）'
      },
      depositTypes: [
        {
          name: '斑岩型铜（钼、金）矿床',
          importance: '核心主类型（占我国铜储量半数以上）',
          hostRock: '钙碱性中酸性浅成—超浅成斑岩体及围岩接触带',
          features: '矿体巨大呈筒状或似层状，细脉浸染状构造；钾化—绢英岩化—青磐岩化蚀变分带典型；品位多为 0.4%–0.9%，宜大规模露采。',
          examples: '江西德兴、西藏驱龙、西藏玉龙、黑龙江多宝山'
        },
        {
          name: '夕卡岩型铜（铁、金）矿床',
          importance: '我国传统高品位主产类型',
          hostRock: '中酸性侵入体与碳酸盐岩接触带',
          features: '呈似层状、透镜状或筒状，品位较高（多 >0.8%–1.5%），常伴生铁、金、银、钼及稀散元素。',
          examples: '湖北大冶铜绿山、安徽铜陵冬瓜山、江西城门山/武山'
        },
        {
          name: '火山岩型块状硫化物铜矿（VMS）',
          importance: '重要多金属铜矿类型',
          hostRock: '海相中酸性火山岩（细碧—角斑岩系）',
          features: '呈透镜状、层状成群产出，致密块状硫化物构造，常共生铅锌金银硫。',
          examples: '甘肃白银厂、青海德尔尼、云南大红山'
        },
        {
          name: '沉积变质与砂岩型层状铜矿',
          importance: '区域特色富铜类型',
          hostRock: '元古代白云岩/板岩、中生代杂色砂岩',
          features: '层控性极强，以黄铜矿、斑铜矿、辉铜矿浸染为主，常伴生钴、银。',
          examples: '云南东川汤丹、山西中条山胡家峪、云南六苴'
        }
      ],
      genesis: {
        mechanism: '板块俯冲或陆内碰撞造山环境下，钙碱性岩浆分异出高盐度富金属热液流体，经减压沸腾与水岩反应在斑岩体裂隙网或碳酸盐接触带沉淀黄铜矿等硫化物。',
        controls: '俯冲/碰撞造山带深大断裂交汇处、中酸性斑岩体群、有利碳酸盐岩/火山岩围岩岩性。',
        epoch: '古生代（多宝山）、中生代燕山期（长江中下游/德兴）、新生代喜马拉雅期（冈底斯/玉龙）',
        indicators: '地表孔雀石/蓝铜矿铜蓝氧化膜、褐铁矿铁帽、大规模绢英岩化/泥化蚀变、Cu-Mo-Au 化探与低阻高极化激发极化异常。'
      },
      oreMinerals: {
        primary: ['黄铜矿', '斑铜矿', '辉铜矿', '黝铜矿', '孔雀石（氧化矿）'],
        associated: ['钼 (Mo)', '金 (Au)', '银 (Ag)', '硫 (S)', '钴 (Co)', '硒/碲/铼']
      },
      indicators: {
        columns: ['矿石类型 / 开采方式', '边界品位 Cu', '最低工业品位 Cu', '最小可采厚度', '夹石剔除厚度'],
        rows: [
          ['硫化矿石（坑采）', '0.2%–0.3%', '0.4%–0.5%', '1–2 m', '2–4 m'],
          ['硫化矿石（露采）', '0.2%', '0.4%', '2–4 m', '4–8 m'],
          ['氧化矿石', '0.5%', '0.7%', '1 m', '2 m']
        ],
        associatedNote: '伴生综合评价参考指标（DZ/T 0214-2020 表 F.2）：Au 0.1 g/t、Ag 1.0 g/t、Mo 0.01%、Co 0.01%、Pb/Zn 0.2%、WO₃/Sn 0.05%、Ni 0.1%、S 1%、Bi 0.05%、Cd/Se/Te/Ga/Ge/Re/In/Tl 0.001%。',
        caveat: STANDARD_CAVEAT + ' 氧化矿难分离结合式氧化铜占有率 >20% 时应单独圈出。摘自 DZ/T 0214-2020 表 F.1–F.2。'
      },
      scale: {
        unit: '万吨（Cu 金属量）',
        large: '≥ 50',
        medium: '10 ～ <50',
        small: '< 10',
        source: 'DZ/T 0400-2022',
        extra: '矿山规模≥500万吨常称为特大型铜矿（行业习惯）。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0214-2020 表 A.5 铜矿参考基本勘查工程间距（控制资源量）',
        methods: '地质填图 + 激电/磁法/土壤地球化学联合定位，深部以系统网格岩心钻探为主；急倾斜不规则脉状夕卡岩矿体辅以坑探验证。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大至特大型，形态规则（层状/似层状或大斑岩体），厚度品位稳定，构造影响小。',
            strike: '200–240 m', dip: '100–200 m', strikeNum: 220, dipNum: 150,
            examples: '江西德兴铜厂、黑龙江多宝山斑岩铜矿'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，呈似层状/透镜状，局部有分支复合与夹石，构造破坏中等。',
            strike: '120–160 m', dip: '80–100 m', strikeNum: 140, dipNum: 90,
            examples: '安徽铜陵冬瓜山、江西城门山铜矿'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模中小型，形态复杂（小透镜/囊状/脉状），品位厚度变化大，断层穿切显著。',
            strike: '40–80 m', dip: '40–60 m', strikeNum: 60, dipNum: 50,
            examples: '小型夕卡岩及热液脉状铜矿体'
          }
        ],
        note: '斑岩型深部连续体可结合地质统计学变异函数合理优化钻孔网度；I–II 类过渡型在上下限区间内取值。'
      },
      distribution: {
        china: [
          { belt: '长江中下游成矿带', provinces: '江西、安徽、湖北', types: '斑岩型、夕卡岩型', examples: '德兴、城门山、冬瓜山、铜绿山' },
          { belt: '冈底斯—玉龙斑岩铜矿带', provinces: '西藏', types: '斑岩型、夕卡岩型', examples: '驱龙、甲玛、玉龙、朱诺' },
          { belt: '三江与扬子西缘铜矿带', provinces: '云南、四川', types: '层状、斑岩、火山岩型', examples: '东川、普朗、大红山、拉拉' },
          { belt: '天山—兴蒙造山带', provinces: '新疆、黑龙江、内蒙古', types: '斑岩型、铜镍型', examples: '多宝山、土屋—延东、乌努格吐山' }
        ],
        global: [
          { region: '环太平洋安第斯成矿带', countries: '智利、秘鲁', notes: '全球最核心铜矿供应带（埃斯康迪达、丘基卡马塔、塞罗维德）' },
          { region: '中非铜钴成矿带', countries: '刚果（金）、赞比亚', notes: '全球高品位沉积层控型铜钴矿集区' },
          { region: '北美西南与印尼', countries: '美国、墨西哥、印度尼西亚', notes: '宾厄姆、格拉斯伯格等世界级斑岩铜金矿' }
        ]
      }
    },

    bauxite: {
      id: 'bauxite',
      name: '铝土矿',
      symbol: 'Al₂O₃',
      category: 'nonferrous',
      primaryVarietyId: 'al',
      varietyIds: ['al', 'lme-al', 'alumina'],
      summary: '氧化铝与电解铝上游原料，我国以一水硬铝石沉积型为主，铝硅比（A/S）决定拜耳法冶炼成本。',
      genesisTags: ['沉积/层控型', '风化壳/砂矿型'],
      standards: [
        { code: 'DZ/T 0202-2020', title: '矿产地质勘查规范 铝土矿', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '沉积型（一水硬铝石）、堆积型、红土型',
        gradeBrief: '沉积型边界 Al₂O₃ 40% / A/S 1.8–2.6，工业 55% / A/S 3.5–3.8',
        gridBrief: '沉积型 II 类 100–140 × 100–140 m；堆积型 100 × 100 m',
        scaleBrief: '大型 ≥ 2,000 万吨（矿石量）'
      },
      depositTypes: [
        {
          name: '古风化壳沉积型铝土矿（一水硬铝石）',
          importance: '我国核心主类型（约占 80%）',
          hostRock: '奥陶系/寒武系碳酸盐岩古侵蚀面上的石炭系本溪组或二叠系',
          features: '层状、似层状、透镜状或岩溶漏斗状，常与耐火黏土、山西式铁矿、煤炭共生；需高温高压拜耳法或烧结法溶出。',
          examples: '山西孝义—石且河、河南巩义/三门峡、贵州清镇猫场'
        },
        {
          name: '岩溶堆积型铝土矿',
          importance: '广西主产富矿类型',
          hostRock: '第四系红土黏土堆积层中',
          features: '原生沉积矿床经后期抬升风化剥蚀就地/近距离堆积而成，呈豆状、块状嵌于红黏土中；需洗矿去泥后计算净矿含矿率。',
          examples: '广西平果那豆、百色新圩、德保'
        },
        {
          name: '红土型铝土矿（三水铝石）',
          importance: '全球主产类型（进口铝土矿核心）',
          hostRock: '基性火山岩（玄武岩）或铝硅酸盐岩现代/古热带风化壳',
          features: '埋藏极浅、适宜大面积表层露采，低温低压拜耳法易溶出，能耗低；国内仅局部分布于海南、福建等地。',
          examples: '海南蓬莱、福建漳浦；国外：几内亚、澳大利亚韦帕、印尼'
        }
      ],
      genesis: {
        mechanism: '湿热古气候条件下，铝硅酸盐母岩经强烈化学风化去硅富铝，形成三水铝石风化壳或搬运沉积于碳酸盐岩古岩溶洼地中，经埋藏成岩改造为一水硬铝石。',
        controls: '古岩溶不整合侵蚀面、湿热古气候、特定含矿岩系（石炭系本溪组、二叠系吴家坪组/梁山组）及平缓古地形洼地。',
        epoch: '晚石炭世（华北）、二叠纪（贵州/桂西）、第四纪风化堆积与现代红土化（热带区）',
        indicators: '碳酸盐岩假整合面之上的铁质黏土岩（G层铁矿底板）、豆鲕状结构碎屑、地表红色含矿黏土带与岩溶洼地地貌。'
      },
      oreMinerals: {
        primary: ['一水硬铝石', '三水铝石（红土型）', '一水软铝石', '高岭石（脉石）'],
        associated: ['镓 (Ga)', '锂 (Li)', '钛 (TiO₂)', '铁 (Fe₂O₃)', '耐火黏土', '稀散元素钪 (Sc)']
      },
      indicators: {
        columns: ['矿床类型', '边界 Al₂O₃ / 铝硅比', '最低工业 Al₂O₃ / 铝硅比', '最小可采厚 / 含矿率'],
        rows: [
          ['沉积型（露采）', '40% / A/S 1.8–2.6', '55% / A/S 3.5', '0.5–0.8 m（剥采比 10–15）'],
          ['沉积型（坑采）', '40% / A/S 1.8–2.6', '55% / A/S 3.8', '0.8–1.0 m（夹石 0.8–1.0 m）'],
          ['堆积型（一水硬铝石）', '40% / A/S 2.6', 'A/S 3.8（S≤0.3%）', '≥0.5 m；边界含矿率 200 kg/m³'],
          ['红土型（参考）', '28% / A/S 2.1–2.6', '视可溶出 Al₂O₃ 定（常 ≥24%–25%）', '≥0.2–1.0 m；含矿率 ≥30 kg/m³']
        ],
        associatedNote: '伴生镓（Ga）在国产铝土矿中含量一般为 0.005%–0.01%（DZ/T 0202-2020 H.2.7），拜耳法循环母液富集后回收是全球金属镓核心来源。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0202-2020 附录 L 表 L.1–L.3 与附录 N 表 N.3。'
      },
      scale: {
        unit: '万吨（矿石量）',
        large: '≥ 2,000',
        medium: '500 ～ <2,000',
        small: '< 500',
        source: 'DZ/T 0400-2022',
        extra: '堆积型按净矿石量计算资源储量规模。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0202-2020 附录 B 表 B.1 基本勘查工程间距（控制资源量）',
        methods: '沉积型以钻探为主配合地球物理测井与地表探槽；堆积型须采用浅井（全巷重量四分法采样测净矿含矿率）；红土型以浅钻/洛阳铲网格施工。',
        types: [
          {
            type: '沉积 I 类', level: '简单型',
            features: '大型稳定层状/似层状，厚度变化系数 <40%，无矿天窗少，构造简单。',
            strike: '200 m', dip: '200 m', strikeNum: 200, dipNum: 200,
            examples: '山西石且河、贵州猫场、河南贾沟'
          },
          {
            type: '沉积 II 类', level: '中等型',
            features: '中型为主，大透镜状，厚度变化 40%–80%，局部有夹层或少量无矿天窗。',
            strike: '100–140 m', dip: '100–140 m', strikeNum: 120, dipNum: 120,
            examples: '山西白家庄、贵州九架炉、河南支建'
          },
          {
            type: '堆积 / 复杂型', level: 'II–III 类',
            features: '堆积型（I/II 类 100×100 m，III 类 50×50 m）；红土型国内 50×50 m（国外大型可达 200–300 m）。',
            strike: '50–100 m', dip: '50–100 m', strikeNum: 75, dipNum: 75,
            examples: '广西那豆/新圩、海南蓬莱红土型'
          }
        ],
        note: '国外大型红土型三水铝土矿（如几内亚/印尼）常按 DZ/T 0202-2020 表 N.2 采用 I 类 200–300 m、II 类 100–150 m 网度。'
      },
      distribution: {
        china: [
          { belt: '晋豫铝土矿带', provinces: '山西、河南', types: '古风化壳沉积型', examples: '孝义、交口、巩义、三门峡' },
          { belt: '黔中—黔北铝土矿带', provinces: '贵州', types: '沉积型（高品位）', examples: '清镇猫场、修文、务川—正安—道真' },
          { belt: '桂西铝土矿集区', provinces: '广西', types: '岩溶堆积型、沉积型', examples: '平果那豆、德保、靖西' }
        ],
        global: [
          { region: '几内亚博凯红土带', countries: '几内亚', notes: '全球第一大铝土矿储量与我国首要海运进口来源国' },
          { region: '澳大利亚北部', countries: '澳大利亚', notes: '韦帕、高夫等巨型三水铝土矿露采区' },
          { region: '东南亚及南美', countries: '印尼、巴西、牙买加', notes: '热带红土型高铝硅比矿石基地' }
        ]
      }
    },

    lead: {
      id: 'lead',
      name: '铅矿',
      symbol: 'Pb',
      category: 'nonferrous',
      primaryVarietyId: 'pb',
      varietyIds: ['pb', 'lme-pb'],
      summary: '蓄电池与防辐射重要有色金属，地质上绝大多数与锌紧密共生，常富含伴生银。',
      genesisTags: ['沉积/层控型', '夕卡岩型', '热液脉型'],
      standards: [
        { code: 'DZ/T 0214-2020', title: '矿产地质勘查规范 铜、铅、锌、银、镍、钼', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: 'SEDEX 沉积喷流、MVT 密西西比河谷、夕卡岩型',
        gradeBrief: '硫化矿 Pb 边界 0.3%–0.5% / 工业 0.7%–1.0%',
        gridBrief: 'II 类 80–100 × 60–100 m',
        scaleBrief: '大型 ≥ 50 万吨（Pb 金属量）'
      },
      depositTypes: [
        {
          name: '喷流—沉积型铅锌矿（SEDEX）',
          importance: '全球与我国最重要大中型类型',
          hostRock: '海相碎屑岩—碳酸盐岩—黑色页岩建造',
          features: '层状、似层状顺层延展极稳定，块状或条带状硫化物构造，规模常达大型—超大型，铅锌共生并伴生银。',
          examples: '内蒙古东升庙/炭窑口、甘肃厂坝—李家沟、青海锡铁山'
        },
        {
          name: '密西西比河谷型（MVT）',
          importance: '大型富铅锌重要来源',
          hostRock: '白云岩、灰岩等碳酸盐台地地层',
          features: '受古岩溶与断裂构造控制，与岩浆岩无直接关系，矿石中常含萤石、重晶石与稀散元素锗、镉。',
          examples: '云南会泽、四川甘洛、湖南花垣（偏锌）、贵州杉树林'
        },
        {
          name: '夕卡岩型与热液脉型铅锌银矿',
          importance: '我国中东部传统主力矿床',
          hostRock: '中酸性侵入体与碳酸盐岩接触带或断裂破碎带',
          features: '常伴生高品位银、铜、金、铋；矿体形态变化较大，以坑采为主。',
          examples: '湖南水口山、广东凡口（层控改造）、河南栾川冷水北沟、内蒙古拜仁达坝'
        }
      ],
      genesis: {
        mechanism: '盆地卤水沿同沉积断裂上涌喷流沉积（SEDEX）或中低温成矿流体在碳酸盐岩层中交代充填（MVT），以及岩浆期后热液沿接触带与断裂带沉淀方铅矿—闪锌矿组合。',
        controls: '拉张盆地同沉积深断裂、台地碳酸盐岩—不透水盖层遮挡构造、中酸性侵入岩接触带。',
        epoch: '元古代（狼山/锡铁山）、泥盆纪（秦岭）、燕山期（南岭/华北/大兴安岭）',
        indicators: '地表褐铁矿铁帽及白铅矿/铅矾氧化带、Pb-Zn-Ag-Cu 土壤化探异常、白云石化/硅化/萤石化蚀变。'
      },
      oreMinerals: {
        primary: ['方铅矿', '闪锌矿（共生）', '白铅矿（氧化）', '铅矾'],
        associated: ['银 (Ag)', '锌 (Zn)', '铜 (Cu)', '硫 (S)', '镉 (Cd)', '锗/铟/铋/锑']
      },
      indicators: {
        columns: ['矿石类型', 'Pb 边界品位', 'Pb 最低工业品位', '最小可采 / 夹石剔除'],
        rows: [
          ['硫化矿石（主力）', '0.3%–0.5%', '0.7%–1.0%', '可采 1–2 m / 剔除 2–4 m'],
          ['混合矿石', '0.5%–0.7%', '1.0%–1.5%', '可采 1–2 m / 剔除 2–4 m'],
          ['氧化矿石', '0.5%–1.0%', '1.5%–2.0%', '可采 1–2 m / 剔除 2–4 m']
        ],
        associatedNote: '铅锌矿伴生综合评价参考指标（DZ/T 0214-2020 表 F.4）：Cu 0.06%、WO₃ 0.06%、Sn 0.08%、Mo/Bi 0.02%、S 4.0%、Sb 0.4%、CaF₂ 5.0%、Au 0.1 g/t、Ag 2 g/t、Cd 0.01%、In/Ga/Ge/Se/Te/Tl 0.001%。',
        caveat: STANDARD_CAVEAT + ' 同种矿石类型不需分选时，铅锌可采用混圈评价。摘自 DZ/T 0214-2020 表 F.3–F.4。'
      },
      scale: {
        unit: '万吨（Pb 金属量）',
        large: '≥ 50',
        medium: '10 ～ <50',
        small: '< 10',
        source: 'DZ/T 0400-2022',
        extra: '按单金属铅资源量判定；铅锌共生矿区按规模最大矿种确定。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0214-2020 表 A.5 铅锌矿参考基本勘查工程间距（控制资源量）',
        methods: '土壤化探、激电与瞬变电磁定位盲矿体；地表槽探控制，深部以钻探为主，形态复杂的急倾斜脉体需结合坑探。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大、层状/似层状稳定延展，厚度品位变化小，构造破坏弱。',
            strike: '160–200 m', dip: '100–200 m', strikeNum: 180, dipNum: 150,
            examples: '甘肃厂坝、内蒙古东升庙层状铅锌矿'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，似层状或透镜体群，具一定分支复合与断裂错动。',
            strike: '80–100 m', dip: '60–100 m', strikeNum: 90, dipNum: 80,
            examples: '广东凡口、云南兰坪、青海锡铁山'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模中小型，透镜状/脉状/筒状不规则体，品位变化剧烈。',
            strike: '40–50 m', dip: '30–50 m', strikeNum: 45, dipNum: 40,
            examples: '热液脉型富银铅锌矿体、岩溶洞穴充填矿体'
          }
        ],
        note: '铅矿与锌矿在 DZ/T 0214-2020 中合并制定工程间距标准。'
      },
      distribution: {
        china: [
          { belt: '川滇黔铅锌成矿域', provinces: '云南、四川、贵州', types: 'MVT、层控型', examples: '会泽、兰坪金顶、甘洛' },
          { belt: '南岭与粤湘铅锌带', provinces: '广东、湖南、广西', types: '层控改造、夕卡岩型', examples: '凡口、水口山、黄沙坪' },
          { belt: '秦岭—祁连—柴达木带', provinces: '甘肃、青海、陕西', types: 'SEDEX 型', examples: '厂坝—李家沟、锡铁山、凤太' },
          { belt: '大兴安岭—华北北缘', provinces: '内蒙古、河北', types: '热液脉型、SEDEX', examples: '拜仁达坝、东升庙、蔡家营' }
        ],
        global: [
          { region: '澳大利亚昆士兰与新南威尔士', countries: '澳大利亚', notes: '布罗肯希尔、芒特艾萨、卡宁顿世界级 SEDEX 铅锌银矿' },
          { region: '北美西部与安第斯山', countries: '美国、墨西哥、秘鲁', notes: '红狗矿（美国）及秘鲁高品位多金属脉带' }
        ]
      }
    },

    zinc: {
      id: 'zinc',
      name: '锌矿',
      symbol: 'Zn',
      category: 'nonferrous',
      primaryVarietyId: 'zn',
      varietyIds: ['zn', 'lme-zn'],
      summary: '镀锌防腐与合金主力基本金属，常与铅矿共生，是稀散金属铟、镉、锗的核心载体来源。',
      genesisTags: ['沉积/层控型', '夕卡岩型', '热液脉型'],
      standards: [
        { code: 'DZ/T 0214-2020', title: '矿产地质勘查规范 铜、铅、锌、银、镍、钼', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: 'SEDEX 型、MVT 型、砂岩/夕卡岩型',
        gradeBrief: '硫化矿 Zn 边界 0.5%–1.0% / 工业 1.0%–2.0%',
        gridBrief: 'II 类 80–100 × 60–100 m',
        scaleBrief: '大型 ≥ 50 万吨（Zn 金属量）'
      },
      depositTypes: [
        {
          name: '喷流—沉积型铅锌矿（SEDEX）',
          importance: '全球锌储量首要支柱',
          hostRock: '海相泥质岩、碳酸盐岩及硅质岩',
          features: '层状稳定、储量巨大，常见富锌贫铅或铅锌并重；常伴生黄铁矿、重晶石与银、镉。',
          examples: '内蒙古东升庙、青海锡铁山、新疆火烧云（大型氧化锌）'
        },
        {
          name: '密西西比河谷型（MVT）富锌矿床',
          importance: '低品位超大型露/坑采基地',
          hostRock: '白云岩、生物碎屑灰岩',
          features: '铅锌比常偏锌，铁含量低（浅色铁闪锌矿较少），冶炼回收性能优异，常富含锗与镉。',
          examples: '湖南花垣李梅、云南会泽、广西泗顶'
        },
        {
          name: '砂砾岩与夕卡岩/热液型锌矿',
          importance: '高品位多金属伴生铟锗源',
          hostRock: '中新生代碎屑岩（兰坪）、花岗岩接触带（大厂/都龙）',
          features: '云南兰坪金顶为世界级超大型陆相砂岩铅锌矿；含锡夕卡岩型闪锌矿往往异常富集稀散元素铟（In）。',
          examples: '云南兰坪金顶、云南都龙（富铟）、广西大厂'
        }
      ],
      genesis: {
        mechanism: '与铅矿共享主要成矿体系：盆地热卤水喷流沉积（SEDEX）、构造—岩溶热卤水交代（MVT）及岩浆热液充填交代作用；闪锌矿晶格易类质同像吸纳 Cd、In、Ge、Ga。',
        controls: '同沉积断裂控制的沉积盆地、白云岩台地岩性圈闭、岩浆热液多金属叠加带。',
        epoch: '中元古代—早古生代（SEDEX/MVT）、中生代燕山期、新生代（兰坪金顶）',
        indicators: '地表菱锌矿/异极矿氧化壳、重晶石/萤石伴生脉、Zn-Pb-Cd-Hg 化探异常与低阻激电异常。'
      },
      oreMinerals: {
        primary: ['闪锌矿', '铁闪锌矿', '菱锌矿（氧化矿）', '异极矿'],
        associated: ['铅 (Pb)', '铟 (In)', '镉 (Cd)', '锗 (Ge)', '镓 (Ga)', '银 (Ag)', '硫 (S)']
      },
      indicators: {
        columns: ['矿石类型', 'Zn 边界品位', 'Zn 最低工业品位', '铅锌混圈平均参考'],
        rows: [
          ['硫化矿石（主力）', '0.5%–1.0%', '1.0%–2.0%', 'Pb+Zn 5.0%–8.0%'],
          ['混合矿石', '0.8%–1.5%', '2.0%–3.0%', 'Pb+Zn 6.0%–9.0%'],
          ['氧化矿石', '1.5%–2.0%', '3.0%–6.0%', 'Pb+Zn 10.0%–12.0%']
        ],
        associatedNote: '闪锌矿是 Cd、In、Ge、Ga 的主要载体矿物；在铅锌矿伴生指标（DZ/T 0214-2020 表 F.4）中 Cd 为 0.01%、In/Ga/Ge 均为 0.001%。',
        caveat: STANDARD_CAVEAT + ' 最小可采厚度 1–2 m，最小夹石剔除厚度 2–4 m。摘自 DZ/T 0214-2020 表 F.3–F.4。'
      },
      scale: {
        unit: '万吨（Zn 金属量）',
        large: '≥ 50',
        medium: '10 ～ <50',
        small: '< 10',
        source: 'DZ/T 0400-2022',
        extra: '独立或铅锌共生时按 Zn 金属量单独核定。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0214-2020 表 A.5 铅锌矿参考基本勘查工程间距（控制资源量）',
        methods: '以钻探系统网度控制主矿体，同步做组合分析查定 Cd、In、Ge 等稀散组分；氧化带易漏矿需注重采取率。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大、层状稳定连续，品位变化系数低。',
            strike: '160–200 m', dip: '100–200 m', strikeNum: 180, dipNum: 150,
            examples: '湖南花垣稳层矿段、内蒙古东升庙'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，似层状或透镜体群，形态较复杂。',
            strike: '80–100 m', dip: '60–100 m', strikeNum: 90, dipNum: 80,
            examples: '云南兰坪金顶、云南会泽、广东凡口'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模较小、形态极不规则，断层切割或囊状发育。',
            strike: '40–50 m', dip: '30–50 m', strikeNum: 45, dipNum: 40,
            examples: '云南都龙局部复杂矿体、小型夕卡岩锌矿'
          }
        ],
        note: '与铅矿共享 DZ/T 0214-2020 勘查网度基准。'
      },
      distribution: {
        china: [
          { belt: '川滇黔—湘西富锌带', provinces: '云南、湖南、广西、贵州', types: '砂岩型、MVT、富铟夕卡岩', examples: '兰坪金顶、花垣、会泽、都龙' },
          { belt: '西北—华北层控带', provinces: '内蒙古、新疆、青海、甘肃', types: 'SEDEX 型、氧化锌型', examples: '东升庙、火烧云、锡铁山、厂坝' },
          { belt: '东北与中南', provinces: '辽宁、河北、广东', types: '夕卡岩型、热液脉型', examples: '凡口、蔡家营、红透山' }
        ],
        global: [
          { region: '澳大利亚与北美', countries: '澳大利亚、美国、加拿大', notes: '麦克阿瑟河、红狗矿等世界级大型锌矿' },
          { region: '秘鲁、玻利维亚与哈萨克斯坦', countries: '秘鲁、哈萨克斯坦', notes: '安塔米纳、热兹卡兹甘周边多金属带' }
        ]
      }
    },

    nickel: {
      id: 'nickel',
      name: '镍矿',
      symbol: 'Ni',
      category: 'nonferrous',
      primaryVarietyId: 'ni',
      varietyIds: ['ni', 'lme-ni'],
      summary: '不锈钢与三元动力电池关键金属，分为岩浆硫化镍矿与热带红土氧化镍矿两大工业体系。',
      genesisTags: ['岩浆型', '风化壳/砂矿型'],
      standards: [
        { code: 'DZ/T 0214-2020', title: '矿产地质勘查规范 铜、铅、锌、银、镍、钼', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '岩浆熔离型硫化镍、红土风化壳型氧化镍',
        gradeBrief: '硫化矿边界 0.2%–0.3% / 工业 0.3%–0.6%；红土矿 0.5%–0.7% / 1.0%',
        gridBrief: 'II 类 50–80 × 50–80 m',
        scaleBrief: '大型 ≥ 10 万吨（Ni 金属量）'
      },
      depositTypes: [
        {
          name: '岩浆熔离—贯入型硫化铜镍矿床',
          importance: '我国绝对主产类型（占我国储量 85% 以上）',
          hostRock: '基性—超基性杂岩体（纯橄岩、二辉橄榄岩、辉石岩）',
          features: '矿体产于岩体底部凹槽或后期贯入裂隙中，海绵陨铁状、块状硫化物构造；铜镍共生并富集 Co、Pt、Pd、Au、Ag、Se、Te。',
          examples: '甘肃金川（世界级）、新疆喀拉通克、吉林红旗岭、青海夏日哈木'
        },
        {
          name: '风化壳型红土镍矿（氧化/硅酸镍矿）',
          importance: '全球增长最快来源（印尼/菲律宾主导）',
          hostRock: '热带湿润区蛇纹石化超基性岩风化剖面',
          features: '上部褐铁矿带（Ni 1.0%–1.5%、富 Co，适湿法 HPAL），下部腐岩硅镁镍矿带（Ni 1.5%–2.5%，适火法 RKEF 炼镍铁）。',
          examples: '云南墨江（少量）；国外：印尼苏拉威西/哈马黑拉、菲律宾、新喀里多尼亚'
        }
      ],
      genesis: {
        mechanism: '地幔来源基性—超基性岩浆在深部岩浆房发生硫化物熔离作用，富 Ni-Cu-Co-PGE 硫化物液滴重力沉聚或晚期贯入形成硫化矿；出露地表的超基性岩在热带多雨气候下强烈风化去 Mg/Si，使 Ni、Co 在剖面中残积/淋滤富集形成红土镍矿。',
        controls: '克拉通边缘深大断裂带与小岩体侵入群（硫化镍）；热带低纬度风化地形与蛇纹石化橄榄岩基底（红土镍）。',
        epoch: '元古代（金川 830 Ma）、晚古生代（新疆/青海）、新生代热带风化期（红土镍）',
        indicators: '基性超基性岩体底部磁异常与重力高异常、孔雀石/镍华（翠绿）风化壳、Cu-Ni-Co-Pt 化探异常。'
      },
      oreMinerals: {
        primary: ['镍黄铁矿', '紫硫镍铁矿', '黄铜矿（共生）', '磁黄铁矿', '硅镁镍矿（红土型）'],
        associated: ['铜 (Cu)', '钴 (Co)', '铂族 (Pt/Pd)', '金/银', '硒 (Se)', '碲 (Te)']
      },
      indicators: {
        columns: ['矿石类型', '边界品位 Ni', '最低工业品位 Ni', '最小可采 / 夹石剔除'],
        rows: [
          ['硫化镍矿（坑采）', '0.2%–0.3%', '0.3%–0.6%', '可采 1 m / 剔除 2 m'],
          ['硫化镍矿（露采）', '0.2%–0.3%', '0.3%–0.5%', '可采 2 m / 剔除 3 m'],
          ['氧化镍—硅酸镍（原生）', '0.7%', '1.0%', '坑采 1 m/2 m；露采 2 m/3 m'],
          ['氧化镍—硅酸镍（氧化）', '0.5%', '1.0%', '可采 1 m / 剔除 1–2 m']
        ],
        associatedNote: '伴生综合评价参考指标（DZ/T 0214-2020 表 F.8）：Pt/Pd 0.03 g/t、Os/Ru/Rh/Ir 0.02 g/t、Au 0.05–0.10 g/t、Ag 1.0 g/t、Co 100 g/t、Se 6 g/t、Te 2 g/t。',
        caveat: STANDARD_CAVEAT + ' 硫化镍矿石中若硅酸镍占比高且难回收，应予扣除。摘自 DZ/T 0214-2020 表 F.7–F.8。'
      },
      scale: {
        unit: '万吨（Ni 金属量）',
        large: '≥ 10',
        medium: '2 ～ <10',
        small: '< 2',
        source: 'DZ/T 0400-2022',
        extra: '超基性岩体大型矿床通常同时达到伴生铜、钴、铂族综合回收规模。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0214-2020 表 A.5 镍矿参考基本勘查工程间距（控制资源量）',
        methods: '硫化镍以重磁电联测圈定隐伏超基性岩体后系统深孔钻探；红土镍矿采用浅钻网格垂向分层取样。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模巨大、形态规整的似层状矿体，厚度大且连续性好。',
            strike: '100–160 m', dip: '80–160 m', strikeNum: 130, dipNum: 120,
            examples: '甘肃金川主矿体（部分厚大段）'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，岩体底部凹槽内透镜状或脉状矿体，局部受构造破坏。',
            strike: '50–80 m', dip: '50–80 m', strikeNum: 65, dipNum: 65,
            examples: '新疆喀拉通克、青海夏日哈木'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模较小、小透镜体/囊状不规则体，厚度品位变化剧烈。',
            strike: '40–50 m', dip: '40–50 m', strikeNum: 45, dipNum: 45,
            examples: '小型晚期贯入式富铜镍矿体'
          }
        ],
        note: '红土镍矿因属水平风化壳型，矿业实践常采用 50×50 m 或 100×100 m 正方形浅钻网度。'
      },
      distribution: {
        china: [
          { belt: '河西走廊—东昆仑镍矿带', provinces: '甘肃、青海', types: '岩浆熔离型', examples: '金川（全国最大）、夏日哈木' },
          { belt: '天山—兴安造山带', provinces: '新疆、吉林', types: '岩浆熔离/贯入型', examples: '喀拉通克、黄山、红旗岭' },
          { belt: '西南与峨眉山火成岩省', provinces: '四川、云南', types: '岩浆型、风化壳型', examples: '力马河、杨柳坪、墨江' }
        ],
        global: [
          { region: '东南亚红土镍矿带', countries: '印度尼西亚、菲律宾', notes: '全球镍供给增量绝对主力（HPAL 与 RKEF 基地）' },
          { region: '诺里尔斯克与萨德伯里', countries: '俄罗斯、加拿大', notes: '世界级高品位硫化铜镍—铂族矿集区' },
          { region: '西澳与新喀里多尼亚', countries: '澳大利亚、新喀里多尼亚', notes: '科马提岩硫化镍与高品位红土镍并存' }
        ]
      }
    },

    tin: {
      id: 'tin',
      name: '锡矿',
      symbol: 'Sn',
      category: 'nonferrous',
      primaryVarietyId: 'sn',
      varietyIds: ['sn', 'lme-sn'],
      summary: '焊料与化工核心战略金属，环太平洋与华南花岗岩带集中产出，原生硫化物矿常富含伴生铟。',
      genesisTags: ['夕卡岩型', '热液脉型', '风化壳/砂矿型'],
      standards: [
        { code: 'DZ/T 0201-2020', title: '矿产地质勘查规范 钨、锡、汞、锑', role: '主执行规范' },
        { code: 'DZ/T 0208-2020', title: '矿产地质勘查规范 金属砂矿类', role: '砂锡矿规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '锡石—硫化物型、夕卡岩型、石英脉型、砂锡',
        gradeBrief: '原生边界 Sn 0.1%–0.2% / 工业 0.2%–0.4%',
        gridBrief: 'II 类 60–80 × 40–60 m（管条状加密）',
        scaleBrief: '大型 ≥ 4 万吨（Sn 金属量）'
      },
      depositTypes: [
        {
          name: '锡石—硫化物型（含层控/似层状）',
          importance: '我国绝对主产类型（多为大中型）',
          hostRock: '中酸性花岗岩外接触带碳酸盐岩—碎屑岩系',
          features: '矿体呈似层状、脉状、网脉状或管条状；伴生大量黄铜矿、闪锌矿、毒砂、脆硫锑铅矿及高含量稀散元素铟（In）。',
          examples: '广西大厂长坡—铜坑、云南个旧老厂/松树脚'
        },
        {
          name: '夕卡岩型锡多金属矿',
          importance: '重要高品位富矿类型',
          hostRock: '黑云母花岗岩与灰岩/白云岩接触带',
          features: '常与铁、锌、铜、钨、萤石共生，粒状锡石或部分“胶态锡”赋存于石榴石/透辉石中。',
          examples: '云南个旧卡房/马拉格、湖南香花岭、内蒙古维拉斯托'
        },
        {
          name: '花岗岩云英岩/石英脉型及砂锡矿',
          importance: '传统易选型与次生富集型',
          hostRock: '花岗岩顶部蚀变带、第四系河谷残坡积/冲积砂层',
          features: '石英脉型矿体薄但锡石晶粗易选；砂锡矿埋浅易淘洗回收，东南亚以冲积砂锡为主。',
          examples: '广东阳春锡山、江西会昌；国外：印尼邦加岛、马来西亚'
        }
      ],
      genesis: {
        mechanism: '高演化富挥发分（F、B）花岗质岩浆分异作用，Sn²⁺ 经氯/氟络合物搬运至岩体顶部云英岩或外接触带碳酸盐岩发生中和沉淀，形成锡石与多金属硫化物组合。',
        controls: '燕山期复式花岗岩体隐伏凸起部位、背斜构造与断裂交汇带、碳酸盐岩反应障。',
        epoch: '白垩纪—侏罗纪（燕山期为华南与大兴安岭锡成矿爆发期）',
        indicators: '电气石化/云英岩化/萤石化蚀变晕、地表残坡积锡石重砂异常、Sn-W-As-Cu-Pb-Zn 化探异常。'
      },
      oreMinerals: {
        primary: ['锡石 (SnO₂)', '黄锡矿（次要）', '毒砂', '闪锌矿/脆硫锑铅矿'],
        associated: ['铟 (In)', '锌 (Zn)', '铜 (Cu)', '铅 (Pb)', '锑 (Sb)', '钨 (WO₃)', '萤石']
      },
      indicators: {
        columns: ['矿石/矿床类别', '边界品位', '最低工业品位', '最小可采 / 夹石剔除'],
        rows: [
          ['原生锡矿（全锡计算）', 'Sn 0.1%–0.2%', 'Sn 0.2%–0.4%', '可采 0.8–1.0 m / 剔除 2.0 m'],
          ['砂锡矿（化学法，残坡积）', 'Sn 0.02%', 'Sn 0.04%', '可采 0.5 m / 剔除 2.0 m'],
          ['砂锡矿（淘洗法，冲积）', '锡石 100 kg/m³', '锡石 200 kg/m³', '可采 0.5 m / 剔除 2.0 m']
        ],
        associatedNote: '伴生参考指标（DZ/T 0201-2020 表 L.4）：Cu 0.2%、Pb/Zn 0.4%、Bi 0.01%、WO₃ 0.02%、Mo 0.01%、Sb 0.18%、S 6.0%、CaF₂ 8.0%。硫化锡/硅酸锡占比 >10% 时需提高指标。',
        caveat: STANDARD_CAVEAT + ' 原生矿摘自 DZ/T 0201-2020 表 L.3；砂锡矿摘自 DZ/T 0208-2020 表 G.2。'
      },
      scale: {
        unit: '万吨（Sn 金属量）',
        large: '≥ 4',
        medium: '0.5 ～ <4',
        small: '< 0.5',
        source: 'DZ/T 0400-2022',
        extra: '矿山规模≥10万吨常称为特大型锡矿（如个旧、大厂）。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0201-2020 表 E.1 锡矿参考基本勘查工程间距（控制资源量）',
        methods: '原生似层状用钻探配合坑探；管、条状矿体水平截面控制工程不少于 2 个（平行/十字穿脉或扇形水平钻）。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大，似层状延续好，构造破坏小。',
            strike: '80–120 m', dip: '80–120 m', strikeNum: 100, dipNum: 100,
            examples: '广西大厂 92 号矿体、云南个旧松树脚 91 号'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，脉状/似层状（管条状须加密至 20–40 × 30–40 m）。',
            strike: '60–80 m', dip: '40–60 m', strikeNum: 70, dipNum: 50,
            examples: '广东阳春锡山石英脉锡矿'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模小、形态复杂或细脉/小管状（管条状加密至 10–20 × 30–40 m）。',
            strike: '40–50 m', dip: '30–40 m', strikeNum: 45, dipNum: 35,
            examples: '复杂脉型与小型夕卡岩锡矿体'
          }
        ],
        note: '表 E.1 对管条状矿体单独给出了更密的截面控制要求，勘探设计需严格区分。'
      },
      distribution: {
        china: [
          { belt: '桂西北—滇东南锡矿带', provinces: '云南个旧、广西大厂', types: '锡石—硫化物、夕卡岩型', examples: '个旧、大厂、都龙' },
          { belt: '南岭钨锡多金属带', provinces: '湖南、广东、江西', types: '云英岩/石英脉/夕卡岩', examples: '柿竹园、香花岭、阳春锡山' },
          { belt: '大兴安岭锡多金属带', provinces: '内蒙古', types: '热液脉型、斑岩型', examples: '维拉斯托、银漫、黄岗' }
        ],
        global: [
          { region: '东南亚锡矿带', countries: '印度尼西亚、缅甸、马来西亚、泰国', notes: '全球重要砂锡与原生脉锡供应中心' },
          { region: '南美安第斯锡银带', countries: '玻利维亚、秘鲁', notes: '圣拉斐尔、波托西等高品位热液锡矿' }
        ]
      }
    },

    cobalt: {
      id: 'cobalt',
      name: '钴矿',
      symbol: 'Co',
      category: 'nonferrous',
      primaryVarietyId: 'cobalt',
      varietyIds: ['cobalt'],
      summary: '锂离子电池正极与高温合金战略金属，我国极少独立钴矿，绝大部分伴生于铜、镍、铁矿床中。',
      genesisTags: ['共伴生稀散', '岩浆型', '夕卡岩型', '风化壳/砂矿型'],
      standards: [
        { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '伴生评价主依据' },
        { code: 'DZ/T 0214-2020', title: '铜、铅、锌、银、镍、钼勘查规范', role: '铜镍伴生指标' },
        { code: '手册第一篇', title: '《新编矿山采矿设计手册》12.1.12 钴矿', role: '工程经验参考' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '伴生于铜镍硫化物、夕卡岩铁铜矿、红土镍钴',
        gradeBrief: '伴生综合评价 Co ≥ 0.01%（100 g/t），钴精矿达 0.2% 有回收价值',
        gridBrief: '随主矿产执行（以组合分析与赋存状态查定为主）',
        scaleBrief: '大型 ≥ 2 万吨（Co 金属量）'
      },
      depositTypes: [
        {
          name: '岩浆型硫化铜镍伴生钴矿',
          importance: '我国目前最稳定的钴资源来源',
          hostRock: '基性—超基性杂岩体',
          features: '钴呈类质同像赋存于镍黄铁矿、紫硫镍铁矿与磁黄铁矿中（金川矿石 Co 约 0.024%），随镍冶炼综合回收。',
          examples: '甘肃金川、青海夏日哈木、新疆喀拉通克'
        },
        {
          name: '沉积层控型铜钴矿（中非式）',
          importance: '全球钴供给绝对主力（约占 70%）',
          hostRock: '元古代含铜白云岩—粉砂岩—页岩建造',
          features: '品位高、规模大，以硫铜钴矿、水钴矿（氧化带）为主，是全球电池级钴核心源泉。',
          examples: '国外：刚果（金）加丹加铜钴带、赞比亚铜带'
        },
        {
          name: '夕卡岩型铁铜伴生钴与热液型钴矿',
          importance: '我国伴生钴特色资源',
          hostRock: '接触交代磁铁矿体、含铜黄铁矿与砂泥岩裂隙',
          features: '以含钴黄铁矿、辉钴矿、钴毒砂产出（部分矿区 Co 0.03%–0.1%）；也可在风化壳红土镍钴矿中赋存（钴土矿）。',
          examples: '湖北大冶、河北邯邢、海南石碌钴铜、四川拉拉、江西永平'
        }
      ],
      genesis: {
        mechanism: '钴为亲铁—亲硫过渡元素，岩浆阶段随 Ni/Fe 进入早期硫化物或钛磁铁矿；热液阶段随 Cu/As 形成辉钴矿与含钴黄铁矿；热带风化阶段可在红土剖面铁锰氧化物上吸附次生富集。',
        controls: '主矿产（铜、镍、铁）成矿构造与岩体条件；热带风化红土带对钴锰氧化富集有利。',
        epoch: '元古代（中非铜钴/金川）、中生代燕山期（大冶/邯邢）、新生代风化期（红土镍钴）',
        indicators: '地表粉红色钴华（砷钴酸钙风化膜）、富钴黄铁矿与砷化物组合、伴随 Cu/Ni/Fe 高背景异常。'
      },
      oreMinerals: {
        primary: ['硫铜钴矿', '辉钴矿', '水钴矿（氧化带）', '含钴黄铁矿', '钴土矿'],
        associated: ['铜 (Cu)', '镍 (Ni)', '铁 (Fe)', '硫 (S)', '铂族 (PGE)', '锰 (Mn)']
      },
      indicators: {
        columns: ['赋存矿床类别', '伴生综合评价参考指标', '规范来源', '回收途径与说明'],
        rows: [
          ['铜矿床伴生钴', 'Co ≥ 0.01%', 'DZ/T 0214-2020 表 F.2', '富集于铜/黄铁矿精矿回收'],
          ['镍矿床伴生钴', 'Co ≥ 100 g/t（0.01%）', 'DZ/T 0214-2020 表 F.8', '随镍冶炼浸出综合提取'],
          ['铁矿床伴生钴', 'Co ≥ 0.02%', 'DZ/T 0200-2020 表 F.5', '赋存于硫化物中经选硫回收'],
          ['一般综合利用判断', 'Co > 0.01%（精矿 ≥ 0.2%）', 'GB/T 25283-2023 H.5', '选冶性能良好时具回收价值']
        ],
        associatedNote: '我国尚无现行独立钴矿地质勘查国家/行业规范，手册 12.1.12 明确说明以伴生综合评价为主。',
        caveat: STANDARD_CAVEAT + ' 需重点查明钴赋存状态（独立矿物还是类质同像）及载体精矿回收率。'
      },
      scale: {
        unit: '万吨（Co 金属量）',
        large: '≥ 2',
        medium: '0.2 ～ <2',
        small: '< 0.2',
        source: 'DZ/T 0400-2022',
        extra: '独立钴矿与伴生钴矿均按 Co 金属量规模参照。'
      },
      exploration: {
        mode: 'associated',
        basis: '无独立现行 DZ/T 规范；随主矿产（铜/镍/铁）勘查网度同步控制',
        methods: '在主矿产控制工程内同步保证硫化矿心采取率（≥75%），对硫化富集部位与围岩夹石开展基本或组合分析，配合工艺矿物学查定钴载体去向。',
        carrierLinks: [
          { label: '铜矿地质档案', varietyId: 'cu', reason: '层控/夕卡岩铜钴伴生' },
          { label: '镍矿地质档案', varietyId: 'ni', reason: '硫化铜镍/红土镍钴主载体' },
          { label: '铁矿地质档案', varietyId: 'iron-ore', reason: '夕卡岩磁铁矿伴生钴黄铁矿' }
        ],
        note: '若伴生钴地质品位低于综合评价指标但选矿可产出合格钴精矿时，应说明综合回收金属量而不宜直接计入独立储量级别（引自手册 12.1.12.3）。'
      },
      distribution: {
        china: [
          { belt: '河西走廊—东昆仑', provinces: '甘肃金川、青海', types: '硫化铜镍伴生', examples: '金川、夏日哈木' },
          { belt: '长江中下游—华北', provinces: '湖北、河北、江西', types: '夕卡岩铁铜伴生', examples: '大冶、邯邢、九江城门山' },
          { belt: '海南与西南', provinces: '海南、云南、四川', types: '铁钴铜、热液脉型', examples: '石碌、拉拉、德尔尼' }
        ],
        global: [
          { region: '中非加丹加铜钴带', countries: '刚果（金）、赞比亚', notes: '占全球钴矿产量约七成，规模最大品位最高' },
          { region: '东南亚与澳洲红土带', countries: '印度尼西亚、澳大利亚', notes: 'HPAL 湿法冶炼回收红土镍伴生钴（MHP）快速扩张' }
        ]
      }
    },

    antimony: {
      id: 'antimony',
      name: '锑矿',
      symbol: 'Sb',
      category: 'nonferrous',
      primaryVarietyId: 'antimony',
      varietyIds: ['antimony'],
      summary: '阻燃剂与军工/光伏玻璃关键小金属，我国拥有世界级冷水江锡矿山式低温热液锑矿资源。',
      genesisTags: ['热液脉型', '沉积/层控型'],
      standards: [
        { code: 'DZ/T 0201-2020', title: '矿产地质勘查规范 钨、锡、汞、锑', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '层控硅化岩型、碳酸盐岩交代型、锑金石英脉',
        gradeBrief: '边界 Sb 0.5%–0.7% / 工业 1.0%–1.5%',
        gridBrief: 'II 类 60–80 × 40–60 m（钻探）',
        scaleBrief: '大型 ≥ 10 万吨（Sb 金属量）'
      },
      depositTypes: [
        {
          name: '层控碳酸盐岩—硅化岩型（锡矿山式）',
          importance: '我国绝对主产与世界级类型',
          hostRock: '泥盆系上统灰岩经强烈硅化形成的硅化灰岩',
          features: '似层状沿背斜轴部及断层交汇带产出，单一辉锑矿为主，晶粒粗大、有害杂质极低，品位富（多 2%–5%）。',
          examples: '湖南冷水江锡矿山、贵州晴隆大厂（部分）'
        },
        {
          name: '碎屑岩/浅变质岩脉状锑（金、钨）矿',
          importance: '多金属共生重要来源',
          hostRock: '板岩、砂岩、浅变质岩断裂破碎带',
          features: '陡倾斜脉状或网脉带，常与自然金、白钨矿共生，综合经济价值高。',
          examples: '湖南安化渣滓溪、湖南沅陵沃溪（Au-Sb-W）、广西大厂（伴生）'
        },
        {
          name: '外生残坡积堆积型锑矿',
          importance: '局部次要补充类型',
          hostRock: '原生锑矿附近第四系堆积层',
          features: '以锑赭石、红锑矿等氧化次生矿物为主，埋藏浅但规模普遍中小型。',
          examples: '广西镇圩等小型堆积锑矿'
        }
      ],
      genesis: {
        mechanism: '低温热液成矿作用主导：含锑热液沿区域深大断裂与背斜虚脱部位上升，在灰岩/硅化岩遮挡盖层（页岩）之下发生水岩反应、温度压力骤降沉淀辉锑矿。',
        controls: '背斜穹窿构造、不透水页岩盖层、硅化蚀变与断层破碎带。',
        epoch: '燕山期（华南大面积低温热液成矿期）',
        indicators: '地表灰白色锑赭石/黄锑华氧化壳、强烈硅化与方解石化、Sb-As-Hg-Au 化探异常。'
      },
      oreMinerals: {
        primary: ['辉锑矿 (Sb₂S₃)', '脆硫锑铅矿', '硫锑铅矿', '锑赭石（氧化）'],
        associated: ['金 (Au)', '钨 (WO₃)', '汞 (Hg)', '砷 (As)', '铅/锌', '萤石/重晶石']
      },
      indicators: {
        columns: ['项目', '一般工业指标', '备注'],
        rows: [
          ['边界品位（Sb）', '0.5%–0.7%', '坑采厚 <0.8 m 时按米·百分值计算'],
          ['最低工业品位（Sb）', '1.0%–1.5%', '视开采与选冶条件取值'],
          ['最小可采厚度', '0.8–1.0 m', '陡倾斜取下限'],
          ['最小夹石剔除厚度', '2.0 m', '—']
        ],
        associatedNote: '伴生参考指标（DZ/T 0201-2020 表 L.7）：Au 0.10 g/t、Ag 2.00 g/t、Cu 0.10%、Pb/Zn 0.20%、WO₃ 0.05%、Sn 0.08%、Bi 0.05%、Hg 0.005%、CaF₂ 8.0%。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0201-2020 表 L.6–L.7。'
      },
      scale: {
        unit: '万吨（Sb 金属量）',
        large: '≥ 10',
        medium: '1 ～ <10',
        small: '< 1',
        source: 'DZ/T 0400-2022',
        extra: '矿石中氧化锑占比高时需专项选冶试验论证。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0201-2020 表 E.1 锑矿参考基本勘查工程间距（控制资源量）',
        methods: '地表槽探控制脉带，深部钻探结合坑探（因辉锑矿品位分布常不均匀，勘探阶段宜有足够坑探工程控制）。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大，似层状产状平缓规则，连续性较好。',
            strike: '80–100 m', dip: '60–120 m', strikeNum: 90, dipNum: 90,
            examples: '湖南冷水江锡矿山（主要层控矿段）'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，似层状或脉状，局部有分支与断层错动。',
            strike: '60–80 m', dip: '40–60 m', strikeNum: 70, dipNum: 50,
            examples: '湖南安化渣滓溪、贵州晴隆大厂'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模中小型，急倾斜薄脉或透镜状，品位变化剧烈。',
            strike: '30–40 m', dip: '30–40 m', strikeNum: 35, dipNum: 35,
            examples: '小型脉状锑金矿体'
          }
        ],
        note: '坑探沿倾斜方向间距一般以中段高度计：缓倾斜矿床 20–35 m，陡倾斜矿床 40–60 m（DZ/T 0201-2020）。'
      },
      distribution: {
        china: [
          { belt: '湘中—雪峰弧形锑金矿带', provinces: '湖南', types: '层控硅化岩型、石英脉型', examples: '冷水江锡矿山、沃溪、渣滓溪' },
          { belt: '滇黔桂“金三角”周边', provinces: '广西、贵州、云南', types: '热液脉型、层控型', examples: '南丹大厂、晴隆、文山木利' },
          { belt: '西北与青藏', provinces: '西藏、甘肃、陕西', types: '热液脉型', examples: '西藏扎西康（Pb-Zn-Sb-Ag）、甘肃崖湾' }
        ],
        global: [
          { region: '塔吉克斯坦与俄罗斯', countries: '塔吉克斯坦、俄罗斯', notes: '全球除中国外最主要原锑矿供应国' },
          { region: '南美与澳洲', countries: '玻利维亚、澳大利亚', notes: '科斯特菲尔德等金锑共生矿山' }
        ]
      }
    },

    magnesium: {
      id: 'magnesium',
      name: '镁矿（冶镁白云岩/菱镁矿）',
      symbol: 'Mg',
      category: 'nonferrous',
      primaryVarietyId: 'magnesium',
      varietyIds: ['magnesium'],
      summary: '轻金属与耐火材料基础矿产，我国皮江法原镁以优质白云岩为主，另兼有大型菱镁矿与盐湖镁资源。',
      genesisTags: ['沉积/层控型', '伟晶岩/盐湖型'],
      standards: [
        { code: 'DZ/T 0348-2020', title: '矿产地质勘查规范 菱镁矿、白云岩', role: '主执行规范' },
        { code: 'DZ/T 0212.2-2020', title: '盐类 第2部分：现代盐湖盐类', role: '盐湖镁盐参考' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '海相沉积白云岩、区域变质晶质菱镁矿、盐湖镁盐',
        gradeBrief: '冶镁白云岩 MgO≥19%–20%；菱镁矿特级 ≥47%',
        gridBrief: '白云岩 II 类 200 × 200 m；菱镁矿 II 类 200 × 100 m',
        scaleBrief: '大型 ≥ 5,000 万吨（矿石量）'
      },
      depositTypes: [
        {
          name: '海相沉积型冶镁白云岩矿床',
          importance: '我国原镁（皮江法）绝对主力矿源',
          hostRock: '中元古代—早古生代（震旦/寒武/奥陶系）厚层白云岩',
          features: '层厚稳定、延伸数千米，MgO 含量高（>20%）、碱金属与酸不溶物低，适宜露天大规模开采。',
          examples: '陕西府谷、山西五台/吕梁、内蒙古固阳、河南鹤壁'
        },
        {
          name: '沉积变质晶质菱镁矿床',
          importance: '耐火材料与镁化工主力（辽东世界级）',
          hostRock: '古元古代辽河群大石桥组碳酸盐岩建造',
          features: '巨厚层状产于白云岩层中，MgO 普遍 45%–47.5%，储量巨大、品级优异。',
          examples: '辽宁海城—大石桥（金家堡子、小圣水寺、青山怀）'
        },
        {
          name: '现代盐湖卤水镁盐矿床',
          importance: '电解法炼镁及化工氯化镁潜在巨量源',
          hostRock: '第四系内陆封闭盆地盐湖晶间/地表卤水',
          features: '以 MgCl₂/MgSO₄ 形式赋存于钾锂盐湖提钾后老卤中，资源规模极大但脱水能耗高。',
          examples: '青海察尔汗盐湖、大浪滩盐湖'
        }
      ],
      genesis: {
        mechanism: '浅海潮坪高盐度蒸发白云石化形成厚层白云岩；古元古代镁质沉积层经区域变质与热液交代重结晶形成巨型晶质菱镁矿；干旱盆地卤水浓缩沉淀形成盐湖镁盐。',
        controls: '碳酸盐台地相地层、古元古代大石桥组等含镁层位、内陆干旱封闭盆地。',
        epoch: '古—中元古代、早古生代寒武—奥陶纪、第四纪（盐湖）',
        indicators: '风化面刀砍纹状白云岩厚层、粗晶灰白菱镁矿层及共生滑石矿带、盐湖晶间卤水高 Mg²⁺ 异常。'
      },
      oreMinerals: {
        primary: ['白云石 CaMg(CO₃)₂', '菱镁矿 MgCO₃', '水氯镁石 / 泻利盐（盐湖）'],
        associated: ['滑石', '方解石', '钾盐 (KCl)', '锂盐 (LiCl)', '硼盐']
      },
      indicators: {
        columns: ['矿石用途 / 品级', 'MgO 要求', 'CaO / SiO₂ 限制', '其他指标'],
        rows: [
          ['冶镁用白云岩（边界）', '≥ 19%', 'SiO₂≤4.0%', 'K₂O+Na₂O≤0.32%'],
          ['冶镁用白云岩（工业）', '≥ 20%', 'SiO₂≤3.0%', 'K₂O+Na₂O≤0.30%'],
          ['菱镁矿 特级 / 一级品', '≥ 47% / ≥ 46%', 'CaO≤0.6%/0.8%，SiO₂≤0.6%/1.2%', '露采可采厚 2–4 m'],
          ['菱镁矿 二级 / 三级品', '≥ 45% / ≥ 43%', 'CaO≤1.5%，SiO₂≤1.5%/3.5%', '剥采比 ≤1:1'],
          ['盐湖镁盐（MgCl₂ 卤水）', '边界 ≥2% / 工业 ≥5%', 'SO₄²⁻ ≤0.01%', '参考 DZ/T 0212.2-2020']
        ],
        associatedNote: '冶镁白云岩对 K₂O+Na₂O 极为敏感（碱金属过高易在还原罐内结瘤腐蚀或降低原镁纯度）。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0348-2020 表 F.1–F.2 及 DZ/T 0212.2-2020 表 G.1。'
      },
      scale: {
        unit: '万吨（矿石量）',
        large: '≥ 5,000',
        medium: '1,000 ～ <5,000',
        small: '< 1,000',
        source: 'DZ/T 0400-2022',
        extra: '冶镁白云岩、冶镁菱镁矿与盐湖镁盐（MgCl₂/MgSO₄）大型下限均为 5,000 万吨。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0348-2020 表 E.5 菱镁矿与白云岩基本勘查工程间距（控制资源量）',
        methods: '以露采矿山为主，地表地质填图+探槽剥土控制岩层界线，深部配合稀疏至中密钻探及岩溶裂隙编录。',
        types: [
          {
            type: '白云岩 I 类', level: '简单型',
            features: '矿体连续厚大、质量稳定，岩溶率 <3%，构造简单。',
            strike: '400 m', dip: '400 m', strikeNum: 400, dipNum: 400,
            examples: '内蒙古固阳白云岩矿'
          },
          {
            type: '白云岩 II 类', level: '中等型',
            features: '内部结构中等，有不连续夹层，质量较稳定（菱镁矿 II 类为 200×100 m）。',
            strike: '200 m', dip: '200 m', strikeNum: 200, dipNum: 200,
            examples: '甘肃平凉崆峒区白云岩矿；辽宁青山怀菱镁矿'
          },
          {
            type: '菱镁矿 III 类', level: '复杂型',
            features: '形态较复杂、厚度变化较大或断层切割频繁（白云岩 III 类 100×100 m）。',
            strike: '50–100 m', dip: '50–100 m', strikeNum: 75, dipNum: 75,
            examples: '复杂脉岩穿切型菱镁矿体'
          }
        ],
        note: '表 E.5 中菱镁矿基本间距为：I 类 300 × 100–150 m、II 类 200 × 100 m、III 类 50–100 × 50–100 m。'
      },
      distribution: {
        china: [
          { belt: '晋陕豫冶镁白云岩聚集区', provinces: '陕西府谷、山西、河南', types: '海相沉积白云岩', examples: '府谷原镁集群、鹤壁、五台' },
          { belt: '辽东菱镁矿世界级矿带', provinces: '辽宁营口—海城', types: '沉积变质晶质菱镁矿', examples: '大石桥、金家堡子、青山怀' },
          { belt: '柴达木盐湖镁资源区', provinces: '青海', types: '现代盐湖卤水镁盐', examples: '察尔汗盐湖、大浪滩' }
        ],
        global: [
          { region: '欧亚与朝鲜半岛菱镁矿带', countries: '俄罗斯、朝鲜、土耳其、巴西', notes: '全球重要天然菱镁矿与镁砂供应国' },
          { region: '死海与美国大盐湖', countries: '以色列、美国', notes: '卤水电解镁与镁盐重要产区' }
        ]
      }
    },

    bismuth: {
      id: 'bismuth',
      name: '铋矿',
      symbol: 'Bi',
      category: 'nonferrous',
      primaryVarietyId: 'bismuth',
      varietyIds: ['bismuth'],
      summary: '医药、合金与电子低毒替代金属，单独矿床罕见，主要伴生于南岭钨锡铜铅锌多金属矿床中。',
      genesisTags: ['共伴生稀散', '夕卡岩型', '热液脉型'],
      standards: [
        { code: '手册第一篇', title: '《新编矿山采矿设计手册》11.1.8 钨铋矿', role: '工业经验参考' },
        { code: 'DZ/T 0201-2020', title: '钨、锡、汞、锑勘查规范', role: '伴生指标参考' },
        { code: 'DZ/T 0214-2020', title: '铜、铅、锌、银、镍、钼勘查规范', role: '伴生指标参考' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '夕卡岩/石英脉型钨铋、铜铅锌伴生铋',
        gradeBrief: '独立铋参考 ≥0.5%；伴生评价 0.01%–0.05%',
        gridBrief: '随主矿产（钨/锡/铜/铅锌）工程网度同步控制',
        scaleBrief: '大型 ≥ 5 万吨（Bi 金属量）'
      },
      depositTypes: [
        {
          name: '夕卡岩型钨—钼—铋多金属矿',
          importance: '我国绝对主产类型（占全球铋资源核心）',
          hostRock: '燕山期花岗岩与碳酸盐岩接触带',
          features: '黑/白钨矿、辉钼矿、辉铋矿共生，储量规模极大，是我国精铋产量长期领先全球的底牌。',
          examples: '湖南郴州柿竹园（世界级）、江西大余/全南、湖南新田岭'
        },
        {
          name: '石英脉型钨—铋矿床',
          importance: '传统高品位伴生富矿类型',
          hostRock: '花岗岩外接触带砂板岩裂隙脉带',
          features: '辉铋矿、自然铋与黑钨矿产于含矿石英大脉中，易选且可兼收锡、铜、钼。',
          examples: '江西盘古山、江西西华山、赣南钨矿带'
        },
        {
          name: '铜铅锌银多金属伴生铋',
          importance: '全球精炼铋主要副产来源',
          hostRock: '热液脉型与火山岩/夕卡岩硫化物矿床',
          features: '精铋多自铜、铅精矿冶炼阳极泥与烟尘中综合回收。',
          examples: '云南/广东部分铅锌矿；国外：墨西哥、秘鲁、玻利维亚'
        }
      ],
      genesis: {
        mechanism: '亲硫—亲花岗岩岩浆晚阶段成矿：高演化酸性岩浆释放含 W-Sn-Mo-Bi 挥发流体，在夕卡岩带或石英脉中随温度下降沉淀辉铋矿、自然铋及硫盐矿物。',
        controls: '燕山期复式花岗岩体顶部接触带、南岭东西向构造—岩浆岩带。',
        epoch: '中生代燕山期（主期）',
        indicators: '地表黄色铋华/泡铋矿氧化膜，与 W-Sn-Mo-Cu 异常高度套合。'
      },
      oreMinerals: {
        primary: ['辉铋矿 (Bi₂S₃)', '自然铋', '泡铋矿（氧化）', '硫铋铜矿'],
        associated: ['钨 (WO₃)', '钼 (Mo)', '锡 (Sn)', '铅 (Pb)', '铜 (Cu)', '萤石']
      },
      indicators: {
        columns: ['矿床类型', '参考品位指标', '规范 / 手册出处', '备注'],
        rows: [
          ['独立铋矿床（罕见）', '最低工业品位 Bi ≥ 0.5%', '手册 11.1.8', '其他指标同钨/锡/铜矿'],
          ['钨矿床伴生铋', 'Bi ≥ 0.03%', 'DZ/T 0201-2020 表 L.2', '主要赋存于辉铋矿'],
          ['锡矿床伴生铋', 'Bi ≥ 0.01%', 'DZ/T 0201-2020 表 L.4', '随锡多金属综合回收'],
          ['铅锌/钼矿床伴生铋', 'Bi ≥ 0.02% / 0.03%', 'DZ/T 0214-2020 表 F.4/F.10', '冶炼阳极泥回收'],
          ['铜矿床伴生铋', 'Bi ≥ 0.05%', 'DZ/T 0214-2020 表 F.2', '—']
        ],
        associatedNote: '多金属矿石含 Bi 0.05%–0.1%（手选）或 0.1%–0.2%（机选）时，可作共生多金属矿床考虑（手册 11.1.8）。',
        caveat: STANDARD_CAVEAT + ' 铋在我国以综合回收为主，独立矿床工业指标需专项论证。'
      },
      scale: {
        unit: '万吨（Bi 金属量）',
        large: '≥ 5',
        medium: '1 ～ <5',
        small: '< 1',
        source: 'DZ/T 0400-2022',
        extra: '独立与伴生铋规模均按 Bi 金属量计。'
      },
      exploration: {
        mode: 'associated',
        basis: '无独立 DZ/T 专项规范；随主矿产（钨、锡、铜、铅锌）工程网度同步控制',
        methods: '利用主矿产控制工程采集基本/组合分析样，重点开展工艺矿物学查定辉铋矿单体解离及在钨/铅/铜精矿中的分配率。',
        carrierLinks: [
          { label: '钨矿地质档案', varietyId: 'tungsten-conc', reason: '南岭夕卡岩/石英脉钨铋共生主载体' },
          { label: '铅矿地质档案', varietyId: 'pb', reason: '铅冶炼阳极泥副产回收' },
          { label: '铜矿地质档案', varietyId: 'cu', reason: '夕卡岩铜多金属伴生回收' }
        ],
        note: '南岭特大型钨多金属矿床（如柿竹园）因矿体厚大且铋品位稳定，实际按主/共生矿种进行严密查定。'
      },
      distribution: {
        china: [
          { belt: '南岭钨钼铋成矿带', provinces: '湖南郴州、江西赣州、广东', types: '夕卡岩型、石英脉型', examples: '柿竹园、盘古山、瑶岗仙、新田岭' },
          { belt: '西南与西北多金属带', provinces: '云南、广西、内蒙古', types: '伴生铋', examples: '云贵锡铅锌多金属矿区' }
        ],
        global: [
          { region: '美洲与中亚伴生区', countries: '墨西哥、秘鲁、老挝、哈萨克斯坦', notes: '均以铅、铜、钨矿冶炼副产精铋为主' }
        ]
      }
    },

    indium: {
      id: 'indium',
      name: '铟（稀散伴生）',
      symbol: 'In',
      category: 'nonferrous',
      primaryVarietyId: 'indium',
      varietyIds: ['indium'],
      summary: 'ITO 透明导电靶材核心稀散元素，自然界无独立工业矿床，主要富集于含锡闪锌矿与铅锌多金属矿中。',
      genesisTags: ['共伴生稀散', '夕卡岩型'],
      standards: [
        { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '主依据（A.3.3.2）' },
        { code: 'DZ/T 0214-2020', title: '铜、铅、锌、银、镍、钼勘查规范', role: '伴生指标参考' },
        { code: 'DZ/T 0201-2020', title: '钨、锡、汞、锑勘查规范', role: '伴生指标参考' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '锡石—硫化物及夕卡岩铅锌矿伴生稀散元素',
        gradeBrief: '伴生参考 In ≥ 0.001%（10 g/t）',
        gridBrief: '无独立网度，随主矿产（锌/锡）控制并以组合样查定',
        scaleBrief: '大型 ≥ 500 吨（In 金属量）'
      },
      depositTypes: [
        {
          name: '锡石—硫化物型多金属伴生铟',
          importance: '我国及全球最富集的铟载体类型',
          hostRock: '燕山期花岗岩外接触带碳酸盐岩—硅质岩系',
          features: '铟强烈富集于铁闪锌矿晶格中，局部矿床品位达数几十至数百 g/t，构成世界级超大型伴生铟基地。',
          examples: '云南马关都龙、广西大厂、云南个旧'
        },
        {
          name: '夕卡岩与 VMS 型铅锌铜伴生铟',
          importance: '重要补充回收来源',
          hostRock: '火山岩或中酸性接触带硫化物矿体',
          features: '随着闪锌矿中锌/锡含量升高，铟的富集程度同步增加；冶炼时富集于锌焙烧矿浸出渣、烟尘及电解泥中。',
          examples: '内蒙古孟恩陶勒盖、江西银山；国外：玻利维亚、加拿大、日本'
        }
      ],
      genesis: {
        mechanism: '亲硫—亲铜高场强稀散元素，在锡石—硫化物热液成矿体系中通过类质同像（In³⁺+Cu⁺↔2Zn²⁺）大量进入铁闪锌矿，次入黄锡矿、黄铜矿与方铅矿。',
        controls: '高演化花岗质岩浆锡多金属成矿系统与高硫化物富铁闪锌矿矿体。',
        epoch: '燕山期（滇东南—桂西北锡铟多金属爆发期）',
        indicators: '锡石—铁闪锌矿共生矿石组合及 Sn-Zn-In-Cd-Ag 地球化学异常。'
      },
      oreMinerals: {
        primary: ['铁闪锌矿（主要载体）', '黄锡矿', '自然铟/硫铟铜矿（罕见）'],
        associated: ['锌 (Zn)', '锡 (Sn)', '镉 (Cd)', '银 (Ag)', '铅 (Pb)', '铜 (Cu)']
      },
      indicators: {
        columns: ['主矿种规范来源', '伴生 In 综合评价参考指标', '选冶富集去向'],
        rows: [
          ['铜矿伴生（DZ/T 0214-2020 表 F.2）', '0.001%（10 g/t）', '铜精矿冶炼烟尘/阳极泥'],
          ['铅锌矿伴生（DZ/T 0214-2020 表 F.4）', '0.001%（10 g/t）', '锌精矿湿法浸出渣与烟灰'],
          ['钨矿伴生（DZ/T 0201-2020 表 L.2）', '0.001%（10 g/t）', '多金属硫化物精矿副产回收']
        ],
        associatedNote: 'GB/T 25283-2023 A.3.3.2 明确：含锡多金属矿床中铟含量显著偏高；选矿时主要富集于锌精矿与锡精矿，冶炼时聚集于水冶液、烟尘、滤渣中。',
        caveat: '稀散元素无独立工业开采品位与独立勘查工程网度；具体是否具备回收经济性须结合锌/锡精矿计价与湿法冶炼回收率综合论证。'
      },
      scale: {
        unit: '吨（In 金属量）',
        large: '≥ 500',
        medium: '100 ～ <500',
        small: '< 100',
        source: 'DZ/T 0400-2022',
        extra: '以矿床伴生可评价金属总量核定规模。'
      },
      exploration: {
        mode: 'associated',
        basis: '无独立勘查工程间距；按 GB/T 25283-2023 随主矿产（锌/锡/铜）网度控制',
        methods: '在主矿产控制钻/坑工程内按矿石类型系统采集组合分析样，查明铟在不同硫化精矿中的分配率与选冶平衡。',
        carrierLinks: [
          { label: '锌矿地质档案', varietyId: 'zn', reason: '铁闪锌矿为最主要载体' },
          { label: '锡矿地质档案', varietyId: 'sn', reason: '锡石—硫化物体系高富集铟' },
          { label: '铜矿地质档案', varietyId: 'cu', reason: '铜精矿副产回收来源之一' }
        ],
        note: '云南都龙、广西大厂等富铟矿区在矿山生产中对高铟闪锌矿体实行专项配矿追踪。'
      },
      distribution: {
        china: [
          { belt: '滇东南—桂西北锡铟带', provinces: '云南文山/红河、广西河池', types: '锡石—硫化物/夕卡岩', examples: '都龙（铟之都）、大厂、个旧' },
          { belt: '大兴安岭与长江中下游', provinces: '内蒙古、江西、福建', types: '热液脉型、VMS 型', examples: '孟恩陶勒盖、银山' }
        ],
        global: [
          { region: '环太平洋与欧洲多金属带', countries: '韩国、日本、加拿大、玻利维亚、秘鲁', notes: '精铟主要产于具备大型锌冶炼综合回收产线的国家' }
        ]
      }
    },

    gallium: {
      id: 'gallium',
      name: '镓（稀散伴生）',
      symbol: 'Ga',
      category: 'nonferrous',
      primaryVarietyId: 'gallium',
      varietyIds: ['gallium'],
      summary: '半导体（氮化镓/砷化镓）与光电子战略稀散元素，全球 90% 以上自铝土矿拜耳法循环母液中副产提取。',
      genesisTags: ['共伴生稀散', '沉积/层控型', '风化壳/砂矿型'],
      standards: [
        { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '主依据（A.3.3.2 / I.1）' },
        { code: 'DZ/T 0202-2020', title: '矿产地质勘查规范 铝土矿', role: '铝土矿伴生镓 H.2.7' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '铝土矿（核心）、闪锌矿与含镓煤灰伴生',
        gradeBrief: '铝土矿一般 0.005%–0.01%（50–100 g/t）；多金属参考 0.001%',
        gridBrief: '无独立网度，随铝土矿/铅锌矿控制并以组合样查定',
        scaleBrief: '大型 ≥ 2,000 吨（Ga 金属量）'
      },
      depositTypes: [
        {
          name: '铝土矿床伴生镓（核心来源）',
          importance: '占全球精镓供给 90% 以上',
          hostRock: '一水硬铝石沉积型与红土型铝土矿层',
          features: '因 Ga³⁺ 与 Al³⁺ 离子半径极其相近，镓广泛类质同像代换 Al 赋存于铝矿物中，含矿率稳定（0.005%–0.01%），随氧化铝拜耳法循环母液富集回收。',
          examples: '山西孝义、河南巩义、贵州清镇、广西平果铝土矿'
        },
        {
          name: '铅锌矿（闪锌矿）与煤系伴生镓',
          importance: '特色补充资源',
          hostRock: 'MVT/热液铅锌矿、准格尔等地煤层顶底板与粉煤灰',
          features: '部分闪锌矿含 Ga 较高（数十至百余 g/t）；内蒙古准格尔煤田中亦伴生显著铝—镓资源。',
          examples: '贵州/云南部分铅锌矿、内蒙古准格尔煤系'
        }
      ],
      genesis: {
        mechanism: '亲石—亲铜两性稀散元素，地球化学性质与铝高度相似，风化沉积成矿过程中与 Al 协同富集于铝土矿；少量在低温热液闪锌矿中类质同像聚集。',
        controls: '铝土矿含矿岩系厚度与氧化铝规模；大型拜耳法氧化铝厂循环母液富集条件。',
        epoch: '晚石炭世（华北铝土矿）、二叠纪（黔桂）、第四纪堆积/红土化期',
        indicators: '与高品位铝土矿高度正相关，随铝土矿基本分析配套做组合样测定。'
      },
      oreMinerals: {
        primary: ['一水硬铝石/三水铝石（类质同像载体）', '闪锌矿（次要载体）'],
        associated: ['铝 (Al₂O₃)', '锂 (Li)', '钪 (Sc)', '钛 (TiO₂)', '锌 (Zn)']
      },
      indicators: {
        columns: ['赋存矿床', '参考含量 / 评价指标', '出处', '回收工艺'],
        rows: [
          ['铝土矿伴生镓', '一般 0.005%–0.01%（50–100 g/t）', 'DZ/T 0202-2020 H.2.7', '拜耳法母液 NaGaO₂ 石灰乳法电解'],
          ['铅锌矿伴生镓', '参考 0.001%（10 g/t）', 'DZ/T 0214-2020 表 F.4', '湿法炼锌浸出渣富集回收'],
          ['铜/钨矿伴生镓', '参考 0.001%（10 g/t）', 'DZ/T 0214 / 0201 附录', '冶炼烟灰及副产品回收']
        ],
        associatedNote: '氧化铝冶炼中以 Na₂O·Ga₂O₃ 形式在碱液中不断积累，即使原矿含量仅几十 ppm 亦可实现工业级规模稳定提取。',
        caveat: '伴生稀散元素无独立勘查工程间距与单独开采工业指标，需随主矿床统筹评价。'
      },
      scale: {
        unit: '吨（Ga 金属量）',
        large: '≥ 2,000',
        medium: '400 ～ <2,000',
        small: '< 400',
        source: 'DZ/T 0400-2022',
        extra: '矿床规模按伴生 Ga 金属总量核定。'
      },
      exploration: {
        mode: 'associated',
        basis: '无独立勘查工程网度；随铝土矿（DZ/T 0202-2020）等主矿产网度同步控制',
        methods: '在主矿产控制工程中通过组合分析样系统查定 Ga 分布及与 Al₂O₃ 的相关性，并在选冶试验阶段论证母液提取回收率。',
        carrierLinks: [
          { label: '铝土矿地质档案', varietyId: 'al', reason: '全球 90%+ 原生镓提取来源' },
          { label: '锌矿地质档案', varietyId: 'zn', reason: '闪锌矿伴生镓次要来源' }
        ],
        note: '我国是全球最主要的原生金属镓生产与出口国，核心依托晋豫黔桂大型铝土矿与拜耳法氧化铝集群。'
      },
      distribution: {
        china: [
          { belt: '晋豫黔桂铝土矿核心带', provinces: '山西、河南、贵州、广西', types: '铝土矿伴生镓', examples: '孝义、巩义、清镇、平果' },
          { belt: '内蒙古煤系伴生区', provinces: '内蒙古准格尔', types: '煤层/粉煤灰伴生镓', examples: '准格尔矿区' }
        ],
        global: [
          { region: '海外铝土矿—氧化铝产区', countries: '澳大利亚、几内亚、巴西、俄罗斯', notes: '铝土矿蕴藏丰富，但原生镓综合回收产能主要集中在我国' }
        ]
      }
    },

    cadmium: {
      id: 'cadmium',
      name: '镉（稀散伴生）',
      symbol: 'Cd',
      category: 'nonferrous',
      primaryVarietyId: 'cadmium',
      varietyIds: ['cadmium'],
      summary: '镍镉电池、颜料与碲化镉薄膜光伏原料，几乎全部伴生于铅锌矿闪锌矿中，随锌冶炼副产回收。',
      genesisTags: ['共伴生稀散', '沉积/层控型', '夕卡岩型'],
      standards: [
        { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '主依据（A.3.3.2）' },
        { code: 'DZ/T 0214-2020', title: '铜、铅、锌、银、镍、钼勘查规范', role: '伴生指标参考' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '闪锌矿（铅锌矿）高度亲和伴生稀散元素',
        gradeBrief: '铅锌矿伴生参考 Cd ≥ 0.01%（银矿 0.005%、铜/钨 0.001%）',
        gridBrief: '无独立网度，随铅锌矿控制并以组合样查定',
        scaleBrief: '大型 ≥ 3,000 吨（Cd 金属量）'
      },
      depositTypes: [
        {
          name: '铅锌矿床伴生镉（绝对主力来源）',
          importance: '占全球精镉供应 95% 以上',
          hostRock: 'MVT、SEDEX、夕卡岩与热液脉型铅锌矿床',
          features: 'Cd²⁺ 与 Zn²⁺ 地球化学行为极其相似，普遍置换进入闪锌矿晶格（Zn:Cd 比常为 200:1 至 500:1）；MVT 型碳酸盐岩铅锌矿中尤为富集。',
          examples: '湖南花垣、云南会泽、广东凡口、云南兰坪'
        },
        {
          name: '银多金属及铜矿伴生镉',
          importance: '次要回收来源',
          hostRock: '浅成—中温热液银铅锌与铜多金属矿床',
          features: '随含锌银/铜精矿进入冶炼流程，在湿法炼锌净化铜镉渣或烟尘中回收。',
          examples: '全国主要大中型锌铅银冶炼配套矿山'
        }
      ],
      genesis: {
        mechanism: '典型亲硫稀散元素，在各种类型硫化物矿床中几乎独占性地寄主于闪锌矿；同时因环保属性，镉也是勘查评价中必须重点关注的有害/回收双属性元素。',
        controls: '与富锌硫化矿体（特别是浅色低铁闪锌矿）分布高度吻合。',
        epoch: '随铅锌成矿期一致（元古代、古生代、燕山期、喜马拉雅期）',
        indicators: '闪锌矿富集带；同步须注意 Cd 属于重金属环境风险组分，尾矿与矿坑水需严控。'
      },
      oreMinerals: {
        primary: ['闪锌矿（主要载体）', '硫镉矿（罕见表面薄膜）'],
        associated: ['锌 (Zn)', '铅 (Pb)', '锗 (Ge)', '铟 (In)', '银 (Ag)']
      },
      indicators: {
        columns: ['主矿种规范来源', '伴生 Cd 综合评价参考指标', '富集与回收环节'],
        rows: [
          ['铅锌矿伴生（DZ/T 0214-2020 表 F.4）', '0.01%（100 g/t）', '富集于锌精矿，湿法炼锌铜镉渣回收'],
          ['银矿伴生（DZ/T 0214-2020 表 F.6）', '0.005%（50 g/t）', '随多金属冶炼烟尘/浸出液分离'],
          ['铜矿/钨矿伴生（0214/0201 附录）', '0.001%（10 g/t）', '副产综合回收与环保脱除']
        ],
        associatedNote: '镉既是可回收稀散资源，亦为环保受控元素，矿山开发须确保回收率并严防尾矿重金属淋溶外泄。',
        caveat: '无独立镉矿勘查间距与单独工业指标；规模与回收量均随主矿产铅锌同步评价。'
      },
      scale: {
        unit: '吨（Cd 金属量）',
        large: '≥ 3,000',
        medium: '500 ～ <3,000',
        small: '< 500',
        source: 'DZ/T 0400-2022',
        extra: '按伴生 Cd 金属总量核定规模。'
      },
      exploration: {
        mode: 'associated',
        basis: '无独立勘查网度；随铅锌/银矿（DZ/T 0214-2020）勘查工程控制',
        methods: '在基本/组合分析中同步测试 Cd，并纳入矿石选冶去向与环保浸出毒性评估。',
        carrierLinks: [
          { label: '锌矿地质档案', varietyId: 'zn', reason: '闪锌矿为精镉绝对主要来源' },
          { label: '铅矿地质档案', varietyId: 'pb', reason: '铅锌冶炼协同回收' }
        ],
        note: '实际精镉产量主要随全球电解锌冶炼开工率与副产回收率联动变化。'
      },
      distribution: {
        china: [
          { belt: '川滇黔—湘西—粤北锌镉带', provinces: '云南、湖南、广东、四川', types: '铅锌矿伴生镉', examples: '会泽、花垣、凡口、兰坪' },
          { belt: '西北与华北锌矿带', provinces: '内蒙古、青海、甘肃', types: 'SEDEX 伴生镉', examples: '东升庙、锡铁山、厂坝' }
        ],
        global: [
          { region: '全球大型锌冶炼集中区', countries: '韩国、日本、加拿大、墨西哥、哈萨克斯坦', notes: '与大型湿法炼锌基地分布高度一致' }
        ]
      }
    },

    tellurium: {
      id: 'tellurium',
      name: '碲（稀散伴生）',
      symbol: 'Te',
      category: 'nonferrous',
      primaryVarietyId: 'tellurium',
      varietyIds: ['tellurium'],
      summary: '碲化镉光伏薄膜与热电材料核心元素，全球 90% 源自铜冶炼阳极泥，我国另具罕见石棉大水沟独立碲矿。',
      genesisTags: ['共伴生稀散', '热液脉型'],
      standards: [
        { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '主依据（A.3.3.2）' },
        { code: 'DZ/T 0214-2020', title: '铜、铅、锌、银、镍、钼勘查规范', role: '铜镍伴生指标' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '铜/镍硫化物伴生（阳极泥主力）及独立热液碲矿',
        gradeBrief: '铜/铅锌伴生参考 0.001%；镍矿伴生 Te ≥ 2 g/t',
        gridBrief: '无通用独立网度，随铜/镍/金主矿产同步控制',
        scaleBrief: '大型 ≥ 500 吨（Te 金属量）'
      },
      depositTypes: [
        {
          name: '斑岩铜/铜镍硫化物伴生碲（全球绝对主力）',
          importance: '贡献全球 90% 以上精碲产量',
          hostRock: '中酸性斑岩体、基性—超基性硫化物矿床',
          features: '碲呈碲银矿、碲铋矿或类质同像赋存于黄铜矿/镍黄铁矿中，选入铜精矿并在电解精炼阳极泥中高度富集回收。',
          examples: '江西德兴、甘肃金川、云南铜矿带；国外：智利、美国斑岩铜矿'
        },
        {
          name: '独立热液脉状辉碲铋矿床（四川石棉式）',
          importance: '世界罕见的独立碲工业矿床',
          hostRock: '三叠系浅变质大理岩与板岩裂隙带',
          features: '以辉碲铋矿、自然碲富集形成独立矿脉，单脉品位可达百分数级，具极高地质科研与战略意义。',
          examples: '四川石棉大水沟独立碲矿'
        },
        {
          name: '石英脉型金—碲矿床伴生碲',
          importance: '重要贵金属伴生线索',
          hostRock: '中酸性岩体或火山岩热液石英脉',
          features: '常见碲金矿、针碲金银矿与自然金紧密共生。',
          examples: '山东胶东部分金矿、河南小秦岭；国外：美国克里普尔克里克'
        }
      ],
      genesis: {
        mechanism: '亲硫—半金属稀散元素，倾向与 Cu、Au、Ag、Bi 形成碲化物沉淀于中低温热液或岩浆硫化物晚期阶段；铜电解精炼时集中留存于不溶阳极泥中。',
        controls: '大型铜/铜镍硫化物成矿系统与电解精炼综合回收设施。',
        epoch: '燕山期（华东斑岩铜/四川石棉）、元古代（金川）',
        indicators: 'Te 与 Se、Bi、Au 高度正相关，在斑岩铜与石英脉金矿中常作找金指示元素。'
      },
      oreMinerals: {
        primary: ['黄铜矿（工业载体）', '辉碲铋矿', '碲银矿', '碲金矿'],
        associated: ['铜 (Cu)', '硒 (Se)', '金 (Au)', '银 (Ag)', '铋 (Bi)', '铂族 (PGE)']
      },
      indicators: {
        columns: ['主矿种规范来源', '伴生 Te 综合评价参考指标', '主要回收环节'],
        rows: [
          ['铜矿伴生（DZ/T 0214-2020 表 F.2）', '0.001%（10 g/t）', '铜电解阳极泥湿法提取'],
          ['铅锌矿伴生（DZ/T 0214-2020 表 F.4）', '0.001%（10 g/t）', '铅/锌精矿冶炼副产回收'],
          ['镍矿伴生（DZ/T 0214-2020 表 F.8）', '2 g/t（0.0002%）', '铜镍阳极泥中与 Se/PGE 同步回收']
        ],
        associatedNote: 'GB/T 25283-2023 A.3.3.2 指出：铜矿床、铜钼矿床及铜镍矿床是硒、碲的特征伴生体系。',
        caveat: '除罕见独立碲矿外，常规伴生碲无独立工程网度；实际资源价值取决于铜阳极泥综合回收工艺。'
      },
      scale: {
        unit: '吨（Te 金属量）',
        large: '≥ 500',
        medium: '100 ～ <500',
        small: '< 100',
        source: 'DZ/T 0400-2022',
        extra: '独立与伴生碲均按 Te 金属总量划分规模。'
      },
      exploration: {
        mode: 'associated',
        basis: '无独立 DZ/T 勘查间距；主要随铜、镍、金主矿产工程控制',
        methods: '采集组合分析样查定 Te 在精矿中的分配与阳极泥富集倍数；独立碲脉按贵金属小脉状方式坑钻加密控制。',
        carrierLinks: [
          { label: '铜矿地质档案', varietyId: 'cu', reason: '铜阳极泥贡献全球约 90% 精碲' },
          { label: '镍矿地质档案', varietyId: 'ni', reason: '铜镍硫化物特征伴生元素' },
          { label: '金矿地质档案', varietyId: 'au', reason: '石英脉金碲矿共生体系' }
        ],
        note: '精碲供应高度依赖全球电解铜产能与阳极泥处理率。'
      },
      distribution: {
        china: [
          { belt: '长江中下游与西北铜镍带', provinces: '江西、安徽、甘肃、云南', types: '铜/镍阳极泥伴生', examples: '德兴、金川' },
          { belt: '川西独立碲矿点', provinces: '四川石棉', types: '独立热液脉状碲矿', examples: '大水沟独立碲矿' }
        ],
        global: [
          { region: '美洲与欧洲铜冶炼带', countries: '智利、美国、加拿大、日本、俄罗斯', notes: '伴生于大型斑岩铜与铜镍冶炼集群' }
        ]
      }
    },

    titanium: {
      id: 'titanium',
      name: '钛矿',
      symbol: 'Ti',
      category: 'nonferrous',
      primaryVarietyId: 'titanium-sponge',
      varietyIds: ['titanium-sponge'],
      summary: '航空航天与钛白粉核心战略金属，我国资源总量全球居首但以攀西高钙镁原生钒钛磁铁矿为主。',
      genesisTags: ['岩浆型', '风化壳/砂矿型'],
      standards: [
        { code: 'DZ/T 0208-2020', title: '矿产地质勘查规范 金属砂矿类', role: '滨海/河谷砂矿主规范' },
        { code: '手册第一篇', title: '《新编矿山采矿设计手册》11.1.5 / 12.1.5 钛矿', role: '原生钛矿指标与经验' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '岩浆型钒钛磁铁矿（原生）、滨海钛铁/金红石砂矿',
        gradeBrief: '原生钛铁矿边界 TiO₂ 5%–6% / 工业 8%–10%；金红石 ≥2% / 3%–4%',
        gridBrief: '攀枝花 I–II 类 100 × 100–120 m；滨海砂矿 400–800 × 40–80 m',
        scaleBrief: '原生钛铁矿大型 ≥ 500 万吨（TiO₂）'
      },
      depositTypes: [
        {
          name: '岩浆晚期分异型钒钛磁铁矿（攀西式）',
          importance: '我国绝对主产类型（占全国钛资源 90% 以上）',
          hostRock: '辉长岩—橄辉岩层状基性超基性杂岩体',
          features: '钛铁矿与钛磁铁矿共生于岩体中下部，储量极其巨大，但钙镁杂质偏高，主要生产硫酸法钛白及部分高钛渣。',
          examples: '四川攀枝花、红格、白马、河北承德大庙'
        },
        {
          name: '滨海及河谷砂矿（钛铁矿/金红石砂矿）',
          importance: '全球海绵钛及氯化法钛白优选优质源',
          hostRock: '第四系滨海海成阶地、浅海砂层及冲洪积砂砾层',
          features: '品位相对高、杂质低、易重选磁电分离，常与锆英石、独居石共生。',
          examples: '海南万宁保定、南港、广东电白、云南武定；国外：澳洲、莫桑比克、南非'
        },
        {
          name: '原生金红石矿床（变质型）',
          importance: '高品位纯 TiO₂ 紧缺战略资源',
          hostRock: '榴辉岩、斜长角闪岩等高压变质岩',
          features: '以金红石为主（TiO₂ 含量理论 >95%），但细粒难选问题突出。',
          examples: '湖北枣阳大阜山、江苏东海、山西代县碾子沟'
        }
      ],
      genesis: {
        mechanism: '基性岩浆晚期结晶分异或贯入富集 Ti-Fe-V 氧化物；原生含钛岩石风化剥蚀后经强水动力（海浪/河流）分选富集高比重钛铁矿与金红石形成滨海/河谷砂矿。',
        controls: '攀西/燕山期基性层状杂岩体、高压变质带（榴辉岩）、热带亚热带风化母岩区与古/现代滨海砂堤。',
        epoch: '二叠纪（攀西）、中元古代（大庙）、第四纪（滨海砂矿）',
        indicators: '高强度重磁异常（原生）；滨海重砂黑砂层与放射性弱异常（独居石伴生）。'
      },
      oreMinerals: {
        primary: ['钛铁矿 (FeTiO₃)', '钛磁铁矿', '金红石 (TiO₂)', '锐钛矿'],
        associated: ['铁 (Fe)', '钒 (V₂O₅)', '锆英石', '独居石（稀土）', '石榴子石']
      },
      indicators: {
        columns: ['矿石/矿床类型', '边界品位', '最低工业品位', '最小可采 / 夹石剔除'],
        rows: [
          ['原生钛磁铁矿（TiO₂）', '5%–6%', '8%–10%', '可采 0.5–1 m / 剔除 0.5–1 m'],
          ['原生金红石（TiO₂）', '≥ 2%', '≥ 3%–4%', '可采 0.5–1 m / 剔除 0.5–1 m'],
          ['砂矿 钛铁矿（矿物量）', '≥ 10 kg/m³', '≥ 15 kg/m³', '可采 0.5–1 m / 剔除 0.5–1 m'],
          ['砂矿 金红石（矿物量）', '≥ 1 kg/m³', '≥ 2 kg/m³', '河谷冲洪积沿用手册参考']
        ],
        associatedNote: '伴生指标（铁矿中）：DZ/T 0200-2020 表 F.5 规定钒钛磁铁矿伴生可回收粒状钛铁矿 TiO₂ 综合评价参考值为 3%–5%。',
        caveat: STANDARD_CAVEAT + ' 原生矿指标引自手册 11.1.5 表 1-11-27；滨海砂矿详见 DZ/T 0208-2020 附录 G。'
      },
      scale: {
        unit: '万吨（TiO₂ 或矿物量）',
        large: '原生钛铁 ≥500 / 金红石 ≥20',
        medium: '原生钛铁 50–<500 / 金红石 5–<20',
        small: '原生钛铁 <50 / 金红石 <5',
        source: 'DZ/T 0400-2022',
        extra: '砂矿大型下限：钛铁矿砂矿 ≥100 万吨矿物，金红石砂矿 ≥10 万吨矿物。'
      },
      exploration: {
        mode: 'independent',
        basis: '手册 12.1.5.2 我国典型钛矿探采总结工程间距（尚无统一原生钛矿 DZ/T 规范）',
        methods: '原生矿采用钻探配合磁法；滨海与河谷砂矿采用冲击/套管砂钻垂直矿体长轴布线控制，严防重矿物下沉失真。',
        types: [
          {
            type: '攀枝花原生', level: 'I–II 类',
            features: '巨厚多层状岩浆晚期分异型钒钛磁铁矿，规模大、稳定性强。',
            strike: '100 m', dip: '100–120 m', strikeNum: 100, dipNum: 110,
            examples: '四川攀枝花钒钛磁铁矿（B/C 级参考）'
          },
          {
            type: '大阜山金红石', level: 'II 类参考',
            features: '变质型原生金红石矿体，按走向倾向较密网度控制。',
            strike: '200 m', dip: '140 m', strikeNum: 200, dipNum: 140,
            examples: '湖北枣阳大阜山金红石矿（C 级参考）'
          },
          {
            type: '滨海钛铁砂矿', level: '砂矿参考',
            features: '长条状顺海岸带展布，垂直海岸线方向变化快、沿海岸变化慢。',
            strike: '400–800 m', dip: '40–80 m', strikeNum: 600, dipNum: 60,
            examples: '海南万宁保定、南港滨海砂矿（C 级参考）'
          }
        ],
        note: '大庙贯入式钒钛磁铁矿（复杂 IV 类）实测勘探网度更密，钻探仅约 50 × 30–60 m（表 1-12-4）。'
      },
      distribution: {
        china: [
          { belt: '攀西钒钛磁铁矿带', provinces: '四川攀枝花—西昌', types: '岩浆晚期分异型', examples: '攀枝花、红格、白马' },
          { belt: '华北燕山带', provinces: '河北承德、山西', types: '岩浆贯入型、原生金红石', examples: '大庙、代县碾子沟' },
          { belt: '华南滨海砂矿带', provinces: '海南、广东、广西', types: '滨海阶地/浅水砂矿', examples: '万宁保定、南港、电白' }
        ],
        global: [
          { region: '澳洲与非洲滨海砂矿', countries: '澳大利亚、莫桑比克、南非、马达加斯加', notes: '全球高品位金红石与氯化法钛铁砂矿核心出口国' },
          { region: '北美与北欧硬岩', countries: '加拿大、挪威', notes: '高品位钛铁矿—赤铁矿岩体，生产高钛渣供给海绵钛厂' }
        ]
      }
    },

    /* ------------------------------------------------------------ 贵金属 */
    gold: {
      id: 'gold',
      name: '岩金 / 砂金矿',
      symbol: 'Au',
      category: 'precious',
      primaryVarietyId: 'au',
      varietyIds: ['au'],
      summary: '货币与避险贵金属，我国以蚀变岩型（焦家式）和石英脉型（玲珑式）岩金为主，金品位极低且变化剧烈。',
      genesisTags: ['热液脉型', '沉积/层控型', '风化壳/砂矿型'],
      standards: [
        { code: 'DZ/T 0205-2020', title: '矿产地质勘查规范 岩金', role: '主执行规范' },
        { code: 'DZ/T 0208-2020', title: '矿产地质勘查规范 金属砂矿类', role: '砂金规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '蚀变岩型、石英脉型、卡林型（微细浸染）',
        gradeBrief: '原生边界 0.8–1.0 g/t / 工业 1.6–3.5 g/t；氧化矿 0.5 / 1.0 g/t',
        gridBrief: 'II 类 40–80 × 40–80 m',
        scaleBrief: '大型 ≥ 20 吨（岩金 Au 金属量）'
      },
      depositTypes: [
        {
          name: '构造蚀变岩型岩金（焦家式）',
          importance: '我国目前最大储量支柱类型',
          hostRock: '区域主干断裂下盘碎裂蚀变花岗岩与绢英岩',
          features: '矿体厚大、品位相对较均匀（2–5 g/t），走向延展可达数千米、延深超千米，适宜大规模坑采。',
          examples: '山东莱州焦家、三山岛、新城、纱岭金矿'
        },
        {
          name: '含金石英脉型岩金（玲珑式）',
          importance: '我国分布最广的高品位传统类型',
          hostRock: '次级张性裂隙发育的花岗岩或变质岩',
          features: '单脉窄但品位高（常 5–15 g/t），常有明金与特高品位；矿体形态变化大，多需坑探结合加密钻探控制。',
          examples: '山东招远玲珑、河南小秦岭文峪、河北金厂峪'
        },
        {
          name: '微细浸染型岩金（卡林型）',
          importance: '西南黔桂滇巨量低品位难选矿源',
          hostRock: '三叠系—泥盆系不纯碳酸盐岩与细碎屑岩',
          features: '金呈亚显微不可见状态赋存于含砷黄铁矿、毒砂中，多为难处理原生矿，氧化带适宜堆浸。',
          examples: '贵州烂泥沟/紫木凼、陕西八卦庙、甘肃阳山；国外：美国内华达'
        },
        {
          name: '斑岩/浅成低温热液与砂金矿',
          importance: '重要共伴生与次生类型',
          hostRock: '火山—次火山机构、河漫滩/阶地松散砂砾层',
          features: '高硫化型紫金山金铜矿为国内经典；砂金多分布于黑龙江、新疆、川甘河谷。',
          examples: '福建上杭紫金山、新疆阿希、黑龙江漠河砂金'
        }
      ],
      genesis: {
        mechanism: '造山带变质/岩浆—大气降水混合含金热液沿深大断裂减压沸腾、交代黄铁矿化沉淀金（蚀变岩/石英脉）；沉积盆地低温含硫热液交代不纯灰岩形成卡林型金矿。',
        controls: '克拉通活化边缘深大断裂及次级裂隙网、钾化/绢英岩化/黄铁矿化蚀变中心、不纯碳酸盐岩盖层。',
        epoch: '燕山期（胶东/小秦岭/紫金山）、印支期（滇黔桂卡林型）、海西期（新疆）',
        indicators: '地表褐铁矿铁帽与多金属硫化物氧化孔洞、强黄铁绢英岩化/硅化带、Au-As-Sb-Hg-Ag 化探异常。'
      },
      oreMinerals: {
        primary: ['自然金', '银金矿', '含金黄铁矿', '毒砂', '碲金矿'],
        associated: ['银 (Ag)', '铜 (Cu)', '铅/锌', '锑 (Sb)', '钨 (WO₃)', '硫 (S)']
      },
      indicators: {
        columns: ['矿石类型 / 开采方式', '边界品位 Au', '最低工业品位 Au', '最小可采 / 夹石剔除'],
        rows: [
          ['原生岩金（坑采）', '0.8–1.0 g/t', '2.2–3.5 g/t', '可采 0.8–1.5 m / 剔除 2.0–4.0 m'],
          ['原生岩金（露采）', '0.8–1.0 g/t', '1.6–2.8 g/t', '陡倾斜取下限、缓倾斜取上限'],
          ['氧化岩金矿石', '0.5 g/t', '1.0 g/t', '最小无矿段剔除 10–30 m'],
          ['砂金矿（混合开采）', '0.3–0.5 g/m³', '0.6–1.0 g/m³', '可采 1.0 m / 剔除 1.0 m'],
          ['砂金矿（分别开采）', '1.0 g/m³', '3.0 g/m³', '引自 DZ/T 0208-2020 表 G.3']
        ],
        associatedNote: '岩金伴生综合评价参考（DZ/T 0205-2020 表 G.2）：Ag 2 g/t、Cu 0.1%、Pb/Zn 0.2%、WO₃ 0.05%、Sb 0.3%、Mo 0.01%、Co 0.01%、S 2%、As 0.2%。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0205-2020 表 G.1–G.2 与 DZ/T 0208-2020 表 G.3。'
      },
      scale: {
        unit: '吨（Au 金属量）',
        large: '≥ 20（岩金）/ ≥ 8（砂金）',
        medium: '5 ～ <20（岩金）/ 2 ～ <8（砂金）',
        small: '< 5（岩金）/ < 2（砂金）',
        source: 'DZ/T 0400-2022',
        extra: '矿床金属量 ≥100 吨常在行业中称为特大型/世界级金矿。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0205-2020 附录 F 表 F.1 岩金矿控制资源量勘查工程间距',
        methods: '钻探（深部蚀变带）与坑探（狭窄高品位脉体沿脉+穿脉验证）相结合；高度重视粗粒/巨粒金加工缩分与特高品位处理。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大，大板状/似层状蚀变岩体，厚度稳定，构造破坏小。',
            strike: '80–160 m', dip: '80–160 m', strikeNum: 120, dipNum: 120,
            examples: '山东焦家 1 号矿体、新城金矿、陕西双王'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模中等，脉体、透镜体或矿柱，厚度较稳定、品位较均匀。',
            strike: '40–80 m', dip: '40–80 m', strikeNum: 60, dipNum: 60,
            examples: '河北金厂峪 II-5 脉群、河南文峪金矿'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模小、形态极不规则，厚度不稳定，有用组分分布极不均匀。',
            strike: '20–40 m', dip: '20–40 m', strikeNum: 30, dipNum: 30,
            examples: '山东九曲 4 号脉、广西古袍志隆 1 号脉'
          }
        ],
        note: '表 F.1 规定探明资源量网度可缩小至控制网度的 1/2；推断资源量可放大至 2 倍（实际常视地质复杂度微调）。'
      },
      distribution: {
        china: [
          { belt: '胶东世界级金矿集区', provinces: '山东烟台—莱州—招远', types: '蚀变岩型、石英脉型', examples: '焦家、三山岛、纱岭、玲珑' },
          { belt: '小秦岭—熊耳山金矿带', provinces: '河南、陕西', types: '石英脉型、蚀变岩型', examples: '文峪、杨砦峪、潼关、八卦庙' },
          { belt: '滇黔桂“金三角”', provinces: '贵州、云南、广西', types: '卡林型（微细浸染）', examples: '烂泥沟、紫木凼、水银洞' },
          { belt: '甘川陕与西天山', provinces: '甘肃、四川、新疆、福建', types: '微细浸染、浅成低温热液', examples: '阳山、紫金山、阿希' }
        ],
        global: [
          { region: '南非威特沃特斯兰德与西非', countries: '南非、加纳、马里', notes: '古老砾岩型及绿岩带造山金矿' },
          { region: '西澳与北美内华达', countries: '澳大利亚、美国、加拿大', notes: '卡尔古利、卡林趋势线超大型露天金矿' }
        ]
      }
    },

    silver: {
      id: 'silver',
      name: '银矿',
      symbol: 'Ag',
      category: 'precious',
      primaryVarietyId: 'ag',
      varietyIds: ['ag'],
      summary: '工业（光伏浆料/电子）与投资双属性贵金属，全球约七成作为铅锌、铜、金矿伴生副产回收。',
      genesisTags: ['热液脉型', '共伴生稀散', '夕卡岩型'],
      standards: [
        { code: 'DZ/T 0214-2020', title: '矿产地质勘查规范 铜、铅、锌、银、镍、钼', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '浅成—中温热液银铅锌脉型、火山岩/伴生银',
        gradeBrief: '独立银矿边界 40–50 g/t / 工业 80–100 g/t',
        gridBrief: 'II 类 60–80 × 40–50 m',
        scaleBrief: '大型 ≥ 1,000 吨（Ag 金属量）'
      },
      depositTypes: [
        {
          name: '中低温热液脉型独立银及银铅锌矿',
          importance: '我国独立银矿主产类型',
          hostRock: '中生代火山岩、浅变质岩及断裂破碎带',
          features: '矿体呈脉状、板状或网脉带，银以辉银矿、自然银、深红银矿存在；常与方铅矿、闪锌矿、锰矿物密切共生。',
          examples: '河南桐柏破山/银洞坡、内蒙古额仁陶勒盖、内蒙古双尖子山、江西冷水坑'
        },
        {
          name: '铅锌、铜、金矿床伴生银矿',
          importance: '全球与我国精银绝对主体供给源',
          hostRock: 'SEDEX/MVT/夕卡岩/斑岩硫化物矿床',
          features: '银品位一般 10–120 g/t，虽不独立建矿但规模巨大，在铅/铜冶炼阳极泥中高效回收。',
          examples: '广东凡口、湖南水口山、江西德兴、西藏甲玛'
        }
      ],
      genesis: {
        mechanism: '与中酸性浅成岩浆或火山热液活动密切相关，Ag⁺ 以硫氢络合物搬运至断裂减压沸腾带，随温度降低与 Pb、Zn、Cu、Mn 硫化物或石英—碳酸盐脉共沉析出。',
        controls: '火山盆地边缘环状/放射状断裂、背斜轴部裂隙与富有机质碎屑岩夹层。',
        epoch: '燕山期（大兴安岭/华南/桐柏）、印支期、前寒武纪变质岩层控区',
        indicators: '地表黑色氧化锰帽（锰银帽）、硅化/绢云母化/碳酸盐化蚀变、Ag-Pb-Zn-Mn-Sb 化探异常。'
      },
      oreMinerals: {
        primary: ['辉银矿', '自然银', '深红银矿', '黝铜矿（含银）', '方铅矿（载体）'],
        associated: ['铅 (Pb)', '锌 (Zn)', '金 (Au)', '铜 (Cu)', '锰 (Mn)', '镉/锡/锑']
      },
      indicators: {
        columns: ['项目', '一般工业指标', '备注'],
        rows: [
          ['边界品位（Ag）', '40–50 g/t', '独立银矿指标'],
          ['最低工业品位（Ag）', '80–100 g/t', '矿床平均通常更高'],
          ['最小可采厚度', '0.8–1.0 m', '陡倾斜取下限'],
          ['最小夹石剔除厚度', '2–4 m', '—'],
          ['铜/铅锌矿伴生银', '1.0 / 2.0 g/t', 'DZ/T 0214-2020 表 F.2 / F.4']
        ],
        associatedNote: '银矿伴生综合评价参考（DZ/T 0214-2020 表 F.6）：Au 0.1 g/t、Pb/Zn 0.2%、Cu 0.1%、S 2.0%、Cd 0.005%、Mn 4.0%。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0214-2020 表 F.5–F.6。'
      },
      scale: {
        unit: '吨（Ag 金属量）',
        large: '≥ 1,000',
        medium: '200 ～ <1,000',
        small: '< 200',
        source: 'DZ/T 0400-2022',
        extra: '独立与伴生银储量规模均按 Ag 金属总量划分。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0214-2020 表 A.5 银矿参考基本勘查工程间距（控制资源量）',
        methods: '钻探配合坑探验证（脉状富银矿体品位变化大，易出现局部高品位富矿包）。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大，似层状或大脉状，连续性和稳定性较高。',
            strike: '100–120 m', dip: '80–100 m', strikeNum: 110, dipNum: 90,
            examples: '河南银洞坡、江西冷水坑（部分厚大矿段）'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，脉状/透镜体群，产状与品位变化中等。',
            strike: '60–80 m', dip: '40–50 m', strikeNum: 70, dipNum: 45,
            examples: '内蒙古额仁陶勒盖、双尖子山银铅锌矿'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模小、薄脉分枝复合频繁，品位变化剧烈。',
            strike: '40–50 m', dip: '40–50 m', strikeNum: 45, dipNum: 45,
            examples: '小型热液脉型独立银矿'
          }
        ],
        note: '以铅锌为主伴生银的矿床按铅锌网度控制，以金为主伴生银的按岩金网度控制。'
      },
      distribution: {
        china: [
          { belt: '大兴安岭南段银铅锌带', provinces: '内蒙古', types: '热液脉型、斑岩型', examples: '双尖子山、拜仁达坝、额仁陶勒盖' },
          { belt: '秦岭—大别—桐柏银矿带', provinces: '河南、陕西、湖北', types: '变质热液型、脉型', examples: '破山、银洞坡、银洞沟' },
          { belt: '赣东北—滇川伴生银产区', provinces: '江西、云南、四川、广东', types: '斑岩/层控伴生银', examples: '冷水坑、德兴、会泽、凡口' }
        ],
        global: [
          { region: '美洲银矿带', countries: '墨西哥、秘鲁、智利、波兰', notes: '墨西哥弗雷斯尼洛与秘鲁多金属矿带为全球白银供应核心' }
        ]
      }
    },

    /* ------------------------------------------------------------ 稀有与新能源 */
    lithium: {
      id: 'lithium',
      name: '锂矿（伟晶岩 / 盐湖卤水）',
      symbol: 'Li₂O',
      category: 'rare',
      primaryVarietyId: 'lithium-carbonate',
      varietyIds: ['lithium-carbonate', 'lithium-hydroxide'],
      summary: '动力电池与储能核心能源金属，由花岗伟晶岩硬岩锂、云母花岗岩型与现代盐湖卤水锂三大体系构成。',
      genesisTags: ['伟晶岩/盐湖型'],
      standards: [
        { code: 'DZ/T 0203-2020', title: '矿产地质勘查规范 稀有金属类', role: '硬岩锂主规范' },
        { code: 'DZ/T 0212.2-2020', title: '盐类 第2部分：现代盐湖盐类', role: '盐湖卤水锂主规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '花岗伟晶岩型（锂辉石）、盐湖卤水型、锂云母型',
        gradeBrief: '伟晶岩 Li₂O 0.4%–0.6% / 0.8%–1.1%；盐湖 LiCl 150 / 300 mg/L',
        gridBrief: '硬岩 II 类 80–160 × 60–80 m；盐湖 I 类 4 × (2–4) km',
        scaleBrief: '矿物锂 ≥10 万吨 Li₂O；盐湖 ≥50 万吨 LiCl'
      },
      depositTypes: [
        {
          name: '花岗伟晶岩型锂辉石矿床',
          importance: '高品位电池级碳酸锂/氢氧化锂主力硬岩源',
          hostRock: '高分异花岗岩外接触带变质岩中的伟晶岩脉群',
          features: '锂辉石粒径粗大、品位高（Li₂O 多 1.0%–1.6%），常伴生铍（绿柱石）、钽、铌、锡、铯；适于生产高镍三元用氢氧化锂。',
          examples: '四川甲基卡、川西可尔因、新疆柯鲁木特/阿尔泰；国外：澳洲格林布什'
        },
        {
          name: '现代盐湖卤水型锂矿',
          importance: '低成本碳酸锂资源支柱（全球储量半数以上）',
          hostRock: '青藏高原及南美安第斯干旱封闭盆地第四系卤水层',
          features: '镁锂比（Mg/Li）直接决定提锂成本：碳酸盐型低镁锂比易于沉淀，高镁锂比硫酸盐型需吸附/膜分离提锂。',
          examples: '青海察尔汗、东/西台吉乃尔、西藏扎布耶（碳酸盐型）；国外：智利阿塔卡马'
        },
        {
          name: '碱性长石花岗岩型（锂云母）',
          importance: '我国赣西特色低品位规模化硬岩矿',
          hostRock: '燕山期钠长石化/锂云母化花岗岩体顶部',
          features: '矿体规模极大、稳定性强但 Li₂O 品位偏低（0.3%–0.8%），常共生钽铌、铷、铯及长石陶瓷原料。',
          examples: '江西宜春（414 矿床）、宜丰—奉新锂瓷石矿集区'
        }
      ],
      genesis: {
        mechanism: '高演化过铝质花岗岩岩浆极端结晶分异形成富 Li-Be-Nb-Ta 伟晶岩脉与钠长石锂云母花岗岩；新生代造山抬升背景下富锂火山岩风化及深部热泉补给干旱内陆封闭湖盆，蒸发浓缩形成盐湖锂卤水。',
        controls: '花岗岩穹窿周边韧脆性裂隙网（硬岩）；干旱封闭构造断陷湖盆与深部含锂热水补给（盐湖）。',
        epoch: '印支—燕山期（川西/江西/新疆）、第四纪（青藏高原现代盐湖）',
        indicators: '粗晶锂辉石/紫色锂云母、伟晶岩结构分带（钠长石—叶钠长石带）；盐湖晶间卤水高 Li-B-K 异常。'
      },
      oreMinerals: {
        primary: ['锂辉石 (LiAlSi₂O₆)', '锂云母', '透锂长石', '卤水 Li⁺（LiCl 计）'],
        associated: ['钽/铌 (Ta₂O₅/Nb₂O₅)', '铍 (BeO)', '铷/铯 (Rb₂O/Cs₂O)', '钾 (KCl)', '硼 (B₂O₃)', '镁 (MgCl₂)']
      },
      indicators: {
        columns: ['矿床类型', '边界品位', '最低工业品位', '最小可采 / 夹石剔除'],
        rows: [
          ['花岗伟晶岩型（机选 Li₂O）', '0.4%–0.6%', '0.8%–1.1%', '可采 1 m / 剔除 2 m'],
          ['花岗伟晶岩型（手选锂辉石）', '—', '5.0%–8.0%（粒径>3 cm）', '—'],
          ['碱性长石花岗岩型（Li₂O）', '0.5%–0.7%', '0.9%–1.2%', '可采 1–2 m / 剔除 4 m'],
          ['现代盐湖卤水（LiCl）', '150 mg/L', '300 mg/L', '卤水不规定最小可采厚度'],
          ['盐湖固体锂矿（Li₂O）', '0.06%', '0.2%', '可采 0.5 m / 剔除 0.5 m']
        ],
        associatedNote: '伴生指标：DZ/T 0212.2-2020 表 G.2 中卤水伴生 LiCl 综合评价参考值为 150 mg/L，常伴生 KCl 0.2%、B₂O₃ 400 mg/L。',
        caveat: STANDARD_CAVEAT + ' 硬岩摘自 DZ/T 0203-2020 表 F.2；盐湖摘自 DZ/T 0212.2-2020 表 G.1。'
      },
      scale: {
        unit: '万吨',
        large: '硬岩 ≥10 Li₂O / 盐湖 ≥50 LiCl',
        medium: '硬岩 1–<10 / 盐湖 10–<50',
        small: '硬岩 <1 Li₂O / 盐湖 <10 LiCl',
        source: 'DZ/T 0400-2022',
        extra: '注：1 吨 LiCl ≈ 0.353 吨 Li₂O ≈ 0.871 吨碳酸锂当量（LCE，理论化学换算）。'
      },
      exploration: {
        mode: 'independent',
        basis: '硬岩：DZ/T 0203-2020 表 A.4；盐湖卤水：DZ/T 0212.2-2020 附录 B（控制资源量）',
        methods: '硬岩以岩心钻探为主，复杂伟晶岩脉配合坑探；盐湖卤水以水文地质钻孔+抽水试验测给水度为主，丰/枯水期同步采样。',
        types: [
          {
            type: '硬岩 I 类', level: '简单型',
            features: '规模巨大、形态规整的蚀变花岗岩型或厚大主伟晶岩脉。',
            strike: '160–200 m', dip: '120–160 m', strikeNum: 180, dipNum: 140,
            examples: '江西宜春 414 碱性长石花岗岩型锂矿'
          },
          {
            type: '硬岩 II 类', level: '中等型',
            features: '大中型伟晶岩脉，形态厚度变化中等，分带明显。',
            strike: '80–160 m', dip: '60–80 m', strikeNum: 120, dipNum: 70,
            examples: '四川甲基卡部分主脉、新疆柯鲁木特 112 脉'
          },
          {
            type: '硬岩 III 类', level: '复杂型',
            features: '规模小、产状陡变、分枝复合剧烈的细伟晶岩脉群。',
            strike: '40–80 m', dip: '30–40 m', strikeNum: 60, dipNum: 35,
            examples: '新疆群库尔 2 号脉、复杂花岗伟晶岩脉'
          },
          {
            type: '盐湖卤水 I 类', level: '千米网度',
            features: '大型现代盐湖晶间/承压卤水层（II 类 2–4×1–2 km；III 类 1–2×0.5–1 km）。',
            strike: '4 km', dip: '2–4 km', strikeNum: 4000, dipNum: 3000,
            examples: '青海东/西台吉乃尔、察尔汗盐湖（DZ/T 0212.2）'
          }
        ],
        note: '现代盐湖卤水勘查线宜垂直湖盆长轴或平行地下水径流方向布设，边缘补给区适当加密。'
      },
      distribution: {
        china: [
          { belt: '青藏高原盐湖锂矿区', provinces: '青海海西、西藏那曲/阿里', types: '现代盐湖卤水型', examples: '察尔汗、台吉乃尔、扎布耶、拉果错' },
          { belt: '川西—松潘甘孜伟晶岩带', provinces: '四川甘孜/阿坝', types: '花岗伟晶岩型锂辉石', examples: '甲基卡、可尔因、业隆沟' },
          { belt: '赣西宜春与新疆阿尔泰', provinces: '江西宜春、新疆', types: '锂云母花岗岩、伟晶岩', examples: '宜春 414、宜丰、柯鲁木特' }
        ],
        global: [
          { region: '南美“锂三角”', countries: '智利、阿根廷、玻利维亚', notes: '阿塔卡马等超高品位低镁锂比盐湖卤水基地' },
          { region: '西澳硬岩锂辉石带', countries: '澳大利亚', notes: '格林布什、皮尔冈古拉等全球主力锂精矿出口矿山' },
          { region: '非洲津巴布韦与马里', countries: '津巴布韦、马里、刚果（金）', notes: '近年新建大型伟晶岩锂辉石矿项目集中区' }
        ]
      }
    },

    silica: {
      id: 'silica',
      name: '硅质原料（脉石英 / 石英岩）',
      symbol: 'SiO₂',
      category: 'rare',
      primaryVarietyId: 'industrial-silicon',
      varietyIds: ['industrial-silicon', 'silicon-metal', 'polysilicon', 'ferrosilicon'],
      summary: '工业硅、多晶硅与硅铁合金的共同上游原料；金属硅与光伏多晶硅对原矿 SiO₂ 纯度与 Fe/Al/P 杂质极为严苛。',
      genesisTags: ['热液脉型', '沉积/层控型'],
      standards: [
        { code: 'DZ/T 0207-2020', title: '矿产地质勘查规范 硅质原料类', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '热液脉石英、沉积变质石英岩、石英砂岩',
        gradeBrief: '结晶硅用 SiO₂≥98%；硅铁用特/I/II 级 ≥99%/98%/97%',
        gridBrief: '岩类 II 类 100–200 × 100–200 m',
        scaleBrief: '冶金石英岩 ≥2,000 万吨；脉石英 ≥500 万吨'
      },
      depositTypes: [
        {
          name: '热液脉石英矿床',
          importance: '高纯石英、工业硅与多晶硅优选高纯源',
          hostRock: '变质岩或花岗岩断裂裂隙带',
          features: 'SiO₂ 含量普遍 >98.5%–99.5%，Al₂O₃、Fe₂O₃、P、B 等杂质极低；矿体多呈陡倾斜脉状，单脉规模多为中小型。',
          examples: '江苏东海、湖北蕲春、安徽凤阳、新疆哈密/阿克陶'
        },
        {
          name: '沉积变质石英岩矿床',
          importance: '冶金工业硅与硅铁合金大宗主供源',
          hostRock: '元古代—古生代区域变质石英岩层',
          features: '层厚稳定、储量巨大、适于露天规模化开采；粒状变晶结构致密，耐火度与抗爆裂性优异，适合矿热炉冶炼。',
          examples: '内蒙古乌海/巴彦淖尔、云南保山、甘肃瓜州、宁夏石嘴山'
        },
        {
          name: '沉积石英砂岩与粉石英/天然石英砂',
          importance: '玻璃、铸造与辅助硅质原料',
          hostRock: '海相/陆相成熟度高的石英砂岩及松散砂层',
          features: '颗粒分选圆度好，易碎易洗选提纯，但冶金炉料对块度（20–250 mm）有刚性要求，故硬质块矿更受青睐。',
          examples: '四川沐川、湖南沅陵、河北沙河、海南文昌'
        }
      ],
      genesis: {
        mechanism: '硅质岩浆热液充填断裂形成高纯脉石英；古海岸/滨浅海高成熟度石英砂经埋藏压实和区域变质重结晶形成巨厚石英岩与石英砂岩。',
        controls: '深大断裂张裂带（脉石英）、古陆边缘稳定滨浅海石英砂岩沉积相（石英岩）。',
        epoch: '古—中元古代（石英岩主期）、燕山期及多期造山热液期（脉石英）',
        indicators: '白色突兀高耸山脊正地形、地表大量乳白石英转石、低铁铝纯白块状结晶外观。'
      },
      oreMinerals: {
        primary: ['α-石英 (SiO₂)', '玉髓/燧石（局部杂质）'],
        associated: ['白云母', '长石', '赤铁矿/褐铁矿（有害杂质）', '金红石（高纯石英关注）']
      },
      indicators: {
        columns: ['冶金硅质原料用途 / 品级', 'SiO₂', 'Al₂O₃', 'Fe₂O₃', 'CaO / P₂O₅'],
        rows: [
          ['结晶硅（工业硅原料）', '≥ 98%', '≤ 0.5%', '≤ 0.5%', 'CaO≤0.5%，P₂O₅≤0.03%'],
          ['铁合金（硅铁用）特级', '≥ 99%', '≤ 0.3%', '≤ 0.15%', 'CaO≤0.2%，P₂O₅≤0.02%'],
          ['铁合金（硅铁用）I 级', '≥ 98%', '≤ 0.5%', '—', 'CaO≤0.3%，P₂O₅≤0.02%'],
          ['铁合金（硅铁用）II 级', '≥ 97%', '≤ 1.0%', '—', 'CaO≤0.5%，P₂O₅≤0.03%'],
          ['熔剂用 / 硅铝用', '≥90% / ≥98.5%', '≤5% / ≤0.5%', '≤3% / —', '熔剂 CaO≤3.0%'],
          ['石英玻璃用（参考）', '≥ 99.95%', '极微量', '极微量', '—']
        ],
        associatedNote: '冶金块矿粒度一般要求 20–250 mm（<20 mm 占比 ≤10%）；开采技术条件一般要求可采厚 2 m、夹石剔除 1–2 m、剥采比 ≤5:1。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0207-2020 附录 E 表 E.5 与 E.3.2。'
      },
      scale: {
        unit: '万吨（矿石量）',
        large: '冶金石英岩 ≥2,000 / 脉石英 ≥500',
        medium: '石英岩 200–<2,000 / 脉石英 100–<500',
        small: '石英岩 <200 / 脉石英 <100',
        source: 'DZ/T 0400-2022',
        extra: '冶金用砂岩大型下限亦为 2,000 万吨。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0207-2020 附录 A 表 A.2 探求控制资源量参考勘查工程间距',
        methods: '地表地质填图与探槽/剥土追索纯硅带，配合钻探控制隐伏厚度与铁铝杂质深部变化；重视热爆裂性工艺测试。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大、厚层状石英岩/砂岩连续稳定，化学组分均匀。',
            strike: '200–300 m', dip: '200–300 m', strikeNum: 250, dipNum: 250,
            examples: '大型稳定沉积变质石英岩矿床'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '层状或大脉状，厚度与杂质含量中等变化，少量夹层。',
            strike: '100–200 m', dip: '100–200 m', strikeNum: 150, dipNum: 150,
            examples: '中型石英岩与规整大脉石英矿床'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '陡倾斜细脉或透镜体，分枝复合与风化铁染显著。',
            strike: '50–75 m', dip: '50–75 m', strikeNum: 62, dipNum: 62,
            examples: '复杂脉石英矿脉群'
          }
        ],
        note: '表 A.2 中砂类矿床对应间距为 I 类 200–300 m、II 类 100–150 m、III 类 50–75 m。'
      },
      distribution: {
        china: [
          { belt: '西北硅工业原料集聚区', provinces: '新疆、内蒙古、宁夏、甘肃', types: '石英岩、脉石英', examples: '新疆工业硅与多晶硅集群、内蒙古硅铁/工业硅集群' },
          { belt: '西南水电工业硅硅石带', provinces: '云南、四川', types: '脉石英、石英岩', examples: '保山、德宏、凉山' },
          { belt: '苏皖鄂高纯脉石英带', provinces: '江苏东海、安徽凤阳、湖北', types: '热液脉石英', examples: '东海、蕲春、凤阳' }
        ],
        global: [
          { region: '挪威、巴西与美国', countries: '挪威、巴西、美国', notes: '斯普鲁斯派恩（美）为全球高纯石英砂标杆；挪威/巴西为硅铁与工业硅重要原料国' }
        ]
      }
    },

    tungsten: {
      id: 'tungsten',
      name: '钨矿',
      symbol: 'WO₃',
      category: 'rare',
      primaryVarietyId: 'tungsten-conc',
      varietyIds: ['tungsten-conc', 'apt'],
      summary: '硬质合金与高端刀具核心战略金属，我国拥有全球最优势的南岭石英脉型黑钨矿与夕卡岩型白钨矿。',
      genesisTags: ['热液脉型', '夕卡岩型'],
      standards: [
        { code: 'DZ/T 0201-2020', title: '矿产地质勘查规范 钨、锡、汞、锑', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '夕卡岩型白钨矿、石英脉型黑钨矿（五层楼）',
        gradeBrief: '坑采边界 WO₃ 0.08%–0.10% / 工业 0.12%–0.20%',
        gridBrief: 'II 类 80–100 × 60–100 m',
        scaleBrief: '大型 ≥ 5 万吨（WO₃）'
      },
      depositTypes: [
        {
          name: '夕卡岩型白钨矿床',
          importance: '我国目前储量占比最大的主类型',
          hostRock: '中酸性花岗岩与碳酸盐岩接触带及外接触带',
          features: '矿体呈似层状、透镜状，走向可达 1–2 km、厚数米至百余米，WO₃ 多为 0.2%–2.5%，常伴生 Mo、Bi、Cu、Sn、Be、萤石。',
          examples: '江西朱溪（世界级）、江西香炉山、湖南柿竹园、湖南瑶岗仙'
        },
        {
          name: '石英脉型黑钨矿床（经典“五层楼”模式）',
          importance: '易选高质量黑钨精矿传统支柱',
          hostRock: '隐伏花岗岩体顶部外接触带浅变质砂板岩',
          features: '陡倾斜平行石英大脉带向下逐渐尖灭并汇入岩体；垂向具清晰“细脉带—大脉带—尖灭带”五层楼分带，常伴生锡、铋、钼。',
          examples: '江西大余西华山、盘古山、漂塘、荡坪'
        },
        {
          name: '蚀变花岗岩与云英岩细脉浸染型',
          importance: '低品位超大型露/坑采新资源',
          hostRock: '燕山期似斑状黑云母花岗岩顶部凹陷带',
          features: '形态厚大呈层状/似层状，平均品位约 0.18%，伴生铜、钼。',
          examples: '江西石雷、广东莲花山、湖南大溶溪'
        }
      ],
      genesis: {
        mechanism: '高分异富 F、Cl 花岗岩岩浆晚期气成—热液流体沿岩体顶部张裂隙沉淀黑钨矿石英脉，或与碳酸盐岩发生接触交代作用沉淀白钨矿（CaWO₄）。',
        controls: '燕山期复式花岗岩隐伏岩株/岩脊凸起带、近东西向及北东向裂隙系、不纯灰岩层位。',
        epoch: '中生代燕山期（南岭钨成矿大爆发）',
        indicators: '地表石英大脉与云英岩化晕、白钨矿紫外荧光灯蓝色发光（野外快检）、W-Sn-Bi-Mo-Be 化探重砂异常。'
      },
      oreMinerals: {
        primary: ['黑钨矿 (Fe,Mn)WO₄', '白钨矿 CaWO₄', '钨华（氧化）'],
        associated: ['锡石 (Sn)', '辉钼矿 (Mo)', '辉铋矿 (Bi)', '萤石 (CaF₂)', '铍/铜/银']
      },
      indicators: {
        columns: ['开采方式', '边界品位 WO₃', '最低工业品位 WO₃', '最小可采 / 夹石剔除'],
        rows: [
          ['坑采（主力方式）', '0.08%–0.10%', '0.12%–0.20%', '可采 0.8–2.0 m / 剔除 2.0 m'],
          ['露天开采', '0.064%', '0.12%', '可采 2.0–4.0 m / 剔除 4.0–8.0 m']
        ],
        associatedNote: '伴生参考指标（DZ/T 0201-2020 表 L.2）：Mo 0.01%、Cu 0.05%、Pb/Zn 0.20%、Sn/Bi/BeO 0.03%、Li₂O 0.30%、CaF₂ 8.0%、Au 0.1 g/t、Ag 1.0 g/t。',
        caveat: STANDARD_CAVEAT + ' 坑采矿体厚度 <0.8 m 时按最低工业米·百分值计算。摘自 DZ/T 0201-2020 表 L.1–L.2。'
      },
      scale: {
        unit: '万吨（WO₃）',
        large: '≥ 5',
        medium: '1 ～ <5',
        small: '< 1',
        source: 'DZ/T 0400-2022',
        extra: '矿石中白钨与黑钨须分别做物相分析评价选冶回收率。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0201-2020 表 E.1 钨矿参考基本勘查工程间距（控制资源量）',
        methods: '厚大夕卡岩型以岩心钻探为主；急倾斜黑钨石英脉带必须采用钻探与坑探（沿脉/穿脉）相结合，并用紫外荧光灯辅助编录白钨矿。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大（长 1–2 km），缓倾斜似层状夕卡岩或大细脉带，构造破坏小。',
            strike: '100–200 m', dip: '80–200 m', strikeNum: 150, dipNum: 140,
            examples: '湖南瑶岗仙夕卡岩白钨、江西漂塘细脉带'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模中等至大型，石英大脉或透镜状矿体，厚度较稳定。',
            strike: '80–100 m', dip: '60–100 m', strikeNum: 90, dipNum: 80,
            examples: '江西盘古山石英脉型钨铋矿'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模小、脉幅薄且品位变化系数大（>130%），断层穿切显著。',
            strike: '50–60 m', dip: '40–50 m', strikeNum: 55, dipNum: 45,
            examples: '复杂窄脉状黑钨矿床'
          }
        ],
        note: '表 E.1 分别列出了坑探与钻探控制网度，图中为综合参考区间（控制资源量）。'
      },
      distribution: {
        china: [
          { belt: '赣南—湘南—粤北（南岭钨带）', provinces: '江西、湖南、广东', types: '石英脉黑钨、夕卡岩白钨', examples: '朱溪、西华山、柿竹园、瑶岗仙、盘古山' },
          { belt: '豫西与福建钨钼带', provinces: '河南、福建、广西', types: '夕卡岩型、石英脉型', examples: '河南栾川（伴生钨）、福建行洛坑' }
        ],
        global: [
          { region: '环太平洋与欧亚带', countries: '越南、俄罗斯、玻利维亚、澳大利亚、奥地利', notes: '越南纽炮山、奥地利米特西尔为海外重要供应矿山' }
        ]
      }
    },

    molybdenum: {
      id: 'molybdenum',
      name: '钼矿',
      symbol: 'MoS₂',
      category: 'rare',
      primaryVarietyId: 'moly-conc',
      varietyIds: ['moly-conc'],
      summary: '特钢合金与催化剂核心金属，全球以斑岩型和夕卡岩型辉钼矿为主，是稀贵金属铼（Re）的主要来源。',
      genesisTags: ['斑岩型', '夕卡岩型'],
      standards: [
        { code: 'DZ/T 0214-2020', title: '矿产地质勘查规范 铜、铅、锌、银、镍、钼', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '斑岩型辉钼矿、夕卡岩型钼钨矿',
        gradeBrief: '露采边界 Mo 0.03%–0.04% / 工业 0.06%–0.08%',
        gridBrief: 'II 类 80–100 × 60–80 m',
        scaleBrief: '大型 ≥ 10 万吨（Mo 金属量）'
      },
      depositTypes: [
        {
          name: '斑岩型钼矿床（含斑岩铜钼矿）',
          importance: '我国与全球绝对主产类型',
          hostRock: '高硅富钾花岗斑岩体及围岩接触带',
          features: '细脉浸染状构造，规模常达巨型（单矿 >50–100 万吨 Mo），品位 0.06%–0.12%，适于大规模低成本露采；伴生铼、铜、硫。',
          examples: '陕西金堆城、河南栾川南泥湖、黑龙江鹿鸣、吉林大黑山、安徽沙坪沟'
        },
        {
          name: '夕卡岩型钼（钨）矿床',
          importance: '高品位富矿补充类型',
          hostRock: '花岗岩类岩体与碳酸盐岩接触带及外带',
          features: '常与白钨矿、磁铁矿、黄铜矿共生，块状或浸染状，品位往往高于斑岩型。',
          examples: '河南栾川三道庄、吉林红旗岭周边、辽宁杨家杖子'
        }
      ],
      genesis: {
        mechanism: '高演化钙碱性—钾玄质花岗岩浆分异出富 Mo-Si-S 热液流体，在斑岩体顶部张裂隙网中经沸腾冷却沉淀辉钼矿，或在碳酸盐岩外接触带交代成夕卡岩钼钨矿。',
        controls: '深大断裂交汇处隐伏中酸性斑岩体、钾长石化—绢英岩化蚀变中心。',
        epoch: '燕山期（东秦岭/大兴安岭/安徽大别山巨量成矿期）',
        indicators: '地表淡黄色钼华氧化膜、强硅化/钾化蚀变网脉、Mo-W-Cu-Bi-Pb-Zn 化探异常。'
      },
      oreMinerals: {
        primary: ['辉钼矿 (MoS₂)', '钼华（氧化）', '白钨矿（共生）'],
        associated: ['铼 (Re)', '钨 (WO₃)', '铜 (Cu)', '硫 (S)', '磁铁矿 (mFe)', '铅/锌/铋']
      },
      indicators: {
        columns: ['开采方式', '边界品位 Mo', '最低工业品位 Mo', '最小可采 / 夹石剔除'],
        rows: [
          ['露天开采（硫化矿）', '0.03%–0.04%', '0.06%–0.08%', '可采 2–4 m / 剔除 4–8 m'],
          ['地下开采（硫化矿）', '0.03%–0.06%', '0.08%–0.12%', '可采 1–2 m / 剔除 2–4 m']
        ],
        associatedNote: '伴生综合评价参考（DZ/T 0214-2020 表 F.10）：Re 10 g/t、WO₃ 0.06%、Cu 0.1%、Pb/Zn 0.2%、mFe 3%–6%、S 1.0%、Bi 0.03%。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0214-2020 表 F.9–F.10。'
      },
      scale: {
        unit: '万吨（Mo 金属量）',
        large: '≥ 10',
        medium: '1 ～ <10',
        small: '< 1',
        source: 'DZ/T 0400-2022',
        extra: '矿石中氧化钼比例偏高时会明显降低浮选回收率。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0214-2020 表 A.5 钼矿参考基本勘查工程间距（控制资源量）',
        methods: '地球化学扫面与激电确定隐伏斑岩体，系统大深度网格岩心钻探查明垂向蚀变分带与伴生 Re、W 分布。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模巨大、形态完整的斑岩体筒状/似层状浸染体，品位较均匀。',
            strike: '120–200 m', dip: '100–200 m', strikeNum: 160, dipNum: 150,
            examples: '陕西金堆城、安徽沙坪沟、黑龙江鹿鸣'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，似层状或透镜体群，局部构造切割。',
            strike: '80–100 m', dip: '60–80 m', strikeNum: 90, dipNum: 70,
            examples: '河南栾川三道庄夕卡岩矿段、吉林大黑山'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模中小型，脉状或不规则囊状，品位厚度变化显著。',
            strike: '40–50 m', dip: '40–50 m', strikeNum: 45, dipNum: 45,
            examples: '小型石英脉型/夕卡岩型钼矿'
          }
        ],
        note: '国内特大型钼矿（如沙坪沟、金堆城）勘探常结合三维块体模型与地质统计学论证最优钻距。'
      },
      distribution: {
        china: [
          { belt: '东秦岭世界级钼矿带', provinces: '河南、陕西', types: '斑岩型、夕卡岩型', examples: '金堆城、南泥湖、三道庄、东沟' },
          { belt: '大别山与小兴安岭—吉林', provinces: '安徽、黑龙江、吉林、内蒙古', types: '斑岩型', examples: '沙坪沟、鹿鸣、大黑山、乌努格吐山' }
        ],
        global: [
          { region: '美洲科迪勒拉与安第斯带', countries: '美国、智利、秘鲁', notes: '美国克莱马克斯（原生钼）及智利/秘鲁斑岩铜矿副产钼' }
        ]
      }
    },

    /* ------------------------------------------------------------ 非金属矿 */
    fluorite: {
      id: 'fluorite',
      name: '萤石矿',
      symbol: 'CaF₂',
      category: 'nonmetal',
      primaryVarietyId: 'fluorite',
      varietyIds: ['fluorite'],
      summary: '氟化工（制冷剂/六氟磷酸锂/含氟聚合物）不可替代源头原料，我国以热液脉状单一萤石矿与伴生萤石为主。',
      genesisTags: ['热液脉型', '共伴生稀散'],
      standards: [
        { code: 'DZ/T 0211-2020', title: '矿产地质勘查规范 重晶石、毒重石、萤石、硼', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '热液脉状填充/交代型萤石、伴生萤石',
        gradeBrief: '边界 CaF₂ 15%–20% / 工业 25%–30%',
        gridBrief: 'II 类 100–200 × 80–100 m',
        scaleBrief: '大型 ≥ 100 万吨（CaF₂ 矿物量）'
      },
      depositTypes: [
        {
          name: '中低温热液充填脉状单一萤石矿',
          importance: '我国高品位酸级萤石精粉绝对主力',
          hostRock: '中生代酸性火山岩、花岗岩及基底变质岩断裂带',
          features: '呈陡倾斜单脉、复脉或透镜状产出，CaF₂ 含量多为 35%–70%，常与石英、方解石共生；品位均匀度相对较好。',
          examples: '浙江武义/常山、江西永丰南坑、内蒙古苏莫查干敖包'
        },
        {
          name: '层控交代型萤石矿',
          importance: '大中型规模化开采重要类型',
          hostRock: '碳酸盐岩（灰岩、白云岩）与硅质岩接触界面',
          features: '呈似层状、透镜状，规模大、矿体较稳定，但需注意方解石和重晶石浮选分离难度。',
          examples: '湖南宜章界牌岭、内蒙古翔振'
        },
        {
          name: '共伴生萤石矿床（钨锡/稀土铁/铅锌伴生）',
          importance: '巨量潜力资源（选尾矿综合回收）',
          hostRock: '稀土铁矿（白云鄂博）、钨多金属（柿竹园）',
          features: '单一品位较低（多 8%–18%），但依托主矿山开采规模巨大，通过浮选回收正快速成长为国内酸级精粉新主力。',
          examples: '内蒙古白云鄂博（Fe-REE-CaF₂）、湖南柿竹园（W-Sn-Mo-Bi-CaF₂）'
        }
      ],
      genesis: {
        mechanism: '深部岩浆期后或大气降水淋滤花岗岩/火山岩提取 F⁻，沿断裂通道上升，在遇到碳酸盐岩或 Ca²⁺ 富集流体时于中低温条件下交代充填沉淀萤石。',
        controls: '燕山期中酸性火山—花岗岩活动区、区域压扭/张扭性断裂裂隙系、灰岩岩性障。',
        epoch: '白垩纪—侏罗纪（燕山期为我国萤石成矿绝对主峰）',
        indicators: '地表硅化玉髓状石英脉转石、紫色/翠绿色解理晶粒、强 F 土壤地球化学与激电/音频大地电磁高阻低阻异常带。'
      },
      oreMinerals: {
        primary: ['萤石 (CaF₂)', '石英（脉石）', '方解石（有害降级）'],
        associated: ['重晶石', '方铅矿', '闪锌矿', '钨/锡（伴生矿床）', '稀土/磁铁矿']
      },
      indicators: {
        columns: ['项目', '一般工业指标（普通萤石）', '说明'],
        rows: [
          ['边界品位（CaF₂）', '15%–20%', '条件好取低值，反之取高值'],
          ['最低工业品位（CaF₂）', '25%–30%', '高品位薄脉可按米·百分值计算'],
          ['最小可采厚度', '0.7–1.0 m', '—'],
          ['夹石剔除厚度', '1.0–2.0 m', '—'],
          ['共伴生参考（钨/锡/铅锌规范）', '5.0%–8.0%', '铅锌 5.0%（0214）；钨/锡 8.0%（0201）']
        ],
        associatedNote: '酸级萤石精粉（氢氟酸原料）通常要求 CaF₂ ≥ 97%，并严格控制 SiO₂、CaCO₃、P、S 与砷含量。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0211-2020 附录 I.2。'
      },
      scale: {
        unit: '万吨（CaF₂ 矿物量）',
        large: '≥ 100',
        medium: '20 ～ <100',
        small: '< 20',
        source: 'DZ/T 0400-2022',
        extra: '光学萤石另按单晶矿物吨计（大型 ≥1 吨）。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0211-2020 附录 B 表 B.2 萤石矿参考基本勘查工程间距（控制资源量）',
        methods: '地表探槽剥土追索矿脉尖灭，深部以斜孔钻探为主，薄脉富矿区段结合坑探控制厚度品位变化。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大、矿体长直连续，厚度与品位变化系数 <30%。',
            strike: '200 m', dip: '160–200 m', strikeNum: 200, dipNum: 180,
            examples: '内蒙古苏莫查干敖包、湖南衡南萤石矿'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，主脉较规整、局部有分支膨胀收缩，品位变化 30%–60%。',
            strike: '100–200 m', dip: '80–100 m', strikeNum: 150, dipNum: 90,
            examples: '浙江武义杨家、常山八面山、江西永丰南坑、湖南界牌岭'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模小、形态变化复杂、夹石频繁，品位变化系数 >60%。',
            strike: '50–100 m', dip: '40–50 m', strikeNum: 75, dipNum: 45,
            examples: '浙江武义溪里、嵊州毫石 5/6 号矿体'
          }
        ],
        note: '矿体规模极大且产状稳定时可按规范适当放稀工程间距。'
      },
      distribution: {
        china: [
          { belt: '浙赣闽粤东南火山岩萤石带', provinces: '浙江、江西、福建', types: '热液充填脉状', examples: '武义、常山、德安、永丰南坑' },
          { belt: '内蒙古—兴蒙萤石矿带', provinces: '内蒙古', types: '热液脉型、巨型伴生', examples: '苏莫查干敖包、白云鄂博（伴生）' },
          { belt: '湘豫秦萤石带', provinces: '湖南、河南、陕西', types: '交代层控型、脉型、伴生', examples: '宜章界牌岭、柿竹园（伴生）、栾川' }
        ],
        global: [
          { region: '北美、南非与蒙古', countries: '墨西哥、南非、蒙古', notes: '墨西哥（圣路易斯波托西）与蒙古为全球主要酸级/冶金级出口国' }
        ]
      }
    },

    phosphate: {
      id: 'phosphate',
      name: '磷矿',
      symbol: 'P₂O₅',
      category: 'nonmetal',
      primaryVarietyId: 'phosphate-rock',
      varietyIds: ['phosphate-rock'],
      summary: '化肥与新能源磷酸铁锂（LFP）上游核心非金属矿产，我国以鄂滇黔川海相沉积磷块岩为主。',
      genesisTags: ['沉积/层控型', '岩浆型'],
      standards: [
        { code: 'DZ/T 0209-2020', title: '矿产地质勘查规范 磷', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '海相沉积磷块岩（主体）、岩浆岩型磷灰石',
        gradeBrief: '磷块岩边界 P₂O₅ ≥12% / 工业 15%–18%（富矿 I 级 ≥30%）',
        gridBrief: 'II 类 300–400 × 150–200 m',
        scaleBrief: '大型 ≥ 5,000 万吨（矿石量）'
      },
      depositTypes: [
        {
          name: '海相沉积型磷块岩矿床（陡山沱/渔户村式）',
          importance: '我国绝对主产类型（占全国储量 80% 以上）',
          hostRock: '震旦纪陡山沱组、早寒武世梅树村期白云岩—硅质岩',
          features: '层状产出极稳定、延伸数至十余千米；矿石分为硅质型、碳酸盐型与混合型，经浮选或擦洗脱泥富集。',
          examples: '贵州开阳/瓮福、云南昆阳/晋宁、湖北宜昌/荆襄、四川马边'
        },
        {
          name: '内生岩浆型与变质型磷灰石矿',
          importance: '北方及缺磷区重要补充',
          hostRock: '碱性—超基性杂岩体、前寒武纪变质大理岩',
          features: '品位偏低（5%–12%），但磷灰石结晶粗大极易选别，常伴生磁铁矿、稀土、钛等。',
          examples: '河北矾山（磷铁）、河北承德马营、江苏锦屏'
        },
        {
          name: '表生风化残积富磷矿',
          importance: '易选高品位矿石（昆阳式地表带）',
          hostRock: '原生磷块岩露头表生淋滤去钙镁带',
          features: '地表风化去碳酸盐使 P₂O₅ 提升至 28%–33%，简单擦洗脱泥即可供湿法磷酸。',
          examples: '云南昆阳—晋宁风化矿段'
        }
      ],
      genesis: {
        mechanism: '冰期结束海平面快速上升引发深海富磷上升洋流上涌至浅海陆棚，与碳酸盐/硅质协同化学—生物沉积形成巨厚海相磷块岩层；少量由富磷基性/碱性岩浆结晶分异形成磷灰石矿床。',
        controls: '特定成矿地层（震旦系陡山沱组、下寒武统）、古海湾上升洋流沉积相及适宜的古地理台地边缘。',
        epoch: '新元古代震旦纪（贵州/湖北）、早寒武世（云南/四川）、古生代（北方岩浆磷灰石）',
        indicators: '特定含磷白云岩标志层位、鲕状/条带状胶磷矿结构、自然伽马测井高异常（伴生微量 U）。'
      },
      oreMinerals: {
        primary: ['胶磷矿 / 碳氟磷灰石', '氟磷灰石（岩浆型）'],
        associated: ['白云石/方解石（有害 MgO）', '玉髓（SiO₂）', '铁/硫', '微量稀土/碘/铀（关注环保）']
      },
      indicators: {
        columns: ['矿石类型 / 品级', 'P₂O₅ 质量分数', '最小可采 / 夹石剔除', '工业要求说明'],
        rows: [
          ['磷块岩 边界 / 工业', '≥ 12% / 15%–18%', '可采 1–2 m / 剔除 2 m', '缓倾斜最小可采 ≥1.5 m'],
          ['磷块岩富矿（I 级）', '≥ 30%（风化 ≥28%）', '适合湿法磷酸直用', '控 MgO/P₂O₅、R₂O₃/P₂O₅'],
          ['磷块岩品级（II / III 级）', '24%–<30% / 15%–<24%', '需浮选或热法黄磷', '黄磷要求 SiO₂/CaO 适中'],
          ['磷灰岩/磷灰石矿', '边界 5%–6% / 工业 10%–12%', '可采 1–2 m / 剔除 2 m', '结晶粗、浮选回收率高']
        ],
        associatedNote: '新建/扩建磷矿须按 GB 8921-2011 查定天然 ²²⁶Ra（不应超过 500 Bq/kg）或天然铀（<30×10⁻⁶ 免测）放射卫生指标（DZ/T 0209-2020 F.5）。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0209-2020 附录 J 表 J.1 及附录 F。'
      },
      scale: {
        unit: '万吨（矿石量）',
        large: '≥ 5,000',
        medium: '500 ～ <5,000',
        small: '< 500',
        source: 'DZ/T 0400-2022',
        extra: '矿山规模参考：大型 ≥100 万吨/年，中型 30–<100 万吨/年。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0209-2020 附录 C 表 C.1 磷矿基本勘查工程间距（控制资源量）',
        methods: '以地层层位地质填图、探槽揭露地表矿层与自然伽马测井辅助的岩心钻探为主，网度是金属矿中最宽疏的类型之一。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模巨大、厚层极稳定连续，构造简单。',
            strike: '600–800 m', dip: '300–400 m', strikeNum: 700, dipNum: 350,
            examples: '湖北荆襄王集、贵州开阳马路坪、宜昌杉树垭东段'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，层状稳定但有褶皱/断层切割或夹层起伏。',
            strike: '300–400 m', dip: '150–200 m', strikeNum: 350, dipNum: 175,
            examples: '贵州开阳用沙坝、云南草铺、河北矾山磷矿'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模小或形态不稳定（岩浆磷灰石/强构造变形区）。',
            strike: '100–200 m', dip: '50–100 m', strikeNum: 150, dipNum: 75,
            examples: '四川金河马槽滩、江苏锦屏东山、承德马营'
          }
        ],
        note: '对矿体极不稳定的岩浆岩型磷灰石矿床，走向间距可适当加密控制。'
      },
      distribution: {
        china: [
          { belt: '云贵川鄂四大主产磷区', provinces: '湖北、贵州、云南、四川', types: '海相沉积磷块岩', examples: '宜昌、荆襄、开阳、瓮福、昆阳、马边' },
          { belt: '华北—华东磷灰石区', provinces: '河北、江苏', types: '岩浆型、变质型', examples: '矾山、马营、锦屏' }
        ],
        global: [
          { region: '北非—中东巨型磷矿带', countries: '摩洛哥、约旦、突尼斯、埃及', notes: '摩洛哥占全球磷矿储量超 70%，为全球磷肥出口绝对龙头' },
          { region: '俄罗斯与北美', countries: '俄罗斯（科拉半岛）、美国（佛罗里达）', notes: '高品位岩浆型磷灰石与海相磷块岩产区' }
        ]
      }
    },

    /* ------------------------------------------------------------ v3.7 扩展：黑色 / 煤 / 铂族 / 稀土 / 稀有 / 稀散 / 非金属 */
    chromium: {
      id: 'chromium',
      name: '铬铁矿',
      symbol: 'Cr',
      category: 'ferrous',
      primaryVarietyId: 'cr',
      varietyIds: ['cr'],
      summary: '不锈钢与特种高温合金关键原料，我国铬铁矿对外依存度高，以蛇绿岩豆荚状富矿为主。',
      genesisTags: ['岩浆型'],
      standards: [
        { code: 'DZ/T 0200-2020', title: '矿产地质勘查规范 铁、锰、铬', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '蛇绿岩豆荚状铬铁矿、层状超基性岩型',
        gradeBrief: '富矿 Cr₂O₃ 边界 25% / 工业 32%；贫矿 5%–8% / 12%',
        gridBrief: 'II 类 80–160 × 40–80 m',
        scaleBrief: '大型 ≥ 500 万吨（矿石量）'
      },
      depositTypes: [
        {
          name: '蛇绿岩阿尔卑斯型豆荚状铬铁矿',
          importance: '我国主产类型（多属高铬优质富矿）',
          hostRock: '造山带蛇绿岩套纯橄榄岩、方辉橄榄岩',
          features: '矿体呈豆荚状、透镜状、群簇状分布，Cr₂O₃ 含量高（常 >45%），但单体规模中小型为主、形态变化剧烈。',
          examples: '西藏罗布莎、新疆萨尔托海、内蒙古贺根山、甘肃大道尔吉'
        },
        {
          name: '层状超基性杂岩型铬铁矿（布什维尔德型）',
          importance: '全球铬资源绝对主力（约占全球 70% 以上）',
          hostRock: '前寒武纪稳定克拉通层状基性—超基性杂岩体',
          features: '矿层厚度稳定、延伸数十公里，储量巨大，Cr₂O₃ 多 38%–46%，适合大规模机械化开采。',
          examples: '国外：南非布什维尔德、津巴布韦大岩墙、哈萨克斯坦肯皮尔赛'
        }
      ],
      genesis: {
        mechanism: '地幔橄榄岩在洋中脊或弧后盆地发生高度部分熔融与岩浆—围岩反应，使 Cr³⁺ 富集结晶出铬尖晶石并局部堆晶成矿。',
        controls: '蛇绿岩套地幔橄榄岩与堆晶岩过渡带（莫霍面过渡带）及壳—幔边界韧性剪切带。',
        epoch: '古生代（新疆/内蒙）、中新生代特提斯期（西藏罗布莎）、前寒武纪（全球层状型）',
        indicators: '蛇纹石化纯橄岩晕、重磁异常与局部高密度重力微异常、地表铬绿泥石/铬铁矿滚石。'
      },
      oreMinerals: {
        primary: ['铬铁矿 / 镁铬铁矿 / 铝铬铁矿', '铬尖晶石'],
        associated: ['铂族元素 (Os-Ir-Ru)', '镍 (Ni)', '橄榄石', '蛇纹石']
      },
      indicators: {
        columns: ['矿石类型', '边界品位 Cr₂O₃', '最低工业品位 Cr₂O₃', '最小可采 / 夹石剔除'],
        rows: [
          ['内生富矿（冶金/化工级）', '25%', '32%', '可采 0.3–0.5 m / 剔除 0.5 m'],
          ['内生贫矿（需选矿）', '5%–8%', '12%', '可采 1.0 m / 剔除 1.0 m']
        ],
        associatedNote: '冶金级火法冶炼一般要求 Cr₂O₃/FeO 比值 ≥2.0–2.5（高碳铬铁）；豆荚状铬铁矿常伴生 Os-Ir-Ru 铂族矿物，宜在组合分析中检测。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0200-2020 表 F.10。'
      },
      scale: {
        unit: '万吨（矿石量）',
        large: '≥ 500',
        medium: '100 ～ <500',
        small: '< 100',
        source: 'DZ/T 0400-2022',
        extra: '序号 13 铬矿以矿石量划分规模。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0200-2020 表 A.12 铬矿参考基本勘查工程间距（控制资源量）',
        methods: '高精度重力与磁法联合追踪蛇绿岩体与隐伏豆荚矿群，配合加密钻探与坑探控制复杂矿囊。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模较大、延续稳定的层状或大型似层状矿体。',
            strike: '160–320 m', dip: '80–160 m', strikeNum: 240, dipNum: 120,
            examples: '层状铬铁矿或少数大而连续的矿带'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '形态较规则的透镜状/豆荚状主矿体。',
            strike: '80–160 m', dip: '40–80 m', strikeNum: 120, dipNum: 60,
            examples: '西藏罗布莎大型豆荚矿群（部分段）'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '规模小、形态极不规则的分散豆荚状矿囊，必须极密网度控制。',
            strike: '20–40 m', dip: '20–40 m', strikeNum: 30, dipNum: 30,
            examples: '新疆萨尔托海、内蒙古贺根山小型豆荚体'
          }
        ],
        note: '豆荚状铬铁矿矿体群簇分布、个体变化大，勘探阶段常辅以坑探巷道追踪并严格控制贫富矿界线。'
      },
      distribution: {
        china: [
          { belt: '雅鲁藏布江蛇绿岩带', provinces: '西藏', types: '豆荚状富铬铁矿', examples: '罗布莎（全国最大）、东巧' },
          { belt: '西准噶尔—北祁连带', provinces: '新疆、甘肃、内蒙古', types: '豆荚状铬铁矿', examples: '萨尔托海、大道尔吉、贺根山' }
        ],
        global: [
          { region: '南部非洲层状矿带', countries: '南非、津巴布韦', notes: '占全球铬矿储量主体，布什维尔德杂岩体世界第一' },
          { region: '中亚与西亚蛇绿岩带', countries: '哈萨克斯坦、土耳其、印度', notes: '高品位豆荚状富铬矿重要出口国' }
        ]
      }
    },

    vanadium: {
      id: 'vanadium',
      name: '钒矿',
      symbol: 'V',
      category: 'ferrous',
      primaryVarietyId: 'vanadium',
      varietyIds: ['vanadium'],
      summary: '高强钢合金添加剂与全钒液流储能电池核心矿产，我国资源丰富，以岩浆钒钛磁铁矿与黑色岩系石煤钒矿并重。',
      genesisTags: ['沉积/层控型', '岩浆型'],
      standards: [
        { code: 'DZ/T 0322-2018', title: '钒矿地质勘查规范', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0339-2020', title: '矿床工业指标论证技术要求', role: '指标论证' }
      ],
      quickDigest: {
        mainType: '黑色岩系（石煤）沉积型钒矿、钒钛磁铁矿共生型',
        gradeBrief: '坑采 V₂O₅ 边界 0.5%–0.6% / 工业 0.7%–0.8%',
        gridBrief: 'II 类 200 × 100–200 m',
        scaleBrief: '大型 ≥ 100 万吨（V₂O₅ 量）'
      },
      depositTypes: [
        {
          name: '黑色岩系（含碳硅泥岩 / 石煤）沉积型钒矿',
          importance: '独立钒矿主要类型（储量规模巨大）',
          hostRock: '下寒武统黑色碳质页岩、硅质岩（石煤建造）',
          features: '层状延伸数至数十公里，厚度稳定；钒主要以类质同像赋存于云母/水云母黏土矿物晶格中，常见 V₂O₅ 0.7%–1.2%。',
          examples: '陕西山阳—商南、湖南怀化/湘西、湖北通山、贵州铜仁、浙江开化'
        },
        {
          name: '岩浆晚期分异型钒钛磁铁矿共生钒',
          importance: '我国目前五氧化二钒产量绝对主力',
          hostRock: '层状辉长岩—斜长岩基性杂岩体',
          features: '钒赋存于钛磁铁矿晶格中（原矿 V₂O₅ 0.2%–0.4%，铁精矿中富集至 0.5%–1.2%），随炼铁转炉钒渣回收。',
          examples: '四川攀枝花—西昌（攀西）、河北承德大庙'
        }
      ],
      genesis: {
        mechanism: '早寒武世缺氧还原深水陆棚环境下，有机质与黏土矿物吸附沉淀海水中的钒形成黑色岩系钒矿；基性岩浆晚期分异使 V³⁺ 进入钛磁铁矿晶格形成共生钒。',
        controls: '下寒武统牛蹄塘组/水沟口组等黑色岩系标志层；攀西与承德层状基性侵入杂岩体。',
        epoch: '早寒武世（独立石煤钒矿主期）、海西期（攀西钒钛磁铁矿）',
        indicators: '黑色页岩露头黄色/绿色钒华风化晕、伽马能谱轻微放射性异常（部分伴生 U/Mo/Ni）。'
      },
      oreMinerals: {
        primary: ['含钒云母 / 水云母', '钒钛磁铁矿（共生）', '绿硫钒矿 / 钒铅矿（氧化带）'],
        associated: ['钛 (TiO₂)', '铁 (Fe)', '钼 (Mo)', '镍 (Ni)', '铀 (U)', '石煤发热量']
      },
      indicators: {
        columns: ['开采方式', '边界品位 V₂O₅', '最低工业品位 V₂O₅', '最小可采 / 夹石剔除'],
        rows: [
          ['地下开采（坑采）', '0.5%–0.6%', '0.7%–0.8%', '可采 0.7–1.0 m / 剔除 0.7–2.0 m'],
          ['露天开采（露采）', '0.4%–0.5%', '0.6%–0.7%', '可采 1.0–2.0 m / 剔除 2.0–4.0 m']
        ],
        associatedNote: '伴生放射性核素达到指标或超过限值时，须按 DZ/T 0322-2018 4.5.4 进行铀钒综合评价或环保论证。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0322-2018 表 B.1。'
      },
      scale: {
        unit: '万吨（V₂O₅ 量）',
        large: '≥ 100',
        medium: '10 ～ <100',
        small: '< 10',
        source: 'DZ/T 0400-2022',
        extra: '序号 14 钒矿以五氧化二钒资源量划分规模。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0322-2018 表 A.2 钒矿床基本勘查工程间距（控制资源量）',
        methods: '沿寒武系黑色岩系标志层进行地质填图与槽探揭露，深部按规则勘探网钻探并同步查定石煤物相与放射性。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模巨大、形态稳定的层状黑色岩系矿体。',
            strike: '400 m', dip: '200–400 m', strikeNum: 400, dipNum: 300,
            examples: '大型缓倾斜沉积型石煤钒矿层'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型，局部褶皱挠曲或断层错动的层状/似层状矿体。',
            strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150,
            examples: '陕西山阳—商南钒矿带主要矿段'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '构造破碎强烈或厚度品位变化大的透镜状矿体。',
            strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75,
            examples: '复杂褶断带含钒硅泥岩矿体'
          }
        ],
        note: '缓倾斜、倾向延伸达到大型的矿床取上限，反之取下限（DZ/T 0322-2018 表 A.2 注）。'
      },
      distribution: {
        china: [
          { belt: '攀西—承德钒钛磁铁矿带', provinces: '四川、河北', types: '岩浆晚期共生型', examples: '攀枝花、红格、承德大庙' },
          { belt: '南秦岭—湘鄂黔黑色岩系带', provinces: '陕西、湖南、湖北、贵州', types: '石煤沉积型', examples: '山阳、怀化、通山、铜仁' }
        ],
        global: [
          { region: '南非与俄罗斯', countries: '南非、俄罗斯、巴西', notes: '与中国共同构成全球主要钒渣与钒制品供应极' }
        ]
      }
    },

    'coking-coal': {
      id: 'coking-coal',
      name: '炼焦煤（主焦煤）',
      symbol: 'Coal',
      category: 'ferrous',
      primaryVarietyId: 'coking-coal',
      varietyIds: ['coking-coal'],
      summary: '高炉炼铁焦炭不可替代的核心骨架煤种，具高粘结性与低灰低硫优势，属于稀缺保护性煤炭资源。',
      genesisTags: ['沉积/层控型'],
      standards: [
        { code: 'DZ/T 0215-2020', title: '矿产地质勘查规范 煤', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '海陆交互相聚煤盆地（石炭—二叠系）',
        gradeBrief: '可采煤厚一般 ≥0.7–0.8 m，灰分 Ad ≤40%（优质主焦硫 <1%）',
        gridBrief: 'II 类线距 500–1000 m（按构造与煤层稳定性）',
        scaleBrief: '大型 ≥ 2 亿吨（矿井田原煤）'
      },
      depositTypes: [
        {
          name: '华北石炭—二叠纪海陆交互相聚煤盆地',
          importance: '我国优质主焦煤与肥煤核心产区',
          hostRock: '石炭系太原组、二叠系山西组砂泥岩含煤建造',
          features: '煤层层数多、分布面积广、煤质优良（低灰、低硫、粘结指数 G 高、胶质层 Y 厚）。',
          examples: '山西吕梁、古交、霍西、乡宁、河北开滦、安徽淮北/淮南'
        },
        {
          name: '华南晚二叠世海陆交互—陆相聚煤盆地',
          importance: '西南冶金焦重要基地',
          hostRock: '晚二叠世龙潭组含煤岩系',
          features: '受印支—燕山构造改造较强，煤层多呈中—陡倾斜，局部硫分偏高。',
          examples: '贵州六盘水、云南曲靖'
        }
      ],
      genesis: {
        mechanism: '古泥炭沼泽植物遗体在缺氧还原环境下经泥炭化与中等程度深成煤化作用（镜质体反射率 Ro,max ≈1.2%–1.7%），形成具强烈热塑性粘结能力的炼焦烟煤。',
        controls: '古地理聚煤环境、成煤期后热变质程度与区域构造保煤条件。',
        epoch: '石炭—二叠纪（主体）、侏罗—白垩纪（黑龙江七台河等）',
        indicators: '含煤地层露头、煤层气测井响应、高阻—低密度测井特征与煤层风氧化带边界。'
      },
      oreMinerals: {
        primary: ['镜煤 / 亮煤（强粘结显微组分）', '暗煤', '丝炭'],
        associated: ['煤层气 (CBM)', '高岭岩夹矸', '硫铁矿', '伴生锗/镓/锂（特定煤层）']
      },
      indicators: {
        columns: ['煤类 / 指标', '一般要求', '说明'],
        rows: [
          ['最低可采煤厚（缓/中倾斜）', '≥ 0.7–0.8 m', '急倾斜 ≥0.8–1.0 m；露采可放宽'],
          ['最高灰分（Ad）', '≤ 40%', '炼焦用煤需分煤类与硫/灰级别评价'],
          ['最高硫分（St,d）', '≤ 3%', '优质主焦煤要求低硫（一般 <1.0%）'],
          ['氧化带圈定', '单独圈出', '炼焦用煤必须圈出氧化带并单独估算']
        ],
        associatedNote: '据《固体矿产勘查与资源储量估算》第十章：炼焦用煤须单独估算氧化带资源量，煤类不同须分别估算。',
        caveat: STANDARD_CAVEAT + ' 具体工业指标须结合洗选浮沉试验论证。'
      },
      scale: {
        unit: '亿吨（原煤）',
        large: '≥ 2（矿/井田）',
        medium: '0.5 ～ <2（矿/井田）',
        small: '< 0.5（矿/井田）',
        source: 'DZ/T 0400-2022',
        extra: '矿区大型 ≥25 亿t，煤田大型 ≥50 亿t（序号 1）。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0215-2020 煤层勘查线距参考（按构造复杂程度与煤层稳定程度）',
        methods: '三维地震结合钻探、综合测井（密度/电阻率/自然伽马）精确控制煤层底板标高、断层与采空区。',
        types: [
          {
            type: 'I 类型', level: '构造简单·稳定煤层',
            features: '产状平缓、断层稀少、全区可采稳定煤层。',
            strike: '1000–2000 m', dip: '1000 m', strikeNum: 1500, dipNum: 1000,
            examples: '大型整装平缓主焦煤田'
          },
          {
            type: 'II 类型', level: '构造中等·较稳定',
            features: '缓—中倾斜、中等断层发育、大部可采煤层。',
            strike: '500–1000 m', dip: '500 m', strikeNum: 750, dipNum: 500,
            examples: '山西吕梁/霍西部分矿井田'
          },
          {
            type: 'III 类型', level: '构造复杂·不稳定',
            features: '褶皱断裂复杂或急倾斜薄—中厚不稳定煤层。',
            strike: '250–500 m', dip: '250–400 m', strikeNum: 375, dipNum: 325,
            examples: '西南急倾斜复杂炼焦煤井田'
          }
        ],
        note: '煤炭勘查广泛采用二维/三维地震查明小断层与陷落柱，实测煤厚与煤质均以钻孔岩芯与测井联合确定。'
      },
      distribution: {
        china: [
          { belt: '晋中南—华北主焦基地', provinces: '山西、河北、安徽、河南', types: '石炭—二叠系煤田', examples: '吕梁、古交、霍西、开滦、淮北' },
          { belt: '西南与东北炼焦区', provinces: '贵州、云南、黑龙江', types: '二叠系/白垩系', examples: '六盘水、七台河' }
        ],
        global: [
          { region: '澳洲与北美海运焦煤', countries: '澳大利亚（昆士兰）、美国、加拿大、蒙古', notes: '澳洲为全球海运优质硬焦煤第一出口国，蒙古塔本陶勒盖为陆运重要补充' }
        ]
      }
    },

    pgm: {
      id: 'pgm',
      name: '铂族金属（Pt/Pd/Rh/Ru/Ir）',
      symbol: 'PGE',
      category: 'precious',
      primaryVarietyId: 'pt',
      varietyIds: ['pt', 'pd', 'rh', 'ru', 'ir'],
      summary: '氢能质子交换膜燃料电池、汽车尾气净化与高端电子催化剂核心稀贵金属，我国绝大部分伴生于铜镍硫化物矿床。',
      genesisTags: ['岩浆型', '共伴生稀散', '风化壳/砂矿型'],
      standards: [
        { code: '手册第一篇', title: '《新编矿山采矿设计手册》表 1-11-118', role: '工业参考指标' },
        { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '综合评价依据' },
        { code: 'DZ/T 0214-2020', title: '铜、铅、锌、银、镍、钼勘查规范', role: '铜镍伴生参考' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '岩浆铜镍硫化物共生型、层状杂岩型、铬铁矿伴生型',
        gradeBrief: '硫化铜镍型 Pt+Pd 边界 0.3–0.5 g/t，最低工业 ≥0.5 g/t',
        gridBrief: 'II 类随铜镍矿 80–120 × 60–100 m',
        scaleBrief: '大型 ≥ 10 吨（铂族总金属量）'
      },
      depositTypes: [
        {
          name: '岩浆硫化铜镍共生铂族矿床',
          importance: '我国铂钯金属绝对主力来源',
          hostRock: '基性—超基性侵入杂岩体底部及边部',
          features: '铂族呈微细砷铂矿、碲钯矿、自然铂等包裹于镍黄铁矿/黄铜矿中，随铜镍精矿冶炼阳极泥综合回收。',
          examples: '甘肃金川、四川杨柳坪、云南金宝山（独立富铂钯）'
        },
        {
          name: '层状基性—超基性杂岩型（梅伦斯基礁式）',
          importance: '全球铂族储量绝对主导（南非/津巴布韦）',
          hostRock: '前寒武纪层状斜长岩—苏长岩—铬铁岩韵律层',
          features: '矿层薄（0.3–2 m）但走向延伸极长，品位高（Pt+Pd+Rh+Au 3–8 g/t）。',
          examples: '国外：南非布什维尔德、美国斯提尔沃特、俄罗斯诺里尔斯克'
        },
        {
          name: '豆荚状铬铁矿伴生与砂铂矿',
          importance: '锇、铱、钌（IPGE）特征富集来源',
          hostRock: '蛇绿岩铬铁矿体及下游第四系冲积砂砾层',
          features: '相对富集 Ir、Os、Ru；松散砂铂埋浅易重选。',
          examples: '西藏罗布莎铬铁矿伴生铂族、河北红石砬'
        }
      ],
      genesis: {
        mechanism: '亲铁—高度亲硫元素（D值极高）在幔源镁铁质岩浆发生硫化物不混溶熔离时被高效分配进入硫化物液滴，随硫化物堆晶/贯入富集成矿。',
        controls: '克拉通边缘深断裂与高程度部分熔融镁铁质—超镁铁质岩浆房。',
        epoch: '元古代（金川）、二叠纪峨眉山大火成岩省（金宝山/杨柳坪）',
        indicators: '铜镍硫化物富集层、铬铁岩韵律薄层及 Cu-Ni-Pt-Pd 化探异常。'
      },
      oreMinerals: {
        primary: ['砷铂矿', '硫铂钯矿', '碲钯矿', '自然铂 / 铱锇矿'],
        associated: ['镍 (Ni)', '铜 (Cu)', '钴 (Co)', '金 (Au)', '银 (Ag)', '硒/碲']
      },
      indicators: {
        columns: ['矿床类型', '边界品位', '最低工业品位', '可采厚 / 夹石剔除'],
        rows: [
          ['原生硫化铜镍矿床（Pt+Pd）', '0.3–0.5 g/t', '≥ 0.5 g/t', '可采 1–2 m / 剔除 2 m'],
          ['伴生铂族元素', '能回收即计算', '—', '随主矿体组合分析评价'],
          ['松散沉积物砂铂矿床', '0.03 g/m³', '≥ 0.1 g/m³', '可采 0.5–1 m / 剔除 1 m']
        ],
        associatedNote: '据手册表 1-11-118，我国尚无正式颁布的独立铂族国家勘查工业指标，以上参考值需结合火法—湿法联合冶炼回收率与综合价值论证。',
        caveat: STANDARD_CAVEAT + ' 摘自《新编矿山采矿设计手册》表 1-11-118 及 DZ/T 0214-2020。'
      },
      scale: {
        unit: '吨（总金属量）',
        large: '≥ 10',
        medium: '2 ～ <10',
        small: '< 2',
        source: 'DZ/T 0400-2022',
        extra: '注 1：序号 29–34 铂、钯、钌、锇、铱、铑以矿类总资源量为准。'
      },
      exploration: {
        mode: 'independent',
        basis: '参照 DZ/T 0214-2020 岩浆铜镍硫化物矿床基本勘查工程间距（控制资源量）',
        methods: '重磁电联测圈定深部超基性岩体，全孔分段进行火试金富集ICP-MS多元素分析。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大、矿层连续的似层状硫化物带。',
            strike: '160–200 m', dip: '100–200 m', strikeNum: 180, dipNum: 150,
            examples: '大型层状含铂硫化物矿带'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型、透镜状或似层状矿体（如金川主矿体）。',
            strike: '80–120 m', dip: '60–100 m', strikeNum: 100, dipNum: 80,
            examples: '云南金宝山、甘肃金川部分矿段'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '小透镜体或脉状晚期贯入矿体，品位变化剧烈。',
            strike: '40–60 m', dip: '40–60 m', strikeNum: 50, dipNum: 50,
            examples: '复杂小型岩浆贯入铂钯矿'
          }
        ],
        note: '铂族矿石因存在微粒“块金效应”，须严格控制样品加工缩分流程并加强外检与内检。'
      },
      distribution: {
        china: [
          { belt: '河西走廊铜镍铂带', provinces: '甘肃', types: '岩浆熔离共生型', examples: '金川（国内铂钯第一产区）' },
          { belt: '峨眉山大火成岩省', provinces: '云南、四川', types: '岩浆硫化物型', examples: '金宝山、杨柳坪、力马河' },
          { belt: '雅鲁藏布江铬铂带', provinces: '西藏', types: '铬铁矿伴生 Os-Ir-Ru', examples: '罗布莎' }
        ],
        global: [
          { region: '南部非洲布什维尔德', countries: '南非、津巴布韦', notes: '占全球铂、铑储量超七成' },
          { region: '北极诺里尔斯克', countries: '俄罗斯', notes: '全球最大钯金主产矿集区' }
        ]
      }
    },

    'rare-earth-light': {
      id: 'rare-earth-light',
      name: '轻稀土矿（氟碳铈矿/独居石）',
      symbol: 'LREE',
      category: 'rare',
      primaryVarietyId: 'pr-nd-oxide',
      varietyIds: ['pr-nd-oxide'],
      summary: '钕铁硼永磁电机（Pr/Nd）、抛光粉与催化剂核心战略资源，我国北方以碳酸岩—碱性岩型轻稀土独领全球。',
      genesisTags: ['岩浆型', '热液脉型', '风化壳/砂矿型'],
      standards: [
        { code: '手册第一篇', title: '《新编矿山采矿设计手册》表 1-11-146', role: '工业指标实例' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0462.5-2024', title: '“三率”指标要求 第5部分（含稀土）', role: '开发利用标准' }
      ],
      quickDigest: {
        mainType: '碳酸岩—碱性岩型（白云鄂博/牦牛坪）、热液脉型',
        gradeBrief: '原生矿 REO 边界 0.5%–3% / 工业 2%–3%（依类型差异大）',
        gridBrief: 'II 类 100 × 50–100 m',
        scaleBrief: '原生矿大型 ≥ 50 万t REO；砂矿 ≥ 10,000 t 独居石'
      },
      depositTypes: [
        {
          name: '碳酸岩—碱性岩交代型轻稀土矿（白云鄂博/牦牛坪式）',
          importance: '我国与全球轻稀土（La-Ce-Pr-Nd）绝对主导',
          hostRock: '碳酸岩、霓长岩化碱性杂岩体、含稀土白云岩',
          features: '矿体厚大、品位富（REO 2%–6%），常伴生铁、铌、萤石、重晶石与钍。',
          examples: '内蒙古白云鄂博（世界第一）、四川冕宁牦牛坪、大陆槽'
        },
        {
          name: '热液脉状氟碳铈矿型（微山式）',
          importance: '高品位易选特色类型',
          hostRock: '碱性杂岩体外接触带裂隙脉带',
          features: '氟碳铈矿晶粒粗大、脉体延深较稳定，易于重—浮联合选矿。',
          examples: '山东微山稀土矿'
        },
        {
          name: '滨海/河床独居石砂矿',
          importance: '全球（澳洲/东南亚/北美）重要补充矿源',
          hostRock: '第四系海滨、河床砂砾层',
          features: '常与钛铁矿、锆英石、金红石共生，采选成本低但需管控伴生放射性钍。',
          examples: '海南/粤西滨海砂矿、国外：澳洲韦尔德山/滨海砂矿'
        }
      ],
      genesis: {
        mechanism: '深源地幔低度部分熔融形成富 CO₂、F、LREE 的碳酸岩—碱性岩浆，经不混溶分异与后期热液交代作用沉淀氟碳铈矿与独居石。',
        controls: '克拉通北缘与康滇古裂谷深断裂带、碳酸岩—正长岩杂岩体与萤石/重晶石热液蚀变晕。',
        epoch: '中元古代（白云鄂博）、喜马拉雅期（四川牦牛坪/山东微山部分）',
        indicators: '强放射性 γ 异常（伴生 Th）、萤石—重晶石—霓石蚀变组合、La-Ce-Pr-Nd 化探异常。'
      },
      oreMinerals: {
        primary: ['氟碳铈矿 (CeCO₃F)', '独居石 ((Ce,La,Nd,Th)PO₄)', '氟碳钙铈矿'],
        associated: ['铁 (TFe)', '铌 (Nb₂O₅)', '萤石 (CaF₂)', '重晶石', '钍 (Th，放射性)']
      },
      indicators: {
        columns: ['典型矿床 / 类型', '边界品位', '最低工业品位', '备注 / 厚度'],
        rows: [
          ['白云鄂博（铁—铌—稀土）', 'REO 3%', 'REO 3%', '与铁矿同体综合圈定'],
          ['微山热液脉状稀土矿', 'REO ≥ 0.5%', '富 ≥7% / 贫 ≥2%', '可采厚 ≥1 m'],
          ['独居石砂矿（参考）', '0.1–0.2 kg/m³', '0.3–0.5 kg/m³', '兼收锆英石/钛铁矿']
        ],
        associatedNote: '轻稀土原生矿常含微量放射性元素钍（Th）与铀（U），详查/勘探须按规范查明环境辐射本底与尾矿安全处置方案。',
        caveat: STANDARD_CAVEAT + ' 实例数据摘自《新编矿山采矿设计手册》表 1-11-146。'
      },
      scale: {
        unit: '万吨（REO 氧化物）',
        large: '≥ 50（原生）/ ≥ 1 万t（砂矿独居石）',
        medium: '5 ～ <50（原生）/ 0.1 ～ <1 万t（砂矿）',
        small: '< 5（原生）/ < 0.1 万t（砂矿）',
        source: 'DZ/T 0400-2022',
        extra: '注 1：序号 45–59 稀土矿产以矿类总资源量为准。'
      },
      exploration: {
        mode: 'independent',
        basis: '碳酸岩—热液脉型稀土矿常规控制资源量参考工程间距',
        methods: '地面放射性 γ 测量与磁重联测圈定隐伏碳酸岩体，结合岩芯钻探及全稀土配分 ICP-MS 测定（分轻/重稀土配分）。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模巨大、形态稳定的厚大碳酸岩交代矿体。',
            strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150,
            examples: '内蒙古白云鄂博主/东矿体'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '大中型脉状/似层状碳酸岩矿体。',
            strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75,
            examples: '四川冕宁牦牛坪主矿段'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '薄脉状、分支复合热液稀土矿脉。',
            strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50,
            examples: '山东微山复杂细脉段'
          }
        ],
        note: '稀土矿勘查不仅要报总 REO，必须系统测定 15 种稀土元素完整配分以核算高价值 Pr/Nd/Tb/Dy 占比。'
      },
      distribution: {
        china: [
          { belt: '华北北缘碳酸岩稀土带', provinces: '内蒙古', types: '碳酸岩交代铁铌稀土', examples: '白云鄂博' },
          { belt: '攀西—川西裂谷带', provinces: '四川', types: '碳酸岩—碱性岩脉型', examples: '牦牛坪、大陆槽' },
          { belt: '鲁南热液脉带', provinces: '山东', types: '热液脉状氟碳铈矿', examples: '微山' }
        ],
        global: [
          { region: '北美与澳洲', countries: '美国（芒廷帕斯）、澳大利亚（韦尔德山）', notes: '全球除中国外最重要的高品位轻稀土矿山' }
        ]
      }
    },

    'rare-earth-heavy': {
      id: 'rare-earth-heavy',
      name: '中重稀土矿（离子吸附型）',
      symbol: 'HREE',
      category: 'rare',
      primaryVarietyId: 'dy-oxide',
      varietyIds: ['dy-oxide'],
      summary: '高性能耐高温永磁（Dy/Tb）与军工电子关键矿产，我国华南花岗岩风化壳离子吸附型矿床具有全球独特资源优势。',
      genesisTags: ['风化壳/砂矿型'],
      standards: [
        { code: '手册第一篇', title: '《新编矿山采矿设计手册》表 1-11-146', role: '龙南实例参考' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0462.5-2024', title: '“三率”指标要求 第5部分（含稀土）', role: '绿色浸出标准' }
      ],
      quickDigest: {
        mainType: '华南花岗岩风化壳离子吸附型中重稀土',
        gradeBrief: '离子相 TREO 边界 0.03%–0.05% / 工业 0.05%–0.08%',
        gridBrief: '浅钻网度 II 类 100 × 100 m（III 类 50 × 50 m）',
        scaleBrief: '大型 ≥ 5 万吨（离子吸附型 REO）'
      },
      depositTypes: [
        {
          name: '花岗岩风化壳离子吸附型中重稀土矿床',
          importance: '全球镝、铽、钇、钆等关键重稀土核心矿源',
          hostRock: '燕山期富重稀土黑云母花岗岩、花岗斑岩全风化壳',
          features: '稀土以水合阳离子态吸附于高岭石、埃洛石等黏土矿物表面，厚度一般 5–30 m，无须常规碎磨即可原地浸矿提取，但须严格防控氨氮/硫酸盐地下水污染。',
          examples: '江西赣州（龙南、寻乌、定南）、福建龙岩、广东河源、广西崇左/贺州、云南陇川'
        }
      ],
      genesis: {
        mechanism: '亚热带温暖湿润气候下，富稀土副矿物（磷钇矿、褐帘石、独居石）发生化学风化分解，释放出的 REE³⁺ 随大气降水下渗并被风化壳全风化层黏土矿物选择性离子交换吸附富集。',
        controls: '富含易风化稀土副矿物的花岗岩母岩、低山丘陵缓坡地貌（保存厚大风化壳）与亚热带雨量条件。',
        epoch: '燕山期（成岩成矿母岩）、第四纪（表生风化吸附成矿）',
        indicators: '厚大高岭土化花岗岩红壤全风化层、低缓山脊地形、稀土水系沉积物高配分异常。'
      },
      oreMinerals: {
        primary: ['离子吸附相（高岭石 / 埃洛石 / 伊利石载体）', '残余副矿物（磷钇矿、独居石）'],
        associated: ['高岭土', '石英砂', '少量铁锰氧化物']
      },
      indicators: {
        columns: ['项目', '一般参考指标（离子相）', '说明'],
        rows: [
          ['单工程边界品位（TREO 离子相）', '0.03%–0.05%', '龙南花岗岩风化壳实例 0.03%'],
          ['单工程最低工业品位（TREO 离子相）', '0.05%–0.08%', '龙南实例 0.05%'],
          ['最小可采厚度', '≥ 1.0 m', '剥采比及覆盖层需单独圈定'],
          ['夹石剔除厚度', '2.0–4.0 m', '区分全相与浸出离子相']
        ],
        associatedNote: '必须采用硫酸铵/硫酸镁浸出测定“离子相”品位（而非全岩消解“全相”品位），同时分析重稀土（Dy/Tb/Y）配分占比。',
        caveat: STANDARD_CAVEAT + ' 需严格遵循绿色原地浸矿环保与地下水防渗要求。'
      },
      scale: {
        unit: '万吨（REO 氧化物）',
        large: '≥ 5',
        medium: '0.5 ～ <5',
        small: '< 0.5',
        source: '行业常用离子型规模标准 / DZ/T 0400-2022',
        extra: '按可浸出离子相稀土氧化物总量核定。'
      },
      exploration: {
        mode: 'independent',
        basis: '华南离子吸附型稀土浅钻（赣南钻）勘查网度实践标准',
        methods: '以轻便冲击浅钻（赣南钻）按正方形网格穿透全风化层至半风化基岩，逐米分段取样并测浸出离子相与配分。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '缓丘大面积连续厚大风化壳，厚度与品位稳定。',
            strike: '200 m', dip: '200 m', strikeNum: 200, dipNum: 200,
            examples: '大面积平缓红壤风化壳矿区'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '常规低山丘陵风化壳，受山脊/冲沟切割中等。',
            strike: '100 m', dip: '100 m', strikeNum: 100, dipNum: 100,
            examples: '赣南龙南/寻乌主采矿段'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '地形起伏剧烈、风化壳薄且不连续，重稀土品位局部富集。',
            strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50,
            examples: '局部强切割陡坡矿段'
          }
        ],
        note: '水文地质与不透水基岩底板形态调查对原地浸矿集液率与环保防漏至关重要。'
      },
      distribution: {
        china: [
          { belt: '南岭离子型重稀土聚集区', provinces: '江西赣州、福建、广东、广西、湖南', types: '花岗岩风化壳离子吸附型', examples: '龙南（足洞重稀土）、寻乌、河源、崇左' },
          { belt: '滇西南风化壳带', provinces: '云南', types: '花岗岩风化壳型', examples: '陇川、腾冲' }
        ],
        global: [
          { region: '东南亚及南美潜在区', countries: '缅甸、老挝、越南、巴西、马来西亚', notes: '缅甸北部的离子型矿源近年成为我国重稀土重要进口来源' }
        ]
      }
    },

    zirconium: {
      id: 'zirconium',
      name: '锆矿（锆英石）',
      symbol: 'Zr',
      category: 'rare',
      primaryVarietyId: 'zirconium',
      varietyIds: ['zirconium'],
      summary: '核燃料包壳、陶瓷色釉料与耐火材料战略金属，全球以滨海锆英石砂矿为主，我国高度依赖进口澳洲等砂矿。',
      genesisTags: ['风化壳/砂矿型', '岩浆型'],
      standards: [
        { code: 'DZ/T 0203-2020', title: '矿产地质勘查规范 稀有金属类', role: '主执行规范' },
        { code: 'DZ/T 0208-2020', title: '矿产地质勘查规范 金属砂矿类', role: '滨海砂矿规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '滨海锆英石砂矿、风化壳型、碱性岩内生型',
        gradeBrief: '风化壳 ZrO₂ 边界 0.3% / 工业 0.8%；内生 3.0% / 8.0%',
        gridBrief: 'II 类 80–160 × 60–80 m（砂矿按勘探线）',
        scaleBrief: '大型 ≥ 20 万吨（锆英石矿物量）'
      },
      depositTypes: [
        {
          name: '滨海砂矿型锆英石（共生钛铁矿/独居石）',
          importance: '全球商业锆资源绝对主力（>90%）',
          hostRock: '第四系古/现代海滨沙丘、海滩重矿物砂层',
          features: '锆英石密度大、化学稳定、粒度均一，埋藏极浅易采选，常与钛铁矿、金红石、独居石共生综合回收。',
          examples: '海南万宁/文昌、广东湛江；国外：澳洲珀斯盆地、南非理查兹湾'
        },
        {
          name: '风化壳型与碱性岩内生型锆矿',
          importance: '原生资源潜力补充',
          hostRock: '碱性花岗岩/霞石正长岩及其风化残积层',
          features: '品位高（内生矿可达 ZrO₂ 3%–8%），常伴生铌、稀土、铪。',
          examples: '内蒙古巴尔哲、四川攀西（部分伴生）'
        }
      ],
      genesis: {
        mechanism: '富 Zr 碱性花岗岩/变质岩风化剥蚀后，抗风化锆英石随河流搬运至滨海地带，经波浪与沿岸流反复分选富集成重砂矿床。',
        controls: '中酸性/碱性母岩风化物源区、古海岸线阶地与沙坝地貌。',
        epoch: '古生代/中生代（内生母岩）、第四纪更新世—全新世（滨海砂矿）',
        indicators: '海滨砂层黑灰色钛铁矿—锆英石条带重砂晕、紫外灯下锆英石金黄色荧光特征。'
      },
      oreMinerals: {
        primary: ['锆英石 (ZrSiO₄)', '斜锆石 (ZrO₂，稀少)'],
        associated: ['铪 (Hf，必伴生)', '钛铁矿', '金红石', '独居石', '铌 (Nb)']
      },
      indicators: {
        columns: ['矿床类型', '边界品位 ZrO₂', '最低工业品位 ZrO₂', '最小可采 / 夹石剔除'],
        rows: [
          ['风化壳型锆矿床', '0.3%', '0.8%', '可采 0.8–1.5 m / —'],
          ['内生矿床', '3.0%', '8.0%', '可采 0.8–1.5 m / 剔除 2 m']
        ],
        associatedNote: '核级海绵锆必须严格脱除伴生铪（Hf）；滨海砂矿通常按钛铁矿、金红石、锆英石、独居石联合经济品位评价。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0203-2020 表 F.3。'
      },
      scale: {
        unit: '万吨（锆英石矿物量）',
        large: '≥ 20',
        medium: '5 ～ <20',
        small: '< 5',
        source: 'DZ/T 0400-2022',
        extra: '序号 41 锆矿以锆英石矿物资源量划分规模。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0203-2020 表 A.3 稀有金属内生矿床参考基本勘查工程间距',
        methods: '内生矿采用钻探与坑探结合；滨海砂矿采用螺旋浅钻/套管钻沿垂直海岸线勘探线取砂样做淘洗重砂分析。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大、形态规整的似层状矿体或广延滨海砂层。',
            strike: '160–200 m', dip: '120–160 m', strikeNum: 180, dipNum: 140,
            examples: '大型滨海古沙坝锆钛砂矿'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '中等复杂矿体，厚度和重砂含量局部变化。',
            strike: '80–160 m', dip: '60–80 m', strikeNum: 120, dipNum: 70,
            examples: '海南文昌/万宁锆钛砂矿部分段'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '形态不规则、透镜状或风化壳起伏大。',
            strike: '40–80 m', dip: '30–40 m', strikeNum: 60, dipNum: 35,
            examples: '内生脉状/小型富锆矿体'
          }
        ],
        note: '滨海砂矿勘查需同步关注海岸带生态保护红线与地下水淡咸界面。'
      },
      distribution: {
        china: [
          { belt: '琼粤桂滨海锆钛砂矿带', provinces: '海南、广东、广西', types: '滨海重砂矿', examples: '万宁、文昌、湛江' },
          { belt: '内蒙—东北碱性岩区', provinces: '内蒙古', types: '碱性花岗岩内生型', examples: '巴尔哲' }
        ],
        global: [
          { region: '澳洲与南非滨海砂矿带', countries: '澳大利亚、南非、塞内加尔、莫桑比克', notes: '供应全球约七成以上商品锆英砂' }
        ]
      }
    },

    niobium: {
      id: 'niobium',
      name: '铌矿',
      symbol: 'Nb',
      category: 'rare',
      primaryVarietyId: 'niobium',
      varietyIds: ['niobium'],
      summary: '高强低合金钢（铌铁）、航空高温合金与超导磁体关键稀有金属，国内资源以白云鄂博共生型为主。',
      genesisTags: ['岩浆型', '伟晶岩/盐湖型'],
      standards: [
        { code: 'DZ/T 0203-2020', title: '矿产地质勘查规范 稀有金属类', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '碳酸岩/碱性岩烧绿石型、花岗伟晶岩钽铌铁矿型',
        gradeBrief: '伟晶岩 (Ta,Nb)₂O₅ 0.012%–0.015% / 0.022%–0.026%',
        gridBrief: 'II 类 80–160 × 60–80 m',
        scaleBrief: '大型 ≥ 10 万吨（原生矿 Nb₂O₅）'
      },
      depositTypes: [
        {
          name: '碳酸岩—碱性岩型烧绿石/铌铁矿床',
          importance: '全球铌资源绝对主力（巴西阿拉夏式占 80%+）',
          hostRock: '碳酸岩、霓长岩、霞石正长岩及顶部红土风化壳',
          features: '规模巨大，风化壳型品位高（Nb₂O₅ 可达 1%–3%）；国内白云鄂博与湖北庙垭属低品位超大型共生矿。',
          examples: '内蒙古白云鄂博、湖北竹山庙垭；国外：巴西阿拉夏、加拿大尼奥贝克'
        },
        {
          name: '花岗伟晶岩型与碱性花岗岩型钽铌矿',
          importance: '铌钽综合回收重要来源',
          hostRock: '高演化钠长石化花岗伟晶岩脉、花岗岩体顶部',
          features: '常与锂、铍、铷、铯共生，以铌铁矿—钽铁矿系列产出。',
          examples: '新疆可可托海、江西宜春、湖南香花岭'
        }
      ],
      genesis: {
        mechanism: '高分异碱性/碳酸岩浆与极端演化过铝质花岗岩浆晚期作用使高场强元素 Nb、Ta 剧烈富集，结晶出烧绿石、铌铁矿、易解石等矿物。',
        controls: '深大裂谷碳酸岩杂岩体、高演化伟晶岩田结构分带与热液钠长石化蚀变。',
        epoch: '中元古代（白云鄂博）、志留—泥盆纪（庙垭）、中生代（可可托海/宜春）',
        indicators: 'Nb-Ta-REE-U-Th 化探异常、强烈钠长石化/云英岩化/霓长石化带。'
      },
      oreMinerals: {
        primary: ['烧绿石', '铌铁矿—钽铁矿', '易解石', '铌金红石'],
        associated: ['钽 (Ta₂O₅)', '稀土 (REO)', '铁 (Fe)', '锂/铍 (Li/Be)', '锆 (Zr)']
      },
      indicators: {
        columns: ['矿床类型', '边界品位', '最低工业品位', '最小可采 / 夹石剔除'],
        rows: [
          ['花岗伟晶岩型 (Ta,Nb)₂O₅', '0.012%–0.015%', '0.022%–0.026%', '可采 0.8–1.5 m / 剔除 2 m'],
          ['碳酸岩型独立铌矿 Nb₂O₅（参考）', '0.06%–0.10%', '0.12%–0.20%', '视选冶回收率论证']
        ],
        associatedNote: '摘自 DZ/T 0203-2020 表 F.4：Ta₂O₅/Nb₂O₅ ≥1.0 时单列高价值钽指标；铌矿床常伴生稀土与放射性元素。',
        caveat: STANDARD_CAVEAT + ' 低品位共生铌矿（如白云鄂博）须结合主矿选铁尾矿综合回收论证。'
      },
      scale: {
        unit: '万吨（原生矿 Nb₂O₅）',
        large: '≥ 10',
        medium: '1 ～ <10',
        small: '< 1',
        source: 'DZ/T 0400-2022',
        extra: '序号 37 原生铌矿以五氧化二铌总量计。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0203-2020 表 A.3 稀有金属内生矿床参考基本勘查工程间距',
        methods: '高精度 γ 测量与磁测圈定碳酸岩或伟晶岩群，系统钻探结合槽探/坑探控制分带。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大、矿化均匀的碳酸岩杂岩体或厚大岩钟。',
            strike: '160–200 m', dip: '120–160 m', strikeNum: 180, dipNum: 140,
            examples: '白云鄂博/庙垭主矿带'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '中等延展的伟晶岩脉带或碳酸岩体。',
            strike: '80–160 m', dip: '60–80 m', strikeNum: 120, dipNum: 70,
            examples: '新疆可可托海部分脉带'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '分支复杂、厚度变化大的薄伟晶岩脉。',
            strike: '40–80 m', dip: '30–40 m', strikeNum: 60, dipNum: 35,
            examples: '小型细脉伟晶岩钽铌矿'
          }
        ],
        note: '伟晶岩矿脉内部具有强烈结构分带特征，取样需垂直脉壁分段连续采集。'
      },
      distribution: {
        china: [
          { belt: '华北北缘—秦岭碳酸岩带', provinces: '内蒙古、湖北', types: '碳酸岩/铁铌稀土共生', examples: '白云鄂博、竹山庙垭' },
          { belt: '阿尔泰—华南伟晶岩带', provinces: '新疆、江西', types: '花岗伟晶岩/花岗岩型', examples: '可可托海、宜春 414' }
        ],
        global: [
          { region: '南美巴西与加拿大', countries: '巴西、加拿大', notes: '全球铌铁生产高度集中，巴西占比超过 85%' }
        ]
      }
    },

    beryllium: {
      id: 'beryllium',
      name: '铍矿（绿柱石）',
      symbol: 'Be',
      category: 'rare',
      primaryVarietyId: 'beryllium',
      varietyIds: ['beryllium'],
      summary: '航空航天惯导部件、核反应堆中子慢化/反射材料与高弹性铍铜合金关键轻金属，主要产自花岗伟晶岩与热液脉。',
      genesisTags: ['伟晶岩/盐湖型', '热液脉型'],
      standards: [
        { code: 'DZ/T 0203-2020', title: '矿产地质勘查规范 稀有金属类', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '花岗伟晶岩绿柱石型、气成—热液脉型、碱性花岗岩型',
        gradeBrief: '伟晶岩机选 BeO 边界 0.04%–0.06% / 工业 0.08%–0.12%',
        gridBrief: 'II 类 80–160 × 60–80 m',
        scaleBrief: '大型 ≥ 10,000 吨（BeO 量）'
      },
      depositTypes: [
        {
          name: '花岗伟晶岩型绿柱石矿床',
          importance: '我国与全球传统重要矿源',
          hostRock: '富挥发分分带型花岗伟晶岩脉（细粒钠长石带/石英白云母带）',
          features: '常与锂辉石、铌钽铁矿、铯榴石共生；粗晶绿柱石（>0.5 cm）适于手选。',
          examples: '新疆可可托海 3 号脉、大红柳滩、四川甲基卡、内蒙古苏尼特左旗'
        },
        {
          name: '气成—热液钨铍/夕卡岩型与碱性花岗岩型',
          importance: '大型机选铍矿潜在主力',
          hostRock: '云英岩化花岗岩、钨铍石英脉、碳酸盐岩夕卡岩',
          features: '可呈条纹岩/网脉带形式产出，常含硅铍石、羟硅铍石、金绿宝石。',
          examples: '湖南香花岭、云南麻栗坡、浙江青田（热液型）'
        }
      ],
      genesis: {
        mechanism: '高演化花岗岩浆晚阶段挥发分（F、Li、B）富集，Be 在碱性/氟络合物中迁移，在伟晶岩结晶分带或气成—热液蚀变交代带沉淀绿柱石与铍硅酸盐矿物。',
        controls: '造山带伟晶岩矿田、隐伏高氟花岗岩岩穹顶部及云英岩化断裂裂隙。',
        epoch: '印支—燕山期（可可托海/甲基卡/南岭香花岭）',
        indicators: '粗大六方柱状淡绿/蓝绿绿柱石露头、云英岩化与萤石化晕、Be-Li-F-W 化探异常。'
      },
      oreMinerals: {
        primary: ['绿柱石 (Be₃Al₂Si₆O₁₈)', '羟硅铍石', '硅铍石', '金绿宝石'],
        associated: ['锂 (Li₂O)', '铌/钽 (Nb/Ta)', '钨/锡 (W/Sn)', '萤石 (CaF₂)', '长石/白云母']
      },
      indicators: {
        columns: ['矿床类型', '机选 BeO 边界 / 工业', '手选绿柱石边界 / 工业', '最小可采 / 夹石剔除'],
        rows: [
          ['气成—热液矿床', '0.04%–0.06% / 0.08%–0.12%', '0.05%–0.10% / 0.2%–0.7%', '可采 0.8–1.5 m / 剔除 2 m'],
          ['花岗伟晶岩型矿床', '0.04%–0.06% / 0.08%–0.12%', '0.05%–0.10% / 0.2%–0.7%', '可采 0.8–1.5 m / 剔除 2 m'],
          ['碱性长石花岗岩型', '0.05%–0.07% / 0.10%–0.14%', '—', '可采 1.0–1.5 m / 剔除 4 m']
        ],
        associatedNote: '摘自 DZ/T 0203-2020 表 F.1：绿柱石粒径 >0.5 cm 且矿物品位在 0.1%–0.2% 以上时适于手选。',
        caveat: STANDARD_CAVEAT + ' 铍及其粉尘具高毒性，勘查采样与选冶试验须严格执行职业卫生防护规范。'
      },
      scale: {
        unit: '吨（BeO 量）',
        large: '≥ 10,000',
        medium: '2,000 ～ <10,000',
        small: '< 2,000',
        source: 'DZ/T 0400-2022',
        extra: '序号 39 铍矿以氧化铍总量划分规模。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0203-2020 表 A.3 稀有金属内生矿床参考基本勘查工程间距',
        methods: '野外可用便携式 γ—中子铍测仪筛查异常，结合伟晶岩分带编录、钻探与坑探刻槽取样。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大、矿化均匀的岩钟状伟晶岩体或碱性花岗岩。',
            strike: '160–200 m', dip: '120–160 m', strikeNum: 180, dipNum: 140,
            examples: '大型碱长花岗岩型铍矿'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '分带清晰的伟晶岩主脉群。',
            strike: '80–160 m', dip: '60–80 m', strikeNum: 120, dipNum: 70,
            examples: '可可托海 3 号脉、甲基卡部分富铍脉'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '狭长薄脉或极不规则气成—热液云英岩脉。',
            strike: '40–80 m', dip: '30–40 m', strikeNum: 60, dipNum: 35,
            examples: '小型石英—绿柱石脉'
          }
        ],
        note: '同一伟晶岩脉常兼有手选粗晶与机选细晶矿石，勘查评价时须分别圈定与估算资源量。'
      },
      distribution: {
        china: [
          { belt: '阿尔泰—西昆仑—川西伟晶岩带', provinces: '新疆、四川', types: '花岗伟晶岩型', examples: '可可托海、大红柳滩、甲基卡' },
          { belt: '南岭—滇东南锡钨铍带', provinces: '湖南、云南、广东', types: '气成—热液、夕卡岩型', examples: '香花岭、麻栗坡' }
        ],
        global: [
          { region: '北美与中亚', countries: '美国（犹他州斯波山羟硅铍石）、哈萨克斯坦、巴西', notes: '美国斯波山是全球最大现代工业级铍矿基地' }
        ]
      }
    },

    germanium: {
      id: 'germanium',
      name: '锗（煤型/伴生稀散）',
      symbol: 'Ge',
      category: 'nonferrous',
      primaryVarietyId: 'germanium',
      varietyIds: ['germanium'],
      summary: '红外光学、光纤通信与卫星光伏核心稀散金属，我国产量居全球首位，主要源自褐煤型独立锗矿及碳酸盐岩型铅锌伴生。',
      genesisTags: ['共伴生稀散', '沉积/层控型'],
      standards: [
        { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '主评价依据' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' },
        { code: 'DZ/T 0462.5-2024', title: '“三率”指标要求 第5部分（含锗）', role: '开发利用标准' }
      ],
      quickDigest: {
        mainType: '新生代褐煤型锗矿 · 铅锌硫化物伴生锗',
        gradeBrief: '伴生 Ge ≥0.001%–0.002% · 煤型独立 Ge ≥0.01%',
        gridBrief: '伴生随铅锌网度；煤型随褐煤勘查网度加密查定',
        scaleBrief: '大型 ≥ 200 吨（Ge 金属量）'
      },
      depositTypes: [
        {
          name: '新生代断陷盆地褐煤型锗矿',
          importance: '我国独立高品位锗资源核心来源',
          hostRock: '第三系断陷盆地褐煤层与含煤粉砂岩',
          features: '有机质吸附富集形成高品位层状煤型锗矿（Ge 0.01%–0.1%），经燃煤烟灰富集提取。',
          examples: '云南临沧、内蒙古乌兰图嘎、内蒙古胜利煤田'
        },
        {
          name: '碳酸盐岩型铅锌矿伴生锗',
          importance: '重要持续副产来源',
          hostRock: '震旦—古生界白云岩/灰岩 MVT 与热液铅锌矿',
          features: 'Ge⁴⁺ 类质同像进入富铁闪锌矿晶格，随锌冶炼烟尘与湿法浸出渣回收。',
          examples: '云南会泽、贵州赫章、内蒙古赤峰部分铅锌矿'
        }
      ],
      genesis: {
        mechanism: '热泉淋滤花岗岩基底释放锗离子进入含煤泥炭沼泽被腐殖酸络合吸附成煤型锗矿；低温热液体系下 Ge 亲硫进入闪锌矿。',
        controls: '基底富锗花岗岩物源、同沉积断陷褐煤盆地与碳酸盐岩型富锗铅锌矿带。',
        epoch: '古新世—中新世（煤型锗）、中生代（铅锌伴生锗）',
        indicators: '褐煤层灰分光谱/ICP-MS 筛查、富锗闪锌矿共生硫砷铅锌特征。'
      },
      oreMinerals: {
        primary: ['有机腐殖锗（褐煤型）', '含锗闪锌矿', '硫锗银矿（罕见）'],
        associated: ['锌 (Zn)', '铅 (Pb)', '镉 (Cd)', '镓 (Ga)', '褐煤/硅藻土']
      },
      indicators: {
        columns: ['类型', '参考品位指标', '回收途径'],
        rows: [
          ['褐煤型独立锗矿', 'Ge ≥ 0.01%（工业参考）', '燃煤烟灰富集冶炼'],
          ['铅锌矿伴生锗', 'Ge ≥ 0.001%–0.002%', '锌冶炼湿法浸出渣/烟灰'],
          ['铜矿伴生锗', 'Ge ≥ 0.001%', '铜精矿副产回收']
        ],
        associatedNote: '摘自 GB/T 25283-2023 A.3.3.2 与 DZ/T 0400-2022 序号 61。',
        caveat: STANDARD_CAVEAT + ' 褐煤型锗矿需结合煤层灰分与燃烧烟灰锗富集比综合论证。'
      },
      scale: {
        unit: '吨（Ge 金属量）',
        large: '≥ 200',
        medium: '50 ～ <200',
        small: '< 50',
        source: 'DZ/T 0400-2022',
        extra: '序号 61 锗矿以可回收锗金属量核定规模。'
      },
      exploration: {
        mode: 'associated',
        basis: '无独立 DZ/T 勘查规范；随铅锌矿或褐煤勘查网度同步控制',
        methods: '在主矿种组合分析中系统测定 Ge，煤型锗矿需逐分层采煤心样并测定灰分含锗量。',
        carrierLinks: [
          { label: '锌矿地质档案', varietyId: 'zn', reason: '碳酸盐岩型铅锌伴生锗主载体' },
          { label: '铅矿地质档案', varietyId: 'pb', reason: '铅锌矿山同步综合评价' }
        ],
        note: '云南临沧与内蒙古乌兰图嘎为我国最具代表性的煤型锗矿山。'
      },
      distribution: {
        china: [
          { belt: '滇西与内蒙古褐煤锗区', provinces: '云南、内蒙古', types: '褐煤型锗矿', examples: '临沧、乌兰图嘎' },
          { belt: '川滇黔铅锌伴生锗区', provinces: '云南、贵州', types: 'MVT/热液铅锌伴生', examples: '会泽、赫章' }
        ],
        global: [
          { region: '北美与俄罗斯', countries: '美国、加拿大、俄罗斯', notes: '以锌冶炼副产和煤灰提取为主，产量规模远小于中国' }
        ]
      }
    },

    selenium: {
      id: 'selenium',
      name: '硒（铜伴生稀散）',
      symbol: 'Se',
      category: 'nonferrous',
      primaryVarietyId: 'selenium',
      varietyIds: ['selenium'],
      summary: '玻璃脱色、电解锰添加剂、光伏薄膜（CIGS）与医药农业关键稀散元素，全球精炼硒几乎全部副产自电解铜阳极泥。',
      genesisTags: ['共伴生稀散', '斑岩型', '夕卡岩型'],
      standards: [
        { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '主评价依据' },
        { code: 'DZ/T 0214-2020', title: '铜、铅、锌、银、镍、钼勘查规范', role: '伴生参考指标' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '斑岩/夕卡岩铜矿与铜镍硫化物伴生硒',
        gradeBrief: '伴生综合评价参考 Se ≥ 0.001%–0.002%',
        gridBrief: '无独立网度，随铜/镍主矿产同步控制',
        scaleBrief: '大型 ≥ 500 吨（Se 金属量）'
      },
      depositTypes: [
        {
          name: '斑岩型/夕卡岩型铜矿伴生硒',
          importance: '全球精炼硒核心主力来源',
          hostRock: '中酸性斑岩体及碳酸盐岩接触带硫化物矿体',
          features: '硒类质同像置换硫进入黄铜矿与黄铁矿，电解铜精炼时高度富集于阳极泥（可达 2%–10%）。',
          examples: '江西德兴、安徽铜陵、云南东川、西藏玉龙/驱龙'
        },
        {
          name: '岩浆型硫化铜镍矿伴生硒',
          importance: '我国特征伴生富集类型',
          hostRock: '基性—超基性杂岩体底部硫化物矿体',
          features: '常与碲、铂族、钴共生，是铜镍硫化物矿床的特征伴生元素组合。',
          examples: '甘肃金川、青海夏日哈木、新疆喀拉通克'
        }
      ],
      genesis: {
        mechanism: '亲硫类硫元素，在高温岩浆硫化物与斑岩热液成矿作用中置换 S²⁻ 进入黄铜矿、斑铜矿、黄铁矿晶格。',
        controls: '主载体铜矿/铜镍矿成矿系统与硫化物总量。',
        epoch: '元古代（金川）、燕山期（德兴/铜陵）、喜马拉雅期（藏东斑岩铜）',
        indicators: '铜精矿与电解阳极泥多元素分析；矿区 Se-Te-Au-Ag 异常组合。'
      },
      oreMinerals: {
        primary: ['含硒黄铜矿', '含硒黄铁矿', '硒铜矿/硒铅矿（微粒）'],
        associated: ['铜 (Cu)', '碲 (Te)', '金/银 (Au/Ag)', '镍 (Ni)', '铂族']
      },
      indicators: {
        columns: ['载体矿床', '伴生参考指标 Se', '回收去向'],
        rows: [
          ['铜矿伴生硒', '≥ 0.001%–0.002%', '电解铜精炼阳极泥'],
          ['镍矿伴生硒（DZ/T 0214 表 F.8）', '≥ 6 g/t（0.0006%）', '铜镍冶炼阳极泥/烟气'],
          ['多金属硫化物伴生', '≥ 0.001%', '硫酸焙烧泥与阳极泥']
        ],
        associatedNote: '摘自 GB/T 25283-2023 A.3.3.2 与 DZ/T 0214-2020 表 F.2/F.8。',
        caveat: STANDARD_CAVEAT + ' 硒无独立工业矿床网度，按主矿种冶炼阳极泥产量与回收率评价。'
      },
      scale: {
        unit: '吨（Se 金属量）',
        large: '≥ 500',
        medium: '100 ～ <500',
        small: '< 100',
        source: 'DZ/T 0400-2022',
        extra: '序号 68 硒矿以伴生金属总量核定规模。'
      },
      exploration: {
        mode: 'associated',
        basis: '无独立勘查网度；随铜/镍主矿产网度同步控制',
        methods: '系统采集主矿产组合分析样测定 Se/Te，配合选矿试验测定铜精矿中硒的回收分配率。',
        carrierLinks: [
          { label: '铜矿地质档案', varietyId: 'cu', reason: '电解铜阳极泥为最主要来源' },
          { label: '镍矿地质档案', varietyId: 'ni', reason: '岩浆铜镍硫化物特征伴生元素' }
        ],
        note: '硒常与碲（Te）共生于铜阳极泥中，可联合回收提高综合效益。'
      },
      distribution: {
        china: [
          { belt: '长江中下游—赣东北铜硒区', provinces: '江西、安徽、湖北', types: '斑岩/夕卡岩铜伴生', examples: '德兴、铜陵、大冶' },
          { belt: '河西走廊与西南铜镍区', provinces: '甘肃、云南、西藏', types: '铜镍/斑岩铜伴生', examples: '金川、东川、驱龙' }
        ],
        global: [
          { region: '环太平洋与欧洲精炼铜带', countries: '日本、德国、比利时、智利、加拿大', notes: '精炼硒产出与大型铜冶炼厂布局高度重合' }
        ]
      }
    },

    rhenium: {
      id: 'rhenium',
      name: '铼（斑岩钼伴生稀散）',
      symbol: 'Re',
      category: 'nonferrous',
      primaryVarietyId: 'rhenium',
      varietyIds: ['rhenium'],
      summary: '“航空发动机黄金”——单晶高温合金涡轮叶片与石油重整催化剂不可替代的极端稀缺金属，主要赋存于斑岩铜钼矿辉钼矿中。',
      genesisTags: ['共伴生稀散', '斑岩型'],
      standards: [
        { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '主评价依据' },
        { code: 'DZ/T 0214-2020', title: '铜、铅、锌、银、镍、钼勘查规范', role: '钼矿伴生参考' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '斑岩型铜钼矿辉钼矿伴生铼',
        gradeBrief: '伴生参考 Re ≥ 0.0001%（1 g/t），辉钼矿精矿富集达百—千 ppm',
        gridBrief: '无独立网度，随斑岩铜/钼主矿产网度同步控制',
        scaleBrief: '大型 ≥ 50 吨（Re 金属量）'
      },
      depositTypes: [
        {
          name: '斑岩型铜—钼矿床辉钼矿伴生铼',
          importance: '全球商业铼资源绝对主力来源',
          hostRock: '钙碱性中酸性斑岩体及石英网脉蚀变带',
          features: 'Re⁴⁺ 离子半径与 Mo⁴⁺ 几乎一致，高度富集于辉钼矿晶格（尤以斑岩铜钼矿比单一斑岩钼矿更高，常达 100–1000+ g/t）。',
          examples: '内蒙古乌努格吐山、西藏驱龙/玉龙、陕西金堆城、安徽沙坪沟、河南栾川'
        },
        {
          name: '砂岩型铜矿伴生铼',
          importance: '次要特色伴生来源（如哈萨克斯坦杰兹卡兹甘）',
          hostRock: '含铜砂页岩沉积建造',
          features: '以微细硫化铼铜矿物产于铜矿石中，随铜冶炼烟气回收。',
          examples: '国外：哈萨克斯坦、波兰'
        }
      ],
      genesis: {
        mechanism: '亲硫—亲辉钼矿高场强元素，在氧化性钙碱性斑岩岩浆热液体系中与 Mo、Cu 同步富集并进入辉钼矿晶格替代 Mo⁴⁺。',
        controls: '岛弧/陆缘弧斑岩铜钼成矿系统与高氧逸度钙碱性岩浆。',
        epoch: '燕山期（金堆城/乌努格吐山）、喜马拉雅期（西藏驱龙/玉龙）',
        indicators: '单矿物辉钼矿精矿 Re 含量测定是查明伴生铼工业价值的核心判据。'
      },
      oreMinerals: {
        primary: ['含铼辉钼矿（唯一主要工业载体）', '辉铼矿（极罕见）'],
        associated: ['钼 (MoS₂)', '铜 (Cu)', '硒 (Se)', '碲 (Te)', '金 (Au)']
      },
      indicators: {
        columns: ['载体矿床', '伴生参考指标 Re', '备注'],
        rows: [
          ['斑岩铜钼矿伴生铼', '原矿 ≥ 0.0001%（1 g/t）', '辉钼矿单矿物常达数百至千 g/t'],
          ['单一钼矿伴生铼', '≥ 0.0001%', '钼精矿焙烧淋洗烟气提取高铼酸铵']
        ],
        associatedNote: '摘自 GB/T 25283-2023 A.3.3.2 与 E.1 及 DZ/T 0400-2022 序号 66。',
        caveat: STANDARD_CAVEAT + ' 需通过辉钼矿单矿物分析与焙烧烟气捕集试验确认实际回收率。'
      },
      scale: {
        unit: '吨（Re 金属量）',
        large: '≥ 50',
        medium: '5 ～ <50',
        small: '< 5',
        source: 'DZ/T 0400-2022',
        extra: '序号 66 铼矿以伴生金属量核定规模。'
      },
      exploration: {
        mode: 'associated',
        basis: '无独立勘查网度；随斑岩铜/钼矿网度同步控制',
        methods: '除全岩组合样外，必须分矿段分选纯净辉钼矿单矿物测定 Re 含量以评估经济贡献。',
        carrierLinks: [
          { label: '钼矿地质档案', varietyId: 'moly-conc', reason: '辉钼矿为铼唯一核心载体' },
          { label: '铜矿地质档案', varietyId: 'cu', reason: '斑岩铜钼矿床铼富集度更高' }
        ],
        note: '国内外高铼铜钼矿山在钼精矿焙烧阶段均配套建设酸洗回收高铼酸铵车间。'
      },
      distribution: {
        china: [
          { belt: '东秦岭—大兴安岭—藏东铜钼铼带', provinces: '陕西、内蒙古、西藏、河南、安徽', types: '斑岩铜钼/钼矿伴生', examples: '乌努格吐山、驱龙、金堆城、沙坪沟' }
        ],
        global: [
          { region: '南美安第斯与北美斑岩带', countries: '智利、美国、波兰、哈萨克斯坦', notes: '智利依托巨型斑岩铜钼矿供应全球半数以上铼产量' }
        ]
      }
    },

    'pyrite-sulfur': {
      id: 'pyrite-sulfur',
      name: '硫铁矿与自然硫',
      symbol: 'S',
      category: 'nonmetal',
      primaryVarietyId: 'sulfur',
      varietyIds: ['sulfur'],
      summary: '硫酸、磷肥及新能源磷酸铁核心基础化工原料，国内兼有大型沉积改造型硫铁矿与天然气/炼厂伴生硫磺。',
      genesisTags: ['沉积/层控型', '热液脉型'],
      standards: [
        { code: 'DZ/T 0210-2020', title: '矿产地质勘查规范 硫铁矿', role: '主执行规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '沉积改造型硫铁矿、火山岩型、多金属伴生及油气硫',
        gradeBrief: '硫铁矿边界 S 8.00% / 最低工业 14.00%',
        gridBrief: 'II 类 100–200 × 100 m',
        scaleBrief: '硫铁矿大型 ≥ 3,000 万t（矿石）；自然硫 ≥ 500 万t（S）'
      },
      depositTypes: [
        {
          name: '沉积变质/改造型层状硫铁矿',
          importance: '我国独立硫铁矿最主要且规模最大类型',
          hostRock: '震旦—寒武纪碳硅质岩、白云岩与页岩建造',
          features: '矿体呈巨厚层状稳定延伸，含硫品位高（20%–35%），有害杂质砷/氟较低，适宜大规模采选。',
          examples: '广东云浮、内蒙古炭窑口、四川叙永'
        },
        {
          name: '陆相火山岩型与夕卡岩多金属伴生硫铁矿',
          importance: '华东硫酸及铁硫综合利用支柱',
          hostRock: '中生代火山碎屑岩及铜铁夕卡岩接触带',
          features: '常与磁铁矿、黄铜矿、铅锌共生，选矿副产高品位硫精砂。',
          examples: '安徽马鞍山向山、安徽铜陵新桥、江西城门山'
        },
        {
          name: '自然硫与高含硫天然气/石油炼厂硫磺',
          importance: '现代商品硫磺（S）最主要市场供给来源',
          hostRock: '膏盐层生物化学还原带 / 高含硫油气田净化装置',
          features: '纯度高（>99.5%），直接影响全球硫磺与硫酸价格周期。',
          examples: '川东北普光气田净化硫磺、中东及加拿大油气副产'
        }
      ],
      genesis: {
        mechanism: '古陆缘缺氧盆地硫酸盐细菌还原沉淀形成沉积硫铁矿；岩浆热液火山活动在断裂与接触带形成火山岩/夕卡岩黄铁矿；油气脱硫（克劳斯法）产出工业商品硫磺。',
        controls: '缺氧黑色岩系、火山洼地断裂与多金属夕卡岩接触带。',
        epoch: '震旦—寒武纪/石炭纪（沉积型）、燕山期（火山/夕卡岩型）',
        indicators: '地表厚大红褐色铁帽（褐铁矿氧化壳）、酸性矿坑水与高极化率激发极化异常（IP）。'
      },
      oreMinerals: {
        primary: ['黄铁矿 (FeS₂)', '磁黄铁矿', '自然硫 (S)'],
        associated: ['铁 (Fe)', '铜 (Cu)', '铅/锌 (Pb/Zn)', '金/银 (Au/Ag)', '钴 (Co)']
      },
      indicators: {
        columns: ['项目', '一般指标限值（硫铁矿）', '备注 / 工艺限制'],
        rows: [
          ['边界品位（S）', '8.00%', '矿石中有效硫计'],
          ['最低工业品位（S）', '14.00%', '—'],
          ['最小可采 / 夹石剔除厚度', '0.70–2.00 m / 1.00–2.00 m', '视矿体倾角与采法确定'],
          ['有害组分（As / F）上限', 'As ≤0.10%–0.20% / F ≤0.05%–0.10%', '区分酸洗/水洗制酸流程']
        ],
        associatedNote: '摘自 DZ/T 0210-2020 表 E.1；伴生铜/铅/锌/金/银须按表 F.1 综合评价。',
        caveat: STANDARD_CAVEAT + ' 需严格查明 As、F、Pb、Zn、C 等影响焙烧制酸与尾渣炼铁的有害组分。'
      },
      scale: {
        unit: '万吨',
        large: '硫铁矿 ≥3,000（矿石）/ 自然硫 ≥500（S）',
        medium: '硫铁矿 200–3,000 / 自然硫 100–500',
        small: '硫铁矿 <200 / 自然硫 <100',
        source: 'DZ/T 0400-2022',
        extra: '序号 73 自然硫与序号 74 硫铁矿分列划分。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0210-2020 表 D.1 硫铁矿型和多金属型基本勘查工程间距（控制资源量）',
        methods: '激发极化法（IP）结合磁法圈定硫化物富集带，钻探验证并系统分析有效硫与有害杂质。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模大、层状稳定连续的沉积型硫铁矿。',
            strike: '200–300 m', dip: '100–200 m', strikeNum: 250, dipNum: 150,
            examples: '广东云浮主矿体'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '规模大中型、形态中等复杂的似层状或火山岩型矿体。',
            strike: '100–200 m', dip: '100 m', strikeNum: 150, dipNum: 100,
            examples: '安徽马鞍山向山硫铁矿'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '小透镜状、脉状或构造破坏强烈的多金属伴生矿体。',
            strike: '50–100 m', dip: '50–100 m', strikeNum: 75, dipNum: 75,
            examples: '复杂夕卡岩伴生硫铁矿'
          }
        ],
        note: '煤系沉积型硫铁矿基本间距见表 D.1 后半部分，可适当放宽。'
      },
      distribution: {
        china: [
          { belt: '粤西与长江中下游硫铁矿带', provinces: '广东、安徽、江西', types: '沉积改造/火山/夕卡岩', examples: '云浮、向山、铜陵新桥' },
          { belt: '西南与华北', provinces: '四川、内蒙古', types: '沉积型/气田伴生硫磺', examples: '叙永、炭窑口、普光气田' }
        ],
        global: [
          { region: '中东、北美与俄罗斯', countries: '沙特、阿联酋、加拿大、俄罗斯、哈萨克斯坦', notes: '油气副产硫磺绝对主力出口区，直接主导国际硫磺定价' }
        ]
      }
    },

    potash: {
      id: 'potash',
      name: '钾盐（氯化钾 / 光卤石）',
      symbol: 'KCl',
      category: 'nonmetal',
      primaryVarietyId: 'potash',
      varietyIds: ['potash'],
      summary: '粮食安全核心三大化肥原料之一，我国以青海察尔汗、新疆罗布泊现代盐湖晶间卤水与固体钾盐为主。',
      genesisTags: ['伟晶岩/盐湖型', '沉积/层控型'],
      standards: [
        { code: 'DZ/T 0212.2-2020', title: '盐类 第2部分：现代盐湖盐类', role: '主执行规范' },
        { code: 'DZ/T 0212.3-2020', title: '盐类 第3部分：古代固体盐类', role: '固体钾盐规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '现代盐湖晶间卤水/光卤石、古代海相固体钾石盐',
        gradeBrief: '盐湖卤水 KCl 边界 0.5%–1.0% / 工业 1.0%–2.0%',
        gridBrief: '现代盐湖 II 类 1–2 × 1–2 km',
        scaleBrief: '大型 ≥ 1,000 万吨（固态 KCl）'
      },
      depositTypes: [
        {
          name: '现代盐湖晶间卤水与光卤石矿床',
          importance: '我国氯化钾与硫酸钾绝对主力矿源',
          hostRock: '第四系内陆封闭干旱盆地盐湖晶间孔隙卤水与蒸发岩',
          features: '面积广袤、厚度稳定，常与锂（LiCl）、硼（B₂O₃）、镁（MgCl₂）、钠盐共生，盐田日晒—冷分解浮选工艺成熟。',
          examples: '青海察尔汗、大浪滩、新疆罗布泊（硫酸钾为主）'
        },
        {
          name: '古代海相固体钾石盐 / 杂卤石矿床',
          importance: '全球氯化钾绝对主导类型（加拿大/俄罗斯/老挝）',
          hostRock: '古代海相蒸发岩膏盐建造（石盐—硬石膏—钾石盐）',
          features: '储量巨大、品位高（KCl 15%–30%），适宜地下房柱法机械化采矿或水溶开采。',
          examples: '云南江城勐野井、川东杂卤石；国外：加拿大萨省、俄罗斯乌拉尔、白俄罗斯、老挝万象'
        }
      ],
      genesis: {
        mechanism: '干旱极端蒸发条件下，富含 K⁺、Mg²⁺、Cl⁻、SO₄²⁻ 的陆相封闭盆地或海湾卤水发生阶段性浓缩结晶（石盐→光卤石/钾石盐→水氯镁石），并保存于晶间孔隙或地层封盖之下。',
        controls: '高海拔/中低纬度干旱封闭构造盆地、长期蒸发浓缩水文平衡与上覆不透水泥盐盖层。',
        epoch: '白垩—古近纪（勐野井/老挝）、第四纪更新世—全新世（柴达木/罗布泊）',
        indicators: '地表盐壳/盐丘地貌、高电导率低阻含卤层、水化学 K⁺/Na⁺ 高值异常。'
      },
      oreMinerals: {
        primary: ['钾石盐 (KCl)', '光卤石 (KCl·MgCl₂·6H₂O)', '杂卤石', '钾盐卤水'],
        associated: ['锂盐 (LiCl)', '镁盐 (MgCl₂)', '硼 (B₂O₃)', '石盐 (NaCl)', '溴/碘']
      },
      indicators: {
        columns: ['矿石/卤水类型', '边界品位 KCl', '最低工业品位 KCl', '厚度 / 备注'],
        rows: [
          ['现代盐湖卤水（综合利用）', '0.5%–1.0%', '1.0%–2.0%', '须测定给水度与动态补给'],
          ['古代/现代固体钾盐', '6%–8%', '10%–12%', '可采厚 1–2 m，注意易溶蚀']
        ],
        associatedNote: '现代盐湖卤水必须结合给水度（μ）、水化学相图及蒸发晒盐试验确定可采资源量（DZ/T 0212.2-2020）。',
        caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0212.2-2020 与盐类矿产勘查通行指标。'
      },
      scale: {
        unit: '万吨（固态 KCl）',
        large: '≥ 1,000',
        medium: '100 ～ <1,000',
        small: '< 100',
        source: 'DZ/T 0400-2022',
        extra: '序号 75 固态钾盐以 KCl 量计；卤水另计孔隙卤水资源量。'
      },
      exploration: {
        mode: 'independent',
        basis: '现代盐湖钾盐基本勘查工程间距（km 级大网格，DZ/T 0212.2-2020 参照）',
        methods: '盐湖采用浅钻/水文观测井+抽水试验测给水度，配合地球物理电测深圈定卤水含水层边界与动态监测。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '巨型平缓连续盐湖卤水含水层，水化学稳定。',
            strike: '2–4 km', dip: '2–4 km', strikeNum: 3000, dipNum: 3000,
            examples: '察尔汗盐湖大面积晶间卤水区'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '湖盆岩性相变较明显或含不连续泥盐隔层。',
            strike: '1–2 km', dip: '1–2 km', strikeNum: 1500, dipNum: 1500,
            examples: '罗布泊、大浪滩盐湖部分区段'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '边界起伏剧烈或固液转化剧烈区段。',
            strike: '0.5–1 km', dip: '0.5–1 km', strikeNum: 750, dipNum: 750,
            examples: '小型山间盆地盐湖或复杂边界区'
          }
        ],
        note: '古代固体钾盐矿床（DZ/T 0212.3-2020）采用 400–800 m 级钻探网度并结合地震物探控制顶底板构造。'
      },
      distribution: {
        china: [
          { belt: '柴达木与罗布泊盐湖钾盐区', provinces: '青海、新疆', types: '现代盐湖晶间卤水/光卤石', examples: '察尔汗、大浪滩、罗布泊' },
          { belt: '西南固体钾盐区', provinces: '云南、四川', types: '古代固体钾石盐/杂卤石', examples: '江城勐野井、川东' }
        ],
        global: [
          { region: '北美、东欧与东南亚', countries: '加拿大、俄罗斯、白俄罗斯、老挝', notes: '加拿大与俄白联盟掌控全球海运钾肥主要定价权，老挝成为中国海外钾肥重要基地' }
        ]
      }
    },

    boron: {
      id: 'boron',
      name: '硼矿（硼镁石 / 硼砂）',
      symbol: 'B₂O₃',
      category: 'nonmetal',
      primaryVarietyId: 'boric-acid',
      varietyIds: ['boric-acid'],
      summary: '玻璃纤维、电子显示玻璃、永磁材料（NdFeB）与核吸收剂关键非金属原料，国内以辽吉古元古界硼镁石与青藏盐湖硼为主。',
      genesisTags: ['沉积/层控型', '伟晶岩/盐湖型'],
      standards: [
        { code: 'DZ/T 0211-2020', title: '矿产地质勘查规范 重晶石、毒重石、萤石、硼', role: '主执行规范' },
        { code: 'DZ/T 0212.2-2020', title: '盐类 第2部分：现代盐湖盐类', role: '盐湖硼矿规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '沉积变质硼镁石型（辽吉）、盐湖柱硼镁石/硼砂卤水型',
        gradeBrief: '内生硼矿 B₂O₃ 边界 3% / 最低工业 5%',
        gridBrief: 'II 类 50–100 × 50–100 m',
        scaleBrief: '大型 ≥ 50 万吨（内生 B₂O₃）'
      },
      depositTypes: [
        {
          name: '沉积变质再造内生硼镁石矿床',
          importance: '我国固体硼矿传统主产类型（辽东世界知名）',
          hostRock: '古元古代辽河群电气变粒岩—富镁大理岩含硼建造',
          features: '矿体呈似层状、透镜状或扁豆状产于富镁碳酸盐岩中，以硼镁石、硼镁铁矿为主，B₂O₃ 多 6%–15%。',
          examples: '辽宁凤城翁泉沟、宽甸砖庙子、吉林集安'
        },
        {
          name: '现代盐湖固体硼矿与含硼卤水',
          importance: '我国未来可持续增产战略基地（青藏高原）',
          hostRock: '第四系火山—地热活动区盐湖沉积层及卤水',
          features: '以柱硼镁石、钠硼解石、硼砂产出，多与锂、钾、镁共生综合开发。',
          examples: '青海大柴旦、东/西台吉乃尔、西藏扎仓茶卡、班戈错'
        }
      ],
      genesis: {
        mechanism: '古元古代富硼火山—热泉蒸发沉积经区域变质与混合岩化再造富集成内生硼镁石矿床；青藏高原现代火山热泉将 B 淋滤补给封闭盐湖形成柱硼镁石/硼砂矿。',
        controls: '古元古代富镁大理岩与电气变粒岩标志层；青藏高原断裂地热活动带与盐湖封闭盆地。',
        epoch: '古元古代（辽吉内生硼）、第四纪（青藏盐湖硼）',
        indicators: '地表浅黄色/白色硼华结壳、富电气石—金云母—蛇纹石化蚀变晕、B 化探及盐湖水化学异常。'
      },
      oreMinerals: {
        primary: ['硼镁石', '硼镁铁矿', '柱硼镁石（盐湖）', '钠硼解石 / 硼砂'],
        associated: ['磁铁矿', '锂 (LiCl)', '钾 (KCl)', '镁盐 (MgCl₂)', '铀（部分硼镁铁矿）']
      },
      indicators: {
        columns: ['项目', '内生硼矿一般工业指标', '说明'],
        rows: [
          ['边界品位（B₂O₃）', '3%', '按可溶/总 B₂O₃ 分别评价'],
          ['最低工业品位（B₂O₃）', '5%', '区分易选硼镁石与难选硼镁铁矿'],
          ['最小可采厚度', '1.0–2.0 m', '—'],
          ['夹石剔除厚度', '1.0–2.0 m', '—']
        ],
        associatedNote: '摘自 DZ/T 0211-2020 附录 I；盐湖硼矿须结合锂钾镁盐综合利用论证。',
        caveat: STANDARD_CAVEAT + ' 硼酸生产对矿石中酸不溶物及镁/铁杂质较敏感。'
      },
      scale: {
        unit: '万吨（B₂O₃）',
        large: '≥ 50（内生硼矿）',
        medium: '10 ～ <50',
        small: '< 10',
        source: 'DZ/T 0400-2022',
        extra: '序号 76 内生硼矿以三氧化二硼总量计。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0211-2020 附录 B 内生硼矿基本勘查工程间距参考',
        methods: '内生硼矿用磁法（伴生磁铁矿）+ 钻探/坑探控制透镜体；盐湖硼矿采用浅钻与水化学分层采样。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '规模较大、形态较规则的似层状硼镁石矿体。',
            strike: '100–200 m', dip: '100 m', strikeNum: 150, dipNum: 100,
            examples: '较稳定大型似层状硼矿段'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '透镜状/扁豆状矿体，受褶皱改造中等。',
            strike: '50–100 m', dip: '50–100 m', strikeNum: 75, dipNum: 75,
            examples: '辽东宽甸/凤城典型硼镁石矿'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '小透镜体群、形态极其复杂不连续。',
            strike: '25–50 m', dip: '25–50 m', strikeNum: 38, dipNum: 38,
            examples: '复杂褶皱转折端小矿囊'
          }
        ],
        note: '现代盐湖硼矿按 DZ/T 0212.2-2020 与锂钾盐湖联合执行 km 级浅钻与水文网度。'
      },
      distribution: {
        china: [
          { belt: '辽吉古元古代内生硼矿带', provinces: '辽宁、吉林', types: '沉积变质硼镁石/硼镁铁矿', examples: '宽甸砖庙子、凤城翁泉沟、集安' },
          { belt: '青藏高原盐湖硼锂带', provinces: '青海、西藏', types: '现代盐湖固体/卤水硼矿', examples: '大柴旦、扎仓茶卡、班戈错' }
        ],
        global: [
          { region: '土耳其与美国加州', countries: '土耳其、美国', notes: '土耳其独占全球高品位硼砂矿储量约七成，主导全球硼酸/硼砂供给' }
        ]
      }
    },

    trona: {
      id: 'trona',
      name: '天然碱矿（碳酸钠 / 纯碱）',
      symbol: 'Na₂CO₃',
      category: 'nonmetal',
      primaryVarietyId: 'soda-ash',
      varietyIds: ['soda-ash'],
      summary: '光伏玻璃、浮法玻璃、碳酸锂沉锂与氧化铝溶出核心基础化工原料，天然碱法较氨碱/联碱法具显著成本与低碳优势。',
      genesisTags: ['沉积/层控型', '伟晶岩/盐湖型'],
      standards: [
        { code: '手册第一篇', title: '《新编矿山采矿设计手册》表 1-11-240', role: '工业参考指标' },
        { code: 'DZ/T 0212.3-2020', title: '盐类 第3部分：古代固体盐类', role: '水溶勘查规范' },
        { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }
      ],
      quickDigest: {
        mainType: '陆相断陷盆地蒸发沉积型天然碱矿床',
        gradeBrief: 'Na₂CO₃+NaHCO₃ 边界 20% / 最低工业 25%',
        gridBrief: 'II 类 200–400 × 200–400 m（水溶开采）',
        scaleBrief: '大型 ≥ 1,000 万吨（Na₂CO₃+NaHCO₃）'
      },
      depositTypes: [
        {
          name: '古代陆相断陷盆地蒸发沉积型天然碱矿',
          importance: '全球与我国天然碱制纯碱绝对主力（绿色低碳）',
          hostRock: '古近系—新近系/白垩系含碱白云质泥岩、油页岩蒸发建造',
          features: '层厚稳定、规模巨大（单矿床储量常达数千万至亿吨级），常伴生石盐、芒硝，多采用井下钻井水溶法开采。',
          examples: '河南桐柏安棚/吴城、内蒙古阿拉善塔木素（超大型）、鄂尔多斯查干诺尔；国外：美国怀俄明绿河盆地'
        }
      ],
      genesis: {
        mechanism: '封闭干旱陆相湖盆内，富 Na⁺ 与 CO₃²⁻/HCO₃⁻ 的地表水与热泉补给经长期强烈蒸发浓缩，在强碱性湖水中沉淀结晶倍半碳酸钠（天然碱）与苏打石。',
        controls: '拉张断陷湖盆沉降中心、火山灰/富钠围岩风化补给与封闭不透水泥岩封盖。',
        epoch: '白垩纪（塔木素）、古近纪（河南桐柏安棚/吴城、美国绿河盆地）、第四纪（查干诺尔）',
        indicators: '地表碱湖/盐霜、钻孔岩芯白色纤维状倍半碳酸钠结晶层与高 Na⁺-CO₃²⁻ 水化学异常。'
      },
      oreMinerals: {
        primary: ['倍半碳酸钠 / 天然碱 (Na₃H(CO₃)₂·2H₂O)', '苏打石 (NaHCO₃)', '碳酸钠石'],
        associated: ['石盐 (NaCl)', '芒硝 (Na₂SO₄)', '油页岩', '白云石']
      },
      indicators: {
        columns: ['指标项目', '一般参考指标', '备注'],
        rows: [
          ['边界品位（Na₂CO₃+NaHCO₃）', '20%', '按总碱当量核算'],
          ['最低工业品位（Na₂CO₃+NaHCO₃）', '25%', '—'],
          ['水溶开采最小可采厚', '一般 ≥ 1.0–1.5 m', '视埋深与夹层稳定性确定'],
          ['有害组分（Cl⁻ / SO₄²⁻）', '依制碱流程控制', '影响精制重质纯碱收率']
        ],
        associatedNote: '摘自《新编矿山采矿设计手册》表 1-11-240；塔木素超大型矿床的投产显著重塑国内纯碱产能格局。',
        caveat: STANDARD_CAVEAT + ' 深层固体天然碱水溶矿床须严格控制顶板隔水层厚度与地面沉降监测。'
      },
      scale: {
        unit: '万吨（Na₂CO₃+NaHCO₃）',
        large: '≥ 1,000',
        medium: '100 ～ <1,000',
        small: '< 100',
        source: 'DZ/T 0400-2022',
        extra: '按天然碱矿物资源总量划分规模。'
      },
      exploration: {
        mode: 'independent',
        basis: 'DZ/T 0212.3-2020 古代固体盐类水溶开采参考勘查工程间距',
        methods: '二维地震圈定湖盆碱层连续范围与断层，配合密闭保护液岩芯钻探（防碱层溶失）与声波测井。',
        types: [
          {
            type: 'I 类型', level: '简单型',
            features: '巨厚平缓、极少断层破坏的盆地中心碱层。',
            strike: '400–800 m', dip: '400–800 m', strikeNum: 600, dipNum: 600,
            examples: '大型整装平缓盆地碱矿'
          },
          {
            type: 'II 类型', level: '中等型',
            features: '岩相与厚度局部变化、夹层较多的层状矿体。',
            strike: '200–400 m', dip: '200–400 m', strikeNum: 300, dipNum: 300,
            examples: '河南安棚、内蒙古塔木素部分区段'
          },
          {
            type: 'III 类型', level: '复杂型',
            features: '盆地边缘相变剧烈或受断裂切割的透镜状碱体。',
            strike: '100–200 m', dip: '100–200 m', strikeNum: 150, dipNum: 150,
            examples: '边缘带薄层天然碱段'
          }
        ],
        note: '钻探必须使用饱和碱卤/油基泥浆取芯，严禁清水冲蚀导致矿层虚假变薄或品位失真。'
      },
      distribution: {
        china: [
          { belt: '内蒙古阿拉善—鄂尔多斯天然碱带', provinces: '内蒙古', types: '白垩系/第四系蒸发岩', examples: '塔木素、查干诺尔' },
          { belt: '南阳—桐柏盆地', provinces: '河南', types: '古近系陆相断陷盆地', examples: '安棚、吴城' }
        ],
        global: [
          { region: '北美绿河与土耳其', countries: '美国（怀俄明）、土耳其（贝伊帕扎勒）', notes: '全球天然碱出口两大极，生产成本远低于传统合成纯碱工艺' }
        ]
      }
    },

    /* ------------------------------------------------------------ v3.8 全覆盖补充：其余全部 DZ/T 固体矿产勘查规范（25 套） */
    mercury: {
      id: 'mercury', name: '汞矿', symbol: 'Hg', category: 'nonferrous', primaryVarietyId: '', varietyIds: [],
      summary: '低温热液成因挥发性金属矿产，我国贵州万山—务川碳酸盐岩层控汞矿闻名全球；因环保管控严控原生开采，现重点关注环保处置与历史评价。',
      genesisTags: ['热液脉型', '沉积/层控型'],
      standards: [{ code: 'DZ/T 0201-2020', title: '矿产地质勘查规范 钨、锡、汞、锑', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '碳酸盐岩层控热液型、碎屑岩裂隙脉型', gradeBrief: '边界 Hg 0.04% / 最低工业 0.08%–0.10%', gridBrief: 'II 类 40–60 × 40–60 m', scaleBrief: '大型 ≥ 2,000 吨（Hg）' },
      depositTypes: [
        { name: '碳酸盐岩层控低温热液型（万山式）', importance: '我国汞矿主产类型', hostRock: '寒武系白云岩、灰岩及页岩盖层下构造虚脱带', features: '呈似层状、扁豆状、囊状产出，辰砂品位较高（多 0.2%–0.5%）。', examples: '贵州万山、务川、湖南凤凰' },
        { name: '碎屑岩裂隙脉型汞锑矿', importance: '次要共生类型', hostRock: '断裂破碎带砂板岩', features: '陡倾斜细脉与网脉产出，常与辉锑矿、雄黄、萤石共生。', examples: '陕西旬阳、甘肃临夏' }
      ],
      genesis: { mechanism: '低温热液（100–200 ℃）沿深断裂上涌至不透水页岩盖层下白云岩中沉淀辰砂。', controls: '背斜构造圈闭、页岩隔水盖层与断裂交汇带。', epoch: '燕山期低温热液成矿期', indicators: '鲜红色辰砂晶粒与重砂异常、Hg-Sb-As 土壤气汞异常。' },
      oreMinerals: { primary: ['辰砂 (HgS)', '自然汞（次要）'], associated: ['锑 (Sb)', '雄黄/雌黄', '重晶石', '萤石', '金 (Au)'] },
      indicators: { columns: ['项目', '一般工业指标', '备注'], rows: [['边界品位（Hg）', '0.04%', 'DZ/T 0201-2020'], ['最低工业品位（Hg）', '0.08%–0.10%', '—'], ['最小可采厚度', '0.8–1.2 m', '夹石剔除 1–2 m']], associatedNote: '遵循《水俣公约》，勘查与处置需严格执行汞环境污染防控。', caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0201-2020。' },
      scale: { unit: '吨（Hg 金属量）', large: '≥ 2,000', medium: '500 ～ <2,000', small: '< 500', source: 'DZ/T 0400-2022', extra: '序号 26 汞矿以金属量计。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0201-2020 表 E.1 汞矿参考基本勘查工程间距', methods: '地表槽探结合密网钻探与坑探，配合壤中气汞地球化学测量。', types: [{ type: 'I 类型', level: '简单型', features: '大型连续似层状矿体。', strike: '80–120 m', dip: '60–80 m', strikeNum: 100, dipNum: 70, examples: '万山主要层控矿段' }, { type: 'II 类型', level: '中等型', features: '扁豆状、透镜状矿体。', strike: '40–60 m', dip: '40–60 m', strikeNum: 50, dipNum: 50, examples: '务川、凤凰典型矿段' }, { type: 'III 类型', level: '复杂型', features: '小囊状/脉状极不连续矿体。', strike: '20–40 m', dip: '20–40 m', strikeNum: 30, dipNum: 30, examples: '小型热液脉汞矿' }], note: '坑探中段高度一般为 20–40 m。' },
      distribution: { china: [{ belt: '湘黔汞矿带', provinces: '贵州、湖南', types: '碳酸盐岩层控型', examples: '万山、务川、凤凰' }, { belt: '秦岭—西南汞锑带', provinces: '陕西、云南', types: '脉型/热液型', examples: '旬阳' }], global: [{ region: '地中海与中亚', countries: '西班牙（阿尔马登）、吉尔吉斯斯坦', notes: '传统世界级汞矿集区' }] }
    },

    tantalum: {
      id: 'tantalum', name: '钽矿', symbol: 'Ta', category: 'rare', primaryVarietyId: '', varietyIds: [],
      summary: '电子钽电容、航空高温合金与半导体靶材核心稀有金属，我国以江西宜春 414 式花岗岩型与新疆可可托海伟晶岩型闻名。',
      genesisTags: ['伟晶岩/盐湖型', '岩浆型'],
      standards: [{ code: 'DZ/T 0203-2020', title: '矿产地质勘查规范 稀有金属类', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '钠长石化花岗岩型 · 花岗伟晶岩型', gradeBrief: 'Ta₂O₅ 边界 0.007%–0.008% / 工业 0.012%–0.014%', gridBrief: 'II 类 80–160 × 60–80 m', scaleBrief: '大型 ≥ 1,000 吨（原生 Ta₂O₅）' },
      depositTypes: [
        { name: '钠长石—锂云母花岗岩型（宜春 414 式）', importance: '我国钽矿产量绝对支柱', hostRock: '燕山期高演化过铝质钠长石花岗岩岩体顶部', features: '规模巨大，常伴生锂云母、铌、铷、铯与高纯瓷石，宜综合露天采选。', examples: '江西宜春 414（世界最大钽铌锂综合矿床之一）' },
        { name: '花岗伟晶岩型钽铌锂矿', importance: '高品位富钽矿来源', hostRock: '强烈钠长石化分带伟晶岩脉', features: '细晶石、锰钽铁矿粗晶发育，常与锂辉石、绿柱石、铯榴石共生。', examples: '新疆可可托海、福建南平、四川甲基卡' }
      ],
      genesis: { mechanism: '极端结晶分异过铝质花岗岩浆与晚期富氟锂流体交代，使高场强元素 Ta、Nb、Li 高度富集于岩体顶部及伟晶岩钠长石带。', controls: '高演化 S 型/A 型花岗岩岩穹、伟晶岩结构分带与钠长石化/锂云母化蚀变。', epoch: '印支—燕山期', indicators: 'Ta-Nb-Li-Rb-Be 异常、锂云母紫灰色蚀变晕、微弱放射性异常。' },
      oreMinerals: { primary: ['钽铁矿—铌铁矿', '细晶石', '富钽黑钨矿'], associated: ['锂 (Li₂O)', '铌 (Nb₂O₅)', '铷/铯 (Rb/Cs)', '锡/钨', '铍 (BeO)'] },
      indicators: { columns: ['矿床类型', '边界 Ta₂O₅', '最低工业 Ta₂O₅', '可采 / 夹石'], rows: [['花岗伟晶岩型（Ta₂O₅/Nb₂O₅≥1）', '0.007%–0.008%', '0.012%–0.014%', '0.8–1.5 m / 2 m'], ['综合 (Ta,Nb)₂O₅ 指标', '0.012%–0.015%', '0.022%–0.026%', '0.8–1.5 m / 2 m']], associatedNote: '摘自 DZ/T 0203-2020 表 F.4；钽价值远高于铌，须分算 Ta/Nb 比值。', caveat: STANDARD_CAVEAT + ' 需同时评价伴生锂、铷、铯及长石瓷石副产品。' },
      scale: { unit: '吨（原生矿 Ta₂O₅）', large: '≥ 1,000', medium: '500 ～ <1,000', small: '< 500', source: 'DZ/T 0400-2022', extra: '序号 38 原生钽矿以 Ta₂O₅ 计。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0203-2020 表 A.3 稀有金属内生矿床基本勘查工程间距', methods: '地表槽探控制脉带与钠长石化晕，系统钻探结合坑探刻槽取样并测全稀碱组合。', types: [{ type: 'I 类型', level: '简单型', features: '大型均一岩体顶部矿体。', strike: '160–200 m', dip: '120–160 m', strikeNum: 180, dipNum: 140, examples: '宜春 414 主矿体' }, { type: 'II 类型', level: '中等型', features: '较大分带伟晶岩脉。', strike: '80–160 m', dip: '60–80 m', strikeNum: 120, dipNum: 70, examples: '福建南平、可可托海' }, { type: 'III 类型', level: '复杂型', features: '薄而不连续伟晶岩脉。', strike: '40–80 m', dip: '30–40 m', strikeNum: 60, dipNum: 35, examples: '复杂细脉钽铌矿' }], note: '伟晶岩矿脉须垂直分带连续采样，防止漏采高品位细晶石薄层。' },
      distribution: { china: [{ belt: '赣南—赣西北稀有金属区', provinces: '江西、福建', types: '花岗岩型/伟晶岩型', examples: '宜春 414、南平' }, { belt: '阿尔泰—川西伟晶岩带', provinces: '新疆、四川', types: '花岗伟晶岩型', examples: '可可托海、甲基卡' }], global: [{ region: '中非与澳洲/巴西', countries: '刚果（金）、卢旺达、澳大利亚、巴西', notes: '全球钽精矿以中非冲积砂矿与澳洲伟晶岩矿为主' }] }
    },

    'rubidium-cesium': {
      id: 'rubidium-cesium', name: '铷·铯矿', symbol: 'Rb/Cs', category: 'rare', primaryVarietyId: '', varietyIds: [],
      summary: '原子钟、量子精密测量、特高压光电倍增管与高温钻井液核心稀有碱金属，主要赋存于花岗伟晶岩铯榴石/锂云母与高原盐湖卤水。',
      genesisTags: ['伟晶岩/盐湖型'],
      standards: [{ code: 'DZ/T 0203-2020', title: '矿产地质勘查规范 稀有金属类', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '花岗伟晶岩铯榴石/锂云母型 · 盐湖卤水型', gradeBrief: 'Rb₂O 0.05%–0.10% · Cs₂O 0.05%–0.08%（参考）', gridBrief: 'II 类 80–160 × 60–80 m（盐湖 km 级）', scaleBrief: '大型 ≥ 2,000 吨（Rb₂O / Cs₂O 非盐湖）' },
      depositTypes: [
        { name: '高度分异花岗伟晶岩型（铯榴石/锂云母）', importance: '高品位铯与硬岩铷核心来源', hostRock: '锂—铯—钽（LCT）型分带伟晶岩脉核部', features: '铯榴石手选粒度常 >3 cm；锂云母与钾长石晶格普遍富含 Rb₂O（0.3%–1.5%）。', examples: '新疆可可托海 3 号脉、江西宜春、四川甲基卡；国外：加拿大坦科、津巴布韦比基塔' },
        { name: '现代地热—碳酸盐型盐湖卤水型', importance: '西藏特大型潜力新源', hostRock: '喜马拉雅地热活动区高原封闭盐湖', features: '与硼、锂、钾共生赋存于富氯/碳酸盐型卤水中。', examples: '西藏扎布耶、拉果错等盐湖' }
      ],
      genesis: { mechanism: '极端高演化花岗岩浆中离子半径极大的 Rb⁺/Cs⁺ 极难进入早期造岩矿物，最终富集于最晚期伟晶岩核部与地热卤水。', controls: 'LCT 型花岗伟晶岩高度分带核部；高原深断裂地热补给盐湖。', epoch: '中生代（可可托海/宜春）、第四纪（西藏盐湖）', indicators: '紫色锂云母、乳白色似石英状铯榴石及 Rb-Cs-Li 地球化学异常。' },
      oreMinerals: { primary: ['铯榴石', '锂云母（含铷）', '含铷钾长石', '卤水 Rb⁺/Cs⁺'], associated: ['锂 (Li₂O)', '钽/铌 (Ta/Nb)', '铍 (BeO)', '硼 (B₂O₃)'] },
      indicators: { columns: ['组分', '一般参考指标', '手选/备注'], rows: [['氧化铷（Rb₂O）', '伴生/独立 0.05%–0.10%', '宜春锂云母精矿富含 Rb'], ['氧化铯（Cs₂O）', '0.05%–0.08%（铯榴石）', '粒径 >3 cm 适于手选（DZ/T 0203）']], associatedNote: '摘自 DZ/T 0203-2020 附录 F；硬岩型常与锂、钽共生联合开发。', caveat: STANDARD_CAVEAT + ' 全球独立铯榴石矿极其稀缺，属战略稀缺资源。' },
      scale: { unit: '吨（非盐湖氧化物量）', large: '≥ 2,000（Rb₂O 或 Cs₂O）', medium: '500 ～ <2,000', small: '< 500', source: 'DZ/T 0400-2022', extra: '序号 43（铷）与 44（铯）分别按非盐湖氧化物量划分。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0203-2020 表 A.3 稀有金属内生矿床基本勘查工程间距', methods: '伟晶岩矿脉重点控制核部富铯带，避免常规肉眼将铯榴石误判为块体石英。', types: [{ type: 'I 类型', level: '简单型', features: '大型均一锂云母花岗岩体。', strike: '160–200 m', dip: '120–160 m', strikeNum: 180, dipNum: 140, examples: '宜春大型花岗岩型含铷锂矿' }, { type: 'II 类型', level: '中等型', features: '分带清晰的伟晶岩主脉。', strike: '80–160 m', dip: '60–80 m', strikeNum: 120, dipNum: 70, examples: '可可托海/甲基卡分带脉' }, { type: 'III 类型', level: '复杂型', features: '狭长薄脉或不规则铯榴石小囊。', strike: '40–80 m', dip: '30–40 m', strikeNum: 60, dipNum: 35, examples: '局部高品位铯榴石囊体' }], note: '铯榴石与石英外形极相似，野外须配合化学快检与镜下鉴定确认。' },
      distribution: { china: [{ belt: '阿尔泰—川西—赣西', provinces: '新疆、四川、江西', types: '伟晶岩/花岗岩型', examples: '可可托海、甲基卡、宜春' }, { belt: '青藏地热盐湖带', provinces: '西藏', types: '盐湖卤水型', examples: '扎布耶、拉果错' }], global: [{ region: '加拿大与南部非洲', countries: '加拿大、津巴布韦、纳米比亚', notes: '全球高品位铯榴石资源高度集中' }] }
    },

    strontium: {
      id: 'strontium', name: '锶矿（天青石）', symbol: 'Sr', category: 'rare', primaryVarietyId: '', varietyIds: [],
      summary: '电子玻璃、磁性材料（铁氧体）与烟火照明关键矿产，我国天青石矿床以青海大风山、重庆大足及江苏溧水最为著名。',
      genesisTags: ['沉积/层控型', '热液脉型'],
      standards: [{ code: 'DZ/T 0325-2018', title: '石膏、天青石、硅藻土矿产地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '蒸发沉积膏盐型天青石 · 火山热液脉型', gradeBrief: 'SrSO₄ 边界 25%–30% / 最低工业 45%–50%', gridBrief: 'II 类 100 × 50–100 m', scaleBrief: '大型 ≥ 20 万吨（SrSO₄）' },
      depositTypes: [
        { name: '陆相蒸发沉积膏盐型天青石', importance: '我国储量最大、可露采主力类型', hostRock: '新近系泥灰岩—石膏—石盐建造', features: '呈层状、似层状与石膏共生，品位中等但规模巨大。', examples: '青海大风山、重庆大足、四川合川' },
        { name: '火山—次火山热液脉型天青石', importance: '高品位易选富矿类型', hostRock: '中生代火山岩与碳酸盐岩断裂带', features: '天青石晶体粗大洁净，SrSO₄ 常 >60%–85%。', examples: '江苏溧水爱景山' }
      ],
      genesis: { mechanism: '干旱盐湖蒸发沉积富锶卤水与硫酸盐结合沉淀；火山热液沿裂隙与围岩交代形成高品位脉状天青石。', controls: '蒸发膏盐层位、火山构造盆地断裂。', epoch: '白垩—新近纪', indicators: '淡蓝色/白色柱状重矿物（比重约 3.9–4.0）与膏盐层共生。' },
      oreMinerals: { primary: ['天青石 (SrSO₄)', '菱锶矿（次要）'], associated: ['石膏', '重晶石 (BaSO₄)', '方解石', '石盐'] },
      indicators: { columns: ['项目', '一般参考指标', '说明'], rows: [['边界品位（SrSO₄）', '25%–30%', '区分易选/难选矿石'], ['最低工业品位（SrSO₄）', '45%–50%', '伴生 BaSO₄ 需管控'], ['最小可采厚度', '0.8–1.0 m', '夹石剔除 1.0 m']], associatedNote: '碳酸锶冶炼对钡（Ba）、钙杂质敏感，需在化学全分析中测定。', caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0325-2018。' },
      scale: { unit: '万吨（SrSO₄ 量）', large: '≥ 20', medium: '5 ～ <20', small: '< 5', source: 'DZ/T 0400-2022', extra: '序号 42 锶矿以天青石 SrSO₄ 计。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0325-2018 天青石基本勘查工程间距参考', methods: '地表槽探结合钻探控制含锶膏盐层厚度及岩相分带。', types: [{ type: 'I 类型', level: '简单型', features: '规模大连续层状沉积天青石。', strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150, examples: '青海大风山主矿层' }, { type: 'II 类型', level: '中等型', features: '似层状或较大脉状矿体。', strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75, examples: '重庆大足、江苏溧水' }, { type: 'III 类型', level: '复杂型', features: '小透镜状、不连续细脉。', strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50, examples: '复杂热液脉段' }], note: '伴生石膏与重晶石应同步记录以便分选回收。' },
      distribution: { china: [{ belt: '柴达木—川渝—苏南天青石区', provinces: '青海、重庆、四川、江苏', types: '蒸发沉积/热液脉型', examples: '大风山、大足、溧水爱景山' }], global: [{ region: '欧洲与北美', countries: '西班牙、伊朗、墨西哥', notes: '全球重要高品位天青石出口国' }] }
    },

    uranium: {
      id: 'uranium', name: '铀矿', symbol: 'U', category: 'rare', primaryVarietyId: '', varietyIds: [],
      summary: '核电清洁能源战略核心矿产，我国以北方盆地砂岩型地浸铀矿与南方花岗岩/火山岩硬岩型铀矿并举。',
      genesisTags: ['沉积/层控型', '热液脉型'],
      standards: [{ code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分（#9）' }, { code: 'GB/T 25283-2023', title: '矿产资源综合勘查评价规范', role: '伴生评价参考' }],
      quickDigest: { mainType: '地浸砂岩型 · 花岗岩热液型 · 火山岩型', gradeBrief: '砂岩型 U ≥0.01%–0.03%；硬岩边界 0.03%–0.05%', gridBrief: '砂岩型线距 200–400 × 100–200 m', scaleBrief: '大型：砂岩型 ≥10,000 t / 其他 ≥3,000 t U' },
      depositTypes: [
        { name: '层间氧化带砂岩型地浸铀矿', importance: '我国当前新建产能与资源增长绝对主力', hostRock: '侏罗—白垩系疏松透水砂岩（上下隔水泥岩封盖）', features: '适宜 CO₂+O₂ 中性原地浸出绿色开采，成本低、规模大。', examples: '新疆伊犁/吐哈、内蒙古二连/鄂尔多斯/松辽盆地' },
        { name: '花岗岩型、火山岩型与碳硅泥岩型铀矿', importance: '华南传统高品位硬岩矿床', hostRock: '燕山期花岗岩断裂带、中生代酸性火山机构、寒武系黑色岩系', features: '品位较砂岩型高，常伴生钼、铼、氟、磷与稀散元素。', examples: '江西相山（火山岩）、粤北诸广（花岗岩）' }
      ],
      genesis: { mechanism: '表生含氧地下水淋滤 U⁶⁺ 在砂岩层间氧化还原过渡带还原沉淀沥青铀矿（砂岩型）；中低温热液沿深断裂沉淀沥青铀矿（硬岩型）。', controls: '砂岩“泥—砂—泥”透水结构与氧化还原地球化学障；火山塌陷盆地断裂带。', epoch: '白垩纪—新生代', indicators: '地表伽马能谱高值异常、氡气测量异常及氧化还原色变界面。' },
      oreMinerals: { primary: ['沥青铀矿', '铀石', '钙铀云母（氧化带）'], associated: ['钼 (Mo)', '铼 (Re)', '硒 (Se)', '钒 (V)', '萤石 (CaF₂)'] },
      indicators: { columns: ['类型', '一般参考品位 U', '备注'], rows: [['地浸砂岩型', '≥ 0.01%–0.03%', '结合单孔平米铀量与渗透系数评价'], ['硬岩型（花岗/火山岩）', '边界 0.03%–0.05% / 工业 0.05%–0.10%', '专项勘查须执行 DZ/T 0199']], associatedNote: '放射性核素勘查作业须严格执行国家辐射安全与环保许可规定。', caveat: STANDARD_CAVEAT + ' 具体工业指标按 DZ/T 0199 及专题论证执行。' },
      scale: { unit: '吨（U 金属量）', large: '砂岩型 ≥10,000 / 其他 ≥3,000', medium: '砂岩 3,000–10,000 / 其他 1,000–3,000', small: '砂岩 <3,000 / 其他 <1,000', source: 'DZ/T 0400-2022', extra: '序号 9 区分地浸砂岩型与其他硬岩类型。' },
      exploration: { mode: 'independent', basis: '北方砂岩型铀矿与硬岩型勘查工程间距参考（专项按 DZ/T 0199）', methods: '航空/地面 γ 能谱测量、钻孔定量 γ 测井解释铀品位并配合取芯化学校验与抽水试验。', types: [{ type: '砂岩 I–II 类', level: '层间氧化带', features: '平缓连续透水含矿砂体。', strike: '200–400 m', dip: '100–200 m', strikeNum: 300, dipNum: 150, examples: '鄂尔多斯/伊犁砂岩铀矿' }, { type: '硬岩 II 类', level: '花岗/火山岩', features: '陡倾斜断裂构造热液脉带。', strike: '50–100 m', dip: '50 m', strikeNum: 75, dipNum: 50, examples: '江西相山、粤北诸广' }], note: '地浸砂岩型必须精细查明含水层渗透性及底板封闭性。' },
      distribution: { china: [{ belt: '北方盆地砂岩型铀矿带', provinces: '内蒙古、新疆、吉林', types: '地浸砂岩型', examples: '伊犁、鄂尔多斯、二连、松辽' }, { belt: '华南硬岩铀矿带', provinces: '江西、广东、湖南', types: '火山岩/花岗岩型', examples: '相山、诸广' }], global: [{ region: '中亚、北美与澳洲', countries: '哈萨克斯坦、加拿大、澳大利亚、纳米比亚', notes: '哈萨克斯坦以低成本砂岩型地浸铀矿居全球产量第一' }] }
    },

    'oil-shale': {
      id: 'oil-shale', name: '油页岩·石煤', symbol: 'Shale', category: 'ferrous', primaryVarietyId: '', varietyIds: [],
      summary: '非常规固体含油/低热值能源矿产，油页岩经低温干馏产页岩油，早寒武世石煤常高含伴生钒、钼、镍等关键金属。',
      genesisTags: ['沉积/层控型'],
      standards: [{ code: 'DZ/T 0462.10-2024', title: '“三率”指标要求 第10部分：石煤、油页岩等', role: '开发利用标准' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '陆相湖盆含油页岩建造 · 海相黑色岩系石煤', gradeBrief: '油页岩含油率边界 ≥3.5% / 工业 ≥5%', gridBrief: 'II 类 500 × 500 m', scaleBrief: '油页岩大型 ≥ 20 亿t；石煤 ≥ 3,000 万t' },
      depositTypes: [
        { name: '陆相湖盆沉积型油页岩', importance: '我国非常规液体燃料重要战略储备', hostRock: '白垩—古近系深湖相暗色泥岩、油页岩层', features: '层厚稳定、面积广，与褐煤/长焰煤常共生（如抚顺）。', examples: '吉林桦甸/农安、辽宁抚顺、广东茂名、内蒙古' },
        { name: '早寒武世海相黑色岩系石煤', importance: '兼顾低热值燃料与提钒/钼综合资源', hostRock: '下寒武统高碳硅质页岩建造', features: '灰分高、发热量较低，但 V₂O₅、Mo、Ni 显著富集。', examples: '湖南、湖北、陕西、浙江、贵州黑色岩系带' }
      ],
      genesis: { mechanism: '缺氧深湖或浅海还原环境中浮游藻类与有机质长期堆积成岩，分别演化为富含干酪根的油页岩及高变质低氢石煤。', controls: '古湖盆沉降中心、缺氧滞水沉积环境与后期热成熟度。', epoch: '早寒武世（石煤）、白垩纪—古近纪（油页岩）', indicators: '黑色纹层状油页岩具火柴点燃烟熏油味、自然伽马测井高值响应。' },
      oreMinerals: { primary: ['干酪根富集泥页岩', '高灰无烟质石煤'], associated: ['褐煤', '钒 (V₂O₅)', '钼 (Mo)', '镍 (Ni)', '页岩气'] },
      indicators: { columns: ['矿种', '边界 / 工业指标', '备注'], rows: [['油页岩（含油率）', '边界 ≥3.5% / 工业 ≥5%', '可采厚一般 ≥0.7–1.0 m'], ['石煤（低位发热量）', '一般 ≥4.18 MJ/kg', '达标时优先按钒矿综合评价']], associatedNote: '摘自 DZ/T 0462.10-2024 与 DZ/T 0400-2022 序号 3/4。', caveat: STANDARD_CAVEAT + ' 油页岩开发须同步论证干馏能耗与环保排放。' },
      scale: { unit: '亿吨 / 万吨（矿石）', large: '油页岩 ≥20 亿t / 石煤 ≥3,000 万t', medium: '油页岩 2–20 亿t / 石煤 500–3,000 万t', small: '油页岩 <2 亿t / 石煤 <500 万t', source: 'DZ/T 0400-2022', extra: '序号 4 油页岩、序号 3 石煤分别核定。' },
      exploration: { mode: 'independent', basis: '沉积层状含油页岩/石煤参考勘查线距', methods: '地质填图配合钻探、密度/伽马测井与铝甑法低温干馏含油率测试。', types: [{ type: 'I 类型', level: '简单型', features: '平缓广延连续油页岩层。', strike: '1000 m', dip: '1000 m', strikeNum: 1000, dipNum: 1000, examples: '松辽盆地大型油页岩' }, { type: 'II 类型', level: '中等型', features: '厚度中等变化、局部断层切割。', strike: '500 m', dip: '500 m', strikeNum: 500, dipNum: 500, examples: '吉林桦甸/广东茂名' }, { type: 'III 类型', level: '复杂型', features: '褶断强烈石煤/油页岩层。', strike: '250 m', dip: '250 m', strikeNum: 250, dipNum: 250, examples: '南方复杂石煤层' }], note: '岩芯取样须密封防挥发与氧化失水影响含油率测定。' },
      distribution: { china: [{ belt: '松辽—抚顺—茂名油页岩区', provinces: '吉林、辽宁、广东', types: '陆相湖盆型', examples: '桦甸、农安、抚顺、茂名' }, { belt: '南方石煤带', provinces: '湖南、湖北、陕西、浙江', types: '黑色岩系', examples: '湘西/鄂南/南秦岭' }], global: [{ region: '北美与爱沙尼亚', countries: '美国（绿河）、爱沙尼亚、约旦、巴西', notes: '爱沙尼亚长期规模化工业开发油页岩发电与提油' }] }
    },

    graphite: {
      id: 'graphite', name: '石墨（晶质鳞片/隐晶质）', symbol: 'C', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '锂电负极材料、耐火材料与导热密封关键战略非金属矿产，我国黑龙江、山东晶质鳞片石墨与湖南隐晶质石墨储量均居全球前列。',
      genesisTags: ['沉积/层控型'],
      standards: [{ code: 'DZ/T 0326-2018', title: '石墨、碎云母矿产地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '区域变质晶质鳞片石墨 · 接触变质隐晶质石墨', gradeBrief: '晶质固定碳边界 2.5%–3.5% / 工业 3.5%–5.0%', gridBrief: 'II 类 150–200 × 100–150 m', scaleBrief: '大型 ≥ 100 万吨（晶质矿物量）' },
      depositTypes: [
        { name: '区域变质型晶质鳞片石墨', importance: '锂电负极核心战略矿源（我国优势显著）', hostRock: '前寒武纪变质岩系（大理岩、片麻岩、片岩）', features: '规模巨大、鳞片晶形发育，大鳞片（+50/+80目）经济价值极高。', examples: '黑龙江萝北云山/鸡西柳毛、山东平度、内蒙古兴和、四川南江' },
        { name: '接触变质型隐晶质（土状）石墨', importance: '铸造与冶金传统矿源', hostRock: '煤层受岩浆热接触变质形成的致密石墨层', features: '固定碳含量极高（70%–85%），但无明显鳞片结构，不宜做高端球形负极。', examples: '湖南郴州鲁塘、吉林磐石' }
      ],
      genesis: { mechanism: '古有机质沉积泥岩/煤层在区域变质（角闪岩—麻粒岩相）下重结晶成晶质鳞片石墨；在岩浆热接触烘烤下转化为隐晶质石墨。', controls: '前寒武纪富碳变质建造与紧闭褶皱构造；中生代侵入岩与煤系接触带。', epoch: '古元古代（晶质主期）、燕山期（隐晶质改造）', indicators: '地表强滑腻感黑灰色石墨片岩露头、显著低阻/高极化率物探异常（SP/IP）。' },
      oreMinerals: { primary: ['鳞片状晶质石墨', '隐晶质土状石墨'], associated: ['云母', '黄铁矿', '石英', '方解石', '钒（局部含钒云母）'] },
      indicators: { columns: ['矿石类型', '固定碳边界 / 工业', '产品要求 / 备注'], rows: [['晶质鳞片石墨', '2.5%–3.5% / 3.5%–5.0%', '重点统计 +100目 大鳞片率'], ['隐晶质土状石墨', '55% / 65%', '高碳级固定碳 ≥85%–94%']], associatedNote: '摘自 DZ/T 0326-2018 表 D.1 及行业常用指标；大鳞片石墨须防止过度破碎。', caveat: STANDARD_CAVEAT + ' 需同时评价可采剥比、选矿回收率与鳞片保护率。' },
      scale: { unit: '万吨（晶质矿物量）', large: '≥ 100', medium: '20 ～ <100', small: '< 20', source: 'DZ/T 0400-2022', extra: '序号 71 晶质石墨按矿物量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0326-2018 石墨基本勘查工程间距参考', methods: '自然电位法（SP）与激发极化法（IP）高效圈定隐伏石墨矿带，钻探验证并测固定碳与筛析鳞片级。', types: [{ type: 'I 类型', level: '简单型', features: '规模巨大、形态稳定的层状晶质石墨矿。', strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150, examples: '黑龙江萝北云山大型矿体' }, { type: 'II 类型', level: '中等型', features: '规模大中型、局部褶皱揉皱矿体。', strike: '150–200 m', dip: '100–150 m', strikeNum: 175, dipNum: 125, examples: '山东平度、鸡西柳毛部分矿段' }, { type: 'III 类型', level: '复杂型', features: '断层切割强烈、形态不规则矿体。', strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75, examples: '复杂脉状/褶曲转折端' }], note: '自然电位负异常是寻找浅埋隐伏晶质石墨矿体的最有效快捷手段。' },
      distribution: { china: [{ belt: '黑龙江—内蒙—鲁东晶质石墨带', provinces: '黑龙江、山东、内蒙古、四川', types: '区域变质晶质鳞片', examples: '萝北云山、鸡西柳毛、平度、兴和' }, { belt: '湘南隐晶质石墨区', provinces: '湖南', types: '接触变质隐晶质', examples: '郴州鲁塘' }], global: [{ region: '东非、南美与澳洲', countries: '莫桑比克、马达加斯加、坦桑尼亚、巴西', notes: '东非近年探明大批超大型易采大鳞片石墨矿床' }] }
    },

    mica: {
      id: 'mica', name: '云母·碎云母', symbol: 'Mica', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '电气绝缘、珠光颜料、航天隔热与塑料橡胶功能填料非金属矿产，分为伟晶岩工业大片云母与变质片岩碎云母两类。',
      genesisTags: ['伟晶岩/盐湖型', '沉积/层控型'],
      standards: [{ code: 'DZ/T 0326-2018', title: '石墨、碎云母矿产地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '花岗伟晶岩大片云母 · 区域变质碎云母片岩', gradeBrief: '碎云母含矿率边界 15%–20% / 工业 25%–30%', gridBrief: 'II 类 150–200 × 100–150 m', scaleBrief: '碎云母 ≥ 50 万t；工业原料云母 ≥ 1,000 t' },
      depositTypes: [
        { name: '区域变质片岩型碎云母矿床', importance: '现代湿法云母粉/珠光颜料主力矿源', hostRock: '白云母/绢云母片岩、变粒岩', features: '规模大、可露天大规模开采，含矿率高且片径均匀。', examples: '河北灵寿、河南南阳、内蒙古' },
        { name: '花岗伟晶岩型工业白云母矿床', importance: '传统耐高温大片绝缘云母矿源', hostRock: '白云母伟晶岩脉群', features: '晶体尺寸大（以 cm² 分级），但矿囊分布不均匀。', examples: '新疆阿勒泰、四川丹巴、内蒙古土贵乌拉' }
      ],
      genesis: { mechanism: '富铝泥质沉积岩经中级区域变质结晶形成碎云母片岩；花岗伟晶岩结晶晚期形成粗大工业白云母晶体。', controls: '片岩含矿建造与构造片理；白云母伟晶岩矿田。', epoch: '前寒武纪—古生代', indicators: '地表银白色闪光片岩风化带、大片云母碎屑转石。' },
      oreMinerals: { primary: ['白云母', '金云母', '绢云母'], associated: ['长石', '石英', '石榴子石', '蓝晶石', '锂/铍（伟晶岩）'] },
      indicators: { columns: ['类型', '边界 / 工业指标', '备注'], rows: [['碎云母片岩', '含矿率 15%–20% / 25%–30%', '可采厚一般 ≥2 m'], ['工业大片云母', '按有效面积 ≥4 cm² 工业原料计', '评价剥采比与出成率']], associatedNote: '摘自 DZ/T 0326-2018 与 DZ/T 0400-2022 序号 89/90。', caveat: STANDARD_CAVEAT + ' 需查定径厚比、白度与含铁量（影响珠光颜料品质）。' },
      scale: { unit: '万吨 / 吨', large: '碎云母 ≥50 万t / 工业云母 ≥1,000 t', medium: '碎 5–50 万t / 工 200–1,000 t', small: '碎 <5 万t / 工 <200 t', source: 'DZ/T 0400-2022', extra: '序号 89 工业原料云母、90 碎云母分列。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0326-2018 基本勘查工程间距参考', methods: '地表填图+槽探剥土，深部钻探并测定物相含矿率与湿法剥片性能。', types: [{ type: 'I 类型', level: '简单型', features: '规模大连续层状碎云母片岩。', strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150, examples: '河北灵寿大型碎云母' }, { type: 'II 类型', level: '中等型', features: '似层状或大伟晶岩矿段。', strike: '150–200 m', dip: '100–150 m', strikeNum: 175, dipNum: 125, examples: '河南南阳典型矿段' }, { type: 'III 类型', level: '复杂型', features: '小透镜体或不规则云母囊。', strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75, examples: '伟晶岩型工业白云母' }], note: '采样时须避免粉碎过度破坏云母天然径厚比。' },
      distribution: { china: [{ belt: '太行山—秦岭—阿尔泰云母带', provinces: '河北、河南、新疆、四川', types: '变质片岩/伟晶岩', examples: '灵寿、阿勒泰、丹巴' }], global: [{ region: '印度、巴西与马达加斯加', countries: '印度、巴西、俄罗斯、马达加斯加', notes: '印度曾为全球大片白云母主要出口国' }] }
    },

    kaolin: {
      id: 'kaolin', name: '高岭土', symbol: 'Kaol', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '日用/建筑陶瓷、造纸涂布、玻璃纤维与催化分子筛核心黏土矿产，分为风化残积型、热液蚀变型与煤系高岭岩型。',
      genesisTags: ['风化壳/砂矿型', '沉积/层控型', '热液脉型'],
      standards: [{ code: 'DZ/T 0206-2020', title: '矿产地质勘查规范 高岭土、叶蜡石、耐火黏土', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '花岗岩风化残积型 · 热液蚀变型 · 煤系沉积型', gradeBrief: 'Al₂O₃ ≥18%–35%，自然白度 ≥75%–80%（造纸/陶瓷）', gridBrief: 'II 类 100 × 100 m', scaleBrief: '大型 ≥ 500 万吨（矿石量）' },
      depositTypes: [
        { name: '花岗岩/伟晶岩风化残积型高岭土', importance: '华南陶瓷与造纸涂料核心矿源', hostRock: '燕山期中酸性花岗岩风化壳', features: '淘洗率 25%–50%，含铁钛较低，烧后白度高，适于露采水洗分级。', examples: '江西景德镇（高岭村）、广东茂名、福建龙岩、广西合浦' },
        { name: '热液蚀变型高岭土（苏州式）', importance: '高端电瓷与填料特色资源', hostRock: '中酸性侵入岩/火山岩热液蚀变带', features: '纯度高、含高岭石/埃洛石为主，可塑性优异。', examples: '江苏苏州阳山' },
        { name: '煤系沉积高岭岩型', importance: '北方大型煅烧高岭土与玻纤原料', hostRock: '石炭—二叠系煤层夹矸或顶底板', features: 'Al₂O₃ 含量高（35%–42%），经煅烧后白度跃升至 90%+，适于造纸与涂料。', examples: '山西大同/朔州、内蒙古准格尔' }
      ],
      genesis: { mechanism: '亚热带风化或低温酸性热液将长石、云母淋滤水解转化为高岭石族黏土矿物；成煤沼泽铝硅质凝胶成岩形成煤系高岭岩。', controls: '低铁长英质花岗岩母岩与缓丘地貌；石炭—二叠纪成煤沉积相。', epoch: '石炭—二叠纪（煤系）、第四纪（风化残积）', indicators: '白色土状具可塑性风化层、瓷石/长石高岭土化露头。' },
      oreMinerals: { primary: ['高岭石', '埃洛石', '地开石'], associated: ['石英', '白云母', '长石', '黄铁矿/铁钛氧化物（有害）'] },
      indicators: { columns: ['用途级别', '关键化学指标', '物理工艺指标'], rows: [['造纸涂布/填料级', '低 Fe₂O₃/TiO₂，SO₃≤0.5%', '自然白度 ≥75%–80%，-2μm 粒级占比'], ['陶瓷/玻纤级', 'Al₂O₃ 18%–35%，Fe₂O₃≤0.8%', '淘洗率、干燥/烧成收缩率与烧后白度']], associatedNote: '摘自 DZ/T 0206-2020；必须按自然白度、烧成白度、淘洗率综合分级。', caveat: STANDARD_CAVEAT + ' 不同用途（造纸/陶瓷/玻纤/催化）指标差异大，须以工艺试验为准。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 500', medium: '100 ～ <500', small: '< 100', source: 'DZ/T 0400-2022', extra: '序号 120 高岭土以矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0206-2020 高岭土参考基本勘查工程间距', methods: '浅钻/洛阳铲/机械岩芯钻结合剥土槽探，系统开展淘洗分级与白度检测。', types: [{ type: 'I 类型', level: '简单型', features: '平缓连续巨厚沉积/风化壳层。', strike: '200 m', dip: '200 m', strikeNum: 200, dipNum: 200, examples: '茂名大型高岭土矿' }, { type: 'II 类型', level: '中等型', features: '常规丘陵风化壳/煤系夹层。', strike: '100 m', dip: '100 m', strikeNum: 100, dipNum: 100, examples: '福建龙岩、广西合浦' }, { type: 'III 类型', level: '复杂型', features: '不规则热液蚀变囊体。', strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50, examples: '苏州阳山复杂矿段' }], note: '风化残积型取样需分别测定原矿化学成分与淘洗精矿白度/收率。' },
      distribution: { china: [{ belt: '华南风化型高岭土带', provinces: '江西、广东、福建、广西', types: '风化残积型', examples: '景德镇、茂名、龙岩、合浦' }, { belt: '晋蒙煤系高岭岩区', provinces: '山西、内蒙古', types: '沉积煤系型', examples: '大同、朔州、准格尔' }], global: [{ region: '北美与巴西/英国', countries: '美国（佐治亚）、巴西、英国（康沃尔）', notes: '全球高档造纸涂布水洗高岭土核心出口国' }] }
    },

    pyrophyllite: {
      id: 'pyrophyllite', name: '叶蜡石', symbol: 'Prl', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '无碱玻璃纤维（玻纤）、高端陶瓷、耐火材料与工艺雕刻（青田石/寿山石）核心矿产，集中产于浙闽中生代火山岩带。',
      genesisTags: ['热液脉型'],
      standards: [{ code: 'DZ/T 0206-2020', title: '矿产地质勘查规范 高岭土、叶蜡石、耐火黏土', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '中生代陆相酸性火山岩热液交代型', gradeBrief: '玻纤/陶瓷级 Al₂O₃ ≥18%–22%，Fe₂O₃ ≤0.5%–1.0%', gridBrief: 'II 类 50–100 × 50–100 m', scaleBrief: '大型 ≥ 200 万吨（矿石量）' },
      depositTypes: [
        { name: '陆相火山岩热液蚀变交代型叶蜡石', importance: '我国绝对主产与世界著名优势类型', hostRock: '侏罗—白垩系酸性流纹岩、凝灰岩、熔结凝灰岩', features: '受火山机构环状断裂控制，质地细腻油润，常伴生明矾石、高岭石、地开石。', examples: '浙江青田、福建福州峨嵋/寿山、浙江上虞、北京门头沟' }
      ],
      genesis: { mechanism: '中酸性火山气热溶液沿裂隙强酸性淋滤去碱，将火山玻璃与长石交代转化为叶蜡石、石英与明矾石组合。', controls: '中生代陆相火山机构边缘断裂与强泥化—硅化蚀变分带。', epoch: '晚侏罗世—早白垩世（燕山期）', indicators: '具珍珠光泽及滑腻感蚀变带、明矾石化/硅化帽。' },
      oreMinerals: { primary: ['叶蜡石', '地开石/高岭石（伴生）'], associated: ['明矾石', '硬水铝石', '石英', '黄铁矿（有害）'] },
      indicators: { columns: ['用途', 'Al₂O₃ / Fe₂O₃', '其他要求'], rows: [['玻纤用叶蜡石', 'Al₂O₃ 18%–22%，Fe₂O₃ ≤0.5%–0.8%', '严控 K₂O+Na₂O 及 CaO/MgO 波动'], ['陶瓷/耐火用', 'Al₂O₃ ≥18%–25%，Fe₂O₃ ≤1.0%', '耐火度 ≥1670–1730 ℃']], associatedNote: '摘自 DZ/T 0206-2020 附录；玻纤级对 Fe₂O₃ 与 TiO₂ 极其敏感。', caveat: STANDARD_CAVEAT + ' 需用 X 射线衍射（XRD）定量查明叶蜡石与高岭石/石英比例。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 200', medium: '50 ～ <200', small: '< 50', source: 'DZ/T 0400-2022', extra: '序号 94 叶蜡石以矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0206-2020 叶蜡石参考基本勘查工程间距', methods: '地表填图查清热液蚀变分带，结合钻探、槽探与 XRD 定量矿物分析。', types: [{ type: 'I 类型', level: '简单型', features: '较大型似层状均匀蚀变矿体。', strike: '100–200 m', dip: '100 m', strikeNum: 150, dipNum: 100, examples: '浙江青田大型矿段' }, { type: 'II 类型', level: '中等型', features: '透镜状/似层状分带矿体。', strike: '50–100 m', dip: '50–100 m', strikeNum: 75, dipNum: 75, examples: '福建福州峨嵋' }, { type: 'III 类型', level: '复杂型', features: '小囊状、脉状不规则蚀变体。', strike: '25–50 m', dip: '25–50 m', strikeNum: 38, dipNum: 38, examples: '小型工艺石/局部高纯脉' }], note: '应按矿石工业类型与品级（玻纤/陶瓷/耐火/工艺石）分别圈定资源量。' },
      distribution: { china: [{ belt: '浙闽中生代火山岩叶蜡石带', provinces: '浙江、福建', types: '热液交代蚀变型', examples: '青田、福州峨嵋、寿山、上虞' }, { belt: '华北与华中零星区', provinces: '北京、内蒙古', types: '热液蚀变型', examples: '门头沟' }], global: [{ region: '东亚与非洲', countries: '日本、韩国、南非、印度', notes: '中韩日三国叶蜡石玻纤与耐火消费最为集中' }] }
    },

    'refractory-clay': {
      id: 'refractory-clay', name: '耐火黏土', symbol: 'Al-Clay', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '冶金高炉、玻璃窑炉与水泥回转窑耐火砖基础原料，华北石炭—二叠系硬质/高铝黏土储量雄厚。',
      genesisTags: ['沉积/层控型'],
      standards: [{ code: 'DZ/T 0206-2020', title: '矿产地质勘查规范 高岭土、叶蜡石、耐火黏土', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '海陆交互相硬质/高铝黏土 · 软质耐火黏土', gradeBrief: 'Al₂O₃ 32%–45%+，耐火度 ≥1730–1770 ℃', gridBrief: 'II 类 100–200 × 100 m', scaleBrief: '大型 ≥ 1,000 万吨（矿石量）' },
      depositTypes: [
        { name: '石炭—二叠系沉积硬质/高铝黏土', importance: '我国耐火材料绝对支柱（常与铝土矿伴生）', hostRock: '本溪组/太原组含铝泥岩与硬质黏土层', features: '致密块状、Al₂O₃ 高、耐火度高（1730–1790 ℃），可作焦宝石与莫来石原料。', examples: '山西阳泉/孝义、河南巩义/焦作、山东淄博、河北唐山' }
      ],
      genesis: { mechanism: '古风化剥蚀富铝硅质黏土物质在海陆交互相滨海沼泽/泻湖盆地中分选沉积并脱碱成岩。', controls: '古侵蚀面不整合与石炭—二叠系含铝含煤标志层。', epoch: '石炭—二叠纪', indicators: '灰色/浅灰致密贝壳状断口硬质黏土层与铝土矿层位互层。' },
      oreMinerals: { primary: ['高岭石', '硬水铝石/一水硬铝石', '水云母'], associated: ['铝土矿', '煤炭', '黄铁矿（有害）', '硫铁矿'] },
      indicators: { columns: ['矿石品级', 'Al₂O₃', '耐火度 / 杂质'], rows: [['高铝/特级硬质黏土', '≥ 42%–45%', '耐火度 ≥1770 ℃，Fe₂O₃ ≤2.0%'], ['一级/二级硬质黏土', '32%–40%', '耐火度 ≥1730 ℃，CaO 低']], associatedNote: '摘自 DZ/T 0206-2020 耐火黏土一般工业指标；注意与沉积铝土矿边界过渡。', caveat: STANDARD_CAVEAT + ' 须系统开展耐火度（℃）与灼失量测试。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 1,000', medium: '200 ～ <1,000', small: '< 200', source: 'DZ/T 0400-2022', extra: '序号 122 耐火黏土以矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0206-2020 耐火黏土参考基本勘查工程间距', methods: '沿含铝标志层布置地质填图、槽探及规则钻探网度。', types: [{ type: 'I 类型', level: '简单型', features: '稳定连续巨厚层状矿体。', strike: '200–400 m', dip: '200 m', strikeNum: 300, dipNum: 200, examples: '华北平缓大矿区' }, { type: 'II 类型', level: '中等型', features: '似层状、厚度中等变化。', strike: '100–200 m', dip: '100 m', strikeNum: 150, dipNum: 100, examples: '阳泉、巩义、淄博矿段' }, { type: 'III 类型', level: '复杂型', features: '受岩溶底板起伏控制的不规则透镜体。', strike: '50–100 m', dip: '50 m', strikeNum: 75, dipNum: 50, examples: '小型溶斗型矿体' }], note: '硬质黏土与软质/半软质黏土应分别圈定估算资源量。' },
      distribution: { china: [{ belt: '晋冀鲁豫耐火黏土带', provinces: '山西、河南、山东、河北', types: '海陆交互相沉积型', examples: '阳泉、孝义、巩义、淄博、唐山' }], global: [{ region: '欧洲与北美', countries: '乌克兰、德国、美国', notes: '优质硬质焦宝石原料国际贸易中中国占重要份额' }] }
    },

    barite: {
      id: 'barite', name: '重晶石·毒重石', symbol: 'BaSO₄', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '油气钻井泥浆加重剂（占消费约 80%）、化工钡盐与防辐射混凝土关键非金属矿产，我国储量与出口量长期居全球首位。',
      genesisTags: ['沉积/层控型', '热液脉型', '风化壳/砂矿型'],
      standards: [{ code: 'DZ/T 0211-2020', title: '矿产地质勘查规范 重晶石、毒重石、萤石、硼', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '海相层控沉积型（天柱式） · 热液脉型 · 残坡积', gradeBrief: '原生 BaSO₄ 边界 30% / 最低工业 50%', gridBrief: 'II 类 100–200 × 50–100 m', scaleBrief: '大型 ≥ 1,000 万吨（矿石量）' },
      depositTypes: [
        { name: '海相层控沉积型重晶石/毒重石矿床', importance: '我国世界级超大型主产类型', hostRock: '早寒武世黑色硅质岩、碳质页岩建造', features: '呈巨厚层状、似层状稳定延伸，BaSO₄ 品位普遍 70%–90%。', examples: '贵州天柱大河边、湖南新晃、陕西紫阳（毒重石 BaCO₃）' },
        { name: '热液脉型与残坡积型重晶石', importance: '化工高白度重晶石与易采富矿源', hostRock: '灰岩/碎屑岩断裂带及风化残坡积层', features: '品位高、易重选富集，部分白度极佳适宜涂料填料。', examples: '广西象州/扶绥、福建永安、湖北宜昌' }
      ],
      genesis: { mechanism: '海底热泉喷流富 Ba²⁺ 流体与海水硫酸盐混合化学沉淀形成巨型层控重晶石；后生热液沿断裂沉淀脉状重晶石。', controls: '早寒武世黑色硅泥岩层位与同生断裂盆地；区域断裂裂隙带。', epoch: '早寒武世（层控主期）、燕山期（脉型）', indicators: '高密度白色/灰白色板状晶体（比重 4.3–4.5）、明显重力微异常。' },
      oreMinerals: { primary: ['重晶石 (BaSO₄)', '毒重石 (BaCO₃)'], associated: ['石英', '方解石', '黄铁矿', '铅/锌硫化物（局部）'] },
      indicators: { columns: ['矿床类型', '边界 / 工业指标', '厚度要求'], rows: [['原生重晶石矿', 'BaSO₄ 30% / 50%', '可采 0.8–1.5 m / 剔除 1–2 m'], ['残坡积重晶石矿', '含矿率 ≥0.5 t/m³（BaSO₄≥45%）', '可采 0.30 m']], associatedNote: '摘自 DZ/T 0211-2020 附录 I；钻井泥浆级重点考核密度（≥4.2 g/cm³）与水溶盐含量。', caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0211-2020。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 1,000', medium: '200 ～ <1,000', small: '< 200', source: 'DZ/T 0400-2022', extra: '序号 100 重晶石按矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0211-2020 附录 B 重晶石基本勘查工程间距', methods: '地表填图追踪标志层，槽探剥露结合钻探控制厚度与密度指标。', types: [{ type: 'I 类型', level: '简单型', features: '规模巨大层状稳定沉积矿。', strike: '200–400 m', dip: '100–200 m', strikeNum: 300, dipNum: 150, examples: '贵州天柱大河边' }, { type: 'II 类型', level: '中等型', features: '大中型脉状/似层状矿体。', strike: '100–200 m', dip: '50–100 m', strikeNum: 150, dipNum: 75, examples: '广西象州潘村、扶绥' }, { type: 'III 类型', level: '复杂型', features: '残坡积囊体或复杂毒重石脉。', strike: '50–100 m', dip: '50 m', strikeNum: 75, dipNum: 50, examples: '永安李坊、紫阳黄柏树湾' }], note: '钻井用与化工高白度用矿石需分品级圈定。' },
      distribution: { china: [{ belt: '黔湘桂陕层控重晶石/毒重石带', provinces: '贵州、湖南、广西、陕西、福建', types: '层控沉积/热液脉型', examples: '天柱大河边、新晃、象州、紫阳' }], global: [{ region: '南亚、中东与北美', countries: '印度、摩洛哥、土耳其、哈萨克斯坦', notes: '印度安得拉邦芒甘佩特为世界级超大型重晶石矿' }] }
    },

    'halite-mirabilite': {
      id: 'halite-mirabilite', name: '石盐·芒硝', symbol: 'NaCl', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '两碱化工（氯碱烧碱/纯碱）、食用盐与日化玻璃基础盐类矿产，国内岩盐与钙芒硝储量极为丰富，普遍采用钻井水溶法开采。',
      genesisTags: ['沉积/层控型', '伟晶岩/盐湖型'],
      standards: [{ code: 'DZ/T 0212.3-2020', title: '盐类 第3部分：古代固体盐类', role: '主执行规范' }, { code: 'DZ/T 0212.2-2020', title: '盐类 第2部分：现代盐湖盐类', role: '盐湖盐类规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '古代蒸发岩井矿盐/钙芒硝 · 现代盐湖石盐', gradeBrief: '水溶石盐 NaCl 边界 ≥30% / 工业 ≥50%', gridBrief: 'II 类 400 × 400 m（水溶开采）', scaleBrief: '矿盐 ≥ 10 亿t；芒硝 ≥ 1,000 万t' },
      depositTypes: [
        { name: '古代海相/陆相蒸发岩固体岩盐与钙芒硝', importance: '我国工业盐与元明粉绝对支柱', hostRock: '三叠系—古近系膏盐—泥岩蒸发建造', features: '盐层厚数十至数百米，普遍采用双井连通钻井水溶开采。', examples: '四川自贡/眉山、江苏淮安、湖北应城、江西樟树、山西运城（盐湖芒硝）' },
        { name: '现代盐湖石盐/芒硝矿床', importance: '西北综合盐化原料', hostRock: '第四系内陆封闭干旱盐湖', features: '露天机械采盐，常与钾、镁、锂、硼共生。', examples: '青海茶卡/柯柯盐湖、新疆七角井' }
      ],
      genesis: { mechanism: '封闭海湾或干旱内陆湖盆强烈蒸发浓缩，按溶解度顺序沉淀碳酸盐→石膏→石盐/芒硝→钾镁盐。', controls: '干旱蒸发古气候、封闭盆地沉降中心与隔水泥岩顶板保护。', epoch: '三叠纪—古近纪（井矿盐）、第四纪（盐湖盐）', indicators: '咸泉/盐露头、低密度—高阻—高声速地球物理测井标志。' },
      oreMinerals: { primary: ['石盐 (NaCl)', '无水芒硝/芒硝 (Na₂SO₄)', '钙芒硝'], associated: ['硬石膏/石膏', '钾石盐', '天然碱', '溴/碘（卤水）'] },
      indicators: { columns: ['矿种', '边界 / 工业指标', '卫生与杂质限制'], rows: [['石盐（钻井水溶）', 'NaCl ≥30% / ≥50%', '食用盐严控 Ba/F/Pb/As（DZ/T 0212.3）'], ['芒硝 / 钙芒硝', 'Na₂SO₄ 15%–20% / 25%–30%', '区分可溶与难溶杂质']], associatedNote: '摘自 DZ/T 0212.3-2020 与 DZ/T 0400-2022 序号 98/147。', caveat: STANDARD_CAVEAT + ' 钻探必须使用饱和盐水泥浆取芯防溶失。' },
      scale: { unit: '亿吨 / 万吨', large: '矿盐 ≥10 亿t / 芒硝 ≥1,000 万t', medium: '矿盐 1–10 亿t / 芒硝 100–1,000 万t', small: '矿盐 <1 亿t / 芒硝 <100 万t', source: 'DZ/T 0400-2022', extra: '含钙芒硝大型下限为 1 亿t Na₂SO₄。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0212.3-2020 古代固体盐类参考工程间距', methods: '二维地震圈定盐盆与断层，饱和卤水岩芯钻探配合综合测井。', types: [{ type: 'I 类型', level: '简单型', features: '平缓连续巨厚盐盆中心。', strike: '800 m', dip: '800 m', strikeNum: 800, dipNum: 800, examples: '淮安/樟树大型岩盐盆' }, { type: 'II 类型', level: '中等型', features: '含泥岩夹层中等变化盐体。', strike: '400 m', dip: '400 m', strikeNum: 400, dipNum: 400, examples: '自贡/应城典型区段' }, { type: 'III 类型', level: '复杂型', features: '盐底辟/断层复杂边界区。', strike: '200 m', dip: '200 m', strikeNum: 200, dipNum: 200, examples: '边缘相变薄盐层' }], note: '水溶开采须重点查明顶板隔水岩层完整性及盐穴稳定性。' },
      distribution: { china: [{ belt: '川鄂苏赣井矿盐区', provinces: '四川、湖北、江苏、江西', types: '古代蒸发岩', examples: '自贡、应城、淮安、樟树' }, { belt: '西北盐湖盐区', provinces: '青海、新疆、内蒙古', types: '现代盐湖', examples: '茶卡、柯柯、吉兰泰' }], global: [{ region: '北美、欧洲与中东', countries: '美国、德国、加拿大、墨西哥、澳大利亚', notes: '全球岩盐与海盐储量充沛、分布广泛' }] }
    },

    limestone: {
      id: 'limestone', name: '石灰岩·水泥配料', symbol: 'CaCO₃', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '水泥建材、钢铁冶金熔剂与化工电石/纯碱消耗量最大的基础矿产，我国寒武—奥陶、石炭—二叠与三叠系海相灰岩广泛分布。',
      genesisTags: ['沉积/层控型'],
      standards: [{ code: 'DZ/T 0213-2020', title: '矿产地质勘查规范 石灰岩、水泥配料类', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '海相碳酸盐台地厚层化学沉积灰岩', gradeBrief: '水泥用 CaO ≥45%(边)/≥48%(工)，MgO≤3.0%', gridBrief: 'II 类 150 × 150 m（走向倾向一致）', scaleBrief: '大型 ≥ 8,000 万吨（水泥用灰岩）' },
      depositTypes: [
        { name: '海相碳酸盐台地厚层石灰岩', importance: '水泥熟料与冶金熔剂绝对主力', hostRock: '寒武—奥陶、泥盆—石炭—二叠及三叠系灰岩', features: '储量巨大、品质均一、适宜大型山坡露天开采与全矿综合配矿。', examples: '全国各水泥与钢铁基地周边广泛分布' }
      ],
      genesis: { mechanism: '温暖浅海碳酸盐台地化学沉淀与生物碎屑堆积成岩形成巨厚纯石灰岩建造。', controls: '碳酸盐台地沉积相带、白云石化改造程度（控制 MgO）。', epoch: '寒武—奥陶纪、泥盆—三叠纪', indicators: '青灰色厚层灰岩露头、稀盐酸剧烈起泡、岩溶地貌特征。' },
      oreMinerals: { primary: ['方解石 (CaCO₃)'], associated: ['白云石（有害 MgO）', '黏土质夹层（水泥配料）', '燧石结核（有害 SiO₂）'] },
      indicators: { columns: ['用途', 'CaO / MgO', '有害杂质上限'], rows: [['水泥用灰岩一级', 'CaO ≥48%（边≥45%），MgO ≤3.0%', 'fSiO₂≤4.0%，K₂O+Na₂O≤0.6%'], ['冶金熔剂用灰岩', 'CaO ≥50%–52%，MgO ≤2.0%', 'S≤0.08%，P≤0.04%']], associatedNote: '摘自 DZ/T 0213-2020 表 G.1；水泥配料砂岩/页岩/泥岩可同矿区配套勘查。', caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0213-2020。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 8,000（水泥用）', medium: '3,000 ～ <8,000', small: '< 3,000', source: 'DZ/T 0400-2022', extra: '序号 107 水泥用灰岩按矿石量核定。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0213-2020 表 B.1 基本勘查工程间距（走向=倾向）', methods: '地表地质填图+岩溶率调查，配合规则方形钻探网与连续岩芯分段化验。', types: [{ type: 'I 类型', level: '简单型', features: '层状稳定、岩溶不发育。', strike: '300 m', dip: '300 m', strikeNum: 300, dipNum: 300, examples: '大型均质水泥灰岩矿' }, { type: 'II 类型', level: '中等型', features: '含少量白云岩/燧石夹层或中等岩溶。', strike: '150 m', dip: '150 m', strikeNum: 150, dipNum: 150, examples: '常规水泥/熔剂灰岩矿' }, { type: 'III 类型', level: '复杂型', features: '岩溶发育强烈或化学成分波动大。', strike: '75 m', dip: '75 m', strikeNum: 75, dipNum: 75, examples: '强岩溶区复杂灰岩矿' }], note: '水泥灰岩矿山通常需查清岩溶充填物比例并纳入综合配矿。' },
      distribution: { china: [{ belt: '华北—华东—西南广泛分布', provinces: '全国主要省区', types: '海相沉积灰岩', examples: '安徽巢湖/芜湖、河北唐山、广西/广东/四川' }], global: [{ region: '全球广泛分布', countries: '全球各大洲碳酸盐台地区', notes: '典型大宗地产地销型基础矿产' }] }
    },

    'dimension-stone': {
      id: 'dimension-stone', name: '饰面用石材', symbol: 'Stone', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '高端建筑幕墙与室内装饰荒料石材，以花岗岩、大理岩与玄武岩为主，核心评价荒料率、色泽花纹与物理力学性能。',
      genesisTags: ['岩浆型', '沉积/层控型'],
      standards: [{ code: 'DZ/T 0291-2015', title: '饰面石材矿产地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '花岗岩类岩浆侵入体 · 变质大理岩', gradeBrief: '荒料率 ≥15%–25% · 花岗岩抗压 ≥100 MPa', gridBrief: 'II 类 100 × 100 m（配合节理裂隙统计）', scaleBrief: '大型 ≥ 1,000 万 m³' },
      depositTypes: [
        { name: '饰面用花岗岩矿床', importance: '外墙干挂与市政工程主选石材', hostRock: '中生代均质少裂隙花岗岩、闪长岩、辉长岩', features: '硬度高、耐风化、色泽稳定，适合大型绳锯/台阶开采。', examples: '福建晋江/南安、湖北麻城、山东莱州、广西岑溪' },
        { name: '饰面用大理岩矿床', importance: '室内高端装饰石材', hostRock: '区域/接触变质纯白或纹理大理岩', features: '花纹丰富、易加工抛光，须严控节理裂隙与色斑色线。', examples: '云南大理、广西贺州、四川宝兴（东方白）' }
      ],
      genesis: { mechanism: '大型中酸性岩浆岩体冷凝结晶均匀（花岗石）；碳酸盐岩经区域或热接触变质重结晶（大理石）。', controls: '低裂隙密度节理构造、岩相均一性与风化剥蚀深度。', epoch: '中生代为主（花岗石）、古生代—元古代（大理石）', indicators: '地表球状风化完整岩块、节理玫瑰图统计优势方向、抛光板材小样观感。' },
      oreMinerals: { primary: ['石英/长石/黑云母（花岗石）', '方解石/白云石（大理石）'], associated: ['黄铁矿/色斑色线（有害缺陷）'] },
      indicators: { columns: ['项目', '花岗石要求', '大理石要求'], rows: [['荒料率', '一般 ≥15%–25%', '一般 ≥15%–25%'], ['干燥抗压强度', '≥ 100 MPa', '≥ 50 MPa'], ['放射性核素', '符合 GB 6566 A/B 类', '符合 A 类标准']], associatedNote: '摘自 DZ/T 0291-2015 表 E.1；饰面石材不按化学品位而按荒料率与外观装饰性定级。', caveat: STANDARD_CAVEAT + ' 需实测大块体试采荒料率验证。' },
      scale: { unit: '万立方米（矿石/荒料体量）', large: '≥ 1,000', medium: '200 ～ <1,000', small: '< 200', source: 'DZ/T 0400-2022', extra: '序号 138 饰面用石材以万立方米计。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0291-2015 饰面石材基本勘查工程间距参考', methods: '精细节理裂隙测量、岩芯完整性 RQD 统计、放射性检验及试采荒料试验。', types: [{ type: 'I 类型', level: '简单型', features: '节理稀少、色泽极为均匀的大岩体。', strike: '200 m', dip: '200 m', strikeNum: 200, dipNum: 200, examples: '麻城/莱州大型花岗岩矿' }, { type: 'II 类型', level: '中等型', features: '节理中等发育或含少量脉岩。', strike: '100 m', dip: '100 m', strikeNum: 100, dipNum: 100, examples: '常见花岗石/大理石矿' }, { type: 'III 类型', level: '复杂型', features: '节理裂隙发育或纹理多变。', strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50, examples: '高价值稀缺花色大理岩' }], note: '钻探应结合裂隙方向布置斜孔以准确计算三维体裂隙率与荒料率。' },
      distribution: { china: [{ belt: '东南—华中—华北—西南石材基地', provinces: '福建、湖北、山东、广西、四川、云南', types: '花岗岩/大理岩', examples: '麻城、莱州、贺州、宝兴、大理' }], global: [{ region: '欧洲、南美与南亚', countries: '意大利、土耳其、巴西、印度', notes: '意大利卡拉拉与巴西为全球高端大理石与奢石标杆产区' }] }
    },

    'aggregate-stone': {
      id: 'aggregate-stone', name: '建筑用石料', symbol: 'Agg', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '高速公路、高铁、水利与城市基建最大宗砂石骨料矿产，涵盖建筑用灰岩、白云岩、花岗岩、玄武岩及凝灰岩。',
      genesisTags: ['沉积/层控型', '岩浆型'],
      standards: [{ code: 'DZ/T 0341-2020', title: '矿产地质勘查规范 建筑用石料类', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '沉积灰岩/白云岩 · 火成花岗岩/玄武岩 · 片麻岩', gradeBrief: '水饱和抗压：沉积≥30 / 变质≥60 / 火成≥80 MPa', gridBrief: 'II 类 200 × 200 m（露采）', scaleBrief: '大型 ≥ 4,000 万 m³' },
      depositTypes: [
        { name: '沉积碳酸盐岩与火成/变质岩骨料矿床', importance: '基建与绿色大型矿山核心主体', hostRock: '灰岩、白云岩、花岗岩、玄武岩、片麻岩等', features: '单矿山年产规模可达千万吨级，强调机制砂石级配与绿色抑尘开采。', examples: '浙江湖州、安徽池州/铜陵、湖北黄石/武穴等长江沿线大型砂石基地' }
      ],
      genesis: { mechanism: '沉积作用、岩浆作用或区域变质作用形成的致密坚硬岩石体。', controls: '岩体完整厚度、风化剥蚀覆盖层薄厚与运距市场条件。', epoch: '各时代均广泛产出', indicators: '新鲜基岩出露、风化层厚度测绘与力学性能试验。' },
      oreMinerals: { primary: ['方解石/白云石（沉积）', '石英/长石（火成/变质）'], associated: ['风化土剥离物（覆土综合利用）'] },
      indicators: { columns: ['岩类', '水饱和抗压强度', '骨料工艺要求'], rows: [['沉积岩（灰岩/白云岩）', '≥ 30 MPa', '压碎值、坚固性与碱集料活性合格'], ['变质岩（片麻岩等）', '≥ 60 MPa', '控制针片状含量'], ['火成岩（花岗/玄武岩）', '≥ 80 MPa', '高标号混凝土/高速路面优选']], associatedNote: '摘自 DZ/T 0341-2020 表 D.1；必须测定全/强风化层并扣除为剥离废石。', caveat: STANDARD_CAVEAT + ' 需评估环保水保与运距经济半径。' },
      scale: { unit: '万立方米（矿石体量）', large: '≥ 4,000', medium: '1,000 ～ <4,000', small: '< 1,000', source: 'DZ/T 0400-2022', extra: '序号 137 建筑用石料以万立方米计。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0341-2020 建筑用石料露采参考间距', methods: '地形测绘结合稀疏至中等钻探核实风化壳界线、夹层与力学指标。', types: [{ type: 'I 类型', level: '简单型', features: '单一巨厚均质岩体。', strike: '400 m', dip: '400 m', strikeNum: 400, dipNum: 400, examples: '沿江大型均质灰岩骨料山' }, { type: 'II 类型', level: '中等型', features: '夹层或风化起伏中等。', strike: '200 m', dip: '200 m', strikeNum: 200, dipNum: 200, examples: '常规花岗岩/白云岩骨料矿' }, { type: 'III 类型', level: '复杂型', features: '夹层多或强岩溶破碎区。', strike: '100 m', dip: '100 m', strikeNum: 100, dipNum: 100, examples: '复杂丘陵混合岩骨料矿' }], note: '重点查明覆盖层剥采比及矿区外运水陆通道。' },
      distribution: { china: [{ belt: '长江沿线及珠三角/京津冀基建圈', provinces: '安徽、湖北、浙江、广东、河北', types: '灰岩/花岗岩/玄武岩', examples: '湖州、池州、黄石、武穴' }], global: [{ region: '全球基建城市圈周边', countries: '各地产销平衡', notes: '典型高运费、强区域半径矿产' }] }
    },

    calcite: {
      id: 'calcite', name: '方解石', symbol: 'CaCO₃*', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '高白度重质碳酸钙（GCC）超细粉体原料，广泛用于高端造纸、涂料、塑料、密封胶与食品医药填料。',
      genesisTags: ['热液脉型', '沉积/层控型'],
      standards: [{ code: 'DZ/T 0321-2018', title: '方解石矿地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '热液脉状粗晶方解石 · 大理岩重结晶型', gradeBrief: 'CaCO₃ ≥96%–98%，白度 ≥90%–94%，Fe₂O₃≤0.08%', gridBrief: 'II 类 100 × 50–100 m', scaleBrief: '大型 ≥ 1,000 万吨（矿石量）' },
      depositTypes: [
        { name: '热液脉状粗晶纯白方解石', importance: '高端超细重钙核心矿源', hostRock: '灰岩/大理岩断裂裂隙带', features: 'CaCO₃ 含量极高（>98%）、晶粒粗大、洁白纯净、Fe/Mn/Si 极低。', examples: '广西贺州、四川雅安、安徽青阳/泾县' },
        { name: '变质重结晶洁白大理岩型', importance: '大型规模化重钙基地', hostRock: '前寒武纪—古生代纯白色大理岩', features: '储量巨大、品质较稳定，适于大型矿山配套粉体加工。', examples: '广西贺州（世界级白大理石重钙基地）、湖南临武、江西永丰' }
      ],
      genesis: { mechanism: '地下热液沿断裂溶解碳酸盐岩后重新沉淀粗晶纯白方解石脉；或纯碳酸盐岩经热变质重结晶脱碳增白。', controls: '低铁纯灰岩原岩、断裂容矿构造与后生褪色热液作用。', epoch: '各造山期热液活动期', indicators: '雪白色三组完全解理晶面、稀盐酸剧烈起泡、低铁锰杂质。' },
      oreMinerals: { primary: ['方解石 (CaCO₃)'], associated: ['白云石（需控 MgO）', '石英/铁锰染色（有害）'] },
      indicators: { columns: ['级别', 'CaCO₃ / 白度', '杂质限制'], rows: [['高端超细重钙级', 'CaCO₃ ≥98%，白度 ≥94%', 'Fe₂O₃≤0.08%，酸不溶物≤0.5%'], ['一般化工/填料级', 'CaCO₃ ≥96%，白度 ≥90%', 'Fe₂O₃≤0.15%，SiO₂≤1.0%']], associatedNote: '摘自 DZ/T 0321-2018；重点考核干白度、黄度指数与沉降体积。', caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0321-2018。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 1,000', medium: '200 ～ <1,000', small: '< 200', source: 'DZ/T 0400-2022', extra: '序号 103 方解石以矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0321-2018 方解石参考基本勘查工程间距', methods: '槽探揭露脉带与白度分带，钻探控制深部延深与铁染界线。', types: [{ type: 'I 类型', level: '简单型', features: '规模大连续白色大理岩型矿体。', strike: '200 m', dip: '100 m', strikeNum: 200, dipNum: 100, examples: '贺州大型重钙矿体' }, { type: 'II 类型', level: '中等型', features: '大中型脉状/似层状矿体。', strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75, examples: '安徽青阳/四川雅安' }, { type: 'III 类型', level: '复杂型', features: '薄脉状、白度变化剧烈。', strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50, examples: '小型热液方解石脉' }], note: '需分白度品级采样以指导分采分选。' },
      distribution: { china: [{ belt: '桂皖川赣高白重钙带', provinces: '广西、安徽、四川、江西', types: '脉型/大理岩重结晶型', examples: '贺州、青阳、雅安、永丰' }], global: [{ region: '欧亚与北美', countries: '土耳其、越南、意大利、美国', notes: '越南义安与土耳其白大理石粉体为国际重钙重要出口源' }] }
    },

    wollastonite: {
      id: 'wollastonite', name: '硅灰石·透辉石·透闪石', symbol: 'CaSiO₃', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '针状增强工程塑料、陶瓷坯体、刹车片与石棉替代环保矿物填料，我国吉林、江西硅灰石产量全球领先。',
      genesisTags: ['夕卡岩型'],
      standards: [{ code: 'DZ/T 0323-2018', title: '硅灰石、透辉石、透闪石、长石矿产地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '接触热变质与夕卡岩交代型', gradeBrief: '硅灰石含量边界 30%–40% / 工业 50%–60%，长径比 ≥10:1', gridBrief: 'II 类 100 × 50–100 m', scaleBrief: '大型 ≥ 200 万吨（矿石量）' },
      depositTypes: [
        { name: '接触热变质 / 夕卡岩型硅灰石矿床', importance: '我国与全球主力工业类型', hostRock: '中酸性侵入体与含硅灰岩/白云岩接触带', features: '呈白色放射状、针状纤维集合体，高白度、低灼失量、针状长径比高。', examples: '吉林梨树/磐石、江西新余/上高、湖北大冶、辽宁法库' }
      ],
      genesis: { mechanism: '中酸性岩浆热接触变质促使碳酸盐岩与硅质发生脱碳交代反应（CaCO₃+SiO₂→CaSiO₃+CO₂↑）。', controls: '侵入岩体与含硅碳酸盐岩接触带热晕。', epoch: '海西期—燕山期', indicators: '白色放射状针状集合体、与石榴子石/透辉石/方解石共生。' },
      oreMinerals: { primary: ['硅灰石 (CaSiO₃)', '透辉石', '透闪石'], associated: ['方解石', '石英', '石榴子石（有害含铁）'] },
      indicators: { columns: ['项目', '一般工业指标', '针状填料附加'], rows: [['硅灰石含量', '边界 30%–40% / 工业 50%–60%', '烧失量小、白度 ≥80%–85%'], ['长径比（高长径比）', '≥ 10:1 ～ 15:1', '塑料/橡胶增强核心物理指标']], associatedNote: '摘自 DZ/T 0323-2018；重点控制 Fe₂O₃ 与伴生方解石分离度。', caveat: STANDARD_CAVEAT + ' 需同时评价针状形貌保护选矿工艺。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 200', medium: '50 ～ <200', small: '< 50', source: 'DZ/T 0400-2022', extra: '序号 82 硅灰石以矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0323-2018 参考基本勘查工程间距', methods: '沿接触带加密槽探与钻探，测定物相含量、白度及粉体长径比。', types: [{ type: 'I 类型', level: '简单型', features: '较厚连续似层状接触带矿体。', strike: '200 m', dip: '100 m', strikeNum: 200, dipNum: 100, examples: '吉林梨树大型矿段' }, { type: 'II 类型', level: '中等型', features: '似层状/透镜状矿体。', strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75, examples: '江西新余、辽宁法库' }, { type: 'III 类型', level: '复杂型', features: '不规则夕卡岩小囊体。', strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50, examples: '局部高纯针状矿囊' }], note: '透辉石与透闪石矿床（须防石棉）参照同规范执行。' },
      distribution: { china: [{ belt: '东北与赣鄂硅灰石矿集区', provinces: '吉林、辽宁、江西、湖北', types: '夕卡岩/热变质型', examples: '梨树、磐石、新余、大冶' }], global: [{ region: '南亚、北美与北欧', countries: '印度、美国、墨西哥、芬兰', notes: '印度与中国长期主导全球针状硅灰石出口' }] }
    },

    feldspar: {
      id: 'feldspar', name: '长石（钾/钠长石）', symbol: 'Fsp', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '玻璃制造、陶瓷坯釉料与搪瓷核心助熔非金属矿产，涵盖花岗伟晶岩、细晶岩/花岗岩风化及霞石正长岩型。',
      genesisTags: ['伟晶岩/盐湖型', '岩浆型'],
      standards: [{ code: 'DZ/T 0323-2018', title: '硅灰石、透辉石、透闪石、长石矿产地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '花岗伟晶岩型 · 花岗岩/细晶岩型', gradeBrief: 'K₂O+Na₂O ≥10%–12%，Fe₂O₃ ≤0.2%–0.5%', gridBrief: 'II 类 100 × 50–100 m', scaleBrief: '大型 ≥ 1,000 万吨（矿石量）' },
      depositTypes: [
        { name: '花岗伟晶岩型钾/钠长石矿', importance: '高品位玻璃陶瓷原料', hostRock: '花岗伟晶岩脉粗晶长石带', features: '碱金属总量高（11%–14%）、铁钛杂质低。', examples: '山西、内蒙古、湖南衡山、陕西' },
        { name: '风化花岗岩/细晶岩型长石矿', importance: '大型建筑陶瓷瓷土主力', hostRock: '低铁白花岗岩/钠长花岗岩/瓷石', features: '储量巨大、适于大规模露采磁选提纯。', examples: '江西宜春/高安、福建、广东、广西' }
      ],
      genesis: { mechanism: '花岗质岩浆结晶分异富集钾钠铝硅酸盐矿物，形成岩脉或大型细晶岩/风化岩体。', controls: '低铁白花岗岩体及伟晶岩脉群。', epoch: '各造山期', indicators: '粗大肉红色/白色具解理长石露头与极低暗色铁镁矿物含量。' },
      oreMinerals: { primary: ['钾长石 (微斜/正长石)', '钠长石'], associated: ['石英', '白云母', '锂/钽/铌（宜春型）'] },
      indicators: { columns: ['用途', '碱含量 K₂O+Na₂O', 'Fe₂O₃ 上限'], rows: [['日用陶瓷/高档玻璃级', '≥ 11%–12%', '≤ 0.2%–0.3%'], ['建筑陶瓷普通级', '≥ 10%', '≤ 0.5%']], associatedNote: '摘自 DZ/T 0323-2018；低铁与烧后白度决定工业售价等级。', caveat: STANDARD_CAVEAT + ' 需实测强磁选除铁后的精矿 Fe₂O₃ 含量。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 1,000', medium: '200 ～ <1,000', small: '< 200', source: 'DZ/T 0400-2022', extra: '序号 91 长石按矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0323-2018 长石参考基本勘查工程间距', methods: '地表填图剥土结合钻探，按 K/Na 比值与 Fe₂O₃ 分品级评价。', types: [{ type: 'I 类型', level: '简单型', features: '大型均一细晶岩/花岗岩体。', strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150, examples: '华南大型瓷石长石矿' }, { type: 'II 类型', level: '中等型', features: '大中型伟晶岩脉群。', strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75, examples: '晋蒙湘典型长石脉' }, { type: 'III 类型', level: '复杂型', features: '狭小分支脉体。', strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50, examples: '小型富钾长石脉' }], note: '常与高岭土、石英伴生，宜综合回收降低尾矿量。' },
      distribution: { china: [{ belt: '华南与华北长石基地', provinces: '江西、福建、广东、湖南、山西、内蒙古', types: '伟晶岩/细晶岩型', examples: '衡山、宜春、高安' }], global: [{ region: '地中海与欧亚', countries: '土耳其、意大利、印度、泰国', notes: '土耳其为全球最大长石海运出口国' }] }
    },

    'kyanite-group': {
      id: 'kyanite-group', name: '蓝晶石·红柱石·矽线石', symbol: 'Al₂SiO₅', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '高铝莫来石耐火材料（“三石”矿产）核心原料，高温煅烧体积微膨胀可显著提升钢铁/玻璃窑炉抗剥落寿命。',
      genesisTags: ['沉积/层控型'],
      standards: [{ code: 'DZ/T 0324-2018', title: '蓝晶石、红柱石、矽线石矿产地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '区域变质片岩/片麻岩 · 热接触角岩（红柱石）', gradeBrief: '矿物含量边界 6%–10% / 工业 10%–15%', gridBrief: 'II 类 100 × 50–100 m', scaleBrief: '大型 ≥ 200 万吨（矿物量）' },
      depositTypes: [
        { name: '区域变质片岩/片麻岩型（蓝晶石/矽线石）', importance: '高铝不定形耐火主力', hostRock: '前寒武纪高铝泥质变质片岩、片麻岩', features: '规模大，易浮选/重磁联合富集至精矿 Al₂O₃ ≥54%–58%。', examples: '江苏沭阳韩山、河南南阳隐山、黑龙江鸡西、内蒙古乌拉特中旗' },
        { name: '接触热变质角岩型红柱石', importance: '免煅烧直接制砖优质原料', hostRock: '侵入体外接触带富铝碳质角岩', features: '红柱石粗大呈空晶石状，煅烧转化膨胀率低。', examples: '新疆拜城、陕西丹凤、辽宁岫岩' }
      ],
      genesis: { mechanism: '富铝泥质沉积岩经不同温压条件变质结晶：高压形成蓝晶石，低压高温形成红柱石，高温形成矽线石（Al₂SiO₅ 同质多象）。', controls: '高铝变质建造与区域/接触变质相带。', epoch: '前寒武纪（蓝晶石/矽线石）、海西—燕山期（红柱石）', indicators: '蓝色刀片状蓝晶石、十字状/方形柱状红柱石、纤维束状矽线石。' },
      oreMinerals: { primary: ['蓝晶石', '红柱石', '矽线石'], associated: ['石英', '云母', '石榴子石', '石墨（局部共生）'] },
      indicators: { columns: ['指标', '参考值', '说明'], rows: [['原矿矿物含量', '边界 6%–10% / 工业 10%–15%', '选矿精矿回收率决定经济性'], ['精矿质量', 'Al₂O₃ ≥54%–58%，Fe₂O₃ ≤1.0%–1.5%', '耐火度 ≥1770–1810 ℃']], associatedNote: '摘自 DZ/T 0324-2018；原矿含矿率须结合选冶工艺矿物学核定。', caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0324-2018。' },
      scale: { unit: '万吨（矿物量）', large: '≥ 200', medium: '50 ～ <200', small: '< 50', source: 'DZ/T 0400-2022', extra: '序号 79–81 三石矿均以矿物资源量计。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0324-2018 参考基本勘查工程间距', methods: '地质填图区分变质相带，结合槽探/钻探与光学定量/选矿小样测定。', types: [{ type: 'I 类型', level: '简单型', features: '大型连续片岩/角岩含矿带。', strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150, examples: '江苏沭阳、河南隐山' }, { type: 'II 类型', level: '中等型', features: '似层状中等变化矿体。', strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75, examples: '鸡西矽线石、拜城红柱石' }, { type: 'III 类型', level: '复杂型', features: '薄而不连续透镜体。', strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50, examples: '复杂褶皱转折端' }], note: '化学物相法对三石矿通用性较差，宜以岩矿定量与选矿试验结果相互校验。' },
      distribution: { china: [{ belt: '苏豫黑蒙疆三石基地', provinces: '江苏、河南、黑龙江、内蒙古、新疆', types: '区域变质/接触变质型', examples: '沭阳韩山、南阳隐山、拜城' }], global: [{ region: '南部非洲、北美与欧洲', countries: '南非、法国、美国、印度', notes: '南非为全球优质红柱石绝对主力出口国' }] }
    },

    gypsum: {
      id: 'gypsum', name: '石膏（生石膏/硬石膏）', symbol: 'CaSO₄', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '水泥缓凝剂、石膏板建材与模具石膏基础矿产，我国生石膏与硬石膏储量居全球前列。',
      genesisTags: ['沉积/层控型'],
      standards: [{ code: 'DZ/T 0325-2018', title: '石膏、天青石、硅藻土矿产地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '海相/陆相蒸发沉积层状石膏—硬石膏', gradeBrief: 'CaSO₄·2H₂O+CaSO₄ 边界 ≥55% / 工业 ≥65%–75%', gridBrief: 'II 类 200 × 100–200 m', scaleBrief: '大型 ≥ 3,000 万吨（矿石量）' },
      depositTypes: [
        { name: '海相与陆相蒸发沉积层状石膏—硬石膏矿床', importance: '我国绝对主产类型', hostRock: '三叠系/奥陶系海相及古近系陆相泥岩膏盐建造', features: '浅部多为二水生石膏，深部向硬石膏过渡，层位稳定规模大。', examples: '山东枣庄/泰安、湖北应城/荆门、宁夏同心、山西太原、江苏邳州' }
      ],
      genesis: { mechanism: '干旱封闭泻湖或内陆盐湖高盐度蒸发浓缩直接沉淀硫酸钙矿物，埋藏脱水成硬石膏、地表水化复生石膏。', controls: '古蒸发膏盐岩系层位与地下水水化深度界面。', epoch: '奥陶纪、三叠纪、白垩—古近纪', indicators: '纤维状透明雪白石膏脉、地表岩溶塌陷特征与低密度测井响应。' },
      oreMinerals: { primary: ['石膏 (CaSO₄·2H₂O)', '硬石膏 (CaSO₄)'], associated: ['石盐', '芒硝', '天青石', '白云岩/泥岩夹层'] },
      indicators: { columns: ['品级', '石膏+硬石膏总量', '备注'], rows: [['边界 / 工业品位', '≥55% / ≥65%–75%', 'DZ/T 0325-2018 表 C.1'], ['一级品 / 特级品', '≥85% / ≥90%', '模具/石膏板优选高纯纤维膏']], associatedNote: '需严格区分二水石膏与硬石膏比例，二者在水泥缓凝与石膏板煅烧工艺差异明显。', caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0325-2018。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 3,000', medium: '1,000 ～ <3,000', small: '< 1,000', source: 'DZ/T 0400-2022', extra: '序号 99 石膏以矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0325-2018 石膏参考基本勘查工程间距', methods: '钻探配合水文地质勘查（预防井下膏溶突水），分别圈定生石膏与硬石膏带。', types: [{ type: 'I 类型', level: '简单型', features: '平缓连续厚大层状石膏矿。', strike: '400 m', dip: '200–400 m', strikeNum: 400, dipNum: 300, examples: '宁夏同心/山东大型膏矿' }, { type: 'II 类型', level: '中等型', features: '多层互层、夹层较发育矿体。', strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150, examples: '枣庄、应城典型矿段' }, { type: 'III 类型', level: '复杂型', features: '褶曲断裂复杂或透镜状小矿体。', strike: '100 m', dip: '100 m', strikeNum: 100, dipNum: 100, examples: '局部急倾斜石膏段' }], note: '重点查明石膏矿层顶底板隔水性与采空区塌陷风险。' },
      distribution: { china: [{ belt: '鲁鄂宁晋苏石膏产区', provinces: '山东、湖北、宁夏、山西、江苏', types: '蒸发沉积层状型', examples: '枣庄、应城、同心、太原、邳州' }], global: [{ region: '北美、欧洲与西亚', countries: '美国、伊朗、西班牙、泰国', notes: '资源丰富且广泛分布，工业副产脱硫石膏已形成重要补充' }] }
    },

    diatomite: {
      id: 'diatomite', name: '硅藻土', symbol: 'SiO₂·nH₂O', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '多孔轻质非晶态二氧化硅生物沉积矿产，核心用于食品医药助滤剂、保温材料、催化剂载体与环保吸附剂。',
      genesisTags: ['沉积/层控型'],
      standards: [{ code: 'DZ/T 0325-2018', title: '石膏、天青石、硅藻土矿产地质勘查规范', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '新生代火山湖相生物沉积型', gradeBrief: '一级品 SiO₂ ≥80%–85%，Fe₂O₃≤1.5%–2.0%', gridBrief: 'II 类 100 × 100 m', scaleBrief: '大型 ≥ 1,000 万吨（矿石量）' },
      depositTypes: [
        { name: '新生代玄武岩/火山湖相硅藻土矿', importance: '我国绝对主产类型', hostRock: '新近系火山间歇期湖相黏土—硅藻土层', features: '极轻质多孔（假比重 0.4–0.9 g/cm³），扫描电镜下硅藻壳体完整丰富。', examples: '吉林长白/临江、云南腾冲/寻甸、浙江嵊州' }
      ],
      genesis: { mechanism: '玄武质火山灰补给溶解硅进入淡/微咸湖泊引发硅藻爆发繁殖，死亡壳体堆积形成生物硅质软泥。', controls: '火山活动与古堰塞湖盆沉积环境。', epoch: '中新世—上新世—更新世', indicators: '白色/灰白色极轻多孔土层、舔之强烈粘舌、镜下丰富硅藻壳体。' },
      oreMinerals: { primary: ['非晶态蛋白石硅藻壳体'], associated: ['黏土矿物', '火山灰', '有机质', '石英粉砂'] },
      indicators: { columns: ['品级', 'SiO₂', '杂质限制'], rows: [['一级品（助滤剂）', '≥ 80%–85%', 'Fe₂O₃≤1.5%–2.0%，Al₂O₃≤4%–6%'], ['二级/三级品（保温/填料）', '≥ 65%–75%', '测定松散容重与比表面积']], associatedNote: '摘自 DZ/T 0325-2018；助滤级须测过滤速率与硅藻壳体完整度。', caveat: STANDARD_CAVEAT + ' 摘自 DZ/T 0325-2018。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 1,000', medium: '200 ～ <1,000', small: '< 200', source: 'DZ/T 0400-2022', extra: '序号 118 硅藻土以矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0325-2018 硅藻土参考基本勘查工程间距', methods: '浅钻配合探井/槽探，重点测试天然含水量、视密度与助滤工艺性能。', types: [{ type: 'I 类型', level: '简单型', features: '平缓连续厚大湖相层。', strike: '200 m', dip: '200 m', strikeNum: 200, dipNum: 200, examples: '长白大型均质矿层' }, { type: 'II 类型', level: '中等型', features: '湖相沉积局部夹玄武岩/黏土。', strike: '100 m', dip: '100 m', strikeNum: 100, dipNum: 100, examples: '临江、嵊州、腾冲' }, { type: 'III 类型', level: '复杂型', features: '薄层起伏变化剧烈。', strike: '50 m', dip: '50 m', strikeNum: 50, dipNum: 50, examples: '边缘相薄矿段' }], note: '采样时须严防机械粉碎破坏微观多孔硅藻壳结构。' },
      distribution: { china: [{ belt: '长白山—滇西—浙东三大产区', provinces: '吉林、云南、浙江', types: '火山湖相生物沉积型', examples: '长白、临江、腾冲、寻甸、嵊州' }], global: [{ region: '北美与欧洲', countries: '美国（加州）、丹麦、法国', notes: '美国加州隆波克海相硅藻土为全球高档助滤剂标杆' }] }
    },

    bentonite: {
      id: 'bentonite', name: '膨润土', symbol: 'Mnt', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '铁矿球团粘结剂、钻井泥浆、铸造型砂与核废料防渗屏障关键黏土矿产，我国储量世界领先（以钙基为主，钠基优质稀缺）。',
      genesisTags: ['沉积/层控型'],
      standards: [{ code: 'DZ/T 0349-2020', title: '矿产地质勘查规范 膨润土、滑石', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '陆相火山碎屑岩（凝灰岩）蚀变沉积型', gradeBrief: '蒙脱石边界 ≥40% / 工业 ≥50%，吸蓝量 ≥18–22 g/100g', gridBrief: 'II 类 200 × 100–200 m', scaleBrief: '大型 ≥ 5,000 万吨（矿石量）' },
      depositTypes: [
        { name: '陆相火山碎屑岩蚀变沉积型膨润土', importance: '我国绝对主产类型', hostRock: '侏罗—白垩系及古近系凝灰岩/流纹质火山灰层', features: '遇水剧烈膨胀、具强吸附与阳离子交换性；按可交换阳离子分钠基与钙基。', examples: '浙江临安仇山、广西宁明、内蒙古兴和/宁城、辽宁黑山、新疆夏子街' }
      ],
      genesis: { mechanism: '中酸性火山玻璃凝灰岩在水下浅湖或表生风化水解脱硅环境下转化为蒙脱石族黏土矿物。', controls: '中生代—新生代火山碎屑沉积盆地与碱性水介质条件。', epoch: '晚侏罗世—古近纪', indicators: '地表干燥龟裂状爆米花风化皮、遇水极滑腻膨胀、高吸蓝量异常。' },
      oreMinerals: { primary: ['钠基蒙脱石', '钙基蒙脱石'], associated: ['沸石', '珍珠岩', '方英石', '石英', '长石'] },
      indicators: { columns: ['项目', '一般工业指标', '备注'], rows: [['蒙脱石含量', '边界 ≥40% / 工业 ≥50%', '以吸蓝量法/XRD 定量'], ['吸蓝量', '≥ 18–22 g/100g', '钠基土重点测膨胀容与胶质价']], associatedNote: '摘自 DZ/T 0349-2020；钠基膨润土工业价值显著高于钙基土。', caveat: STANDARD_CAVEAT + ' 需明确区分钠基、钙基及锂基属性。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 5,000', medium: '500 ～ <5,000', small: '< 500', source: 'DZ/T 0400-2022', extra: '序号 127 膨润土以矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0349-2020 膨润土参考基本勘查工程间距', methods: '浅钻配合槽探控制层位，系统测试吸蓝量、阳离子交换容量（CEC）与膨胀容。', types: [{ type: 'I 类型', level: '简单型', features: '巨厚平缓连续火山凝灰蚀变层。', strike: '400 m', dip: '200–400 m', strikeNum: 400, dipNum: 300, examples: '广西宁明/内蒙大型矿体' }, { type: 'II 类型', level: '中等型', features: '似层状中等厚度变化。', strike: '200 m', dip: '100–200 m', strikeNum: 200, dipNum: 150, examples: '浙江临安、辽宁黑山' }, { type: 'III 类型', level: '复杂型', features: '断层切割强烈或透镜体。', strike: '100 m', dip: '50–100 m', strikeNum: 100, dipNum: 75, examples: '复杂小盆地矿段' }], note: '需防取芯遇水膨胀造成缩径卡钻。' },
      distribution: { china: [{ belt: '桂浙蒙辽新膨润土基地', provinces: '广西、浙江、内蒙古、辽宁、新疆', types: '火山碎屑蚀变沉积型', examples: '宁明、临安仇山、兴和、黑山、夏子街' }], global: [{ region: '北美与地中海', countries: '美国（怀俄明）、希腊、土耳其、印度', notes: '美国怀俄明天然钠基膨润土为全球钻井与球团标杆' }] }
    },

    talc: {
      id: 'talc', name: '滑石', symbol: 'Talc', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '汽车工程塑料增强、造纸涂布、陶瓷釉料与化妆品医药关键软质矿物，我国辽东海城与山东栖霞优质白滑石世界闻名。',
      genesisTags: ['热液脉型', '沉积/层控型'],
      standards: [{ code: 'DZ/T 0349-2020', title: '矿产地质勘查规范 膨润土、滑石', role: '主执行规范' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分' }],
      quickDigest: { mainType: '富镁碳酸盐岩热液交代型', gradeBrief: '滑石质量分数边界 35% / 工业 50%（特级≥90%）', gridBrief: 'II 类 50–100 × 50–100 m', scaleBrief: '大型 ≥ 500 万吨（矿石量）' },
      depositTypes: [
        { name: '富镁碳酸盐岩（菱镁矿/白云岩）热液交代型', importance: '我国与全球高白度优质滑石绝对主力', hostRock: '古元古代辽河群大石桥组菱镁矿、白云岩及大理岩', features: '白度高、含铁低、不含石棉，广泛用于高端塑料/造纸/化妆品。', examples: '辽宁海城范家堡子、山东栖霞/平度、广西龙胜、江西广丰' }
      ],
      genesis: { mechanism: '富硅热液沿断裂交代富镁碳酸盐岩（3MgCO₃+4SiO₂+H₂O→Mg₃Si₄O₁₀(OH)₂+3CO₂↑）形成高质量块状滑石矿体。', controls: '古元古代富镁碳酸盐层位、区域断裂与花岗质热液活动。', epoch: '古元古代—中生代', indicators: '摩氏硬度仅 1 的极滑腻感白色块体、常与菱镁矿紧密共生。' },
      oreMinerals: { primary: ['滑石 (Mg₃Si₄O₁₀(OH)₂)'], associated: ['菱镁矿', '白云石', '绿泥石', '透闪石/石棉（严控有害）'] },
      indicators: { columns: ['品级', '滑石质量分数', '有害限制'], rows: [['边界 / 最低工业', '35% / 50%', 'DZ/T 0349-2020 表 C.1'], ['特级 / 化妆品级', '≥ 90%（高白度 ≥90%）', '严禁检出石棉纤维（安全红线）']], associatedNote: '摘自 DZ/T 0349-2020 表 C.1；伴生菱镁矿可综合回收。', caveat: STANDARD_CAVEAT + ' 化妆品及医药级必须进行 XRD/透射电镜无石棉检测认证。' },
      scale: { unit: '万吨（矿石量）', large: '≥ 500', medium: '100 ～ <500', small: '< 100', source: 'DZ/T 0400-2022', extra: '序号 86 滑石以矿石量划分规模。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0349-2020 滑石参考基本勘查工程间距', methods: '地表槽探结合钻探/坑探控制复杂交代矿囊，逐级测定白度与石棉含量。', types: [{ type: 'I 类型', level: '简单型', features: '较大型似层状滑石矿体。', strike: '100–200 m', dip: '100 m', strikeNum: 150, dipNum: 100, examples: '辽东大型滑石矿段' }, { type: 'II 类型', level: '中等型', features: '透镜状/似层状交代矿体。', strike: '50–100 m', dip: '50–100 m', strikeNum: 75, dipNum: 75, examples: '海城、栖霞、龙胜' }, { type: 'III 类型', level: '复杂型', features: '小囊状/极不规则脉体。', strike: '25–50 m', dip: '25–50 m', strikeNum: 38, dipNum: 38, examples: '复杂断裂交代小矿囊' }], note: '需分滑石品级（特/一/二/三级）与绿泥石滑石矿分别圈定。' },
      distribution: { china: [{ belt: '辽鲁桂赣优质滑石产区', provinces: '辽宁、山东、广西、江西', types: '富镁碳酸盐热液交代型', examples: '海城范家堡子、栖霞、龙胜、广丰' }], global: [{ region: '南亚、北欧与北美', countries: '印度、芬兰、美国、巴西、法国', notes: '中印两国占据全球滑石产量绝对大头' }] }
    },

    'gem-jade': {
      id: 'gem-jade', name: '玉石·金刚石·宝玉石', symbol: 'Gem', category: 'nonmetal', primaryVarietyId: '', varietyIds: [],
      summary: '高附加值宝玉石与超硬材料源矿，涵盖新疆和田/青海软玉、金伯利岩管原生金刚石、翡翠与水晶玛瑙等特种矿产。',
      genesisTags: ['夕卡岩型', '岩浆型', '风化壳/砂矿型'],
      standards: [{ code: 'DZ/T 0433-2023', title: '矿产地质勘查规范 玉石', role: '玉石主规范' }, { code: 'DZ/T 0462.12-2024', title: '“三率”指标要求 第12部分（宝石/金刚石）', role: '开发利用标准' }, { code: 'DZ/T 0400-2022', title: '矿产资源储量规模划分标准', role: '规模划分（#70）' }],
      quickDigest: { mainType: '接触交代软玉 · 金伯利岩原生金刚石 · 砂矿', gradeBrief: '玉石以含矿率与基准样对比分级；金刚石按克拉/m³', gridBrief: '玉石脉 20–50 × 20–40 m（辅大样与照片册）', scaleBrief: '原生金刚石大型 ≥ 100 万克拉' },
      depositTypes: [
        { name: '接触交代型透闪石软玉（和田玉式）', importance: '我国标志性玉石主产类型', hostRock: '中酸性岩体与镁质大理岩接触夕卡岩带', features: '纤维交织结构温润细腻，以块度、白度/色泽、净度与含矿率评价。', examples: '新疆和田/于田、青海格尔木三岔河、辽宁岫岩（透闪石/蛇纹石）' },
        { name: '金伯利岩管型原生金刚石矿', importance: '工业超硬材料与宝石级钻石源矿', hostRock: '稳定克拉通深源金伯利岩管/岩脉', features: '来自 >150 km 深地幔捕虏体，按百吨/m³ 克拉数与宝石级比例评价。', examples: '辽宁瓦房店、山东蒙阴、湖南常德（砂矿）' }
      ],
      genesis: { mechanism: '镁质大理岩与岩浆热液接触交代形成纤维交织透闪石软玉；深地幔极高压金伯利岩浆快速喷发携带金刚石升至浅部。', controls: '稳定古老克拉通深断裂与镁质碳酸盐接触夕卡岩带。', epoch: '古生代（金伯利岩）、海西—印支期（昆仑和田玉）', indicators: '指示矿物镁铝榴石/铬透辉石重砂（金刚石）；地表透闪石化蚀变带与河床仔料（玉石）。' },
      oreMinerals: { primary: ['透闪石/阳起石（软玉）', '金刚石（C）', '硬玉（翡翠）'], associated: ['蛇纹石', '镁铝榴石', '铬铁矿（指示矿物）'] },
      indicators: { columns: ['矿类', '评价核心指标', '规范要求'], rows: [['玉石（DZ/T 0433）', '含矿率、块度、质地/净度/色泽分级', '须附基准样、基本样高清彩色照片册'], ['原生金刚石', '品位（克拉/m³ 或 克拉/百吨）', '区分宝石级与工业级比例']], associatedNote: '摘自 DZ/T 0433-2023 附录 G 与 DZ/T 0462.12-2024。', caveat: STANDARD_CAVEAT + ' 宝玉石价格受外观稀缺性影响极巨，不可简单按吨位单价估算。' },
      scale: { unit: '万克拉（原生金刚石）', large: '≥ 100', medium: '20 ～ <100', small: '< 20', source: 'DZ/T 0400-2022', extra: '序号 70 原生金刚石按矿物克拉量划分；玉石按专项论证评价。' },
      exploration: { mode: 'independent', basis: 'DZ/T 0433-2023 玉石脉体加密控制与金伯利岩管取样原则', methods: '地表槽探、加密坑探/钻探配合大体重选试样（金刚石）或完整块度基准样对照（玉石）。', types: [{ type: 'I–II 类', level: '岩管/大脉', features: '规模较大的金伯利岩管或主玉石矿带。', strike: '50 m', dip: '40 m', strikeNum: 50, dipNum: 40, examples: '瓦房店/蒙阴岩管' }, { type: 'III 类', level: '复杂玉脉', features: '极不规则透镜状或细脉玉石矿囊。', strike: '20–30 m', dip: '20 m', strikeNum: 25, dipNum: 20, examples: '和田/格尔木软玉脉' }], note: '玉石勘查须严格保管基准样与基本样并建立完整高清照片册。' },
      distribution: { china: [{ belt: '昆仑山玉石带与辽鲁金刚石区', provinces: '新疆、青海、辽宁、山东', types: '接触交代软玉/金伯利岩型', examples: '和田、格尔木、岫岩、瓦房店、蒙阴' }], global: [{ region: '南部非洲、俄罗斯与缅甸', countries: '博茨瓦纳、俄罗斯、南非、缅甸、加拿大', notes: '全球优质钻石集中于俄博加南，高品质硬玉翡翠集中于缅甸北部' }] }
    }
  };

  /* 全部 60+ 个行情品种 ID -> 地质档案 ID 精确映射与衍生品衔接说明 */
  var VARIETY_LINKS = {
    'iron-ore':           { profileId: 'iron' },
    'ferrosilicon':       { profileId: 'silica', linkNote: '硅铁合金由硅石（脉石英/石英岩）、焦炭与铁屑/铁矿料经矿热炉还原冶炼而成；主矿产原料参阅硅质原料档案，铁料来源可同步查阅', relatedVarietyId: 'iron-ore', relatedLabel: '铁矿地质档案' },
    'mn-si':              { profileId: 'manganese', linkNote: '锰硅合金由锰矿石与硅石（硅质原料）在矿热炉内联合还原冶炼而成；本页展示锰矿地质档案，硅石原料可同步查阅', relatedVarietyId: 'industrial-silicon', relatedLabel: '硅质原料档案' },
    'cr':                 { profileId: 'chromium', linkNote: '金属铬由铬铁矿经冶炼铬铁/氧化铬铝热法或电解制取，上游资源端对应蛇绿岩豆荚状与层状铬铁矿床。' },
    'vanadium':           { profileId: 'vanadium', linkNote: '金属钒与五氧化二钒主要来自攀西/承德钒钛磁铁矿炼钢钒渣及南方黑色岩系石煤钒矿提钒。' },
    'coking-coal':        { profileId: 'coking-coal' },
    'electrolytic-mn':    { profileId: 'manganese', linkNote: '国内电解金属锰以湘黔渝“锰三角”海相沉积中低品位碳酸锰矿石（菱锰矿）为主要原料。' },
    'cu':                 { profileId: 'copper' },
    'intl-copper':        { profileId: 'copper', linkNote: '国际铜（BC）为不含税保税交割阴极铜期货合约，其上游资源端对应铜矿地质档案。' },
    'lme-cu':             { profileId: 'copper', linkNote: 'LME 铜为伦敦金属交易所美元现货结算价，其全球上游供给结构对应本铜矿地质档案。' },
    'comex-cu':           { profileId: 'copper', linkNote: 'COMEX 铜为纽约商品交易所美分/磅主力期货，反映美洲斑岩铜矿带与全球宏观铜价预期。' },
    'al':                 { profileId: 'bauxite', linkNote: '电解铝由氧化铝经冰晶石—氧化铝熔盐电解制成，上游原矿为铝土矿。' },
    'lme-al':             { profileId: 'bauxite', linkNote: 'LME 铝现货结算价对应全球红土型（三水铝石）与国内沉积型（一水硬铝石）铝土矿资源。' },
    'alumina':            { profileId: 'bauxite', linkNote: '氧化铝（Al₂O₃）由铝土矿经拜耳法/烧结法溶出制取，其资源评价核心指标为铝硅比（A/S）。' },
    'pb':                 { profileId: 'lead' },
    'lme-pb':             { profileId: 'lead', linkNote: 'LME 铅现货结算价对应全球 SEDEX、MVT 及热液脉型铅锌矿上游供给。' },
    'zn':                 { profileId: 'zinc' },
    'lme-zn':             { profileId: 'zinc', linkNote: 'LME 锌现货结算价对应全球铅锌矿及闪锌矿上游资源结构。' },
    'ni':                 { profileId: 'nickel' },
    'lme-ni':             { profileId: 'nickel', linkNote: 'LME 镍现货结算价反映全球硫化铜镍矿与东南亚红土镍矿（RKEF/HPAL）供需格局。' },
    'sn':                 { profileId: 'tin' },
    'lme-sn':             { profileId: 'tin', linkNote: 'LME 锡现货结算价对应东南亚砂锡与我国滇桂原生锡石—硫化物矿床。' },
    'cobalt':             { profileId: 'cobalt' },
    'antimony':           { profileId: 'antimony' },
    'magnesium':          { profileId: 'magnesium', linkNote: '国内金属镁（皮江法）以山西/陕西府谷优质海相白云岩为主原料，本档案同时收录菱镁矿与盐湖镁资源指标。' },
    'bismuth':            { profileId: 'bismuth' },
    'indium':             { profileId: 'indium' },
    'gallium':            { profileId: 'gallium' },
    'cadmium':            { profileId: 'cadmium' },
    'tellurium':          { profileId: 'tellurium' },
    'germanium':          { profileId: 'germanium' },
    'selenium':           { profileId: 'selenium' },
    'rhenium':            { profileId: 'rhenium' },
    'titanium-sponge':    { profileId: 'titanium', linkNote: '海绵钛由高钛渣/金红石经氯化制取四氯化钛后镁热还原生产，上游涉及原生钒钛磁铁矿与滨海钛砂矿。' },
    'silicon-metal':      { profileId: 'silica', linkNote: '金属硅 553# 由高纯硅石（脉石英/石英岩）与碳质还原剂在电弧炉中还原冶炼制得。' },
    'au':                 { profileId: 'gold' },
    'ag':                 { profileId: 'silver' },
    'comex-au':           { profileId: 'gold', linkNote: 'COMEX 黄金期货（美元/盎司）反映国际金价锚，上游资源结构对应本金矿地质档案。' },
    'comex-ag':           { profileId: 'silver', linkNote: 'COMEX 白银期货（美元/盎司）反映国际银价锚，上游资源结构对应本银矿地质档案。' },
    'pt':                 { profileId: 'pgm', linkNote: '广期所铂期货与上海现货铂(99.95%)，上游对应岩浆铜镍硫化物及层状杂岩型铂族矿床。' },
    'pd':                 { profileId: 'pgm', linkNote: '广期所钯期货与上海现货钯粉(99.95%)，主要产自诺里尔斯克与金川式岩浆硫化物矿床。' },
    'rh':                 { profileId: 'pgm', linkNote: '铑（Rh）属极稀缺铂族伴生贵金属，主要随南非层状杂岩及铜镍铂族矿冶炼回收。' },
    'ru':                 { profileId: 'pgm', linkNote: '钌（Ru）常伴生于铬铁矿与铜镍硫化物铂族矿床中（IPGE 组特征元素）。' },
    'ir':                 { profileId: 'pgm', linkNote: '铱（Ir）熔点极高、耐腐蚀强，多赋存于蛇绿岩铬铁矿与原生铂族硫化物矿床。' },
    'lithium-carbonate':  { profileId: 'lithium', linkNote: '电池级碳酸锂是盐湖卤水与锂云母/锂辉石提锂的核心终端基础化合物。' },
    'lithium-hydroxide':  { profileId: 'lithium', linkNote: '单水氢氧化锂主要以澳洲/川西花岗伟晶岩锂辉石精矿直接转化制取（高镍三元正极原料）。' },
    'industrial-silicon': { profileId: 'silica', linkNote: '工业硅期货（通氧 553#）以上游高纯石英岩/脉石英为主要硅源原料。' },
    'polysilicon':        { profileId: 'silica', linkNote: '光伏 N 型多晶硅位于“硅石 → 工业硅 → 多晶硅”产业链中段，对原矿 SiO₂ 纯度及磷/硼杂质极敏感。' },
    'pr-nd-oxide':        { profileId: 'rare-earth-light', linkNote: '氧化镨钕（Pr₆O₁₁+Nd₂O₃）是钕铁硼永磁核心原料，主要产自碳酸岩交代型轻稀土矿（如白云鄂博、牦牛坪）。' },
    'dy-oxide':           { profileId: 'rare-earth-heavy', linkNote: '氧化镝（Dy₂O₃）显著提升永磁体矫顽力与耐温性，绝大部分产自我国华南花岗岩风化壳离子吸附型中重稀土矿。' },
    'zirconium':          { profileId: 'zirconium', linkNote: '海绵锆由锆英石砂矿经氯化、除铪与镁热还原制取，上游主要依赖滨海锆钛重砂矿。' },
    'niobium':            { profileId: 'niobium', linkNote: '金属铌上游源自碳酸岩烧绿石/铌铁矿及花岗伟晶岩钽铌矿床。' },
    'beryllium':          { profileId: 'beryllium', linkNote: '金属铍主要由花岗伟晶岩绿柱石及美国斯波山羟硅铍石矿提取。' },
    'tungsten-conc':      { profileId: 'tungsten' },
    'apt':                { profileId: 'tungsten', linkNote: '仲钨酸铵（APT）是由黑/白钨精矿碱煮—萃取结晶得到的钨冶炼核心中间产品。' },
    'moly-conc':          { profileId: 'molybdenum' },
    'fluorite':           { profileId: 'fluorite' },
    'phosphate-rock':     { profileId: 'phosphate' },
    'sulfur':             { profileId: 'pyrite-sulfur', linkNote: '商品硫磺除油气脱硫（克劳斯法）外，硫酸与磷肥上游亦广泛依托硫铁矿资源。' },
    'potash':             { profileId: 'potash', linkNote: '氯化钾（KCl）为现代盐湖光卤石/晶间卤水与古代固体钾石盐矿床的核心产品。' },
    'boric-acid':         { profileId: 'boron', linkNote: '工业硼酸上游对应辽吉古元古代内生硼镁石矿床及青藏盐湖柱硼镁石/硼砂资源。' },
    'soda-ash':           { profileId: 'trona', linkNote: '纯碱（碳酸钠）绿色低成本路线为陆相蒸发沉积型天然碱矿（如内蒙古塔木素、河南安棚）。' },
    'graphite':           { profileId: 'graphite' }
  };

  var CAT_ORDER = { ferrous: 1, nonferrous: 2, precious: 3, rare: 4, nonmetal: 5 };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getProfile(pid) {
    return PROFILES[pid] || null;
  }

  function forVariety(varietyId) {
    var link = VARIETY_LINKS[varietyId];
    if (!link) return null;
    var p = PROFILES[link.profileId];
    if (!p) return null;
    return {
      profile: p,
      linkNote: link.linkNote || '',
      relatedVarietyId: link.relatedVarietyId || '',
      relatedLabel: link.relatedLabel || ''
    };
  }

  function allProfiles() {
    return Object.keys(PROFILES).map(function (k) { return PROFILES[k]; }).sort(function (a, b) {
      var ca = CAT_ORDER[a.category] || 9, cb = CAT_ORDER[b.category] || 9;
      if (ca !== cb) return ca - cb;
      return a.name.localeCompare(b.name, 'zh-CN');
    });
  }

  function allGenesisTags() {
    return GENESIS_GROUPS.slice();
  }

  function matchQuery(p, kw) {
    if (!kw) return true;
    var k = String(kw).trim().toLowerCase();
    if (!k) return true;
    var hay = [
      p.id, p.name, p.symbol, p.summary,
      p.genesisTags.join(' '),
      p.quickDigest.mainType, p.quickDigest.gradeBrief, p.quickDigest.gridBrief,
      p.standards.map(function (s) { return s.code + ' ' + s.title; }).join(' '),
      p.depositTypes.map(function (d) { return d.name + ' ' + d.hostRock + ' ' + d.examples; }).join(' '),
      p.genesis.mechanism, p.genesis.controls, p.genesis.epoch, p.genesis.indicators,
      p.oreMinerals.primary.join(' '), p.oreMinerals.associated.join(' '),
      p.distribution.china.map(function (b) { return b.belt + ' ' + b.provinces + ' ' + b.examples; }).join(' '),
      p.distribution.global.map(function (g) { return g.region + ' ' + g.countries + ' ' + g.notes; }).join(' ')
    ].join(' ').toLowerCase();
    return hay.indexOf(k) >= 0;
  }

  /* 工程化 SVG 勘查工程网度示意图（支持米制常规矿与千米级盐湖自适应比例尺） */
  function gridSvg(t, catId) {
    if (!t) return '';
    var sx = Math.max(10, Number(t.strikeNum) || 100);
    var dy = Math.max(10, Number(t.dipNum) || 100);
    var isKm = sx >= 1000 || dy >= 1000;
    var unitLabel = isKm ? 'km' : 'm';
    var maxSpan = Math.max(sx, dy);

    /* 自适应视窗真实物理范围，保证至少画出 3~5 列孔位 */
    var worldW, worldH, barLen, barText;
    if (isKm) {
      var kmS = sx / 1000, kmD = dy / 1000;
      worldW = Math.max(kmS * 3.8, 12);
      worldH = Math.max(kmD * 2.8, 9);
      barLen = 2;
      barText = '2 km';
      sx = kmS; dy = kmD;
    } else if (maxSpan >= 500) {
      worldW = 2400; worldH = 1500; barLen = 500; barText = '500 m';
    } else if (maxSpan >= 280) {
      worldW = 1200; worldH = 750; barLen = 200; barText = '200 m';
    } else if (maxSpan >= 140) {
      worldW = 640; worldH = 400; barLen = 100; barText = '100 m';
    } else if (maxSpan >= 70) {
      worldW = 360; worldH = 225; barLen = 50; barText = '50 m';
    } else {
      worldW = 180; worldH = 112.5; barLen = 25; barText = '25 m';
    }

    var W = 520, H = 266;
    var padL = 56, padR = 26, padT = 36, padB = 40;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var scaleX = plotW / worldW;
    var scaleY = plotH / worldH;

    var colorVar = {
      ferrous: 'var(--geo-ferrous)',
      nonferrous: 'var(--geo-nonferrous)',
      precious: 'var(--geo-precious)',
      rare: 'var(--geo-rare)',
      nonmetal: 'var(--geo-nonmetal)'
    }[catId] || 'var(--accent)';

    var xStepPx = sx * scaleX;
    var yStepPx = dy * scaleY;
    var cols = Math.max(2, Math.min(9, Math.floor((plotW - 24) / Math.max(26, xStepPx)) + 1));
    var rows = Math.max(2, Math.min(6, Math.floor((plotH - 20) / Math.max(26, yStepPx)) + 1));
    var usedW = (cols - 1) * xStepPx;
    var usedH = (rows - 1) * yStepPx;
    var startX = padL + (plotW - usedW) / 2;
    var startY = padT + (plotH - usedH) / 2;

    var lines = '';
    var pts = '';
    var infPts = '';
    var lineIdx = 0;

    for (var c = 0; c < cols; c++) {
      var x = startX + c * xStepPx;
      lines += '<line class="geo-grid-line" style="--d:' + (lineIdx * 28) + 'ms" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="var(--border-strong)" stroke-width="0.9" stroke-dasharray="3 3"/>';
      lineIdx++;
      if (c < cols - 1) {
        var mx = x + xStepPx / 2;
        lines += '<line class="geo-grid-line" style="--d:' + (lineIdx * 22) + 'ms" x1="' + mx.toFixed(1) + '" y1="' + padT + '" x2="' + mx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="var(--border)" stroke-width="0.6" stroke-dasharray="1.5 3" opacity="0.75"/>';
      }
      lines += '<text class="geo-dim-fade" style="--d:' + (90 + c * 32) + 'ms" x="' + x.toFixed(1) + '" y="' + (padT - 8) + '" text-anchor="middle" fill="var(--text-3)" font-size="9.5" font-family="var(--font-mono)">L' + (c + 1) + '</text>';
    }
    for (var r = 0; r < rows; r++) {
      var y = startY + r * yStepPx;
      lines += '<line class="geo-grid-line" style="--d:' + (lineIdx * 26) + 'ms" x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (padL + plotW) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-width="0.8"/>';
      lineIdx++;
    }

    /* 控制资源量工程点（主孔位）与局部探明加密参考点（中心 1/2 加密） */
    var infIdx = 0;
    for (var cc = 0; cc < cols; cc++) {
      for (var rr = 0; rr < rows; rr++) {
        var px = startX + cc * xStepPx;
        var py = startY + rr * yStepPx;
        var bhDelay = 140 + cc * 52 + rr * 36;
        var holeId = 'ZK' + (cc + 1) + '0' + (rr + 1);
        pts += '<g transform="translate(' + px.toFixed(1) + ',' + py.toFixed(1) + ')">' +
          '<g class="geo-bh-node" style="--d:' + bhDelay + 'ms">' +
          '<title>' + holeId + ' · 控制网度孔（沿走向 ' + esc(t.strike) + ' × 倾向 ' + esc(t.dip) + '）</title>' +
          '<circle class="geo-bh-ping" r="4.6" fill="none" stroke="' + colorVar + '" stroke-width="1.2" style="--d:' + (bhDelay + 80) + 'ms"/>' +
          '<circle r="4.6" fill="var(--surface)" stroke="' + colorVar + '" stroke-width="1.8"/>' +
          '<line x1="-2.6" y1="0" x2="2.6" y2="0" stroke="' + colorVar + '" stroke-width="1"/>' +
          '<line x1="0" y1="-2.6" x2="0" y2="2.6" stroke="' + colorVar + '" stroke-width="1"/>' +
          '</g></g>';
        /* 在第 0~1 个网孔内示意“探明加密一倍”参考孔位 */
        if (cc === 0 && rr < rows - 1 && cols >= 2) {
          var ex1 = px + xStepPx / 2;
          var ey1 = py;
          var ex2 = px;
          var ey2 = py + yStepPx / 2;
          var ex3 = px + xStepPx / 2;
          var ey3 = py + yStepPx / 2;
          infPts += '<circle class="geo-inf-node" style="--d:' + (340 + (infIdx++) * 38) + 'ms" cx="' + ex1.toFixed(1) + '" cy="' + ey1.toFixed(1) + '" r="2.3" fill="var(--stratum)"/>' +
            '<circle class="geo-inf-node" style="--d:' + (340 + (infIdx++) * 38) + 'ms" cx="' + ex2.toFixed(1) + '" cy="' + ey2.toFixed(1) + '" r="2.3" fill="var(--stratum)"/>' +
            '<circle class="geo-inf-node" style="--d:' + (340 + (infIdx++) * 38) + 'ms" cx="' + ex3.toFixed(1) + '" cy="' + ey3.toFixed(1) + '" r="2.3" fill="var(--stratum)"/>';
        }
      }
    }

    /* 标注走向/倾向实测间距卡尺 */
    var dimTop = '';
    if (cols >= 2) {
      var x0 = startX, x1 = startX + xStepPx, dy0 = padT + 11;
      dimTop = '<g class="geo-dim-fade" style="--d:240ms">' +
        '<line x1="' + x0.toFixed(1) + '" y1="' + dy0 + '" x2="' + x1.toFixed(1) + '" y2="' + dy0 + '" stroke="var(--stratum)" stroke-width="1.4"/>' +
        '<line x1="' + x0.toFixed(1) + '" y1="' + (dy0 - 4) + '" x2="' + x0.toFixed(1) + '" y2="' + (dy0 + 4) + '" stroke="var(--stratum)" stroke-width="1.4"/>' +
        '<line x1="' + x1.toFixed(1) + '" y1="' + (dy0 - 4) + '" x2="' + x1.toFixed(1) + '" y2="' + (dy0 + 4) + '" stroke="var(--stratum)" stroke-width="1.4"/>' +
        '<rect x="' + (((x0 + x1) / 2) - 42).toFixed(1) + '" y="' + (dy0 - 9) + '" width="84" height="16" rx="2" fill="var(--surface)" stroke="var(--stratum)" stroke-width="0.9"/>' +
        '<text x="' + ((x0 + x1) / 2).toFixed(1) + '" y="' + (dy0 + 2.5) + '" text-anchor="middle" fill="var(--text)" font-size="9.5" font-weight="600" font-family="var(--font-mono)">' + esc(t.strike) + '</text>' +
        '</g>';
    }
    var dimLeft = '';
    if (rows >= 2) {
      var lx = padL - 12, ly0 = startY, ly1 = startY + yStepPx;
      dimLeft = '<g class="geo-dim-fade" style="--d:290ms">' +
        '<line x1="' + lx + '" y1="' + ly0.toFixed(1) + '" x2="' + lx + '" y2="' + ly1.toFixed(1) + '" stroke="var(--stratum)" stroke-width="1.4"/>' +
        '<line x1="' + (lx - 4) + '" y1="' + ly0.toFixed(1) + '" x2="' + (lx + 4) + '" y2="' + ly0.toFixed(1) + '" stroke="var(--stratum)" stroke-width="1.4"/>' +
        '<line x1="' + (lx - 4) + '" y1="' + ly1.toFixed(1) + '" x2="' + (lx + 4) + '" y2="' + ly1.toFixed(1) + '" stroke="var(--stratum)" stroke-width="1.4"/>' +
        '<text x="' + (lx - 6) + '" y="' + ((ly0 + ly1) / 2).toFixed(1) + '" text-anchor="middle" fill="var(--text)" font-size="9.5" font-weight="600" font-family="var(--font-mono)" transform="rotate(-90 ' + (lx - 6) + ' ' + ((ly0 + ly1) / 2).toFixed(1) + ')">' + esc(t.dip) + '</text>' +
        '</g>';
    }

    var barPx = Math.max(40, Math.min(130, barLen * scaleX));
    var scaleBar = '<g transform="translate(' + padL + ',' + (H - 17) + ')">' +
      '<line x1="0" y1="0" x2="' + barPx.toFixed(1) + '" y2="0" stroke="var(--text-2)" stroke-width="1.4"/>' +
      '<line x1="0" y1="-4" x2="0" y2="2" stroke="var(--text-2)" stroke-width="1.4"/>' +
      '<line x1="' + (barPx / 2).toFixed(1) + '" y1="-2.5" x2="' + (barPx / 2).toFixed(1) + '" y2="2" stroke="var(--text-2)" stroke-width="1"/>' +
      '<line x1="' + barPx.toFixed(1) + '" y1="-4" x2="' + barPx.toFixed(1) + '" y2="2" stroke="var(--text-2)" stroke-width="1.4"/>' +
      '<text x="0" y="-6" fill="var(--text-3)" font-size="9" font-family="var(--font-mono)">0</text>' +
      '<text x="' + barPx.toFixed(1) + '" y="-6" text-anchor="end" fill="var(--text-2)" font-size="9" font-family="var(--font-mono)">' + esc(barText) + '</text>' +
      '</g>';

    var legend = '<g transform="translate(' + (W - 252) + ',' + (H - 18) + ')">' +
      '<circle cx="0" cy="-2" r="4" fill="var(--surface)" stroke="' + colorVar + '" stroke-width="1.6"/>' +
      '<text x="9" y="1" fill="var(--text-2)" font-size="10">控制资源量钻孔</text>' +
      '<circle cx="102" cy="-2" r="2.6" fill="var(--stratum)"/>' +
      '<text x="110" y="1" fill="var(--text-2)" font-size="10">探明加密参考点 (1/2)</text>' +
      '</g>';

    var clipId = 'ggClip' + String(catId || 'x') + String(Math.round(sx)) + String(Math.round(dy));
    var gradId = 'ggSweep' + String(catId || 'x');
    var defs = '<defs>' +
      '<clipPath id="' + clipId + '"><rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" rx="2"/></clipPath>' +
      '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0%" stop-color="var(--stratum)" stop-opacity="0"/>' +
      '<stop offset="72%" stop-color="var(--stratum)" stop-opacity="0.16"/>' +
      '<stop offset="100%" stop-color="var(--stratum)" stop-opacity="0.34"/>' +
      '</linearGradient></defs>';

    return '<svg class="geo-grid-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t.type + ' 勘查工程网度示意图：沿走向 ' + t.strike + '，沿倾向 ' + t.dip) + '">' +
      defs +
      '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="var(--bg)" stroke="var(--border-strong)" stroke-width="1" rx="2"/>' +
      '<g clip-path="url(#' + clipId + ')">' +
      lines +
      '<rect class="geo-grid-sweep" x="' + (padL - 70) + '" y="' + padT + '" width="70" height="' + plotH + '" fill="url(#' + gradId + ')"/>' +
      '</g>' +
      '<rect class="geo-dim-fade" style="--d:310ms" x="' + (startX - 4).toFixed(1) + '" y="' + (startY - 4).toFixed(1) + '" width="' + (cols >= 2 ? xStepPx + 8 : 20).toFixed(1) + '" height="' + (rows >= 2 ? yStepPx + 8 : 20).toFixed(1) + '" fill="none" stroke="var(--stratum)" stroke-width="0.9" stroke-dasharray="2 2" opacity="0.55"/>' +
      infPts + pts + dimTop + dimLeft +
      '<text x="' + (padL + plotW / 2) + '" y="14" text-anchor="middle" fill="var(--text-2)" font-size="10.5" font-weight="600">沿矿体走向勘探线方向（' + esc(unitLabel) + '）</text>' +
      '<text x="15" y="' + (padT + plotH / 2) + '" text-anchor="middle" fill="var(--text-2)" font-size="10.5" font-weight="600" transform="rotate(-90 15 ' + (padT + plotH / 2) + ')">沿倾向方向</text>' +
      scaleBar + legend +
      '</svg>';
  }

  function gridMetaText(t) {
    if (!t) return '';
    return t.type + '（' + t.level + '） · 沿走向 ' + t.strike + ' × 沿倾向 ' + t.dip;
  }

  global.MineGeoAtlas = {
    PROFILES: PROFILES,
    VARIETY_LINKS: VARIETY_LINKS,
    GENESIS_GROUPS: GENESIS_GROUPS,
    STANDARD_CAVEAT: STANDARD_CAVEAT,
    getProfile: getProfile,
    forVariety: forVariety,
    allProfiles: allProfiles,
    allGenesisTags: allGenesisTags,
    matchQuery: matchQuery,
    gridSvg: gridSvg,
    gridMetaText: gridMetaText
  };
}(window));
