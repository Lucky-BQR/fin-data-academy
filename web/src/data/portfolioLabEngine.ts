// -*- 国内基金估值温度计、12大选基参数 & 动态 N 基金多因子组合配置数学引擎（纯比例权重，零隐私泄露） -*-
import { CN_FUND_CATALOG, FUND_MAP_BY_ID, type CnFundSpec } from './cnFundCatalog';

export type AssetKey =
  | 'cn_core'
  | 'cn_div'
  | 'us_tech'
  | 'cn_bond'
  | 'us_bond'
  | 'gold'
  | 'commodity'
  | 'cash';

export interface FundOptionSpec {
  code: string;
  name: string;
  otcRef: string; // 场外联接 A/C 代表代码
  annualFeePct: number; // 年综合费率 (管理+托管 %)
  valMethod: string; // 核心估值尺
  note: string;
}

export interface AssetSpec {
  key: AssetKey;
  name: string;
  shortName: string;
  etfRef: string;
  color: string;
  role: string;
  expReturn: number;
  annVol: number;
  defaultFeePct: number;
  /** 该大类下精选的国内真实场内/场外标杆基金 */
  funds: FundOptionSpec[];
  regimeScore: {
    recovery: number;
    overheat: number;
    stagflation: number;
    deflation: number;
    crash: number;
    lowRate: number;
  };
  crisisDrawdowns: {
    gfc2008: number;
    cn2015: number;
    trade2018: number;
    covid2020: number;
    infl2022: number;
  };
}

export const PORTFOLIO_ASSETS: AssetSpec[] = [
  {
    key: 'cn_core',
    name: 'A股核心宽基基金',
    shortName: 'A股宽基',
    etfRef: '510300 / 512050',
    color: '#EF4444',
    role: '中国核心资产增长引擎',
    expReturn: 0.082,
    annVol: 0.215,
    defaultFeePct: 0.2,
    funds: [
      { code: '510300', name: '沪深300 ETF', otcRef: '联接A 000051 / C 005658', annualFeePct: 0.2, valMethod: 'PE-TTM 10年分位 + ERP', note: '大盘核心压舱基，机构绝对基准' },
      { code: '512050', name: '中证A500 ETF', otcRef: '场外联接 022430', annualFeePct: 0.2, valMethod: 'PE-TTM 10年分位 + ERP', note: '行业更均衡的新一代核心宽基' },
      { code: '510500', name: '中证500 ETF', otcRef: '联接A 160119 / C 004348', annualFeePct: 0.2, valMethod: 'PE-TTM + PB 10年分位', note: '中盘成长与制造弹性代表' },
    ],
    regimeScore: { recovery: 2, overheat: 1, stagflation: -1.5, deflation: -1.5, crash: -2, lowRate: 0.5 },
    crisisDrawdowns: { gfc2008: -65, cn2015: -45, trade2018: -25, covid2020: -16, infl2022: -22 },
  },
  {
    key: 'cn_div',
    name: '红利低波与价值基金',
    shortName: '红利低波',
    etfRef: '512890 / 513630',
    color: '#F97316',
    role: '低利率收息高股息现金牛',
    expReturn: 0.078,
    annVol: 0.148,
    defaultFeePct: 0.2,
    funds: [
      { code: '512890', name: '红利低波 ETF', otcRef: '联接A 007466 / C 007467', annualFeePct: 0.2, valMethod: '股息率 − CN10Y 利差', note: '高股息+低波动双因子，熊市极其抗跌' },
      { code: '513630', name: '港股红利指数 ETF', otcRef: '场外联接 012719', annualFeePct: 0.6, valMethod: '税后股息率 vs CN10Y', note: '港股高息央企，注意港股通20%红利税' },
    ],
    regimeScore: { recovery: 1, overheat: 1, stagflation: 0.5, deflation: -0.5, crash: -1, lowRate: 2 },
    crisisDrawdowns: { gfc2008: -52, cn2015: -30, trade2018: -16, covid2020: -11, infl2022: -4 },
  },
  {
    key: 'us_tech',
    name: '海外跨境 QDII 权益',
    shortName: '跨境QDII',
    etfRef: '513100 / 513500',
    color: '#3B82F6',
    role: '全球科技复利与汇率分散',
    expReturn: 0.102,
    annVol: 0.205,
    defaultFeePct: 0.6,
    funds: [
      { code: '513100', name: '纳指100 ETF (QDII)', otcRef: '联接A 270042 / C 006479', annualFeePct: 0.6, valMethod: '远期PE + 实时溢价率(<3%)', note: '全球AI科技核心，买前必查集思录溢价！' },
      { code: '513500', name: '标普500 ETF (QDII)', otcRef: '联接A 050025 / C 006075', annualFeePct: 0.6, valMethod: '远期PE + 美债ERP', note: '巴菲特推荐给普通人的全球蓝筹基石' },
      { code: '513180', name: '恒生科技 ETF', otcRef: '联接A 013402 / C 013403', annualFeePct: 0.3, valMethod: 'PE/PS分位 + 回购率', note: '中国互联网巨头，高波高弹性' },
    ],
    regimeScore: { recovery: 2, overheat: 0.5, stagflation: -2, deflation: -1, crash: -2, lowRate: 1.5 },
    crisisDrawdowns: { gfc2008: -48, cn2015: 2, trade2018: -6, covid2020: -28, infl2022: -28 },
  },
  {
    key: 'cn_bond',
    name: '中国长债与纯债基金',
    shortName: '中国债基',
    etfRef: '511090 / 511010',
    color: '#10B981',
    role: '股灾与通缩避险压舱石',
    expReturn: 0.036,
    annVol: 0.052,
    defaultFeePct: 0.2,
    funds: [
      { code: '511010', name: '国债 ETF (10年久期)', otcRef: '各类场外中长纯债A/C', annualFeePct: 0.2, valMethod: 'CN10Y 利率历史分位 + 久期', note: 'T+0 免印花税，股债跷跷板核心避险腿' },
      { code: '511090', name: '30年国债 ETF', otcRef: '超长久期利率债代表', annualFeePct: 0.2, valMethod: 'CN30Y 利率分位 + 凸性', note: '超长久期(~18年)，降息弹性大但利率反弹跌得也猛' },
    ],
    regimeScore: { recovery: -0.5, overheat: -1.5, stagflation: -0.5, deflation: 2, crash: 1.5, lowRate: 2 },
    crisisDrawdowns: { gfc2008: 12, cn2015: 9, trade2018: 8, covid2020: 5, infl2022: 3 },
  },
  {
    key: 'us_bond',
    name: '海外美债 / 美元债基',
    shortName: '海外美债',
    etfRef: 'QDII美债 / 美元短债',
    color: '#06B6D4',
    role: '海外避险高息与美元缓冲',
    expReturn: 0.044,
    annVol: 0.085,
    defaultFeePct: 0.6,
    funds: [
      { code: 'QDII美债', name: '场外美债/美元债基金', otcRef: '需核查人民币汇率锁汇成本', annualFeePct: 0.65, valMethod: 'US10Y 利率 + 中美锁汇成本', note: '高美债利率期具备票息优势，需留意汇率波动' },
    ],
    regimeScore: { recovery: -0.5, overheat: -1.5, stagflation: -2, deflation: 2, crash: 1.5, lowRate: 0.5 },
    crisisDrawdowns: { gfc2008: 22, cn2015: 4, trade2018: 1, covid2020: 14, infl2022: -22 },
  },
  {
    key: 'gold',
    name: '实物黄金 ETF 与联接',
    shortName: '黄金基金',
    etfRef: '518880 / 159934',
    color: '#EAB308',
    role: '反信用贬值与滞胀地缘锚',
    expReturn: 0.068,
    annVol: 0.135,
    defaultFeePct: 0.6,
    funds: [
      { code: '518880', name: '黄金 ETF (实物挂钩)', otcRef: '联接A 000216 / C 000217', annualFeePct: 0.6, valMethod: '美债TIPS实际利率 + 央行购金', note: 'T+0 交易紧贴上海金，避开高溢价金饰店' },
      { code: '159934', name: '易方达黄金 ETF', otcRef: '联接A 000307 / C 002963', annualFeePct: 0.2, valMethod: '沪金内外盘溢价 + TIPS', note: '降费后仅 0.2%/年，长持省费率利器' },
    ],
    regimeScore: { recovery: 0.5, overheat: 1.5, stagflation: 2, deflation: 0.5, crash: 1, lowRate: 2 },
    crisisDrawdowns: { gfc2008: 5, cn2015: 1, trade2018: 3, covid2020: 4, infl2022: 9 },
  },
  {
    key: 'commodity',
    name: '商品期货 / 能源资源 ETF',
    shortName: '商品/CTA',
    etfRef: '159985 / 159981',
    color: '#A855F7',
    role: '恶性通胀与滞胀救命腿',
    expReturn: 0.064,
    annVol: 0.175,
    defaultFeePct: 0.6,
    funds: [
      { code: '159985', name: '豆粕期货 ETF', otcRef: '联接A 007937 / C 007938', annualFeePct: 0.6, valMethod: '期货展期贴水 + 全球库存', note: '与股市相关性极低，滞胀期天然保护垫' },
      { code: '159981', name: '能源化工期货 ETF', otcRef: '商品期货指数基金', annualFeePct: 0.6, valMethod: '原油/化工成本曲线 + 期限结构', note: '对冲通胀飙升，波动大只作 5%~10% 辅腿' },
    ],
    regimeScore: { recovery: 1, overheat: 2, stagflation: 2, deflation: -1.5, crash: 1, lowRate: 0 },
    crisisDrawdowns: { gfc2008: 14, cn2015: 8, trade2018: -5, covid2020: -10, infl2022: 24 },
  },
  {
    key: 'cash',
    name: '货币基金 / 短债 / 逆回购',
    shortName: '货币短债',
    etfRef: '511990 / GC001',
    color: '#64748B',
    role: '干火药与低波抄底期权',
    expReturn: 0.022,
    annVol: 0.008,
    defaultFeePct: 0.15,
    funds: [
      { code: '511990', name: '华宝添益货币 ETF / 短债', otcRef: '场外短债A/C · 国债逆回购GC001', annualFeePct: 0.15, valMethod: '7日年化与DR007利率', note: 'T+0 随买随卖，熊市抄底的永不贬值子弹库' },
    ],
    regimeScore: { recovery: -0.5, overheat: 0.5, stagflation: 1, deflation: 1, crash: 2, lowRate: -0.5 },
    crisisDrawdowns: { gfc2008: 3, cn2015: 3, trade2018: 3, covid2020: 1, infl2022: 2 },
  },
];

