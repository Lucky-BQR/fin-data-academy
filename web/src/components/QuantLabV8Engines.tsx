import React, { useState, useMemo, useEffect } from 'react';
import { EChartBox } from './EChartBox';
import { AlertTriangle, CheckCircle2, ShieldAlert, TrendingUp } from 'lucide-react';

interface EngineProps {
  theme: 'dark' | 'light';
  initialDcfMode?: 'forward' | 'reverse';
}

/* ============================================================================
 * 引擎 7：DCF 三张表自由现金流交互估值建模台 + 5×5 WACC × g 敏感性热力矩阵
 * ============================================================================ */
interface DcfPreset {
  label: string;
  desc: string;
  baseRev: number; // 基准营收 (亿元)
  revGrowthPct: number; // 5年营收复合增速 %
  ebitMarginPct: number; // 经营利润率 %
  taxRatePct: number; // 有效税率 %
  daPct: number; // 折旧摊销占营收 %
  capexPct: number; // 资本开支占营收 %
  nwcPct: number; // 增量营运资金占新增营收 %
  waccPct: number; // 加权资本成本 %
  termGrowthPct: number; // 永续增长率 %
  netCash: number; // 账面净现金 (亿元，负数为净负债)
  sharesYi: number; // 总股本 (亿股)
  marketPrice: number; // 当前模拟市价 (元)
}

const DCF_PRESETS: DcfPreset[] = [
  {
    label: '顶级消费/软件现金牛',
    desc: '高毛利、轻资产、极低CapEx、丰沛自由现金流',
    baseRev: 500,
    revGrowthPct: 10,
    ebitMarginPct: 38,
    taxRatePct: 22,
    daPct: 3.5,
    capexPct: 4.0,
    nwcPct: 2.0,
    waccPct: 8.5,
    termGrowthPct: 3.0,
    netCash: 260,
    sharesYi: 20,
    marketPrice: 125,
  },
  {
    label: '高成长 AI 科技巨头',
    desc: '高增速但前期AI算力CapEx偏高、对WACC高度敏感',
    baseRev: 800,
    revGrowthPct: 22,
    ebitMarginPct: 32,
    taxRatePct: 18,
    daPct: 8.0,
    capexPct: 15.0,
    nwcPct: 5.0,
    waccPct: 10.0,
    termGrowthPct: 3.5,
    netCash: 400,
    sharesYi: 50,
    marketPrice: 92,
  },
  {
    label: '稳健水电/公用红利',
    desc: '低增速、类永续高折旧现金流、对无风险利率极敏感',
    baseRev: 600,
    revGrowthPct: 3.5,
    ebitMarginPct: 46,
    taxRatePct: 20,
    daPct: 16.0,
    capexPct: 12.0,
    nwcPct: 1.0,
    waccPct: 6.5,
    termGrowthPct: 1.5,
    netCash: -1800,
    sharesYi: 240,
    marketPrice: 28,
  },
  {
    label: '重资产周期制造(警示范本)',
    desc: '营收增长但巨额CapEx与应收吞光现金流，账面利润≠自由现金流',
    baseRev: 1000,
    revGrowthPct: 12,
    ebitMarginPct: 10,
    taxRatePct: 20,
    daPct: 7.0,
    capexPct: 14.0,
    nwcPct: 18.0,
    waccPct: 9.5,
    termGrowthPct: 2.0,
    netCash: -350,
    sharesYi: 80,
    marketPrice: 12,
  },
];

function computeDcfIntrinsic(
  p: {
    baseRev: number;
    revGrowthPct: number;
    ebitMarginPct: number;
    taxRatePct: number;
    daPct: number;
    capexPct: number;
    nwcPct: number;
    netCash: number;
    sharesYi: number;
  },
  waccPct: number,
  termGrowthPct: number
) {
  const wacc = Math.max(waccPct / 100, termGrowthPct / 100 + 0.01);
  const gTerm = termGrowthPct / 100;
  const gRev = p.revGrowthPct / 100;

  const rows: {
    year: number;
    rev: number;
    ebit: number;
    nopat: number;
    fcff: number;
    pv: number;
  }[] = [];

  let prevRev = p.baseRev;
  let sumPvFcff = 0;
  for (let yr = 1; yr <= 5; yr++) {
    const rev = prevRev * (1 + gRev);
    const ebit = rev * (p.ebitMarginPct / 100);
    const nopat = ebit * (1 - p.taxRatePct / 100);
    const da = rev * (p.daPct / 100);
    const capex = rev * (p.capexPct / 100);
    const deltaNwc = (rev - prevRev) * (p.nwcPct / 100);
    const fcff = nopat + da - capex - deltaNwc;
    const pv = fcff / Math.pow(1 + wacc, yr);
    sumPvFcff += pv;
    rows.push({ year: yr, rev, ebit, nopat, fcff, pv });
    prevRev = rev;
  }

  const lastFcff = rows[4].fcff;
  const terminalVal = (lastFcff * (1 + gTerm)) / (wacc - gTerm);
  const pvTerminal = terminalVal / Math.pow(1 + wacc, 5);
  const enterpriseVal = sumPvFcff + pvTerminal;
  const equityVal = enterpriseVal + p.netCash;
  const perShare = equityVal / Math.max(p.sharesYi, 0.1);
  const terminalSharePct = enterpriseVal > 0 ? (pvTerminal / enterpriseVal) * 100 : 0;

  return { rows, sumPvFcff, pvTerminal, enterpriseVal, equityVal, perShare, terminalSharePct };
}

/**
 * 逆向 DCF (Reverse DCF) 精确二分求解器：
 * 给定当前真实股价与商业参数，反推出市场此刻隐含的“未来 5 年营收复合增速 g_implied”
 */
