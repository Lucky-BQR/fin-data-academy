/**
 * 金融数据实验室核心数学引擎 v3.0
 * 新增：
 * - 自定义多腿期权自由拼装引擎 (CustomOptionLeg + evaluateCustomLegs)
 * - IV Crush / 升波 瞬变对比曲线计算 (ivShockPct)
 * - 跨资产相关性组合波动率、夏普与复利波动损耗 (Variance Drain) 引擎
 */

function normPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function normCDF(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * ax);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-ax * ax);
  return 0.5 * (1 + sign * erf);
}

export interface BsmResult {
  price: number;
  intrinsic: number;
  timeValue: number;
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
  rho: number;
}

export function calcBSM(
  type: 'call' | 'put',
  S: number,
  K: number,
  TDays: number,
  sigma: number,
  r = 0.02
): BsmResult {
  const intrinsic = type === 'call' ? Math.max(S - K, 0) : Math.max(K - S, 0);
  const T = Math.max(TDays, 0) / 365;
  const vol = Math.max(sigma, 0.005);

  if (T <= 1e-6) {
    return {
      price: intrinsic,
      intrinsic,
      timeValue: 0,
      delta: type === 'call' ? (S > K ? 1 : 0) : S < K ? -1 : 0,
      gamma: 0,
      theta: 0,
      vega: 0,
      rho: 0,
    };
  }

  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * vol * vol) * T) / (vol * sqrtT);
  const d2 = d1 - vol * sqrtT;
  const nd1 = normPDF(d1);
  const discountK = K * Math.exp(-r * T);

  let price: number;
  let delta: number;
  let thetaAnnual: number;
  let rhoAnnual: number;

  if (type === 'call') {
    price = S * normCDF(d1) - discountK * normCDF(d2);
    delta = normCDF(d1);
    thetaAnnual = -(S * nd1 * vol) / (2 * sqrtT) - r * discountK * normCDF(d2);
    rhoAnnual = discountK * T * normCDF(d2);
  } else {
    price = discountK * normCDF(-d2) - S * normCDF(-d1);
    delta = normCDF(d1) - 1;
    thetaAnnual = -(S * nd1 * vol) / (2 * sqrtT) + r * discountK * normCDF(-d2);
    rhoAnnual = -discountK * T * normCDF(-d2);
  }

  const gamma = nd1 / (S * vol * sqrtT);
  const vega = (S * nd1 * sqrtT) / 100;
  const theta = thetaAnnual / 365;
  const rho = rhoAnnual / 100;

  return {
    price: Math.max(price, 0),
    intrinsic,
    timeValue: Math.max(price - intrinsic, 0),
    delta,
    gamma,
    theta,
    vega,
    rho,
  };
}

export type StrategyId =
  | 'long_call'
  | 'long_put'
  | 'short_put'
  | 'covered_call'
  | 'protective_put'
  | 'bull_call_spread'
  | 'long_straddle'
  | 'iron_condor'
  | 'custom';

export interface StrategyMeta {
  id: StrategyId;
  name: string;
  enName: string;
  tag: string;
  desc: string;
}

