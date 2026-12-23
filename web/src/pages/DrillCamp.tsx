import React, { useState, useMemo, useEffect } from 'react';
import {
  GraduationCap,
  Layers,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Shuffle,
  Clock,
  Activity,
  Flame,
} from 'lucide-react';
import { db, moduleById } from '../data/db';
import { computeNextSm2 } from '../store/useStudyStore';
import type { StudyStatus, Sm2CardState, Sm2Rating, CrisisDecisionRecord } from '../types';
import { LEVEL_BADGE } from '../components/DetailDrawer';
import { CrisisTimeMachine, CRISIS_SCENARIOS } from '../components/CrisisTimeMachine';

export type DrillMode = 'quiz' | 'flashcard' | 'crisis';

interface DrillCampProps {
  initialMode?: DrillMode;
  statuses: Record<string, StudyStatus>;
  sm2: Record<string, Sm2CardState>;
  dueReviewUids: string[];
  onReviewSm2: (uid: string, rating: Sm2Rating) => void;
  wrongQuizIds: string[];
  solvedQuizIds: string[];
  onRecordQuiz: (quizId: string, isCorrect: boolean) => void;
  crisisResults: Record<string, CrisisDecisionRecord>;
  onRecordCrisis: (record: CrisisDecisionRecord) => void;
  onResetCrisisRun: () => void;
}

