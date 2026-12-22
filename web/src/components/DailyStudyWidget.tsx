import React, { useState, useMemo } from 'react';
import {
  Flame,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Sparkles,
  Quote,
  ArrowUpRight,
  CalendarDays,
  BookOpen,
  Zap,
} from 'lucide-react';
import { db } from '../data/db';
import { getLocalDateKey } from '../store/useStudyStore';
import type { DataItem, StudyStatus } from '../types';

const MASTER_QUOTES: { author: string; role: string; quote: string; cue: string }[] = [
  {
    author: '霍华德·马克斯 (Howard Marks)',
    role: '橡树资本联席创始人',
    quote: '大多数人把风险定义为波动率，但真正的风险只有一种——不可逆的永久性本金损失。',
    cue: '盘面大震荡前默念：是否加了扛不住回撤的杠杆？',
  },
  {
    author: '查理·芒格 (Charlie Munger)',
    role: '伯克希尔副董事长',
    quote: '宏观是我们必须承受的，微观才是我们可以有所作为的；反过来想，总是反过来想。',
    cue: '买前先用「逆向 DCF」反推市场已定价了多高的增速。',
  },
  {
    author: '斯坦利·德鲁肯米勒 (Stanley Druckenmiller)',
    role: '杜肯资本创始人',
    quote: '真正决定你长期复利的不是你看对了多少次，而是你看对时赚了多少、看错时亏了多少。',
    cue: '赔率与仓位匹配度，远胜于胜率执念。',
  },
  {
    author: '纳西姆·塔勒布 (Nassim Taleb)',
    role: '《黑天鹅》《反脆弱》作者',
    quote: '如果一条河平均水深只有 1.2 米，千万不要闭着眼睛走过去——肥尾极值会把正态分布模型淹死。',
    cue: '检查组合在 2008 / 2020 / 2022 压力测试中的极限回撤。',
  },
  {
    author: '瑞·达利欧 (Ray Dalio)',
    role: '桥水基金创始人',
    quote: '找到 10~15 个互不相关的优质回报流，是投资界唯一真正的免费午餐（分散化圣杯）。',
    cue: '通胀期股债同跌时，记得看看商品、黄金与短债。',
  },
  {
    author: '乔治·索罗斯 (George Soros)',
    role: '量子基金创始人',
    quote: '市场价格不仅反映基本面，还会通过融资成本与情绪反过来改写基本面——这就是反身性。',
    cue: '警惕高杠杆正反馈末端的流动性踩踏逆转。',
  },
  {
    author: '沃伦·巴菲特 (Warren Buffett)',
    role: '伯克希尔·哈撒韦',
    quote: '只有在退潮时，你才知道谁一直在裸泳。安全边际是为了让你在算错时依然活下来。',
    cue: '看财报先核对经营现金流净额与自由现金流，不轻信账面净利。',
  },
  {
    author: '约翰·博格 (John Bogle)',
    role: '先锋集团创始人',
    quote: '投资中你得不到你没付出的东西，但你一定能留住你没有交给高昂管理费与频繁交易成本的复利。',
    cue: '每年省下 1.2% 费率，20 年复利差距可达 25% 以上。',
  },
  {
    author: '本杰明·格雷厄姆 (Benjamin Graham)',
    role: '价值投资之父',
    quote: '市场先生每天都会带着狂躁或抑郁来给你报价，他是来为你服务的，而不是来指导你思考的。',
    cue: '极端情绪沸点时先看 ERP 与 HY OAS 客观读数。',
  },
  {
    author: '吉姆·西蒙斯 (Jim Simons)',
    role: '文艺复兴科技创始人',
    quote: '绝不要让情绪或叙事覆盖统计规律，也绝不要把样本内过拟合的噪声误当成永恒 Alpha。',
    cue: '每次复盘写下 2 条可证伪的客观 KPI，3 个月后回头验真。',
  },
  {
    author: '彼得·林奇 (Peter Lynch)',
    role: '麦哲伦基金传奇经理',
    quote: '等待大跌本身让投资者损失的钱，远远超过大跌本身造成的损失。',
    cue: '用纪律化定投 + 再平衡替代主观猜顶逃底。',
  },
  {
    author: '赛斯·卡拉曼 (Seth Klarman)',
    role: 'Baupost 基金创始人',
    quote: '当别人被迫卖出（被动赎回、指数剔除、强平踩踏）时，往往是价值投资最丰厚的狩猎场。',
    cue: '研究 30 类机构玩家的负债端硬约束，看清谁在被迫卖。',
  },
  {
    author: '欧文·费雪 / 凯恩斯',
    role: '宏观与行为金融先驱',
    quote: '市场保持非理性的时间，完全可能长于你扛住杠杆不爆仓的时间。',
    cue: '方向看对了，只要用了错误久期或高倍杠杆照样出局。',
  },
  {
    author: '迈克尔·莫布森 (Michael Mauboussin)',
    role: '《预期投资》作者',
    quote: '股价上涨不取决于公司好不好，而取决于现实业绩是否持续超越当前股价隐含的预期。',
    cue: '打开量化实验室“逆向 DCF”先看清市场隐含了几年的高增长。',
  },
  {
    author: '詹姆斯·蒙蒂尔 (James Montier)',
    role: 'GMO 资产配置专家',
    quote: '在暴跌发生前就写好行动清单，因为真正恐慌降临时你的前额叶皮层会被杏仁核劫持。',
    cue: '先在“历史危机盲测穿越模拟器”中提前演练 10 场史诗战役。',
  },
  {
    author: '威廉·伯恩斯坦 (William Bernstein)',
    role: '《投资的四大支柱》作者',
    quote: '金融史不是选修课——凡是不懂 1929、1970 滞胀与 2008 流动性冻结的人，终将以真金白银补课。',
    cue: '每月核对一次全球 1~12 月作战日历与五维背离信号。',
  },
];