export const OPTION_STRATEGIES: StrategyMeta[] = [
  { id: 'long_call', name: '买入认购 (Long Call)', enName: 'Long Call', tag: '看涨突破 · 亏损封顶', desc: '支付权利金博取无限上行收益，正Gamma/正Vega/负Theta。' },
  { id: 'long_put', name: '买入认沽 (Long Put)', enName: 'Long Put', tag: '看跌做空 · 暴跌暴利', desc: '方向下跌与恐慌升波(IV飙升)双重增益。' },
  { id: 'short_put', name: '现金担保卖沽 (Short Put)', enName: 'Cash-Secured Put', tag: '巴菲特神技 · 折价接货', desc: '看不跌赚时间价值(正Theta)，跌破行权价折价接货。' },
  { id: 'covered_call', name: '备兑开仓 (Covered Call)', enName: 'Covered Call', tag: '持股收租 · 新手首选', desc: '持有1份现货 + 卖出上方虚值Call，震荡慢牛增厚现金流。' },
  { id: 'protective_put', name: '保护性认沽 (Protective Put)', enName: 'Protective Put', tag: '持股买车险 · 锁死回撤', desc: '持有现货 + 买下方Put，封死最大回撤并保留上行空间。' },
  { id: 'bull_call_spread', name: '牛市认购价差', enName: 'Bull Call Spread', tag: '温和看涨 · 降本抗降波', desc: '买低行权价Call + 卖高行权价Call，削减权利金与时间磨损。' },
  { id: 'long_straddle', name: '买入跨式 (Long Straddle)', enName: 'Long Straddle', tag: '双买赌变盘 · 做多波动率', desc: '同执行价买Call+买Put，大涨或大跌突破双份保费即大赚。' },
  { id: 'iron_condor', name: '铁鹰策略 (Iron Condor)', enName: 'Iron Condor', tag: '箱体收租 · 封顶安全卖方', desc: '卖窄宽跨 + 外侧买保护翅膀，到期落在箱体内稳收租金。' },
  { id: 'custom', name: '自由多腿策略拼装台', enName: 'Custom Multi-Leg', tag: 'v3.0 自定义任意腿数', desc: '自由组合现货、Call/Put、买/卖方向、任意行权价与手数！' },
];

export interface CustomOptionLeg {
  id: string;
  kind: 'call' | 'put' | 'stock';
  side: 'buy' | 'sell';
  strike: number;
  qty: number;
}

export interface StrategyEvaluation {
  xPrices: number[];
  expiryPnl: number[];
  nowPnl: number[];
  shockedPnl: number[]; // IV 瞬变(如财报后 IV Crush -15%)后的当期盈亏曲线！
  entryCost: number;
  greeks: { delta: number; gamma: number; theta: number; vega: number };
  breakevenText: string;
}

/** 把 8 套标准预设映射为统一的多腿列表，便于同套 BSM + IV Shock 引擎精确计算 */
export function buildPresetLegs(
  strategy: Exclude<StrategyId, 'custom'>,
  spotNow: number,
  strikeK: number,
  spreadWidthPct: number
): CustomOptionLeg[] {
  const w = Math.max(strikeK * (spreadWidthPct / 100), 0.1);
  const kLow = Number((strikeK - w).toFixed(3));
  const kHigh = Number((strikeK + w).toFixed(3));
  const kFarLow = Number((strikeK - 2 * w).toFixed(3));
  const kFarHigh = Number((strikeK + 2 * w).toFixed(3));

  switch (strategy) {
    case 'long_call':
      return [{ id: '1', kind: 'call', side: 'buy', strike: strikeK, qty: 1 }];
    case 'long_put':
      return [{ id: '1', kind: 'put', side: 'buy', strike: strikeK, qty: 1 }];
    case 'short_put':
      return [{ id: '1', kind: 'put', side: 'sell', strike: strikeK, qty: 1 }];
    case 'covered_call':
      return [
        { id: '1', kind: 'stock', side: 'buy', strike: spotNow, qty: 1 },
        { id: '2', kind: 'call', side: 'sell', strike: kHigh, qty: 1 },
      ];
    case 'protective_put':
      return [
        { id: '1', kind: 'stock', side: 'buy', strike: spotNow, qty: 1 },
        { id: '2', kind: 'put', side: 'buy', strike: kLow, qty: 1 },
      ];
    case 'bull_call_spread':
      return [
        { id: '1', kind: 'call', side: 'buy', strike: strikeK, qty: 1 },
        { id: '2', kind: 'call', side: 'sell', strike: kHigh, qty: 1 },
      ];
    case 'long_straddle':
      return [
        { id: '1', kind: 'call', side: 'buy', strike: strikeK, qty: 1 },
        { id: '2', kind: 'put', side: 'buy', strike: strikeK, qty: 1 },
      ];
    case 'iron_condor':
      return [
        { id: '1', kind: 'put', side: 'buy', strike: kFarLow, qty: 1 },
        { id: '2', kind: 'put', side: 'sell', strike: kLow, qty: 1 },
        { id: '3', kind: 'call', side: 'sell', strike: kHigh, qty: 1 },
        { id: '4', kind: 'call', side: 'buy', strike: kFarHigh, qty: 1 },
      ];
  }
}

