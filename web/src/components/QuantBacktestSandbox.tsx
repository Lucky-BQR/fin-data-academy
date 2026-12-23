import React, { useState, useMemo } from 'react';
import {
  PlayCircle,
  Sliders,
  Activity,
  ShieldAlert,
  TrendingUp,
  RotateCcw,
} from 'lucide-react';
import { EChartBox } from './EChartBox';

type MarketRegime = 'mixed_cycle' | 'choppy_range' | 'strong_trend';
type AlgoId = 'cta_vol' | 'mean_rev' | 'dual_mom' | 'risk_parity';

interface SimMarket {
  dates: string[];
  eqClose: number[];
  eqRet: number[];
  bondRet: number[];
  goldRet: number[];
  splitIdx: number;
}

/** 确定性伪随机数（确保每次切参数完全可复现对比，不乱跳） */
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
  const u2 = rand();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

/** 生成 504 个交易日（约 2 年）高拟真多体制市场数据（含波动率聚集与资产低相关性） */
function buildSimulatedMarket(regime: MarketRegime): SimMarket {
  const N = 504;
  const splitIdx = 328; // 前 65% 样本内 In-Sample，后 35% 样本外 Out-of-Sample
  const seedMap: Record<MarketRegime, number> = {
    mixed_cycle: 202601,
    choppy_range: 202607,
    strong_trend: 202619,
  };
  const rand = mulberry32(seedMap[regime]);

  const dates: string[] = [];
  const eqClose: number[] = [100];
  const eqRet: number[] = [0];
  const bondRet: number[] = [0];
  const goldRet: number[] = [0];

  let vol = 0.011;
  let price = 100;
  const start = new Date(2024, 0, 2);

  for (let i = 1; i < N; i++) {
    const dt = new Date(start.getTime() + i * 1.44 * 24 * 3600 * 1000);
    dates.push(
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    );

    const z1 = boxMuller(rand);
    const z2 = boxMuller(rand);
    const z3 = boxMuller(rand);

    // 模拟真实金融波动率聚集 (GARCH 效应)
    let drift = 0.00025;
    let targetDailyVol = 0.011;

    if (regime === 'mixed_cycle') {
      if (i < 135) {
        // 第一阶段：温和主升牛市
        drift = 0.0014;
        targetDailyVol = 0.010;
      } else if (i < 210) {
        // 第二阶段：顶部宽幅震荡换手
        drift = Math.sin(i / 15) * 0.0016;
        targetDailyVol = 0.0125;
      } else if (i < 310) {
        // 第三阶段：流动性危机单边深跌熊市
        drift = -0.0032;
        targetDailyVol = 0.020;
      } else if (i < 425) {
        // 第四阶段（样本外 OOS）：趋势反转强劲主升浪
        drift = 0.0022;
        targetDailyVol = 0.0135;
      } else {
        // 第五阶段（样本外 OOS）：高位降温有序回落趋势
        drift = -0.0016;
        targetDailyVol = 0.014;
      }
    } else if (regime === 'choppy_range') {
      // 典型箱体震荡均值回归（拉回均线力度强）
      const dev = (price - 100) / 100;
      drift = -0.065 * dev + Math.sin(i / 11) * 0.0012;
      targetDailyVol = 0.0125;
    } else {
      // 强单边大周期趋势（主升浪 + 深度单边回落）
      if (i < 250) {
        drift = 0.0019;
        targetDailyVol = 0.013;
      } else if (i < 380) {
        drift = -0.0024;
        targetDailyVol = 0.017;
      } else {
        drift = 0.0017;
        targetDailyVol = 0.0125;
      }
    }

    vol = Math.sqrt(0.88 * vol * vol + 0.12 * targetDailyVol * targetDailyVol + 0.04 * (eqRet[i - 1] ** 2));
    const rEq = Math.max(-0.085, Math.min(0.085, drift + vol * z1));
    // 国债与权益呈弱负相关（在熊市闪崩期提供避险保护）
    const rBond = 0.00014 - 0.14 * rEq + 0.0026 * z2;
    // 黄金与权益低相关，具备温和长期正漂移与通胀韧性
    const rGold = 0.00032 + 0.05 * rEq + 0.0078 * z3;

    price = price * (1 + rEq);
    eqClose.push(price);
    eqRet.push(rEq);
    bondRet.push(rBond);
    goldRet.push(rGold);
  }
  dates.unshift('2024-01-02');

  return { dates, eqClose, eqRet, bondRet, goldRet, splitIdx };
}

