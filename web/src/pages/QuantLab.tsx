import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  Sliders,
  ShieldAlert,
  Scale,
  TrendingUp,
  Grid,
  Plus,
  Trash2,
  Gauge,
  FileSpreadsheet,
  Activity,
  Umbrella,
  ScrollText,
} from 'lucide-react';
import { db } from '../data/db';
import { EChartBox } from '../components/EChartBox';
import {
  DcfValuationEngine,
  YieldCurveEngine,
  PortfolioStressEngine,
} from '../components/QuantLabV8Engines';
import { FormulaCheatSheet } from '../components/FormulaCheatSheet';
import {
  OPTION_STRATEGIES,
  buildPresetLegs,
  evaluateLegsStrategy,
  calcBSM,
  CROSS_ASSET_PROFILES,
  CROSS_ASSET_CORR,
  evaluatePortfolioRisk,
  type StrategyId,
  type CustomOptionLeg,
} from '../utils/financeMath';

export type LabTab =
  | 'options'
  | 'futures'
  | 'basis_parity'
  | 'bond_erp'
  | 'corr_kelly'
  | 'fi_quant_v7'
  | 'dcf_v8'
  | 'dcf_reverse_v10'
  | 'yield_curve_v8'
  | 'stress_dca_v8'
  | 'formulas_v13';

interface QuantLabProps {
  theme: 'dark' | 'light';
  initialLabTab?: LabTab;
}

