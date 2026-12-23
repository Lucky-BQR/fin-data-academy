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
  Search,
  Plus,
  Trash2,
  Store,
  X,
  CheckCircle2,
} from 'lucide-react';
import { EChartBox } from '../components/EChartBox';
import {
  CN_FUND_CATALOG,
  FUND_CAMPS,
  CAMP_COLORS,
  CUSTOM_FUND_PROFILES,
  type CnFundSpec,
  type FundCamp,
} from '../data/cnFundCatalog';
import {
  PORTFOLIO_ASSETS,
  CORR_MATRIX_8X8,
  FUND_VALUATION_RULERS,
  FUND_12_CORE_PARAMS,
  FUND_BASKET_PRESETS,
  presetToBasket,
  analyzeBasket,
  optimizeBasketRiskParity,
  simulateTenYearBasket,
  evaluateFundValuation,
  getFundAnnVol,
  type BasketEntry,
  type RebalanceMode,
} from '../data/portfolioLabEngine';
import type { NavTab } from '../types';

export type PortfolioHubTab = 'builder' | 'catalog' | 'valuation' | 'fund_params' | 'stress_corr';

interface PortfolioLabProps {
  theme: 'dark' | 'light';
  initialSubTab?: PortfolioHubTab;
  onNavigateChapter: (chapterId: string) => void;
  onNavigateModule: (moduleId: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

const CUSTOM_FUNDS_STORAGE_KEY = 'findata_custom_funds_v20';

const VALUATION_PRESETS = [
  { label: '低估冰点示例 (如熊市沪深300)', pePercentile: 16, peCurrent: 11.2, cn10yPct: 1.85, divYieldPct: 3.4, qdiiPremiumPct: 0.1 },
  { label: '高股息红利示例 (红利低波)', pePercentile: 38, peCurrent: 7.4, cn10yPct: 1.85, divYieldPct: 5.6, qdiiPremiumPct: 0.0 },
  { label: '高溢价追高警报 (热门QDII)', pePercentile: 82, peCurrent: 34.0, cn10yPct: 4.2, divYieldPct: 0.7, qdiiPremiumPct: 9.5 },
  { label: '泡沫顶峰示例 (2021核心资产)', pePercentile: 94, peCurrent: 52.0, cn10yPct: 3.2, divYieldPct: 0.9, qdiiPremiumPct: 0.2 },
];

function loadCustomFunds(): CnFundSpec[] {
  try {
    const raw = localStorage.getItem(CUSTOM_FUNDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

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

  // ==================== 自定义任意 6 位基金库（仅存本地浏览器，零隐私外传） ====================
  const [customFunds, setCustomFunds] = useState<CnFundSpec[]>(() => loadCustomFunds());
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customCode, setCustomCode] = useState('');
  const [customName, setCustomName] = useState('');
  const [customProfileId, setCustomProfileId] = useState(CUSTOM_FUND_PROFILES[0].id);
  const [customFee, setCustomFee] = useState('0.50');
  const [customOtcNote, setCustomOtcNote] = useState('');
  const [customError, setCustomError] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_FUNDS_STORAGE_KEY, JSON.stringify(customFunds));
    } catch {
      // 忽略本地存储空间受限
    }
  }, [customFunds]);

  const allFunds = useMemo(() => [...customFunds, ...CN_FUND_CATALOG], [customFunds]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  // ==================== 工作区 01：动态 N 基金组合配置沙盘状态（纯 100% 权重比例） ====================
  const [activePresetId, setActivePresetId] = useState<string>('all_weather_cn');
  const [basketA, setBasketA] = useState<BasketEntry[]>(() => presetToBasket(FUND_BASKET_PRESETS[0]));
  const [comparePresetId, setComparePresetId] = useState<string>('all_in_a_share');
  const [rebalMode, setRebalMode] = useState<RebalanceMode>('annual');
  const [builderChartTab, setBuilderChartTab] = useState<'nav' | 'risk'>('nav');
  const [copiedCard, setCopiedCard] = useState(false);

  // ==================== 工作区 02：85+ 全市场基金超市筛选状态 ====================
  const [catalogCamp, setCatalogCamp] = useState<'全部' | FundCamp>('全部');
  const [catalogRisk, setCatalogRisk] = useState<'全部' | CnFundSpec['riskLevel']>('全部');
  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogSort, setCatalogSort] = useState<'default' | 'fee_asc' | 'vol_asc' | 'ret_desc'>('default');

  // ==================== 工作区 03：基金估值温度计状态 ====================
  const [valTargetName, setValTargetName] = useState<string>('沪深300 / 自定义目标指数');
  const [pePercentile, setPePercentile] = useState(22);
  const [peCurrent, setPeCurrent] = useState(12.2);
  const [cn10yPct, setCn10yPct] = useState(1.85);
  const [divYieldPct, setDivYieldPct] = useState(3.2);
  const [qdiiPremiumPct, setQdiiPremiumPct] = useState(0.2);

  // ==================== 工作区 04：12 大选基参数分组筛选 + 费率对比算盘 ====================
  const [paramGroup, setParamGroup] = useState<'全部' | '基础安全' | '费率与交易' | '风控绩效' | '主动与债基专属'>('全部');
  const [feeYears, setFeeYears] = useState(20);
  const [grossAnnualPct, setGrossAnnualPct] = useState(8.5);

  const basketFundIds = useMemo(() => new Set(basketA.map((b) => b.fund.id)), [basketA]);
  const rawSumA = useMemo(() => basketA.reduce((acc, b) => acc + (b.weight || 0), 0), [basketA]);

  const comparePreset = useMemo(
    () => FUND_BASKET_PRESETS.find((p) => p.id === comparePresetId) || FUND_BASKET_PRESETS[FUND_BASKET_PRESETS.length - 1],
    [comparePresetId]
  );
  const basketB = useMemo(() => presetToBasket(comparePreset), [comparePreset]);

  const analyticsA = useMemo(() => analyzeBasket(basketA), [basketA]);
  const analyticsB = useMemo(() => analyzeBasket(basketB), [basketB]);

  const btA = useMemo(() => simulateTenYearBasket(basketA, rebalMode), [basketA, rebalMode]);
  const btANoRebal = useMemo(() => simulateTenYearBasket(basketA, 'never'), [basketA]);
  const btB = useMemo(() => simulateTenYearBasket(basketB, rebalMode), [basketB, rebalMode]);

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

  // 基金超市实时筛选排序
  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    let list = allFunds.filter((f) => {
      if (catalogCamp !== '全部' && f.camp !== catalogCamp) return false;
      if (catalogRisk !== '全部' && f.riskLevel !== catalogRisk) return false;
      if (!q) return true;
      return (
        f.code.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q) ||
        f.subTrack.toLowerCase().includes(q) ||
        f.otcRef.toLowerCase().includes(q) ||
        f.camp.toLowerCase().includes(q) ||
        f.note.toLowerCase().includes(q)
      );
    });
    if (catalogSort === 'fee_asc') {
      list = [...list].sort((a, b) => a.annualFeePct - b.annualFeePct);
    } else if (catalogSort === 'vol_asc') {
      list = [...list].sort((a, b) => getFundAnnVol(a) - getFundAnnVol(b));
    } else if (catalogSort === 'ret_desc') {
      list = [...list].sort((a, b) => b.expReturn - a.expReturn);
    }
    return list;
  }, [allFunds, catalogCamp, catalogRisk, catalogQuery, catalogSort]);

  const campCounts = useMemo(() => {
    const map: Record<string, number> = { 全部: allFunds.length };
    FUND_CAMPS.forEach((c) => {
      map[c] = allFunds.filter((f) => f.camp === c).length;
    });
    return map;
  }, [allFunds]);

  // ==================== 交互事件函数 ====================
  const handleApplyPreset = (presetId: string) => {
    const found = FUND_BASKET_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setBasketA(presetToBasket(found));
  };

  const handleWeightChange = (fundId: string, val: number) => {
    setActivePresetId('custom');
    const safeVal = Math.max(0, Math.min(100, Math.round(val)));
    setBasketA((prev) => prev.map((b) => (b.fund.id === fundId ? { ...b, weight: safeVal } : b)));
  };

  const handleAddFundToBasket = (fund: CnFundSpec) => {
    if (basketFundIds.has(fund.id)) {
      showToast(`[${fund.code}] ${fund.name} 已在当前组合中`);
      return;
    }
    setActivePresetId('custom');
    setBasketA((prev) => [...prev, { fund, weight: 10 }]);
    showToast(`已将 [${fund.code}] ${fund.name} 加入组合（默认 +10%，可在沙盘一键归一）`);
  };

  const handleRemoveFundFromBasket = (fundId: string) => {
    if (basketA.length <= 1) {
      showToast('组合中至少保留 1 只基金');
      return;
    }
    setActivePresetId('custom');
    setBasketA((prev) => prev.filter((b) => b.fund.id !== fundId));
  };

  const handleNormalizeTo100 = () => {
    if (rawSumA <= 0) return;
    const nonZero = basketA.filter((b) => b.weight > 0);
    if (nonZero.length === 0) return;
    let allocated = 0;
    const nextMap: Record<string, number> = {};
    nonZero.forEach((b, i) => {
      const pct = i === nonZero.length - 1 ? Math.max(0, 100 - allocated) : Math.round((b.weight / rawSumA) * 100);
      nextMap[b.fund.id] = pct;
      allocated += pct;
    });
    setBasketA((prev) => prev.map((b) => ({ ...b, weight: nextMap[b.fund.id] ?? 0 })));
  };

  const handleEqualWeight = () => {
    if (basketA.length === 0) return;
    setActivePresetId('custom');
    let allocated = 0;
    setBasketA((prev) =>
      prev.map((b, i) => {
        const pct = i === prev.length - 1 ? 100 - allocated : Math.round(100 / prev.length);
        allocated += pct;
        return { ...b, weight: Math.max(1, pct) };
      })
    );
  };

  const handleOptimizeRiskParity = () => {
    setActivePresetId('risk_parity_opt');
    setBasketA((prev) => optimizeBasketRiskParity(prev));
    showToast('已用多因子协方差矩阵一键求解等风险贡献配比！');
  };

  const handleSendToValuation = (fund: CnFundSpec) => {
    setValTargetName(`[${fund.code}] ${fund.name}`);
    setPePercentile(fund.valSample.pePercentile);
    setPeCurrent(fund.valSample.peCurrent);
    setCn10yPct(fund.valSample.cn10yPct);
    setDivYieldPct(fund.valSample.divYieldPct);
    setQdiiPremiumPct(fund.valSample.qdiiPremiumPct);
    setHubTab('valuation');
  };

  const handleCreateCustomFund = (e: React.FormEvent) => {
    e.preventDefault();
    const code = customCode.trim().toUpperCase();
    const name = customName.trim();
    if (!code || code.length < 4 || code.length > 10) {
      setCustomError('请输入有效的基金代码（通常为国内 6 位数字，如 110011 或 510300）');
      return;
    }
    if (!name) {
      setCustomError('请输入基金名称（例如：易方达蓝筹精选 / 某纯债A）');
      return;
    }
    const profile = CUSTOM_FUND_PROFILES.find((p) => p.id === customProfileId) || CUSTOM_FUND_PROFILES[0];
    const feeVal = Math.max(0, Math.min(3.5, Number(customFee) || profile.defaultFeePct));
    const newFund: CnFundSpec = {
      id: `custom_${code}_${Date.now()}`,
      code,
      name,
      camp: profile.camp,
      subTrack: '自定义录入',
      otcRef: customOtcNote.trim() || '自定义录入基金（按选定资产因子映射回测）',
      annualFeePct: Number(feeVal.toFixed(2)),
      riskLevel: profile.riskLevel,
      factorKey: profile.factorKey,
      betaToFactor: profile.betaToFactor,
      idioVol: profile.idioVol,
      expReturn: profile.expReturn,
      typicalMaxDdPct: profile.typicalMaxDdPct,
      valRuler: profile.valRuler,
      valSample: { pePercentile: 40, peCurrent: 16, cn10yPct: 1.85, divYieldPct: 2.5, qdiiPremiumPct: 0 },
      note: `用户本地自定义基金，风险映射模板：${profile.label}（数据仅保存在你本机浏览器）。`,
      isCustom: true,
    };

    setCustomFunds((prev) => [newFund, ...prev]);
    setBasketA((prev) => [...prev, { fund: newFund, weight: 10 }]);
    setActivePresetId('custom');
    setCustomModalOpen(false);
    setCustomCode('');
    setCustomName('');
    setCustomOtcNote('');
    setCustomError('');
    setHubTab('builder');
    showToast(`已创建并加入自定义基金 [${newFund.code}] ${newFund.name}！`);
  };

  const handleDeleteCustomFund = (fundId: string) => {
    setCustomFunds((prev) => prev.filter((f) => f.id !== fundId));
    setBasketA((prev) => {
      const next = prev.filter((b) => b.fund.id !== fundId);
      return next.length > 0 ? next : presetToBasket(FUND_BASKET_PRESETS[0]);
    });
    showToast('已删除该本地自定义基金');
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
          name: `我的组合 A (${basketA.length}只 · 含再平衡)`,
          type: 'line',
          data: btA.navSeries,
          showSymbol: false,
          lineStyle: { width: 2.6, color: '#10B981' },
        },
        ...(rebalMode !== 'never' && basketA.length > 1
          ? [
              {
                name: '组合 A (从不再平衡漂移)',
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
  }, [isDark, btA, btANoRebal, btB, rebalMode, comparePreset.name, basketA.length]);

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
          name: '我的组合 A 水下回撤%',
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
    const rotate = basketA.length > 6 ? 24 : 0;
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 11.5 },
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 48, right: 18, top: 38, bottom: rotate ? 52 : 34 },
      xAxis: {
        type: 'category',
        data: basketA.map((b) => (b.fund.name.length > 7 ? `${b.fund.name.slice(0, 7)}…` : b.fund.name)),
        axisLabel: { color: textColor, fontSize: 10, interval: 0, rotate },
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
  }, [isDark, basketA, analyticsA]);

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
          name: `我的组合 A (${basketA.length}只) 表现%`,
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
  }, [isDark, analyticsA, analyticsB, comparePreset.name, basketA.length]);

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
              name: `我的组合 A (${basketA.length}只)`,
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
  }, [isDark, analyticsA, analyticsB, basketA.length]);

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
      `【FinData Terminal · 国内基金自由组合配比卡（共 ${basketA.length} 只 · 纯百分比 · 零金额隐私）】`,
      `• 模拟 10 年年化：${(btA.cagr * 100).toFixed(2)}% | 波动：${(btA.annVol * 100).toFixed(2)}% | 夏普：${btA.sharpe.toFixed(2)} | 最大回撤：${(btA.maxDd * 100).toFixed(1)}%`,
      `• 加权年运作费率：${analyticsA.weightedFeePct.toFixed(2)}%/年 | 分散降波乘数：${analyticsA.divRatio.toFixed(2)}x`,
      `• 具体基金配比清单（合计 100%）：`,
      ...basketA
        .map((b, i) => {
          const wPct = (analyticsA.weights[i] || 0) * 100;
          if (wPct < 0.1) return null;
          const rPct = (analyticsA.riskContribs[i] || 0) * 100;
          return `  - [${b.fund.code}] ${b.fund.name} (${b.fund.camp})：权重 ${wPct.toFixed(1)}% | 真实风险贡献 ${rPct.toFixed(1)}% | 年费 ${b.fund.annualFeePct}%`;
        })
        .filter(Boolean),
      `（85+全谱系基金超市 & 估值温度计：https://lucky-bqr.github.io/fin-data-academy/）`,
    ];
    return lines.join('\n');
  }, [btA, analyticsA, basketA]);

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
    <div className="space-y-5 relative">
      {/* 轻量化顶部 Toast 提示 */}
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-slate-900/95 px-4 py-2.5 text-xs font-bold text-emerald-300 shadow-2xl">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 顶部独立大类指挥横幅 */}
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-[#0E1329] via-[#151E3E] to-[#0B101D] p-4 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/35 px-2.5 py-0.5 text-[11px] font-bold text-indigo-300">
              <PieChart className="w-3.5 h-3.5" />
              v20.0 全景升级 · {allFunds.length} 只国内全谱系标杆基金 + 自定义任意 6 位基金代码（纯比例 · 零隐私）
            </div>
            <h1 className="font-editorial text-xl sm:text-2xl font-bold tracking-tight">
              国内全市场基金全景超市、估值温度计与自由组合配置实验室
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              完整覆盖 <strong>8 大阵营（宽基指增 · 红利SmartBeta · 21大行业主题 · 港股与美日德法沙亚QDII · 纯债/30Y国债/转债/固收+ · 公募REITs · 黄金白银商品期货 · 主动风格锚）</strong>，支持从超市自由勾选组装或手动录入全市场 12,000+ 只里的任意 6 位基金代码！
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => setCustomModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow transition"
            >
              <Plus className="w-3.5 h-3.5" />
              自定义任意 6 位基金
            </button>
            <button
              onClick={() => onNavigateModule('cn_funds_allocation')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 px-3 py-2 text-xs font-bold text-white shadow transition"
            >
              <Database className="w-3.5 h-3.5" />
              表27 估值词典
            </button>
            <button
              onClick={() => onNavigateChapter('ch21')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-3 py-2 text-xs font-semibold text-white transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-300" />
              Ch21 大类配置
            </button>
          </div>
        </div>
      </div>

      {/* 5 大工作区主切换导航栏（手机单行丝滑横滑） */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-2 shadow-sm">
        <div className="flex overflow-x-auto no-scrollbar items-center gap-1.5">
          {(
            [
              ['builder', `01 · 自由基金组合沙盘 (${basketA.length}只)`, PieChart],
              ['catalog', `02 · 国内全谱系基金超市 (${allFunds.length}只)`, Store],
              ['valuation', '03 · 低估/高估温度计 & 8赛道尺', Gauge],
              ['fund_params', '04 · 选基12大排雷参数 & 费率', ClipboardList],
              ['stress_corr', '05 · 5大危机压测 & 相关性', ShieldAlert],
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

      {/* ==================== 工作区 01：动态 N 只国内基金自由配置台 + 10 套大师与实战预设 ==================== */}
      {hubTab === 'builder' && (
        <div className="space-y-4">
          {/* 10 套经典大师 + 国内实战组合预设条 + 对照 B 选择 */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-3.5 shadow-sm space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-indigo-500" />
                一键载入 10 套实战基金组合模板（覆盖宽基+行业卫星、REITs收息、多国QDII、全天候等）
              </span>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  onClick={handleOptimizeRiskParity}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition"
                >
                  <Sparkles className="w-3 h-3" />
                  一键风险平价优化
                </button>
                <span className="text-slate-500">对照 B：</span>
                <select
                  value={comparePresetId}
                  onChange={(e) => setComparePresetId(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  {FUND_BASKET_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {FUND_BASKET_PRESETS.map((p) => {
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
                      <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                        {p.name.split(' (')[0]}
                      </span>
                      <span className="rounded bg-indigo-500/15 px-1.5 py-0.2 text-[9px] font-bold text-indigo-600 dark:text-indigo-300 shrink-0">
                        {p.tag}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {p.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* 左 5 列：动态自由基金篮子（可增删任意 85+ 基金与自定义 6 位代码） */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-indigo-500" />
                  我的基金组合篮 ({basketA.length}只)
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleEqualWeight}
                    className="rounded-md border border-slate-200 dark:border-slate-700 hover:border-indigo-500 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 transition"
                  >
                    均分权重
                  </button>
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

              {/* 快捷加基入口栏 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setHubTab('catalog')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/[0.08] hover:bg-indigo-500/15 py-2 px-2.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition"
                >
                  <Store className="w-3.5 h-3.5" />+ 从 {allFunds.length} 只基金超市挑基
                </button>
                <button
                  onClick={() => setCustomModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.08] hover:bg-amber-500/15 py-2 px-2.5 text-xs font-bold text-amber-700 dark:text-amber-300 transition"
                >
                  <Plus className="w-3.5 h-3.5" />+ 自定义任意 6 位代码
                </button>
              </div>

              {/* 动态基金滑杆列表 */}
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-0.5">
                {basketA.map((entry, idx) => {
                  const f = entry.fund;
                  const normPct = (analyticsA.weights[idx] || 0) * 100;
                  const riskPct = (analyticsA.riskContribs[idx] || 0) * 100;
                  const dotColor = CAMP_COLORS[f.camp] || '#6366F1';
                  return (
                    <div
                      key={f.id}
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-2.5 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
                            <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                              {f.code}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white truncate">{f.name}</span>
                            {f.isCustom && (
                              <span className="rounded bg-purple-500/20 px-1 py-0.2 text-[9px] font-bold text-purple-400">
                                自定义
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {f.camp} · 年费 {f.annualFeePct}% · {f.otcRef.split(' / ')[0]}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="text-right font-mono text-[11px] tabular-nums">
                            <span className="font-bold text-slate-900 dark:text-white">{normPct.toFixed(0)}%</span>
                            <span className="text-amber-500 ml-1 text-[10px]">(风{riskPct.toFixed(0)}%)</span>
                          </div>
                          <button
                            onClick={() => handleRemoveFundFromBasket(f.id)}
                            title="从组合中移除"
                            className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={entry.weight}
                          onChange={(e) => handleWeightChange(f.id, Number(e.target.value))}
                          className="flex-1 accent-indigo-500 h-1.5"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={entry.weight}
                          onChange={(e) => handleWeightChange(f.id, Number(e.target.value))}
                          className="w-12 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] px-1.5 py-0.5 text-center font-mono text-[11px] font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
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
                  {rebalMode !== 'never' && basketA.length > 1 && (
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

            {/* 右 7 列：6 项实时 PK KPI + 净值回测 vs 风险贡献切换 + 分享卡 */}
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
                    val: `${analyticsA.weightedFeePct.toFixed(2)}%`,
                    sub: '对比主动基 1.50%/年',
                    cls: analyticsA.weightedFeePct <= 0.45 ? 'text-emerald-500' : 'text-amber-500',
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
                    cls: analyticsA.divRatio >= 1.45 ? 'text-indigo-500' : 'text-amber-500',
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
                  资金占比 vs 真实风险贡献
                </button>
              </div>

              {builderChartTab === 'nav' ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        10 年多宏观周期动态净值 PK（起步 100 · 已扣除各基金真实年费率）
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
                      透视组合真实风险归因：防止 1 只高波行业基绑架全组合 60% 波动！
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

              {/* 纯比例清单分享卡 */}
              <div className="rounded-2xl border border-emerald-500/30 bg-[#070B14] overflow-hidden shadow-sm">
                <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 text-xs">
                  <span className="font-mono text-emerald-400 font-bold truncate">
                    当前具体基金配比单（纯百分比 · 零金额隐私 · 可直接发朋友）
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

      {/* ==================== 工作区 02：85+ 国内全谱系标杆基金全景超市 ==================== */}
      {hubTab === 'catalog' && (
        <div className="space-y-4">
          {/* 顶部说明与搜索筛选工具栏 */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Store className="w-4 h-4 text-indigo-500" />
                  中国公募基金全谱系全景超市（内置 {CN_FUND_CATALOG.length} 只标杆 + {customFunds.length} 只自定义）
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  全市场 12,000+ 只基金中 90% 为同质化份额；这里精选覆盖 8 大阵营全赛道标杆，没找到的代码点右上角「+ 自定义 6 位基金」即刻接入组合！
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => setCustomModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  录入任意 6 位基金代码
                </button>
                <button
                  onClick={() => setHubTab('builder')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-2 text-xs font-bold text-white transition"
                >
                  去组合沙盘回测 ({basketA.length}只) <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 8 大阵营胶囊切换条 */}
            <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-0.5">
              {(['全部', ...FUND_CAMPS] as const).map((camp) => (
                <button
                  key={camp}
                  onClick={() => setCatalogCamp(camp)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    catalogCamp === camp
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {camp} ({campCounts[camp] || 0})
                </button>
              ))}
            </div>

            {/* 搜索框 + 风险等级 + 排序 */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catalogQuery}
                  onChange={(e) => setCatalogQuery(e.target.value)}
                  placeholder="搜代码(如 512480 / 511090 / 513520)、赛道(如 半导体 / 红利 / REIT / 30年国债 / 白酒 / 日经)..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={catalogRisk}
                onChange={(e) => setCatalogRisk(e.target.value as '全部' | CnFundSpec['riskLevel'])}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="全部">全部风险等级 (R1~R5)</option>
                <option value="R1低">R1 低风险 (货币/存单)</option>
                <option value="R2中低">R2 中低风险 (纯债/利率债)</option>
                <option value="R3中">R3 中风险 (红利/黄金/REIT/固收+)</option>
                <option value="R4中高">R4 中高风险 (宽基/全球QDII/商品)</option>
                <option value="R5高">R5 高风险 (行业主题/小盘/科技)</option>
              </select>

              <select
                value={catalogSort}
                onChange={(e) => setCatalogSort(e.target.value as 'default' | 'fee_asc' | 'vol_asc' | 'ret_desc')}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="default">按 8 大阵营默认排序</option>
                <option value="fee_asc">按年运作费率从低到高</option>
                <option value="vol_asc">按波动率从稳到猛</option>
                <option value="ret_desc">按长期锚定回报从高到低</option>
              </select>
            </div>
          </div>

          {/* 基金卡片全景网格 */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredCatalog.map((f) => {
              const inBasket = basketFundIds.has(f.id);
              const estVolPct = (getFundAnnVol(f) * 100).toFixed(1);
              const dotColor = CAMP_COLORS[f.camp] || '#6366F1';
              return (
                <div
                  key={f.id}
                  className={`rounded-2xl border p-4 shadow-sm flex flex-col justify-between gap-3 transition ${
                    inBasket
                      ? 'border-emerald-500/50 bg-emerald-500/[0.04] dark:bg-[#0B171D]'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] hover:border-indigo-500/40'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
                          <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                            {f.code}
                          </span>
                          <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            {f.subTrack}
                          </span>
                          {f.isCustom && (
                            <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold text-purple-400">
                              自定义
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {f.name}
                        </h3>
                      </div>

                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          f.riskLevel === 'R1低' || f.riskLevel === 'R2中低'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : f.riskLevel === 'R3中'
                              ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                              : f.riskLevel === 'R4中高'
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {f.riskLevel}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 dark:bg-[#080D18] p-2 text-center font-mono text-[10.5px]">
                      <div>
                        <div className="text-slate-400">年综合费</div>
                        <div className={`font-bold ${f.annualFeePct <= 0.25 ? 'text-emerald-500' : 'text-slate-700 dark:text-slate-200'}`}>
                          {f.annualFeePct.toFixed(2)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">参考波动</div>
                        <div className="font-bold text-slate-700 dark:text-slate-200">{estVolPct}%</div>
                      </div>
                      <div>
                        <div className="text-slate-400">极端回撤</div>
                        <div className="font-bold text-rose-500">{f.typicalMaxDdPct}%</div>
                      </div>
                    </div>

                    <div className="text-[11px] space-y-1 text-slate-600 dark:text-slate-300">
                      <div>
                        <span className="text-slate-400">场外参考：</span>
                        <span className="font-mono text-[10.5px]">{f.otcRef}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">估值标尺：</span>
                        <span className="font-semibold text-indigo-600 dark:text-indigo-300">{f.valRuler}</span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 leading-relaxed pt-0.5">{f.note}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {inBasket ? (
                      <button
                        onClick={() => handleRemoveFundFromBasket(f.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-rose-500/15 hover:border-rose-500/40 hover:text-rose-500 py-1.5 px-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 transition"
                      >
                        <Check className="w-3.5 h-3.5" />
                        已在组合中 (点此移出)
                      </button>
                    ) : (
                      <button
                        onClick={() => handleAddFundToBasket(f)}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 py-1.5 px-2.5 text-xs font-bold text-white transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        加入我的组合
                      </button>
                    )}

                    <button
                      onClick={() => handleSendToValuation(f)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 py-1.5 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
                    >
                      <Gauge className="w-3.5 h-3.5 text-emerald-500" />
                      测估值
                    </button>

                    {f.isCustom && (
                      <button
                        onClick={() => handleDeleteCustomFund(f.id)}
                        title="删除自定义基金"
                        className="shrink-0 rounded-xl border border-rose-500/30 p-1.5 text-rose-500 hover:bg-rose-500/15 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredCatalog.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                当前筛选下没有匹配的内置标杆基金
              </p>
              <p className="text-xs text-slate-500">
                没关系！你可以直接点下方按钮，把你在支付宝/天天基金看到的任意 6 位基金代码录入进组合台！
              </p>
              <button
                onClick={() => setCustomModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition"
              >
                <Plus className="w-4 h-4" />
                立即自定义录入该 6 位基金
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== 工作区 03：基金低估/高估温度计交互诊断器 & 8 大赛道估值尺 ==================== */}
      {hubTab === 'valuation' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Gauge className="w-4 h-4 text-emerald-500" />
                    互动式「基金/指数低估与高估温度计」测算台
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    当前诊断参考：<strong className="text-indigo-500">{valTargetName}</strong>（可在「基金超市」点击任意基金一键带入，或手工填入理杏仁/集思录最新数据）
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {VALUATION_PRESETS.map((vp) => (
                  <button
                    key={vp.label}
                    onClick={() => {
                      setValTargetName(vp.label);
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

      {/* ==================== 工作区 04：国内选基 12 大核心参数排雷 + 费率侵蚀算盘 ==================== */}
      {hubTab === 'fund_params' && (
        <div className="space-y-5">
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

      {/* ==================== 工作区 05：5 大危机压测 + 6 象限雷达 + 8×8 相关性矩阵 ==================== */}
      {hubTab === 'stress_corr' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 mb-1">
                当前动态基金组合（{basketA.length}只）vs 对照 B · 五大历史极端危机压力测试
              </div>
              <EChartBox option={crisisBarOption} height={300} />
            </div>

            <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm space-y-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                六大宏观象限全天候体检雷达 (-2脆弱 ~ +2极强)
              </div>
              <EChartBox option={regimeRadarOption} height={260} />
              <div className="text-[11px] text-slate-500 leading-relaxed">
                若雷达图在「滞胀双杀」凹陷，建议从 85+ 基金超市添入<strong>低费黄金 ETF (159934)、豆粕 (159985) 或标普油气 (159518)</strong>！
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-500" />
                8 大底层宏观资产长期相关性矩阵（绿色负相关/低相关 = 黄金降波搭档）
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

      {/* ==================== 自定义录入全市场任意 6 位基金代码弹窗 ==================== */}
      {customModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm" onClick={() => setCustomModalOpen(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  自定义录入全市场任意 6 位国内基金
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  覆盖 12,000+ 只任意公募基金！仅存本地浏览器、不涉及金额隐私，立即可跑回测与风险平价！
                </p>
              </div>
              <button
                onClick={() => setCustomModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomFund} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                    6 位基金代码 *
                  </label>
                  <input
                    type="text"
                    value={customCode}
                    onChange={(e) => {
                      setCustomCode(e.target.value);
                      setCustomError('');
                    }}
                    placeholder="如 110011 / 005827 / 159941"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] px-3 py-2 font-mono text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                    基金简称 *
                  </label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => {
                      setCustomName(e.target.value);
                      setCustomError('');
                    }}
                    placeholder="如 易方达优质精选 / 某中长纯债A"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  底层风险与相关性因子映射模板 *（决定协方差与危机压测）
                </label>
                <select
                  value={customProfileId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setCustomProfileId(pid);
                    const found = CUSTOM_FUND_PROFILES.find((p) => p.id === pid);
                    if (found) setCustomFee(found.defaultFeePct.toFixed(2));
                  }}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                >
                  {CUSTOM_FUND_PROFILES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.riskLevel})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                    年综合运作费率 (管理+托管+C销售 %)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    max="3.5"
                    value={customFee}
                    onChange={(e) => setCustomFee(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] px-3 py-2 font-mono text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                    备忘说明（可选，不含金额）
                  </label>
                  <input
                    type="text"
                    value={customOtcNote}
                    onChange={(e) => setCustomOtcNote(e.target.value)}
                    placeholder="如 支付宝A类长持 / 券商定投"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {customError && (
                <div className="rounded-lg bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-rose-500 font-semibold">
                  {customError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCustomModalOpen(false)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 font-bold text-white shadow transition"
                >
                  <Plus className="w-4 h-4" />
                  保存并加入我的组合
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
