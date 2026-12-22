import React, { useState, useMemo } from 'react';
import { GitCompare, Plus, X, Sparkles, Search, AlertTriangle } from 'lucide-react';
import { db, itemByUid, moduleById } from '../data/db';
import type { DataItem } from '../types';
import { LEVEL_BADGE } from '../components/DetailDrawer';

interface ComparatorProps {
  compareUids: string[];
  onSetCompareUids: (uids: string[]) => void;
  onToggleCompare: (uid: string) => void;
  onSelectItem: (item: DataItem) => void;
}

export const Comparator: React.FC<ComparatorProps> = ({
  compareUids,
  onSetCompareUids,
  onToggleCompare,
  onSelectItem,
}) => {
  const [pickerQuery, setPickerQuery] = useState('');
  const [showPicker, setShowPicker] = useState(false);

  const selectedItems = useMemo(
    () => compareUids.map((id) => itemByUid[id]).filter(Boolean) as DataItem[],
    [compareUids]
  );

  // 合并选中标的的所有字段键（去重按合理顺序），以便即使跨模块对比也能对齐展示
  const mergedRows = useMemo(() => {
    const rows: { key: string; label: string }[] = [
      { key: '__module', label: '所属专题与子类目' },
      { key: '__code', label: '标准代码 / 标识' },
      { key: '__level', label: '学习难度层级' },
    ];
    const seen = new Set<string>(['category', 'name', 'code', 'pitfall', 'level']);
    for (const item of selectedItems) {
      const cols = moduleById[item.moduleId]?.columns ?? [];
      for (const c of cols) {
        if (!seen.has(c.key)) {
          seen.add(c.key);
          rows.push({ key: c.key, label: c.label });
        }
      }
    }
    rows.push({ key: '__pitfall', label: '核心排雷与实战看点' });
    return rows;
  }, [selectedItems]);

  const pickerCandidates = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return db.items
      .filter((it) => !compareUids.includes(it.uid))
      .filter((it) => {
        if (!q) return true;
        return (
          it.name.toLowerCase().includes(q) ||
          it.code.toLowerCase().includes(q) ||
          it.moduleName.toLowerCase().includes(q) ||
          it.category.toLowerCase().includes(q)
        );
      })
      .slice(0, 18);
  }, [pickerQuery, compareUids]);

  const applyPreset = (codes: string[]) => {
    const uids = codes
      .map((code) => db.items.find((it) => it.code === code)?.uid)
      .filter(Boolean) as string[];
    if (uids.length > 0) {
      onSetCompareUids(uids);
    }
  };

  return (
    <div className="space-y-5">
      {/* 顶部标题与高频易混一键预设包 */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <GitCompare className="w-5 h-5 text-cyan-500" />
              同屏多标的横向对比台（最多 4 列并行拆解）
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              专治“名字极像但底层规则天差地别”的数据盲区，支持从 {db.comparePresets.length} 组经典易混预设一键加载，或自由添加全库 {db.meta.totalItems} 条任意标的。
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowPicker((v) => !v)}
              disabled={selectedItems.length >= 4}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-3 py-2 text-xs font-semibold text-white transition"
            >
              <Plus className="w-4 h-4" />
              添加对比标的 ({selectedItems.length}/4)
            </button>
          </div>
        </div>

        {/* 高频易混预设卡片 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {db.comparePresets.map((p) => (
            <button
              key={p.id}
              onClick={() => applyPreset(p.codes)}
              className="text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#080D18] p-3 hover:border-cyan-500/60 hover:bg-cyan-500/[0.04] transition"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                <Sparkles className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                <span className="truncate">{p.title}</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {p.desc}
              </p>
            </button>
          ))}
        </div>

        {/* 动态搜索添加器 */}
        {showPicker && (
          <div className="mt-4 rounded-xl border border-blue-500/30 bg-blue-500/[0.04] p-3.5">
            <div className="flex items-center gap-2 mb-2.5">
              <Search className="w-4 h-4 text-blue-500" />
              <input
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="输入代码或名称搜索任意标的加入对比（如 000852、TL、512890、铜）..."
                className="flex-1 bg-white dark:bg-[#070B14] rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={() => setShowPicker(false)}
                className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white px-2"
              >
                收起
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {pickerCandidates.map((it) => (
                <button
                  key={it.uid}
                  onClick={() => {
                    onToggleCompare(it.uid);
                    if (selectedItems.length + 1 >= 4) setShowPicker(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] px-2.5 py-1 text-xs hover:border-blue-500 transition"
                >
                  <span className="font-medium text-slate-800 dark:text-slate-200">{it.name}</span>
                  <code className="font-mono text-[10px] text-blue-500">{it.code}</code>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 横向逐字段对比矩阵表 */}
      {selectedItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-16 text-center text-sm text-slate-500">
          当前对比台为空，请点击上方任意“高频易混预设”或“添加对比标的”开始横向拆解！
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-fixed min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090E1A]">
                  <th className="w-40 p-4 text-xs font-bold text-slate-500 dark:text-slate-400">
                    对比维度
                  </th>
                  {selectedItems.map((it) => (
                    <th key={it.uid} className="p-4 align-top border-l border-slate-200 dark:border-slate-800">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => onSelectItem(it)}
                          className="text-left group"
                        >
                          <span
                            className="inline-block rounded px-1.5 py-0.5 text-[10px] font-bold text-white mb-1"
                            style={{ backgroundColor: it.color }}
                          >
                            {it.moduleName}
                          </span>
                          <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-500 transition">
                            {it.name}
                          </div>
                        </button>
                        <button
                          onClick={() => onToggleCompare(it.uid)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-rose-500 transition shrink-0"
                          title="移出对比"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {mergedRows.map((row) => {
                  // 判断这一行在多个对比标的中是否有差异，用浅提示高亮
                  const vals = selectedItems.map((it) => {
                    if (row.key === '__module') return `${it.moduleName} · ${it.category}`;
                    if (row.key === '__code') return it.code;
                    if (row.key === '__level') return it.level;
                    if (row.key === '__pitfall') return it.pitfall;
                    return it.fields[row.key] || '—';
                  });
                  const allEmpty = vals.every((v) => v === '—');
                  if (allEmpty) return null;

                  const isPitfallRow = row.key === '__pitfall';

                  return (
                    <tr
                      key={row.key}
                      className={
                        isPitfallRow
                          ? 'bg-amber-500/[0.06] dark:bg-amber-500/[0.05]'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-900/30'
                      }
                    >
                      <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-400 align-top bg-slate-50/60 dark:bg-[#0A101E]">
                        <div className="flex items-center gap-1.5">
                          {isPitfallRow && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                          <span>{row.label}</span>
                        </div>
                      </td>
                      {selectedItems.map((it, idx) => {
                        const v = vals[idx];
                        return (
                          <td
                            key={it.uid}
                            className="p-3.5 align-top border-l border-slate-200 dark:border-slate-800/80 text-slate-800 dark:text-slate-200 leading-relaxed"
                          >
                            {row.key === '__code' ? (
                              <code className="rounded bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                                {v}
                              </code>
                            ) : row.key === '__level' ? (
                              <span
                                className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${
                                  LEVEL_BADGE[v] || ''
                                }`}
                              >
                                {v}
                              </span>
                            ) : (
                              <span className={v === '—' ? 'text-slate-400' : ''}>{v}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
