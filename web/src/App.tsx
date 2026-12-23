import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Globe2,
  Database,
  GitCompare,
  Compass,
  Calculator,
  Cpu,
  PieChart,
  GraduationCap,
  Search,
  Menu,
  X,
  Terminal,
  HardDriveDownload,
  RotateCcw,
  ClipboardCheck,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';
import { db } from './data/db';
import { useStudyStore } from './store/useStudyStore';
import type { DataItem, NavTab, AcademyChapter, ThemeMode } from './types';
import { Dashboard } from './pages/Dashboard';
import type { ReviewDraftSeed } from './pages/StudyReviewHub';
import type { LabTab } from './pages/QuantLab';
import type { QuantHubTab } from './pages/QuantTradingHub';
import type { PortfolioHubTab } from './pages/PortfolioLab';
import type { SandboxSubTab } from './pages/MacroSandbox';
import type { MonthlyBattlePlan } from './components/AnnualBattleCalendar';
import type { DrillMode } from './pages/DrillCamp';
import { DetailDrawer } from './components/DetailDrawer';
import { CommandSearchModal } from './components/CommandSearchModal';
import { MarketPulseBar } from './components/MarketPulseBar';
import { BackupModal } from './components/BackupModal';
import { UserGuideModal } from './components/UserGuideModal';

// 路由级按需懒加载：大幅压缩首屏初始 JS 体积，让手机端与弱网秒开！
const StudyReviewHub = lazy(() => import('./pages/StudyReviewHub').then((m) => ({ default: m.StudyReviewHub })));
const Academy = lazy(() => import('./pages/Academy').then((m) => ({ default: m.Academy })));
const GlobalAtlas = lazy(() => import('./pages/GlobalAtlas').then((m) => ({ default: m.GlobalAtlas })));
const Explorer = lazy(() => import('./pages/Explorer').then((m) => ({ default: m.Explorer })));
const Comparator = lazy(() => import('./pages/Comparator').then((m) => ({ default: m.Comparator })));
const MacroSandbox = lazy(() => import('./pages/MacroSandbox').then((m) => ({ default: m.MacroSandbox })));
const QuantLab = lazy(() => import('./pages/QuantLab').then((m) => ({ default: m.QuantLab })));
const QuantTradingHub = lazy(() => import('./pages/QuantTradingHub').then((m) => ({ default: m.QuantTradingHub })));
const PortfolioLab = lazy(() => import('./pages/PortfolioLab').then((m) => ({ default: m.PortfolioLab })));
const DrillCamp = lazy(() => import('./pages/DrillCamp').then((m) => ({ default: m.DrillCamp })));

const ACADEMY_VOLUME_COUNT = new Set((db.academyChapters || []).map((c) => c.volumeCode)).size || 13;

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  short: string;
  dot: string;
  desc: string;
}[] = [
  { id: 'obsidian', label: '曜石黑金', short: '曜石金', dot: '#D4A853', desc: '顶级买方曜石黑金风' },
  { id: 'terminal', label: '彭博钛蓝', short: '钛蓝台', dot: '#38BDF8', desc: '华尔街高密度科技蓝黑风' },
  { id: 'light', label: '瓷白研报', short: '瓷白', dot: '#2563EB', desc: '投行净白研报风' },
  { id: 'paper', label: '书房暖纸', short: '暖纸', dot: '#B47B2B', desc: '经济学人护眼暖纸风' },
];

