import React, { useState, useMemo, useEffect } from 'react';
import {
  Map,
  ClipboardCheck,
  BookMarked,
  CheckCircle2,
  Circle,
  ArrowUpRight,
  PlusCircle,
  Trash2,
  AlertTriangle,
  Sparkles,
  Bookmark,
  StickyNote,
  History,
  Download,
  FileSearch,
} from 'lucide-react';
import { db, itemByUid } from '../data/db';
import { AnnualReportAndBooks } from '../components/AnnualReportAndBooks';
import { SkillRadarPanel } from '../components/SkillRadarPanel';
import { FundamentalToolkit } from '../components/FundamentalToolkit';
import type {
  DataItem,
  NavTab,
  StudyStatus,
  ReviewLogEntry,
  RadarSignalLevel,
} from '../types';
import type { LabTab } from './QuantLab';

export interface ReviewDraftSeed {
  title: string;
  cycleType: ReviewLogEntry['cycleType'];
  thesisHint: string;
  kpisHint?: string;
  actionHint?: string;
  stamp: number;
}

interface StudyReviewHubProps {
  theme: 'dark' | 'light';
  draftSeed?: ReviewDraftSeed;
  statuses: Record<string, StudyStatus>;
  bookmarks: string[];
  notes: Record<string, string>;
  readChapters: string[];
  chapterNotes: Record<string, string>;
  wrongQuizIds: string[];
  solvedQuizIds: string[];
  crisisSolvedCount: number;
  reviewLogs: ReviewLogEntry[];
  readBooks: string[];
  onToggleBookRead: (bookId: string) => void;
  onAddReviewLog: (entry: Omit<ReviewLogEntry, 'id' | 'createdAt'>) => void;
  onUpdateReviewRetro: (id: string, retroVerdict: string) => void;
  onDeleteReviewLog: (id: string) => void;
  onNavigateTab: (tab: NavTab) => void;
  onNavigateModule: (moduleId: string) => void;
  onNavigateChapter: (chapterId: string) => void;
  onNavigateLab: (labTab: LabTab) => void;
  onSelectItem: (item: DataItem) => void;
  onOpenBackup: () => void;
}

interface RoadmapStage {
  id: string;
  stageCode: string;
  title: string;
  weeks: string;
  color: string;
  goal: string;
  chapterIds: string[];
  moduleIds: string[];
  practiceActions: {
    label: string;
    hint: string;
    kind: 'tab' | 'lab' | 'module';
    target: string;
  }[];
}

