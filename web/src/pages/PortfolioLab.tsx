import React, { useState, useMemo, useEffect } from 'react';
import {
  PieChart,
  Sparkles,
  Scale,
  TrendingUp,
  ShieldAlert,
  RefreshCw,
  Copy,
  Check,
  Sliders,
  Activity,
  Compass,
  BookOpen,
  ArrowUpRight,
  Gauge,
  ClipboardList,
  AlertTriangle,
  Database,
} from 'lucide-react';
import { EChartBox } from '../components/EChartBox';
import {
  PORTFOLIO_ASSETS,
  PORTFOLIO_PRESETS,
  CORR_MATRIX_8X8,
  FUND_VALUATION_RULERS,
  FUND_12_CORE_PARAMS,
  analyzePortfolio,
  optimizeRiskParity,
  simulateTenYearPortfolio,
  evaluateFundValuation,
  type AssetKey,
  type WeightMap,
  type RebalanceMode,
} from '../data/portfolioLabEngine';
import type { NavTab } from '../types';

export type PortfolioHubTab = 'builder' | 'valuation' | 'fund_params' | 'stress_corr';

interface PortfolioLabProps {
  theme: 'dark' | 'light';
  initialSubTab?: PortfolioHubTab;
  onNavigateChapter: (chapterId: string) => void;
  onNavigateModule: (moduleId: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

const VALUATION_PRESETS = [
  { label: '低估冰点示例 (如熊市沪深300)', pePercentile: 16, peCurrent: 11.2, cn10yPct: 1.85, divYieldPct: 3.4, qdiiPremiumPct: 0.1 },
  { label: '高股息红利示例 (红利低波)', pePercentile: 38, peCurrent: 7.4, cn10yPct: 1.85, divYieldPct: 5.6, qdiiPremiumPct: 0.0 },
  { label: '高溢价追高警报 (热门QDII)', pePercentile: 82, peCurrent: 34.0, cn10yPct: 4.2, divYieldPct: 0.7, qdiiPremiumPct: 9.5 },
  { label: '泡沫顶峰示例 (2021核心资产)', pePercentile: 94, peCurrent: 52.0, cn10yPct: 3.2, divYieldPct: 0.9, qdiiPremiumPct: 0.2 },
];

export const PortfolioLab: React.FC<PortfolioLabProps> = ({
  theme,
  initialSubTab,
  onNavigateChapter,
  onNavigateModule,
  onNavigateTab,
}) => {
  const isDark = theme === 'dark';
  const [hubTab, setHubTab] = useState<PortfolioHubTab>(initialSubTab || 'builder');

  useEffect(() => {
    if (initialSubTab) setHubTab(initialSubTab);
  }, [initialSubTab]);

  // ==================== 模块 1：基金组合配置沙盘状态（纯 100% 权重比例） ====================
  const [activePresetId, setActivePresetId] = useState<string>('all_weather_cn');
  const [weightsA, setWeightsA] = useState<WeightMap>({ ...PORTFOLIO_PRESETS[0].weights });
  // 每个大类下用户可自由挑选具体落地中国基金代码！
  const [selectedFunds, setSelectedFunds] = useState<Record<AssetKey, string>>({
    cn_core: '510300',
    cn_div: '512890',
    us_tech: '513100',
    cn_bond: '511010',
    us_bond: 'QDII美债',
    gold: '159934',
    commodity: '159985',
    cash: '511990',
  });
  const [comparePresetId, setComparePresetId] = useState<string>('all_in_a_share');
  const [rebalMode, setRebalMode] = useState<RebalanceMode>('annual');
  const [builderChartTab, setBuilderChartTab] = useState<'nav' | 'risk'>('nav');
  const [copiedCard, setCopiedCard] = useState(false);

  // ==================== 模块 2：基金估值温度计状态 ====================
  const [pePercentile, setPePercentile] = useState(22);
  const [peCurrent, setPeCurrent] = useState(12.2);
  const [cn10yPct, setCn10yPct] = useState(1.85);
  const [divYieldPct, setDivYieldPct] = useState(3.2);
  const [qdiiPremiumPct, setQdiiPremiumPct] = useState(0.2);

  // ==================== 模块 3：12 大选基参数分组筛选 + 费率对比算盘 ====================
  const [paramGroup, setParamGroup] = useState<'全部' | '基础安全' | '费率与交易' | '风控绩效' | '主动与债基专属'>('全部');
  const [feeYears, setFeeYears] = useState(20);
  const [grossAnnualPct, setGrossAnnualPct] = useState(8.5);

  const rawSumA = useMemo(
    () => PORTFOLIO_ASSETS.reduce((acc, a) => acc + (weightsA[a.key] || 0), 0),
    [weightsA]
  );

  const comparePreset = useMemo(
    () => PORTFOLIO_PRESETS.find((p) => p.id === comparePresetId) || PORTFOLIO_PRESETS[7],
    [comparePresetId]
  );

  const analyticsA = useMemo(() => analyzePortfolio(weightsA), [weightsA]);
  const analyticsB = useMemo(() => analyzePortfolio(comparePreset.weights), [comparePreset]);

  // 结合用户挑选的具体基金精确计算加权年综合费率
  const exactWeightedFeePct = useMemo(() => {
    let fee = 0;
    PORTFOLIO_ASSETS.forEach((a, i) => {
      const chosen = a.funds.find((f) => f.code === selectedFunds[a.key]) || a.funds[0];
      fee += analyticsA.weights[i] * chosen.annualFeePct;
    });
    return fee;
  }, [analyticsA.weights, selectedFunds]);

  const btA = useMemo(() => simulateTenYearPortfolio(weightsA, rebalMode), [weightsA, rebalMode]);
  const btANoRebal = useMemo(() => simulateTenYearPortfolio(weightsA, 'never'), [weightsA]);
  const btB = useMemo(
    () => simulateTenYearPortfolio(comparePreset.weights, rebalMode),
    [comparePreset, rebalMode]
  );

  const valDiag = useMemo(
    () =>
      evaluateFundValuation({
        pePercentile,
        peCurrent,
        cn10yPct,
        divYieldPct,
        qdiiPremiumPct,
      }),
    [pePercentile, peCurrent, cn10yPct, divYieldPct, qdiiPremiumPct]
  );

  const handleApplyPreset = (presetId: string) => {
    const found = PORTFOLIO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setWeightsA({ ...found.weights });
  };

  const handleSliderChange = (key: AssetKey, val: number) => {
    setActivePresetId('custom');
    setWeightsA((prev) => ({ ...prev, [key]: val }));
  };

  const handleNormalizeTo100 = () => {
    if (rawSumA <= 0) return;
    const next: WeightMap = { ...weightsA };
    let allocated = 0;
    const nonZero = PORTFOLIO_ASSETS.filter((a) => (weightsA[a.key] || 0) > 0);
    PORTFOLIO_ASSETS.forEach((a) => {
      next[a.key] = 0;
    });
    nonZero.forEach((a, i) => {
      const pct =
        i === nonZero.length - 1
          ? 100 - allocated
          : Math.round(((weightsA[a.key] || 0) / rawSumA) * 100);
      next[a.key] = Math.max(0, pct);
      allocated += Math.max(0, pct);
    });
    setWeightsA(next);
  };

  const handleOptimizeRiskParity = () => {
    setActivePresetId('risk_parity_opt');
    setWeightsA(optimizeRiskParity(weightsA));
  };

  // ==================== ECharts 配置组 ====================
  const navCompareOption = useMemo(() => {
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 11.5 },
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 48, right: 16, top: 40, bottom: 26 },
      xAxis: { type: 'category', data: btA.labels, axisLabel: { color: textColor, fontSize: 10 } },
      yAxis: {
        type: 'value',
        scale: true,
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 10 },
      },
      series: [
        {
          name: '基金方案 A (含再平衡)',
          type: 'line',
          data: btA.navSeries,
          showSymbol: false,
          lineStyle: { width: 2.6, color: '#10B981' },
        },
        ...(rebalMode !== 'never'
          ? [
              {
                name: '方案 A (从不再平衡漂移)',
                type: 'line',
                data: btANoRebal.navSeries,
                showSymbol: false,
                lineStyle: { width: 1.5, color: '#D4A853', type: 'dashed' },
              },
            ]
          : []),
        {
          name: `对照 B (${comparePreset.name.split(' ')[0]})`,
          type: 'line',
          data: btB.navSeries,
          showSymbol: false,
          lineStyle: { width: 1.8, color: '#F43F5E', opacity: 0.85 },
        },
      ],
    };
  }, [isDark, btA, btANoRebal, btB, rebalMode, comparePreset.name]);

  const ddCompareOption = useMemo(() => {
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 11.5 },
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 48, right: 16, top: 34, bottom: 24 },
      xAxis: { type: 'category', data: btA.labels, axisLabel: { color: textColor, fontSize: 10 } },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 10, formatter: '{value}%' },
      },
      series: [
        {
          name: '方案 A 水下回撤%',
          type: 'line',
          data: btA.ddSeries,
          showSymbol: false,
          lineStyle: { width: 2, color: '#10B981' },
          areaStyle: { color: 'rgba(16,185,129,0.18)' },
        },
        {
          name: '对照 B 水下回撤%',
          type: 'line',
          data: btB.ddSeries,
          showSymbol: false,
          lineStyle: { width: 1.5, color: '#F43F5E' },
          areaStyle: { color: 'rgba(244,63,94,0.10)' },
        },
      ],
    };
  }, [isDark, btA, btB]);

  const riskContribOption = useMemo(() => {
    const textColor = isDark ? '#CBD5E1' : '#334155';
    const gridLine = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)';
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 11.5 },
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 48, right: 18, top: 38, bottom: 32 },
      xAxis: {
        type: 'category',
        data: PORTFOLIO_ASSETS.map((a) => a.shortName),
        axisLabel: { color: textColor, fontSize: 10.5 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 10, formatter: '{value}%' },
      },
      series: [
        {
          name: '资金权重 (%)',
          type: 'bar',
          barMaxWidth: 22,
          data: analyticsA.weights.map((v) => Number((v * 100).toFixed(1))),
          itemStyle: { color: '#38BDF8', borderRadius: [4, 4, 0, 0] },
        },
        {
          name: '真实波动风险贡献 (%)',
          type: 'bar',
          barMaxWidth: 22,
          data: analyticsA.riskContribs.map((v) => Number((v * 100).toFixed(1))),
          itemStyle: { color: '#F59E0B', borderRadius: [4, 4, 0, 0] },
        },
      ],
    };
  }, [isDark, analyticsA]);

  // ECharts：0°~100° 基金估值温度计仪表盘！
  const gaugeOption = useMemo(() => {
    return {
      series: [
        {
          type: 'gauge',
          startAngle: 205,
          endAngle: -25,
          min: 0,
          max: 100,
          splitNumber: 5,
          radius: '92%',
          center: ['50%', '58%'],
          axisLine: {
            lineStyle: {
              width: 14,
              color: [
                [0.25, '#10B981'],
                [0.45, '#22C55E'],
                [0.65, '#38BDF8'],
                [0.8, '#F59E0B'],
                [1, '#F43F5E'],
              ],
            },
          },
          pointer: {
            icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z',
            length: '55%',
            width: 8,
            offsetCenter: [0, '-12%'],
            itemStyle: { color: valDiag.zoneColor },
          },
          axisTick: { distance: -18, length: 5, lineStyle: { color: isDark ? '#475569' : '#CBD5E1' } },
          splitLine: { distance: -20, length: 10, lineStyle: { color: isDark ? '#64748B' : '#94A3B8', width: 2 } },
          axisLabel: { color: isDark ? '#94A3B8' : '#475569', distance: 20, fontSize: 10 },
          detail: {
            valueAnimation: true,
            formatter: '{value}°',
            color: valDiag.zoneColor,
            fontSize: 30,
            fontWeight: 800,
            offsetCenter: [0, '35%'],
          },
          title: {
            offsetCenter: [0, '62%'],
            color: isDark ? '#CBD5E1' : '#334155',
            fontSize: 11,
            fontWeight: 700,
          },
          data: [{ value: valDiag.temperature, name: '综合估值温度' }],
        },
      ],
    };
  }, [isDark, valDiag.temperature, valDiag.zoneColor]);

  const crisisBarOption = useMemo(() => {
    const textColor = isDark ? '#CBD5E1' : '#334155';
    const gridLine = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)';
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 11.5 },
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 50, right: 18, top: 38, bottom: 36 },
      xAxis: {
        type: 'category',
        data: analyticsA.crisisResults.map((c) => c.label),
        axisLabel: { color: textColor, fontSize: 10, interval: 0, rotate: 12 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 10, formatter: '{value}%' },
      },
      series: [
        {
          name: '基金方案 A 危机表现 (%)',
          type: 'bar',
          barMaxWidth: 26,
          data: analyticsA.crisisResults.map((c) => ({
            value: c.drawdownPct,
            itemStyle: { color: c.drawdownPct >= 0 ? '#10B981' : '#38BDF8', borderRadius: 4 },
          })),
        },
        {
          name: `对照 B (${comparePreset.name.split(' ')[0]})`,
          type: 'bar',
          barMaxWidth: 26,
          data: analyticsB.crisisResults.map((c) => ({
            value: c.drawdownPct,
            itemStyle: { color: 'rgba(244,63,94,0.72)', borderRadius: 4 },
          })),
        },
      ],
    };
  }, [isDark, analyticsA, analyticsB, comparePreset.name]);

  const regimeRadarOption = useMemo(() => {
    const textColor = isDark ? '#CBD5E1' : '#334155';
    const splitLineColor = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.1)';
    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 11.5 },
      },
      legend: { bottom: 0, textStyle: { color: textColor, fontSize: 11 } },
      radar: {
        radius: '62%',
        center: ['50%', '46%'],
        indicator: analyticsA.regimeScores.map((r) => ({ name: r.label, min: -2, max: 2 })),
        axisName: { color: textColor, fontSize: 10.5, fontWeight: 600 },
        axisLine: { lineStyle: { color: splitLineColor } },
        splitLine: { lineStyle: { color: splitLineColor } },
      },
      series: [
        {
          type: 'radar',
          data: [
            {
              value: analyticsA.regimeScores.map((r) => r.score),
              name: '基金方案 A',
              lineStyle: { color: '#10B981', width: 2 },
              itemStyle: { color: '#10B981' },
              areaStyle: { color: 'rgba(16,185,129,0.22)' },
            },
            {
              value: analyticsB.regimeScores.map((r) => r.score),
              name: '对照 B',
              lineStyle: { color: '#F43F5E', width: 1.5, type: 'dashed' },
              itemStyle: { color: '#F43F5E' },
              areaStyle: { color: 'rgba(244,63,94,0.08)' },
            },
          ],
        },
      ],
    };
  }, [isDark, analyticsA, analyticsB]);

  // 费率复利侵蚀测算（0.2% 宽基 ETF vs 1.5% 主动基金 vs 0.6% C类长持）
  const feeErosion = useMemo(() => {
    const r = grossAnnualPct / 100;
    const etfFinal = Math.pow(1 + r - 0.002, feeYears) * 100;
    const cClassFinal = Math.pow(1 + r - 0.006, feeYears) * 100;
    const activeFinal = Math.pow(1 + r - 0.015, feeYears) * 100;
    return {
      etfFinal,
      cClassFinal,
      activeFinal,
      gapPct: ((etfFinal - activeFinal) / etfFinal) * 100,
    };
  }, [feeYears, grossAnnualPct]);

  const filteredParams = useMemo(() => {
    if (paramGroup === '全部') return FUND_12_CORE_PARAMS;
    return FUND_12_CORE_PARAMS.filter((p) => p.group === paramGroup);
  }, [paramGroup]);

  const shareCardText = useMemo(() => {
    const lines = [
      `【FinData Terminal · 国内基金与大类资产配比卡（100% 权重比例 · 无金额隐私）】`,
      `• 模拟 10 年年化：${(btA.cagr * 100).toFixed(2)}% | 波动：${(btA.annVol * 100).toFixed(2)}% | 夏普：${btA.sharpe.toFixed(2)} | 最大回撤：${(btA.maxDd * 100).toFixed(1)}%`,
      `• 组合加权年运作费率：${exactWeightedFeePct.toFixed(2)}%/年 | 分散降波乘数：${analyticsA.divRatio.toFixed(2)}x`,
      `• 具体基金配比清单（合计 100%）：`,
      ...PORTFOLIO_ASSETS.map((a, i) => {
        const wPct = analyticsA.weights[i] * 100;
        if (wPct < 0.5) return null;
        const chosen = a.funds.find((f) => f.code === selectedFunds[a.key]) || a.funds[0];
        const rPct = analyticsA.riskContribs[i] * 100;
        return `  - [${chosen.code}] ${chosen.name} (${chosen.otcRef})：权重 ${wPct.toFixed(1)}% | 真实风险贡献 ${rPct.toFixed(1)}% | 年费 ${chosen.annualFeePct}%`;
      }).filter(Boolean),
      `（自定义调参与估值温度计：https://lucky-bqr.github.io/fin-data-academy/）`,
    ];
    return lines.join('\n');
  }, [btA, exactWeightedFeePct, analyticsA, selectedFunds]);

  const handleCopyShareCard = async () => {
    try {
      await navigator.clipboard.writeText(shareCardText);
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 1800);
    } catch {
      // 忽略剪贴板权限受限
    }
  };

  const rebalBonusBps = Math.round((btA.cagr - btANoRebal.cagr) * 10000);

  return (
    <div className="space-y-5">
      {/* 顶部独立大类指挥横幅 */}
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-[#0E1329] via-[#151E3E] to-[#0B101D] p-4 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/35 px-2.5 py-0.5 text-[11px] font-bold text-indigo-300">
              <PieChart className="w-3.5 h-3.5" />
              独立一级大类 · 国内基金估值、选基参数与大类组合配置实验室（纯比例 · 零隐私）
            </div>
            <h1 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight">
              国内基金估值温度计、12 大选基排雷参数与买方组合配置沙盘
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              一站式解决普通人买基金三大核心难题：① 怎么配（16 只真实场内/场外基金自由组合 + 一键风险平价）；② 怎么判低估高估（0~100° 估值温度计 + 8 大赛道估值尺）；③ 怎么选基防踩坑（12 大核心参数与费率复利算盘）。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => onNavigateModule('cn_funds_allocation')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 px-3.5 py-2 text-xs font-bold text-white shadow transition"
            >
              <Database className="w-3.5 h-3.5" />
              表27 基金估值词典 (28条)
            </button>
            <button
              onClick={() => onNavigateChapter('ch21')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-3 py-2 text-xs font-semibold text-white transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-300" />
              Ch21 大类配置
            </button>
            <button
              onClick={handleCopyShareCard}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-2 text-xs font-bold text-emerald-200 transition"
            >
              {copiedCard ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCard ? '已复制配比卡' : '复制纯比例配比卡'}
            </button>
          </div>
        </div>
      </div>

      {/* 4 大工作区主切换导航栏（手机单行丝滑横滑） */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-2 shadow-sm">
        <div className="flex overflow-x-auto no-scrollbar items-center gap-1.5">
          {(
            [
              ['builder', '01 · 16只国内真实基金组合沙盘 & A/B PK', PieChart],
              ['valuation', '02 · 基金低估/高估温度计 & 8赛道估值尺', Gauge],
              ['fund_params', '03 · 选基 12 大核心参数排雷 & 费率算盘', ClipboardList],
              ['stress_corr', '04 · 5大危机压测 · 6象限雷达 & 相关性', ShieldAlert],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setHubTab(id)}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                hubTab === id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ==================== 工作区 01：16 只国内真实基金自由配置台 + 8 大师预设 + A/B 回测 ==================== */}
      {hubTab === 'builder' && (
        <div className="space-y-4">
          {/* 8 套大师预设条 + 对照 B 选择 */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-3.5 shadow-sm space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-indigo-500" />
                一键载入 8 套经典大类基金配置流派（也可在下方任选具体 ETF/联接基金自由微调）
              </span>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  onClick={handleOptimizeRiskParity}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition"
                >
                  <Sparkles className="w-3 h-3" />
                  一键自动优化风险平价
                </button>
                <span className="text-slate-500">对照 B：</span>
                <select
                  value={comparePresetId}
                  onChange={(e) => setComparePresetId(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  {PORTFOLIO_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PORTFOLIO_PRESETS.map((p) => {
                const active = activePresetId === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => handleApplyPreset(p.id)}
                    className={`text-left rounded-xl border p-2.5 transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-500/12 ring-1 ring-indigo-500/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] hover:border-indigo-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11.5px] font-bold text-slate-900 dark:text-white truncate">
                        {p.name.split(' (')[0]}
                      </span>
                      <span className="rounded bg-indigo-500/15 px-1.5 py-0.2 text-[9.5px] font-bold text-indigo-600 dark:text-indigo-300 shrink-0">
                        {p.tag}
                      </span>
                    </div>
                    <p className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {p.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* 左 5 列：8 大基金腿具体标的切换 + 比例滑杆 */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-indigo-500" />
                  具体国内基金挑选 & 比例调配
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md ${
                      rawSumA === 100
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    合计 {rawSumA}%
                  </span>
                  {rawSumA !== 100 && (
                    <button
                      onClick={handleNormalizeTo100}
                      className="rounded-md bg-indigo-600 hover:bg-indigo-500 px-2 py-0.5 text-[10.5px] font-bold text-white transition"
                    >
                      归一100%
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                {PORTFOLIO_ASSETS.map((a, idx) => {
                  const rawPct = weightsA[a.key] || 0;
                  const normPct = analyticsA.weights[idx] * 100;
                  const riskPct = analyticsA.riskContribs[idx] * 100;
                  const chosenFund = a.funds.find((f) => f.code === selectedFunds[a.key]) || a.funds[0];
                  return (
                    <div
                      key={a.key}
                      className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/60 dark:bg-[#080D18] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: a.color }} />
                          <span className="font-bold text-slate-800 dark:text-slate-100 truncate">{a.name}</span>
                        </div>
                        <div className="font-mono text-[11px] shrink-0 tabular-nums">
                          <span className="font-bold text-slate-900 dark:text-white">{normPct.toFixed(0)}%</span>
                          <span className="text-amber-500 ml-1.5 text-[10px]">(风{riskPct.toFixed(0)}%)</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={chosenFund.code}
                          onChange={(e) =>
                            setSelectedFunds((prev) => ({ ...prev, [a.key]: e.target.value }))
                          }
                          className="flex-1 min-w-0 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                        >
                          {a.funds.map((f) => (
                            <option key={f.code} value={f.code}>
                              [{f.code}] {f.name} · 年费{f.annualFeePct}%
                            </option>
                          ))}
                        </select>
                        <span className="font-mono text-[10px] text-slate-400 shrink-0 hidden sm:inline">
                          {chosenFund.otcRef.split(' / ')[0]}
                        </span>
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={rawPct}
                        onChange={(e) => handleSliderChange(a.key, Number(e.target.value))}
                        className="w-full accent-indigo-500 h-1.5"
                      />
                    </div>
                  );
                })}
              </div>

              {/* 再平衡模式 */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                    <RefreshCw className="w-3.5 h-3.5 text-emerald-500" />
                    再平衡纪律
                  </span>
                  {rebalMode !== 'never' && (
                    <span className="font-mono text-[10.5px] text-emerald-500 font-bold">
                      10年调仓 {btA.rebalCount} 次 · 红利 {rebalBonusBps >= 0 ? `+${rebalBonusBps}` : rebalBonusBps}bp/年
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['annual', '年度定期再平衡'],
                      ['semiannual', '半年度再平衡'],
                      ['threshold5', '偏离 ±5% 触发'],
                      ['never', '从不再平衡(漂移)'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setRebalMode(id)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                        rebalMode === id
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 右 7 列：6 项实时 PK KPI + 净值回测 vs 风险贡献切换 */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    label: '10年实测年化',
                    val: `${(btA.cagr * 100).toFixed(1)}%`,
                    sub: `对照B ${(btB.cagr * 100).toFixed(1)}%`,
                    cls: btA.cagr >= btB.cagr ? 'text-emerald-500' : 'text-amber-500',
                  },
                  {
                    label: '10年最大回撤',
                    val: `${(btA.maxDd * 100).toFixed(1)}%`,
                    sub: `对照B ${(btB.maxDd * 100).toFixed(1)}%`,
                    cls: Math.abs(btA.maxDd) <= 0.15 ? 'text-emerald-500' : 'text-rose-500',
                  },
                  {
                    label: '夏普 / 卡玛比率',
                    val: `${btA.sharpe.toFixed(2)} / ${btA.calmar.toFixed(2)}`,
                    sub: `对照B ${btB.sharpe.toFixed(2)} / ${btB.calmar.toFixed(2)}`,
                    cls: 'text-sky-500',
                  },
                  {
                    label: '组合加权年费率',
                    val: `${exactWeightedFeePct.toFixed(2)}%`,
                    sub: '对比主动基 1.50%/年',
                    cls: exactWeightedFeePct <= 0.4 ? 'text-emerald-500' : 'text-amber-500',
                  },
                  {
                    label: '年化波动率',
                    val: `${(btA.annVol * 100).toFixed(1)}%`,
                    sub: `对照B ${(btB.annVol * 100).toFixed(1)}%`,
                    cls: btA.annVol <= btB.annVol ? 'text-emerald-500' : 'text-rose-500',
                  },
                  {
                    label: '分散降波乘数',
                    val: `${analyticsA.divRatio.toFixed(2)}x`,
                    sub: '越高抗风险能力越强',
                    cls: analyticsA.divRatio >= 1.4 ? 'text-indigo-500' : 'text-amber-500',
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-3 shadow-sm"
                  >
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">{k.label}</div>
                    <div className={`mt-1 font-mono text-base font-bold tabular-nums whitespace-nowrap ${k.cls}`}>
                      {k.val}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-slate-400 truncate">{k.sub}</div>
                  </div>
                ))}
              </div>

              <div className="flex gap-1.5">
                <button
                  onClick={() => setBuilderChartTab('nav')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 px-3 text-xs font-bold transition ${
                    builderChartTab === 'nav'
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  10年净值曲线 & 水下回撤 PK
                </button>
                <button
                  onClick={() => setBuilderChartTab('risk')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 px-3 text-xs font-bold transition ${
                    builderChartTab === 'risk'
                      ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5" />
                  资金占比 vs 真实风险贡献 (风险平价真相)
                </button>
              </div>

              {builderChartTab === 'nav' ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        10 年跨宏观周期净值 PK（起步 100，含 2018/2020/2022/2024）
                      </span>
                      <span className="font-mono text-[11px] font-bold text-emerald-500">
                        期末净值 A: {btA.finalNav.toFixed(1)} vs B: {btB.finalNav.toFixed(1)}
                      </span>
                    </div>
                    <EChartBox option={navCompareOption} height={265} />
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100 mb-1">
                      动态水下回撤对比 (%)
                    </div>
                    <EChartBox option={ddCompareOption} height={165} />
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      为什么经典 60/40 其实被股票绑架了 88% 风险？点「一键优化风险平价」立见奇迹！
                    </div>
                    <button
                      onClick={handleOptimizeRiskParity}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition"
                    >
                      <Sparkles className="w-3 h-3" /> 一键拉齐黄色风险柱
                    </button>
                  </div>
                  <EChartBox option={riskContribOption} height={310} />
                </div>
              )}

              {/* 资产权重彩条 + 纯比例清单预览 */}
              <div className="rounded-2xl border border-emerald-500/30 bg-[#070B14] overflow-hidden shadow-sm">
                <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 text-xs">
                  <span className="font-mono text-emerald-400 font-bold">
                    当前具体基金配比单（纯百分比 · 零金额隐私 · 可直接复制给朋友）
                  </span>
                  <button
                    onClick={handleCopyShareCard}
                    className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 hover:border-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-200 transition"
                  >
                    {copiedCard ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCard ? '已复制' : '复制配比单'}
                  </button>
                </div>
                <pre className="p-3.5 overflow-x-auto text-[11px] leading-relaxed font-mono text-slate-200 whitespace-pre-wrap">
                  {shareCardText}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 工作区 02：基金低估/高估温度计交互诊断器 & 8 大赛道估值尺 ==================== */}
      {hubTab === 'valuation' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* 左 7 列：5 大实时估值参数滑杆 + 4 个典型情景一键演示 */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-4">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-emerald-500" />
                  互动式「基金/指数低估与高估温度计」测算台
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  把从理杏仁/集思录查到的 5 个客观数据拖进去，1 秒给出 0°~100° 估值温度与科学定投倍率建议！
                </p>
              </div>

              {/* 4 个快速情景示例 */}
              <div className="flex flex-wrap gap-1.5">
                {VALUATION_PRESETS.map((vp) => (
                  <button
                    key={vp.label}
                    onClick={() => {
                      setPePercentile(vp.pePercentile);
                      setPeCurrent(vp.peCurrent);
                      setCn10yPct(vp.cn10yPct);
                      setDivYieldPct(vp.divYieldPct);
                      setQdiiPremiumPct(vp.qdiiPremiumPct);
                    }}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] hover:border-indigo-500 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition"
                  >
                    {vp.label}
                  </button>
                ))}
              </div>

              <div className="space-y-3.5 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      ① PE/PB 近 10 年历史估值百分位 (越低越便宜！)
                    </span>
                    <span className="font-mono font-bold text-indigo-500">{pePercentile}% 分位</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={99}
                    value={pePercentile}
                    onChange={(e) => setPePercentile(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">② 当前指数 PE-TTM (倍)</span>
                      <span className="font-mono font-bold text-sky-500">{peCurrent.toFixed(1)}x (E/P {(100 / peCurrent).toFixed(1)}%)</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={65}
                      step={0.5}
                      value={peCurrent}
                      onChange={(e) => setPeCurrent(Number(e.target.value))}
                      className="w-full accent-sky-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">③ 10 年国债收益率锚 (%)</span>
                      <span className="font-mono font-bold text-emerald-500">{cn10yPct.toFixed(2)}%</span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={5.5}
                      step={0.05}
                      value={cn10yPct}
                      onChange={(e) => setCn10yPct(Number(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">④ 指数当前股息率 (%)</span>
                      <span className="font-mono font-bold text-amber-500">{divYieldPct.toFixed(1)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={8.5}
                      step={0.1}
                      value={divYieldPct}
                      onChange={(e) => setDivYieldPct(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">⑤ 场内实时溢价率 (QDII 必看!)</span>
                      <span className={`font-mono font-bold ${qdiiPremiumPct >= 3 ? 'text-rose-500' : 'text-slate-400'}`}>
                        +{qdiiPremiumPct.toFixed(1)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={18}
                      step={0.2}
                      value={qdiiPremiumPct}
                      onChange={(e) => setQdiiPremiumPct(Number(e.target.value))}
                      className="w-full accent-rose-500"
                    />
                  </div>
                </div>
              </div>

              {valDiag.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.06] p-3 space-y-1 text-xs">
                  {valDiag.warnings.map((w) => (
                    <div key={w} className="flex items-start gap-1.5 text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 右 5 列：ECharts 0°~100° 估值温度计 + 实操定投指令卡 */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3">
              <EChartBox option={gaugeOption} height={210} />

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#080D18] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold" style={{ color: valDiag.zoneColor }}>
                    {valDiag.zoneLabel}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
                    ERP {valDiag.erpPct >= 0 ? `+${valDiag.erpPct}%` : `${valDiag.erpPct}%`}
                  </span>
                </div>
                <div className="inline-block rounded-lg px-2.5 py-1 text-xs font-bold text-slate-950" style={{ backgroundColor: valDiag.zoneColor }}>
                  建议动作：{valDiag.dcaMultiplier}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {valDiag.actionSummary}
                </p>
              </div>
            </div>
          </div>

          {/* 8 大国内基金赛道专属估值标尺矩阵（绝不能全用同一把 PE 尺子！） */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                小白必背：国内 8 大类基金「专属低估/高估估值标尺」对照全表
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                千万别拿 PE 一把尺子去量所有基金！周期看 PB、红利看股息利差、债基看利率分位与久期、黄金看实际利率！
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                    <th className="py-2 pr-3">基金赛道</th>
                    <th className="py-2 pr-3">核心估值尺</th>
                    <th className="py-2 pr-3 text-emerald-500">低估机会区</th>
                    <th className="py-2 pr-3 text-rose-500">高估警戒区</th>
                    <th className="py-2">最致命看错陷阱</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {FUND_VALUATION_RULERS.map((r) => (
                    <tr key={r.track} className="align-top">
                      <td className="py-2.5 pr-3 font-bold text-slate-900 dark:text-white">
                        <div>{r.track}</div>
                        <div className="font-mono text-[10px] font-normal text-indigo-500 mt-0.5">{r.sampleFunds}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-200 font-medium">{r.primaryMetric}</td>
                      <td className="py-2.5 pr-3 text-emerald-700 dark:text-emerald-400">{r.cheapZone}</td>
                      <td className="py-2.5 pr-3 text-rose-600 dark:text-rose-400">{r.expensiveZone}</td>
                      <td className="py-2.5 text-amber-700 dark:text-amber-300">{r.wrongMetricTrap}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 工作区 03：国内选基 12 大核心参数排雷 + 费率侵蚀算盘 ==================== */}
      {hubTab === 'fund_params' && (
        <div className="space-y-5">
          {/* 交互式：0.2% 宽基 ETF vs 0.6% C类长持 vs 1.5% 主动基金复利侵蚀算盘 */}
          <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/[0.07] via-indigo-500/[0.04] to-transparent p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  震撼实测：基金年费率差 1.3%，长期复利会悄悄吞掉多少财富？（起始净值 100）
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  费率是金融世界里唯一 100% 确定能提前锁定的超额收益——拖动年限看看 0.2% ETF 与 1.5% 主动基金的惊人剪刀差！
                </p>
              </div>
              <span className="rounded-full bg-rose-500/15 border border-rose-500/35 px-3 py-1 font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                {feeYears} 年高费率白白吞噬 -{feeErosion.gapPct.toFixed(1)}% 最终财富！
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 space-y-2.5 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>长期持有年限</span>
                    <span className="font-mono font-bold text-indigo-500">{feeYears} 年</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={30}
                    value={feeYears}
                    onChange={(e) => setFeeYears(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>假设费前长期年化回报</span>
                    <span className="font-mono font-bold text-emerald-500">{grossAnnualPct.toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={14}
                    step={0.5}
                    value={grossAnnualPct}
                    onChange={(e) => setGrossAnnualPct(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>
              </div>

              <div className="md:col-span-7 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-emerald-500/35 bg-white dark:bg-[#0D1321] p-3 text-center">
                  <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">低费宽基 ETF (0.2%)</div>
                  <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">
                    {feeErosion.etfFinal.toFixed(1)}
                  </div>
                  <div className="text-[10px] text-slate-400">最省费率王者</div>
                </div>
                <div className="rounded-xl border border-amber-500/35 bg-white dark:bg-[#0D1321] p-3 text-center">
                  <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400">长拿 C 类/老指数 (0.6%)</div>
                  <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">
                    {feeErosion.cClassFinal.toFixed(1)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    少赚 {(feeErosion.etfFinal - feeErosion.cClassFinal).toFixed(1)}
                  </div>
                </div>
                <div className="rounded-xl border border-rose-500/35 bg-white dark:bg-[#0D1321] p-3 text-center">
                  <div className="text-[11px] font-bold text-rose-600 dark:text-rose-400">高费主动管理基 (1.5%)</div>
                  <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">
                    {feeErosion.activeFinal.toFixed(1)}
                  </div>
                  <div className="text-[10px] text-rose-500">
                    净少赚 {(feeErosion.etfFinal - feeErosion.activeFinal).toFixed(1)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 12 大选基核心参数分类筛选 + 卡片网格 */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                打开支付宝 / 天天基金 / 券商 App 挑基金必核的「12 大硬核参数」
              </h3>
              <div className="flex overflow-x-auto no-scrollbar gap-1.5">
                {(['全部', '基础安全', '费率与交易', '风控绩效', '主动与债基专属'] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setParamGroup(g)}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      paramGroup === g
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredParams.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                        {p.group}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 truncate">{p.en}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{p.name}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{p.meaning}</p>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11.5px]">
                    <div className="rounded-lg bg-emerald-500/[0.08] border border-emerald-500/25 px-2.5 py-1.5 text-emerald-700 dark:text-emerald-300">
                      <strong>优选标准：</strong>
                      {p.goodRange}
                    </div>
                    <div className="rounded-lg bg-rose-500/[0.07] border border-rose-500/25 px-2.5 py-1.5 text-rose-700 dark:text-rose-300">
                      <strong>避雷红线：</strong>
                      {p.redFlag}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 工作区 04：5 大危机压测 + 6 象限雷达 + 8×8 相关性矩阵 ==================== */}
      {hubTab === 'stress_corr' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 mb-1">
                当前基金组合（方案 A）vs 对照 B · 五大历史极端危机压力测试
              </div>
              <EChartBox option={crisisBarOption} height={300} />
            </div>

            <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm space-y-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                六大宏观象限全天候体检雷达 (-2脆弱 ~ +2极强)
              </div>
              <EChartBox option={regimeRadarOption} height={260} />
              <div className="text-[11px] text-slate-500 leading-relaxed">
                若雷达图在「滞胀双杀」明显凹陷，说明组合缺少<strong>黄金 ETF 或商品期货 ETF 抗通胀腿</strong>！
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-500" />
                8 大基金大类长期相关性矩阵（绿色负相关/低相关 = 绝佳组合降波搭档）
              </span>
              <button
                onClick={() => onNavigateTab('quant')}
                className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline"
              >
                去量化交易学院跑真实 ETF 轮动代码 <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-center font-mono text-[11px] border-collapse">
                <thead>
                  <tr>
                    <th className="p-1.5 text-left text-slate-500">资产类别</th>
                    {PORTFOLIO_ASSETS.map((a) => (
                      <th key={a.key} className="p-1.5 text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap">
                        {a.shortName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PORTFOLIO_ASSETS.map((rowA, i) => (
                    <tr key={rowA.key} className="border-t border-slate-100 dark:border-slate-800/80">
                      <td className="p-1.5 text-left font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {rowA.shortName}
                      </td>
                      {CORR_MATRIX_8X8[i].map((val, j) => {
                        const bg =
                          i === j
                            ? 'bg-slate-200/70 dark:bg-slate-800 text-slate-400'
                            : val < 0
                              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold'
                              : val >= 0.6
                                ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold'
                                : 'text-slate-600 dark:text-slate-300';
                        return (
                          <td key={j} className={`p-1.5 rounded ${bg}`}>
                            {val.toFixed(2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