export function evaluateLegsStrategy(
  legs: CustomOptionLeg[],
  spotNow: number,
  daysLeft: number,
  ivPct: number,
  ivShockPct = 0, // 如 -12 表示 IV 瞬间坍塌 12个百分点
  rate = 0.02
): StrategyEvaluation {
  const sigma0 = Math.max(ivPct, 2) / 100;
  const sigmaShocked = Math.max(ivPct + ivShockPct, 2) / 100;

  // 计算每条腿建仓瞬间成本与当前 Greeks
  let entryOptionCost = 0;
  const g = { delta: 0, gamma: 0, theta: 0, vega: 0 };

  const legEntries = legs.map((leg) => {
    const sign = leg.side === 'buy' ? 1 : -1;
    if (leg.kind === 'stock') {
      g.delta += sign * leg.qty;
      return { leg, sign, entryPrice: spotNow };
    }
    const res = calcBSM(leg.kind, spotNow, leg.strike, daysLeft, sigma0, rate);
    entryOptionCost += sign * leg.qty * res.price;
    g.delta += sign * leg.qty * res.delta;
    g.gamma += sign * leg.qty * res.gamma;
    g.theta += sign * leg.qty * res.theta;
    g.vega += sign * leg.qty * res.vega;
    return { leg, sign, entryPrice: res.price };
  });

  const pnlAt = (S: number, d: number, vol: number): number => {
    let total = 0;
    for (const { leg, sign, entryPrice } of legEntries) {
      if (leg.kind === 'stock') {
        total += sign * leg.qty * (S - spotNow);
      } else {
        const cur = calcBSM(leg.kind, S, leg.strike, d, vol, rate).price;
        total += sign * leg.qty * (cur - entryPrice);
      }
    }
    return total;
  };

  const minS = spotNow * 0.72;
  const maxS = spotNow * 1.28;
  const steps = 72;
  const xPrices: number[] = [];
  const expiryPnl: number[] = [];
  const nowPnl: number[] = [];
  const shockedPnl: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const s = minS + ((maxS - minS) * i) / steps;
    xPrices.push(Number(s.toFixed(3)));
    expiryPnl.push(Number(pnlAt(s, 0, sigma0).toFixed(4)));
    nowPnl.push(Number(pnlAt(s, daysLeft, sigma0).toFixed(4)));
    shockedPnl.push(Number(pnlAt(s, daysLeft, sigmaShocked).toFixed(4)));
  }

  // 自动寻找所有到期盈亏过零平衡点
  const bes: string[] = [];
  for (let i = 1; i < expiryPnl.length; i++) {
    const y0 = expiryPnl[i - 1];
    const y1 = expiryPnl[i];
    if ((y0 <= 0 && y1 > 0) || (y0 >= 0 && y1 < 0)) {
      const ratio = Math.abs(y0) / (Math.abs(y0) + Math.abs(y1));
      const xBe = xPrices[i - 1] + ratio * (xPrices[i] - xPrices[i - 1]);
      bes.push(xBe.toFixed(2));
    }
  }

  const breakevenText =
    bes.length > 0
      ? `到期盈亏平衡点 ≈ ${bes.join(' , ')} 元 | 当前IV冲击(${ivShockPct >= 0 ? '+' : ''}${ivShockPct}%) 现货处盈亏: ${pnlAt(spotNow, daysLeft, sigmaShocked) >= 0 ? '+' : ''}${pnlAt(spotNow, daysLeft, sigmaShocked).toFixed(4)}`
      : `当前区间内无穿零点 | 现货处IV瞬变盈亏: ${pnlAt(spotNow, daysLeft, sigmaShocked).toFixed(4)}`;

  return {
    xPrices,
    expiryPnl,
    nowPnl,
    shockedPnl,
    entryCost: entryOptionCost,
    greeks: g,
    breakevenText,
  };
}