function hashDayString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

interface DailyStudyWidgetProps {
  studyActivity: Record<string, number>;
  statuses: Record<string, StudyStatus>;
  wrongQuizIds: string[];
  solvedQuizIds: string[];
  crisisSolvedCount: number;
  onSelectItem: (item: DataItem) => void;
  onSetStatus: (uid: string, status: StudyStatus) => void;
  onRecordQuiz: (quizId: string, isCorrect: boolean) => void;
  onOpenCrisis: () => void;
  onOpenCalendar: () => void;
}

export const DailyStudyWidget: React.FC<DailyStudyWidgetProps> = ({
  studyActivity,
  statuses,
  wrongQuizIds,
  solvedQuizIds,
  crisisSolvedCount,
  onSelectItem,
  onSetStatus,
  onRecordQuiz,
  onOpenCrisis,
  onOpenCalendar,
}) => {
  const todayKey = getLocalDateKey();
  const currentMonth = new Date().getMonth() + 1;
  const [seedOffset, setSeedOffset] = useState(0);
  const [selectedDayInfo, setSelectedDayInfo] = useState<{ date: string; count: number } | null>(
    null
  );
  const [quickOpt, setQuickOpt] = useState<number | null>(null);

  // ==================== 1. 构建近 16 周 (112 天) GitHub 风格热力图矩阵 ====================
  const heatmap = useMemo(() => {
    const now = new Date();
    const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    // 计算今天是本周的第几天 (周一=0 ... 周日=6)
    const todayDow = (todayMid.getDay() + 6) % 7;
    // 最右一列是本周（周一至周日），向前推 15 周，共 16 列 × 7 行 = 112 格
    const startMonday = new Date(todayMid);
    startMonday.setDate(todayMid.getDate() - todayDow - 15 * 7);

    const weeks: { dateKey: string; count: number; isFuture: boolean; isToday: boolean }[][] = [];
    let activeDays16w = 0;
    let totalActions16w = 0;

    for (let w = 0; w < 16; w++) {
      const col: { dateKey: string; count: number; isFuture: boolean; isToday: boolean }[] = [];
      for (let d = 0; d < 7; d++) {
        const dt = new Date(startMonday);
        dt.setDate(startMonday.getDate() + w * 7 + d);
        const key = getLocalDateKey(dt);
        const isFuture = dt.getTime() > todayMid.getTime();
        const isToday = key === todayKey;
        const count = isFuture ? 0 : studyActivity[key] || 0;
        if (!isFuture && count > 0) {
          activeDays16w += 1;
          totalActions16w += count;
        }
        col.push({ dateKey: key, count, isFuture, isToday });
      }
      weeks.push(col);
    }

    // 计算当前连续打卡天数 (Streak)
    let streak = 0;
    const cursor = new Date(todayMid);
    const todayCount = studyActivity[todayKey] || 0;
    if (todayCount === 0) {
      // 如果今天尚未开始，检查从昨天起已维持的连续天数
      cursor.setDate(cursor.getDate() - 1);
    }
    for (let i = 0; i < 180; i++) {
      const k = getLocalDateKey(cursor);
      if ((studyActivity[k] || 0) > 0) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    return { weeks, activeDays16w, totalActions16w, todayCount, streak };
  }, [studyActivity, todayKey]);

  const cellColor = (count: number, isFuture: boolean) => {
    if (isFuture) return 'bg-transparent border border-dashed border-slate-200/50 dark:border-slate-800/50';
    if (count === 0) return 'bg-slate-200/80 dark:bg-slate-800/90';
    if (count <= 2) return 'bg-emerald-300 dark:bg-emerald-900';
    if (count <= 5) return 'bg-emerald-400 dark:bg-emerald-700';
    if (count <= 9) return 'bg-emerald-500 dark:bg-emerald-500';
    return 'bg-emerald-600 dark:bg-emerald-400';
  };

  // ==================== 2. 每日 5 分钟通勤微复盘内容抽取 ====================
  const daySeed = useMemo(() => hashDayString(todayKey) + seedOffset * 131, [todayKey, seedOffset]);

  const dailyItem = useMemo(() => {
    const unmastered = db.items.filter((it) => statuses[it.uid] !== 'mastered');
    const pool = unmastered.length > 0 ? unmastered : db.items;
    return pool[daySeed % pool.length];
  }, [daySeed, statuses]);

  const dailyQuiz = useMemo(() => {
    const wrongPool = db.quizBank.filter((q) => wrongQuizIds.includes(q.id));
    const unsolvedPool = db.quizBank.filter((q) => !solvedQuizIds.includes(q.id));
    const pool = wrongPool.length > 0 ? wrongPool : unsolvedPool.length > 0 ? unsolvedPool : db.quizBank;
    return pool[(daySeed * 7 + 19) % pool.length];
  }, [daySeed, wrongQuizIds, solvedQuizIds]);

  const dailyQuote = useMemo(() => {
    return MASTER_QUOTES[(daySeed * 3 + 5) % MASTER_QUOTES.length];
  }, [daySeed]);

  const handleShuffle = () => {
    setSeedOffset((s) => s + 1);
    setQuickOpt(null);
  };

  const handleQuickAnswer = (idx: number) => {
    if (quickOpt !== null || !dailyQuiz) return;
    setQuickOpt(idx);
    onRecordQuiz(dailyQuiz.id, idx === dailyQuiz.answer);
  };

  const isDailyItemMastered = dailyItem ? statuses[dailyItem.uid] === 'mastered' : false;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 左侧：16 周连续学习绿格子热力图 + 快捷实战入口 */}
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-emerald-500" />
                16 周连续学习活跃热力图
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                精读打卡、刷题、SM-2、标掌握、写复盘或穿越战役均自动点亮今日绿格
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              今日 +{heatmap.todayCount}
            </span>
          </div>

          {/* 3 枚连续性指标卡 */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-2.5">
              <div className="text-[10px] text-slate-500">当前连续打卡</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {heatmap.streak}
                <span className="text-[11px] font-normal text-slate-400 ml-0.5">天</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-2.5">
              <div className="text-[10px] text-slate-500">近16周活跃</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                {heatmap.activeDays16w}
                <span className="text-[11px] font-normal text-slate-400 ml-0.5">天</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-2.5">
              <div className="text-[10px] text-slate-500">累计有效动作</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {heatmap.totalActions16w}
              </div>
            </div>
          </div>

          {/* 16×7 绿格子矩阵 */}
          <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#080D18] p-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <div className="flex flex-col justify-between gap-[3px] pr-1 text-[9px] font-mono text-slate-400 shrink-0 py-0.5">
                <span>一</span>
                <span>三</span>
                <span>五</span>
                <span>日</span>
              </div>
              <div className="grid grid-cols-16 gap-[3px] flex-1 min-w-[230px]" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
                {heatmap.weeks.map((week, wi) => (
                  <div key={wi} className="flex flex-col gap-[3px]">
                    {week.map((day) => (
                      <button
                        key={day.dateKey}
                        type="button"
                        disabled={day.isFuture}
                        onClick={() => setSelectedDayInfo({ date: day.dateKey, count: day.count })}
                        title={
                          day.isFuture
                            ? `${day.dateKey}`
                            : `${day.dateKey} · 学习动作 ${day.count} 次`
                        }
                        className={`aspect-square w-full rounded-[3px] transition ${cellColor(
                          day.count,
                          day.isFuture
                        )} ${
                          day.isToday
                            ? 'ring-1 ring-offset-1 ring-emerald-500 dark:ring-offset-[#080D18]'
                            : ''
                        }`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
              <span className="truncate">
                {selectedDayInfo
                  ? `${selectedDayInfo.date}：完成 ${selectedDayInfo.count} 次学习动作`
                  : heatmap.todayCount > 0
                    ? `今天 (${todayKey}) 已点亮绿格！继续保持复利节奏`
                    : `今天 (${todayKey}) 尚未打卡，右侧答 1 题立刻点亮！`}
              </span>
              <div className="flex items-center gap-1 shrink-0 ml-2">
                <span>少</span>
                <span className="h-2.5 w-2.5 rounded-[2px] bg-slate-200 dark:bg-slate-800" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-300 dark:bg-emerald-900" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500" />
                <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-600 dark:bg-emerald-400" />
                <span>多</span>
              </div>
            </div>
          </div>
        </div>

        {/* v11.0 两大实战直通胶囊 */}
        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onOpenCrisis}
            className="group flex items-center justify-between gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-2 text-left transition"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-amber-700 dark:text-amber-300 truncate flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 shrink-0" />
                历史危机穿越
              </div>
              <div className="text-[10px] text-amber-700/75 dark:text-amber-200/70 font-mono">
                已通关 {crisisSolvedCount}/10 战役
              </div>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-amber-500 shrink-0 group-hover:translate-x-0.5 transition" />
          </button>

          <button
            onClick={onOpenCalendar}
            className="group flex items-center justify-between gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-2 text-left transition"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 truncate flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                {currentMonth}月作战月历
              </div>
              <div className="text-[10px] text-emerald-700/75 dark:text-emerald-200/70 truncate">
                央行/QRA/商品季节性
              </div>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500 shrink-0 group-hover:translate-x-0.5 transition" />
          </button>
        </div>
      </div>

      {/* 右侧：每日 5 分钟通勤微复盘卡（1 条未掌握核心指标 + 1 道即场快测题 + 1 句大师醒脑金律） */}
      <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" />
              今日 5 分钟通勤微复盘
              <span className="rounded bg-blue-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-600 dark:text-blue-400">
                {todayKey}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              每天 1 条未掌握数据 + 1 道薄弱快测题 + 1 句反情绪金律，碎片时间积沙成塔
            </p>
          </div>
          <button
            onClick={handleShuffle}
            className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] hover:border-blue-500 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            换一批
          </button>
        </div>

        {/* 区块 1：今日核心指标卡 */}
        {dailyItem && (
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/[0.04] p-3.5 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0"
                  style={{ backgroundColor: dailyItem.color }}
                >
                  {dailyItem.moduleName}
                </span>
                <span className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                  {dailyItem.name}
                </span>
                <code className="max-w-full truncate rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                  {dailyItem.code}
                </code>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => onSelectItem(dailyItem)}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-500/35 bg-white dark:bg-[#0D1321] px-2 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 transition"
                >
                  <BookOpen className="w-3 h-3" />
                  详情抽屉
                </button>
                <button
                  onClick={() =>
                    onSetStatus(dailyItem.uid, isDailyItemMastered ? 'familiar' : 'mastered')
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    isDailyItemMastered
                      ? 'bg-emerald-500 text-white'
                      : 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {isDailyItemMastered ? '已掌握' : '标为掌握'}
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed line-clamp-2">
              <strong>核心机制：</strong>
              {dailyItem.summary}
            </p>
            <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed line-clamp-1">
              <strong>排雷要点：</strong>
              {dailyItem.pitfall}
            </p>
          </div>
        )}

        {/* 区块 2：今日 1 分钟即场快测真题 */}
        {dailyQuiz && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-600 dark:text-purple-400">
                <Sparkles className="w-3.5 h-3.5" />
                今日 1 分钟快测（作答直接点亮今日绿格）
              </span>
              <span className="font-mono text-[10px] text-slate-400 uppercase">{dailyQuiz.id}</span>
            </div>

            <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white leading-relaxed">
              {dailyQuiz.question}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {dailyQuiz.options.map((opt, idx) => {
                const answered = quickOpt !== null;
                const isRight = idx === dailyQuiz.answer;
                const isPicked = idx === quickOpt;

                let cls =
                  'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0D1321] hover:border-blue-500 text-slate-700 dark:text-slate-200';
                if (answered) {
                  if (isRight) {
                    cls =
                      'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 font-semibold';
                  } else if (isPicked) {
                    cls = 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-200';
                  } else {
                    cls = 'border-slate-200 dark:border-slate-800 opacity-50 text-slate-500';
                  }
                }

                return (
                  <button
                    key={idx}
                    disabled={answered}
                    onClick={() => handleQuickAnswer(idx)}
                    className={`text-left rounded-lg border px-2.5 py-2 text-xs transition flex items-start gap-2 ${cls}`}
                  >
                    <span className="font-mono text-[10px] font-bold mt-0.5 shrink-0">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="flex-1 leading-snug">{opt}</span>
                    {answered && isRight && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    )}
                    {answered && isPicked && !isRight && (
                      <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {quickOpt !== null && (
              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                <strong
                  className={
                    quickOpt === dailyQuiz.answer
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }
                >
                  {quickOpt === dailyQuiz.answer ? '命中！今日绿格已 +1：' : '答错已记入错题本 · 解析：'}
                </strong>
                {dailyQuiz.explanation}
              </div>
            )}
          </div>
        )}

        {/* 区块 3：大师反情绪金律 */}
        <div className="rounded-xl border border-amber-500/25 bg-gradient-to-r from-amber-500/[0.07] to-transparent px-3.5 py-2.5 flex items-start gap-2.5">
          <Quote className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
              “{dailyQuote.quote}”
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-amber-700 dark:text-amber-400">
                —— {dailyQuote.author} · {dailyQuote.role}
              </span>
              <span className="text-slate-500 dark:text-slate-400">实操提示：{dailyQuote.cue}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
