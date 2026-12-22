import React from 'react';
import {
  X,
  Star,
  AlertTriangle,
  GitCompare,
  CheckCircle2,
  Circle,
  Sparkles,
  Link2,
  NotebookPen,
  Layers,
} from 'lucide-react';
import type { DataItem, StudyStatus } from '../types';
import { moduleById, findItemByRelatedCode } from '../data/db';

interface DetailDrawerProps {
  item: DataItem | null;
  onClose: () => void;
  onSelectItem: (item: DataItem) => void;
  status: StudyStatus;
  onSetStatus: (uid: string, s: StudyStatus) => void;
  isBookmarked: boolean;
  onToggleBookmark: (uid: string) => void;
  isCompared: boolean;
  onToggleCompare: (uid: string) => void;
  note: string;
  onSetNote: (uid: string, text: string) => void;
}

export const LEVEL_BADGE: Record<string, string> = {
  L1入门: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  L2进阶: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  L3机构: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
};

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  item,
  onClose,
  onSelectItem,
  status,
  onSetStatus,
  isBookmarked,
  onToggleBookmark,
  isCompared,
  onToggleCompare,
  note,
  onSetNote,
}) => {
  if (!item) return null;

  const mod = moduleById[item.moduleId];
  const columns = mod?.columns ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-stretch justify-end">
      {/* 半透明遮罩 */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* 抽屉本体（移动端原生底部圆角 Sheet，桌面端右侧滑出） */}
      <div className="relative z-10 flex h-[92dvh] sm:h-full w-full max-w-2xl flex-col rounded-t-2xl sm:rounded-none bg-white dark:bg-[#0B111E] border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* 移动端小抓手视觉指示条 */}
        <div className="sm:hidden flex justify-center pt-2 pb-1 bg-slate-50/80 dark:bg-[#0E1627]">
          <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>
        {/* 顶部标题区 */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 sm:py-4 bg-slate-50/80 dark:bg-[#0E1627]">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-white"
                style={{ backgroundColor: item.color }}
              >
                <Layers className="w-3 h-3" />
                {item.moduleName}
              </span>
              <span className="rounded bg-slate-200/80 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                {item.category}
              </span>
              <span
                className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                  LEVEL_BADGE[item.level] || ''
                }`}
              >
                {item.level}
              </span>
            </div>

            <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {item.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <code className="rounded bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                {item.code}
              </code>
              {item.tags.map((t) => (
                <span
                  key={t}
                  className="text-[11px] text-slate-500 dark:text-slate-400 before:content-['#']"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition"
            title="关闭详情"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 快捷状态操作条 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800/80 px-4 sm:px-6 py-2.5 bg-slate-50/40 dark:bg-[#090E1A]">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">掌握状态：</span>
            {(
              [
                ['unlearned', '未学', Circle],
                ['familiar', '熟悉', Sparkles],
                ['mastered', '已掌握', CheckCircle2],
              ] as const
            ).map(([val, label, Icon]) => {
              const active = status === val;
              return (
                <button
                  key={val}
                  onClick={() => onSetStatus(item.uid, val)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition border ${
                    active
                      ? val === 'mastered'
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40'
                        : val === 'familiar'
                          ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                      : 'border-transparent text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleCompare(item.uid)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                isCompared
                  ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/40'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500/40'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              {isCompared ? '已在对比台' : '加入对比'}
            </button>
            <button
              onClick={() => onToggleBookmark(item.uid)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                isBookmarked
                  ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/40'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              {isBookmarked ? '已收藏' : '收藏'}
            </button>
          </div>
        </div>

        {/* 正文滚动区 */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5 safe-bottom">
          {/* 醒目排雷与核心数据看点高亮框 */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/[0.08] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              核心排雷、制度陷阱与数据看点
            </div>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-amber-100/90">
              {item.pitfall}
            </p>
          </div>

          {/* 期货精确数值参数快览卡（仅期货合约展示） */}
          {item.calc && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">合约乘数</div>
                <div className="mt-0.5 font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {item.calc.multiplier.toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">最小跳动 / 跳盈</div>
                <div className="mt-0.5 font-mono text-base font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                  {item.calc.tick} / {(item.calc.tick * item.calc.multiplier).toFixed(1)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">常规保证金</div>
                <div className="mt-0.5 font-mono text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {(item.calc.margin_rate * 100).toFixed(1)}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">参考理论杠杆</div>
                <div className="mt-0.5 font-mono text-base font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  {(1 / item.calc.margin_rate).toFixed(1)}x
                </div>
              </div>
            </div>
          )}

          {/* 完整结构化专业字段表 */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="bg-slate-100/80 dark:bg-slate-900/90 px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              全字段机构级数据卡片（同步自 {item.sheetName}）
            </div>
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800/70">
              {columns
                .filter((col) => !['category', 'name', 'pitfall', 'level'].includes(col.key))
                .map((col) => {
                  const val = item.fields[col.key];
                  if (!val) return null;
                  return (
                    <div
                      key={col.key}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors"
                    >
                      <div className="sm:col-span-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {col.label}
                      </div>
                      <div className="sm:col-span-8 text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {val}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* 关联跨资产标的跳转胶囊 */}
          {item.relatedCodes.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                <Link2 className="w-3.5 h-3.5" />
                跨资产关联标的与延伸跳转
              </div>
              <div className="flex flex-wrap gap-2">
                {item.relatedCodes.map((rc) => {
                  const target = findItemByRelatedCode(rc);
                  return (
                    <button
                      key={rc}
                      disabled={!target}
                      onClick={() => target && onSelectItem(target)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                        target
                          ? 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20 cursor-pointer'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-400 cursor-default'
                      }`}
                    >
                      <span className="font-mono font-semibold">{rc}</span>
                      {target && (
                        <span className="text-[11px] opacity-80 truncate max-w-[140px]">
                          · {target.name}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 个人学习笔记（本地持久化） */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0E1627]/70 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <NotebookPen className="w-3.5 h-3.5 text-blue-500" />
                个人实盘数据笔记（自动保存至浏览器本地）
              </div>
              {note && <span className="text-[11px] text-emerald-500">已同步</span>}
            </div>
            <textarea
              value={note}
              onChange={(e) => onSetNote(item.uid, e.target.value)}
              rows={3}
              placeholder="记录你自己的数据观察、对应自选股/定投基金心得、阈值备忘..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#070B14] px-3 py-2 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
