import React, { useState, useMemo } from 'react';
import { ScrollText, Search, Printer, Sparkles } from 'lucide-react';

interface FormulaEntry {
  id: string;
  group: '宏观与汇率' | '权益与财报' | '固收与利率' | '期货与期权' | '量化与风控';
  name: string;
  en: string;
  formula: string;
  vars: string;
  cue: string;
}

const CORE_FORMULAS: FormulaEntry[] = [
  // 1. 宏观与汇率 (4)
  {
    id: 'f01',
    group: '宏观与汇率',
    name: '费雪实际利率恒等式',
    en: 'Fisher Equation',
    formula: '名义利率 i ≈ 实际利率 r (TIPS) + 盈亏平衡通胀预期 πᵉ',
    vars: 'US10Y = 10Y TIPS + 10Y Breakeven',
    cue: '科技股与黄金最怕“实际利率 TIPS 飙升”，而非单纯名义通胀。',
  },
  {
    id: 'f02',
    group: '宏观与汇率',
    name: '美元净流动性水龙头方程',
    en: 'USD Net Liquidity',
    formula: '美元净流动性 = 美联储总资产 (WALCL) − 财政部 TGA − 隔夜逆回购 (ON RRP)',
    vars: 'TGA 抽水 / ON RRP 蓄水池释水',
    cue: '当财政部发短债被 ON RRP 吸收时，即使缩表 (QT) 股市流动性也能保持宽裕。',
  },
  {
    id: 'f03',
    group: '宏观与汇率',
    name: '抛补利率平价 (锁汇成本公式)',
    en: 'Covered Interest Parity (CIP)',
    formula: '(F − S) / S ≈ r_本币 − r_外币   （远期贴水/升水率 ≈ 中美利差）',
    vars: 'F=远期汇率，S=即期汇率',
    cue: '买高息美元债做人民币锁汇，锁汇成本几乎吃掉全部中美利差！',
  },
  {
    id: 'f04',
    group: '宏观与汇率',
    name: '泰勒规则基准利率锚',
    en: 'Taylor Rule',
    formula: 'i* = r* + π + 0.5·(π − π*) + 0.5·(y − y*)',
    vars: 'r*≈中性实际利率，π*=2%通胀目标，y−y*=产出缺口',
    cue: '衡量央行当前利率相对经济基本面究竟是“滞后于曲线”还是“过度紧缩”。',
  },
  // 2. 权益与财报 (5)
  {
    id: 'f05',
    group: '权益与财报',
    name: '股债性价比 / 股权风险溢价',
    en: 'Equity Risk Premium (ERP)',
    formula: 'ERP = (1 / 指数 PE_TTM) − 10Y 无风险国债收益率',
    vars: 'E/P 为指数盈利收益率',
    cue: 'A 股沪深 300 ERP > 6.5% 往往对应历史级高赔率底部区间。',
  },
  {
    id: 'f06',
    group: '权益与财报',
    name: '自由现金流折现与永续终值',
    en: 'DCF & Gordon Growth',
    formula: 'EV = Σ [FCFF_t / (1 + WACC)^t] + [FCFF_{n+1} / (WACC − g)] / (1 + WACC)^n',
    vars: 'WACC=加权资金成本，g=永续增速 (必须 < GDP 增速)',
    cue: '终值往往占 DCF 估值 65%+，务必搭配「逆向 DCF」反推市场隐含增速。',
  },
  {
    id: 'f07',
    group: '权益与财报',
    name: '企业自由现金流 (FCFF)',
    en: 'Free Cash Flow to Firm',
    formula: 'FCFF = EBIT·(1 − 税率) + 折旧摊销 D&A − 资本开支 CapEx − 营运资本增加 ΔNWC',
    vars: '不含利息干扰，衡量全体资金提供者可拿走的真金白银',
    cue: '利润高但长期 FCFF 为负的公司，多半是“重资产吞金兽”或应收账款虚胖。',
  },
  {
    id: 'f08',
    group: '权益与财报',
    name: '杜邦三因素净资产收益率',
    en: 'DuPont ROE Decomposition',
    formula: 'ROE = 销售净利率 × 总资产周转率 × 权益乘数 (杠杆)',
    vars: '茅台靠净利率 · 沃尔玛靠周转 · 银行靠杠杆',
    cue: '先拆 ROE 来源！靠不断加杠杆硬撑出来的高 ROE 在下行期极其脆弱。',
  },
  {
    id: 'f09',
    group: '权益与财报',
    name: '资本回报率与真实价值创造',
    en: 'ROIC vs WACC (EVA)',
    formula: 'ROIC = NOPAT / 投入资本    |    价值创造 ⇔ ROIC > WACC',
    vars: 'NOPAT = EBIT·(1 − t)',
    cue: 'ROIC 低于 WACC 的企业增长越快、毁灭股东价值越快！',
  },
  // 3. 固收与利率 (4)
  {
    id: 'f10',
    group: '固收与利率',
    name: '债券价格久期与正凸性二阶近似',
    en: 'Duration & Convexity',
    formula: 'ΔP / P ≈ − D_mod · Δy + ½ · Convexity · (Δy)²',
    vars: 'D_mod=修正久期，Δy=收益率变化 (小数)',
    cue: '国债具有正凸性（利率降时涨更多、升时跌更少）；含提前还款权的 MBS 则为负凸性！',
  },
  {
    id: 'f11',
    group: '固收与利率',
    name: '基点价值 (每涨跌 1bp 的盈亏)',
    en: 'DV01 / PVBP',
    formula: 'DV01 = 债券持仓市值 × D_mod × 0.0001',
    vars: '例：1000 万 30Y 国债 (D≈18.5)，利率动 1bp 盈亏 ≈ 1.85 万元',
    cue: '机构债市交易台衡量风险的唯一通用标尺，也是国债期货套保手数计算核心。',
  },
  {
    id: 'f12',
    group: '固收与利率',
    name: '远期利率拔靴恒等式',
    en: 'Forward Rate Bootstrapping',
    formula: '(1 + S_2)² = (1 + S_1) × (1 + f_{1,2})   ⇒   f_{1,2} ≈ 2·S_2 − S_1',
    vars: 'S_n=n年期即期利率，f=市场隐含远期利率',
    cue: '曲线越陡，持有中长债 1 年自然滑向短端赚取的「骑乘收益 (Roll-Down)」越肥厚。',
  },
  {
    id: 'f13',
    group: '固收与利率',
    name: '国债期货隐含回购利率 (IRR)',
    en: 'Implied Repo Rate (CTD)',
    formula: 'IRR = [(期货价 × 转换因子 CF + 应计利息 − 现券全价) / 现券全价] × (365 / 剩余天数)',
    vars: 'IRR 最高的可交割现券即最便宜可交割券 (CTD)',
    cue: '当 IRR 显著高于资金拆借成本 R007 时，机构即触发买现券空期货的无风险正套！',
  },
  // 4. 期货与期权 (5)
  {
    id: 'f14',
    group: '期货与期权',
    name: '股指期货年化基差 / 贴水率',
    en: 'Annualized Basis Yield',
    formula: '年化基差率 = [(期货价 F − 现货指数 S) / S] × (365 / 距到期天数)',
    vars: '负值=贴水 (对多头有利/吃贴水)，正值=升水',
    cue: 'IC/IM 深贴水时，空头对冲成本极高，而足额现金替代多头可白赚年化贴水增强。',
  },
  {
    id: 'f15',
    group: '期货与期权',
    name: '期货真实名义杠杆与爆仓红线',
    en: 'True Futures Leverage',
    formula: '名义货值 = 合约价 × 乘数 × 手数   |   真实杠杆 = 名义货值 / 账户总权益',
    vars: '近似爆仓反向波动 ≈ 1 / 真实杠杆',
    cue: '别看交易所保证金率，看「名义货值 ÷ 账户总资金」才是你真正承受的杠杆！',
  },
  {
    id: 'f16',
    group: '期货与期权',
    name: '欧式期权买卖权平价公式',
    en: 'Put-Call Parity',
    formula: 'C − P = S − K · e^(−r·T)   （买 Call + 卖同执行价 Put = 合成期货多头）',
    vars: 'C=认购，P=认沽，K=行权价',
    cue: '一切合成多头、转换套利与波动率微笑校准的铁律恒等式。',
  },
  {
    id: 'f17',
    group: '期货与期权',
    name: '期权 Greeks 损益泰勒展开',
    en: 'Option PnL Attribution',
    formula: 'ΔV ≈ Δ·ΔS + ½·Γ·(ΔS)² + Θ·Δt + ν·Δσ',
    vars: 'Δ方向 · Γ加速度 · Θ时间流逝 · ν波动率敏感度 (IV Crush)',
    cue: '财报/议息前高 IV 买末日期权，方向猜对也可能被 ν·Δσ 降波杀与 Θ 双重吞噬。',
  },
  {
    id: 'f18',
    group: '期货与期权',
    name: '商品内外盘理论平价公式',
    en: 'Import Parity Price',
    formula: '内盘理论价 ≈ 外盘美元价 × 汇率 × 单位换算 × (1 + 关税) × (1 + 13% 增值税) + 杂费',
    vars: '黄金(元/克) ≈ 伦敦金($/盎司) × USDCNY / 31.1035',
    cue: '实盘比价先剔除汇率与 13% 增值税，偏离理论平价即反映国内真实供需溢价。',
  },
  // 5. 量化与风控 (6)
  {
    id: 'f19',
    group: '量化与风控',
    name: '非对称回撤与回本所需涨幅',
    en: 'Asymmetric Drawdown Math',
    formula: '回本所需涨幅 r = d / (1 − d)   （跌 20% 需涨 25%；跌 50% 需翻倍 +100%！）',
    vars: 'd = 最大回撤幅度',
    cue: '投资第一条军规永远是严防不可逆深度回撤，复利的头号敌人是腰斩。',
  },
  {
    id: 'f20',
    group: '量化与风控',
    name: '凯利最优仓位公式 (实盘取半凯利)',
    en: 'Kelly Criterion',
    formula: 'f* = (p · b − q) / b = p − (1 − p) / b',
    vars: 'p=胜率，q=1−p，b=盈亏比 (平均赢/平均亏)',
    cue: '全凯利波动过于剧烈，顶级基金一律采用「半凯利 (½ f*)」，换取 75% 增速与 25% 方差！',
  },
  {
    id: 'f21',
    group: '量化与风控',
    name: 'Grinold 主动管理基本定律',
    en: 'Fundamental Law of Active Management',
    formula: 'IR = TC × IC × √BR',
    vars: 'IR=信息比率，IC=预测准确率，BR=每年独立下注广度，TC=约束转化系数',
    cue: '量化靠极高的 √BR（广度）取胜，主观价值靠深研提高单笔高赔率 IC 取胜。',
  },
  {
    id: 'f22',
    group: '量化与风控',
    name: '夏普比率与卡玛比率',
    en: 'Sharpe & Calmar Ratio',
    formula: 'Sharpe = (R_p − R_f) / σ_p    |    Calmar = 年化收益 CAGR / 最大回撤 MaxDD',
    vars: 'Calmar 对肥尾崩盘更诚实',
    cue: '只看夏普容易被“平时稳赚 1%、突然爆仓”的卖波动率策略欺骗，务必同看 Calmar！',
  },
  {
    id: 'f23',
    group: '量化与风控',
    name: '复利管理费长期侵蚀公式',
    en: 'Fee Drag Compounding',
    formula: '终值留存比例 = (1 − 年化综合费率 f)^N',
    vars: '例：f=1.5% 对比 0.2%，持有 25 年直接蒸发约 28% 终值财富！',
    cue: '约翰·博格铁律：你留住的每一个百分点费率，都是零风险复利 Alpha。',
  },
  {
    id: 'f24',
    group: '量化与风控',
    name: '几何复利方差拖累方程',
    en: 'Volatility Drag (Ergodicity)',
    formula: '真实几何复利 g ≈ 算术平均收益 μ − ½ · σ²',
    vars: 'σ = 组合年化波动率',
    cue: '同样 10% 算术均值，波动率 40% 的高波资产长期真实复利被拖累高达 8%！降波就是提收益。',
  },
];