const ROADMAP_STAGES: RoadmapStage[] = [
  {
    id: 'stage1',
    stageCode: 'STAGE 01',
    title: '宏观水龙头、全球地图与二级市场数据地基',
    weeks: '第 1 ~ 2 周 · 建立大局观',
    color: '#3B82F6',
    goal: '打通 US10Y / DXY / 中国社融 OMO 四大定价阀门、看懂全球 20 大经济体地理大局，彻底扫清指数与实盘 ETF 暗坑。',
    chapterIds: ['ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch49', 'ch50', 'ch51', 'ch52'],
    moduleIds: ['macro', 'fx_rates', 'global_equity', 'cn_equity', 'hk_overseas_cn', 'etf_vehicles', 'global_economies', 'practical_survival_guide'],
    practiceActions: [
      { label: '巡检全球作战地图 5 大图层', hint: '先建立全球枢纽、资金光流与 6 大海上咽喉空间感', kind: 'tab', target: 'atlas' },
      { label: '去横向对比台扫清宽基/ETF混淆', hint: '中证1000 vs 国证1000、沪深300 vs A500', kind: 'tab', target: 'comparator' },
      { label: '实测 52 期货风控与多腿期权 IV Crush', hint: '动手算清名义杠杆与降波杀', kind: 'lab', target: 'options' },
    ],
  },
  {
    id: 'stage2',
    stageCode: 'STAGE 02',
    title: '现代经济学内核、国际资本大循环与 DCF 估值建模',
    weeks: '第 3 ~ 5 周 · 穿透底层原理',
    color: '#8B5CF6',
    goal: '彻底掌握贷款创造存款、离岸欧洲美元、国际收支循环、宏观五大流派、微观博弈护城河以及亲手做三张表 DCF 估值。',
    chapterIds: ['ch10', 'ch11', 'ch12', 'ch13', 'ch14', 'ch15', 'ch17', 'ch18', 'ch34', 'ch36', 'ch41', 'ch42', 'ch45', 'ch46', 'ch47', 'ch48'],
    moduleIds: ['industry_kpis', 'crisis_history', 'finance_strategies', 'corp_econ_models', 'valuation_flows', 'data_dictionary', 'sector_val_forensics', 'case_studies_forensics', 'fundamental_research_guide'],
    practiceActions: [
      { label: '亲手跑一遍 DCF 三张表估值建模台', hint: '体验 5×5 WACC × g 敏感性热力矩阵', kind: 'lab', target: 'dcf_v8' },
      { label: '推演 12 大宏观冲击情景与 9 条产业链', hint: '建立“牵一发而动全身”跨资产条件反射', kind: 'tab', target: 'sandbox' },
    ],
  },
  {
    id: 'stage3',
    stageCode: 'STAGE 03',
    title: '机构对手盘博弈、大类配置模型与个人风控工程',
    weeks: '第 6 ~ 8 周 · 锻造个人系统',
    color: '#10B981',
    goal: '看穿险资 FVOCI、公募排名、Pod Shop 与回购黑窗等 30 类资金行为，配好自己的本土改良全天候底座并通过四大危机压力测试。',
    chapterIds: ['ch06', 'ch07', 'ch08', 'ch09', 'ch19', 'ch20', 'ch21', 'ch22', 'ch23', 'ch24', 'ch33'],
    moduleIds: ['institutional_players', 'calendar_rules', 'commodities', 'futures', 'options', 'yield_alt_crypto'],
    practiceActions: [
      { label: '给自己的配置做四大历史危机压力测试', hint: '测算 2008 / 2020 / 2022 极限回撤与心理红线', kind: 'lab', target: 'stress_dca_v8' },
      { label: '挑战 40 道交易台实战盘面诊断题', hint: '把数据口径、税务、汇率与仓位算账练成肌肉记忆', kind: 'tab', target: 'drill' },
    ],
  },
  {
    id: 'stage4',
    stageCode: 'STAGE 04',
    title: '交易台深水区：固收精算、二阶 Greeks、地下管道与大师合流',
    weeks: '第 9 ~ 12 周 · 机构级融会贯通',
    color: '#EC4899',
    goal: '深入零息曲线拔靴、DV01/正凸性、Vanna/Charm 波动率曲面、Grinold 基本定律、肥尾 CVaR、美债 QRA/DR007 管道与五维顶底背离侦测。',
    chapterIds: ['ch16', 'ch25', 'ch26', 'ch27', 'ch28', 'ch29', 'ch30', 'ch31', 'ch32', 'ch35'],
    moduleIds: ['quant_pricing_fi', 'macro_plumbing_cycles'],
    practiceActions: [
      { label: '实测中美收益率曲线形态与 1 年骑乘收益', hint: '动手拉出倒挂、牛陡与熊陡曲线', kind: 'lab', target: 'yield_curve_v8' },
      { label: '实测固收 DV01 凸性 & Grinold IR / 肥尾 CVaR', hint: '感受量化大数定律与幂律肥尾毁灭倍数', kind: 'lab', target: 'fi_quant_v7' },
    ],
  },
  {
    id: 'stage5',
    stageCode: 'STAGE 05',
    title: '量化交易与 Python 代码工程全栈实战（独立大类）',
    weeks: '第 13 ~ 16 周 · 从数学原理到实盘工程',
    color: '#14B8A6',
    goal: '彻底打通数理统计平稳性/多重检验、AKShare/FRED 取数与 PIT 财报防泄露、多因子中性化/协整配对/CTA/LightGBM/HRP 工业级 Python 源码与实盘 7 大防造假风控闭环。',
    chapterIds: ['ch37', 'ch38', 'ch39', 'ch40', 'ch43', 'ch44'],
    moduleIds: ['quant_trading_eng', 'case_studies_forensics'],
    practiceActions: [
      { label: '进入量化交易学院 · 回测台 / 9套源码 / quant_starter 本地包', hint: '在浏览器实测未来函数作弊对比，并克隆 quant_starter 回自己电脑一键跑通', kind: 'tab', target: 'quant' },
      { label: '挑战 70 道盘面快照、龙头财报与量化代码抓虫真题', hint: '识别银行拨备粉饰、SBC 稀释、shift(1) 未来泄露与微盘股 DMA 踩踏', kind: 'tab', target: 'drill' },
    ],
  },
];

