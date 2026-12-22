import React, { useState, useMemo, useEffect } from 'react';
import {
  Compass,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Activity,
  GitBranch,
  ArrowRight,
  Network,
  Search,
  CalendarDays,
} from 'lucide-react';
import { db, itemByUid, findItemByRelatedCode } from '../data/db';
import { EChartBox } from '../components/EChartBox';
import {
  AnnualBattleCalendar,
  type MonthlyBattlePlan,
} from '../components/AnnualBattleCalendar';
import type { DataItem } from '../types';

export type SandboxSubTab = 'macro' | 'chains' | 'galaxy' | 'calendar';

interface MacroSandboxProps {
  theme: 'dark' | 'light';
  initialSubTab?: SandboxSubTab;
  onSelectItem: (item: DataItem) => void;
  onStartMonthReview?: (plan: MonthlyBattlePlan) => void;
}

export const MacroSandbox: React.FC<MacroSandboxProps> = ({
  theme,
  initialSubTab,
  onSelectItem,
  onStartMonthReview,
}) => {
  const isDark = theme === 'dark';
  const [subTab, setSubTab] = useState<SandboxSubTab>(initialSubTab || 'macro');

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [activeScenarioId, setActiveScenarioId] = useState(db.macroScenarios[0].id);
  const [galaxySearch, setGalaxySearch] = useState('');
  const [galaxyGroup, setGalaxyGroup] = useState<number | 'all'>('all');

  const scenario =
    db.macroScenarios.find((s) => s.id === activeScenarioId) || db.macroScenarios[0];

  const handleCodeJump = (codeText: string) => {
    const firstToken = codeText.split(/[\/,\s()]+/)[0];
    const target = findItemByRelatedCode(firstToken) || findItemByRelatedCode(codeText);
    if (target) onSelectItem(target);
  };

  // ECharts 跨资产知识星系图配置
  const galaxyOption = useMemo(() => {
    const q = galaxySearch.trim().toLowerCase();
    const rawNodes = db.knowledgeGraph.nodes;
    const rawLinks = db.knowledgeGraph.links;

    const filteredNodes = rawNodes.filter((n) => {
      if (galaxyGroup !== 'all' && n.category !== galaxyGroup) return false;
      return true;
    });
    const nodeIds = new Set(filteredNodes.map((n) => n.id));
    const filteredLinks = rawLinks.filter((l) => nodeIds.has(l.source) && nodeIds.has(l.target));

    const nodesWithStyle = filteredNodes.map((n) => {
      const matched =
        !q ||
        n.name.toLowerCase().includes(q) ||
        n.fullName.toLowerCase().includes(q) ||
        n.code.toLowerCase().includes(q);
      return {
        ...n,
        itemStyle: {
          opacity: matched ? 0.96 : 0.16,
          shadowBlur: matched && q ? 18 : 6,
          shadowColor: matched && q ? '#38BDF8' : 'rgba(0,0,0,0.25)',
        },
        label: {
          show: n.degree >= 4 || (Boolean(q) && matched),
          color: isDark ? '#E2E8F0' : '#0F172A',
          fontSize: n.degree >= 7 ? 12 : 10.5,
          fontWeight: n.degree >= 7 ? 700 : 500,
        },
      };
    });

    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
        formatter: (params: any) => {
          if (params.dataType === 'node') {
            const d = params.data;
            return `<div style="font-weight:700;margin-bottom:3px">${d.fullName}</div>
                    <div style="font-family:monospace;color:#38BDF8;font-size:11px">${d.code} · ${d.moduleName}</div>
                    <div style="font-size:11px;margin-top:4px;opacity:0.8">跨资产关联度：${d.degree} 条边（点击打开完整详情）</div>`;
          }
          return '';
        },
      },
      legend: {
        top: 6,
        left: 10,
        textStyle: { color: isDark ? '#CBD5E1' : '#334155', fontSize: 11 },
        data: db.knowledgeGraph.categories.map((c) => c.name),
      },
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          draggable: true,
          focusNodeAdjacency: true,
          emphasis: {
            focus: 'adjacency',
            lineStyle: { width: 3, color: '#38BDF8', opacity: 0.9 },
          },
          categories: db.knowledgeGraph.categories,
          data: nodesWithStyle,
          links: filteredLinks.map((l) => ({
            ...l,
            lineStyle: {
              color: isDark ? 'rgba(148,163,184,0.24)' : 'rgba(71,85,105,0.22)',
              width: 1.2,
              curveness: 0.12,
            },
          })),
          force: {
            repulsion: 230,
            edgeLength: [55, 130],
            gravity: 0.12,
          },
        },
      ],
    };
  }, [isDark, galaxySearch, galaxyGroup]);

  return (
    <div className="space-y-5">
      {/* 顶部模式切换栏 */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Compass className="w-5 h-5 text-amber-500" />
            宏观传导沙盘 · 产业链 · 知识星系 · 全年作战月历
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            把孤立的金融标的连成“牵一发而动全身”的客观传导网络，叠加 1~12 月全球金融与商品硬核季节性作战日历。
          </p>
        </div>
        <div className="flex overflow-x-auto no-scrollbar rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-100 dark:bg-[#070B14] shrink-0 gap-1">
          <button
            onClick={() => setSubTab('macro')}
            className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
              subTab === 'macro'
                ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5 shrink-0" />
            宏观沙盘 ({db.macroScenarios.length})
          </button>
          <button
            onClick={() => setSubTab('chains')}
            className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
              subTab === 'chains'
                ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5 shrink-0" />
            产业链 ({db.industryChains.length})
          </button>
          <button
            onClick={() => setSubTab('galaxy')}
            className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
              subTab === 'galaxy'
                ? 'bg-white dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Network className="w-3.5 h-3.5 shrink-0" />
            知识星系图
          </button>
          <button
            onClick={() => setSubTab('calendar')}
            className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
              subTab === 'calendar'
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5 shrink-0" />
            全年作战月历 (12月)
          </button>
        </div>
      </div>

      {subTab === 'macro' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1 mb-1">
              选择宏观变量触发场景
            </div>
            {db.macroScenarios.map((sc, idx) => {
              const active = sc.id === scenario.id;
              return (
                <button
                  key={sc.id}
                  onClick={() => setActiveScenarioId(sc.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-all ${
                    active
                      ? 'border-blue-500 bg-blue-500/10 dark:bg-blue-500/[0.12] shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] hover:border-blue-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[11px] font-bold ${
                        active ? 'text-blue-500' : 'text-slate-400'
                      }`}
                    >
                      SCENARIO 0{idx + 1}
                    </span>
                    <div className="flex gap-1">
                      {sc.key_metrics.slice(0, 2).map((km) => (
                        <span
                          key={km}
                          className="rounded bg-slate-100 dark:bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:text-slate-300"
                        >
                          {km}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-1 font-bold text-sm text-slate-900 dark:text-white">
                    {sc.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {sc.trigger}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {scenario.key_metrics.map((m) => (
                  <span
                    key={m}
                    className="rounded-md bg-blue-500/15 border border-blue-500/30 px-2.5 py-1 font-mono text-xs font-bold text-blue-600 dark:text-blue-300"
                  >
                    {m}
                  </span>
                ))}
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                {scenario.title}
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                <strong>核心触发条件：</strong>
                {scenario.trigger}
              </p>
              <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {scenario.summary}
              </p>

              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                  <strong>边界条件与反例排雷：</strong>
                  {scenario.caveat}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {scenario.impacts.map((imp) => {
                const isUp = imp.dir === 'up';
                const isDown = imp.dir === 'down';
                const borderStyle = isUp
                  ? 'border-emerald-500/30 bg-emerald-500/[0.04]'
                  : isDown
                    ? 'border-rose-500/30 bg-rose-500/[0.04]'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B111E]';

                return (
                  <div
                    key={imp.asset}
                    className={`rounded-xl border p-4 transition hover:shadow-md ${borderStyle}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {imp.asset}
                        </div>
                        <button
                          onClick={() => handleCodeJump(imp.code)}
                          className="mt-0.5 font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          {imp.code} ↗
                        </button>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isUp
                              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                              : isDown
                                ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {isUp ? (
                            <>
                              <TrendingUp className="w-3.5 h-3.5" /> 顺风/走强
                            </>
                          ) : isDown ? (
                            <>
                              <TrendingDown className="w-3.5 h-3.5" /> 承压/下行
                            </>
                          ) : (
                            <>
                              <Minus className="w-3.5 h-3.5" /> 中性/分化
                            </>
                          )}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3].map((lvl) => (
                            <span
                              key={lvl}
                              className={`h-1.5 w-3.5 rounded-sm ${
                                lvl <= imp.strength
                                  ? isUp
                                    ? 'bg-emerald-500'
                                    : isDown
                                      ? 'bg-rose-500'
                                      : 'bg-slate-400'
                                  : 'bg-slate-200 dark:bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {imp.reason}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'chains' && (
        <div className="space-y-4">
          {db.industryChains.map((ch) => (
            <div
              key={ch.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 shadow-sm"
              style={{ borderLeftWidth: 4, borderLeftColor: ch.color }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{ch.name}</h3>
                <span className="rounded-md bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  核心比价/利润锚：{ch.key_ratio}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-stretch">
                <div className="lg:col-span-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090E1A] p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    01 · 上游资源与供给锚
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {ch.upstream}
                  </p>
                </div>

                <div className="hidden lg:flex items-center justify-center text-slate-400">
                  <ArrowRight className="w-4 h-4" />
                </div>

                <div className="lg:col-span-3 rounded-lg border border-blue-500/30 bg-blue-500/[0.05] p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-500 mb-1">
                    02 · 中游冶炼加工与期货定价
                  </div>
                  <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed">
                    {ch.midstream}
                  </p>
                </div>

                <div className="hidden lg:flex items-center justify-center text-slate-400">
                  <ArrowRight className="w-4 h-4" />
                </div>

                <div className="lg:col-span-3 rounded-lg border border-emerald-500/30 bg-emerald-500/[0.05] p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-500 mb-1">
                      03 · 下游终端需求与A股/ETF映射
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      {ch.downstream}
                    </p>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {ch.equity_etf.map((etf) => (
                      <button
                        key={etf}
                        onClick={() => {
                          const m = etf.match(/\d{6}/);
                          if (m) handleCodeJump(m[0]);
                        }}
                        className="rounded bg-white dark:bg-[#0D1321] border border-emerald-500/30 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition"
                      >
                        {etf}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'galaxy' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={galaxySearch}
                  onChange={(e) => setGalaxySearch(e.target.value)}
                  placeholder="高亮搜索星系节点：如 US10Y、铜、黄金、沪深300..."
                  className="w-64 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] pl-8 pr-3 py-1.5 text-xs focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <select
                value={galaxyGroup}
                onChange={(e) =>
                  setGalaxyGroup(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 text-xs focus:outline-none"
              >
                <option value="all">全部 5 大跨资产阵营 ({db.knowledgeGraph.nodes.length} 枢纽)</option>
                {db.knowledgeGraph.categories.map((c, idx) => (
                  <option key={c.name} value={idx}>
                    仅看：{c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-xs text-slate-500">
              滚轮缩放 · 拖动星系 · 悬停高亮关联网络 · <strong className="text-cyan-500">点击任意节点滑出详情卡片</strong>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#070B14] overflow-hidden">
            <EChartBox
              option={galaxyOption}
              height={580}
              onChartClick={(params) => {
                if (params?.dataType === 'node' && params.data?.id) {
                  const target = itemByUid[params.data.id];
                  if (target) onSelectItem(target);
                }
              }}
            />
          </div>
        </div>
      )}

      {subTab === 'calendar' && (
        <AnnualBattleCalendar
          onSelectItem={onSelectItem}
          onStartMonthReview={onStartMonthReview}
        />
      )}
    </div>
  );
};