export const QuantLab: React.FC<QuantLabProps> = ({ theme, initialLabTab }) => {
  const isDark = theme === 'dark';
  const [activeTab, setActiveTab] = useState<LabTab>(
    initialLabTab === 'dcf_reverse_v10' ? 'dcf_v8' : initialLabTab || 'options'
  );
  const [dcfInitialMode, setDcfInitialMode] = useState<'forward' | 'reverse'>(
    initialLabTab === 'dcf_reverse_v10' ? 'reverse' : 'forward'
  );

  useEffect(() => {
    if (!initialLabTab) return;
    if (initialLabTab === 'dcf_reverse_v10') {
      setActiveTab('dcf_v8');
      setDcfInitialMode('reverse');
    } else {
      setActiveTab(initialLabTab);
      if (initialLabTab === 'dcf_v8') setDcfInitialMode('forward');
    }
  }, [initialLabTab]);

  // ==================== 1. 期权 BSM + 自定义多腿 + IV Crush 沙盘状态 ====================
  const [strategy, setStrategy] = useState<StrategyId>('long_call');
  const [spot, setSpot] = useState(4.0);
  const [strike, setStrike] = useState(4.0);
  const [daysLeft, setDaysLeft] = useState(30);
  const [ivPct, setIvPct] = useState(28);
  const [ivShockPct, setIvShockPct] = useState(-10); // v3.0: 模拟财报/事件后降波 -10%！
  const [spreadWidth, setSpreadWidth] = useState(8);
  const [customLegs, setCustomLegs] = useState<CustomOptionLeg[]>([
    { id: 'c1', kind: 'call', side: 'buy', strike: 4.0, qty: 1 },
    { id: 'c2', kind: 'call', side: 'sell', strike: 4.3, qty: 2 },
  ]);

  const activeLegs = useMemo(() => {
    if (strategy === 'custom') return customLegs;
    return buildPresetLegs(strategy, spot, strike, spreadWidth);
  }, [strategy, customLegs, spot, strike, spreadWidth]);

  const optEval = useMemo(
    () => evaluateLegsStrategy(activeLegs, spot, daysLeft, ivPct, ivShockPct),
    [activeLegs, spot, daysLeft, ivPct, ivShockPct]
  );

  const addCustomLeg = () => {
    setCustomLegs((prev) => [
      ...prev,
      { id: String(Date.now()), kind: 'put', side: 'sell', strike: Number((spot * 0.95).toFixed(2)), qty: 1 },
    ]);
  };

  const updateLeg = (id: string, patch: Partial<CustomOptionLeg>) => {
    setCustomLegs((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const removeLeg = (id: string) => {
    setCustomLegs((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  };

  const optChartOption = useMemo(() => {
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
        valueFormatter: (v: number) => `${v >= 0 ? '+' : ''}${Number(v).toFixed(4)} 元/份`,
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11.5 } },
      grid: { left: 56, right: 24, top: 38, bottom: 38 },
      xAxis: {
        type: 'category',
        name: '标的价格',
        nameLocation: 'middle',
        nameGap: 24,
        nameTextStyle: { color: textColor, fontSize: 11 },
        data: optEval.xPrices.map((p) => p.toFixed(2)),
        axisLabel: { color: textColor, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: '每份盈亏',
        nameTextStyle: { color: textColor, fontSize: 11 },
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 11 },
      },
      series: [
        {
          name: '到期日折线 (T=0)',
          type: 'line',
          data: optEval.expiryPnl,
          showSymbol: false,
          lineStyle: { width: 2.5, color: '#3B82F6' },
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { color: isDark ? '#64748B' : '#94A3B8', type: 'dashed' },
            label: {
              position: 'insideEndTop',
              formatter: '0 盈亏平衡线',
              color: textColor,
              fontSize: 10,
            },
            data: [{ yAxis: 0, name: '盈亏平衡线' }],
          },
        },
        {
          name: `原IV理论线 (${ivPct}%)`,
          type: 'line',
          data: optEval.nowPnl,
          showSymbol: false,
          smooth: true,
          lineStyle: { width: 2.2, color: '#10B981' },
        },
        ...(ivShockPct !== 0
          ? [
              {
                name: `IV瞬变后 (${Math.max(ivPct + ivShockPct, 2)}% · ${ivShockPct > 0 ? '升波' : '降波杀'})`,
                type: 'line',
                data: optEval.shockedPnl,
                showSymbol: false,
                smooth: true,
                lineStyle: { width: 2.5, color: '#F43F5E', type: 'dashed' },
              },
            ]
          : []),
      ],
    };
  }, [isDark, optEval, ivPct, ivShockPct]);

  const thetaDecayOption = useMemo(() => {
    const daysArr = Array.from({ length: 31 }, (_, i) => 90 - i * 3);
    const atmVals = daysArr.map((d) => Number(calcBSM('call', spot, spot, d, ivPct / 100).timeValue.toFixed(4)));
    const otmVals = daysArr.map((d) => Number(calcBSM('call', spot, spot * 1.06, d, ivPct / 100).timeValue.toFixed(4)));
    const textColor = isDark ? '#94A3B8' : '#475569';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 50, right: 20, top: 32, bottom: 28 },
      xAxis: { type: 'category', data: daysArr.map((d) => `${d}天`), axisLabel: { color: textColor, fontSize: 10 } },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)' } },
        axisLabel: { color: textColor, fontSize: 10 },
      },
      series: [
        { name: '平值ATM时间价值', type: 'line', smooth: true, showSymbol: false, data: atmVals, lineStyle: { color: '#F59E0B', width: 2.5 } },
        { name: '虚值6% OTM时间价值', type: 'line', smooth: true, showSymbol: false, data: otmVals, lineStyle: { color: '#F43F5E', width: 2 } },
      ],
    };
  }, [isDark, spot, ivPct]);

  // ==================== 2. 期货保证金与爆仓风控计算器 ====================
  const [selectedFutCode, setSelectedFutCode] = useState(db.futuresContracts[0]?.code || 'IF');
  const futContract = useMemo(
    () => db.futuresContracts.find((c) => c.code === selectedFutCode) || db.futuresContracts[0],
    [selectedFutCode]
  );
  const [futPrice, setFutPrice] = useState(futContract.sample_price);
  const [futLots, setFutLots] = useState(1);
  const [futMarginPct, setFutMarginPct] = useState(Number((futContract.margin_rate * 100).toFixed(1)));
  const [futCapital, setFutCapital] = useState(500000);
  const [futDirection, setFutDirection] = useState<'long' | 'short'>('long');

  const handleSelectFut = (code: string) => {
    setSelectedFutCode(code);
    const c = db.futuresContracts.find((x) => x.code === code);
    if (c) {
      setFutPrice(c.sample_price);
      setFutMarginPct(Number((c.margin_rate * 100).toFixed(1)));
    }
  };

  const futResult = useMemo(() => {
    const notional = futPrice * futContract.multiplier * futLots;
    const reqMargin = notional * (futMarginPct / 100);
    const actualLeverage = futCapital > 0 ? notional / futCapital : 0;
    const marginRatioPct = futCapital > 0 ? (reqMargin / futCapital) * 100 : 0;
    const tickPnl = futContract.tick * futContract.multiplier * futLots;
    const bufferMoney = Math.max(futCapital - reqMargin, 0);
    const maxAdversePoints = futLots > 0 ? bufferMoney / (futContract.multiplier * futLots) : 0;
    const maxAdversePct = futPrice > 0 ? (maxAdversePoints / futPrice) * 100 : 0;
    const liqPrice =
      futDirection === 'long' ? Math.max(futPrice - maxAdversePoints, 0) : futPrice + maxAdversePoints;
    const move5PctPnl = notional * 0.05;
    return { notional, reqMargin, actualLeverage, marginRatioPct, tickPnl, bufferMoney, maxAdversePoints, maxAdversePct, liqPrice, move5PctPnl };
  }, [futPrice, futContract, futLots, futMarginPct, futCapital, futDirection]);

  // ==================== 3. 基差年化 & 商品内外盘 ====================
  const [basisSpot, setBasisSpot] = useState(5800);
  const [basisFut, setBasisFut] = useState(5710);
  const [basisDays, setBasisDays] = useState(60);
  const basisDiff = basisFut - basisSpot;
  const basisPct = basisSpot > 0 ? (basisDiff / basisSpot) * 100 : 0;
  const basisAnnualized = basisDays > 0 ? basisPct * (365 / basisDays) : 0;

  const [intlGold, setIntlGold] = useState(2700);
  const [fxRate, setFxRate] = useState(7.22);
  const [lmeCopper, setLmeCopper] = useState(9300);
  const cnGoldTheory = (intlGold * fxRate) / 31.1035;
  const cnCopperTheory = lmeCopper * fxRate * 1.13;

  // ==================== 4. 债券久期 & ERP ====================
  const [bondDuration, setBondDuration] = useState(20);
  const [bondConvexity, setBondConvexity] = useState(420);
  const [yieldShiftBp, setYieldShiftBp] = useState(-25);
  const dy = yieldShiftBp / 10000;
  const bondLinearPct = -bondDuration * dy * 100;
  const bondExactPct = (-bondDuration * dy + 0.5 * bondConvexity * dy * dy) * 100;

  const [indexPe, setIndexPe] = useState(12.5);
  const [gov10yPct, setGov10yPct] = useState(1.85);
  const earningsYield = indexPe > 0 ? (1 / indexPe) * 100 : 0;
  const erpValue = earningsYield - gov10yPct;

  // ==================== 5. v3.0 跨资产相关性矩阵 & 费率复利 & 凯利实验室 ====================
  // 默认：近似全天候稳健组合 [沪深300, 红利低波, 科创50, 恒科, 标普500, 30年国债, 黄金, 豆粕]
  const [weights, setWeights] = useState<number[]>([15, 15, 5, 5, 15, 25, 15, 5]);
  const portRisk = useMemo(() => evaluatePortfolioRisk(weights), [weights]);

  // 费率复利侵蚀模拟器状态
  const [feeInitial, setFeeInitial] = useState(100000);
  const [feeGrossReturn, setFeeGrossReturn] = useState(8.0);
  const [feeYears, setFeeYears] = useState(20);
  const [feeLowPct, setFeeLowPct] = useState(0.2);
  const [feeHighPct, setFeeHighPct] = useState(1.5);

  const feeChartOption = useMemo(() => {
    const years = Array.from({ length: feeYears + 1 }, (_, i) => i);
    const lowLine = years.map((y) => Math.round(feeInitial * Math.pow(1 + (feeGrossReturn - feeLowPct) / 100, y)));
    const highLine = years.map((y) => Math.round(feeInitial * Math.pow(1 + (feeGrossReturn - feeHighPct) / 100, y)));
    const textColor = isDark ? '#94A3B8' : '#475569';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 62, right: 20, top: 34, bottom: 28 },
      xAxis: { type: 'category', data: years.map((y) => `第${y}年`), axisLabel: { color: textColor, fontSize: 10 } },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)' } },
        axisLabel: { color: textColor, fontSize: 10 },
      },
      series: [
        { name: `低费率 (${feeLowPct}%)`, type: 'line', smooth: true, showSymbol: false, data: lowLine, lineStyle: { color: '#10B981', width: 2.5 } },
        { name: `高费率 (${feeHighPct}%)`, type: 'line', smooth: true, showSymbol: false, data: highLine, lineStyle: { color: '#F43F5E', width: 2.5 } },
      ],
    };
  }, [isDark, feeInitial, feeGrossReturn, feeYears, feeLowPct, feeHighPct]);

  const feeFinalLow = feeInitial * Math.pow(1 + (feeGrossReturn - feeLowPct) / 100, feeYears);
  const feeFinalHigh = feeInitial * Math.pow(1 + (feeGrossReturn - feeHighPct) / 100, feeYears);
  const feeLossAmt = Math.max(feeFinalLow - feeFinalHigh, 0);

  // 凯利仓位计算器状态
  const [kellyWinPct, setKellyWinPct] = useState(55);
  const [kellyOdds, setKellyOdds] = useState(1.5);
  const kellyP = kellyWinPct / 100;
  const kellyQ = 1 - kellyP;
  const fullKellyPct = Math.max(0, (kellyP - kellyQ / Math.max(kellyOdds, 0.1)) * 100);
  const halfKellyPct = fullKellyPct / 2;

  // 8x8 跨资产相关性矩阵热力图配置
  const corrHeatmapOption = useMemo(() => {
    const labels = CROSS_ASSET_PROFILES.map((a) => a.name);
    const data: [number, number, number][] = [];
    for (let i = 0; i < labels.length; i++) {
      for (let j = 0; j < labels.length; j++) {
        data.push([j, i, Number(CROSS_ASSET_CORR[i][j].toFixed(2))]);
      }
    }
    const textColor = isDark ? '#CBD5E1' : '#334155';
    return {
      tooltip: {
        position: 'top',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
        formatter: (p: any) =>
          `${labels[p.value[1]]} × ${labels[p.value[0]]} 相关系数：<strong>${p.value[2]}</strong>`,
      },
      grid: { left: 68, right: 16, top: 14, bottom: 56 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLabel: { color: textColor, fontSize: 10.5, rotate: 28 },
        splitArea: { show: true },
      },
      yAxis: {
        type: 'category',
        data: labels,
        axisLabel: { color: textColor, fontSize: 10.5 },
        splitArea: { show: true },
      },
      visualMap: {
        min: -0.5,
        max: 1,
        calculable: false,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        itemWidth: 12,
        itemHeight: 160,
        textStyle: { color: textColor, fontSize: 10 },
        inRange: {
          color: ['#0EA5E9', '#38BDF8', '#1E293B', '#F59E0B', '#EF4444'],
        },
      },
      series: [
        {
          type: 'heatmap',
          data,
          label: { show: true, fontSize: 10, color: '#FFFFFF', fontFamily: 'Consolas' },
        },
      ],
    };
  }, [isDark]);

  // ==================== 6. v7.0 固收 DV01/骑乘正凸性 & Grinold IR/肥尾 CVaR 交易台引擎 ====================
  const [fiNotionalWan, setFiNotionalWan] = useState(1000); // 持仓市值(万元)
  const [fiModDur, setFiModDur] = useState(18.5); // 修正久期(如30Y国债)
  const [fiConvexity, setFiConvexity] = useState(460); // 债券凸性
  const [fiCarryPct, setFiCarryPct] = useState(0.6); // 静态息差 Carry (%)
  const [fiRollBp, setFiRollBp] = useState(15); // 沿陡峭曲线骑乘下行 (bp)
  const [fiShockBp, setFiShockBp] = useState(50); // 利率平移冲击 (bp)

  const fiDv01Yuan = fiNotionalWan * 10000 * fiModDur * 0.0001;
  const fiRollReturnPct = fiModDur * (fiRollBp / 10000) * 100;
  const fiStaticAnnualPct = fiCarryPct + fiRollReturnPct;
  const fiDy = fiShockBp / 10000;
  const fiLinearShockPct = -fiModDur * fiDy * 100;
  const fiConvexBoostPct = 0.5 * fiConvexity * fiDy * fiDy * 100;
  const fiExactShockPct = fiLinearShockPct + fiConvexBoostPct;
  const fiExactPnlWan = (fiNotionalWan * fiExactShockPct) / 100;

  const fiConvexChartOption = useMemo(() => {
    const bps = Array.from({ length: 25 }, (_, i) => -120 + i * 10);
    const linearData = bps.map((b) => Number((-fiModDur * (b / 10000) * 100).toFixed(2)));
    const exactData = bps.map((b) => {
      const d = b / 10000;
      return Number(((-fiModDur * d + 0.5 * fiConvexity * d * d) * 100).toFixed(2));
    });
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
        valueFormatter: (v: number) => `${v >= 0 ? '+' : ''}${Number(v).toFixed(2)}%`,
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 50, right: 18, top: 48, bottom: 34 },
      xAxis: {
        type: 'category',
        name: '利率变动 (bp)',
        nameLocation: 'middle',
        nameGap: 22,
        nameTextStyle: { color: textColor, fontSize: 10.5 },
        data: bps.map((b) => `${b >= 0 ? '+' : ''}${b}`),
        axisLabel: { color: textColor, fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        name: '债价变动%',
        nameTextStyle: { color: textColor, fontSize: 10.5 },
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 10, formatter: '{value}%' },
      },
      series: [
        {
          name: '线性久期估算',
          type: 'line',
          data: linearData,
          showSymbol: false,
          lineStyle: { width: 2, color: '#94A3B8', type: 'dashed' },
        },
        {
          name: '含正凸性精确曲线',
          type: 'line',
          data: exactData,
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2.8, color: '#EC4899' },
        },
      ],
    };
  }, [isDark, fiModDur, fiConvexity]);

  // Grinold 基本定律 & 肥尾 Student-t CVaR 状态
  const [qIc, setQIc] = useState(0.04);
  const [qTc, setQTc] = useState(0.85);
  const [qBr, setQBr] = useState(1600);
  const [qTePct, setQTePct] = useState(6.0);
  const qIr = qTc * qIc * Math.sqrt(Math.max(qBr, 1));
  const qAlphaPct = qIr * qTePct;

  const [tailAnnVolPct, setTailAnnVolPct] = useState(20);
  const [tailDf, setTailDf] = useState(3.2); // Student-t 自由度 ν (真实股市约 3~4)
  const monthlyVolPct = tailAnnVolPct / Math.sqrt(12);
  const normalVar99Pct = 2.326 * monthlyVolPct;
  const normalCvar99Pct = 2.665 * monthlyVolPct;
  const fatTailMult = Math.sqrt((tailDf - 2) / tailDf) * (1 + 2.6 / Math.max(tailDf - 1.9, 0.35));
  const fatTailCvar99Pct = normalCvar99Pct * Math.max(fatTailMult, 1.05);
  const tailShockRatio = fatTailCvar99Pct / Math.max(normalVar99Pct, 0.01);

  return (
    <div className="space-y-5">
      {/* 顶部实验室切换导航 */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calculator className="w-5 h-5 text-purple-500 shrink-0" />
            金融数据量化与机制计算实验室
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            九大机构交互精算引擎：期权多腿/IV Crush、52期货风控、基差内外盘、久期ERP、相关性与凯利、固收DV01/IR/肥尾CVaR、DCF估值建模、中美收益率曲线与全天候危机压力测试。
          </p>
        </div>

        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 pb-0.5 -mx-0.5 px-0.5">
          {(
            [
              ['options', '期权多腿 & IV Crush', Sliders],
              ['futures', '52期货杠杆风控', ShieldAlert],
              ['basis_parity', '基差 & 内外盘', Scale],
              ['bond_erp', '久期 & ERP', TrendingUp],
              ['corr_kelly', '相关性 · 费率 · 凯利', Grid],
              ['fi_quant_v7', 'DV01 · IR · 肥尾CVaR', Gauge],
              ['dcf_v8', 'DCF三张表估值台', FileSpreadsheet],
              ['yield_curve_v8', '中美曲线 & 骑乘推演', Activity],
              ['stress_dca_v8', '全天候定投 & 危机压测', Umbrella],
              ['formulas_v13', '24条核心公式速查墙', ScrollText],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition border ${
                activeTab === id
                  ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                  : 'bg-slate-50 dark:bg-[#080D18] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-purple-500/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ==================== TAB 1: 期权 BSM + 多腿自由拼装 + IV Crush ==================== */}
      {activeTab === 'options' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2">
            {OPTION_STRATEGIES.map((st) => {
              const active = st.id === strategy;
              return (
                <button
                  key={st.id}
                  onClick={() => setStrategy(st.id)}
                  className={`flex flex-col justify-between text-left rounded-xl border p-2.5 transition ${
                    active
                      ? 'border-purple-500 bg-purple-500/10 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] hover:border-purple-500/40'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">{st.name}</div>
                  <div className="mt-1 text-[10px] font-semibold text-purple-600 dark:text-purple-400 truncate">
                    {st.tag}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* 左侧参数控制与多腿拼装面板 */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                BSM 实时参数 & IV Crush 降波测试
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>标的当前价 (S)</span>
                  <span className="font-mono font-bold text-blue-500">{spot.toFixed(2)} 元</span>
                </div>
                <input type="range" min={2.0} max={6.0} step={0.05} value={spot} onChange={(e) => setSpot(Number(e.target.value))} className="w-full accent-blue-500" />
              </div>

              {strategy !== 'custom' && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>基准行权价 (K)</span>
                    <span className="font-mono font-bold text-blue-500">{strike.toFixed(2)} 元</span>
                  </div>
                  <input type="range" min={2.5} max={5.5} step={0.05} value={strike} onChange={(e) => setStrike(Number(e.target.value))} className="w-full accent-blue-500" />
                </div>
              )}

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>剩余到期天数 (T)</span>
                  <span className="font-mono font-bold text-amber-500">{daysLeft} 天</span>
                </div>
                <input type="range" min={1} max={180} step={1} value={daysLeft} onChange={(e) => setDaysLeft(Number(e.target.value))} className="w-full accent-amber-500" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>建仓隐含波动率 (IV₀)</span>
                  <span className="font-mono font-bold text-purple-500">
                    {ivPct}% (日波±{(ivPct / 16).toFixed(2)}%)
                  </span>
                </div>
                <input type="range" min={8} max={90} step={1} value={ivPct} onChange={(e) => setIvPct(Number(e.target.value))} className="w-full accent-purple-500" />
              </div>

              {/* v3.0 重磅：IV Crush 瞬变对比滑杆 */}
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.06] p-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    IV 瞬变模拟 (ΔIV 降波杀/升波)
                  </span>
                  <span className="font-mono font-bold text-rose-500">
                    {ivShockPct >= 0 ? '+' : ''}
                    {ivShockPct}% → {Math.max(ivPct + ivShockPct, 2)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={2}
                  value={ivShockPct}
                  onChange={(e) => setIvShockPct(Number(e.target.value))}
                  className="w-full accent-rose-500"
                />
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  拖动为负值(如 -15%)观察右侧红色虚线整体塌陷，秒懂财报/暴涨后“看对方向仍亏钱”！
                </div>
              </div>

              {['covered_call', 'protective_put', 'bull_call_spread', 'iron_condor'].includes(strategy) && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>虚值/价差翅膀宽度</span>
                    <span className="font-mono font-bold text-cyan-500">{spreadWidth}%</span>
                  </div>
                  <input type="range" min={3} max={18} step={1} value={spreadWidth} onChange={(e) => setSpreadWidth(Number(e.target.value))} className="w-full accent-cyan-500" />
                </div>
              )}

              {/* 自定义多腿拼装器 */}
              {strategy === 'custom' && (
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-500">多腿组合明细 ({customLegs.length} 腿)</span>
                    <button
                      onClick={addCustomLeg}
                      className="inline-flex items-center gap-1 rounded bg-purple-600 hover:bg-purple-500 px-2 py-1 text-[11px] font-semibold text-white"
                    >
                      <Plus className="w-3 h-3" /> 加一条腿
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {customLegs.map((leg) => (
                      <div key={leg.id} className="grid grid-cols-12 gap-1 items-center text-[11px]">
                        <select
                          value={leg.side}
                          onChange={(e) => updateLeg(leg.id, { side: e.target.value as 'buy' | 'sell' })}
                          className="col-span-3 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-1 py-1"
                        >
                          <option value="buy">买</option>
                          <option value="sell">卖</option>
                        </select>
                        <select
                          value={leg.kind}
                          onChange={(e) => updateLeg(leg.id, { kind: e.target.value as 'call' | 'put' | 'stock' })}
                          className="col-span-3 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-1 py-1"
                        >
                          <option value="call">Call</option>
                          <option value="put">Put</option>
                          <option value="stock">现货</option>
                        </select>
                        <input
                          type="number"
                          step={0.05}
                          disabled={leg.kind === 'stock'}
                          value={leg.strike}
                          onChange={(e) => updateLeg(leg.id, { strike: Number(e.target.value) })}
                          className="col-span-3 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-1.5 py-1 font-mono"
                          title="行权价"
                        />
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={leg.qty}
                          onChange={(e) => updateLeg(leg.id, { qty: Math.max(1, Number(e.target.value)) })}
                          className="col-span-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-1 py-1 font-mono text-center"
                          title="张数"
                        />
                        <button
                          onClick={() => removeLeg(leg.id)}
                          className="col-span-1 text-slate-400 hover:text-rose-500 flex justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Greeks 仪表卡 */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">合成 Greeks</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {optEval.entryCost >= 0 ? '净权利金支出' : '净收权利金'} {Math.abs(optEval.entryCost).toFixed(4)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['Delta (Δ 方向)', optEval.greeks.delta.toFixed(3), 'text-blue-500'],
                    ['Gamma (Γ 加速度)', optEval.greeks.gamma.toFixed(3), 'text-emerald-500'],
                    ['Theta (Θ 每日衰减)', optEval.greeks.theta.toFixed(4), 'text-amber-500'],
                    ['Vega (ν 波动敏感)', optEval.greeks.vega.toFixed(4), 'text-purple-500'],
                  ].map(([lb, val, cls]) => (
                    <div key={lb} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] p-2.5">
                      <div className="text-[10px] text-slate-500">{lb}</div>
                      <div className={`font-mono text-sm font-bold tabular-nums mt-0.5 ${cls}`}>{val}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20 px-3 py-2 text-[11px] text-blue-700 dark:text-blue-300 font-medium">
                  {optEval.breakevenText}
                </div>
              </div>
            </div>

            {/* 右侧双曲线图 */}
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">
                  期权策略三线对比：到期日折线 vs 原IV曲线 vs IV瞬变(降波/升波)曲线
                </h3>
                <p className="text-xs text-slate-500 mb-2">
                  按国内 1 张 ETF 期权 = 10,000 份算，图上每变动 0.10 元 = 每张合约盈亏 1,000 元
                </p>
                <EChartBox option={optChartOption} height={320} />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">
                  时间价值 (Theta) 非线性断崖衰减曲线（90天 → 0天）
                </h3>
                <p className="text-xs text-slate-500 mb-2">
                  前 60 天平缓、最后 30 天加速、最后 7 天断崖归零
                </p>
                <EChartBox option={thetaDecayOption} height={200} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: 期货风控算盘 ==================== */}
      {activeTab === 'futures' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              从全库 52 个真实合约中选择品种（自动带入乘数与跳点）
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">选择期货品种</label>
              <select
                value={selectedFutCode}
                onChange={(e) => handleSelectFut(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
              >
                {db.futuresContracts.map((c) => (
                  <option key={c.uid} value={c.code}>
                    [{c.code}] {c.name} · {c.exchange} (乘数 {c.multiplier})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">开仓价格 ({futContract.unit_label})</label>
                <input type="number" value={futPrice} onChange={(e) => setFutPrice(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">开仓手数 (手)</label>
                <input type="number" min={1} max={500} value={futLots} onChange={(e) => setFutLots(Math.max(1, Number(e.target.value)))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">保证金比例 (%)</label>
                <input type="number" step={0.5} min={0.5} max={100} value={futMarginPct} onChange={(e) => setFutMarginPct(Math.max(0.5, Number(e.target.value)))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">账户总资金 ({futContract.currency})</label>
                <input type="number" step={10000} min={1000} value={futCapital} onChange={(e) => setFutCapital(Math.max(1000, Number(e.target.value)))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setFutDirection('long')} className={`rounded-lg py-2 text-xs font-bold border transition ${futDirection === 'long' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}>
                做多 (Long)
              </button>
              <button onClick={() => setFutDirection('short')} className={`rounded-lg py-2 text-xs font-bold border transition ${futDirection === 'short' ? 'bg-rose-500/20 border-rose-500 text-rose-600 dark:text-rose-400' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}>
                做空 (Short)
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {[
                ['合约总名义货值', `${futResult.notional.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${futContract.currency}`, 'text-slate-900 dark:text-white'],
                ['占用保证金', `${futResult.reqMargin.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${futContract.currency}`, 'text-blue-500'],
                ['账户风险度', `${futResult.marginRatioPct.toFixed(1)}%`, futResult.marginRatioPct > 80 ? 'text-rose-500' : futResult.marginRatioPct > 40 ? 'text-amber-500' : 'text-emerald-500'],
                ['实际动用杠杆', `${futResult.actualLeverage.toFixed(2)} x`, futResult.actualLeverage > 5 ? 'text-rose-500' : 'text-cyan-500'],
                [`每跳盈亏 (1跳=${futContract.tick})`, `${futResult.tickPnl.toFixed(2)} ${futContract.currency}`, 'text-purple-500'],
                ['反向波动 5% 浮亏', `-${futResult.move5PctPnl.toLocaleString(undefined, { maximumFractionDigits: 0 })} ${futContract.currency}`, 'text-rose-500'],
              ].map(([label, val, cls]) => (
                <div key={label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4">
                  <div className="text-[11px] text-slate-500">{label}</div>
                  <div className={`mt-1.5 font-mono text-lg font-bold tabular-nums ${cls}`}>{val}</div>
                </div>
              ))}
            </div>

            <div className={`rounded-xl border p-5 ${futResult.marginRatioPct >= 100 ? 'border-rose-500 bg-rose-500/15' : futResult.marginRatioPct > 50 ? 'border-amber-500/50 bg-amber-500/10' : 'border-emerald-500/40 bg-emerald-500/[0.06]'}`}>
              <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-500" />
                  保证金强平触发红线测算（风险度 ≥ 100% 即被强平）
                </div>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900/10 dark:bg-white/10">
                  {futResult.marginRatioPct >= 100 ? '资金不足！' : futResult.marginRatioPct > 50 ? '重仓高危预警！' : '仓位安全区间'}
                </span>
              </div>
              {futResult.marginRatioPct >= 100 ? (
                <p className="text-xs text-rose-600 dark:text-rose-300">
                  当前资金不足以覆盖开仓最低保证金，请减少手数或增加资金。
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-3 text-xs">
                  <div>
                    <div className="text-slate-500">可用安全垫资金</div>
                    <div className="font-mono text-base font-bold mt-0.5">{futResult.bufferMoney.toLocaleString(undefined, { maximumFractionDigits: 0 })} {futContract.currency}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">最大可扛反向波幅</div>
                    <div className="font-mono text-base font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                      {futResult.maxAdversePoints.toFixed(2)} {futContract.unit_label} ({futResult.maxAdversePct.toFixed(2)}%)
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">预估强平触发价位</div>
                    <div className="font-mono text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                      {futResult.liqPrice.toFixed(2)} {futContract.unit_label}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: 基差与商品内外盘 ==================== */}
      {activeTab === 'basis_parity' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">股指期货基差 & 年化升贴水率计算器</h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">现货指数点位</label>
                <input type="number" value={basisSpot} onChange={(e) => setBasisSpot(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">期货合约报价</label>
                <input type="number" value={basisFut} onChange={(e) => setBasisFut(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">剩余自然日</label>
                <input type="number" min={1} value={basisDays} onChange={(e) => setBasisDays(Math.max(1, Number(e.target.value)))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] border border-slate-200 dark:border-slate-800 p-3">
                <div className="text-[11px] text-slate-500">绝对基差</div>
                <div className={`font-mono text-lg font-bold mt-1 ${basisDiff < 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {basisDiff >= 0 ? '+' : ''}{basisDiff.toFixed(1)} 点
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] border border-slate-200 dark:border-slate-800 p-3">
                <div className="text-[11px] text-slate-500">升贴水率</div>
                <div className="font-mono text-lg font-bold mt-1">{basisPct >= 0 ? '+' : ''}{basisPct.toFixed(2)}%</div>
              </div>
              <div className="rounded-lg bg-blue-500/10 border border-blue-500/30 p-3">
                <div className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">年化升贴水</div>
                <div className="font-mono text-lg font-bold text-blue-600 dark:text-blue-300 mt-1">
                  {basisAnnualized >= 0 ? '+' : ''}{basisAnnualized.toFixed(2)}%
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">大宗商品内外盘理论价换算 (黄金免税 / 铜含13%税)</h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">伦敦金 ($/盎司)</label>
                <input type="number" value={intlGold} onChange={(e) => setIntlGold(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">USDCNH 汇率</label>
                <input type="number" step={0.05} value={fxRate} onChange={(e) => setFxRate(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">LME铜 ($/吨)</label>
                <input type="number" step={50} value={lmeCopper} onChange={(e) => setLmeCopper(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">国内黄金理论价</div>
                <div className="font-mono text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                  {cnGoldTheory.toFixed(2)} <span className="text-xs">元/克</span>
                </div>
              </div>
              <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
                <div className="text-xs font-semibold text-orange-700 dark:text-orange-300">沪铜完税理论价</div>
                <div className="font-mono text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">
                  {cnCopperTheory.toLocaleString(undefined, { maximumFractionDigits: 0 })} <span className="text-xs">元/吨</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: 债券久期 & ERP ==================== */}
      {activeTab === 'bond_erp' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">国债/债基修正久期与凸性冲击模拟</h3>
            <div className="flex flex-wrap gap-2">
              {[['短融ETF (0.4年)', 0.4, 1], ['10年国债 (8.2年)', 8.2, 75], ['30年国债 (20年)', 20.0, 420]].map(([name, dur, conv]) => (
                <button key={name as string} onClick={() => { setBondDuration(dur as number); setBondConvexity(conv as number); }} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] px-2.5 py-1 text-xs hover:border-blue-500 transition">
                  {name}
                </button>
              ))}
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>收益率变动 (Δy)</span>
                <span className="font-mono font-bold text-blue-500">{yieldShiftBp >= 0 ? '+' : ''}{yieldShiftBp} bp</span>
              </div>
              <input type="range" min={-100} max={100} step={5} value={yieldShiftBp} onChange={(e) => setYieldShiftBp(Number(e.target.value))} className="w-full accent-blue-500" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] border border-slate-200 dark:border-slate-800 p-3.5">
                <div className="text-[11px] text-slate-500">线性久期变动</div>
                <div className={`font-mono text-xl font-bold mt-1 ${bondLinearPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{bondLinearPct >= 0 ? '+' : ''}{bondLinearPct.toFixed(2)}%</div>
              </div>
              <div className="rounded-lg bg-blue-500/10 border border-blue-500/30 p-3.5">
                <div className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">含凸性精确变动</div>
                <div className={`font-mono text-xl font-bold mt-1 ${bondExactPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{bondExactPct >= 0 ? '+' : ''}{bondExactPct.toFixed(2)}%</div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">股债性价比 (ERP) 即时测算</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">股票指数 PE-TTM</label>
                <input type="number" step={0.5} min={3} value={indexPe} onChange={(e) => setIndexPe(Math.max(1, Number(e.target.value)))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">10年期国债收益率 (%)</label>
                <input type="number" step={0.05} value={gov10yPct} onChange={(e) => setGov10yPct(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 font-mono text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] border border-slate-200 dark:border-slate-800 p-3.5">
                <div className="text-[11px] text-slate-500">盈利收益率 (1/PE)</div>
                <div className="font-mono text-xl font-bold mt-1">{earningsYield.toFixed(2)}%</div>
              </div>
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3.5">
                <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">当前 ERP 溢价</div>
                <div className={`font-mono text-xl font-bold mt-1 ${erpValue >= 5.5 ? 'text-emerald-500' : erpValue >= 3 ? 'text-amber-500' : 'text-rose-500'}`}>
                  {erpValue >= 0 ? '+' : ''}{erpValue.toFixed(2)}%
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 5 (v3.0 全新): 相关性热力图 + 费率复利 + 凯利风控 ==================== */}
      {activeTab === 'corr_kelly' && (
        <div className="space-y-5">
          {/* 上半部分：8×8 相关性矩阵 + 跨资产低相关配比降波模拟器 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">
                8 大核心资产跨周期典型相关性矩阵热力图
              </h3>
              <p className="text-xs text-slate-500 mb-2">
                越蓝代表负相关/低相关（对冲互补效果极佳），越红代表高度同涨同跌
              </p>
              <EChartBox option={corrHeatmapOption} height={360} />
            </div>

            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    跨资产组合波动压缩与夏普跃升模拟器
                  </h3>
                  <p className="text-xs text-slate-500">感受马科维茨“唯一免费午餐”——低相关资产如何压低波动并减少复利损耗</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['纯A股满仓', [40, 20, 40, 0, 0, 0, 0, 0]],
                    ['经典60/40', [25, 15, 0, 0, 20, 40, 0, 0]],
                    ['全天候四极', [15, 15, 5, 5, 15, 25, 15, 5]],
                  ].map(([name, w]) => (
                    <button
                      key={name as string}
                      onClick={() => setWeights(w as number[])}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] px-2.5 py-1 text-[11px] font-semibold hover:border-blue-500 transition"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {CROSS_ASSET_PROFILES.map((a, idx) => (
                  <div key={a.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-2">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold truncate">{a.name}</span>
                      <span className="font-mono font-bold text-blue-500">{weights[idx]}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={weights[idx]}
                      onChange={(e) => {
                        const next = [...weights];
                        next[idx] = Number(e.target.value);
                        setWeights(next);
                      }}
                      className="w-full accent-blue-500"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] border border-slate-200 dark:border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500">组合预期年化(复利)</div>
                  <div className="font-mono text-base font-bold text-emerald-500 mt-0.5">
                    {portRisk.approxCagr.toFixed(2)}%
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] border border-slate-200 dark:border-slate-800 p-3">
                  <div className="text-[10px] text-slate-500">合成年化波动率</div>
                  <div className="font-mono text-base font-bold text-blue-500 mt-0.5">
                    {portRisk.portVol.toFixed(2)}%
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3">
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">分散降波红利</div>
                  <div className="font-mono text-base font-bold text-emerald-500 mt-0.5">
                    -{portRisk.diversificationBenefit.toFixed(2)}%
                  </div>
                </div>
                <div className="rounded-lg bg-purple-500/10 border border-purple-500/30 p-3">
                  <div className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold">组合参考夏普</div>
                  <div className="font-mono text-base font-bold text-purple-500 mt-0.5">
                    {portRisk.sharpe.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-500 leading-relaxed">
                波动损耗 (Variance Drain = σ²/2)：当前组合每年因波动被吃掉{' '}
                <strong className="text-amber-500">{portRisk.varianceDrain.toFixed(2)}%</strong>{' '}
                复利；对比“纯A股满仓”与“全天候四极”可直观看到跨资产低相关如何大幅推高夏普比率！
              </div>
            </div>
          </div>

          {/* 下半部分：费率复利侵蚀曲线 + 凯利最优仓位与回撤修复表 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    基金综合费率复利侵蚀模拟（0.20%低费ETF vs 1.50%高费基金）
                  </h3>
                  <p className="text-xs text-slate-500">
                    {feeYears} 年后多付出的费率与复利流失高达{' '}
                    <strong className="text-rose-500 font-mono">
                      ¥{Math.round(feeLossAmt).toLocaleString()} ({((feeLossAmt / Math.max(feeFinalLow, 1)) * 100).toFixed(1)}%)
                    </strong>
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span>毛年化%</span>
                  <input type="number" step={0.5} value={feeGrossReturn} onChange={(e) => setFeeGrossReturn(Number(e.target.value))} className="w-16 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 font-mono" />
                  <span>年限</span>
                  <input type="number" min={5} max={40} value={feeYears} onChange={(e) => setFeeYears(Math.max(5, Number(e.target.value)))} className="w-16 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="text-slate-500 block mb-0.5">初始投入(元)</label>
                  <input type="number" step={10000} value={feeInitial} onChange={(e) => setFeeInitial(Math.max(1000, Number(e.target.value)))} className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 font-mono" />
                </div>
                <div>
                  <label className="text-slate-500 block mb-0.5">低费档 (%)</label>
                  <input type="number" step={0.05} value={feeLowPct} onChange={(e) => setFeeLowPct(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 font-mono" />
                </div>
                <div>
                  <label className="text-slate-500 block mb-0.5">高费档 (%)</label>
                  <input type="number" step={0.1} value={feeHighPct} onChange={(e) => setFeeHighPct(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 font-mono" />
                </div>
              </div>
              <EChartBox option={feeChartOption} height={220} />
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  凯利公式仓位边界 & 回撤修复残酷数学表
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  f* = p - (1-p)/b · 机构实战普遍严守半凯利(0.5 f*)防参数误估破产
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>策略胜率 (p)</span>
                    <span className="font-mono font-bold text-blue-500">{kellyWinPct}%</span>
                  </div>
                  <input type="range" min={25} max={85} step={1} value={kellyWinPct} onChange={(e) => setKellyWinPct(Number(e.target.value))} className="w-full accent-blue-500" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>盈亏比 / 赔率 (b)</span>
                    <span className="font-mono font-bold text-emerald-500">{kellyOdds.toFixed(2)} : 1</span>
                  </div>
                  <input type="range" min={0.5} max={4.0} step={0.1} value={kellyOdds} onChange={(e) => setKellyOdds(Number(e.target.value))} className="w-full accent-emerald-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] border border-slate-200 dark:border-slate-800 p-3">
                  <div className="text-[11px] text-slate-500">理论全凯利上限 (f*)</div>
                  <div className="font-mono text-xl font-bold text-amber-500 mt-0.5">{fullKellyPct.toFixed(1)}%</div>
                </div>
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3">
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">机构稳健半凯利</div>
                  <div className="font-mono text-xl font-bold text-emerald-500 mt-0.5">{halfKellyPct.toFixed(1)}%</div>
                </div>
              </div>

              {/* 回撤与回本所需涨幅速查 */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-bold text-slate-500 mb-2">最大回撤 vs 回本所需涨幅对照</div>
                <div className="grid grid-cols-5 gap-1.5 text-center font-mono text-[11px]">
                  {[
                    ['-10%', '+11%'],
                    ['-20%', '+25%'],
                    ['-33%', '+50%'],
                    ['-50%', '+100%'],
                    ['-80%', '+400%'],
                  ].map(([dd, rec]) => (
                    <div key={dd} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] py-1.5 px-1">
                      <div className="text-rose-500 font-bold">{dd}</div>
                      <div className="text-[10px] text-slate-400">需涨</div>
                      <div className="text-emerald-500 font-bold">{rec}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 6: v7.0 固收 DV01/骑乘凸性 & Grinold IR/肥尾 CVaR ==================== */}
      {activeTab === 'fi_quant_v7' && (
        <div className="space-y-5">
          {/* 上半部：固收交易台 DV01 + 骑乘 Roll-Down + 正凸性精确曲线 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  固收交易台：DV01 · 骑乘 Roll-Down · 正凸性精算
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  拆解国债/长债 ETF (如 30Y 511090 / TLT) 的基点风险、静态骑乘与二阶凸性红利
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">持仓市值 (万元)</label>
                  <input
                    type="number"
                    step={100}
                    min={10}
                    value={fiNotionalWan}
                    onChange={(e) => setFiNotionalWan(Math.max(10, Number(e.target.value)))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">修正久期 (ModDur)</label>
                  <input
                    type="number"
                    step={0.5}
                    min={0.5}
                    max={30}
                    value={fiModDur}
                    onChange={(e) => setFiModDur(Math.max(0.5, Number(e.target.value)))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">债券凸性 (Convexity)</label>
                  <input
                    type="number"
                    step={20}
                    min={0}
                    max={800}
                    value={fiConvexity}
                    onChange={(e) => setFiConvexity(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">静态 Carry 息差 (%)</label>
                  <input
                    type="number"
                    step={0.1}
                    value={fiCarryPct}
                    onChange={(e) => setFiCarryPct(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>陡峭曲线年化骑乘下滑 (Roll-Down Δy)</span>
                  <span className="font-mono font-bold text-emerald-500">-{fiRollBp} bp</span>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={50}
                  step={1}
                  value={fiRollBp}
                  onChange={(e) => setFiRollBp(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>利率平行冲击情景 (Δy)</span>
                  <span className="font-mono font-bold text-pink-500">
                    {fiShockBp >= 0 ? '+' : ''}
                    {fiShockBp} bp
                  </span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={5}
                  value={fiShockBp}
                  onChange={(e) => setFiShockBp(Number(e.target.value))}
                  className="w-full accent-pink-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] p-2.5">
                  <div className="text-[10.5px] text-slate-500">美元久期 DV01 (每1bp)</div>
                  <div className="font-mono text-base font-bold text-blue-500 mt-0.5">
                    ¥{Math.round(fiDv01Yuan).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                  <div className="text-[10.5px] text-emerald-600 dark:text-emerald-400">横盘静态 Carry+骑乘</div>
                  <div className="font-mono text-base font-bold text-emerald-500 mt-0.5">
                    {fiStaticAnnualPct >= 0 ? '+' : ''}
                    {fiStaticAnnualPct.toFixed(2)}%
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] p-2.5">
                  <div className="text-[10.5px] text-slate-500">线性估算 vs 含凸性精确</div>
                  <div className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">
                    {fiLinearShockPct >= 0 ? '+' : ''}
                    {fiLinearShockPct.toFixed(2)}% →{' '}
                    <span className={fiExactShockPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                      {fiExactShockPct >= 0 ? '+' : ''}
                      {fiExactShockPct.toFixed(2)}%
                    </span>
                  </div>
                </div>
                <div className="rounded-lg border border-pink-500/30 bg-pink-500/10 p-2.5">
                  <div className="text-[10.5px] text-pink-600 dark:text-pink-400">
                    正凸性二阶红利 (+{fiConvexBoostPct.toFixed(2)}%)
                  </div>
                  <div className="font-mono text-base font-bold text-pink-500 mt-0.5">
                    {fiExactPnlWan >= 0 ? '+' : ''}
                    {fiExactPnlWan.toFixed(1)} 万元
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  正凸性“涨多跌少”非线性价格曲面 vs 线性久期切线 (-120bp ~ +120bp)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  二阶项 +0.5×Convexity×(Δy)² 恒为正：利率越剧烈波动，正凸性曲线向上偏离直线的免费红利越显著！
                </p>
              </div>
              <div className="mt-3">
                <EChartBox option={fiConvexChartOption} height={310} />
              </div>
            </div>
          </div>

          {/* 下半部：Grinold 量化基本定律 + 肥尾 Student-t CVaR 黑天鹅对比器 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Grinold 主动管理基本定律 (IR = TC × IC × √BR)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  量化核心宪法：直观对比“巴菲特高IC深度集中”与“文艺复兴/指增高广度高频”的数学等价性
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '巴菲特高IC集中', ic: 0.22, tc: 0.95, br: 16, te: 10 },
                  { label: '高频宽广度量化', ic: 0.04, tc: 0.82, br: 2500, te: 6 },
                  { label: '伪分散微盘陷阱(BR=2)', ic: 0.04, tc: 0.8, br: 2, te: 8 },
                ].map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setQIc(p.ic);
                      setQTc(p.tc);
                      setQBr(p.br);
                      setQTePct(p.te);
                    }}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] hover:border-purple-500/60 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="flex justify-between mb-0.5">
                    <span>预测信息系数 (IC，选股准确率相关度)</span>
                    <span className="font-mono font-bold text-purple-500">{qIc.toFixed(3)}</span>
                  </div>
                  <input type="range" min={0.01} max={0.25} step={0.005} value={qIc} onChange={(e) => setQIc(Number(e.target.value))} className="w-full accent-purple-500" />
                </div>
                <div>
                  <div className="flex justify-between mb-0.5">
                    <span>年化有效独立押注广度 (BR)</span>
                    <span className="font-mono font-bold text-blue-500">{qBr} 次/年 (√BR = {Math.sqrt(qBr).toFixed(1)})</span>
                  </div>
                  <input type="range" min={2} max={4000} step={2} value={qBr} onChange={(e) => setQBr(Number(e.target.value))} className="w-full accent-blue-500" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-slate-500 block mb-0.5">执行转化率 (TC: 0.5~1)</label>
                    <input type="number" step={0.05} min={0.2} max={1} value={qTc} onChange={(e) => setQTc(Math.min(1, Math.max(0.2, Number(e.target.value))))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1 font-mono" />
                  </div>
                  <div>
                    <label className="text-slate-500 block mb-0.5">主动跟踪误差 TE (%)</label>
                    <input type="number" step={0.5} min={1} max={20} value={qTePct} onChange={(e) => setQTePct(Math.max(1, Number(e.target.value)))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1 font-mono" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-lg bg-purple-500/10 border border-purple-500/30 p-3">
                  <div className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">理论信息比率 (IR)</div>
                  <div className="font-mono text-2xl font-bold text-purple-500 mt-0.5">{qIr.toFixed(2)}</div>
                </div>
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3">
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">预期年化超额 Alpha</div>
                  <div className="font-mono text-2xl font-bold text-emerald-500 mt-0.5">+{qAlphaPct.toFixed(1)}%</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  黑天鹅数学：高斯正态 99% VaR vs 金融真实肥尾 CVaR
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  揭示 1998 LTCM 与 2008 雷曼破产根源：在幂律肥尾分布(自由度 ν≈3)下，最惨 1% 尾部的平均单月毁灭远超正态幻觉！
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="flex justify-between mb-0.5">
                    <span>组合年化波动率 (σ)</span>
                    <span className="font-mono font-bold text-amber-500">{tailAnnVolPct}% (月波动 {monthlyVolPct.toFixed(2)}%)</span>
                  </div>
                  <input type="range" min={5} max={45} step={1} value={tailAnnVolPct} onChange={(e) => setTailAnnVolPct(Number(e.target.value))} className="w-full accent-amber-500" />
                </div>
                <div>
                  <div className="flex justify-between mb-0.5">
                    <span>肥尾自由度 ν（越小黑天鹅尾巴越肥：股市≈3.0~3.5）</span>
                    <span className="font-mono font-bold text-rose-500">ν = {tailDf.toFixed(1)}</span>
                  </div>
                  <input type="range" min={2.5} max={12} step={0.1} value={tailDf} onChange={(e) => setTailDf(Number(e.target.value))} className="w-full accent-rose-500" />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                {[
                  { label: '高斯正态 99% VaR (单月传统模型)', val: normalVar99Pct, color: 'bg-sky-500', text: 'text-sky-500' },
                  { label: '高斯正态 99% CVaR (正态尾部均值)', val: normalCvar99Pct, color: 'bg-amber-500', text: 'text-amber-500' },
                  { label: `金融真实肥尾 99% CVaR (Student-t ν=${tailDf.toFixed(1)})`, val: fatTailCvar99Pct, color: 'bg-rose-500', text: 'text-rose-500' },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300">{bar.label}</span>
                      <span className={`font-mono font-bold ${bar.text}`}>-{bar.val.toFixed(1)}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${bar.color} transition-all duration-300`}
                        style={{ width: `${Math.min(100, (bar.val / Math.max(fatTailCvar99Pct, 1)) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                <strong>真实肥尾警告：</strong>在 ν={tailDf.toFixed(1)} 的金融幂律肥尾下，黑天鹅 1% 极端月平均亏损（
                <strong className="font-mono">-{fatTailCvar99Pct.toFixed(1)}%</strong>）高达正态 VaR 幻觉的{' '}
                <strong className="font-mono">{tailShockRatio.toFixed(2)} 倍</strong>！这也是为什么高杠杆策略总在“万年一遇”的暴跌中灰飞烟灭。
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 7: v8.0/v10.0 双向 DCF & 逆向 DCF 估值建模台 ==================== */}
      {activeTab === 'dcf_v8' && (
        <DcfValuationEngine theme={theme} initialDcfMode={dcfInitialMode} />
      )}

      {/* ==================== TAB 8: v8.0 中美收益率曲线、倒挂与骑乘推演台 ==================== */}
      {activeTab === 'yield_curve_v8' && <YieldCurveEngine theme={theme} />}

      {/* ==================== TAB 9: v8.0 全天候定投复利 & 四大极端危机压力测试器 ==================== */}
      {activeTab === 'stress_dca_v8' && <PortfolioStressEngine theme={theme} />}

      {/* ==================== TAB 10: v13.0 金融核心 24 公式一页速查墙 ==================== */}
      {activeTab === 'formulas_v13' && <FormulaCheatSheet />}
    </div>
  );
};