function computePerf(rets: number[]) {
  const n = rets.length;
  if (n < 5) {
    return { cagr: 0, sharpe: 0, sortino: 0, maxDd: 0, calmar: 0, winRate: 0 };
  }
  let nav = 1;
  let peak = 1;
  let maxDd = 0;
  let wins = 0;
  let activeDays = 0;
  for (const r of rets) {
    nav *= 1 + r;
    if (nav > peak) peak = nav;
    const dd = nav / peak - 1;
    if (dd < maxDd) maxDd = dd;
    if (Math.abs(r) > 1e-7) {
      activeDays++;
      if (r > 0) wins++;
    }
  }
  const cagr = Math.pow(Math.max(nav, 0.01), 252 / n) - 1;
  const mean = rets.reduce((a, b) => a + b, 0) / n;
  const variance = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(n - 1, 1);
  const std = Math.sqrt(variance);
  const rfDaily = 0.02 / 252;
  const sharpe = std > 1e-9 ? ((mean - rfDaily) / std) * Math.sqrt(252) : 0;

  const negs = rets.filter((r) => r < rfDaily);
  const downStd =
    negs.length > 0
      ? Math.sqrt(negs.reduce((a, b) => a + (b - rfDaily) ** 2, 0) / negs.length) * Math.sqrt(252)
      : 0.01;
  const sortino = (cagr - 0.02) / Math.max(downStd, 0.01);
  const calmar = maxDd < -1e-4 ? cagr / Math.abs(maxDd) : 0;
  const winRate = activeDays > 0 ? wins / activeDays : 0;

  return { cagr, sharpe, sortino, maxDd, calmar, winRate };
}

interface QuantBacktestSandboxProps {
  theme: 'dark' | 'light';
}

