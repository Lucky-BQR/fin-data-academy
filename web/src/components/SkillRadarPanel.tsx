import React, { useMemo } from 'react';
import {
  Radar,
  Target,
  BookOpen,
  Database,
  ArrowUpRight,
  Award,
  Sparkles,
} from 'lucide-react';
import { db } from '../data/db';
import { EChartBox } from './EChartBox';
import type { NavTab, StudyStatus } from '../types';
import type { LabTab } from '../pages/QuantLab';

interface SkillAxisSpec {
  id: string;
  name: string;
  shortName: string;
  chapterIds: string[];
  moduleIds: string[];
  practiceLabel: string;
  practiceAction: { kind: 'lab'; target: LabTab } | { kind: 'tab'; target: NavTab };
}

const SKILL_AXES: SkillAxisSpec[] = [
  {
    id: 'macro_liquidity',
    name: '宏观与全球水龙头',
    shortName: '宏观水龙头',
    chapterIds: ['ch01', 'ch10', 'ch12', 'ch18', 'ch29', 'ch35'],
    moduleIds: ['macro', 'macro_plumbing_cycles'],
    practiceLabel: '演练 12 大宏观传导沙盘',
    practiceAction: { kind: 'tab', target: 'sandbox' },
  },
  {
    id: 'fixed_income',
    name: '固收与利率曲线',
    shortName: '固收利率',
    chapterIds: ['ch06', 'ch25', 'ch33'],
    moduleIds: ['fx_rates', 'quant_pricing_fi', 'yield_alt_crypto'],
    practiceLabel: '拉曲线算 DV01 & 骑乘',
    practiceAction: { kind: 'lab', target: 'yield_curve_v8' },
  },
  {
    id: 'equity_valuation',
    name: '权益估值与财报行研',
    shortName: '财报与估值',
    chapterIds: ['ch02', 'ch04', 'ch15', 'ch17', 'ch20', 'ch34', 'ch36', 'ch41', 'ch42', 'ch45', 'ch46', 'ch47', 'ch48'],
    moduleIds: ['cn_equity', 'global_equity', 'hk_overseas_cn', 'valuation_flows', 'industry_kpis', 'corp_econ_models', 'sector_val_forensics', 'case_studies_forensics', 'fundamental_research_guide'],
    practiceLabel: '实测双向与逆向 DCF',
    practiceAction: { kind: 'lab', target: 'dcf_v8' },
  },
  {
    id: 'commodities_cycles',
    name: '大宗商品与实体产业链',
    shortName: '大宗周期',
    chapterIds: ['ch03', 'ch08', 'ch30'],
    moduleIds: ['commodities', 'futures'],
    practiceLabel: '核算 52 期货杠杆与内外盘',
    practiceAction: { kind: 'lab', target: 'futures' },
  },
  {
    id: 'derivatives_quant',
    name: '衍生品与量化交易工程',
    shortName: '衍生与量化',
    chapterIds: ['ch07', 'ch16', 'ch26', 'ch27', 'ch28', 'ch37', 'ch38', 'ch39', 'ch40', 'ch43', 'ch44'],
    moduleIds: ['options', 'etf_vehicles', 'finance_strategies', 'quant_trading_eng', 'case_studies_forensics'],
    practiceLabel: '实测量化回测与9套Python源码',
    practiceAction: { kind: 'tab', target: 'quant' },
  },
  {
    id: 'institutional_micro',
    name: '机构对手盘与微观规则',
    shortName: '机构微观',
    chapterIds: ['ch05', 'ch09', 'ch19'],
    moduleIds: ['institutional_players', 'calendar_rules', 'data_dictionary'],
    practiceLabel: `同屏对比 ${db.comparePresets.length} 组机构易混点`,
    practiceAction: { kind: 'tab', target: 'comparator' },
  },
  {
    id: 'global_macro_history',
    name: '全球格局与大国金融史',
    shortName: '全球史鉴',
    chapterIds: ['ch11', 'ch14', 'ch22'],
    moduleIds: ['global_economies', 'crisis_history'],
    practiceLabel: '巡检 5 图层世界作战地图',
    practiceAction: { kind: 'tab', target: 'atlas' },
  },
  {
    id: 'allocation_discipline',
    name: '基金配置与防骗风控',
    shortName: '配置与防骗',
    chapterIds: ['ch13', 'ch21', 'ch23', 'ch24', 'ch31', 'ch32', 'ch49', 'ch50', 'ch51', 'ch52'],
    moduleIds: ['practical_survival_guide', 'cn_funds_allocation'],
    practiceLabel: '实测基金估值温度与组合沙盘',
    practiceAction: { kind: 'tab', target: 'portfolio' },
  },
];