/** 8×8 跨资产长期经验相关性矩阵（严格对称正定） */
export const CORR_MATRIX_8X8: number[][] = [
  [1.0, 0.72, 0.28, -0.22, -0.1, 0.05, 0.3, 0.0],
  [0.72, 1.0, 0.18, -0.05, -0.05, 0.12, 0.28, 0.02],
  [0.28, 0.18, 1.0, -0.1, -0.08, 0.08, 0.15, 0.0],
  [-0.22, -0.05, -0.1, 1.0, 0.32, 0.24, -0.18, 0.15],
  [-0.1, -0.05, -0.08, 0.32, 1.0, 0.28, -0.15, 0.12],
  [0.05, 0.12, 0.08, 0.24, 0.28, 1.0, 0.26, 0.05],
  [0.3, 0.28, 0.15, -0.18, -0.15, 0.26, 1.0, 0.0],
  [0.0, 0.02, 0.0, 0.15, 0.12, 0.05, 0.0, 1.0],
];

export type WeightMap = Record<AssetKey, number>;

export interface PortfolioPreset {
  id: string;
  name: string;
  tag: string;
  desc: string;
  weights: WeightMap;
}

export const PORTFOLIO_PRESETS: PortfolioPreset[] = [
  {
    id: 'all_weather_cn',
    name: '本土改良全天候 (All Weather CN)',
    tag: '买方推荐',
    desc: '桥水全天候中国基金版：沪深300+红利+纳指+中国长债+黄金+商品均衡风险预算，穿越牛熊通胀与资产荒。',
    weights: { cn_core: 15, cn_div: 15, us_tech: 15, cn_bond: 25, us_bond: 5, gold: 15, commodity: 5, cash: 5 },
  },
  {
    id: 'permanent_4x25',
    name: '哈利·布朗永久组合 (4×25%)',
    tag: '极简4基',
    desc: '只买 4 只 ETF：25%宽基权益 + 25%国债ETF + 25%黄金ETF + 25%货币短债，一年再平衡一次即可安睡！',
    weights: { cn_core: 15, cn_div: 0, us_tech: 10, cn_bond: 25, us_bond: 0, gold: 25, commodity: 0, cash: 25 },
  },
  {
    id: 'classic_60_40',
    name: '华尔街经典股债 60/40',
    tag: '百年基准',
    desc: '60% 股票基金 + 40% 债券基金。点「风险贡献」一眼看穿真相：资金占 60% 却贡献超过 85% 波动风险！',
    weights: { cn_core: 30, cn_div: 0, us_tech: 30, cn_bond: 25, us_bond: 15, gold: 0, commodity: 0, cash: 0 },
  },
  {
    id: 'taleb_barbell',
    name: '塔勒布反脆弱杠铃 (80/20)',
    tag: '极端抗摔',
    desc: '75% 极度安全的纯债与货币短债锁死本金，25% 押注纳指/黄金/商品等高弹性资产吃右尾！',
    weights: { cn_core: 5, cn_div: 0, us_tech: 15, cn_bond: 30, us_bond: 0, gold: 10, commodity: 5, cash: 35 },
  },
  {
    id: 'cn_yield_fortress',
    name: '低利率红利收息堡垒',
    tag: '稳健收息',
    desc: '国内 1.8% 低利率时代防线：红利低波 ETF + 国债 ETF + 黄金 ETF + 短债，极低回撤稳吃票息红利。',
    weights: { cn_core: 5, cn_div: 35, us_tech: 5, cn_bond: 30, us_bond: 0, gold: 15, commodity: 0, cash: 10 },
  },
  {
    id: 'global_growth',
    name: '全球成长长跑组合 (定投进攻)',
    tag: '高弹性',
    desc: '适合有稳定工资现金流、能扛 20%+ 波动的长期定投者：中美权益占比 75%，配 25% 黄金长债缓震。',
    weights: { cn_core: 25, cn_div: 15, us_tech: 35, cn_bond: 10, us_bond: 0, gold: 10, commodity: 5, cash: 0 },
  },
  {
    id: 'yale_endowment',
    name: '耶鲁捐赠基金多资产思路',
    tag: '机构典范',
    desc: '多元分散：跨地域权益 + 黄金/商品抗通胀 25% + 债底压舱，压低低息现金比例追求长期复利。',
    weights: { cn_core: 20, cn_div: 15, us_tech: 25, cn_bond: 10, us_bond: 5, gold: 15, commodity: 10, cash: 0 },
  },
  {
    id: 'all_in_a_share',
    name: '满仓单押 A 股宽基 (反面教材)',
    tag: 'PK对照',
    desc: '把全部筹码压在单一资产上的散户做法——选它做对照 B，亲眼见证分散配置如何大幅削平回撤深坑！',
    weights: { cn_core: 100, cn_div: 0, us_tech: 0, cn_bond: 0, us_bond: 0, gold: 0, commodity: 0, cash: 0 },
  },
];

// ==================== 国内 8 大核心基金/指数赛道估值标尺速查矩阵 ====================
export interface ValuationRulerSpec {
  track: string;
  sampleFunds: string;
  primaryMetric: string;
  cheapZone: string;
  expensiveZone: string;
  wrongMetricTrap: string;
}