const BIAS_OPTIONS = [
  '锚定历史成本价',
  '处置效应(卖牛留熊)',
  'FOMO追高焦虑',
  '确认偏误(只看多头)',
  '近因偏差线性外推',
  '过度自信加仓/杠杆',
  '本期严格按清单执行(无显著情绪偏差)',
];

const RADAR_DIMS: { key: keyof ReviewLogEntry['radarSignals']; label: string; hint: string }[] = [
  { key: 'credit', label: '① 信用利差 HY OAS', hint: '绿=稳健收窄 / 红=走阔>4.5%背离' },
  { key: 'curve', label: '② 利率曲线 2s10s', hint: '绿=健康陡峭 / 红=深倒挂或衰退牛陡' },
  { key: 'commodity', label: '③ 铜金比 & 期限结构', hint: '绿=实体回暖 / 红=铜金比背离或深Contango' },
  { key: 'breadth', label: '④ 宽度 RSP / ERP / AH', hint: '绿=高赔率冰点 / 红=极窄抱团低赔率' },
  { key: 'sentiment', label: '⑤ COT / 基金 / 回购', hint: '绿=冰点回购潮 / 红=95%+极端沸点' },
];

export const StudyReviewHub: React.FC<StudyReviewHubProps> = ({
  theme,
  draftSeed,
  statuses,
  bookmarks,
  notes,
  readChapters,
  chapterNotes,
  wrongQuizIds,
  solvedQuizIds,
  crisisSolvedCount,
  reviewLogs,
  readBooks,
  onToggleBookRead,
  onAddReviewLog,
  onUpdateReviewRetro,
  onDeleteReviewLog,
  onNavigateTab,
  onNavigateModule,
  onNavigateChapter,
  onNavigateLab,
  onSelectItem,
  onOpenBackup,
}) => {
  const [subTab, setSubTab] = useState<'roadmap' | 'fundamental' | 'journal' | 'weakness' | 'annual_books'>('roadmap');

  // 周期复盘表单状态
  const defaultPeriod = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')} 月度宏观与学习复盘`;
  const [periodLabel, setPeriodLabel] = useState(defaultPeriod);
  const [cycleType, setCycleType] = useState<ReviewLogEntry['cycleType']>('月度复盘');
  const [macroRegime, setMacroRegime] = useState('中国低利率资产荒 + 全球高波动再平衡');
  const [radarSignals, setRadarSignals] = useState<ReviewLogEntry['radarSignals']>({
    credit: 'green',
    curve: 'neutral',
    commodity: 'neutral',
    breadth: 'green',
    sentiment: 'neutral',
  });
  const [waterValveNote, setWaterValveNote] = useState('');
  const [coreThesis, setCoreThesis] = useState('');
  const [falsifiableKpis, setFalsifiableKpis] = useState('');
  const [biasChecked, setBiasChecked] = useState<string[]>([]);
  const [actionPlan, setActionPlan] = useState('');
  const [saveToast, setSaveToast] = useState(false);

  // 从深度学院或全年作战月历点击「新建复盘」时自动切入复盘表单并预填上下文
  useEffect(() => {
    if (!draftSeed) return;
    setSubTab('journal');
    setPeriodLabel(draftSeed.title);
    setCycleType(draftSeed.cycleType);
    setCoreThesis(draftSeed.thesisHint);
    if (draftSeed.kpisHint !== undefined) setFalsifiableKpis(draftSeed.kpisHint);
    if (draftSeed.actionHint !== undefined) setActionPlan(draftSeed.actionHint);
  }, [draftSeed]);

  // 全局进度指标
  const totalChapters = db.academyChapters?.length || 32;
  const masteredCount = useMemo(
    () => Object.values(statuses).filter((s) => s === 'mastered').length,
    [statuses]
  );

  const toggleBias = (b: string) => {
    setBiasChecked((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  };

  const handleSaveLog = () => {
    if (!periodLabel.trim() && !coreThesis.trim()) return;
    onAddReviewLog({
      periodLabel: periodLabel.trim() || defaultPeriod,
      cycleType,
      macroRegime,
      radarSignals,
      waterValveNote: waterValveNote.trim(),
      coreThesis: coreThesis.trim(),
      falsifiableKpis: falsifiableKpis.trim(),
      biasChecked,
      actionPlan: actionPlan.trim(),
    });
    setWaterValveNote('');
    setCoreThesis('');
    setFalsifiableKpis('');
    setBiasChecked([]);
    setActionPlan('');
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2600);
  };

  const wrongQuestions = useMemo(
    () => wrongQuizIds.map((id) => db.quizBank.find((q) => q.id === id)).filter(Boolean),
    [wrongQuizIds]
  );

  const notedChapters = useMemo(
    () =>
      Object.entries(chapterNotes || {})
        .filter(([, text]) => text.trim().length > 0)
        .map(([id, text]) => ({
          chapter: db.academyChapters?.find((c) => c.id === id),
          text,
        }))
        .filter((x) => Boolean(x.chapter)),
    [chapterNotes]
  );

  const bookmarkedItems = useMemo(
    () => bookmarks.map((uid) => itemByUid[uid]).filter(Boolean),
    [bookmarks]
  );

  const signalStyle = (lv: RadarSignalLevel) =>
    lv === 'green'
      ? 'bg-emerald-500 text-white border-emerald-500'
      : lv === 'red'
        ? 'bg-rose-500 text-white border-rose-500'
        : 'bg-amber-500 text-white border-amber-500';

  const signalLabel = (lv: RadarSignalLevel) =>
    lv === 'green' ? '安全/机会' : lv === 'red' ? '背离警报' : '中性观察';

  return (
    <div className="space-y-5">
      {/* 顶部学习与复盘作战室横幅 */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-[#0B1426] via-[#13213D] to-[#0D1321] p-4 sm:p-5 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              学 · 算 · 测 · 复盘 · 个人金融知识沉淀中枢
            </div>
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
              系统学习路线图 & 个人周期复盘作战室
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              按 5 大阶段循序攻克全站 {new Set((db.academyChapters || []).map((c) => c.volumeCode)).size || 10} 卷 {totalChapters} 篇专著、{db.meta.totalModules} 专题 {db.meta.totalItems} 条数据、量化交易学院与 9 大精算引擎；定期用五维背离仪表盘写下可证伪复盘档案！
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:gap-2.5 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-center">
              <div className="text-[10px] text-slate-300">学院精读</div>
              <div className="font-mono text-base font-bold text-emerald-300">
                {readChapters.length}/{totalChapters}
              </div>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-center">
              <div className="text-[10px] text-slate-300">百科掌握 · 真题</div>
              <div className="font-mono text-base font-bold text-cyan-300">
                {masteredCount} · {solvedQuizIds.length}/{db.meta.totalQuizzes}
              </div>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-center">
              <div className="text-[10px] text-slate-300">已沉淀复盘</div>
              <div className="font-mono text-base font-bold text-amber-300">
                {reviewLogs.length} 期
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 三大核心视图切换栏 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-2.5 shadow-sm">
        <div className="flex overflow-x-auto no-scrollbar gap-1.5 w-full sm:w-auto">
          {(
            [
              ['roadmap', '5阶系统通关路线图', Map],
              ['fundamental', '现金流8象限 & 1页投研备忘录', Sparkles],
              ['journal', `个人周期复盘作战台 (${reviewLogs.length})`, ClipboardCheck],
              ['annual_books', `年报15问 & 24本原典 (${readBooks.length}/24)`, FileSearch],
              ['weakness', `错题 · 笔记 · 收藏 (${wrongQuestions.length + notedChapters.length + bookmarkedItems.length})`, BookMarked],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setSubTab(id)}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                subTab === id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {label}
            </button>
          ))}
        </div>

        <button
          onClick={onOpenBackup}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 transition shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          导出全套笔记与复盘 (.md / .json)
        </button>
      </div>

      {/* ==================== SUBTAB 1: 八维能力雷达图 & 4 阶系统通关路线图 ==================== */}
      {subTab === 'roadmap' && (
        <div className="space-y-4">
          <SkillRadarPanel
            theme={theme}
            statuses={statuses}
            readChapters={readChapters}
            solvedQuizIds={solvedQuizIds}
            wrongQuizIds={wrongQuizIds}
            crisisSolvedCount={crisisSolvedCount}
            reviewLogsCount={reviewLogs.length}
            readBooksCount={readBooks.length}
            onNavigateChapter={onNavigateChapter}
            onNavigateModule={onNavigateModule}
            onNavigateLab={onNavigateLab}
            onNavigateTab={onNavigateTab}
          />
          {ROADMAP_STAGES.map((st) => {
            const stageChs = st.chapterIds
              .map((id) => db.academyChapters?.find((c) => c.id === id))
              .filter(Boolean);
            const chDone = st.chapterIds.filter((id) => readChapters.includes(id)).length;
            const stageItems = db.items.filter((it) => st.moduleIds.includes(it.moduleId));
            const itemsDone = stageItems.filter((it) => statuses[it.uid] === 'mastered').length;
            const chPct = st.chapterIds.length ? Math.round((chDone / st.chapterIds.length) * 100) : 0;

            return (
              <section
                key={st.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-md px-2 py-0.5 font-mono text-[11px] font-bold text-white"
                        style={{ backgroundColor: st.color }}
                      >
                        {st.stageCode}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {st.weeks}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      {st.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {st.goal}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="min-w-[135px]">
                      <div className="flex justify-between text-[11px] font-mono mb-1">
                        <span className="text-slate-500">精读 {chDone}/{st.chapterIds.length} 篇</span>
                        <span className="font-bold text-emerald-500">{chPct}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${chPct}%`, backgroundColor: st.color }}
                        />
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400 font-mono">
                        关联百科掌握：{itemsDone}/{stageItems.length} 条
                      </div>
                    </div>
                  </div>
                </div>

                {/* 本阶段必读深度学院篇章 */}
                <div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                    1. 按顺序精读本阶段深度学院专著（点击直达正文）：
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {stageChs.map((ch) => {
                      if (!ch) return null;
                      const done = readChapters.includes(ch.id);
                      return (
                        <button
                          key={ch.id}
                          onClick={() => onNavigateChapter(ch.id)}
                          className={`group flex items-center justify-between gap-2 text-left rounded-xl border px-3 py-2 transition ${
                            done
                              ? 'border-emerald-500/30 bg-emerald-500/5'
                              : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#080D18] hover:border-blue-500/50'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                              第 {String(ch.chapterNum).padStart(2, '0')} 篇 · {ch.title}
                            </span>
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 本阶段配套专题与动手实验室 */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                  <div className="lg:col-span-6">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                      2. 配套精查的数据百科专题：
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {st.moduleIds.map((mid) => {
                        const mod = db.modules.find((m) => m.id === mid);
                        if (!mod) return null;
                        return (
                          <button
                            key={mid}
                            onClick={() => onNavigateModule(mid)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] hover:border-blue-500/60 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 transition"
                          >
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: mod.color }} />
                            {mod.shortName} ({mod.count})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                      3. 本阶段必做动手演练任务：
                    </div>
                    <div className="space-y-1.5">
                      {st.practiceActions.map((act) => (
                        <button
                          key={act.label}
                          onClick={() => {
                            if (act.kind === 'lab') onNavigateLab(act.target as LabTab);
                            else if (act.kind === 'module') onNavigateModule(act.target);
                            else onNavigateTab(act.target as NavTab);
                          }}
                          className="w-full flex items-center justify-between gap-2 text-left rounded-lg border border-blue-500/25 bg-blue-500/5 hover:bg-blue-500/10 px-3 py-2 transition"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-blue-600 dark:text-blue-400">{act.label}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{act.hint}</div>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-blue-500 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* ==================== SUBTAB 2: 个人周期复盘与五维宏观作战台 ==================== */}
      {subTab === 'journal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* 左侧：新建本期结构化复盘表单 */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-blue-500" />
                新建一期结构化学习与宏观复盘档案
              </h2>
              {saveToast && (
                <span className="text-xs font-bold text-emerald-500">已永久存入本地复盘库！</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="sm:col-span-2">
                <label className="text-slate-500 block mb-1">复盘标题 / 周期</label>
                <input
                  type="text"
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  placeholder="例如：2026-12 月度五维复盘"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">复盘类型</label>
                <select
                  value={cycleType}
                  onChange={(e) => setCycleType(e.target.value as ReviewLogEntry['cycleType'])}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="周度复盘">周度复盘</option>
                  <option value="月度复盘">月度复盘</option>
                  <option value="季/年度复盘">季/年度复盘</option>
                  <option value="事件专题复盘">事件专题复盘</option>
                </select>
              </div>
            </div>

            <div className="text-xs">
              <label className="text-slate-500 block mb-1">当前全球与国内宏观象限定性</label>
              <input
                type="text"
                value={macroRegime}
                onChange={(e) => setMacroRegime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* 五维顶底背离红绿灯自检 */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                五维跨市场先行背离红绿灯自检（对照第 31 篇 SOP）
              </div>
              <div className="space-y-2">
                {RADAR_DIMS.map((d) => (
                  <div key={d.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{d.label}</span>
                      <span className="ml-1.5 text-[10.5px] text-slate-400 hidden sm:inline">{d.hint}</span>
                    </div>
                    <div className="inline-flex gap-1 shrink-0">
                      {(['green', 'neutral', 'red'] as const).map((lv) => (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => setRadarSignals((prev) => ({ ...prev, [d.key]: lv }))}
                          className={`rounded-md border px-2 py-0.5 text-[10.5px] font-semibold transition ${
                            radarSignals[d.key] === lv
                              ? signalStyle(lv)
                              : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white'
                          }`}
                        >
                          {signalLabel(lv)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-500 block mb-1">
                  全球与中国水龙头关键数值快照（如 US10Y / DXY / 美元净流动性 / CN10Y / R007-DR007）
                </label>
                <input
                  type="text"
                  value={waterValveNote}
                  onChange={(e) => setWaterValveNote(e.target.value)}
                  placeholder="例：US10Y=4.2%, DXY=103.5, CN10Y=1.85%, R007-DR007=+12bp, 沪深300 ERP=6.5%"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-slate-500 block mb-1">
                  本期核心研判、市场观察与最深刻的学习收获
                </label>
                <textarea
                  rows={3}
                  value={coreThesis}
                  onChange={(e) => setCoreThesis(e.target.value)}
                  placeholder="写下本期读完哪些篇章、对当前市场宏观/行业/机构资金流的核心理解..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] p-3 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              <div>
                <label className="text-slate-500 block mb-1">
                  反确认偏误铁律：写下未来 1~2 个季度能【证伪我当前判断】的 2 个客观硬 KPI
                </label>
                <textarea
                  rows={2}
                  value={falsifiableKpis}
                  onChange={(e) => setFalsifiableKpis(e.target.value)}
                  placeholder="例：① 若美国 HY OAS 突破 4.8% 且初请连续高于 26 万，说明软着陆证伪；② 若中国社融中长贷连续 3 月回升..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-slate-500 block mb-1.5">
                  行为金融自省（勾选本期看盘/思考中冒头的人性偏差）：
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {BIAS_OPTIONS.map((b) => {
                    const checked = biasChecked.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => toggleBias(b)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                          checked
                            ? 'bg-purple-600 text-white border-purple-600'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-500/50'
                        }`}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-slate-500 block mb-1">下周期学习与跟踪行动清单</label>
                <input
                  type="text"
                  value={actionPlan}
                  onChange={(e) => setActionPlan(e.target.value)}
                  placeholder="例：精读第 25~26 篇固收与 Vanna、把错题本清零、下月初核对非农与社融"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <button
              onClick={handleSaveLog}
              className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 py-2.5 text-xs sm:text-sm font-bold text-white shadow transition"
            >
              归档保存本期复盘记录（永久本地存储 · 支持导出 Markdown）
            </button>
          </div>

          {/* 右侧：历史多期复盘档案与「3个月后事后回看验证」时间轴 */}
          <div className="lg:col-span-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History className="w-4 h-4 text-amber-500" />
                历史复盘档案库与事后回看校验 ({reviewLogs.length} 期)
              </h2>
            </div>

            {reviewLogs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-[#0D1321]/70 p-6 text-center space-y-2">
                <ClipboardCheck className="w-8 h-8 text-blue-500 mx-auto opacity-80" />
                <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  写下你的第 1 份周期复盘档案吧！
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  顶级投资人最大的进化秘诀，不是每天刷 100 条快讯，而是<strong>把今天的宏观数据快照、核心判断和可证伪 KPI 白纸黑字存下来</strong>——3 个月后回头对照“事后验证框”，你的宏观与微观直觉会以肉眼可见的速度暴涨！
                </p>
              </div>
            ) : (
              reviewLogs.map((lg) => (
                <article
                  key={lg.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 space-y-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-blue-500/15 px-2 py-0.5 text-[10.5px] font-bold text-blue-600 dark:text-blue-400">
                          {lg.cycleType}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">{lg.createdAt}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        {lg.periodLabel}
                      </h3>
                      <div className="text-xs text-slate-500 mt-0.5">宏观象限：{lg.macroRegime}</div>
                    </div>
                    <button
                      onClick={() => onDeleteReviewLog(lg.id)}
                      title="删除此期复盘"
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 五维灯汇总胶囊 */}
                  <div className="flex flex-wrap gap-1.5">
                    {RADAR_DIMS.map((d) => (
                      <span
                        key={d.key}
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${signalStyle(lg.radarSignals[d.key])}`}
                      >
                        {d.label.split(' ')[1]}：{signalLabel(lg.radarSignals[d.key])}
                      </span>
                    ))}
                  </div>

                  {lg.waterValveNote && (
                    <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] px-3 py-2 text-xs font-mono text-slate-700 dark:text-slate-300">
                      水龙头快照：{lg.waterValveNote}
                    </div>
                  )}

                  {lg.coreThesis && (
                    <div className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                      <strong>核心研判与收获：</strong>
                      {lg.coreThesis}
                    </div>
                  )}

                  {lg.falsifiableKpis && (
                    <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                      <strong>可证伪验证 KPI：</strong>
                      {lg.falsifiableKpis}
                    </div>
                  )}

                  {lg.biasChecked.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-slate-500">行为自省：</span>
                      {lg.biasChecked.map((b) => (
                        <span key={b} className="rounded bg-purple-500/15 px-2 py-0.5 text-purple-600 dark:text-purple-300 font-medium">
                          {b}
                        </span>
                      ))}
                    </div>
                  )}

                  {lg.actionPlan && (
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      <strong>行动计划：</strong>
                      {lg.actionPlan}
                    </div>
                  )}

                  {/* 事后回看验证框 */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <label className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block mb-1">
                      事后回看验证（几个月后回来对照：当初哪条看对了、哪条被 KPI 证伪了？）
                    </label>
                    <textarea
                      rows={2}
                      value={lg.retroVerdict || ''}
                      onChange={(e) => onUpdateReviewRetro(lg.id, e.target.value)}
                      placeholder="日后回看时在此补录客观验证结论（自动保存）..."
                      className="w-full rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* ==================== SUBTAB NEW: 现金流 8 象限诊断器 & 买方 1 页投研备忘录 ==================== */}
      {subTab === 'fundamental' && (
        <FundamentalToolkit
          onNavigateChapter={onNavigateChapter}
          onSaveMemoToReview={onAddReviewLog}
        />
      )}

      {/* ==================== SUBTAB 4: 一手年报精读 15 问体检单 & 24 本跨学科殿堂书单 ==================== */}
      {subTab === 'annual_books' && (
        <AnnualReportAndBooks
          readBooks={readBooks}
          onToggleBookRead={onToggleBookRead}
          onNavigateChapter={onNavigateChapter}
          onNavigateLab={onNavigateLab}
          onTransferAuditToReview={({ title, summary, kpis }) => {
            setSubTab('journal');
            setPeriodLabel(title);
            setCycleType('事件专题复盘');
            setCoreThesis(summary);
            setFalsifiableKpis(kpis);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* ==================== SUBTAB 3: 错题、学院笔记与重点收藏聚合复盘中心 ==================== */}
      {subTab === 'weakness' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 左半区：盲测错题本 */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                盲测错题集中消灭区 ({wrongQuestions.length} 题)
              </h2>
              <button
                onClick={() => onNavigateTab('drill')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                去题库刷题 <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {wrongQuestions.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                当前错题本为空！去「SM-2 闪卡与 160 题库」挑战高阶盘面实战诊断题吧。
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {wrongQuestions.map((q) => {
                  if (!q) return null;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3 space-y-1.5 text-xs"
                    >
                      <div className="font-bold text-slate-900 dark:text-white leading-snug">
                        [{q.id.toUpperCase()}] {q.question}
                      </div>
                      <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        正确答案：{String.fromCharCode(65 + q.answer)}. {q.options[q.answer]}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        解析：{q.explanation}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 右半区：学院个人心得 + 重点收藏百科条目 */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-3 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <StickyNote className="w-4 h-4 text-amber-500" />
                我的深度学院研读心得汇总 ({notedChapters.length} 篇)
              </h2>
              {notedChapters.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  在任意深度学院篇章底部写下读后感与市场联想，都会自动汇聚到这里方便随时复习。
                </div>
              ) : (
                <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                  {notedChapters.map(({ chapter, text }) => {
                    if (!chapter) return null;
                    return (
                      <button
                        key={chapter.id}
                        onClick={() => onNavigateChapter(chapter.id)}
                        className="w-full text-left rounded-xl border border-amber-500/25 bg-amber-500/5 hover:border-amber-500/60 p-3 transition"
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          第 {chapter.chapterNum} 篇 · {chapter.title}
                        </div>
                        <div className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-3 whitespace-pre-wrap">
                          {text}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-3 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-blue-500" />
                重点收藏的数据条目与排雷笔记 ({bookmarkedItems.length} 条)
              </h2>
              {bookmarkedItems.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  在 20 大专题数据百科中点击星标收藏高频核心指标，即可在此一键穿透复习。
                </div>
              ) : (
                <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                  {bookmarkedItems.map((it) => (
                    <button
                      key={it.uid}
                      onClick={() => onSelectItem(it)}
                      className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 bg-slate-50/50 dark:bg-[#080D18] p-2.5 transition flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {it.name}{' '}
                          <span className="font-mono text-[11px] font-normal text-blue-500">({it.code})</span>
                        </div>
                        {notes[it.uid] && (
                          <div className="text-[11px] text-amber-600 dark:text-amber-400 truncate mt-0.5">
                            笔记：{notes[it.uid]}
                          </div>
                        )}
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