interface SkillRadarPanelProps {
  theme: 'dark' | 'light';
  statuses: Record<string, StudyStatus>;
  readChapters: string[];
  solvedQuizIds: string[];
  wrongQuizIds: string[];
  crisisSolvedCount: number;
  reviewLogsCount: number;
  readBooksCount: number;
  onNavigateChapter: (chapterId: string) => void;
  onNavigateModule: (moduleId: string) => void;
  onNavigateLab: (labTab: LabTab) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export const SkillRadarPanel: React.FC<SkillRadarPanelProps> = ({
  theme,
  statuses,
  readChapters,
  solvedQuizIds,
  wrongQuizIds,
  crisisSolvedCount,
  reviewLogsCount,
  readBooksCount,
  onNavigateChapter,
  onNavigateModule,
  onNavigateLab,
  onNavigateTab,
}) => {
  const isDark = theme === 'dark';

  const metrics = useMemo(() => {
    return SKILL_AXES.map((axis) => {
      const chTotal = axis.chapterIds.length;
      const chDone = axis.chapterIds.filter((id) => readChapters.includes(id)).length;
      const chRate = chTotal > 0 ? chDone / chTotal : 0;

      const items = db.items.filter((it) => axis.moduleIds.includes(it.moduleId));
      const itemTotal = items.length;
      let itemCredit = 0;
      for (const it of items) {
        if (statuses[it.uid] === 'mastered') itemCredit += 1;
        else if (statuses[it.uid] === 'familiar') itemCredit += 0.5;
      }
      const itemRate = itemTotal > 0 ? itemCredit / itemTotal : 0;

      // 关联真题正确进度
      const modQuizzes = db.quizBank.filter((q) => axis.moduleIds.includes(q.module));
      const modQuizRight = modQuizzes.filter(
        (q) => solvedQuizIds.includes(q.id) && !wrongQuizIds.includes(q.id)
      ).length;
      const quizRate = modQuizzes.length > 0 ? modQuizRight / modQuizzes.length : 0;

      let score = 0;
      if (axis.id === 'allocation_discipline') {
        // 第 8 维结合配置/行为篇章 + 12 场危机穿越 + 周期复盘 + 24 本书单
        const crisisRate = Math.min(1, crisisSolvedCount / 12);
        const habitRate = Math.min(1, (reviewLogsCount * 2 + readBooksCount) / 14);
        score = Math.round((chRate * 0.5 + crisisRate * 0.3 + habitRate * 0.2) * 100);
      } else {
        score = Math.round((chRate * 0.5 + itemRate * 0.35 + quizRate * 0.15) * 100);
      }

      const nextUnreadChapterId =
        axis.chapterIds.find((id) => !readChapters.includes(id)) || axis.chapterIds[0];
      const nextChapter = db.academyChapters?.find((c) => c.id === nextUnreadChapterId);

      return {
        axis,
        score,
        chDone,
        chTotal,
        itemMastered: Math.floor(itemCredit),
        itemTotal,
        nextChapter,
      };
    });
  }, [statuses, readChapters, solvedQuizIds, wrongQuizIds, crisisSolvedCount, reviewLogsCount, readBooksCount]);

  const avgScore = useMemo(
    () => Math.round(metrics.reduce((acc, m) => acc + m.score, 0) / Math.max(metrics.length, 1)),
    [metrics]
  );

  const weakestTwo = useMemo(
    () => [...metrics].sort((a, b) => a.score - b.score).slice(0, 2),
    [metrics]
  );

  const strongest = useMemo(
    () => [...metrics].sort((a, b) => b.score - a.score)[0],
    [metrics]
  );

  const radarOption = useMemo(() => {
    const labelColor = isDark ? '#CBD5E1' : '#334155';
    const splitLineColor = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.1)';
    const areaColors = isDark
      ? ['rgba(15,23,42,0.35)', 'rgba(30,41,59,0.22)']
      : ['rgba(241,245,249,0.75)', 'rgba(255,255,255,0.6)'];

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
      },
      radar: {
        radius: '64%',
        center: ['50%', '52%'],
        splitNumber: 4,
        indicator: metrics.map((m) => ({ name: m.axis.shortName, max: 100 })),
        axisName: {
          color: labelColor,
          fontSize: 11,
          fontWeight: 600,
        },
        splitArea: { areaStyle: { color: areaColors } },
        axisLine: { lineStyle: { color: splitLineColor } },
        splitLine: { lineStyle: { color: splitLineColor } },
      },
      series: [
        {
          name: '八维金融认知雷达',
          type: 'radar',
          symbol: 'circle',
          symbolSize: 6,
          data: [
            {
              value: metrics.map((m) => Math.max(m.score, 6)), // 极小底值确保 0 分时也能看见中心锚点轮廓
              name: '当前掌握度 (%)',
              lineStyle: { color: '#38BDF8', width: 2 },
              itemStyle: { color: '#10B981', borderColor: '#FFFFFF', borderWidth: 1.5 },
              areaStyle: { color: 'rgba(56, 189, 248, 0.24)' },
            },
          ],
        },
      ],
    };
  }, [isDark, metrics]);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* 左侧：ECharts 八维金融认知雷达图 */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Radar className="w-4 h-4 text-cyan-500" />
                个人八维金融认知能力雷达
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                实时聚合 {db.academyChapters?.length || 36} 篇精读 · {db.meta.totalItems} 条数据 · {db.meta.totalQuizzes} 真题 · 12 场危机战绩
              </p>
            </div>
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-right shrink-0">
              <div className="text-[9.5px] text-cyan-700 dark:text-cyan-300">综合能力分</div>
              <div className="font-mono text-base font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
                {avgScore}
                <span className="text-[10px] font-normal opacity-75"> / 100</span>
              </div>
            </div>
          </div>

          <EChartBox option={radarOption} height={265} />
        </div>

        {/* 右侧：智能薄弱项处方 + 8 维得分细表 */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-amber-500" />
              智能薄弱象限诊断与下一步优先补课处方
            </div>
            {strongest && strongest.score > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <Award className="w-3 h-3" />
                最强优势：{strongest.axis.shortName} ({strongest.score}分)
              </span>
            )}
          </div>

          {/* 优先补齐的 2 大薄弱象限行动卡 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {weakestTwo.map((w, idx) => (
              <div
                key={w.axis.id}
                className="rounded-xl border border-amber-500/30 bg-amber-500/[0.05] p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      优先补齐 #{idx + 1}
                    </span>
                    <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                      当前 {w.score} 分
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                    {w.axis.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    精读 {w.chDone}/{w.chTotal} 篇
                    {w.itemTotal > 0 ? ` · 百科 ${w.itemMastered}/${w.itemTotal} 条` : ` · 危机 ${crisisSolvedCount}/12`}
                  </div>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-amber-500/20">
                  {w.nextChapter && (
                    <button
                      onClick={() => onNavigateChapter(w.nextChapter!.id)}
                      className="w-full flex items-center justify-between gap-1.5 rounded-lg bg-white dark:bg-[#0B1222] border border-slate-200 dark:border-slate-700 hover:border-blue-500 px-2.5 py-1.5 text-left text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <BookOpen className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                        <span className="truncate">
                          读第{String(w.nextChapter.chapterNum).padStart(2, '0')}篇·{w.nextChapter.title}
                        </span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  )}

                  <div className="flex items-center gap-1.5">
                    {w.axis.moduleIds[0] && (
                      <button
                        onClick={() => onNavigateModule(w.axis.moduleIds[0])}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 px-2 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 transition"
                      >
                        <Database className="w-3 h-3 shrink-0" />
                        刷核心百科
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (w.axis.practiceAction.kind === 'lab') {
                          onNavigateLab(w.axis.practiceAction.target);
                        } else {
                          onNavigateTab(w.axis.practiceAction.target);
                        }
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 transition truncate"
                    >
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="truncate">{w.axis.practiceLabel}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 八维细分进度微格 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {metrics.map((m) => (
              <div
                key={m.axis.id}
                className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] px-2.5 py-2"
              >
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {m.axis.shortName}
                  </span>
                  <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">
                    {m.score}
                  </span>
                </div>
                <div className="mt-1.5 h-1 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-500"
                    style={{ width: `${m.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