export const FUND_VALUATION_RULERS: ValuationRulerSpec[] = [
  {
    track: '大盘核心宽基 (沪深300 / A500 / 中证500)',
    sampleFunds: '510300 · 512050 · 510500',
    primaryMetric: 'PE-TTM 近 10 年百分位 + 股债性价比 ERP (1/PE − CN10Y)',
    cheapZone: 'PE 分位 < 30% 且 ERP > 5.5%~6.0%（黄金加倍定投区）',
    expensiveZone: 'PE 分位 > 75% 或 ERP < 2.5%（触发三段梯度止盈）',
    wrongMetricTrap: '切忌只看近 1~3 年极短分位，容易把熊市半山腰或牛市泡沫误判！',
  },
  {
    track: '红利低波 / 高股息价值 (银行/煤炭/电力)',
    sampleFunds: '512890 · 510880 · 513630',
    primaryMetric: '股息率 − 10Y国债收益率利差 + PB-ROE',
    cheapZone: '股息率 > 5.5%~6.5%（超国债 350bp+）且盈利分红稳定',
    expensiveZone: '股息率跌破 3.5%~4.0%（相对国债性价比消失，慎追）',
    wrongMetricTrap: '切忌买靠周期顶点一次性暴利撑出“假高股息”的伪红利基！',
  },
  {
    track: '强周期行业基 (证券 / 有色 / 化工 / 养殖 / 煤炭)',
    sampleFunds: '512880 · 512400 · 159865',
    primaryMetric: 'PB 市净率近 10 年百分位（高 PE 买、低 PE 卖！）',
    cheapZone: 'PB 分位 < 15%~20%（全行业亏损或逼近净资产重置成本）',
    expensiveZone: 'PB 分位 > 80%（此时行业大赚、静态 PE 反而极低，最危险！）',
    wrongMetricTrap: '致命陷阱：用 PE 抄底周期基金！景气顶点 PE 仅 6 倍往往是套人十年大顶！',
  },
  {
    track: '科技 / 成长 / AI / 创新药 (科创50 / 恒生科技 / 纳指100)',
    sampleFunds: '588000 · 513180 · 513100',
    primaryMetric: '远期 PE / PS 市销率 / PEG + 美债 10Y 利率锚 + QDII 实时溢价',
    cheapZone: 'PEG < 1.0、龙头回购率高、且场内溢价 < 1.5%',
    expensiveZone: '情绪狂热 PE/PS 破 85% 分位，或 QDII 场内溢价飙破 5%~10%',
    wrongMetricTrap: '对高研发或未盈利科技/医药基切忌机械套静态 PE，更忌高溢价追买 QDII！',
  },
  {
    track: '消费 / 白酒 / 医药白马 (中证消费 / 医疗)',
    sampleFunds: '159928 · 512170',
    primaryMetric: 'PE-TTM 10年分位 + ROE 稳定性 + 渠道批价/医保政策拐点',
    cheapZone: 'ROE 稳健 > 15% 且 PE 跌入 10 年 20% 分位以下',
    expensiveZone: 'PE 飙破 50~60 倍（透支未来 5 年稳健增速，如 2021 年初核心资产泡沫）',
    wrongMetricTrap: '消费行业增速换挡时（从 20% 降到 5%），过去的历史 PE 中枢会永久下移！',
  },
  {
    track: '国内纯债基金 (10年国债 / 30年国债 / 中长纯债)',
    sampleFunds: '511010 · 511090 · 场外纯债基',
    primaryMetric: '对应期限国债收益率历史分位 + 组合久期 (Duration)',
    cheapZone: '利率处于周期高位（如 CN10Y 显著高于经济通胀中枢）时拉长久期',
    expensiveZone: '利率跌至历史极端冰点且政策发力宽信用时，防 30 年长债剧烈回撤',
    wrongMetricTrap: '把含 15%~20% 股票转债的「固收+/二级债基」误当成稳赚不亏纯债买！',
  },
  {
    track: '黄金 ETF 基金',
    sampleFunds: '518880 · 159934',
    primaryMetric: '美债 10Y 实际利率 (TIPS) + 全球央行净购金 + 沪金内外盘溢价',
    cheapZone: '降息周期开启、央行持续购金且国内溢价趋近 0%',
    expensiveZone: '美债实际利率暴力飙升或短期情绪暴涨偏离均线过远',
    wrongMetricTrap: '黄金不生息不能算 PE/PB！只宜作 10%~20% 长期战略配置底仓，忌追涨杀跌！',
  },
  {
    track: '主动权益基金 (全市场/行业主动管理)',
    sampleFunds: '基金经理主动选股型',
    primaryMetric: '对比基准的超额 Alpha + 经理任职 > 5年 + 规模 5~80 亿 + 低风格漂移',
    cheapZone: '穿越牛熊的稳健老将遭遇短期风格逆风、且所配行业整体低估时',
    expensiveZone: '去年刚拿全市场冠军、规模 1 个季度暴涨到 300 亿的网红爆款新发基！',
    wrongMetricTrap: '「冠军魔咒」：去年第一名往往靠极端押注单一风口，次年大概率跌成倒数！',
  },
];

// ==================== 国内选基 12 大核心参数排雷全字典 ====================
export interface FundParamSpec {
  id: string;
  group: '基础安全' | '费率与交易' | '风控绩效' | '主动与债基专属';
  name: string;
  en: string;
  meaning: string;
  goodRange: string;
  redFlag: string;
}

