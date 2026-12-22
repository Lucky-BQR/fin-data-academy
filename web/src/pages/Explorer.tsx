import React, { useState, useMemo } from 'react';
import {
  Search,
  LayoutGrid,
  Table as TableIcon,
  Star,
  GitCompare,
  CheckCircle2,
  Sparkles,
  Circle,
  AlertTriangle,
  Filter,
} from 'lucide-react';
import { db, moduleById } from '../data/db';
import type { DataItem, StudyStatus } from '../types';
import { LEVEL_BADGE } from '../components/DetailDrawer';

interface ExplorerProps {
  selectedModule: string;
  onSelectModule: (modId: string) => void;
  levelFilter: string;
  onLevelFilterChange: (lv: string) => void;
  statuses: Record<string, StudyStatus>;
  bookmarks: string[];
  compareUids: string[];
  onSelectItem: (item: DataItem) => void;
  onSetStatus: (uid: string, s: StudyStatus) => void;
  onToggleBookmark: (uid: string) => void;
  onToggleCompare: (uid: string) => void;
}

export const Explorer: React.FC<ExplorerProps> = ({
  selectedModule,
  onSelectModule,
  levelFilter,
  onLevelFilterChange,
  statuses,
  bookmarks,
  compareUids,
  onSelectItem,
  onSetStatus,
  onToggleBookmark,
  onToggleCompare,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlearned' | 'mastered' | 'bookmarked'>('all');
  // 手机端自动默认展示精装卡片流，避免宽表左右拖拉；桌面默认高密度表格视图
  const [viewMode, setViewMode] = useState<'table' | 'cards'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table'
  );

  const activeModuleMeta = selectedModule !== 'all' ? moduleById[selectedModule] : null;

  // 当前模块下的子类目集合
  const categories = useMemo(() => {
    const pool =
      selectedModule === 'all'
        ? db.items
        : db.items.filter((it) => it.moduleId === selectedModule);
    return Array.from(new Set(pool.map((it) => it.category)));
  }, [selectedModule]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.items.filter((it) => {
      if (selectedModule !== 'all' && it.moduleId !== selectedModule) return false;
      if (categoryFilter !== 'all' && it.category !== categoryFilter) return false;
      if (levelFilter !== 'all' && it.level !== levelFilter) return false;
      const st = statuses[it.uid] || 'unlearned';
      if (statusFilter === 'unlearned' && st !== 'unlearned') return false;
      if (statusFilter === 'mastered' && st !== 'mastered') return false;
      if (statusFilter === 'bookmarked' && !bookmarks.includes(it.uid)) return false;

      if (q) {
        const hay = `${it.name} ${it.code} ${it.category} ${it.tags.join(' ')} ${it.summary} ${it.pitfall}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [selectedModule, categoryFilter, levelFilter, statusFilter, search, statuses, bookmarks]);

  const cycleStatus = (e: React.MouseEvent, uid: string) => {
    e.stopPropagation();
    const cur = statuses[uid] || 'unlearned';
    const next: StudyStatus =
      cur === 'unlearned' ? 'familiar' : cur === 'familiar' ? 'mastered' : 'unlearned';
    onSetStatus(uid, next);
  };

  return (
    <div className="space-y-4">
      {/* 16大模块横向滚动选择条 */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          onClick={() => {
            onSelectModule('all');
            setCategoryFilter('all');
          }}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition border ${
            selectedModule === 'all'
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white dark:bg-[#0D1321] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500/50'
          }`}
        >
          全库 ({db.meta.totalItems})
        </button>
        {db.modules.map((m) => {
          const active = selectedModule === m.id;
          return (
            <button
              key={m.id}
              onClick={() => {
                onSelectModule(m.id);
                setCategoryFilter('all');
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition border ${
                active
                  ? 'text-white shadow-sm'
                  : 'bg-white dark:bg-[#0D1321] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500/50'
              }`}
              style={active ? { backgroundColor: m.color, borderColor: m.color } : undefined}
            >
              {!active && (
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} />
              )}
              <span>{m.shortName}</span>
              <span className={`font-mono text-[10px] ${active ? 'text-white/80' : 'text-slate-400'}`}>
                {m.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 专题头部简介条 */}
      {activeModuleMeta && (
        <div
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          style={{ borderLeftWidth: 4, borderLeftColor: activeModuleMeta.color }}
        >
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {activeModuleMeta.title}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {activeModuleMeta.subtitle}
            </div>
          </div>
          <span className="font-mono text-xs text-slate-400 shrink-0">
            Excel表：{activeModuleMeta.sheetName}
          </span>
        </div>
      )}

      {/* 检索与多维筛选栏 */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-3 flex flex-wrap items-center gap-2 sm:gap-2.5">
        <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="在当前范围过滤：名称 / 代码 / 标签 / 排雷关键词..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* 子类目下拉 */}
        {selectedModule !== 'all' && categories.length > 1 && (
          <div className="flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="all">全部子类目</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* 难度筛选 */}
        <select
          value={levelFilter}
          onChange={(e) => onLevelFilterChange(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
        >
          <option value="all">全部难度</option>
          <option value="L1入门">L1 入门核心</option>
          <option value="L2进阶">L2 进阶实战</option>
          <option value="L3机构">L3 机构专业</option>
        </select>

        {/* 学习状态筛选 */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
        >
          <option value="all">全部进度</option>
          <option value="unlearned">仅看未学</option>
          <option value="mastered">仅看已掌握</option>
          <option value="bookmarked">仅看我的收藏</option>
        </select>

        {/* 视图切换 + 命中数 */}
        <div className="flex items-center gap-2 ml-auto">
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            命中 <strong className="text-slate-900 dark:text-white">{filteredItems.length}</strong> 条
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-[#070B14]">
            <button
              onClick={() => setViewMode('table')}
              className={`rounded-md p-1.5 transition ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-500'
              }`}
              title="高密度终端表格视图"
            >
              <TableIcon className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`rounded-md p-1.5 transition ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-500'
              }`}
              title="结构化卡片视图"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 主内容展示区 */}
      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-16 text-center text-sm text-slate-500">
          没有符合当前筛选条件的数据条目，试试清空搜索词或切换“全部进度”。
        </div>
      ) : viewMode === 'table' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090E1A] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pl-3 pr-2 w-12 whitespace-nowrap">状态</th>
                  <th className="py-2.5 px-2.5 min-w-[165px]">标的名称 / 分类</th>
                  <th className="py-2.5 px-2.5 min-w-[115px]">核心代码 / 标识</th>
                  <th className="py-2.5 px-2.5 min-w-[200px]">核心机制 / 合约参数 / 口径摘要</th>
                  <th className="py-2.5 px-2.5 min-w-[200px]">关键排雷与观测看点</th>
                  <th className="py-2.5 px-2 w-16 whitespace-nowrap text-center">难度</th>
                  <th className="py-2.5 pl-2 pr-3 w-20 whitespace-nowrap text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {filteredItems.map((it) => {
                  const st = statuses[it.uid] || 'unlearned';
                  const isFav = bookmarks.includes(it.uid);
                  const isCmp = compareUids.includes(it.uid);
                  return (
                    <tr
                      key={it.uid}
                      onClick={() => onSelectItem(it)}
                      className="cursor-pointer hover:bg-blue-500/[0.05] dark:hover:bg-blue-500/[0.07] transition-colors"
                    >
                      <td className="py-3 pl-4 pr-2 align-top">
                        <button
                          onClick={(e) => cycleStatus(e, it.uid)}
                          title="点击切换：未学 → 熟悉 → 已掌握"
                          className="mt-0.5 hover:scale-110 transition-transform"
                        >
                          {st === 'mastered' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          ) : st === 'familiar' ? (
                            <Sparkles className="w-4 h-4 text-amber-500" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-300 dark:text-slate-700" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <div className="font-bold text-slate-900 dark:text-slate-100 leading-snug">
                          {it.name}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          <span
                            className="inline-block h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: it.color }}
                          />
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {it.moduleName} · {it.category}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <code className="inline-block rounded bg-slate-100 dark:bg-slate-800/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400 break-all">
                          {it.code}
                        </code>
                      </td>
                      <td className="py-3 px-3 align-top text-slate-700 dark:text-slate-300 leading-relaxed">
                        <div className="line-clamp-2">{it.summary}</div>
                      </td>
                      <td className="py-3 px-3 align-top text-slate-600 dark:text-slate-400 leading-relaxed">
                        <div className="line-clamp-2">{it.pitfall}</div>
                      </td>
                      <td className="py-3 px-2 align-top text-center">
                        <span
                          className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                            LEVEL_BADGE[it.level] || ''
                          }`}
                        >
                          {it.level}
                        </span>
                      </td>
                      <td className="py-3 pl-2 pr-4 align-top text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleCompare(it.uid);
                            }}
                            title={isCmp ? '移出对比台' : '加入横向对比台'}
                            className={`rounded p-1 transition ${
                              isCmp
                                ? 'bg-blue-500/20 text-blue-500'
                                : 'text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                            }`}
                          >
                            <GitCompare className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleBookmark(it.uid);
                            }}
                            title={isFav ? '取消收藏' : '收藏'}
                            className={`rounded p-1 transition ${
                              isFav
                                ? 'text-amber-500'
                                : 'text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredItems.map((it) => {
            const st = statuses[it.uid] || 'unlearned';
            const isFav = bookmarks.includes(it.uid);
            const isCmp = compareUids.includes(it.uid);
            return (
              <div
                key={it.uid}
                onClick={() => onSelectItem(it)}
                className="group cursor-pointer flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 hover:border-blue-500/60 hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                        style={{ backgroundColor: it.color }}
                      >
                        {it.moduleName}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                          LEVEL_BADGE[it.level] || ''
                        }`}
                      >
                        {it.level}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={(e) => cycleStatus(e, it.uid)}
                        title="切换掌握状态"
                        className="p-0.5"
                      >
                        {st === 'mastered' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : st === 'familiar' ? (
                          <Sparkles className="w-4 h-4 text-amber-500" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300 dark:text-slate-700" />
                        )}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleBookmark(it.uid);
                        }}
                        className="p-0.5"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            isFav ? 'text-amber-500 fill-current' : 'text-slate-400'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-blue-500 transition">
                    {it.name}
                  </h4>
                  <code className="mt-1 inline-block rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    {it.code}
                  </code>

                  <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                    {it.summary}
                  </p>
                  <div className="mt-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 px-2.5 py-2 text-[11px] text-amber-800 dark:text-amber-200/90 line-clamp-2 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                    <span>{it.pitfall}</span>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex flex-wrap gap-1">
                    {it.tags.slice(0, 2).map((t) => (
                      <span
                        key={t}
                        className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-900 px-1.5 py-0.5 rounded"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleCompare(it.uid);
                    }}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition ${
                      isCmp
                        ? 'bg-blue-500/20 text-blue-500'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <GitCompare className="w-3 h-3" />
                    {isCmp ? '已对比' : '对比'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