// ==================== 跨资产经典相关性矩阵与波动率/夏普模拟器数据 ====================
export interface AssetProfile {
  id: string;
  name: string;
  code: string;
  expReturn: number; // 教学参考长期预期年化收益率 (%)
  annualVol: number; // 教学参考历史年化波动率 (%)
}

export const CROSS_ASSET_PROFILES: AssetProfile[] = [
  { id: 'hs300', name: '沪深300', code: '510300', expReturn: 7.5, annualVol: 21.0 },
  { id: 'div_low', name: '红利低波', code: '512890', expReturn: 8.5, annualVol: 14.5 },
  { id: 'star50', name: '科创50', code: '588000', expReturn: 9.0, annualVol: 32.0 },
  { id: 'hstech', name: '恒生科技', code: '513180', expReturn: 8.8, annualVol: 34.0 },
  { id: 'spx', name: '标普500', code: '513500', expReturn: 9.2, annualVol: 16.5 },
  { id: 'bond30', name: '30年国债', code: '511090', expReturn: 4.0, annualVol: 8.2 },
  { id: 'gold', name: '现货黄金', code: '518880', expReturn: 6.8, annualVol: 13.8 },
  { id: 'soymeal', name: '豆粕商品', code: '159985', expReturn: 4.5, annualVol: 15.5 },
];

// 8x8 对称经典相关性参考矩阵（基于近 5-10 年跨周期典型统计特征）
export const CROSS_ASSET_CORR: number[][] = [
  // hs300  div   star   hstech  spx   bond30 gold   soymeal
  [1.00, 0.72, 0.68, 0.64, 0.28, -0.32, 0.05, -0.08], // 沪深300
  [0.72, 1.00, 0.34, 0.38, 0.16, -0.10, 0.12, 0.02],  // 红利低波
  [0.68, 0.34, 1.00, 0.58, 0.25, -0.28, 0.02, -0.10], // 科创50
  [0.64, 0.38, 0.58, 1.00, 0.36, -0.22, 0.14, -0.06], // 恒生科技
  [0.28, 0.16, 0.25, 0.36, 1.00, -0.18, 0.12, 0.08],  // 标普500
  [-0.32, -0.10, -0.28, -0.22, -0.18, 1.00, 0.24, 0.04], // 30年国债
  [0.05, 0.12, 0.02, 0.14, 0.12, 0.24, 1.00, 0.18],   // 现货黄金
  [-0.08, 0.02, -0.10, -0.06, 0.08, 0.04, 0.18, 1.00], // 豆粕商品
];

export function evaluatePortfolioRisk(weightsPct: number[], rf = 2.0) {
  const sumW = weightsPct.reduce((a, b) => a + b, 0);
  const w = weightsPct.map((x) => (sumW > 0 ? x / sumW : 0));

  let expRet = 0;
  let weightedAvgVol = 0;
  for (let i = 0; i < w.length; i++) {
    expRet += w[i] * CROSS_ASSET_PROFILES[i].expReturn;
    weightedAvgVol += w[i] * CROSS_ASSET_PROFILES[i].annualVol;
  }

  let variance = 0;
  for (let i = 0; i < w.length; i++) {
    for (let j = 0; j < w.length; j++) {
      const vi = CROSS_ASSET_PROFILES[i].annualVol / 100;
      const vj = CROSS_ASSET_PROFILES[j].annualVol / 100;
      variance += w[i] * w[j] * vi * vj * CROSS_ASSET_CORR[i][j];
    }
  }

  const portVol = Math.sqrt(Math.max(variance, 0)) * 100;
  const diversificationBenefit = Math.max(weightedAvgVol - portVol, 0);
  const varianceDrain = ((portVol / 100) ** 2 / 2) * 100; // 复利波动损耗 σ²/2
  const approxCagr = expRet - varianceDrain;
  const sharpe = portVol > 0 ? (expRet - rf) / portVol : 0;

  return {
    expRet,
    portVol,
    weightedAvgVol,
    diversificationBenefit,
    varianceDrain,
    approxCagr,
    sharpe,
  };
}