export const FUND_12_CORE_PARAMS: FundParamSpec[] = [
  {
    id: 'p1',
    group: '基础安全',
    name: '① 基金规模 (AUM)',
    en: 'Assets Under Management',
    meaning: '基金总资产大小。规模太小随时清盘，主动权益规模太大则“船大难掉头”买不出超额。',
    goodRange: '指数 ETF 越大越好（优选 > 10 亿）；主动权益基金甜蜜区在 5 亿 ~ 80 亿！',
    redFlag: '连续低于 5000 万~2 亿的迷你基（清盘风险）；> 200 亿还做小盘风格的主动基金！',
  },
  {
    id: 'p2',
    group: '基础安全',
    name: '② 成立年限与经理任期',
    en: 'Tenure Across Cycles',
    meaning: '检验基金策略和基金经理是否真正扛过至少一轮完整牛熊周期（3~5 年以上）。',
    goodRange: '主动基金经理管理本基金或同类策略 ≥ 5 年，经历过 2018 / 2022 熊市考验。',
    redFlag: '刚上任 1 年刚好赶上单边牛市刷出翻倍业绩的“牛市网红新人”！',
  },
  {
    id: 'p3',
    group: '基础安全',
    name: '③ 持有人结构 (机构占比)',
    en: 'Institutional Ownership',
    meaning: '专业机构（保险/银行/FOF）真金白银帮普通人做过尽调背书的比例。',
    goodRange: '优质权益基机构占比 25%~65% 较健康；散户全占的网红基极易追涨杀跌。',
    redFlag: '纯债基如果单一机构占比 > 90%，一旦机构突然巨额赎回易导致净值异常暴跌！',
  },
  {
    id: 'p4',
    group: '费率与交易',
    name: '④ 综合年运作费率',
    en: 'Total Expense Ratio (TER)',
    meaning: '管理费 + 托管费 + C类销售服务费（每天从基金净值里静悄悄扣除，不管赚亏都扣！）。',
    goodRange: '宽基 ETF 优选 0.20%/年（管理 0.15% + 托管 0.05%）；纯债基 < 0.40%。',
    redFlag: '同样跟踪沪深 300 却收 0.6%~1.0% 老费率，或长拿 > 1 年却错买每年多扣 0.4% 的 C 类！',
  },
  {
    id: 'p5',
    group: '费率与交易',
    name: '⑤ 7 天惩罚性赎回费',
    en: 'Short-Term Penalty Fee',
    meaning: '证监会为打击短线套利规定：场外公募基金持有不满 7 个自然日赎回，强扣 1.5% 惩罚费！',
    goodRange: '场外基金至少持有 7 天以上（A 类通常持满 1~2 年才免赎回费）；短线用场内 ETF。',
    redFlag: '周二买了场外基金周五觉得赚了点顺手卖掉，白白被扒掉 1.5% 本金！',
  },
  {
    id: 'p6',
    group: '费率与交易',
    name: '⑥ 跟踪误差 & 场内折溢价',
    en: 'Tracking Error & Premium/Discount',
    meaning: '指数基金偏离标的指数的程度，以及场内 ETF 交易价偏离真实净值(IOPV)的幅度。',
    goodRange: '年化跟踪误差 < 0.5%~1.0%；场内 ETF 溢价率在 -0.5% ~ +1.0% 之间且日成交 > 5000 万。',
    redFlag: '跨境 QDII-ETF 场内炒到 +8%~+20% 溢价还闭眼追买，溢价回归瞬间暴亏！',
  },
  {
    id: 'p7',
    group: '风控绩效',
    name: '⑦ 最大回撤 & 回撤修复天数',
    en: 'Max Drawdown & Recovery Days',
    meaning: '历史上从最高点跌到最低点的最惨跌幅，以及跌完后爬回前高一共熬了多少天！',
    goodRange: '跨资产稳健组合 < 12%~15%；修复天数越短体验越好（纯债基一般 < 2%~3%）。',
    redFlag: '最大回撤高达 -50%~-65% 且长达 4 年爬不出坑（跌 50% 需要涨 100% 才能回本！）。',
  },
  {
    id: 'p8',
    group: '风控绩效',
    name: '⑧ 夏普比率 & 卡玛比率',
    en: 'Sharpe & Calmar Ratio',
    meaning: '每冒 1 份波动风险 (夏普) 或每承受 1 份最大回撤 (卡玛) 换回多少超额收益。',
    goodRange: '长期(3~5年)夏普 > 0.8、卡玛 > 0.6 即属优秀；同类别基金横向对比越高越省心！',
    redFlag: '只看 3 个月短周期的“夏普 5.0”——样本太短毫无统计意义！',
  },
  {
    id: 'p9',
    group: '风控绩效',
    name: '⑨ 超额收益 Alpha & 信息比率 IR',
    en: 'Active Alpha vs Benchmark',
    meaning: '扣除大盘/行业本身涨跌后，基金经理凭真本事多赚出来的那部分超额收益及其稳定性。',
    goodRange: '连续 3~5 年稳定跑赢业绩比较基准（不是靠某一年赌中风口躺赢！）。',
    redFlag: '行业大涨 80% 它只涨 55%，却拿“收益率 +55%”到处打广告的伪明星基！',
  },
  {
    id: 'p10',
    group: '主动与债基专属',
    name: '⑩ 风格漂移 & 年换手率',
    en: 'Style Drift & Turnover Ratio',
    meaning: '检查基金是不是“挂羊头卖狗肉”（叫消费基金却满仓买 AI 芯片），以及是不是天天追热点倒腾。',
    goodRange: '季报重仓与基金名称/契约高度一致；稳健价值型年换手率 < 200%~300%。',
    redFlag: '年换手率高达 800%~1500% 且每季度前十大重仓全部大换血（纯散户追涨杀跌）！',
  },
  {
    id: 'p11',
    group: '主动与债基专属',
    name: '⑪ 债基久期 (Duration) & 杠杆率',
    en: 'Bond Duration & Repo Leverage',
    meaning: '久期衡量利率涨跌 1% 时债基净值反向波动约几 %；杠杆率反映借钱加仓债券的比例。',
    goodRange: '短债久期 < 1 年极稳；中长纯债 2~5 年；30 年国债久期 ~18 年属高弹性工具。',
    redFlag: '在利率极端低位满仓 30 年长债当成“稳健理财”，利率反弹 50bp 净值立跌 9%！',
  },
  {
    id: 'p12',
    group: '主动与债基专属',
    name: '⑫ 债基信用资质 & 固收+含权比',
    en: 'Credit Quality & Equity Exposure',
    meaning: '区分 100% 买国债/国开债的利率纯债、买高评级信用债的信用纯债，以及含股票/转债的混债。',
    goodRange: '底仓防身债基首选 100% 纯债（利率债 + AAA 央国企信用债，含股 0%）。',
    redFlag: '把含 20% 股票或重仓高波动转债的“固收+”当成绝对不亏的存款买，股灾时照样跌 8%~15%！',
  },
];

// ==================== 基金估值温度计 (0°~100°) 实时诊断模型 ====================
export interface ValuationDiagInput {
  pePercentile: number; // PE/PB 近10年历史百分位 0~100
  peCurrent: number; // 当前 PE-TTM (用于计算盈利收益率 E/P)
  cn10yPct: number; // 当前 10Y 国债收益率 (%)
  divYieldPct: number; // 当前股息率 (%)
  qdiiPremiumPct: number; // 场内实时溢价率 (%)
}

export interface ValuationDiagOutput {
  temperature: number; // 0~100° 综合估值温度
  erpPct: number; // 股债性价比 ERP (%)
  zoneLabel: string;
  zoneColor: string;
  dcaMultiplier: string;
  actionSummary: string;
  warnings: string[];
}

export function evaluateFundValuation(inp: ValuationDiagInput): ValuationDiagOutput {
  const epPct = inp.peCurrent > 0.5 ? (1 / inp.peCurrent) * 100 : 0;
  const erpPct = Number((epPct - inp.cn10yPct).toFixed(2));

  // ERP 映射到 0~100 温度：ERP 越高越便宜(温度越低)，ERP=6.5% -> 15°, ERP=2% -> 85°
  const erpTemp = Math.max(0, Math.min(100, 100 - ((erpPct - 1.0) / 6.5) * 100));
  // 股息率相对国债利差映射到温度
  const divSpread = inp.divYieldPct - inp.cn10yPct;
  const divTemp = Math.max(0, Math.min(100, 75 - divSpread * 16));

  // 综合加权温度：历史百分位 55% + ERP 股债性价比 30% + 股息安全垫 15%
  let temperature = Math.round(inp.pePercentile * 0.55 + erpTemp * 0.3 + divTemp * 0.15);
  // 若场内存在离谱溢价，强制额外拉高温度发出警告！
  if (inp.qdiiPremiumPct > 3) {
    temperature = Math.min(100, temperature + Math.round((inp.qdiiPremiumPct - 3) * 3.5));
  }
  temperature = Math.max(0, Math.min(100, temperature));

  const warnings: string[] = [];
  if (inp.qdiiPremiumPct >= 5) {
    warnings.push(`严重高溢价警报：当前场内溢价 +${inp.qdiiPremiumPct.toFixed(1)}%，严禁按市价追买场内 ETF！请改买场外联接或换零溢价同指数 ETF。`);
  } else if (inp.qdiiPremiumPct >= 2.5) {
    warnings.push(`场内溢价偏高 (+${inp.qdiiPremiumPct.toFixed(1)}%)，下单前先核对集思录是否有更低溢价同类 ETF。`);
  }
  if (erpPct < 2.5) {
    warnings.push(`股债性价比 ERP 仅 ${erpPct.toFixed(2)}%（远低于历史安全区），相对国债已无明显赔率优势。`);
  }
  if (inp.pePercentile < 25 && erpPct >= 5.0) {
    warnings.push(`历史百分位 (${inp.pePercentile}%) 与高 ERP (${erpPct.toFixed(2)}%) 形成双重低估共振！`);
  }

  let zoneLabel = '合理中性定投区';
  let zoneColor = '#38BDF8';
  let dcaMultiplier = '1.0x 标准定投';
  let actionSummary = '估值处于历史合理中枢区间，按既定月度/周度计划正常定投持有，不折腾不预测短期波动。';

  if (temperature <= 25) {
    zoneLabel = '极度低估冰点区 (黄金击球点)';
    zoneColor = '#10B981';
    dcaMultiplier = '1.5x ~ 2.0x 加倍定投';
    actionSummary = '市场极度悲观、安全边际极厚！在守好四笔钱防火墙前提下，可按原定计划 1.5~2 倍金额分批收集廉价筹码。';
  } else if (temperature <= 45) {
    zoneLabel = '低估性价比区 (舒适建仓期)';
    zoneColor = '#22C55E';
    dcaMultiplier = '1.2x ~ 1.5x 积极定投';
    actionSummary = '赔率明显偏向多头，非常适合稳步建底仓与定期定额收集筹码，耐心等待均值回归。';
  } else if (temperature <= 65) {
    zoneLabel = '合理中性区 (正常持有定投)';
    zoneColor = '#38BDF8';
    dcaMultiplier = '1.0x 正常定投 / 持有';
    actionSummary = '价格大致反映内在价值，继续按计划正常执行，严禁在此位置盲目加杠杆或频繁高抛低吸。';
  } else if (temperature <= 80) {
    zoneLabel = '偏高警戒区 (暂停加仓 · 准备止盈)';
    zoneColor = '#F59E0B';
    dcaMultiplier = '0x 停止定投 · 分批减 1/3';
    actionSummary = '情绪开始升温、安全边际收窄！停止新增定投扣款，可按「三段梯度止盈法」先落袋 1/3 利润转入国债/短债。';
  } else {
    zoneLabel = '极端泡沫高危区 (坚决梯度兑现)';
    zoneColor = '#F43F5E';
    dcaMultiplier = '坚决不追高 · 梯度止盈 2/3+';
    actionSummary = '人群沸腾、估值已严重透支未来多年盈利！切忌此刻 FOMO 重仓追高，保留极小底仓设移动回撤止盈即可！';
  }

  return { temperature, erpPct, zoneLabel, zoneColor, dcaMultiplier, actionSummary, warnings };
}