const NAV_GROUPS: {
  groupTitle: string;
  items: { id: NavTab; label: string; sub: string; icon: React.ElementType }[];
}[] = [
  {
    groupTitle: '学习与复盘主线',
    items: [
      { id: 'dashboard', label: '全景驾驶舱', sub: '续读 · 热力图 · 时钟', icon: LayoutDashboard },
      { id: 'review', label: '学习路线与复盘', sub: '八维雷达 · 五维日志', icon: ClipboardCheck },
      { id: 'academy', label: '深度学院大典', sub: `${ACADEMY_VOLUME_COUNT}卷 ${db.academyChapters?.length || 52}篇专著`, icon: BookOpen },
    ],
  },
  {
    groupTitle: '基金配置与量化工程',
    items: [
      { id: 'portfolio', label: '基金估值与组合台', sub: '16基沙盘 · 12参数', icon: PieChart },
      { id: 'quant', label: '量化交易学院', sub: '回测台 · Python全栈', icon: Cpu },
    ],
  },
  {
    groupTitle: '全球数据底座',
    items: [
      { id: 'atlas', label: '全球作战地图', sub: '5大图层 · 20经济体', icon: Globe2 },
      { id: 'explorer', label: '全市场数据百科', sub: `${db.meta.totalModules}模块 ${db.meta.totalItems}条`, icon: Database },
      { id: 'comparator', label: '横向对比台', sub: `${db.comparePresets.length}组同屏破盲区`, icon: GitCompare },
    ],
  },
  {
    groupTitle: '推演 · 精算 · 实战',
    items: [
      { id: 'sandbox', label: '宏观与作战月历', sub: `${db.macroScenarios.length}情景 · 12月历`, icon: Compass },
      { id: 'lab', label: '量化精算实验室', sub: '9大引擎 · 24公式墙', icon: Calculator },
      { id: 'drill', label: '闪卡·题库·危机', sub: `${db.meta.totalQuizzes}题 · 12场穿越`, icon: GraduationCap },
    ],
  },
];

