import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  X,
  ArrowRight,
  BookOpen,
  Calculator,
  Compass,
  Database,
} from 'lucide-react';
import { db } from '../data/db';
import type { DataItem, NavTab } from '../types';
import type { LabTab } from '../pages/QuantLab';
import type { QuantHubTab } from '../pages/QuantTradingHub';
import type { PortfolioHubTab } from '../pages/PortfolioLab';
import type { SandboxSubTab } from '../pages/MacroSandbox';
import type { DrillMode } from '../pages/DrillCamp';
import { LEVEL_BADGE } from './DetailDrawer';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectItem: (item: DataItem) => void;
  onNavigateChapter: (chapterId: string) => void;
  onNavigateLab: (labTab: LabTab) => void;
  onNavigateQuant: (sub: QuantHubTab) => void;
  onNavigatePortfolio: (sub: PortfolioHubTab) => void;
  onNavigateSandbox: (sub: SandboxSubTab) => void;
  onNavigateDrill: (mode: DrillMode) => void;
  onNavigateTab: (tab: NavTab) => void;
}

type ToolSearchEntry = {
  key: string;
  action:
    | { type: 'lab'; id: LabTab }
    | { type: 'quant'; sub: QuantHubTab }
    | { type: 'portfolio'; sub: PortfolioHubTab }
    | { type: 'sandbox'; sub: SandboxSubTab }
    | { type: 'drill'; mode: DrillMode }
    | { type: 'tab'; tab: NavTab };
  title: string;
  keywords: string;
  desc: string;
};