// ==================== 组合数学分析、风险平价求解器与 10 年回测引擎 ====================
export function normalizeWeights(raw: WeightMap): number[] {
  const arr = PORTFOLIO_ASSETS.map((a) => Math.max(0, raw[a.key] || 0));
  const sum = arr.reduce((a, b) => a + b, 0);
  if (sum <= 1e-6) {
    return PORTFOLIO_ASSETS.map(() => 1 / PORTFOLIO_ASSETS.length);
  }
  return arr.map((v) => v / sum);
}

function buildCovMatrix(): number[][] {
  const n = PORTFOLIO_ASSETS.length;
  const cov: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      cov[i][j] = CORR_MATRIX_8X8[i][j] * PORTFOLIO_ASSETS[i].annVol * PORTFOLIO_ASSETS[j].annVol;
    }
  }
  return cov;
}

const COV_8X8 = buildCovMatrix();

export interface PortfolioAnalytics {
  weights: number[];
  expReturn: number;
  geomReturn: number;
  annVol: number;
  sharpe: number;
  divRatio: number;
  weightedFeePct: number; // 加权年综合费率 (%)
  riskContribs: number[];
  regimeScores: { label: string; score: number }[];
  crisisResults: { id: string; label: string; drawdownPct: number }[];
}

export function analyzePortfolio(raw: WeightMap): PortfolioAnalytics {
  const w = normalizeWeights(raw);
  const n = w.length;

  let expReturn = 0;
  let weightedVolSum = 0;
  let weightedFeePct = 0;
  for (let i = 0; i < n; i++) {
    expReturn += w[i] * PORTFOLIO_ASSETS[i].expReturn;
    weightedVolSum += w[i] * PORTFOLIO_ASSETS[i].annVol;
    weightedFeePct += w[i] * PORTFOLIO_ASSETS[i].defaultFeePct;
  }

  const sigmaW = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += COV_8X8[i][j] * w[j];
    sigmaW[i] = s;
  }
  let variance = 0;
  for (let i = 0; i < n; i++) variance += w[i] * sigmaW[i];
  const annVol = Math.sqrt(Math.max(variance, 1e-8));
  const geomReturn = expReturn - 0.5 * variance;
  const sharpe = (expReturn - 0.022) / Math.max(annVol, 0.005);
  const divRatio = weightedVolSum / Math.max(annVol, 0.005);

  const riskContribs = w.map((wi, i) => (wi * sigmaW[i]) / Math.max(variance, 1e-8));

  const regimeKeys: { key: keyof AssetSpec['regimeScore']; label: string }[] = [
    { key: 'recovery', label: '复苏高增长' },
    { key: 'overheat', label: '过热通胀' },
    { key: 'stagflation', label: '滞胀双杀' },
    { key: 'deflation', label: '衰退通缩' },
    { key: 'crash', label: '流动性闪崩' },
    { key: 'lowRate', label: '低利率资产荒' },
  ];
  const regimeScores = regimeKeys.map((rk) => {
    let sc = 0;
    for (let i = 0; i < n; i++) sc += w[i] * PORTFOLIO_ASSETS[i].regimeScore[rk.key];
    return { label: rk.label, score: Number(sc.toFixed(2)) };
  });

  const crisisDefs: { id: keyof AssetSpec['crisisDrawdowns']; label: string }[] = [
    { id: 'gfc2008', label: '2008 全球金融危机' },
    { id: 'cn2015', label: '2015 A股去杠杆股灾' },
    { id: 'trade2018', label: '2018 贸易战紧缩' },
    { id: 'covid2020', label: '2020 全球疫情熔断' },
    { id: 'infl2022', label: '2022 全球股债双杀' },
  ];
  const crisisResults = crisisDefs.map((cd) => {
    let dd = 0;
    for (let i = 0; i < n; i++) dd += w[i] * PORTFOLIO_ASSETS[i].crisisDrawdowns[cd.id];
    return { id: cd.id, label: cd.label, drawdownPct: Number(dd.toFixed(1)) };
  });

  return {
    weights: w,
    expReturn,
    geomReturn,
    annVol,
    sharpe,
    divRatio,
    weightedFeePct,
    riskContribs,
    regimeScores,
    crisisResults,
  };
}

export function optimizeRiskParity(current: WeightMap): WeightMap {
  let activeIndices = PORTFOLIO_ASSETS.map((a, i) => ((current[a.key] || 0) > 0 && a.key !== 'cash' ? i : -1)).filter(
    (i) => i >= 0
  );
  if (activeIndices.length < 2) {
    activeIndices = [0, 1, 2, 3, 5, 6];
  }
  const m = activeIndices.length;
  let w = activeIndices.map((idx) => 1 / PORTFOLIO_ASSETS[idx].annVol);
  const sum0 = w.reduce((a, b) => a + b, 0);
  w = w.map((v) => v / sum0);

  for (let iter = 0; iter < 120; iter++) {
    const sw = new Array(m).fill(0);
    for (let a = 0; a < m; a++) {
      let s = 0;
      for (let b = 0; b < m; b++) s += COV_8X8[activeIndices[a]][activeIndices[b]] * w[b];
      sw[a] = s;
    }
    const portVar = w.reduce((acc, wi, a) => acc + wi * sw[a], 0);
    const targetRc = portVar / m;
    const nextW = w.map((wi, a) => {
      const rc = wi * sw[a];
      const ratio = targetRc / Math.max(rc, 1e-10);
      return wi * Math.pow(ratio, 0.35);
    });
    const ns = nextW.reduce((a, b) => a + b, 0);
    w = nextW.map((v) => v / ns);
  }

  const result: WeightMap = {
    cn_core: 0,
    cn_div: 0,
    us_tech: 0,
    cn_bond: 0,
    us_bond: 0,
    gold: 0,
    commodity: 0,
    cash: 0,
  };
  let allocated = 0;
  activeIndices.forEach((idx, pos) => {
    const pct = pos === m - 1 ? 100 - allocated : Math.round(w[pos] * 100);
    result[PORTFOLIO_ASSETS[idx].key] = Math.max(0, pct);
    allocated += Math.max(0, pct);
  });
  return result;
}

export type RebalanceMode = 'annual' | 'semiannual' | 'threshold5' | 'never';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boxMuller(rand: () => number): number {
  const u1 = Math.max(rand(), 1e-7);
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * rand());
}

function choleskyDecompose(mat: number[][]): number[][] {
  const n = mat.length;
  const L: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) sum += L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(Math.max(mat[i][i] - sum, 1e-8)) : (mat[i][j] - sum) / Math.max(L[j][j], 1e-8);
    }
  }
  return L;
}

interface TenYearPath {
  labels: string[];
  monthlyRets: number[][];
}

let CACHED_10Y_PATH: TenYearPath | null = null;

