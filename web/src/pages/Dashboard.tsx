import React, { useState, useMemo } from 'react';
import {
  Database,
  BookOpen,
  Globe2,
  CheckCircle2,
  Bookmark,
  Trophy,
  ExternalLink,
  ArrowUpRight,
  ClipboardCheck,
  BarChart3,
  LayoutGrid,
  Link2,
  Sparkles,
  ScrollText,
  Clock,
  Cpu,
  PieChart,
} from 'lucide-react';
import { db } from '../data/db';
import { EChartBox } from '../components/EChartBox';
import { GlobalMarketClock } from '../components/GlobalMarketClock';
import { DailyStudyWidget } from '../components/DailyStudyWidget';
import type { DataItem, NavTab, StudyStatus, ThemeMode } from '../types';
import type { QuantHubTab } from './QuantTradingHub';
import type { PortfolioHubTab } from './PortfolioLab';

interface DashboardProps {
  theme: 'dark' | 'light';
  themeMode: ThemeMode;
  statuses: Record<string, StudyStatus>;
  bookmarks: string[];
  solvedQuizIds: string[];
  wrongQuizIds: string[];
  readChapters: string[];
  lastChapterId?: string;
  dueReviewCount: number;
  studyActivity: Record<string, number>;
  crisisSolvedCount: number;
  onSelectItem: (item: DataItem) => void;
  onSetStatus: (uid: string, status: StudyStatus) => void;
  onRecordQuiz: (quizId: string, isCorrect: boolean) => void;
  onOpenCrisis: () => void;
  onOpenCalendar: () => void;
  onOpenFormulas: () => void;
  onOpenQuant: (sub?: QuantHubTab) => void;
  onOpenPortfolio: (sub?: PortfolioHubTab) => void;
  onNavigateChapter: (chapterId: string) => void;
  onNavigateModule: (moduleId: string, levelFilter?: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  theme,
  themeMode,
  statuses,
  bookmarks,
  solvedQuizIds,
  wrongQuizIds,
  readChapters,
  lastChapterId,
  dueReviewCount,
  studyActivity,
  crisisSolvedCount,
  onSelectItem,
  onSetStatus,
  onRecordQuiz,
  onOpenCrisis,
  onOpenCalendar,
  onOpenFormulas,
  onOpenQuant,
  onOpenPortfolio,
  onNavigateChapter,
  onNavigateModule,
  onNavigateTab,
}) => {
  const isDark = theme === 'dark';
  const [bottomTab, setBottomTab] = useState<'analytics' | 'modules' | 'sources'>('analytics');

  const chapters = db.academyChapters || [];
  const volumeCount = new Set(chapters.map((c) => c.volumeCode)).size || 8;
  const readChaptersCount = readChapters.length;

  // 智能定位“一键续读篇章”：优先上次正在读的篇章，若已打卡则同时给出下一篇未读提示
  const resumeChapter = useMemo(() => {
    if (lastChapterId) {
      const exact = chapters.find((c) => c.id === lastChapterId);
      if (exact) return exact;
    }
    const firstUnread = chapters.find((c) => !readChapters.includes(c.id));
    return firstUnread || chapters[0];
  }, [chapters, lastChapterId, readChapters]);

  const isResumeRead = resumeChapter ? readChapters.includes(resumeChapter.id) : false;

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

  const accentHex =
    themeMode === 'obsidian'
      ? '#D4A853'
      : themeMode === 'terminal'
        ? '#38BDF8'
        : themeMode === 'paper'
          ? '#9A5B13'
          : '#2563EB';

  const moduleBarOption = useMemo(() => {
    const names = db.modules.map((m) => m.shortName);
    const totals = db.modules.map((m) => m.count);
    const done = db.modules.map((m) => stats.perModuleMastered[m.id] || 0);
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.07)';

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
          barMaxWidth: 12,
          itemStyle: {
            color: isDark ? 'rgba(212,168,83,0.22)' : 'rgba(37,99,235,0.18)',
            borderColor: accentHex,
            borderWidth: 1,
            borderRadius: [0, 4, 4, 0],
          },
        },
        {
          name: '我已掌握',
          type: 'bar',
          barGap: '-100%',
          data: done,
          barMaxWidth: 12,
          itemStyle: { color: '#10B981', borderRadius: [0, 4, 4, 0] },
        },
      ],
    };
  }, [isDark, accentHex, stats.perModuleMastered]);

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
          radius: ['46%', '68%'],
          center: ['50%', '40%'],
          itemStyle: { borderRadius: 6, borderColor: isDark ? '#10131C' : '#FFFFFF', borderWidth: 2 },
          label: { show: false },
          data: [
            { value: stats.levelCounts['L1入门'], name: 'L1 入门核心', itemStyle: { color: '#10B981' } },
            { value: stats.levelCounts['L2进阶'], name: 'L2 进阶实战', itemStyle: { color: '#D4A853' } },
            { value: stats.levelCounts['L3机构'], name: 'L3 机构专业', itemStyle: { color: '#F43F5E' } },
          ],
        },
      ],
    };
  }, [isDark, stats.levelCounts]);

  const heroSurfaceClass =
    themeMode === 'obsidian'
      ? 'bg-gradient-to-br from-[#121622] via-[#0E111B] to-[#0A0C12] border-amber-500/20 text-slate-100'
      : themeMode === 'terminal'
        ? 'bg-gradient-to-br from-[#0B162C] via-[#081122] to-[#060B17] border-sky-500/25 text-slate-100'
        : themeMode === 'paper'
          ? 'bg-gradient-to-br from-[#FDFBF6] via-[#FAF5EA] to-[#F3EAD8] border-amber-800/20 text-[#261F16]'
          : 'bg-gradient-to-br from-white via-slate-50 to-slate-100/80 border-slate-200 text-slate-900';

  const heroSubTextClass = isDark
    ? 'text-slate-400'
    : themeMode === 'paper'
      ? 'text-[#6A5A45]'
      : 'text-slate-500';

  const kpiTileClass = isDark
    ? 'border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.05]'
    : themeMode === 'paper'
      ? 'border-amber-900/10 bg-white/60 hover:bg-white'
      : 'border-slate-200/80 bg-white/80 hover:bg-white';

  return (
    <div className="space-y-5">
      {/* ==================== 首屏 Bento 指挥舱：左侧全景控制台 + 右侧一键续读卡 ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* 左 8 列：克制高级主指挥卡 + 4 枚精简内嵌 KPI */}
        <div
          className={`lg:col-span-8 relative overflow-hidden rounded-2xl border p-4 sm:p-6 shadow-sm flex flex-col justify-between gap-5 ${heroSurfaceClass}`}
        >
          {/* 极淡顶部高定径向光晕 */}
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25 blur-3xl"
            style={{ background: accentHex }}
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-current/15 bg-current/[0.05] px-2.5 py-0.5 text-[11px] font-semibold">
                <span
                  className="h-1.5 w-1.5 rounded-full animate-pulse shrink-0"
                  style={{ backgroundColor: accentHex }}
                />
                <span className="font-mono tracking-tight">
                  FinData Terminal v{db.meta.version}
                </span>
                <span className="opacity-65">·</span>
                <span className="opacity-85 truncate">
                  {volumeCount} 卷 {chapters.length} 篇 · {db.meta.totalItems} 条机构数据
                </span>
              </div>

              <h1 className="font-editorial text-xl sm:text-[26px] font-bold tracking-tight leading-snug">
                全球金融市场与经济学 · 个人深度研究主阵地
              </h1>

              <p className={`text-xs sm:text-[13px] max-w-2xl leading-relaxed ${heroSubTextClass}`}>
                学（{volumeCount} 卷大典与世界地图）→ 写（量化回测台与 9 套 Python 源码）→ 算（9 大精算引擎）→ 练（{db.meta.totalQuizzes} 题与 12 场危机穿越）。
              </p>
            </div>

            <div className="flex sm:flex-col gap-2 shrink-0">
              <button
                onClick={() => onNavigateTab('review')}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:brightness-110"
                style={{
                  background:
                    themeMode === 'terminal'
                      ? 'linear-gradient(135deg, #38BDF8, #60A5FA)'
                      : 'linear-gradient(135deg, #E2B866, #C9963B)',
                }}
              >
                <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                路线与复盘室
              </button>
              <button
                onClick={() => onNavigateTab('atlas')}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  isDark
                    ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-100'
                    : 'border-slate-300/80 bg-white/70 hover:bg-white text-slate-800'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5 shrink-0 text-sky-500" />
                全球作战地图
              </button>
            </div>
          </div>

          {/* 4 枚极简高定 KPI 微格（取代过去占满整行的臃肿大卡） */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              onClick={() => onNavigateTab('explorer')}
              className={`text-left rounded-xl border p-3 transition ${kpiTileClass}`}
            >
              <div className={`flex items-center justify-between text-[11px] ${heroSubTextClass}`}>
                <span>全库数据条目</span>
                <Database className="w-3.5 h-3.5 text-sky-500" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-bold tabular-nums">{stats.total}</span>
                <span className="text-[10px] font-semibold text-emerald-500">
                  {db.meta.totalModules}专题
                </span>
              </div>
            </button>

            <button
              onClick={() => onNavigateTab('review')}
              className={`text-left rounded-xl border p-3 transition ${kpiTileClass}`}
            >
              <div className={`flex items-center justify-between text-[11px] ${heroSubTextClass}`}>
                <span>个人掌握度</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-bold text-emerald-500 tabular-nums">
                  {stats.pct}%
                </span>
                <span className={`font-mono text-[10px] ${heroSubTextClass}`}>
                  熟{stats.mastered + stats.familiar}
                </span>
              </div>
            </button>

            <button
              onClick={() => onNavigateTab('drill')}
              className={`text-left rounded-xl border p-3 transition ${kpiTileClass}`}
            >
              <div className={`flex items-center justify-between text-[11px] ${heroSubTextClass}`}>
                <span>到期闪卡/收藏</span>
                <Bookmark className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-bold text-amber-500 tabular-nums">
                  {dueReviewCount}
                </span>
                <span className={`font-mono text-[10px] ${heroSubTextClass}`}>
                  藏{bookmarks.length}
                </span>
              </div>
            </button>

            <button
              onClick={() => onNavigateTab('drill')}
              className={`text-left rounded-xl border p-3 transition ${kpiTileClass}`}
            >
              <div className={`flex items-center justify-between text-[11px] ${heroSubTextClass}`}>
                <span>真题盲测进度</span>
                <Trophy className="w-3.5 h-3.5 text-purple-500" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="font-mono text-2xl font-bold tabular-nums">
                  {solvedQuizIds.length}
                </span>
                <span className={`font-mono text-xs ${heroSubTextClass}`}>
                  /{db.meta.totalQuizzes}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* 右 4 列：「上次读到哪 · 一键续读」书房接续 Bento 卡 */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-4 fd-bento-card">
          {resumeChapter && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <BookOpen className="w-4 h-4 text-amber-500" />
                  书房一键续读
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  已精读 {readChaptersCount}/{chapters.length} 篇
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.round((readChaptersCount / Math.max(chapters.length, 1)) * 100)}%`,
                    backgroundColor: accentHex,
                  }}
                />
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                    style={{ backgroundColor: resumeChapter.volumeColor }}
                  >
                    {resumeChapter.volumeCode} · 第 {String(resumeChapter.chapterNum).padStart(2, '0')} 篇
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500 font-mono">
                    <Clock className="w-3 h-3" />
                    {resumeChapter.readMinutes}分钟
                    {isResumeRead && <span className="text-emerald-500 font-bold ml-1">已打卡</span>}
                  </span>
                </div>
                <div className="font-editorial font-bold text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                  {resumeChapter.title}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {resumeChapter.coreQuestion}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {resumeChapter && (
              <button
                onClick={() => onNavigateChapter(resumeChapter.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 py-2.5 px-4 text-xs font-bold transition shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                继续精读第 {String(resumeChapter.chapterNum).padStart(2, '0')} 篇
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onOpenPortfolio('builder')}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-indigo-500/35 bg-indigo-500/10 hover:bg-indigo-500/20 py-2 px-2.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 transition"
              >
                <PieChart className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                基金估值与组合台
              </button>
              <button
                onClick={() => onOpenQuant('sandbox')}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-teal-500/35 bg-teal-500/10 hover:bg-teal-500/20 py-2 px-2.5 text-[11px] font-bold text-teal-700 dark:text-teal-300 transition"
              >
                <Cpu className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                量化交易学院
              </button>
              <button
                onClick={onOpenFormulas}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] hover:border-amber-500/50 py-1.5 px-2.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition"
              >
                <ScrollText className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                24条核心公式墙
              </button>
              <button
                onClick={() => onNavigateTab('comparator')}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] hover:border-sky-500/50 py-1.5 px-2.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                {db.comparePresets.length}组同屏破盲区
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== 黄金日常区：16 周连续学习热力图 + 今日 5 分钟通勤微复盘 ==================== */}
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

      {/* ==================== 全球 24 小时跨市场实时交易时间钟 ==================== */}
      <GlobalMarketClock />

      {/* ==================== 底部三合一精简洞察区（告别 3 屏冗余长滚） ==================== */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              全库数据全景、专题矩阵与权威一手源
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              按需切换查看掌握统计图表、{db.meta.totalModules} 大硬核专题入口及 {db.officialSources.length} 个全球免费一手官方网站
            </p>
          </div>

          <div className="flex overflow-x-auto no-scrollbar rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-100/80 dark:bg-[#080D18] p-1 gap-1 shrink-0">
            {(
              [
                ['analytics', '掌握分布图表', BarChart3],
                ['modules', `${db.meta.totalModules}大专题矩阵 (${db.meta.totalItems})`, LayoutGrid],
                ['sources', `权威一手源 (${db.officialSources.length})`, Link2],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setBottomTab(id)}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  bottomTab === id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {bottomTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8">
              <div className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {db.meta.totalModules} 大核心专题数据规模与个人掌握分布
              </div>
              <EChartBox option={moduleBarOption} height={510} />
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#080D18] p-4 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  全库 {db.meta.totalItems} 条分层难度结构
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  点击下方难度卡片直接筛选进入对应层级学习
                </p>
              </div>
              <EChartBox option={levelPieOption} height={240} />
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                {(['L1入门', 'L2进阶', 'L3机构'] as const).map((lv) => (
                  <button
                    key={lv}
                    onClick={() => onNavigateModule('all', lv)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] py-1.5 text-center hover:border-amber-500/60 transition"
                  >
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      {lv}
                    </div>
                    <div className="font-mono text-xs text-slate-500">
                      {stats.levelCounts[lv]}条
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {bottomTab === 'modules' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {db.modules.map((m, idx) => {
              const done = stats.perModuleMastered[m.id] || 0;
              const pct = Math.round((done / m.count) * 100);
              return (
                <button
                  key={m.id}
                  onClick={() => onNavigateModule(m.id)}
                  className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#080D18] p-3.5 hover:border-amber-500/50 transition-all"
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
                  <div className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-amber-500 transition-colors">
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
        )}

        {bottomTab === 'sources' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {db.officialSources.map((src) => (
              <a
                key={src.name}
                href={src.url}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800/90 bg-slate-50/60 dark:bg-[#080D18] p-3.5 hover:border-amber-500/50 transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-500 transition">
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
        )}
      </section>
    </div>
  );
};