const LAB_ENGINE_INDEX: ToolSearchEntry[] = [
  {
    key: 'fund_portfolio_builder_v20',
    action: { type: 'portfolio', sub: 'builder' },
    title: '国内基金自由组合配置沙盘 (85+全谱系基金 · 10套预设 · 自定义6位代码 · 风险平价PK)',
    keywords: '基金 组合 配置 etf 联接 沪深300 红利低波 纳指 黄金 国债 全天候 永久组合 60/40 杠铃 风险平价 再平衡 纯比例 自定义 代码',
    desc: '打破固定滑杆限制！自由增删85+标杆基金或录入任意6位代码，实时跑10年回测、风险贡献与纯比例分享卡',
  },
  {
    key: 'fund_catalog_supermarket_v20',
    action: { type: 'portfolio', sub: 'catalog' },
    title: '国内全市场 85+ 标杆基金全景超市 (8大阵营 · 宽基/行业/多国QDII/纯债/REITs/商品)',
    keywords: '基金超市 全市场 宽基 创业板 科创50 中证1000 中证2000 北证50 半导体 芯片 ai 机器人 新能源 光伏 创新药 医疗 白酒 消费 银行 证券 煤炭 有色 军工 电力 恒生 恒生科技 中概 日经 德国 法国 沙特 亚太 油气 30年国债 政金债 可转债 固收+ 同业存单 reit 保障房 黄金 白银 豆粕 原油',
    desc: '覆盖A股宽基指增、红利SmartBeta、21行业主题、港股与全球QDII、纯债转债固收+、公募REITs、商品及主动模板',
  },
  {
    key: 'fund_valuation_thermometer_v19',
    action: { type: 'portfolio', sub: 'valuation' },
    title: '国内基金低估/高估温度计 (0°~100°仪表盘 & 8大赛道估值尺)',
    keywords: '低估 高估 估值 温度计 pe pb 百分位 erp 股债性价比 股息率 溢价 qdii 定投 止盈 买基金',
    desc: '输入 PE/PB 分位、国债利率、股息率与溢价率，1 秒给出估值温度、定投倍率与 8 大赛道估值标尺',
  },
  {
    key: 'fund_12_params_v19',
    action: { type: 'portfolio', sub: 'fund_params' },
    title: '国内选基 12 大核心排雷参数 & 费率 20 年复利侵蚀算盘',
    keywords: '选基 参数 规模 费率 a类 c类 7天赎回 跟踪误差 夏普 卡玛 最大回撤 经理 任期 风格漂移 换手率 久期 纯债 固收+',
    desc: '一站吃透基金规模/费率/跟踪误差/溢价/回撤修复/经理任期/债基久期等 12 大必查参数',
  },
  {
    key: 'fundamental_toolkit_v17',
    action: { type: 'tab', tab: 'review' },
    title: '现金流 8 象限秒诊器 & 买方 1 页投研备忘录 (小白财报/行研/公司分析实战台)',
    keywords: '财报 财务报表 资产负债表 利润表 现金流量表 8象限 行业分析 行业研究 渗透率 tam 利润池 护城河 公司分析 投研备忘录 memo 小白 入门',
    desc: '点选经营/投资/筹资三项正负号 3 秒给企业画像，并用买方标准 6 栏模板写出可证伪投研备忘录',
  },
  {
    key: 'quant_starter_pack',
    action: { type: 'quant', sub: 'starter' },
    title: '本地可运行 Python 量化实战包 quant_starter/ (克隆即跑 4 套实测脚本)',
    keywords: 'starter 本地 克隆 clone akshare etf 轮动 实盘 环境 搭建 uv parquet 自己电脑',
    desc: '回到自己电脑 3 步跑通：真实 ETF 采集、跨资产双动量回测、多因子 RankIC 五分层与协整配对脚本',
  },
  {
    key: 'quant_backtest_sandbox',
    action: { type: 'quant', sub: 'sandbox' },
    title: '量化交易交互回测与未来函数对比实验台 (v15 独立大类)',
    keywords: '量化 回测 backtest cta 趋势 均值回归 z-score 双动量 风险平价 未来函数 shift(1) 滑点 样本外 oos 过拟合',
    desc: '浏览器实时跑 504 日多体制回测：自由调换手成本与波动率控仓，一键勾选对比漏写 shift(1) 假圣杯曲线',
  },
  {
    key: 'quant_python_recipes',
    action: { type: 'quant', sub: 'code' },
    title: '9 套工业级 Python 量化源码武器库 (AKShare/多因子/CTA/协整/LightGBM/HRP)',
    keywords: 'python 代码 源码 akshare yfinance fred parquet pit merge_asof 多因子 rankic mad ols 中性化 协整 adf ou 半衰期 lightgbm purged hrp kill switch dsr',
    desc: '从免费取数、PIT财报清洗到事件驱动撮合、风险熔断与缩水夏普 DSR，逐行中文注释一键复制运行',
  },
  {
    key: 'quant_redlines',
    action: { type: 'quant', sub: 'redlines' },
    title: '量化回测 12 大错误 vs 正确代码红线对照台',
    keywords: '红线 造假 未来函数 幸存者偏差 前复权 涨跌停 一字板 前瞻泄露 scaler purged cv 过拟合 实盘 爆仓',
    desc: '用左右真实 Python 代码 Diff 扒光 12 大新手与伪大师最常犯的回测造假与实盘爆仓 Bug',
  },
  {
    key: 'crisis_time_machine',
    action: { type: 'drill', mode: 'crisis' },
    title: '历史危机盲测穿越模拟器 (12 场史诗战役)',
    keywords: '危机 穿越 盲测 2008 雷曼 2015 杠杆 2020 熔断 2022 股债双杀 理财赎回 qra 雪球 日元套息 924 演练',
    desc: '遮住年份仅看盘面快照决策：实时复利结算 ¥100万模拟净值 + 大师复盘心法',
  },
  {
    key: 'annual_calendar',
    action: { type: 'sandbox', sub: 'calendar' },
    title: '全年 1~12 月全球金融与大宗商品作战日历',
    keywords: '日历 月历 季节性 1月 2月 3月 4月 5月 6月 7月 8月 9月 10月 11月 12月 四巫日 回购黑窗 财报 天气市 丰水期 mpa 报税 qra',
    desc: '一屏四宫格总览每月央行/QRA 窗口、财报回购黑窗、10 大商品季节性与中美资金面暗流',
  },
  {
    key: 'formulas_v13',
    action: { type: 'lab', id: 'formulas_v13' },
    title: '金融核心 24 条底层公式一页速查墙 (支持打印 PDF)',
    keywords: '公式 速查 海报 cheat sheet 费雪 泰勒 cip 锁汇 erp dcf fcff 杜邦 roic dv01 凸性 拔靴 irr 基差 凯利 grinold 夏普 卡玛 方差拖累',
    desc: '一页聚合宏观/财报/固收/衍生品/风控 24 条高频核心公式与实战口诀，支持一键打印',
  },
  {
    key: 'dcf_v8',
    action: { type: 'lab', id: 'dcf_v8' },
    title: '双向 DCF & 逆向 DCF (Reverse DCF 预期差反推台)',
    keywords: 'dcf 逆向 reverse 预期差 预期投资 估值 自由现金流 fcff wacc 永续 敏感性 矩阵 三张表 安全边际 年报',
    desc: '正向算公允价值 + 逆向二分法反推当前股价隐含 5 年增速 + 5×5 WACC×g 热力矩阵',
  },
  {
    key: 'yield_curve_v8',
    action: { type: 'lab', id: 'yield_curve_v8' },
    title: '中美收益率曲线、倒挂与 1 年骑乘推演台',
    keywords: '收益率曲线 倒挂 2s10s 3m10y 牛陡 熊陡 骑乘 roll-down 远期利率 拔靴 美债 中债',
    desc: '6 节点自由拖拽 + 拔靴远期利率曲线 + 1 年 Carry 与骑乘排行',
  },
  {
    key: 'stress_dca_v8',
    action: { type: 'lab', id: 'stress_dca_v8' },
    title: '全天候定投复利 & 四大历史危机压力测试器',
    keywords: '全天候 定投 压力测试 2008 2020 2022 股债双杀 60/40 永久组合 杠铃 回撤 红线',
    desc: '6 大资产腿实测 4 次史诗危机极限回撤 + 5~30 年复利轨迹',
  },
  {
    key: 'fi_quant_v7',
    action: { type: 'lab', id: 'fi_quant_v7' },
    title: '固收 DV01 / 正凸性 & Grinold IR / 肥尾 CVaR 精算台',
    keywords: 'dv01 凸性 convexity 骑乘 grinold ir ic br 量化 肥尾 cvar var 黑天鹅 ltcm',
    desc: '基点价值 DV01、正凸性涨多跌少曲线、量化大数定律与肥尾倍率',
  },
  {
    key: 'options',
    action: { type: 'lab', id: 'options' },
    title: '期权多腿组合 & IV Crush 降波杀沙盘',
    keywords: '期权 bsm greeks delta gamma theta vega iv crush 降波 铁鹰 跨式 备兑',
    desc: '9 大经典策略与自由多腿拼装 + 实时升波/降波损益曲面',
  },
  {
    key: 'futures',
    action: { type: 'lab', id: 'futures' },
    title: '52 期货合约杠杆与爆仓风控算盘',
    keywords: '期货 保证金 爆仓 强平 杠杆 if ih ic im 黄金 原油 螺纹 碳酸锂 乘数',
    desc: '精准核算名义货值、真实杠杆倍数、每跳盈亏与爆仓点位',
  },
  {
    key: 'corr_kelly',
    action: { type: 'lab', id: 'corr_kelly' },
    title: '8×8 跨资产相关性热力图 · 费率复利 · 凯利算盘',
    keywords: '相关性 矩阵 费率 复利 凯利 kelly 仓位 回撤 回本 分散化',
    desc: '跨资产低相关降波验证、0.2% vs 1.5% 费率复利侵蚀与半凯利仓位',
  },
  {
    key: 'basis_parity',
    action: { type: 'lab', id: 'basis_parity' },
    title: '股指期货年化基差 & 商品内外盘比价算盘',
    keywords: '基差 贴水 升水 年化 内外盘 沪伦比 汇率 黄金 铜',
    desc: '精确测算 IC/IM 年化贴水与黄金/铜内外盘汇率理论价差',
  },
  {
    key: 'bond_erp',
    action: { type: 'lab', id: 'bond_erp' },
    title: '债券久期近似 & 股债性价比 ERP 计算器',
    keywords: 'erp 股债性价比 盈利收益率 久期 市盈率 pe 国债',
    desc: '一秒算清指数盈利收益率减 10Y 国债的股权风险溢价 ERP',
  },
];

