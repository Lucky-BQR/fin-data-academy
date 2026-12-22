import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { db } from '../data/db';
import type { DataItem } from '../types';
import { LEVEL_BADGE } from './DetailDrawer';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectItem: (item: DataItem) => void;
}

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  open,
  onClose,
  onSelectItem,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // 默认展示高频必背热词示例
      return db.items.filter((it) => it.tags.includes('必背')).slice(0, 12);
    }
    return db.items
      .filter((it) => {
        if (it.code.toLowerCase().includes(q)) return true;
        if (it.name.toLowerCase().includes(q)) return true;
        if (it.category.toLowerCase().includes(q)) return true;
        if (it.tags.some((t) => t.toLowerCase().includes(q))) return true;
        if (it.summary.toLowerCase().includes(q)) return true;
        if (it.pitfall.toLowerCase().includes(q)) return true;
        return false;
      })
      .slice(0, 24);
  }, [query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
      <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0D1321] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3.5">
          <Search className="w-5 h-5 text-blue-500 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`秒搜全库 ${db.meta.totalItems} 条代码或术语：如 000510、IM、VIX、518880、存贷双高、负油价、台积电...`}
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          {!query && (
            <div className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-50 dark:bg-[#090E1A]">
              高频必背核心数据条目（输入任意关键词实时过滤）
            </div>
          )}

          {results.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              未找到匹配“{query}”的数据条目，试试更短的代码或中文关键词
            </div>
          ) : (
            results.map((it) => (
              <button
                key={it.uid}
                onClick={() => {
                  onSelectItem(it);
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-blue-500/[0.07] transition-colors group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: it.color }}
                    />
                    <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {it.name}
                    </span>
                    <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                      {it.code}
                    </code>
                    <span
                      className={`rounded border px-1.5 py-0.2 text-[10px] ${
                        LEVEL_BADGE[it.level] || ''
                      }`}
                    >
                      {it.level}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    [{it.moduleName} · {it.category}] {it.summary}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090E1A] px-4 py-2 text-[11px] text-slate-500">
          <span>覆盖 {db.meta.totalModules} 大核心金融模块 · v{db.meta.version} 单一数据源同步</span>
          <span className="font-mono">ESC 关闭</span>
        </div>
      </div>
    </div>
  );
};