export const DrillCamp: React.FC<DrillCampProps> = ({
  initialMode,
  statuses,
  sm2,
  dueReviewUids,
  onReviewSm2,
  wrongQuizIds,
  solvedQuizIds,
  onRecordQuiz,
  crisisResults,
  onRecordCrisis,
  onResetCrisisRun,
}) => {
  const [mode, setMode] = useState<DrillMode>(initialMode || 'quiz');

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode]);

  const crisisSolvedCount = Object.keys(crisisResults || {}).length;

  // ==================== SM-2 闪卡模式状态 ====================
  const [cardScope, setCardScope] = useState<'all' | 'due' | string>('all');
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const deck = useMemo(() => {
    let pool = db.items.filter((it) => {
      if (cardScope === 'due') return dueReviewUids.includes(it.uid);
      if (cardScope !== 'all' && it.moduleId !== cardScope) return false;
      if (onlyUnmastered && statuses[it.uid] === 'mastered') return false;
      return true;
    });
    if (shuffleSeed > 0) {
      pool = [...pool].sort((a, b) => {
        const ha = (a.seq * 2654435761 + shuffleSeed * 97) % 10007;
        const hb = (b.seq * 2654435761 + shuffleSeed * 97) % 10007;
        return ha - hb;
      });
    }
    return pool;
  }, [cardScope, dueReviewUids, onlyUnmastered, statuses, shuffleSeed]);

  const currentCard = deck[cardIndex % Math.max(deck.length, 1)];
  const currentSm2 = currentCard ? sm2[currentCard.uid] : undefined;

  const moveCard = (delta: number) => {
    setFlipped(false);
    setCardIndex((prev) => {
      if (deck.length === 0) return 0;
      return (prev + delta + deck.length) % deck.length;
    });
  };

  const handleSm2Rate = (rating: Sm2Rating) => {
    if (!currentCard) return;
    onReviewSm2(currentCard.uid, rating);
    moveCard(1);
  };

  const formatIntervalLabel = (rating: Sm2Rating) => {
    const next = computeNextSm2(currentSm2, rating);
    if (next.intervalDays < 1) return '15分钟后';
    return `${Math.round(next.intervalDays)}天后`;
  };

  // ==================== 100题盲测闯关状态 ====================
  const [quizFilter, setQuizFilter] = useState<'all' | 'snapshot' | 'wrong' | string>('all');
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [sessionScore, setSessionScore] = useState({ right: 0, total: 0 });

  const snapshotCount = useMemo(
    () => db.quizBank.filter((q) => q.module === 'snapshot').length,
    []
  );

  const quizPool = useMemo(() => {
    if (quizFilter === 'all') return db.quizBank;
    if (quizFilter === 'wrong') return db.quizBank.filter((q) => wrongQuizIds.includes(q.id));
    return db.quizBank.filter((q) => q.module === quizFilter);
  }, [quizFilter, wrongQuizIds]);

  const currentQ = quizPool[qIdx % Math.max(quizPool.length, 1)];

  const handleAnswer = (optIndex: number) => {
    if (selectedOpt !== null || !currentQ) return;
    setSelectedOpt(optIndex);
    const isCorrect = optIndex === currentQ.answer;
    onRecordQuiz(currentQ.id, isCorrect);
    setSessionScore((prev) => ({
      right: prev.right + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
  };

  const nextQuestion = () => {
    setSelectedOpt(null);
    setQIdx((prev) => (prev + 1) % Math.max(quizPool.length, 1));
  };

  // ==================== v12.0 桌面端全键盘极速流 ====================
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (mode === 'quiz' && currentQ) {
        const k = e.key.toLowerCase();
        const optMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        if (k in optMap && selectedOpt === null && optMap[k] < currentQ.options.length) {
          e.preventDefault();
          handleAnswer(optMap[k]);
        } else if ((e.key === 'Enter' || e.key === 'ArrowRight') && quizPool.length > 0) {
          e.preventDefault();
          nextQuestion();
        } else if (e.key === 'ArrowLeft' && quizPool.length > 0) {
          e.preventDefault();
          setSelectedOpt(null);
          setQIdx((prev) => (prev - 1 + quizPool.length) % quizPool.length);
        }
      } else if (mode === 'flashcard' && currentCard) {
        if (e.code === 'Space' || e.key === ' ') {
          e.preventDefault();
          setFlipped((f) => !f);
        } else if (e.key === '1') {
          e.preventDefault();
          handleSm2Rate('again');
        } else if (e.key === '2') {
          e.preventDefault();
          handleSm2Rate('hard');
        } else if (e.key === '3') {
          e.preventDefault();
          handleSm2Rate('good');
        } else if (e.key === '4') {
          e.preventDefault();
          handleSm2Rate('easy');
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          moveCard(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          moveCard(1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="space-y-5">
      {/* 顶部模式切换栏 */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-emerald-500" />
            SM-2 记忆闪卡 · {db.quizBank.length} 题盲测 · {CRISIS_SCENARIOS.length} 场危机穿越营
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            v{db.meta.version} 实战练兵场：{snapshotCount} 道盘面诊断题 + SM-2 艾宾浩斯间隔复习 + {CRISIS_SCENARIOS.length} 场遮蔽年份的真实历史危机盲测穿越！
          </p>
        </div>

        <div className="grid grid-cols-3 lg:inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-100 dark:bg-[#070B14] shrink-0 gap-1">
          <button
            onClick={() => setMode('quiz')}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition whitespace-nowrap ${
              mode === 'quiz'
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>真题 ({solvedQuizIds.length}/{db.quizBank.length})</span>
          </button>
          <button
            onClick={() => setMode('flashcard')}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition whitespace-nowrap ${
              mode === 'flashcard'
                ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>SM-2闪卡</span>
            {dueReviewUids.length > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.2 font-mono text-[10px] text-white shrink-0">
                {dueReviewUids.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setMode('crisis')}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition whitespace-nowrap ${
              mode === 'crisis'
                ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <Flame className="w-3.5 h-3.5 shrink-0 text-amber-500" />
            <span>危机穿越 ({crisisSolvedCount}/{CRISIS_SCENARIOS.length})</span>
          </button>
        </div>
      </div>

      {/* ==================== 模式 1: 160 题机构级盲测 ==================== */}
      {mode === 'quiz' ? (
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  setQuizFilter('snapshot');
                  setQIdx(0);
                  setSelectedOpt(null);
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  quizFilter === 'snapshot'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-600 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/60'
                }`}
              >
                <Activity className="w-3.5 h-3.5 text-amber-500" />
                盘面快照诊断专场 ({snapshotCount}题)
              </button>

              <select
                value={quizFilter}
                onChange={(e) => {
                  setQuizFilter(e.target.value);
                  setQIdx(0);
                  setSelectedOpt(null);
                }}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 text-xs focus:outline-none"
              >
                <option value="all">全库 {db.quizBank.length} 道盲测真题</option>
                <option value="snapshot">★ 盘面快照实战诊断 ({snapshotCount} 题)</option>
                <option value="wrong">我的错题本 ({wrongQuizIds.length} 题)</option>
                {db.modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    专题：{m.shortName}
                  </option>
                ))}
              </select>

              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {quizPool.length > 0 ? (qIdx % quizPool.length) + 1 : 0} / {quizPool.length}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-emerald-500 font-bold">
                本轮正确率：
                {sessionScore.total > 0
                  ? `${Math.round((sessionScore.right / sessionScore.total) * 100)}% (${sessionScore.right}/${sessionScore.total})`
                  : '未答题'}
              </span>
              {wrongQuizIds.length > 0 && (
                <button
                  onClick={() => {
                    setQuizFilter('wrong');
                    setQIdx(0);
                    setSelectedOpt(null);
                  }}
                  className="rounded bg-rose-500/15 px-2 py-0.5 text-rose-500 font-semibold hover:bg-rose-500/25 transition"
                >
                  去灭错题 ({wrongQuizIds.length})
                </button>
              )}
            </div>
          </div>

          {quizPool.length === 0 || !currentQ ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-16 text-center text-sm text-slate-500">
              {quizFilter === 'wrong'
                ? '太棒了！你的错题本目前是空的，可以切回全库或盘面快照专场继续刷题。'
                : `该专题暂无专项题目，请切换“全库 ${db.quizBank.length} 道真题”或“盘面快照专场”。`}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="rounded px-2 py-0.5 text-[11px] font-bold text-white"
                    style={{
                      backgroundColor:
                        currentQ.module === 'snapshot'
                          ? '#F59E0B'
                          : moduleById[currentQ.module]?.color || '#3B82F6',
                    }}
                  >
                    {currentQ.module === 'snapshot'
                      ? '★ 盘面快照诊断'
                      : moduleById[currentQ.module]?.shortName || currentQ.module}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                      LEVEL_BADGE[currentQ.level] || ''
                    }`}
                  >
                    {currentQ.level}
                  </span>
                </div>
                <span className="font-mono text-xs text-slate-400 uppercase">{currentQ.id}</span>
              </div>

              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
                {currentQ.question}
              </h3>

              <div className="space-y-2.5">
                {currentQ.options.map((opt, idx) => {
                  const answered = selectedOpt !== null;
                  const isCorrectOpt = idx === currentQ.answer;
                  const isPicked = idx === selectedOpt;

                  let btnClass =
                    'border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#080D18] hover:border-blue-500/60 text-slate-800 dark:text-slate-200';
                  if (answered) {
                    if (isCorrectOpt) {
                      btnClass =
                        'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-semibold';
                    } else if (isPicked) {
                      btnClass =
                        'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200';
                    } else {
                      btnClass =
                        'border-slate-200 dark:border-slate-800 opacity-50 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={answered}
                      onClick={() => handleAnswer(idx)}
                      className={`w-full text-left rounded-xl border p-4 text-sm transition flex items-start gap-3 ${btnClass}`}
                    >
                      <span className="font-mono text-xs font-bold mt-0.5 shrink-0 h-5 w-5 rounded-full bg-slate-200/80 dark:bg-slate-800 flex items-center justify-center">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1 leading-relaxed">{opt}</span>
                      {answered && isCorrectOpt && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      )}
                      {answered && isPicked && !isCorrectOpt && (
                        <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="rounded-xl border border-blue-500/30 bg-blue-500/[0.07] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {selectedOpt === currentQ.answer ? (
                      <span className="text-emerald-500">回答正确！数据端核心逻辑已精准命中</span>
                    ) : (
                      <span className="text-rose-500">
                        回答有误（已自动入错题本）· 正确答案：{String.fromCharCode(65 + currentQ.answer)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {currentQ.explanation}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => {
                    setSelectedOpt(null);
                    setQIdx((prev) => (prev - 1 + quizPool.length) % quizPool.length);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <ChevronLeft className="w-4 h-4" /> 上一题
                </button>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  键盘极速流：
                  <kbd className="rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px]">
                    A-D / 1-4
                  </kbd>
                  选答 ·
                  <kbd className="rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px]">
                    Enter
                  </kbd>
                  下一题
                </span>
                <button
                  onClick={nextQuestion}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-500 px-5 py-2 text-xs font-semibold text-white transition"
                >
                  下一题 <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : mode === 'flashcard' ? (
        /* ==================== 模式 2: Anki SM-2 3D 记忆闪卡 ==================== */
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  setCardScope(cardScope === 'due' ? 'all' : 'due');
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  cardScope === 'due'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-600 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                今日到期复习 ({dueReviewUids.length})
              </button>

              <select
                value={cardScope}
                onChange={(e) => {
                  setCardScope(e.target.value);
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 text-xs focus:outline-none"
              >
                <option value="all">全库 {db.meta.totalItems} 张闪卡</option>
                <option value="due">今日到期 SM-2 队列 ({dueReviewUids.length})</option>
                {db.modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.shortName} ({m.count}张)
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyUnmastered}
                  onChange={(e) => {
                    setOnlyUnmastered(e.target.checked);
                    setCardIndex(0);
                    setFlipped(false);
                  }}
                  className="rounded accent-blue-500"
                />
                过滤已掌握
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setShuffleSeed((s) => s + 1);
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs hover:border-blue-500 transition"
              >
                <Shuffle className="w-3.5 h-3.5" /> 随机洗牌
              </button>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {deck.length > 0 ? (cardIndex % deck.length) + 1 : 0} / {deck.length}
              </span>
            </div>
          </div>

          {!currentCard ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-20 text-center text-sm text-slate-500">
              {cardScope === 'due'
                ? '今日到期复习队列已全部清零！你可以切换“全库”或任意专题学习新卡片。'
                : '当前筛选范围下所有卡片均已掌握！'}
            </div>
          ) : (
            <>
              <div
                onClick={() => setFlipped((f) => !f)}
                className="perspective-1000 cursor-pointer select-none"
              >
                <div
                  className={`relative min-h-[340px] w-full transition-transform duration-500 preserve-3d ${
                    flipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* 正面 */}
                  <div className="absolute inset-0 backface-hidden rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0D1321] p-8 shadow-lg flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded-md px-2.5 py-1 text-xs font-bold text-white"
                        style={{ backgroundColor: currentCard.color }}
                      >
                        {currentCard.moduleName} · {currentCard.category}
                      </span>
                      <div className="flex items-center gap-2">
                        {currentSm2 && (
                          <span className="font-mono text-[10px] text-slate-400">
                            已复习 {currentSm2.repetitions} 次 · EF {currentSm2.easeFactor}
                          </span>
                        )}
                        <span
                          className={`rounded border px-2 py-0.5 text-xs font-semibold ${
                            LEVEL_BADGE[currentCard.level] || ''
                          }`}
                        >
                          {currentCard.level}
                        </span>
                      </div>
                    </div>

                    <div className="text-center my-auto py-6">
                      <code className="inline-block rounded-xl bg-blue-500/10 border border-blue-500/25 px-4 py-1.5 font-mono text-base font-bold text-blue-600 dark:text-blue-400 mb-4">
                        {currentCard.code}
                      </code>
                      <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                        {currentCard.name}
                      </h3>
                      <p className="mt-4 text-xs text-slate-400">
                        先在脑中回想核心口径 / 合约参数 / 排雷要点，点击卡片任意处翻转并进行 SM-2 记忆评级
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-2 text-xs text-blue-500 font-semibold">
                      <RotateCcw className="w-3.5 h-3.5" /> 点击翻转核对答案
                    </div>
                  </div>

                  {/* 背面 */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border border-blue-500/40 bg-white dark:bg-[#0E1627] p-7 shadow-lg flex flex-col justify-between overflow-y-auto">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                        <div className="font-bold text-base text-slate-900 dark:text-white">
                          {currentCard.name}{' '}
                          <code className="ml-1 font-mono text-xs text-blue-500">
                            {currentCard.code}
                          </code>
                        </div>
                        <span className="text-[11px] text-slate-400">点击翻回正面</span>
                      </div>

                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-blue-500 mb-1">
                          核心机制 / 指标口径 / 合约参数
                        </div>
                        <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                          {currentCard.summary}
                        </p>
                      </div>

                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 mb-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          核心排雷与必背要点
                        </div>
                        <p className="text-xs text-slate-800 dark:text-amber-100 leading-relaxed">
                          {currentCard.pitfall}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Anki SM-2 四档专业间隔重复评分条 */}
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      ['again', '完全忘了', '1', 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20'],
                      ['hard', '有点吃力', '2', 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20'],
                      ['good', '记住了', '3', 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20'],
                      ['easy', '秒答精通', '4', 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25'],
                    ] as const
                  ).map(([rating, label, shortcut, cls]) => (
                    <button
                      key={rating}
                      onClick={() => handleSm2Rate(rating)}
                      className={`relative rounded-xl border py-2.5 px-2 text-center transition ${cls}`}
                    >
                      <kbd className="hidden sm:inline-block absolute right-1.5 top-1 rounded bg-black/5 dark:bg-white/10 px-1 py-0.2 font-mono text-[9px] opacity-75">
                        {shortcut}
                      </kbd>
                      <div className="text-xs font-bold">{label}</div>
                      <div className="font-mono text-[10px] opacity-80 mt-0.5">
                        {formatIntervalLabel(rating)}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between">
                  <button
                    onClick={() => moveCard(-1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] px-3 py-1.5 text-xs font-semibold hover:border-blue-500 transition"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> 上一张
                  </button>
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                    键盘流：
                    <kbd className="rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px]">
                      Space
                    </kbd>
                    翻面 ·
                    <kbd className="rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px]">
                      1-4
                    </kbd>
                    评分 ·
                    <kbd className="rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[10px]">
                      ←/→
                    </kbd>
                    切卡
                  </span>
                  <button
                    onClick={() => moveCard(1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] px-3 py-1.5 text-xs font-semibold hover:border-blue-500 transition"
                  >
                    跳过 <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        /* ==================== 模式 3: 10 场历史危机盲测穿越模拟器 ==================== */
        <CrisisTimeMachine
          crisisResults={crisisResults}
          onRecordCrisis={onRecordCrisis}
          onResetCrisisRun={onResetCrisisRun}
        />
      )}
    </div>
  );
};