export function getTenYearMonthlyReturns(): TenYearPath {
  if (CACHED_10Y_PATH) return CACHED_10Y_PATH;
  const rand = mulberry32(202619);
  const L = choleskyDecompose(CORR_MATRIX_8X8);
  const labels: string[] = [];
  const monthlyRets: number[][] = [];

  for (let m = 0; m < 120; m++) {
    const year = 2016 + Math.floor(m / 12);
    const month = (m % 12) + 1;
    labels.push(`${year}-${String(month).padStart(2, '0')}`);

    const macroTilt = new Array(8).fill(0);
    if (year === 2018) {
      macroTilt[0] = -0.022;
      macroTilt[1] = -0.01;
      macroTilt[3] = 0.005;
      macroTilt[5] = 0.004;
    } else if (year === 2020 && month <= 3) {
      macroTilt[0] = -0.045;
      macroTilt[2] = -0.065;
      macroTilt[3] = 0.012;
      macroTilt[4] = 0.018;
      macroTilt[5] = 0.01;
    } else if (year === 2020 && month > 3) {
      macroTilt[0] = 0.028;
      macroTilt[2] = 0.036;
      macroTilt[5] = 0.012;
    } else if (year === 2022) {
      macroTilt[0] = -0.018;
      macroTilt[1] = 0.003;
      macroTilt[2] = -0.024;
      macroTilt[3] = 0.002;
      macroTilt[4] = -0.016;
      macroTilt[5] = 0.007;
      macroTilt[6] = 0.022;
    } else if (year >= 2024) {
      macroTilt[1] = 0.011;
      macroTilt[2] = 0.014;
      macroTilt[3] = 0.006;
      macroTilt[5] = 0.015;
    }

    const zRaw = Array.from({ length: 8 }, () => boxMuller(rand));
    const zCorr = new Array(8).fill(0);
    for (let i = 0; i < 8; i++) {
      let s = 0;
      for (let j = 0; j <= i; j++) s += L[i][j] * zRaw[j];
      zCorr[i] = s;
    }

    const row = PORTFOLIO_ASSETS.map((a, i) => {
      const mMean = a.expReturn / 12 + macroTilt[i];
      const mVol = a.annVol / Math.sqrt(12);
      return Math.max(-0.22, Math.min(0.24, mMean + mVol * zCorr[i]));
    });
    monthlyRets.push(row);
  }

  CACHED_10Y_PATH = { labels, monthlyRets };
  return CACHED_10Y_PATH;
}

export interface Backtest10YResult {
  labels: string[];
  navSeries: number[];
  ddSeries: number[];
  cagr: number;
  annVol: number;
  sharpe: number;
  maxDd: number;
  calmar: number;
  finalNav: number;
  rebalCount: number;
}

export function simulateTenYearPortfolio(raw: WeightMap, mode: RebalanceMode): Backtest10YResult {
  const { labels, monthlyRets } = getTenYearMonthlyReturns();
  const targetW = normalizeWeights(raw);
  let holdings = targetW.map((w) => w * 100);
  const navSeries: number[] = [100];
  const ddSeries: number[] = [0];
  const portMonthlyRets: number[] = [];
  let peak = 100;
  let rebalCount = 0;

  for (let m = 0; m < monthlyRets.length; m++) {
    const prevTotal = holdings.reduce((a, b) => a + b, 0);
    holdings = holdings.map((val, i) => val * (1 + monthlyRets[m][i]));
    let curTotal = holdings.reduce((a, b) => a + b, 0);

    let needRebal = false;
    if (mode === 'annual' && (m + 1) % 12 === 0) {
      needRebal = true;
    } else if (mode === 'semiannual' && (m + 1) % 6 === 0) {
      needRebal = true;
    } else if (mode === 'threshold5') {
      const maxDrift = holdings.reduce((mx, val, i) => Math.max(mx, Math.abs(val / curTotal - targetW[i])), 0);
      if (maxDrift >= 0.05) needRebal = true;
    }

    if (needRebal) {
      const turn = holdings.reduce((acc, val, i) => acc + Math.abs(val / curTotal - targetW[i]), 0);
      curTotal *= 1 - turn * 0.0004;
      holdings = targetW.map((w) => w * curTotal);
      rebalCount++;
    }

    portMonthlyRets.push(curTotal / prevTotal - 1);
    navSeries.push(Number(curTotal.toFixed(2)));
    if (curTotal > peak) peak = curTotal;
    ddSeries.push(Number(((curTotal / peak - 1) * 100).toFixed(2)));
  }

  const finalNav = navSeries[navSeries.length - 1];
  const cagr = Math.pow(Math.max(finalNav, 1) / 100, 1 / 10) - 1;
  const meanM = portMonthlyRets.reduce((a, b) => a + b, 0) / portMonthlyRets.length;
  const varM =
    portMonthlyRets.reduce((a, b) => a + (b - meanM) ** 2, 0) / Math.max(portMonthlyRets.length - 1, 1);
  const annVol = Math.sqrt(varM * 12);
  const sharpe = (cagr - 0.022) / Math.max(annVol, 0.005);
  const maxDd = Math.min(...ddSeries) / 100;
  const calmar = maxDd < -1e-4 ? cagr / Math.abs(maxDd) : 0;

  return {
    labels: ['2015-12', ...labels],
    navSeries,
    ddSeries,
    cagr,
    annVol,
    sharpe,
    maxDd,
    calmar,
    finalNav,
    rebalCount,
  };
}

// ==================== v20.0 动态 N 只任意国内基金组合数学引擎 ====================
export interface BasketEntry {
  fund: CnFundSpec;
  weight: number; // 0~100 原始权重
}

export interface FundBasketPreset {
  id: string;
  name: string;
  tag: string;
  desc: string;
  items: { fundId: string; weight: number }[];
}