function solveImpliedGrowthPct(
  p: {
    baseRev: number;
    ebitMarginPct: number;
    taxRatePct: number;
    daPct: number;
    capexPct: number;
    nwcPct: number;
    netCash: number;
    sharesYi: number;
  },
  waccPct: number,
  termGrowthPct: number,
  targetPrice: number
): { impliedGrowthPct: number; clamped: 'low' | 'high' | null; year5Rev: number; year5Fcff: number } {
  const evalAt = (g: number) =>
    computeDcfIntrinsic({ ...p, revGrowthPct: g }, waccPct, termGrowthPct);

  const lowBound = -25;
  const highBound = 65;
  const lowVal = evalAt(lowBound);
  if (targetPrice <= lowVal.perShare) {
    return {
      impliedGrowthPct: lowBound,
      clamped: 'low',
      year5Rev: lowVal.rows[4].rev,
      year5Fcff: lowVal.rows[4].fcff,
    };
  }
  const highVal = evalAt(highBound);
  if (targetPrice >= highVal.perShare) {
    return {
      impliedGrowthPct: highBound,
      clamped: 'high',
      year5Rev: highVal.rows[4].rev,
      year5Fcff: highVal.rows[4].fcff,
    };
  }

  let lo = lowBound;
  let hi = highBound;
  for (let i = 0; i < 45; i++) {
    const mid = (lo + hi) / 2;
    const val = evalAt(mid).perShare;
    if (val < targetPrice) lo = mid;
    else hi = mid;
  }
  const finalG = (lo + hi) / 2;
  const finalRes = evalAt(finalG);
  return {
    impliedGrowthPct: finalG,
    clamped: null,
    year5Rev: finalRes.rows[4].rev,
    year5Fcff: finalRes.rows[4].fcff,
  };
}

