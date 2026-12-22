import React, { useState } from 'react';
import { Radio, TrendingUp, TrendingDown, SlidersHorizontal } from 'lucide-react';
import { marketPulse, findItemByRelatedCode } from '../data/db';
import type { DataItem } from '../types';

interface MarketPulseBarProps {
  onSelectItem: (item: DataItem) => void;
}

export const MarketPulseBar: React.FC<MarketPulseBarProps> = ({ onSelectItem }) => {
  const [groupFilter, setGroupFilter] = useState<string>('全部');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const groups = ['全部', '中国权益', '离岸港股', '海外股指', '全球水龙头', '利率债券', '大宗商品'];

  const visibleItems = marketPulse.items.filter((it) => {
    if (groupFilter === '全部') return true;
    if (groupFilter === '大宗商品') return it.group === '大宗商品' || it.group === '贵金属';
    return it.group === groupFilter;
  });

  return (
    <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-100/70 dark:bg-[#080D18] px-3 sm:px-6 py-1.5 sm:py-2">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] min-w-0">
          <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200 shrink-0">
            <Radio
              className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                marketPulse.mode === 'live_snapshot' ? 'text-emerald-500 animate-pulse' : 'text-amber-500'
              }`}
            />
            <span className="hidden sm:inline">全球宏观锚点脉搏</span>
            <span className="sm:hidden">宏观锚点</span>
          </span>
          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
            <span className="sm:hidden">{marketPulse.updatedAt.slice(5)} · 左滑查看</span>
            <span className="hidden sm:inline">
              快照时间：{marketPulse.updatedAt}（{marketPulse.liveCount}/{marketPulse.totalCount} 实时源 · 点击任意卡片查详情）
            </span>
          </span>
        </div>

        {/* 移动端小巧筛选开关 */}
        <button
          onClick={() => setMobileFilterOpen((v) => !v)}
          className="sm:hidden inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shrink-0"
        >
          <SlidersHorizontal className="w-2.5 h-2.5" />
          {groupFilter}
        </button>

        {/* 桌面端直接平铺分组 */}
        <div className="hidden sm:flex items-center gap-1 overflow-x-auto no-scrollbar">
          {groups.map((g) => (
            <button
              key={g}
              onClick={() => setGroupFilter(g)}
              className={`rounded px-2 py-0.5 text-[10px] font-semibold transition whitespace-nowrap ${
                groupFilter === g
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* 移动端展开的分组胶囊 */}
      {mobileFilterOpen && (
        <div className="sm:hidden flex items-center gap-1 overflow-x-auto no-scrollbar pb-1.5">
          {groups.map((g) => (
            <button
              key={g}
              onClick={() => {
                setGroupFilter(g);
                setMobileFilterOpen(false);
              }}
              className={`rounded px-2 py-0.5 text-[10px] font-semibold transition whitespace-nowrap ${
                groupFilter === g
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      )}

      {/* 横向紧凑脉冲滚动卡片 */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {visibleItems.map((it) => {
          const isUp = it.changePct > 0;
          const isDown = it.changePct < 0;
          return (
            <button
              key={it.code}
              onClick={() => {
                const target = findItemByRelatedCode(it.lookupCode);
                if (target) onSelectItem(target);
              }}
              className="shrink-0 group flex items-center gap-2.5 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0D1321] px-2.5 py-1.5 hover:border-blue-500/60 transition text-left"
              title={`点击查看 ${it.name} (${it.code}) 完整机构数据卡片`}
            >
              <div>
                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-500 transition">
                    {it.name}
                  </span>
                  <span className="font-mono text-[9px] text-slate-400">{it.code.split('.')[0]}</span>
                </div>
                <div className="font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                  {it.price.toFixed(it.decimals)}
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  isUp
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    : isDown
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                }`}
                title="按中国行情习惯：红涨绿跌"
              >
                {isUp ? (
                  <TrendingUp className="w-2.5 h-2.5" />
                ) : isDown ? (
                  <TrendingDown className="w-2.5 h-2.5" />
                ) : null}
                {it.changePct > 0 ? '+' : ''}
                {it.changePct.toFixed(2)}%
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