export const FUND_BASKET_PRESETS: FundBasketPreset[] = [
  {
    id: 'all_weather_cn',
    name: '本土改良全天候 (8基均衡)',
    tag: '买方推荐',
    desc: '沪深300+红利低波+纳指100+政金债+美元债+低费黄金+豆粕+货币ETF，穿越滞胀通缩牛熊。',
    items: [
      { fundId: 'f_510300', weight: 15 },
      { fundId: 'f_512890', weight: 15 },
      { fundId: 'f_513100', weight: 15 },
      { fundId: 'f_511520', weight: 25 },
      { fundId: 'f_000043', weight: 5 },
      { fundId: 'f_159934', weight: 15 },
      { fundId: 'f_159985', weight: 5 },
      { fundId: 'f_511990', weight: 5 },
    ],
  },
  {
    id: 'core_satellite_cn',
    name: '核心宽基 + 热门行业卫星',
    tag: '实战进阶',
    desc: '60%核心压舱(A500+红利+国债+黄金) + 40%进攻卫星(纳指+半导体+创新药+恒科)，兼顾锐度与风控！',
    items: [
      { fundId: 'f_512050', weight: 15 },
      { fundId: 'f_512890', weight: 15 },
      { fundId: 'f_513100', weight: 15 },
      { fundId: 'f_512480', weight: 10 },
      { fundId: 'f_159992', weight: 10 },
      { fundId: 'f_513180', weight: 5 },
      { fundId: 'f_511260', weight: 20 },
      { fundId: 'f_159934', weight: 10 },
    ],
  },
  {
    id: 'low_rate_income',
    name: '低利率多资产收息堡垒',
    tag: '稳健收息',
    desc: '国内低利率时代防线：红利低波+港股高息+30年国债+可转债+保障房REIT+黄金+同业存单！',
    items: [
      { fundId: 'f_512890', weight: 20 },
      { fundId: 'f_513630', weight: 10 },
      { fundId: 'f_511090', weight: 15 },
      { fundId: 'f_511380', weight: 10 },
      { fundId: 'f_508058', weight: 10 },
      { fundId: 'f_159934', weight: 15 },
      { fundId: 'f_003358', weight: 10 },
      { fundId: 'f_014424', weight: 10 },
    ],
  },
  {
    id: 'global_multi_country',
    name: '全球多国跨境分散组合',
    tag: '全球视野',
    desc: '不赌单一国运！A股+纳指+日经225+德国DAX+亚太精选+标普油气+国债黄金，彻底消除单一市场风险。',
    items: [
      { fundId: 'f_512050', weight: 15 },
      { fundId: 'f_513100', weight: 20 },
      { fundId: 'f_513520', weight: 10 },
      { fundId: 'f_513030', weight: 10 },
      { fundId: 'f_159687', weight: 10 },
      { fundId: 'f_159518', weight: 5 },
      { fundId: 'f_511520', weight: 15 },
      { fundId: 'f_159934', weight: 15 },
    ],
  },
  {
    id: 'permanent_4x25',
    name: '哈利·布朗永久组合 (4×25%)',
    tag: '极简省心',
    desc: '只配 5 只地板费率 ETF：宽基权益25% + 10年国债25% + 低费黄金25% + 货币短债25%，一年调仓一次！',
    items: [
      { fundId: 'f_510300', weight: 15 },
      { fundId: 'f_513500', weight: 10 },
      { fundId: 'f_511260', weight: 25 },
      { fundId: 'f_159934', weight: 25 },
      { fundId: 'f_511990', weight: 25 },
    ],
  },
  {
    id: 'classic_60_40',
    name: '华尔街经典股债 60/40',
    tag: '百年基准',
    desc: '60% 股票宽基 + 40% 中美利率债。切去「风险贡献」一眼看穿 60% 资金贡献 >85% 波动的真相！',
    items: [
      { fundId: 'f_510300', weight: 30 },
      { fundId: 'f_513500', weight: 30 },
      { fundId: 'f_511260', weight: 25 },
      { fundId: 'f_000043', weight: 15 },
    ],
  },
  {
    id: 'taleb_barbell',
    name: '塔勒布反脆弱杠铃 (75/25)',
    tag: '极端抗摔',
    desc: '75% 极低波国债/同业存单/货币锁死本金，25% 押注纳指/半导体/黄金/豆粕博取极端右尾！',
    items: [
      { fundId: 'f_511010', weight: 30 },
      { fundId: 'f_014424', weight: 25 },
      { fundId: 'f_511990', weight: 20 },
      { fundId: 'f_513100', weight: 10 },
      { fundId: 'f_512480', weight: 5 },
      { fundId: 'f_159934', weight: 5 },
      { fundId: 'f_159985', weight: 5 },
    ],
  },
  {
    id: 'yale_endowment',
    name: '耶鲁捐赠多资产实物配置',
    tag: '机构典范',
    desc: '跨国权益 + 公募REITs不动产 + 黄金/有色期货抗通胀 + 政金债打底，压低低息现金追求长期复利。',
    items: [
      { fundId: 'f_512050', weight: 15 },
      { fundId: 'f_512890', weight: 15 },
      { fundId: 'f_513500', weight: 25 },
      { fundId: 'f_508056', weight: 10 },
      { fundId: 'f_159934', weight: 15 },
      { fundId: 'f_159980', weight: 10 },
      { fundId: 'f_511520', weight: 10 },
    ],
  },
  {
    id: 'global_growth_dca',
    name: '中美科技与医药定投进攻',
    tag: '高波定投',
    desc: '适合有持续工资现金流、能扛 20%+ 波动的长期定投者：中美科技+创业板+创新药+20%黄金国债减震。',
    items: [
      { fundId: 'f_512050', weight: 15 },
      { fundId: 'f_159915', weight: 15 },
      { fundId: 'f_513180', weight: 15 },
      { fundId: 'f_513100', weight: 25 },
      { fundId: 'f_159992', weight: 10 },
      { fundId: 'f_159934', weight: 10 },
      { fundId: 'f_511260', weight: 10 },
    ],
  },
  {
    id: 'all_in_a_share',
    name: '满仓单押沪深300 (反面对照)',
    tag: 'PK对照',
    desc: '把全部筹码压在单一市场宽基上的散户常态——强烈建议设为对照 B，亲眼看分散组合如何削平深坑！',
    items: [{ fundId: 'f_510300', weight: 100 }],
  },
];

export function presetToBasket(preset: FundBasketPreset): BasketEntry[] {
  return preset.items
    .map((it) => {
      const fund = FUND_MAP_BY_ID[it.fundId] || CN_FUND_CATALOG[0];
      return { fund, weight: it.weight };
    })
    .filter((e) => Boolean(e.fund));
}

const FACTOR_IDX: Record<AssetKey, number> = {
  cn_core: 0,
  cn_div: 1,
  us_tech: 2,
  cn_bond: 3,
  us_bond: 4,
  gold: 5,
  commodity: 6,
  cash: 7,
};

function buildBasketCov(entries: BasketEntry[]): number[][] {
  const n = entries.length;
  const cov: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    const fi = entries[i].fund;
    const idxI = FACTOR_IDX[fi.factorKey];
    for (let j = 0; j < n; j++) {
      const fj = entries[j].fund;
      const idxJ = FACTOR_IDX[fj.factorKey];
      const sysCov = fi.betaToFactor * fj.betaToFactor * COV_8X8[idxI][idxJ];
      const idio = i === j ? fi.idioVol * fi.idioVol : 0;
      cov[i][j] = sysCov + idio;
    }
  }
  return cov;
}

export function getFundAnnVol(fund: CnFundSpec): number {
  const idx = FACTOR_IDX[fund.factorKey];
  const fVol = PORTFOLIO_ASSETS[idx].annVol;
  return Math.sqrt(Math.pow(fund.betaToFactor * fVol, 2) + fund.idioVol * fund.idioVol);
}

export function normalizeBasketWeights(entries: BasketEntry[]): number[] {
  if (entries.length === 0) return [];
  const raw = entries.map((e) => Math.max(0, e.weight || 0));
  const sum = raw.reduce((a, b) => a + b, 0);
  if (sum <= 1e-6) return entries.map(() => 1 / entries.length);
  return raw.map((v) => v / sum);
}

export interface BasketAnalytics {
  weights: number[];
  expReturn: number;
  geomReturn: number;
  annVol: number;
  sharpe: number;
  divRatio: number;
  weightedFeePct: number;
  riskContribs: number[];
  regimeScores: { label: string; score: number }[];
  crisisResults: { id: string; label: string; drawdownPct: number }[];
}

export function analyzeBasket(entries: BasketEntry[]): BasketAnalytics {
  const n = entries.length;
  if (n === 0) {
    return {
      weights: [],
      expReturn: 0,
      geomReturn: 0,
      annVol: 0,
      sharpe: 0,
      divRatio: 1,
      weightedFeePct: 0,
      riskContribs: [],
      regimeScores: [],
      crisisResults: [],
    };
  }
  const w = normalizeBasketWeights(entries);
  const cov = buildBasketCov(entries);

  let expReturn = 0;
  let weightedVolSum = 0;
  let weightedFeePct = 0;
  for (let i = 0; i < n; i++) {
    const f = entries[i].fund;
    expReturn += w[i] * f.expReturn;
    weightedVolSum += w[i] * Math.sqrt(Math.max(cov[i][i], 1e-8));
    weightedFeePct += w[i] * f.annualFeePct;
  }

  const sigmaW = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += cov[i][j] * w[j];
    sigmaW[i] = s;
  }
  let variance = 0;
  for (let i = 0; i < n; i++) variance += w[i] * sigmaW[i];
  const annVol = Math.sqrt(Math.max(variance, 1e-8));
  const geomReturn = expReturn - 0.5 * variance;
  const sharpe = (expReturn - 0.022) / Math.max(annVol, 0.005);
  const divRatio = weightedVolSum / Math.max(annVol, 0.005);
  const riskContribs = w.map((wi, i) => (wi * sigmaW[i]) / Math.max(variance, 1e-8));

  const regimeKeys: { key: keyof AssetSpec['regimeScore']; label: string }[] = [
    { key: 'recovery', label: '复苏高增长' },
    { key: 'overheat', label: '过热通胀' },
    { key: 'stagflation', label: '滞胀双杀' },
    { key: 'deflation', label: '衰退通缩' },
    { key: 'crash', label: '流动性闪崩' },
    { key: 'lowRate', label: '低利率资产荒' },
  ];
  const regimeScores = regimeKeys.map((rk) => {
    let sc = 0;
    for (let i = 0; i < n; i++) {
      const f = entries[i].fund;
      const baseAsset = PORTFOLIO_ASSETS[FACTOR_IDX[f.factorKey]];
      const scaled = Math.max(-2, Math.min(2, baseAsset.regimeScore[rk.key] * Math.min(1.25, Math.max(0.65, f.betaToFactor))));
      sc += w[i] * scaled;
    }
    return { label: rk.label, score: Number(sc.toFixed(2)) };
  });

  const crisisDefs: { id: keyof AssetSpec['crisisDrawdowns']; label: string }[] = [
    { id: 'gfc2008', label: '2008 全球金融危机' },
    { id: 'cn2015', label: '2015 A股去杠杆股灾' },
    { id: 'trade2018', label: '2018 贸易战紧缩' },
    { id: 'covid2020', label: '2020 全球疫情熔断' },
    { id: 'infl2022', label: '2022 全球股债双杀' },
  ];
  const crisisResults = crisisDefs.map((cd) => {
    let dd = 0;
    for (let i = 0; i < n; i++) {
      const f = entries[i].fund;
      const baseAsset = PORTFOLIO_ASSETS[FACTOR_IDX[f.factorKey]];
      const baseDd = baseAsset.crisisDrawdowns[cd.id];
      const scaledDd = baseDd < 0 ? Math.max(-85, baseDd * Math.min(1.35, Math.max(0.4, f.betaToFactor))) : baseDd * Math.min(1.4, Math.max(0.4, f.betaToFactor));
      dd += w[i] * scaledDd;
    }
    return { id: cd.id, label: cd.label, drawdownPct: Number(dd.toFixed(1)) };
  });

  return {
    weights: w,
    expReturn,
    geomReturn,
    annVol,
    sharpe,
    divRatio,
    weightedFeePct,
    riskContribs,
    regimeScores,
    crisisResults,
  };
}