export const DcfValuationEngine: React.FC<EngineProps> = ({ initialDcfMode }) => {
  const [dcfMode, setDcfMode] = useState<'forward' | 'reverse'>(initialDcfMode || 'forward');

  useEffect(() => {
    if (initialDcfMode) setDcfMode(initialDcfMode);
  }, [initialDcfMode]);
  const [baseRev, setBaseRev] = useState(DCF_PRESETS[0].baseRev);
  const [revGrowthPct, setRevGrowthPct] = useState(DCF_PRESETS[0].revGrowthPct);
  const [ebitMarginPct, setEbitMarginPct] = useState(DCF_PRESETS[0].ebitMarginPct);
  const [taxRatePct, setTaxRatePct] = useState(DCF_PRESETS[0].taxRatePct);
  const [daPct, setDaPct] = useState(DCF_PRESETS[0].daPct);
  const [capexPct, setCapexPct] = useState(DCF_PRESETS[0].capexPct);
  const [nwcPct, setNwcPct] = useState(DCF_PRESETS[0].nwcPct);
  const [waccPct, setWaccPct] = useState(DCF_PRESETS[0].waccPct);
  const [termGrowthPct, setTermGrowthPct] = useState(DCF_PRESETS[0].termGrowthPct);
  const [netCash, setNetCash] = useState(DCF_PRESETS[0].netCash);
  const [sharesYi, setSharesYi] = useState(DCF_PRESETS[0].sharesYi);
  const [marketPrice, setMarketPrice] = useState(DCF_PRESETS[0].marketPrice);

  const loadPreset = (pr: DcfPreset) => {
    setBaseRev(pr.baseRev);
    setRevGrowthPct(pr.revGrowthPct);
    setEbitMarginPct(pr.ebitMarginPct);
    setTaxRatePct(pr.taxRatePct);
    setDaPct(pr.daPct);
    setCapexPct(pr.capexPct);
    setNwcPct(pr.nwcPct);
    setWaccPct(pr.waccPct);
    setTermGrowthPct(pr.termGrowthPct);
    setNetCash(pr.netCash);
    setSharesYi(pr.sharesYi);
    setMarketPrice(pr.marketPrice);
  };

  const baseParams = useMemo(
    () => ({ baseRev, revGrowthPct, ebitMarginPct, taxRatePct, daPct, capexPct, nwcPct, netCash, sharesYi }),
    [baseRev, revGrowthPct, ebitMarginPct, taxRatePct, daPct, capexPct, nwcPct, netCash, sharesYi]
  );

  const res = useMemo(
    () => computeDcfIntrinsic(baseParams, waccPct, termGrowthPct),
    [baseParams, waccPct, termGrowthPct]
  );

  const reverseRes = useMemo(
    () => solveImpliedGrowthPct(baseParams, waccPct, termGrowthPct, marketPrice),
    [baseParams, waccPct, termGrowthPct, marketPrice]
  );

  const impliedSpread = reverseRes.impliedGrowthPct - revGrowthPct;
  const expectationBadge =
    impliedSpread <= -3
      ? {
          label: '正向预期差 · 市场隐含预期偏悲观（具备安全边际）',
          cls: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
        }
      : impliedSpread >= 5
        ? {
            label: '负向预期差警示 · 股价已计价极高增速（容错率极低！）',
            cls: 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400',
          }
        : {
            label: '中性充分定价 · 市场隐含增速与你的合理基准基本一致',
            cls: 'border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300',
          };

  const marginOfSafetyPct = res.perShare > 0 ? ((res.perShare - marketPrice) / res.perShare) * 100 : -100;

  // 5×5 WACC × 永续增速 g 敏感性矩阵
  const waccSteps = [-1.0, -0.5, 0, 0.5, 1.0].map((d) => Number(Math.max(termGrowthPct + 1.2, waccPct + d).toFixed(1)));
  const gSteps = [-1.0, -0.5, 0, 0.5, 1.0].map((d) => Number(Math.max(0.5, termGrowthPct + d).toFixed(1)));

  return (
    <div className="space-y-5">
      {/* 正向 DCF vs 逆向 DCF (Expectations Investing) 模式切换横幅 */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            双向 DCF 估值引擎：正向测算公允价值 vs 逆向反推市场隐含预期 (Reverse DCF)
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            顶级买方秘籍（莫布森《预期投资》）：不要猜目标价，而是把当前真实股价塞进去反推市场此刻到底押注了多疯狂的增长！
          </div>
        </div>
        <div className="grid grid-cols-2 sm:inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-100 dark:bg-[#070B14] gap-1 shrink-0">
          <button
            onClick={() => setDcfMode('forward')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              dcfMode === 'forward'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            正向 DCF (算估值)
          </button>
          <button
            onClick={() => setDcfMode('reverse')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              dcfMode === 'reverse'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            逆向 DCF (测预期差)
          </button>
        </div>
      </div>

      {/* 行业原型一键载入 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {DCF_PRESETS.map((pr) => (
          <button
            key={pr.label}
            onClick={() => loadPreset(pr)}
            className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] hover:border-blue-500/60 p-3 transition shadow-xs"
          >
            <div className="text-xs font-bold text-slate-900 dark:text-white">{pr.label}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{pr.desc}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 左侧参数输入面板 */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-3.5">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              三张表核心假设参数 (FCFF = NOPAT + D&A - CapEx - ΔNWC)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              拖动折现率 WACC 与资本开支，亲手感受企业内在价值的剧烈弹性
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="text-slate-500 block mb-0.5">基准年营收 (亿元)</label>
              <input type="number" step={50} value={baseRev} onChange={(e) => setBaseRev(Math.max(10, Number(e.target.value)))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 font-mono" />
            </div>
            <div>
              <label className="text-slate-500 block mb-0.5">模拟当前市价 (元/股)</label>
              <input type="number" step={1} value={marketPrice} onChange={(e) => setMarketPrice(Math.max(0.1, Number(e.target.value)))} className="w-full rounded-lg border border-blue-500/40 bg-blue-500/5 px-2.5 py-1.5 font-mono font-bold text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <label className="text-slate-500 block mb-0.5">总股本 (亿股)</label>
              <input type="number" step={1} value={sharesYi} onChange={(e) => setSharesYi(Math.max(0.1, Number(e.target.value)))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 font-mono" />
            </div>
            <div>
              <label className="text-slate-500 block mb-0.5">净现金/净负债 (亿元)</label>
              <input type="number" step={50} value={netCash} onChange={(e) => setNetCash(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-1.5 font-mono" />
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <div className="flex justify-between mb-0.5">
                <span>前 5 年营收复合增速 (g₁)</span>
                <span className="font-mono font-bold text-blue-500">{revGrowthPct}%</span>
              </div>
              <input type="range" min={-5} max={35} step={0.5} value={revGrowthPct} onChange={(e) => setRevGrowthPct(Number(e.target.value))} className="w-full accent-blue-500" />
            </div>
            <div>
              <div className="flex justify-between mb-0.5">
                <span>经营利润率 (EBIT Margin)</span>
                <span className="font-mono font-bold text-emerald-500">{ebitMarginPct}%</span>
              </div>
              <input type="range" min={2} max={65} step={1} value={ebitMarginPct} onChange={(e) => setEbitMarginPct(Number(e.target.value))} className="w-full accent-emerald-500" />
            </div>
            <div>
              <div className="flex justify-between mb-0.5">
                <span>资本开支占营收 (CapEx%) / 折旧 {daPct}%</span>
                <span className="font-mono font-bold text-amber-500">{capexPct}%</span>
              </div>
              <input type="range" min={1} max={30} step={0.5} value={capexPct} onChange={(e) => setCapexPct(Number(e.target.value))} className="w-full accent-amber-500" />
            </div>
            <div>
              <div className="flex justify-between mb-0.5">
                <span>加权平均资本成本 (WACC 折现分母)</span>
                <span className="font-mono font-bold text-rose-500">{waccPct.toFixed(1)}%</span>
              </div>
              <input type="range" min={5.0} max={15.0} step={0.2} value={waccPct} onChange={(e) => setWaccPct(Number(e.target.value))} className="w-full accent-rose-500" />
            </div>
            <div>
              <div className="flex justify-between mb-0.5">
                <span>永续增长率 (g_永续，不得超长期名义GDP)</span>
                <span className="font-mono font-bold text-purple-500">{termGrowthPct.toFixed(1)}%</span>
              </div>
              <input type="range" min={0.5} max={4.5} step={0.2} value={termGrowthPct} onChange={(e) => setTermGrowthPct(Number(e.target.value))} className="w-full accent-purple-500" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="text-slate-500 block mb-0.5">税率 %</label>
              <input type="number" value={taxRatePct} onChange={(e) => setTaxRatePct(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 font-mono" />
            </div>
            <div>
              <label className="text-slate-500 block mb-0.5">折旧 D&A%</label>
              <input type="number" step={0.5} value={daPct} onChange={(e) => setDaPct(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 font-mono" />
            </div>
            <div>
              <label className="text-slate-500 block mb-0.5">Δ营运资金%</label>
              <input type="number" step={1} value={nwcPct} onChange={(e) => setNwcPct(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-1 font-mono" />
            </div>
          </div>
        </div>

        {/* 右侧估值结论、逆向反推面板、5年自由现金流表 & 5×5 敏感性矩阵 */}
        <div className="lg:col-span-7 space-y-4">
          {dcfMode === 'reverse' && (
            <div className="rounded-xl border border-purple-500/35 bg-gradient-to-br from-purple-500/10 via-blue-500/5 to-transparent p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs sm:text-sm font-bold text-purple-600 dark:text-purple-300">
                  逆向 DCF 反推结论（当前市价 ¥{marketPrice} 隐含的市场预期）
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${expectationBadge.cls}`}>
                  {expectationBadge.label}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-lg bg-white/80 dark:bg-[#0D1321] border border-purple-500/30 p-2.5">
                  <div className="text-[10.5px] text-slate-500">股价隐含 5 年增速</div>
                  <div className="font-mono text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-0.5">
                    {reverseRes.clamped === 'high'
                      ? '>65%'
                      : reverseRes.clamped === 'low'
                        ? '<-25%'
                        : `${reverseRes.impliedGrowthPct >= 0 ? '+' : ''}${reverseRes.impliedGrowthPct.toFixed(1)}%`}
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-[#0D1321] border border-slate-200 dark:border-slate-800 p-2.5">
                  <div className="text-[10.5px] text-slate-500">vs 你估算的合理增速</div>
                  <div className="font-mono text-lg font-bold text-blue-500 mt-0.5">
                    {revGrowthPct}%{' '}
                    <span className={`text-xs ${impliedSpread <= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      ({impliedSpread >= 0 ? '+' : ''}{impliedSpread.toFixed(1)}%)
                    </span>
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-[#0D1321] border border-slate-200 dark:border-slate-800 p-2.5">
                  <div className="text-[10.5px] text-slate-500">5 年后隐含年营收</div>
                  <div className="font-mono text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {Math.round(reverseRes.year5Rev).toLocaleString()} 亿
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-[#0D1321] border border-slate-200 dark:border-slate-800 p-2.5">
                  <div className="text-[10.5px] text-slate-500">5 年后隐含 FCFF</div>
                  <div className="font-mono text-lg font-bold text-emerald-500 mt-0.5">
                    {Math.round(reverseRes.year5Fcff).toLocaleString()} 亿
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong>商业常识灵魂拷问：</strong>按当前 ¥{marketPrice} 买入并要求 {waccPct.toFixed(1)}% 年化回报，这家公司必须在未来 5 年把营收从{' '}
                <strong className="font-mono">{baseRev} 亿</strong> 干到{' '}
                <strong className="font-mono">{Math.round(reverseRes.year5Rev).toLocaleString()} 亿</strong>（年化{' '}
                <strong className="font-mono">{reverseRes.impliedGrowthPct.toFixed(1)}%</strong>），且维持 {ebitMarginPct}% 经营利润率——结合行业空间和竞争格局，你觉得这个赔率划算吗？
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3">
              <div className="text-[10.5px] text-blue-600 dark:text-blue-300 font-semibold">每股内在公允价值</div>
              <div className="font-mono text-xl font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                {res.perShare > 0 ? `¥${res.perShare.toFixed(1)}` : '负值/警示'}
              </div>
            </div>
            <div className={`rounded-xl border p-3 ${marginOfSafetyPct >= 15 ? 'border-emerald-500/30 bg-emerald-500/10' : marginOfSafetyPct >= 0 ? 'border-amber-500/30 bg-amber-500/10' : 'border-rose-500/30 bg-rose-500/10'}`}>
              <div className="text-[10.5px] text-slate-600 dark:text-slate-300 font-semibold">相对市价安全边际</div>
              <div className={`font-mono text-xl font-bold mt-0.5 ${marginOfSafetyPct >= 15 ? 'text-emerald-500' : marginOfSafetyPct >= 0 ? 'text-amber-500' : 'text-rose-500'}`}>
                {marginOfSafetyPct >= 0 ? '+' : ''}
                {marginOfSafetyPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-3">
              <div className="text-[10.5px] text-slate-500">股权内在总值 (亿元)</div>
              <div className="font-mono text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {Math.round(res.equityVal).toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-3">
              <div className="text-[10.5px] text-slate-500">终值占 EV 比重</div>
              <div className={`font-mono text-lg font-bold mt-0.5 ${res.terminalSharePct > 75 ? 'text-amber-500' : 'text-slate-900 dark:text-white'}`}>
                {res.terminalSharePct.toFixed(1)}%
              </div>
            </div>
          </div>

          {/* 5 年预测期自由现金流明细表 */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 space-y-2.5">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
              未来 5 年自由现金流 (FCFF) 与折现现值明细 (单位：亿元)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-1.5 px-2 text-left font-sans">预测期</th>
                    <th className="py-1.5 px-2">营收</th>
                    <th className="py-1.5 px-2">NOPAT</th>
                    <th className="py-1.5 px-2">自由现金流 FCFF</th>
                    <th className="py-1.5 px-2">折现现值 PV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {res.rows.map((r) => (
                    <tr key={r.year}>
                      <td className="py-1.5 px-2 text-left font-sans font-semibold text-slate-700 dark:text-slate-200">
                        第 {r.year} 年
                      </td>
                      <td className="py-1.5 px-2">{r.rev.toFixed(1)}</td>
                      <td className="py-1.5 px-2">{r.nopat.toFixed(1)}</td>
                      <td className={`py-1.5 px-2 font-bold ${r.fcff >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {r.fcff.toFixed(1)}
                      </td>
                      <td className="py-1.5 px-2 text-blue-500">{r.pv.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 华尔街投行标配 5×5 WACC × g 敏感性热力估值矩阵 */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                机构研报标配：5×5 敏感性估值矩阵（行 = WACC 折现率，列 = 永续增速 g）
              </div>
              <span className="text-[10.5px] text-slate-500">
                绿色 = 高于当前市价 ¥{marketPrice} (有安全边际)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-center font-mono text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300">
                    <th className="py-1.5 px-2 text-left font-sans">WACC \ g</th>
                    {gSteps.map((gv, gi) => (
                      <th key={gi} className="py-1.5 px-2">
                        g={gv}%
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {waccSteps.map((wv, wi) => (
                    <tr key={wi}>
                      <td className="py-1.5 px-2 text-left font-bold bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300">
                        {wv}%
                      </td>
                      {gSteps.map((gv, gi) => {
                        const cellVal = computeDcfIntrinsic(baseParams, wv, gv).perShare;
                        const isCenter = wi === 2 && gi === 2;
                        const cheap = cellVal >= marketPrice * 1.15;
                        const fair = cellVal >= marketPrice && cellVal < marketPrice * 1.15;
                        return (
                          <td
                            key={gi}
                            className={`py-1.5 px-2 font-semibold ${
                              isCenter ? 'ring-2 ring-inset ring-blue-500 font-extrabold' : ''
                            } ${
                              cheap
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : fair
                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                  : 'bg-rose-500/10 text-rose-500'
                            }`}
                          >
                            ¥{cellVal.toFixed(1)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 引擎 8：中美收益率曲线形态、倒挂、拔靴隐含远期利率与 1 年骑乘推演台
 * ============================================================================ */
interface CurvePreset {
  label: string;
  note: string;
  repoRate: number; // 短端回购融资利率 %
  points: [number, number, number, number, number, number]; // 3M, 1Y, 2Y, 5Y, 10Y, 30Y
}

const CURVE_PRESETS: CurvePreset[] = [
  {
    label: '中国低利率陡峭曲线 (资产荒)',
    note: '短端宽松、曲线向上倾斜，3Y-5Y 骑乘 Carry 性价比显著',
    repoRate: 1.75,
    points: [1.4, 1.5, 1.58, 1.82, 2.05, 2.28],
  },
  {
    label: '美国加息末期深倒挂 (2023)',
    note: '2s10s 深度倒挂 -0.85%，长债 Carry 为负、高息现金为王',
    repoRate: 5.3,
    points: [5.4, 5.25, 4.95, 4.35, 4.1, 4.25],
  },
  {
    label: '美国衰退前夜牛陡解倒挂',
    note: '市场押注急降息致 2Y 暴跌、2s10s 转正，历史衰退发令枪！',
    repoRate: 4.5,
    points: [4.6, 3.8, 3.45, 3.65, 3.95, 4.35],
  },
  {
    label: '财政发债期限溢价熊陡冲击',
    note: '长端赤字供给冲击推高 10Y/30Y 飙升，长久期股债双压',
    repoRate: 4.25,
    points: [4.3, 4.25, 4.2, 4.55, 4.95, 5.35],
  },
];

const TENOR_META = [
  { label: '3M', years: 0.25 },
  { label: '1Y', years: 1 },
  { label: '2Y', years: 2 },
  { label: '5Y', years: 5 },
  { label: '10Y', years: 10 },
  { label: '30Y', years: 30 },
];

export const YieldCurveEngine: React.FC<EngineProps> = ({ theme }) => {
  const isDark = theme === 'dark';
  const [pts, setPts] = useState<number[]>([...CURVE_PRESETS[0].points]);
  const [repoRate, setRepoRate] = useState<number>(CURVE_PRESETS[0].repoRate);

  const applyPreset = (p: CurvePreset) => {
    setPts([...p.points]);
    setRepoRate(p.repoRate);
  };

  const updatePoint = (idx: number, val: number) => {
    setPts((prev) => prev.map((v, i) => (i === idx ? val : v)));
  };

  // 关键利差与形态定性
  const s2s10sBp = Math.round((pts[4] - pts[2]) * 100);
  const s3m10yBp = Math.round((pts[4] - pts[0]) * 100);
  const butterflyBp = Math.round((2 * pts[3] - (pts[2] + pts[4])) * 100);

  // 拔靴法近似推算各相邻期限区间隐含远期利率
  const forwardRates = useMemo(() => {
    const out: number[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const t1 = TENOR_META[i - 1].years;
      const t2 = TENOR_META[i].years;
      const z1 = pts[i - 1] / 100;
      const z2 = pts[i] / 100;
      const f = (Math.pow(1 + z2, t2) / Math.pow(1 + z1, t1)) ** (1 / (t2 - t1)) - 1;
      out.push(Number((f * 100).toFixed(2)));
    }
    return out;
  }, [pts]);

  // 线性插值求任意年限的当前即期利率，用于计算持有 1 年后的骑乘收益 Roll-Down
  const interpYield = (yr: number): number => {
    if (yr <= TENOR_META[0].years) return pts[0];
    for (let i = 1; i < TENOR_META.length; i++) {
      if (yr <= TENOR_META[i].years) {
        const t0 = TENOR_META[i - 1].years;
        const t1 = TENOR_META[i].years;
        const w = (yr - t0) / (t1 - t0);
        return pts[i - 1] + w * (pts[i] - pts[i - 1]);
      }
    }
    return pts[pts.length - 1];
  };

  const rollRank = useMemo(() => {
    return [2, 5, 10, 30].map((yr) => {
      const yNow = interpYield(yr);
      const yAfter1Y = interpYield(yr - 1);
      const approxDur = yr === 2 ? 1.9 : yr === 5 ? 4.6 : yr === 10 ? 8.6 : 19.5;
      const carryPct = yNow - repoRate;
      const rollDownPct = approxDur * (yNow - yAfter1Y);
      const totalStaticPct = carryPct + rollDownPct;
      return { yr, yNow, yAfter1Y, approxDur, carryPct, rollDownPct, totalStaticPct };
    });
  }, [pts, repoRate]);

  const regimeBadge =
    s2s10sBp < -15
      ? { text: '深度倒挂区 · 紧缩压制增长（短端现金吃高息，警惕未来解倒挂衰退）', color: 'text-rose-500 bg-rose-500/10 border-rose-500/30' }
      : s2s10sBp >= -15 && s2s10sBp < 20
        ? { text: '平坦/临界转换区 · 变盘前夜（紧盯是 2Y 暴跌牛陡还是 10Y 飙升熊陡！）', color: 'text-amber-500 bg-amber-500/10 border-amber-500/30' }
        : { text: '正向陡峭曲线 · 骑乘 Roll-Down 与长端期限补偿友好区间', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30' };

  const chartOption = useMemo(() => {
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
        borderColor: isDark ? '#334155' : '#CBD5E1',
        textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
        valueFormatter: (v: number) => `${Number(v).toFixed(2)}%`,
      },
      legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
      grid: { left: 48, right: 18, top: 44, bottom: 30 },
      xAxis: {
        type: 'category',
        data: TENOR_META.map((t) => t.label),
        axisLabel: { color: textColor, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        scale: true,
        splitLine: { lineStyle: { color: gridLine } },
        axisLabel: { color: textColor, fontSize: 10.5, formatter: '{value}%' },
      },
      series: [
        {
          name: '即期零息收益率曲线 (Spot)',
          type: 'line',
          smooth: true,
          data: pts,
          symbolSize: 7,
          lineStyle: { width: 3, color: '#3B82F6' },
          itemStyle: { color: '#3B82F6' },
        },
        {
          name: '拔靴隐含区间远期利率 (Forward)',
          type: 'line',
          smooth: true,
          data: forwardRates,
          symbolSize: 6,
          lineStyle: { width: 2.2, color: '#F59E0B', type: 'dashed' },
          itemStyle: { color: '#F59E0B' },
        },
      ],
    };
  }, [isDark, pts, forwardRates]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {CURVE_PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => applyPreset(p)}
            className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] hover:border-cyan-500/60 p-3 transition shadow-xs"
          >
            <div className="text-xs font-bold text-slate-900 dark:text-white">{p.label}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{p.note}</div>
          </button>
        ))}
      </div>

      <div className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${regimeBadge.color}`}>
        <TrendingUp className="w-4 h-4 shrink-0" />
        <span>实时曲线形态诊断：{regimeBadge.text}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">自由拖拽 6 大关键期限收益率</h3>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500">回购成本</span>
              <input
                type="number"
                step={0.1}
                value={repoRate}
                onChange={(e) => setRepoRate(Number(e.target.value))}
                className="w-16 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2 py-0.5 font-mono text-right"
              />
              <span className="text-slate-500">%</span>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            {TENOR_META.map((t, idx) => (
              <div key={t.label}>
                <div className="flex justify-between mb-0.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {t.label} 国债即期利率
                  </span>
                  <span className="font-mono font-bold text-blue-500">
                    {pts[idx].toFixed(2)}%{' '}
                    <span className="text-[10.5px] text-amber-500 font-normal">
                      (远期 {forwardRates[idx].toFixed(2)}%)
                    </span>
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={6.5}
                  step={0.05}
                  value={pts[idx]}
                  onChange={(e) => updatePoint(idx, Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] p-2">
              <div className="text-[10px] text-slate-500">2s10s 利差</div>
              <div className={`font-mono text-sm font-bold ${s2s10sBp < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                {s2s10sBp >= 0 ? '+' : ''}
                {s2s10sBp} bp
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] p-2">
              <div className="text-[10px] text-slate-500">3m10y 利差</div>
              <div className={`font-mono text-sm font-bold ${s3m10yBp < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                {s3m10yBp >= 0 ? '+' : ''}
                {s3m10yBp} bp
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] p-2">
              <div className="text-[10px] text-slate-500">2s5s10s 蝶式</div>
              <div className="font-mono text-sm font-bold text-purple-500">
                {butterflyBp >= 0 ? '+' : ''}
                {butterflyBp} bp
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              即期收益率曲线 vs 拔靴隐含远期利率曲线
            </h3>
            <EChartBox option={chartOption} height={240} />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 space-y-2">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
              各期限持有 1 年静态总收益拆解（假设曲线形状不变：Carry 息差 + 骑乘 Roll-Down）
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-1.5 px-2 text-left font-sans">买入期限</th>
                    <th className="py-1.5 px-2">即期利率</th>
                    <th className="py-1.5 px-2">Carry息差</th>
                    <th className="py-1.5 px-2">骑乘Roll-Down</th>
                    <th className="py-1.5 px-2">1年静态总收益</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {rollRank.map((r) => (
                    <tr key={r.yr}>
                      <td className="py-1.5 px-2 text-left font-sans font-bold text-slate-800 dark:text-slate-100">
                        {r.yr} 年期国债
                      </td>
                      <td className="py-1.5 px-2">{r.yNow.toFixed(2)}%</td>
                      <td className={`py-1.5 px-2 ${r.carryPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {r.carryPct >= 0 ? '+' : ''}
                        {r.carryPct.toFixed(2)}%
                      </td>
                      <td className={`py-1.5 px-2 ${r.rollDownPct >= 0 ? 'text-blue-500' : 'text-rose-500'}`}>
                        {r.rollDownPct >= 0 ? '+' : ''}
                        {r.rollDownPct.toFixed(2)}%
                      </td>
                      <td className={`py-1.5 px-2 font-bold ${r.totalStaticPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {r.totalStaticPct >= 0 ? '+' : ''}
                        {r.totalStaticPct.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 引擎 9：全天候定投复利 & 四大历史极端危机压力测试器
 * ============================================================================ */
interface AssetLegSpec {
  key: string;
  name: string;
  expReturn: number; // 长期中性预期年化 %
  annVol: number; // 年化波动率 %
  // 四大历史极端情景模拟涨跌幅 (%)：[2008危机, 2020.3熔断, 2022通胀双杀, 单一本国深度熊市]
  shocks: [number, number, number, number];
}

const STRESS_ASSETS: AssetLegSpec[] = [
  { key: 'cn_eq', name: 'A/港核心权益', expReturn: 7.5, annVol: 22, shocks: [-52, -16, -22, -40] },
  { key: 'us_eq', name: '美股/全球科技', expReturn: 8.5, annVol: 19, shocks: [-45, -31, -24, 12] },
  { key: 'bond', name: '中长期主权国债', expReturn: 3.2, annVol: 6, shocks: [14, 7, -15, 11] },
  { key: 'div', name: '高股息低波红利', expReturn: 6.5, annVol: 14, shocks: [-32, -14, -4, 8] },
  { key: 'gold', name: '实物黄金/商品', expReturn: 5.5, annVol: 15, shocks: [4, -4, 14, 22] },
  { key: 'cash', name: '货币短债现金', expReturn: 2.0, annVol: 1, shocks: [2, 1, 2, 2] },
];

const PORTFOLIO_PRESETS: { label: string; desc: string; weights: number[] }[] = [
  { label: '本土改良全天候', desc: '股/债/红利/金/现五维均衡，穿越滞胀与通缩', weights: [15, 20, 25, 15, 15, 10] },
  { label: '经典 60/40 股债', desc: '欧美养老金标配，注意 2022 股债双杀冲击', weights: [25, 35, 40, 0, 0, 0] },
  { label: '哈利·布朗永久组合', desc: '25%权益 + 25%长债 + 25%黄金 + 25%现金极简反脆弱', weights: [10, 15, 25, 0, 25, 25] },
  { label: '进取杠铃策略', desc: '75%防御基座 + 25%高弹性成长，控回撤留爆发', weights: [10, 15, 20, 20, 15, 20] },
  { label: '高危单一满仓权益', desc: '检验无分散满仓股票在极端历史危机下的心理冲击', weights: [70, 30, 0, 0, 0, 0] },
];

const STRESS_SCENARIOS = [
  { name: '2008 全球次贷通缩崩盘', desc: '全球权益腰斩、国债黄金对冲' },
  { name: '2020.3 新冠四熔断流动性黑洞', desc: '急性暴跌、仅现金与主权债最稳' },
  { name: '2022 恶性通胀股债双杀', desc: '60/40 失灵，黄金商品现金护盘' },
  { name: '单一本国市场 3 年深度熊市', desc: '检验跨国别与红利黄金分散护城河' },
];

export const PortfolioStressEngine: React.FC<EngineProps> = ({ theme }) => {
  const isDark = theme === 'dark';
  const [weights, setWeights] = useState<number[]>([...PORTFOLIO_PRESETS[0].weights]);
  const [maxPainPct, setMaxPainPct] = useState<number>(18); // 个人心理最大可承受回撤 %
  const [initWan, setInitWan] = useState<number>(20); // 初始资金 (万元)
  const [monthlyYuan, setMonthlyYuan] = useState<number>(5000); // 每月定投 (元)
  const [years, setYears] = useState<number>(15); // 投资年限

  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  const normW = weights.map((w) => w / totalW);

  const expAnnReturn = normW.reduce((acc, w, i) => acc + w * STRESS_ASSETS[i].expReturn, 0);
  // 简化跨资产分散波动率估算（考虑大类资产间平均约 0.25 相关性）
  const approxVol = useMemo(() => {
    let v2 = 0;
    for (let i = 0; i < STRESS_ASSETS.length; i++) {
      for (let j = 0; j < STRESS_ASSETS.length; j++) {
        const rho = i === j ? 1 : (i <= 1 && j <= 1) ? 0.45 : (i === 2 && j <= 1) || (j === 2 && i <= 1) ? -0.1 : 0.15;
        v2 += normW[i] * normW[j] * STRESS_ASSETS[i].annVol * STRESS_ASSETS[j].annVol * rho;
      }
    }
    return Math.sqrt(Math.max(v2, 0.2));
  }, [normW]);

  const stressResults = STRESS_SCENARIOS.map((sc, sIdx) => {
    const dd = normW.reduce((acc, w, aIdx) => acc + w * STRESS_ASSETS[aIdx].shocks[sIdx], 0);
    return { ...sc, dd };
  });
  const worstDd = Math.min(...stressResults.map((r) => r.dd));
  const passTest = Math.abs(Math.min(0, worstDd)) <= maxPainPct;

  // 定投复利曲线模拟
  const dcaOption = useMemo(() => {
    const yrsArr = Array.from({ length: years + 1 }, (_, i) => i);
    const principalArr: number[] = [];
    const midArr: number[] = [];
    const lowArr: number[] = [];

    const rMid = expAnnReturn / 100;
    const rLow = Math.max(0.01, (expAnnReturn - 2.5) / 100);
    const annualAddWan = (monthlyYuan * 12) / 10000;

    let pCur = initWan;
    let mCur = initWan;
    let lCur = initWan;
    for (let y = 0; y <= years; y++) {
      principalArr.push(Number(pCur.toFixed(1)));
      midArr.push(Number(mCur.toFixed(1)));
      lowArr.push(Number(lCur.toFixed(1)));
      pCur += annualAddWan;
      mCur = mCur * (1 + rMid) + annualAddWan * (1 + rMid / 2);
      lCur = lCur * (1 + rLow) + annualAddWan * (1 + rLow / 2);
    }

    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridLine = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
    return {
      finalPrincipal: principalArr[years],
      finalMid: midArr[years],
      finalLow: lowArr[years],
      option: {
        tooltip: {
          trigger: 'axis',
          backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
          borderColor: isDark ? '#334155' : '#CBD5E1',
          textStyle: { color: isDark ? '#F1F5F9' : '#0F172A', fontSize: 12 },
          valueFormatter: (v: number) => `${Number(v).toFixed(1)} 万元`,
        },
        legend: { top: 0, textStyle: { color: textColor, fontSize: 11 } },
        grid: { left: 52, right: 18, top: 44, bottom: 28 },
        xAxis: { type: 'category', data: yrsArr.map((y) => `第${y}年`), axisLabel: { color: textColor, fontSize: 10.5 } },
        yAxis: {
          type: 'value',
          splitLine: { lineStyle: { color: gridLine } },
          axisLabel: { color: textColor, fontSize: 10.5, formatter: '{value}万' },
        },
        series: [
          { name: '中性预期复利', type: 'line', smooth: true, showSymbol: false, data: midArr, lineStyle: { width: 2.8, color: '#10B981' } },
          { name: '保守逆风复利', type: 'line', smooth: true, showSymbol: false, data: lowArr, lineStyle: { width: 2, color: '#3B82F6' } },
          { name: '累计投入本金', type: 'line', showSymbol: false, data: principalArr, lineStyle: { width: 1.8, color: '#94A3B8', type: 'dashed' } },
        ],
      },
    };
  }, [isDark, initWan, monthlyYuan, years, expAnnReturn]);

  return (
    <div className="space-y-5">
      <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-0.5">
        {PORTFOLIO_PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => setWeights([...p.weights])}
            className="shrink-0 text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] hover:border-emerald-500/60 px-3 py-2 transition"
          >
            <div className="text-xs font-bold text-slate-900 dark:text-white">{p.label}</div>
            <div className="text-[10.5px] text-slate-500 mt-0.5">{p.desc}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 左侧：6 大资产权重调配 + 心理崩溃红线 */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">调配你的个人大类配置底座</h3>
            <span className="font-mono text-xs text-slate-500">原始权重和：{totalW}% (自动归一)</span>
          </div>

          <div className="space-y-2.5 text-xs">
            {STRESS_ASSETS.map((a, idx) => (
              <div key={a.key}>
                <div className="flex justify-between mb-0.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{a.name}</span>
                  <span className="font-mono font-bold text-emerald-500">
                    {(normW[idx] * 100).toFixed(0)}%{' '}
                    <span className="text-[10px] text-slate-400 font-normal">(年化~{a.expReturn}%)</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={weights[idx]}
                  onChange={(e) =>
                    setWeights((prev) => prev.map((v, i) => (i === idx ? Number(e.target.value) : v)))
                  }
                  className="w-full accent-emerald-500"
                />
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
            <div>
              <div className="flex justify-between mb-0.5">
                <span className="font-bold text-rose-500">我的心理最大可承受回撤红线</span>
                <span className="font-mono font-bold text-rose-500">-{maxPainPct}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={45}
                step={1}
                value={maxPainPct}
                onChange={(e) => setMaxPainPct(Number(e.target.value))}
                className="w-full accent-rose-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] p-2 text-center">
                <div className="text-[10px] text-slate-500">预期年化</div>
                <div className="font-mono text-sm font-bold text-emerald-500">{expAnnReturn.toFixed(1)}%</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] p-2 text-center">
                <div className="text-[10px] text-slate-500">组合波动率</div>
                <div className="font-mono text-sm font-bold text-amber-500">{approxVol.toFixed(1)}%</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] p-2 text-center">
                <div className="text-[10px] text-slate-500">收益波动比</div>
                <div className="font-mono text-sm font-bold text-blue-500">
                  {((expAnnReturn - 2) / Math.max(approxVol, 1)).toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：四大历史极端危机压力测试体检 + 长期定投复利轨迹 */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                四大历史史诗级危机组合压力测试结果
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  passTest
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                }`}
              >
                {passTest ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                {passTest ? `通过体检（极限 ${worstDd.toFixed(1)}% ≤ 红线 -${maxPainPct}%）` : `击穿红线！（极限 ${worstDd.toFixed(1)}% 超过 -${maxPainPct}%）`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {stressResults.map((r) => {
                const breach = r.dd < -maxPainPct;
                return (
                  <div
                    key={r.name}
                    className={`rounded-xl border p-3 ${
                      breach
                        ? 'border-rose-500/40 bg-rose-500/5'
                        : r.dd < 0
                          ? 'border-amber-500/30 bg-amber-500/5'
                          : 'border-emerald-500/30 bg-emerald-500/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{r.name}</span>
                      <span
                        className={`font-mono text-sm font-extrabold ${
                          breach ? 'text-rose-500' : r.dd < 0 ? 'text-amber-500' : 'text-emerald-500'
                        }`}
                      >
                        {r.dd >= 0 ? '+' : ''}
                        {r.dd.toFixed(1)}%
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{r.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  长期定投复利成长推演（{years} 年后中性预期{' '}
                  <span className="font-mono text-emerald-500">{dcaOption.finalMid.toFixed(1)} 万元</span>）
                </h3>
                <p className="text-[11px] text-slate-500">
                  累计投入本金 {dcaOption.finalPrincipal.toFixed(1)} 万 · 复利净增值 +{(dcaOption.finalMid - dcaOption.finalPrincipal).toFixed(1)} 万
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span>初始(万)</span>
                <input type="number" step={5} min={0} value={initWan} onChange={(e) => setInitWan(Math.max(0, Number(e.target.value)))} className="w-14 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-1.5 py-0.5 font-mono" />
                <span>月投(元)</span>
                <input type="number" step={1000} min={0} value={monthlyYuan} onChange={(e) => setMonthlyYuan(Math.max(0, Number(e.target.value)))} className="w-16 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-1.5 py-0.5 font-mono" />
                <span>年限</span>
                <input type="number" min={5} max={30} value={years} onChange={(e) => setYears(Math.min(30, Math.max(5, Number(e.target.value))))} className="w-12 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-1.5 py-0.5 font-mono" />
              </div>
            </div>
            <EChartBox option={dcaOption.option} height={225} />
          </div>
        </div>
      </div>
    </div>
  );
};
