import React, { useMemo } from 'react';
import {
  Database,
  BookOpen,
  Globe2,
  CheckCircle2,
  Bookmark,
  Trophy,
  ExternalLink,
  ArrowUpRight,
  Compass,
  Calculator,
  GitCompare,
  GraduationCap,
  ClipboardCheck,
} from 'lucide-react';
import { db } from '../data/db';
import { EChartBox } from '../components/EChartBox';
import { GlobalMarketClock } from '../components/GlobalMarketClock';
import { DailyStudyWidget } from '../components/DailyStudyWidget';
import type { DataItem, NavTab, StudyStatus } from '../types';

interface DashboardProps {
  theme: 'dark' | 'light';
  statuses: Record<string, StudyStatus>;
  bookmarks: string[];
  solvedQuizIds: string[];
  wrongQuizIds: string[];
  readChaptersCount: number;
  dueReviewCount: number;
  studyActivity: Record<string, number>;
  crisisSolvedCount: number;
  onSelectItem: (item: DataItem) => void;
  onSetStatus: (uid: string, status: StudyStatus) => void;
  onRecordQuiz: (quizId: string, isCorrect: boolean) => void;
  onOpenCrisis: () => void;
  onOpenCalendar: () => void;
  onNavigateModule: (moduleId: string, levelFilter?: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  theme,
  statuses,
  bookmarks,
  solvedQuizIds,
  wrongQuizIds,
  readChaptersCount,
  dueReviewCount,
  studyActivity,
  crisisSolvedCount,
  onSelectItem,
  onSetStatus,
  onRecordQuiz,
  onOpenCrisis,
  onOpenCalendar,
  onNavigateModule,
  onNavigateTab,
}) => {
  const isDark = theme === 'dark';

  const stats = useMemo(() => {
    let mastered = 0;
    let familiar = 0;
    const levelCounts: Record<string, number> = { L1入门: 0, L2进阶: 0, L3机构: 0 };
    const perModuleMastered: Record<string, number> = {};

    for (const it of db.items) {
      levelCounts[it.level] = (levelCounts[it.level] || 0) + 1;
      const st = statuses[it.uid];
      if (st === 'mastered') {
        mastered++;
        perModuleMastered[it.moduleId] = (perModuleMastered[it.moduleId] || 0) + 1;
      } else if (st === 'familiar') {
        familiar++;
      }
    }

    return {
      total: db.meta.totalItems,
      mastered,
      familiar,
      pct: Math.round(((mastered + familiar * 0.5) / db.meta.totalItems) * 100),
      levelCounts,
      perModuleMastered,
    };
  }, [statuses]);

  const moduleBarOption = useMemo(() => {
    const names = db.modules.map((m) => m.shortName);
    const totals = db.modules.map((m) => m.count);
    const done = db.modules.map((m) => stats.perModuleMastered[m.id] || 0);
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
      },
      legend: { top: 0, right: 8, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 96, right: 24, top: 32, bottom: 24 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 11 },
      },
      yAxis: {
        type: 'category',
        inverse: true,
        data: names,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: isDark ? '#E2E8F0' : '#1E293B', fontSize: 11, fontWeight: 500 },
      },
      series: [
        {
          name: '全库收录条目',
          type: 'bar',
          data: totals,
          barMaxWidth: 13,
          itemStyle: {
            color: isDark ? 'rgba(59,130,246,0.35)' : 'rgba(37,99,235,0.22)',
            borderColor: '#3B82F6',
            borderWidth: 1,
            borderRadius: [0, 4, 4, 0],
          },
        },
        {
          name: '我已掌握',
          type: 'bar',
          barGap: '-100%',
          data: done,
          barMaxWidth: 13,
          itemStyle: { color: '#10B981', borderRadius: [0, 4, 4, 0] },
        },
      ],
    };
  }, [isDark, stats.perModuleMastered]);

  const levelPieOption = useMemo(() => {
    const textColor = isDark ? '#CBD5E1' : '#334155';
    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} 条 ({d}%)',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
      },
      legend: {
        bottom: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { color: textColor, fontSize: 11 },
      },
      series: [
        {
          type: 'pie',
          radius: ['44%', '66%'],
          center: ['50%', '39%'],
          itemStyle: { borderRadius: 6, borderColor: isDark ? '#0D1321' : '#FFFFFF', borderWidth: 2 },
          label: { show: false },
          data: [
            { value: stats.levelCounts['L1入门'], name: 'L1 入门核心', itemStyle: { color: '#10B981' } },
            { value: stats.levelCounts['L2进阶'], name: 'L2 进阶实战', itemStyle: { color: '#F59E0B' } },
            { value: stats.levelCounts['L3机构'], name: 'L3 机构专业', itemStyle: { color: '#F43F5E' } },
          ],
        },
      ],
    };
  }, [isDark, stats.levelCounts]);

  return (
    <div className="space-y-6">
      {/* 顶部终端欢迎横幅 */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-[#0F1E3A] to-[#0B1120] p-4 sm:p-6 text-white shadow-lg">
        <div className="absolute right-0 top-0 h-full w-1/2 opacity-20 pointer-events-none bg-[radial-gradient(circle_at_70%_30%,#38BDF8,transparent_60%)]" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/20 border border-blue-400/30 px-2.5 sm:px-3 py-0.5 text-[11px] sm:text-xs font-medium text-blue-300 mb-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="truncate">
                FinData Terminal v{db.meta.version} · {new Set((db.academyChapters || []).map((c) => c.volumeCode)).size}卷{db.academyChapters?.length || 24}篇 + {db.meta.totalItems}条机构数据
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight leading-snug">
              经济学、金融学与全球资本运行 · 个人全景学习主阵地
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed">
              集成 {new Set((db.academyChapters || []).map((c) => c.volumeCode)).size} 大书卷 {db.academyChapters?.length || 32} 篇深度专著、4 阶系统通关路线与五维周期复盘作战室、5 大图层世界作战地图、{db.meta.totalModules} 专题 {db.meta.totalItems} 条机构数据、9 大交互精算引擎及 {db.meta.totalQuizzes} 道真题。
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-2.5 shrink-0">
            <button
              onClick={() => onNavigateTab('review')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow transition"
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              路线与复盘室
            </button>
            <button
              onClick={() => onNavigateTab('academy')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow transition"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              深度学院 ({readChaptersCount}/{db.academyChapters?.length || 32})
            </button>
            <button
              onClick={() => onNavigateTab('atlas')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-600 hover:from-sky-400 hover:to-cyan-500 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow transition"
            >
              <Globe2 className="w-4 h-4 shrink-0" />
              全球作战地图
            </button>
            <button
              onClick={() => onNavigateTab('explorer')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition"
            >
              <Database className="w-4 h-4 text-cyan-300 shrink-0" />
              全库百科 ({db.meta.totalItems})
            </button>
          </div>
        </div>
      </div>

      {/* 4 张机构级 KPI 终端数字卡（手机端 2x2 紧凑矩阵） */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>全库结构化数据条目</span>
            <Database className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
              {stats.total}
            </span>
            <span className="text-xs text-emerald-500 font-medium">+305% vs v1旧版</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            覆盖 {db.meta.totalModules} 大硬核金融专题模块
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>个人数据端掌握进度</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {stats.pct}%
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              已掌握 {stats.mastered} · 熟悉 {stats.familiar}
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${stats.pct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>SM-2 今日到期复习 / 收藏</span>
            <Bookmark className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-amber-500 tabular-nums">
              {dueReviewCount}
            </span>
            <span className="text-xs text-slate-500">张待复习 · 收藏 {bookmarks.length}</span>
          </div>
          <button
            onClick={() => onNavigateTab('drill')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
          >
            打开 Anki 记忆闪卡队列 <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{db.meta.totalQuizzes} 题盲测与盘面诊断进度</span>
            <Trophy className="w-4 h-4 text-purple-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-purple-600 dark:text-purple-400 tabular-nums">
              {solvedQuizIds.length}
              <span className="text-base text-slate-400"> / {db.meta.totalQuizzes}</span>
            </span>
          </div>
          <button
            onClick={() => onNavigateTab('drill')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            挑战 {db.quizBank.filter((q) => q.module === 'snapshot').length} 道实战诊断题 <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* v11.0 重磅新增：16 周连续学习绿格子热力图 + 今日 5 分钟通勤微复盘 */}
      <DailyStudyWidget
        studyActivity={studyActivity}
        statuses={statuses}
        wrongQuizIds={wrongQuizIds}
        solvedQuizIds={solvedQuizIds}
        crisisSolvedCount={crisisSolvedCount}
        onSelectItem={onSelectItem}
        onSetStatus={onSetStatus}
        onRecordQuiz={onRecordQuiz}
        onOpenCrisis={onOpenCrisis}
        onOpenCalendar={onOpenCalendar}
      />

      {/* v3.0 重磅新增：全球 24 小时跨市场实时交易时间钟 & 交割日倒计时 */}
      <GlobalMarketClock />

      {/* 图表分析行 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 shadow-sm">
          <div className="mb-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {db.meta.totalModules} 大核心专题数据规模与个人掌握分布
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              实战深潜底座：行业KPI ({db.modules.find((m) => m.id === 'industry_kpis')?.count ?? 37}) · 金融危机 ({db.modules.find((m) => m.id === 'crisis_history')?.count ?? 20}) · 财报策略 ({db.modules.find((m) => m.id === 'finance_strategies')?.count ?? 36}) · 20经济体 ({db.modules.find((m) => m.id === 'global_economies')?.count ?? 20}) · 机构玩家 ({db.modules.find((m) => m.id === 'institutional_players')?.count ?? 30}) · 经济模型 ({db.modules.find((m) => m.id === 'corp_econ_models')?.count ?? 32}) · 金工精算 ({db.modules.find((m) => m.id === 'quant_pricing_fi')?.count ?? 30}) · 货币管道 ({db.modules.find((m) => m.id === 'macro_plumbing_cycles')?.count ?? 30})
            </p>
          </div>
          <EChartBox option={moduleBarOption} height={495} />
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              全库 {db.meta.totalItems} 条分层难度结构
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              点击下方难度卡片直接筛选进入对应层级学习
            </p>
          </div>
          <EChartBox option={levelPieOption} height={245} />
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {(['L1入门', 'L2进阶', 'L3机构'] as const).map((lv) => (
              <button
                key={lv}
                onClick={() => onNavigateModule('all', lv)}
                className="rounded-lg border border-slate-200 dark:border-slate-800 py-1.5 text-center hover:border-blue-500/50 transition"
              >
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">{lv}</div>
                <div className="font-mono text-xs text-slate-500">{stats.levelCounts[lv]}条</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 六大实战工作台快捷卡 (3x2 对称阵列) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {[
          {
            tab: 'academy' as NavTab,
            icon: BookOpen,
            color: 'text-purple-500',
            title: `深度学院 · ${new Set((db.academyChapters || []).map((c) => c.volumeCode)).size}卷 ${db.academyChapters?.length || 32} 篇金融大典`,
            desc: '涵盖全球数据底座、货币与国际收支、微观博弈与机构玩家、固收DV01/二阶Greeks/肥尾数学、货币地下管道与百年大师思想大合流！',
          },
          {
            tab: 'atlas' as NavTab,
            icon: Globe2,
            color: 'text-sky-500',
            title: '全球金融与资源作战地图',
            desc: '离线矢量世界地图5大图层：20枢纽开盘脉冲、跨境资金光流、大宗6咽喉、AI芯片链与危机震中！',
          },
          {
            tab: 'comparator' as NavTab,
            icon: GitCompare,
            color: 'text-cyan-500',
            title: '同屏横向对比台',
            desc: `${db.comparePresets.length}组高频易混预设一键载入：宽基、期权、黄金工具、中美机构玩家硬约束与经济学经典定律同屏拆解。`,
          },
          {
            tab: 'sandbox' as NavTab,
            icon: Compass,
            color: 'text-amber-500',
            title: '宏观沙盘 & 知识星系图',
            desc: `${db.macroScenarios.length}大宏观冲击推演 + ${db.industryChains.length}条实体产业链(含AI芯片/电网/创新药) + 88枢纽 ECharts 跨资产交互星系图。`,
          },
          {
            tab: 'lab' as NavTab,
            icon: Calculator,
            color: 'text-indigo-500',
            title: '九大机构量化精算实验室 (v8)',
            desc: '期权多腿/IV Crush、52期货风控、8×8相关性、DV01/IR/肥尾CVaR，及全新 DCF三张表估值、中美曲线骑乘与全天候危机压测！',
          },
          {
            tab: 'drill' as NavTab,
            icon: GraduationCap,
            color: 'text-emerald-500',
            title: `SM-2 闪卡 & ${db.meta.totalQuizzes} 题库`,
            desc: `Anki 间隔重复记忆调度 + ${db.meta.totalQuizzes} 道机构级真题（含 ${db.quizBank.filter((q) => q.module === 'snapshot').length} 道真实盘面与配置诊断专场）。`,
          },
        ].map((card) => (
          <button
            key={card.tab}
            onClick={() => onNavigateTab(card.tab)}
            className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 hover:border-blue-500/60 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <card.icon className={`w-5 h-5 ${card.color}`} />
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
            </div>
            <div className="font-bold text-sm text-slate-900 dark:text-white">{card.title}</div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {card.desc}
            </p>
          </button>
        ))}
      </div>

      {/* 16 大专题模块矩阵 (4x4 完美对齐) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {db.meta.totalModules} 大数据专题模块全景地图（覆盖 {db.meta.totalItems} 条硬核数据）
          </h3>
          <span className="text-xs text-slate-500">点击任意专题进入高密度检索表</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {db.modules.map((m, idx) => {
            const done = stats.perModuleMastered[m.id] || 0;
            const pct = Math.round((done / m.count) * 100);
            return (
              <button
                key={m.id}
                onClick={() => onNavigateModule(m.id)}
                className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-3.5 hover:border-blue-500/50 transition-all"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className="inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                    style={{ backgroundColor: m.color }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                    {m.count} 条
                  </span>
                </div>
                <div className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-blue-500 transition-colors">
                  {m.shortName}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {m.subtitle}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-1 flex-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: m.color }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                    {done}/{m.count}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 权威免费一手数据源导航墙 */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            全球与中国权威免费一手数据源导航
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            核验任何官方指数编制、国债收益率曲线、宏观数据与期货合约细则，直达一手源
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {db.officialSources.map((src) => (
            <a
              key={src.name}
              href={src.url}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col justify-between rounded-lg border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0A0F1C] p-3.5 hover:border-blue-500/50 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-500 transition">
                    {src.name}
                  </span>
                  <span className="rounded bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400 shrink-0">
                    {src.category}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {src.desc}
                </p>
              </div>
              <div className="mt-2 flex items-center gap-1 font-mono text-[11px] text-blue-600 dark:text-blue-400 truncate">
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span className="truncate">{src.url}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