const GROUPS = ['全部', '宏观与汇率', '权益与财报', '固收与利率', '期货与期权', '量化与风控'] as const;

const GROUP_BADGE: Record<FormulaEntry['group'], string> = {
  宏观与汇率: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30',
  权益与财报: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  固收与利率: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  期货与期权: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
  量化与风控: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
};

export const FormulaCheatSheet: React.FC = () => {
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('全部');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CORE_FORMULAS.filter((f) => {
      if (group !== '全部' && f.group !== group) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.en.toLowerCase().includes(q) ||
        f.formula.toLowerCase().includes(q) ||
        f.vars.toLowerCase().includes(q) ||
        f.cue.toLowerCase().includes(q)
      );
    });
  }, [group, query]);

  return (
    <div className="space-y-4">
      {/* 顶部控制台 */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ScrollText className="w-5 h-5 text-amber-500" />
              金融市场 24 条核心底层公式一页速查墙 (Cheat Sheet)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              横跨宏观汇率、估值财报、固收曲线、期货期权与量化风控——案头常备，支持一键打印或另存为 PDF 速查海报。
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-700 dark:text-amber-300 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            打印 / 存为 PDF 海报
          </button>
        </div>

        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
          <div className="flex overflow-x-auto no-scrollbar items-center gap-1.5">
            {GROUPS.map((g) => (
              <button
                key={g}
                onClick={() => setGroup(g)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  group === g
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-[#080D18] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜公式/变量：费雪、DV01、凯利、ERP..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] pl-8 pr-3 py-1.5 text-xs focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 24 条公式精密双列卡片矩阵 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((f, idx) => (
          <div
            key={f.id}
            className="fd-bento-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm flex flex-col justify-between gap-3"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[10px] font-bold text-slate-400">
                      #{String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-editorial font-bold text-sm text-slate-900 dark:text-white">
                      {f.name}
                    </span>
                  </div>
                  <div className="font-mono text-[10.5px] text-slate-400 mt-0.5">{f.en}</div>
                </div>
                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold ${GROUP_BADGE[f.group]}`}
                >
                  {f.group}
                </span>
              </div>

              {/* 黑曜石高对比公式块 */}
              <div className="rounded-xl border border-amber-500/20 border-l-[3px] border-l-amber-500 bg-[#0B0E17] px-3.5 py-2.5 font-mono text-xs sm:text-[13px] font-bold text-amber-200 leading-relaxed break-words">
                {f.formula}
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                说明：{f.vars}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 dark:bg-[#080D18] border border-slate-200/70 dark:border-slate-800 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-1.5 leading-relaxed">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>{f.cue}</span>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 py-14 text-center text-sm text-slate-500">
          未找到匹配“{query}”的公式，试试搜索 `ERP`、`DV01`、`Kelly` 或 `CIP`。
        </div>
      )}
    </div>
  );
};