/** 通用 N 只任意国内基金「一键风险平价」迭代求解器 */
export function optimizeBasketRiskParity(entries: BasketEntry[]): BasketEntry[] {
  if (entries.length === 0) return [];
  if (entries.length === 1) return [{ ...entries[0], weight: 100 }];

  // 排除几乎零波动的纯现金货币类，其余风险资产均分风险预算
  let activePos = entries
    .map((e, i) => (e.fund.factorKey !== 'cash' && getFundAnnVol(e.fund) > 0.015 ? i : -1))
    .filter((i) => i >= 0);
  if (activePos.length < 2) {
    activePos = entries.map((_, i) => i);
  }

  const cov = buildBasketCov(entries);
  const m = activePos.length;
  let w = activePos.map((idx) => 1 / Math.max(Math.sqrt(cov[idx][idx]), 0.01));
  const sum0 = w.reduce((a, b) => a + b, 0);
  w = w.map((v) => v / sum0);

  for (let iter = 0; iter < 140; iter++) {
    const sw = new Array(m).fill(0);
    for (let a = 0; a < m; a++) {
      let s = 0;
      for (let b = 0; b < m; b++) s += cov[activePos[a]][activePos[b]] * w[b];
      sw[a] = s;
    }
    const portVar = w.reduce((acc, wi, a) => acc + wi * sw[a], 0);
    const targetRc = portVar / m;
    const nextW = w.map((wi, a) => {
      const rc = wi * sw[a];
      const ratio = targetRc / Math.max(rc, 1e-10);
      return wi * Math.pow(ratio, 0.35);
    });
    const ns = nextW.reduce((a, b) => a + b, 0);
    w = nextW.map((v) => v / ns);
  }

  const out = entries.map((e) => ({ ...e, weight: 0 }));
  let allocated = 0;
  activePos.forEach((idx, pos) => {
    const pct = pos === m - 1 ? Math.max(0, 100 - allocated) : Math.max(1, Math.round(w[pos] * 100));
    out[idx].weight = pct;
    allocated += pct;
  });
  return out;
}

function hashFundCode(code: string): number {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) {
    h ^= code.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1337;
}

/** 通用 N 只国内基金 10 年多宏观周期动态净值与再平衡红利模拟 */
export function simulateTenYearBasket(entries: BasketEntry[], mode: RebalanceMode): Backtest10YResult {
  const { labels, monthlyRets } = getTenYearMonthlyReturns();
  if (entries.length === 0) {
    return {
      labels: ['2015-12', ...labels],
      navSeries: [100, ...labels.map(() => 100)],
      ddSeries: [0, ...labels.map(() => 0)],
      cagr: 0,
      annVol: 0,
      sharpe: 0,
      maxDd: 0,
      calmar: 0,
      finalNav: 100,
      rebalCount: 0,
    };
  }

  const targetW = normalizeBasketWeights(entries);
  const n = entries.length;

  // 为每只细分基金预生成确定性特质波动序列（按代码哈希固定种子，0均值不扭曲预期收益）
  const idioPaths: number[][] = entries.map((e) => {
    const rand = mulberry32(hashFundCode(`${e.fund.id}_${e.fund.code}`));
    const mIdioVol = e.fund.idioVol / Math.sqrt(12);
    const raw = Array.from({ length: monthlyRets.length }, () => boxMuller(rand) * mIdioVol);
    const mean = raw.reduce((a, b) => a + b, 0) / raw.length;
    return raw.map((v) => v - mean);
  });

  // 为每只基金计算 120 个月真实映射收益率 = 预期月收益 + Beta * (底层因子月超额波动) + 独立特质波动 - 运作费率拖累
  const fundMonthlyRets: number[][] = entries.map((e, i) => {
    const f = e.fund;
    const fIdx = FACTOR_IDX[f.factorKey];
    const baseAsset = PORTFOLIO_ASSETS[fIdx];
    const baseMeanM = baseAsset.expReturn / 12;
    const fundMeanM = (f.expReturn - f.annualFeePct / 100) / 12;
    return monthlyRets.map((mRow, m) => {
      const factorShock = mRow[fIdx] - baseMeanM;
      const r = fundMeanM + f.betaToFactor * factorShock + idioPaths[i][m];
      return Math.max(-0.28, Math.min(0.32, r));
    });
  });

  let holdings = targetW.map((w) => w * 100);
  const navSeries: number[] = [100];
  const ddSeries: number[] = [0];
  const portMonthlyRets: number[] = [];
  let peak = 100;
  let rebalCount = 0;

  for (let m = 0; m < monthlyRets.length; m++) {
    const prevTotal = holdings.reduce((a, b) => a + b, 0);
    holdings = holdings.map((val, i) => val * (1 + fundMonthlyRets[i][m]));
    let curTotal = holdings.reduce((a, b) => a + b, 0);

    let needRebal = false;
    if (mode === 'annual' && (m + 1) % 12 === 0) {
      needRebal = true;
    } else if (mode === 'semiannual' && (m + 1) % 6 === 0) {
      needRebal = true;
    } else if (mode === 'threshold5') {
      const maxDrift = holdings.reduce((mx, val, i) => Math.max(mx, Math.abs(val / curTotal - targetW[i])), 0);
      if (maxDrift >= 0.05) needRebal = true;
    }

    if (needRebal && n > 1) {
      const turn = holdings.reduce((acc, val, i) => acc + Math.abs(val / curTotal - targetW[i]), 0);
      curTotal *= 1 - turn * 0.0004;
      holdings = targetW.map((w) => w * curTotal);
      rebalCount++;
    }

    portMonthlyRets.push(curTotal / prevTotal - 1);
    navSeries.push(Number(curTotal.toFixed(2)));
    if (curTotal > peak) peak = curTotal;
    ddSeries.push(Number(((curTotal / peak - 1) * 100).toFixed(2)));
  }

  const finalNav = navSeries[navSeries.length - 1];
  const cagr = Math.pow(Math.max(finalNav, 1) / 100, 1 / 10) - 1;
  const meanM = portMonthlyRets.reduce((a, b) => a + b, 0) / portMonthlyRets.length;
  const varM =
    portMonthlyRets.reduce((a, b) => a + (b - meanM) ** 2, 0) / Math.max(portMonthlyRets.length - 1, 1);
  const annVol = Math.sqrt(varM * 12);
  const sharpe = (cagr - 0.022) / Math.max(annVol, 0.005);
  const maxDd = Math.min(...ddSeries) / 100;
  const calmar = maxDd < -1e-4 ? cagr / Math.abs(maxDd) : 0;

  return {
    labels: ['2015-12', ...labels],
    navSeries,
    ddSeries,
    cagr,
    annVol,
    sharpe,
    maxDd,
    calmar,
    finalNav,
    rebalCount,
  };
}