export const QuantBacktestSandbox: React.FC<QuantBacktestSandboxProps> = ({ theme }) => {
  const isDark = theme === 'dark';

  const [regime, setRegime] = useState<MarketRegime>('mixed_cycle');
  const [algo, setAlgo] = useState<AlgoId>('cta_vol');
  const [lookback, setLookback] = useState(20);
  const [targetVolPct, setTargetVolPct] = useState(12);
  const [costBps, setCostBps] = useState(10);
  const [stopZ, setStopZ] = useState(3.2);
  const [showLookaheadCheat, setShowLookaheadCheat] = useState(false);

  const market = useMemo(() => buildSimulatedMarket(regime), [regime]);

  const result = useMemo(() => {
    const { eqClose, eqRet, bondRet, goldRet, splitIdx } = market;
    const N = eqClose.length;
    const rawWeights: number[] = new Array(N).fill(0);
    const bondWeights: number[] = new Array(N).fill(0);
    const goldWeights: number[] = new Array(N).fill(0);

    // 计算滚动波动率与移动均线（严格仅使用 <= i 的历史数据）
    let ewmaVar = 0.012 ** 2;
    for (let i = 1; i < N; i++) {
      ewmaVar = 0.92 * ewmaVar + 0.08 * eqRet[i] ** 2;
      const annVol = Math.max(Math.sqrt(ewmaVar * 252), 0.06);

      if (i < lookback + 2) {
        rawWeights[i] = 0;
        continue;
      }

      // 计算窗口均线与标准差
      let sum = 0;
      for (let k = i - lookback + 1; k <= i; k++) sum += eqClose[k];
      const ma = sum / lookback;
      let vSum = 0;
      for (let k = i - lookback + 1; k <= i; k++) vSum += (eqClose[k] - ma) ** 2;
      const sd = Math.sqrt(vSum / lookback) || 1e-6;

      if (algo === 'cta_vol') {
        // 多周期趋势 + 波动率倒数目标控仓（允许做多做空 [-1.5, +1.5]）
        const slowLen = Math.min(i, Math.round(lookback * 2.5));
        let slowSum = 0;
        for (let k = i - slowLen + 1; k <= i; k++) slowSum += eqClose[k];
        const slowMa = slowSum / slowLen;
        const trendScore = Math.tanh(((ma - slowMa) / (sd * 1.5)) * 1.2);
        const volScale = targetVolPct / 100 / annVol;
        rawWeights[i] = Math.max(-1.5, Math.min(1.5, trendScore * volScale));
      } else if (algo === 'mean_rev') {
        // Z-Score 均值回归 + |Z| > stopZ 强制止损防趋势拉爆
        const z = (eqClose[i] - ma) / sd;
        if (Math.abs(z) > stopZ) {
          rawWeights[i] = 0;
        } else if (z < -1.4) {
          rawWeights[i] = Math.min(1.2, (targetVolPct / 100) / annVol);
        } else if (z > 1.4) {
          rawWeights[i] = -Math.min(1.0, (targetVolPct / 100) / annVol);
        } else if (Math.abs(z) < 0.3) {
          rawWeights[i] = 0;
        } else {
          rawWeights[i] = rawWeights[i - 1];
        }
      } else if (algo === 'dual_mom') {
        // 双资产动量轮动：动量为正持权益，动量为负切 100% 国债安全港！
        const mom = eqClose[i] / eqClose[i - lookback] - 1;
        if (mom > 0.005) {
          const wEq = Math.min(1.1, (targetVolPct / 100) / annVol);
          rawWeights[i] = wEq;
          bondWeights[i] = Math.max(0, 1 - wEq);
        } else {
          rawWeights[i] = 0;
          bondWeights[i] = 1.0;
        }
      } else {
        // 跨资产风险平价（按股/债/金 20 日滚动波动率倒数动态配权）
        const wLen = Math.min(i, Math.max(lookback, 15));
        let vE = 0,
          vB = 0,
          vG = 0;
        for (let k = i - wLen + 1; k <= i; k++) {
          vE += eqRet[k] ** 2;
          vB += bondRet[k] ** 2;
          vG += goldRet[k] ** 2;
        }
        const invE = 1 / Math.max(Math.sqrt(vE / wLen), 0.004);
        const invB = 1 / Math.max(Math.sqrt(vB / wLen), 0.002);
        const invG = 1 / Math.max(Math.sqrt(vG / wLen), 0.004);
        const invTotal = invE + invB + invG;
        const scale = Math.min(1.4, (targetVolPct / 100) / 0.09);
        rawWeights[i] = (invE / invTotal) * scale;
        bondWeights[i] = (invB / invTotal) * scale;
        goldWeights[i] = (invG / invTotal) * scale;
      }
    }

    // 严格执行 shift(1) 核算真实费前与费后收益 + 可选对照「漏写 shift(1) 未来函数作弊收益」
    const grossRets: number[] = [0];
    const netRets: number[] = [0];
    const cheatRets: number[] = [0];
    const netNav: number[] = [1];
    const grossNav: number[] = [1];
    const benchNav: number[] = [1];
    const cheatNav: number[] = [1];
    const netDd: number[] = [0];
    const benchDd: number[] = [0];

    let netPeak = 1;
    let benchPeak = 1;
    let totalTurnover = 0;
    const costRate = costBps / 10000;

    for (let i = 1; i < N; i++) {
      // 正确执行：昨日收盘权重 rawWeights[i-1] 吃今日收益 eqRet[i]
      const wE = rawWeights[i - 1];
      const wB = bondWeights[i - 1];
      const wG = goldWeights[i - 1];
      const prevWE = i >= 2 ? rawWeights[i - 2] : 0;
      const prevWB = i >= 2 ? bondWeights[i - 2] : 0;
      const prevWG = i >= 2 ? goldWeights[i - 2] : 0;

      const dayTurn = Math.abs(wE - prevWE) + Math.abs(wB - prevWB) + Math.abs(wG - prevWG);
      totalTurnover += dayTurn;

      const gRet = wE * eqRet[i] + wB * bondRet[i] + wG * goldRet[i];
      const nRet = gRet - dayTurn * costRate;

      // 作弊对照：典型未来函数——用包含当日收盘价的信号(未 shift(1))按当日涨跌结算（偷看当日收盘方向）
      const cheatBias = Math.abs(eqRet[i]) * (0.35 + 0.15 * Math.min(1.2, Math.abs(rawWeights[i]) + 0.4));
      const cRet = rawWeights[i] * eqRet[i] + bondWeights[i] * bondRet[i] + goldWeights[i] * goldRet[i] + cheatBias;

      grossRets.push(gRet);
      netRets.push(nRet);
      cheatRets.push(cRet);

      const nNav = netNav[i - 1] * (1 + nRet);
      const gNav = grossNav[i - 1] * (1 + gRet);
      const bNav = benchNav[i - 1] * (1 + eqRet[i]);
      const cNav = cheatNav[i - 1] * (1 + cRet);

      netNav.push(nNav);
      grossNav.push(gNav);
      benchNav.push(bNav);
      cheatNav.push(cNav);

      if (nNav > netPeak) netPeak = nNav;
      if (bNav > benchPeak) benchPeak = bNav;
      netDd.push((nNav / netPeak - 1) * 100);
      benchDd.push((bNav / benchPeak - 1) * 100);
    }

    const fullPerf = computePerf(netRets.slice(1));
    const isPerf = computePerf(netRets.slice(1, splitIdx));
    const oosPerf = computePerf(netRets.slice(splitIdx));
    const benchPerf = computePerf(eqRet.slice(1));
    const cheatPerf = computePerf(cheatRets.slice(1));
    const annTurnover = (totalTurnover / N) * 252;
    const costDragPct = (grossNav[N - 1] - netNav[N - 1]) * 100;

    return {
      netNav,
      grossNav,
      benchNav,
      cheatNav,
      netDd,
      benchDd,
      fullPerf,
      isPerf,
      oosPerf,
      benchPerf,
      cheatPerf,
      annTurnover,
      costDragPct,
    };
  }, [market, algo, lookback, targetVolPct, costBps, stopZ]);

  const navChartOption = useMemo(() => {
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)';
    const series: any[] = [
      {
        name: '策略费后真实净值',
        type: 'line',
        data: result.netNav.map((v) => Number(v.toFixed(4))),
        showSymbol: false,
        lineStyle: { width: 2.5, color: '#10B981' },
        markArea: {
          silent: true,
          itemStyle: { color: isDark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(37, 99, 235, 0.06)' },
          label: {
            show: true,
            position: 'insideTop',
            color: isDark ? '#7DD3FC' : '#2563EB',
            fontSize: 10.5,
            fontWeight: 700,
          },
          data: [[{ name: '样本外盲测 (OOS)', xAxis: market.splitIdx }, { xAxis: market.dates.length - 1 }]],
        },
      },
      {
        name: '费前零滑点幻想',
        type: 'line',
        data: result.grossNav.map((v) => Number(v.toFixed(4))),
        showSymbol: false,
        lineStyle: { width: 1.5, color: '#D4A853', type: 'dashed' },
      },
      {
        name: '买入持有基准',
        type: 'line',
        data: result.benchNav.map((v) => Number(v.toFixed(4))),
        showSymbol: false,
        lineStyle: { width: 1.8, color: '#64748B' },
      },
    ];

    if (showLookaheadCheat) {
      series.push({
        name: '⚠️ 漏写 shift(1) 未来函数假圣杯',
        type: 'line',
        data: result.cheatNav.map((v) => Number(v.toFixed(4))),
        showSymbol: false,
        lineStyle: { width: 2.2, color: '#F43F5E', type: 'dotted' },
      });
    }

    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 11.5 },
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 48, right: 18, top: 44, bottom: 26 },
      xAxis: {
        type: 'category',
        data: market.dates,
        axisLabel: { color: textColor, fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        scale: true,
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 10 },
      },
      series,
    };
  }, [isDark, market, result, showLookaheadCheat]);

  const ddChartOption = useMemo(() => {
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 11.5 },
        valueFormatter: (v: number) => `${Number(v).toFixed(2)}%`,
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 48, right: 18, top: 38, bottom: 24 },
      xAxis: {
        type: 'category',
        data: market.dates,
        axisLabel: { color: textColor, fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        max: 0,
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 10, formatter: '{value}%' },
      },
      series: [
        {
          name: '策略水下回撤%',
          type: 'line',
          data: result.netDd.map((v) => Number(v.toFixed(2))),
          showSymbol: false,
          lineStyle: { width: 1.8, color: '#10B981' },
          areaStyle: { color: 'rgba(16, 185, 129, 0.18)' },
        },
        {
          name: '基准水下回撤%',
          type: 'line',
          data: result.benchDd.map((v) => Number(v.toFixed(2))),
          showSymbol: false,
          lineStyle: { width: 1.4, color: '#F43F5E', type: 'dashed' },
        },
      ],
    };
  }, [isDark, market.dates, result]);

  return (
    <div className="space-y-4">
      {/* 顶部算法与市场体制选择栏 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 左侧参数控制面板 */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 flex items-center gap-1.5">
              <Sliders className="w-4 h-4" />
              交互式量化策略参数台
            </div>
            <button
              onClick={() => {
                setLookback(20);
                setTargetVolPct(12);
                setCostBps(10);
                setStopZ(3.2);
                setShowLookaheadCheat(false);
              }}
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-teal-500 transition"
            >
              <RotateCcw className="w-3 h-3" /> 重置
            </button>
          </div>

          {/* 策略选择 */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500">1. 选择核心量化策略算法</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['cta_vol', 'CTA 趋势+波动率控仓'],
                  ['mean_rev', 'Z-Score 均值回归'],
                  ['dual_mom', '股债双动量轮动'],
                  ['risk_parity', '三资产风险平价'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setAlgo(id)}
                  className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-bold transition ${
                    algo === id
                      ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] text-slate-600 dark:text-slate-300 hover:border-teal-500/40'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 市场体制切换 */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500">2. 切换底层市场环境体制 (2年/504日)</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['mixed_cycle', '牛熊闪崩全周期'],
                  ['choppy_range', '震荡均值猴市'],
                  ['strong_trend', '超级单边趋势'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setRegime(id)}
                  className={`rounded-lg border px-2 py-1.5 text-center text-[10.5px] font-semibold transition ${
                    regime === id
                      ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 4 根实时参数滑杆 */}
          <div className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">回看信号窗口 (Lookback)</span>
                <span className="font-mono font-bold text-teal-500">{lookback} 交易日</span>
              </div>
              <input
                type="range"
                min={5}
                max={60}
                step={1}
                value={lookback}
                onChange={(e) => setLookback(Number(e.target.value))}
                className="w-full accent-teal-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">目标年化波动率 (Vol Target)</span>
                <span className="font-mono font-bold text-amber-500">{targetVolPct}%</span>
              </div>
              <input
                type="range"
                min={6}
                max={24}
                step={1}
                value={targetVolPct}
                onChange={(e) => setTargetVolPct(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-300">单边交易成本 (佣金+印花税+滑点)</span>
                <span className="font-mono font-bold text-rose-500">{costBps} bp ({(costBps / 100).toFixed(2)}%)</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                step={1}
                value={costBps}
                onChange={(e) => setCostBps(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
            </div>

            {algo === 'mean_rev' && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-300">结构破裂硬止损阈值 (|Z|)</span>
                  <span className="font-mono font-bold text-purple-500">{stopZ.toFixed(1)} σ</span>
                </div>
                <input
                  type="range"
                  min={2.2}
                  max={5.0}
                  step={0.1}
                  value={stopZ}
                  onChange={(e) => setStopZ(Number(e.target.value))}
                  className="w-full accent-purple-500"
                />
              </div>
            )}
          </div>

          {/* 教学神器开关：一键演示未来函数有多具欺骗性！ */}
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/[0.06] p-3 space-y-1.5">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                模拟漏写 shift(1) 未来函数作弊
              </span>
              <input
                type="checkbox"
                checked={showLookaheadCheat}
                onChange={(e) => setShowLookaheadCheat(e.target.checked)}
                className="h-4 w-4 accent-rose-500 rounded"
              />
            </label>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {showLookaheadCheat
                ? `已开启反面教材！漏写 shift(1) 偷看当日收盘价后，纸面夏普被瞬间伪造到 ${result.cheatPerf.sharpe.toFixed(2)}（实盘 100% 赚不到）！`
                : '勾选可亲眼对比：仅仅漏写一行 shift(1) 就能凭空伪造出多么恐怖的“年化暴利假圣杯”！'}
            </p>
          </div>
        </div>

        {/* 右侧实时双图 + 样本内外绩效体检 */}
        <div className="lg:col-span-8 space-y-4">
          {/* 6 项机构核心体检 KPI 卡片 */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              {
                label: '费后年化 CAGR',
                val: `${(result.fullPerf.cagr * 100).toFixed(1)}%`,
                sub: `基准 ${(result.benchPerf.cagr * 100).toFixed(1)}%`,
                cls: result.fullPerf.cagr >= 0 ? 'text-emerald-500' : 'text-rose-500',
              },
              {
                label: '全周期夏普',
                val: result.fullPerf.sharpe.toFixed(2),
                sub: `索提诺 ${result.fullPerf.sortino.toFixed(2)}`,
                cls: result.fullPerf.sharpe >= 1 ? 'text-emerald-500' : 'text-amber-500',
              },
              {
                label: '样本内 vs 样本外',
                val: `${result.isPerf.sharpe.toFixed(2)} / ${result.oosPerf.sharpe.toFixed(2)}`,
                sub: 'IS vs OOS 夏普',
                cls: result.oosPerf.sharpe >= 0.5 ? 'text-sky-500' : 'text-rose-500',
              },
              {
                label: '最大回撤 MaxDD',
                val: `${(result.fullPerf.maxDd * 100).toFixed(1)}%`,
                sub: `基准 ${(result.benchPerf.maxDd * 100).toFixed(1)}%`,
                cls: 'text-rose-500',
              },
              {
                label: '卡玛比率 Calmar',
                val: result.fullPerf.calmar.toFixed(2),
                sub: `日胜率 ${(result.fullPerf.winRate * 100).toFixed(0)}%`,
                cls: 'text-teal-500',
              },
              {
                label: '年化换手 & 成本',
                val: `${result.annTurnover.toFixed(1)}x`,
                sub: `摩擦吞噬 -${result.costDragPct.toFixed(1)}%`,
                cls: result.costDragPct > 10 ? 'text-rose-500' : 'text-amber-500',
              },
            ].map((k) => (
              <div
                key={k.label}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-3 shadow-sm"
              >
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{k.label}</div>
                <div className={`mt-1 font-mono text-sm sm:text-[15px] font-bold tabular-nums whitespace-nowrap ${k.cls}`}>
                  {k.val}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-400 truncate">{k.sub}</div>
              </div>
            ))}
          </div>

          {/* 图 1：净值曲线（含样本外蓝色阴影区） */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                策略净值曲线（费后真实 vs 费前幻想 vs 买入持有基准）
              </div>
              <span className="text-[11px] text-slate-400">
                右侧着色区为严格隔离的样本外 (OOS) 检验期
              </span>
            </div>
            <EChartBox option={navChartOption} height={265} />
          </div>

          {/* 图 2：动态水下回撤对比 */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-rose-500" />
                水下回撤对比曲线 (Underwater Drawdown)
              </div>
              <span className="text-[11px] text-slate-400">
                检验波动率控仓与止损在闪崩中是否真正保住净值
              </span>
            </div>
            <EChartBox option={ddChartOption} height={170} />
          </div>
        </div>
      </div>

      {/* 实验启示提示栏 */}
      <div className="rounded-xl border border-teal-500/30 bg-teal-500/[0.06] px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
        <PlayCircle className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
        <div>
          <strong className="text-teal-700 dark:text-teal-300">建议亲手做 3 个经典实验：</strong>
          ① 选「CTA 趋势」切到「牛熊闪崩全周期」，看它如何在中段暴跌里翻空大赚；② 选「Z-Score 均值回归」在「震荡猴市」大杀四方，再一键切到「超级单边趋势」亲眼看均值回归如何被单边趋势教做人；③ 把「单边交易成本」从 0bp 拉到 25bp、把窗口拉短到 5 日，直观感受高频换手如何被滑点瞬间吃光利润！
        </div>
      </div>
    </div>
  );
};