type SearchScope = 'all' | 'academy' | 'lab' | 'sandbox' | 'items';

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  open,
  onClose,
  onSelectItem,
  onNavigateChapter,
  onNavigateLab,
  onNavigateQuant,
  onNavigatePortfolio,
  onNavigateSandbox,
  onNavigateDrill,
  onNavigateTab,
}) => {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setScope('all');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const q = query.trim().toLowerCase();

  const matchedChapters = useMemo(() => {
    if (!q) return (db.academyChapters || []).slice(0, 4);
    return (db.academyChapters || [])
      .filter(
        (ch) =>
          ch.title.toLowerCase().includes(q) ||
          ch.subtitle.toLowerCase().includes(q) ||
          ch.coreQuestion.toLowerCase().includes(q) ||
          ch.relatedCodes.some((c) => c.toLowerCase().includes(q)) ||
          ch.sections.some(
            (s) =>
              s.heading.toLowerCase().includes(q) ||
              (s.lead && s.lead.toLowerCase().includes(q)) ||
              (s.bullets && s.bullets.some((b) => b.toLowerCase().includes(q)))
          )
      )
      .slice(0, 8);
  }, [q]);

  const matchedLabs = useMemo(() => {
    if (!q) return LAB_ENGINE_INDEX.slice(0, 3);
    return LAB_ENGINE_INDEX.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.keywords.toLowerCase().includes(q) ||
        l.desc.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [q]);

  const matchedScenarios = useMemo(() => {
    if (!q) return [];
    return db.macroScenarios
      .filter(
        (sc) =>
          sc.title.toLowerCase().includes(q) ||
          sc.trigger.toLowerCase().includes(q) ||
          sc.summary.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [q]);

  const matchedItems = useMemo(() => {
    if (!q) return db.items.filter((it) => it.tags.includes('必背')).slice(0, 8);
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
      .slice(0, 18);
  }, [q]);

  if (!open) return null;

  const showChapters = (scope === 'all' || scope === 'academy') && matchedChapters.length > 0;
  const showLabs = (scope === 'all' || scope === 'lab') && matchedLabs.length > 0;
  const showScenarios = (scope === 'all' || scope === 'sandbox') && matchedScenarios.length > 0;
  const showItems = (scope === 'all' || scope === 'items') && matchedItems.length > 0;
  const hasAny = showChapters || showLabs || showScenarios || showItems;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[7vh] sm:pt-[10vh] px-3 sm:px-4">
      <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0D1321] shadow-2xl">
        {/* 搜索输入栏 */}
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3.5">
          <Search className="w-5 h-5 text-blue-500 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`全站聚合秒搜：${db.academyChapters?.length || 40}篇学院 / 量化源码回测 / 9大引擎 / ${db.meta.totalItems}条百科（如 Python、协整、HRP、DCF、QRA）...`}
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 分区快速过滤胶囊 */}
        <div className="flex overflow-x-auto no-scrollbar items-center gap-1.5 px-4 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#090E1A]">
          {(
            [
              ['all', '全站聚合'],
              ['academy', `深度学院 (${matchedChapters.length})`],
              ['lab', `精算引擎 (${matchedLabs.length})`],
              ['sandbox', `宏观情景 (${matchedScenarios.length})`],
              ['items', `数据百科 (${matchedItems.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setScope(id)}
              className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                scope === id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="max-h-[62vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          {!hasAny && (
            <div className="py-12 text-center text-sm text-slate-500">
              未找到匹配“{query}”的内容，试试更短的代码或关键词（如 `DCF`、`VIX`、`欧洲美元`、`DV01`）
            </div>
          )}

          {/* 1. 深度学院 32 篇专著命中 */}
          {showChapters && (
            <div>
              <div className="px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 bg-purple-500/5 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                深度学院专著（点击直达沉浸正文）
              </div>
              {matchedChapters.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => {
                    onNavigateChapter(ch.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-purple-500/[0.07] transition-colors group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded px-1.5 py-0.2 font-mono text-[10px] font-bold text-white shrink-0"
                        style={{ backgroundColor: ch.volumeColor }}
                      >
                        {ch.volumeCode}·{String(ch.chapterNum).padStart(2, '0')}
                      </span>
                      <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                        {ch.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {ch.coreQuestion}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-purple-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* 2. 实战引擎、危机穿越与作战日历命中 */}
          {showLabs && (
            <div>
              <div className="px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5" />
                交互实战沙盘与精算引擎（点击立即演练）
              </div>
              {matchedLabs.map((lab) => (
                <button
                  key={lab.key}
                  onClick={() => {
                    if (lab.action.type === 'lab') onNavigateLab(lab.action.id);
                    else if (lab.action.type === 'quant') onNavigateQuant(lab.action.sub);
                    else if (lab.action.type === 'portfolio') onNavigatePortfolio(lab.action.sub);
                    else if (lab.action.type === 'sandbox') onNavigateSandbox(lab.action.sub);
                    else if (lab.action.type === 'tab') onNavigateTab(lab.action.tab);
                    else onNavigateDrill(lab.action.mode);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-emerald-500/[0.07] transition-colors group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {lab.title}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {lab.desc}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* 3. 宏观推演情景命中 */}
          {showScenarios && (
            <div>
              <div className="px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-500/5 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                跨资产宏观冲击推演情景
              </div>
              {matchedScenarios.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => {
                    onNavigateTab('sandbox');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-amber-500/[0.07] transition-colors group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {sc.title}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {sc.summary}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-amber-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* 4. 701 条全市场数据百科命中 */}
          {showItems && (
            <div>
              <div className="px-4 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-500/5 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                {q ? `全市场数据百科命中 (${matchedItems.length})` : '高频必背核心数据条目（点击滑出详情抽屉）'}
              </div>
              {matchedItems.map((it) => (
                <button
                  key={it.uid}
                  onClick={() => {
                    onSelectItem(it);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-blue-500/[0.07] transition-colors group"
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
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      [{it.moduleName} · {it.category}] {it.summary}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 px-4 py-2 text-[11px] text-slate-400 bg-slate-50 dark:bg-[#090E1A]">
          <span>聚合覆盖 {db.academyChapters?.length || 40} 篇专著 · 量化交易与Python工程 · 9 大引擎 · {db.meta.totalItems} 条数据</span>
          <span>ESC 关闭</span>
        </div>
      </div>
    </div>
  );
};