export function App() {
  const {
    state,
    dueReviewUids,
    setThemeMode,
    toggleTheme,
    setItemStatus,
    reviewSm2Card,
    toggleBookmark,
    setItemNote,
    toggleCompareUid,
    setCompareUids,
    recordQuizResult,
    toggleChapterRead,
    setLastChapterId,
    setChapterNote,
    addReviewLog,
    updateReviewRetro,
    deleteReviewLog,
    toggleBookRead,
    recordCrisisResult,
    resetCrisisRun,
    exportBackupJson,
    importBackupJson,
    exportSyncCode,
    importSyncCode,
    exportMarkdownHandbook,
    exportFullAcademyEbook,
    resetProgress,
  } = useStudyStore();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [targetChapterId, setTargetChapterId] = useState<string | undefined>(undefined);
  const [targetLabTab, setTargetLabTab] = useState<LabTab | undefined>(undefined);
  const [targetQuantTab, setTargetQuantTab] = useState<QuantHubTab | undefined>(undefined);
  const [targetPortfolioTab, setTargetPortfolioTab] = useState<PortfolioHubTab | undefined>(undefined);
  const [targetSandboxTab, setTargetSandboxTab] = useState<SandboxSubTab | undefined>(undefined);
  const [targetDrillMode, setTargetDrillMode] = useState<DrillMode | undefined>(undefined);
  const [reviewDraftSeed, setReviewDraftSeed] = useState<ReviewDraftSeed | undefined>(undefined);
  const [detailItem, setDetailItem] = useState<DataItem | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);

  const echartsTheme: 'dark' | 'light' =
    state.theme === 'obsidian' || state.theme === 'terminal' ? 'dark' : 'light';
  const activeThemeMeta =
    THEME_OPTIONS.find((t) => t.id === state.theme) || THEME_OPTIONS[0];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setBackupOpen(false);
        setGuideOpen(false);
        setDetailItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const masteredCount = useMemo(
    () => Object.values(state.statuses).filter((s) => s === 'mastered').length,
    [state.statuses]
  );

  const handleNavigateModule = (modId: string, lv = 'all') => {
    setSelectedModule(modId);
    setLevelFilter(lv);
    setActiveTab('explorer');
    setMobileMenuOpen(false);
  };

  const handleNavigateChapter = (chapterId: string) => {
    setTargetChapterId(chapterId);
    setLastChapterId(chapterId);
    setActiveTab('academy');
    setMobileMenuOpen(false);
  };

  const handleNavigateLab = (labTab: LabTab) => {
    setTargetLabTab(labTab);
    setActiveTab('lab');
    setMobileMenuOpen(false);
  };

  const handleNavigateQuant = (sub?: QuantHubTab) => {
    if (sub) setTargetQuantTab(sub);
    setActiveTab('quant');
    setMobileMenuOpen(false);
  };

  const handleNavigatePortfolio = (sub?: PortfolioHubTab) => {
    if (sub) setTargetPortfolioTab(sub);
    setActiveTab('portfolio');
    setMobileMenuOpen(false);
  };

  const handleNavigateSandbox = (sub: SandboxSubTab) => {
    setTargetSandboxTab(sub);
    setActiveTab('sandbox');
    setMobileMenuOpen(false);
  };

  const handleNavigateDrill = (mode: DrillMode) => {
    setTargetDrillMode(mode);
    setActiveTab('drill');
    setMobileMenuOpen(false);
  };

  const handleStartChapterReview = (ch: AcademyChapter) => {
    setReviewDraftSeed({
      title: `专题精读复盘 · 第${String(ch.chapterNum).padStart(2, '0')}篇《${ch.title.slice(0, 18)}》`,
      cycleType: '事件专题复盘',
      thesisHint: `核心问题：${ch.coreQuestion}\n我的核心理解与市场对照：\n`,
      stamp: Date.now(),
    });
    setActiveTab('review');
    setMobileMenuOpen(false);
  };

  const handleStartMonthReview = (plan: MonthlyBattlePlan) => {
    const year = new Date().getFullYear();
    setReviewDraftSeed({
      title: `${year}-${String(plan.month).padStart(2, '0')} 月度宏观与作战月历复盘`,
      cycleType: '月度复盘',
      thesisHint: `【${plan.month}月主线】${plan.headline}\n• 央行/政策关注：${plan.centralBankAndPolicy[0] || ''}\n• 商品季节性焦点：${plan.commoditySeasonality[0] || ''}\n• 资金面与汇率暗流：${plan.liquidityAndFx[0] || ''}\n\n我的当月核心判断与观察：\n`,
      kpisHint: `【本月头号排雷警报】${plan.pitfall}`,
      actionHint: `重点核查关联指标：${plan.relatedCodes.join(' / ')}，月末对照五维背离红绿灯回看验证`,
      stamp: Date.now(),
    });
    setActiveTab('review');
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-slate-200/80 dark:border-slate-800/90">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md shrink-0"
          style={{
            background:
              state.theme === 'obsidian'
                ? 'linear-gradient(135deg, #E2B866, #A87624)'
                : state.theme === 'paper'
                  ? 'linear-gradient(135deg, #B47B2B, #784B14)'
                  : 'linear-gradient(135deg, #38BDF8, #2563EB)',
          }}
        >
          <Terminal className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-sm tracking-tight text-slate-900 dark:text-white truncate">
            FinData Terminal
          </div>
          <div className="font-mono text-[10px] font-semibold flex items-center gap-1.5">
            <span className="text-emerald-500">v{db.meta.version}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500 dark:text-slate-400">{activeThemeMeta.label}</span>
          </div>
        </div>
      </div>

      {/* 优雅三分组主导航（清晰留白 + 左光条激活态） */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {NAV_GROUPS.map((grp) => (
          <div key={grp.groupTitle} className="space-y-1">
            <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400/90">
              {grp.groupTitle}
            </div>
            {grp.items.map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  onClick={() => {
                    setActiveTab(nav.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`relative w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left transition ${
                    active
                      ? state.theme === 'obsidian'
                        ? 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-500/30'
                        : state.theme === 'terminal'
                          ? 'bg-sky-500/15 text-sky-200 ring-1 ring-sky-400/35'
                          : state.theme === 'paper'
                            ? 'bg-amber-800/10 text-[#6F3F0C] ring-1 ring-amber-700/25'
                            : 'bg-blue-600/10 text-blue-700 ring-1 ring-blue-500/25'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  {active && (
                    <span
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full"
                      style={{ backgroundColor: activeThemeMeta.dot }}
                    />
                  )}
                  <nav.icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? '' : 'text-slate-400'
                    }`}
                    style={active ? { color: activeThemeMeta.dot } : undefined}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold leading-tight">{nav.label}</div>
                    <div className={`text-[10px] mt-0.5 ${active ? 'opacity-80' : 'text-slate-400'}`}>
                      {nav.sub}
                    </div>
                  </div>
                  {nav.id === 'academy' && (
                    <span className="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold bg-purple-500/15 text-purple-500">
                      {state.readChapters.length}/{db.academyChapters?.length || 52}
                    </span>
                  )}
                  {nav.id === 'quant' && (
                    <span className="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold bg-teal-500/15 text-teal-500">
                      9源码
                    </span>
                  )}
                  {nav.id === 'portfolio' && (
                    <span className="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold bg-indigo-500/15 text-indigo-400">
                      温度计
                    </span>
                  )}
                  {nav.id === 'comparator' && state.compareUids.length > 0 && (
                    <span className="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold bg-blue-500/15 text-blue-500">
                      {state.compareUids.length}
                    </span>
                  )}
                  {nav.id === 'drill' && dueReviewUids.length > 0 && (
                    <span className="rounded-full bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {dueReviewUids.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}

        {/* 默认折叠的 20 专题快捷抽屉（让侧边栏清爽通透） */}
        <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
          <button
            onClick={() => setTopicsOpen((v) => !v)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.04] transition"
          >
            <span>{db.meta.totalModules} 专题快捷直达</span>
            {topicsOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {topicsOpen && (
            <div className="mt-1 space-y-0.5">
              {db.modules.map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleNavigateModule(m.id)}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition ${
                    activeTab === 'explorer' && selectedModule === m.id
                      ? 'bg-slate-200/80 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                    <span className="truncate">{m.shortName}</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">{m.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      <div className="border-t border-slate-200/80 dark:border-slate-800 p-3.5 bg-slate-50/70 dark:bg-[#090E1A]">
        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <span className="font-semibold text-slate-600 dark:text-slate-300">全库已掌握</span>
          <span className="font-mono font-bold text-emerald-500 tabular-nums">
            {masteredCount} / {db.meta.totalItems}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${Math.round((masteredCount / db.meta.totalItems) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="fd-app-shell flex min-h-screen text-slate-900 dark:text-slate-100">
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0B111E]/95 backdrop-blur-xl sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/70" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 w-64 bg-white dark:bg-[#0B111E] h-full shadow-2xl">
            <button onClick={() => setMobileMenuOpen(false)} className="absolute right-3 top-4 p-1 text-slate-400">
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶部金融终端状态栏 */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 sm:gap-3 border-b border-slate-200/90 dark:border-slate-800/90 bg-white/90 dark:bg-[#0B111E]/90 backdrop-blur-md px-3 sm:px-6 py-2 sm:py-2.5">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="打开完整菜单"
              className="lg:hidden rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center justify-between gap-2 sm:gap-3 w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-100/80 dark:bg-[#070B14] px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs text-slate-500 hover:border-blue-500/60 transition min-w-0"
            >
              <span className="flex items-center gap-1.5 sm:gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <span className="truncate sm:hidden">秒搜 {db.meta.totalItems} 条代码/指标...</span>
                <span className="truncate hidden sm:inline">
                  全局秒搜 {db.meta.totalItems} 条代码 / 20经济体 / 行业KPI / 危机史...
                </span>
              </span>
              <kbd className="hidden sm:inline-block rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 shrink-0">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setGuideOpen(true)}
              title="打开全站小白上手与详细使用指南"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-2 sm:px-2.5 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 transition"
            >
              <HelpCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="hidden sm:inline">使用指南</span>
            </button>
            <button
              onClick={() => setBackupOpen(true)}
              title="导入/导出进度备份或Markdown复习手册"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500/60 transition"
            >
              <HardDriveDownload className="w-3.5 h-3.5 text-emerald-500" />
              <span className="hidden sm:inline">备份导出</span>
            </button>
            <button
              onClick={() => {
                if (window.confirm('确定清空本地学习掌握进度、SM-2复习排期、收藏和错题本吗？')) {
                  resetProgress();
                }
              }}
              title="重置本地学习进度"
              className="hidden sm:inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-500 hover:text-rose-500 hover:border-rose-500/40 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            {/* 桌面端：四套高定主题一键切换微胶囊（方案A曜石金/瓷白/暖纸 + 方案B彭博钛蓝） */}
            <div className="hidden md:inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700/90 bg-slate-100/80 dark:bg-[#080D18] p-0.5 gap-0.5">
              {THEME_OPTIONS.map((t) => {
                const active = state.theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setThemeMode(t.id)}
                    title={t.desc}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: t.dot }}
                    />
                    <span>{t.short}</span>
                  </button>
                );
              })}
            </div>

            {/* 移动端：紧凑单键循环切换四套主题 */}
            <button
              onClick={toggleTheme}
              title={`当前：${activeThemeMeta.label}（点击切换四套主题）`}
              className="md:hidden inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] px-2 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition"
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: activeThemeMeta.dot }}
              />
              <span>{activeThemeMeta.short}</span>
            </button>
          </div>
        </header>

        {/* 全球核心宏观锚点脉搏条（16个实时快照直达详情抽屉） */}
        <MarketPulseBar onSelectItem={(it) => setDetailItem(it)} />

        {/* 主视图内容区（带轻量丝滑页面入场动效） */}
        <main className="flex-1 px-3 py-3.5 pb-24 sm:p-6 sm:pb-24 lg:pb-6 max-w-[1600px] w-full mx-auto">
          <div key={activeTab} className="fd-page-enter">
          {activeTab === 'dashboard' && (
            <Dashboard
              theme={echartsTheme}
              themeMode={state.theme}
              statuses={state.statuses}
              bookmarks={state.bookmarks}
              solvedQuizIds={state.solvedQuizIds}
              wrongQuizIds={state.wrongQuizIds}
              readChapters={state.readChapters}
              lastChapterId={state.lastChapterId}
              dueReviewCount={dueReviewUids.length}
              studyActivity={state.studyActivity || {}}
              crisisSolvedCount={Object.keys(state.crisisResults || {}).length}
              onSelectItem={(it) => setDetailItem(it)}
              onSetStatus={setItemStatus}
              onRecordQuiz={recordQuizResult}
              onOpenCrisis={() => handleNavigateDrill('crisis')}
              onOpenCalendar={() => handleNavigateSandbox('calendar')}
              onOpenFormulas={() => handleNavigateLab('formulas_v13')}
              onOpenQuant={handleNavigateQuant}
              onOpenPortfolio={handleNavigatePortfolio}
              onNavigateChapter={handleNavigateChapter}
              onNavigateModule={handleNavigateModule}
              onNavigateTab={(t) => setActiveTab(t)}
            />
          )}

          <Suspense
            fallback={
              <div className="py-20 text-center text-xs font-mono text-slate-400">
                正在加载终端研究模块...
              </div>
            }
          >
            {activeTab === 'review' && (
              <StudyReviewHub
                theme={echartsTheme}
                draftSeed={reviewDraftSeed}
                statuses={state.statuses}
                bookmarks={state.bookmarks}
                notes={state.notes}
                readChapters={state.readChapters}
                chapterNotes={state.chapterNotes}
                wrongQuizIds={state.wrongQuizIds}
                solvedQuizIds={state.solvedQuizIds}
                crisisSolvedCount={Object.keys(state.crisisResults || {}).length}
                reviewLogs={state.reviewLogs || []}
                readBooks={state.readBooks || []}
                onToggleBookRead={toggleBookRead}
                onAddReviewLog={addReviewLog}
                onUpdateReviewRetro={updateReviewRetro}
                onDeleteReviewLog={deleteReviewLog}
                onNavigateTab={(t) => setActiveTab(t)}
                onNavigateModule={(mid) => handleNavigateModule(mid)}
                onNavigateChapter={handleNavigateChapter}
                onNavigateLab={handleNavigateLab}
                onSelectItem={(it) => setDetailItem(it)}
                onOpenBackup={() => setBackupOpen(true)}
              />
            )}

            {activeTab === 'academy' && (
              <Academy
                initialChapterId={targetChapterId || state.lastChapterId}
                readChapters={state.readChapters}
                chapterNotes={state.chapterNotes}
                onTrackChapter={setLastChapterId}
                onToggleChapterRead={toggleChapterRead}
                onSetChapterNote={setChapterNote}
                onSelectItem={(it) => setDetailItem(it)}
                onNavigateTab={(t) => setActiveTab(t)}
                onStartChapterReview={handleStartChapterReview}
              />
            )}

            {activeTab === 'atlas' && (
              <GlobalAtlas theme={echartsTheme} onSelectItem={(it) => setDetailItem(it)} />
            )}

            {activeTab === 'explorer' && (
              <Explorer
                selectedModule={selectedModule}
                onSelectModule={setSelectedModule}
                levelFilter={levelFilter}
                onLevelFilterChange={setLevelFilter}
                statuses={state.statuses}
                bookmarks={state.bookmarks}
                compareUids={state.compareUids}
                onSelectItem={(it) => setDetailItem(it)}
                onSetStatus={setItemStatus}
                onToggleBookmark={toggleBookmark}
                onToggleCompare={toggleCompareUid}
              />
            )}

            {activeTab === 'comparator' && (
              <Comparator
                compareUids={state.compareUids}
                onSetCompareUids={setCompareUids}
                onToggleCompare={toggleCompareUid}
                onSelectItem={(it) => setDetailItem(it)}
              />
            )}

            {activeTab === 'sandbox' && (
              <MacroSandbox
                theme={echartsTheme}
                initialSubTab={targetSandboxTab}
                onSelectItem={(it) => setDetailItem(it)}
                onStartMonthReview={handleStartMonthReview}
              />
            )}

            {activeTab === 'lab' && <QuantLab theme={echartsTheme} initialLabTab={targetLabTab} />}

            {activeTab === 'quant' && (
              <QuantTradingHub
                theme={echartsTheme}
                initialSubTab={targetQuantTab}
                readChapters={state.readChapters}
                onNavigateChapter={handleNavigateChapter}
                onNavigateModule={(mid) => handleNavigateModule(mid)}
                onNavigateTab={(t) => setActiveTab(t)}
              />
            )}

            {activeTab === 'portfolio' && (
              <PortfolioLab
                theme={echartsTheme}
                initialSubTab={targetPortfolioTab}
                onNavigateChapter={handleNavigateChapter}
                onNavigateModule={(mid) => handleNavigateModule(mid)}
                onNavigateTab={(t) => setActiveTab(t)}
              />
            )}

            {activeTab === 'drill' && (
              <DrillCamp
                initialMode={targetDrillMode}
                statuses={state.statuses}
                sm2={state.sm2}
                dueReviewUids={dueReviewUids}
                onReviewSm2={reviewSm2Card}
                wrongQuizIds={state.wrongQuizIds}
                solvedQuizIds={state.solvedQuizIds}
                onRecordQuiz={recordQuizResult}
                crisisResults={state.crisisResults || {}}
                onRecordCrisis={recordCrisisResult}
                onResetCrisisRun={resetCrisisRun}
              />
            )}
          </Suspense>
          </div>
        </main>
      </div>

      {/* 移动端原生 App 级底部导航栏 (Bottom TabBar, 仅 < lg 显示) */}
      <nav
        aria-label="移动端主导航"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/90 dark:border-slate-800/90 bg-white/95 dark:bg-[#0B111E]/95 backdrop-blur-md safe-bottom"
      >
        <div className="grid grid-cols-5 h-14 max-w-lg mx-auto">
          {(
            [
              { id: 'academy', label: '学院', icon: BookOpen },
              { id: 'review', label: '复盘', icon: ClipboardCheck },
              { id: 'atlas', label: '地图', icon: Globe2 },
              { id: 'explorer', label: '百科', icon: Database },
            ] as const
          ).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-7 rounded-full bg-blue-600 dark:bg-blue-400" />
                )}
                <item.icon className="w-[18px] h-[18px]" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {/* 第 5 键：驾驶舱、基金估值与组合台、量化交易学院、9大实验室、300题与全27专题抽屉 */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
              ['dashboard', 'comparator', 'sandbox', 'lab', 'quant', 'portfolio', 'drill'].includes(activeTab)
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {['dashboard', 'comparator', 'sandbox', 'lab', 'quant', 'portfolio', 'drill'].includes(activeTab) && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-7 rounded-full bg-blue-600 dark:bg-blue-400" />
            )}
            <div className="relative">
              <GraduationCap className="w-[18px] h-[18px]" />
              {dueReviewUids.length > 0 && (
                <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-amber-500" />
              )}
            </div>
            <span>工具/题</span>
          </button>
        </div>
      </nav>

      {/* 全站悬浮「一键回顶」按钮（手机端自动避开底部 TabBar） */}
      {showBackTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="回到页面顶部"
          title="回到页面顶部"
          className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-[#0D1321]/90 text-slate-700 dark:text-slate-200 shadow-lg backdrop-blur-md hover:border-blue-500 hover:text-blue-500 transition"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {/* 全局四区聚合秒搜、跨端同步导出中心 & 右侧详情抽屉 */}
      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectItem={(it) => setDetailItem(it)}
        onNavigateChapter={handleNavigateChapter}
        onNavigateLab={handleNavigateLab}
        onNavigateQuant={handleNavigateQuant}
        onNavigatePortfolio={handleNavigatePortfolio}
        onNavigateSandbox={handleNavigateSandbox}
        onNavigateDrill={handleNavigateDrill}
        onNavigateTab={(t) => setActiveTab(t)}
      />

      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        onExportJson={exportBackupJson}
        onImportJson={importBackupJson}
        onExportSyncCode={exportSyncCode}
        onImportSyncCode={importSyncCode}
        onExportMarkdown={exportMarkdownHandbook}
        onExportFullEbook={exportFullAcademyEbook}
      />

      <UserGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onNavigateTab={(t) => setActiveTab(t)}
        onNavigateChapter={handleNavigateChapter}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenBackup={() => setBackupOpen(true)}
      />

      <DetailDrawer
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onSelectItem={(it) => setDetailItem(it)}
        status={detailItem ? state.statuses[detailItem.uid] || 'unlearned' : 'unlearned'}
        onSetStatus={setItemStatus}
        isBookmarked={detailItem ? state.bookmarks.includes(detailItem.uid) : false}
        onToggleBookmark={toggleBookmark}
        isCompared={detailItem ? state.compareUids.includes(detailItem.uid) : false}
        onToggleCompare={toggleCompareUid}
        note={detailItem ? state.notes[detailItem.uid] || '' : ''}
        onSetNote={setItemNote}
      />
    </div>
  );
}

export default App;
