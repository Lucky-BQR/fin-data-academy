import React, { useState, useMemo } from 'react';
import {
  Activity,
  FileText,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  BookOpen,
  ArrowUpRight,
  Save,
} from 'lucide-react';
import type { ReviewLogEntry } from '../types';

type Sign = '+' | '-';

interface CashFlowArchetype {
  key: string;
  ocf: Sign;
  icf: Sign;
  fcf: Sign;
  nickname: string;
  level: '顶级白马' | '成长观察' | '中性稳态' | '警惕核查' | '头号高危';
  badgeClass: string;
  story: string;
  typicalExamples: string;
  checklist: string[];
}

const CF_ARCHETYPES: Record<string, CashFlowArchetype> = {
  '+--': {
    key: '+--',
    ocf: '+',
    icf: '-',
    fcf: '-',
    nickname: '① 超级印钞奶牛型（全市场最顶级！）',
    level: '顶级白马',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40',
    story:
      '主业源源不断赚回海量真现金(+)，不仅完全够自己投资扩产与维持升级(-)，剩下的还能大方给股东分红、注销回购股票并还清银行债务(-)！这是成熟核心资产的终极黄金指纹。',
    typicalExamples: '贵州茅台、中国神华、苹果成熟期、微软、长江电力',
    checklist: [
      '核查「净现比 = OCF / 净利润」过去 3~5 年是否稳定 ≥ 0.9；',
      '核查「真实分红覆盖率 = (OCF − Capex) / 年度现金分红」是否 > 1.2；',
      '用量化实验室逆向 DCF 检验当前估值是否已被过度追捧透支。',
    ],
  },
  '+-+': {
    key: '+-+',
    ocf: '+',
    icf: '-',
    fcf: '+',
    nickname: '② 蛮牛高速扩张型（成长股爆发黄金期）',
    level: '成长观察',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/40',
    story:
      '主业已经跑通并能自我造血赚钱(+)，但行业正处渗透率 10%→30% 爆发风口，公司觉得光靠自己赚的不够快，于是继续发债/定增融资(+)并重金扩产建厂抢地盘(-)！',
    typicalExamples: '成长期宁德时代、快速扩产期的科技制造与出海龙头',
    checklist: [
      '紧盯新扩产能在 1~2 年后是否带来更高毛利与营收，警惕全行业盲目扩产引发产能过剩；',
      '核查筹资来源是低息贷款/优质增发，还是高息短债滚雪球；',
      '防止在建工程常年卡在 95% 不转固逃避折旧。',
    ],
  },
  '++-': {
    key: '++-',
    ocf: '+',
    icf: '+',
    fcf: '-',
    nickname: '③ 成熟收官 / 瘦身还债型',
    level: '中性稳态',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40',
    story:
      '主业仍在赚钱(+)，同时公司停止了大规模扩产、甚至赎回理财或变卖非核心资产回笼现金(+)，把钱拿来集中偿还历史债务或大比例派发股息(-)。',
    typicalExamples: '步入成熟收缩期的传统周期/地产/老牌消费龙头',
    checklist: [
      '查清投资现金流为正是“理财到期赎回”还是“被迫变卖核心赚钱子公司”；',
      '确认主业营收与扣非净利是否正在缓慢萎缩，防赚股息亏本金。',
    ],
  },
  '+++': {
    key: '+++',
    ocf: '+',
    icf: '+',
    fcf: '+',
    nickname: '④ 疯狂囤钱憋大招 / 异常妖股型',
    level: '警惕核查',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/40',
    story:
      '主业赚钱(+)、还在卖资产/赎回理财(+)、同时还在外面疯狂借钱或定增(+)——三路资金同时往账上涌！必须立刻查明老板囤这么多钱究竟要干嘛。',
    typicalExamples: '酝酿巨额跨界并购的公司、或暗藏“存贷双高”假现金雷区',
    checklist: [
      '第一优先排查【存贷双高】：查货币资金利息收入率是否低于 1%、受限资金比例是否异常；',
      '若是准备发起大型并购，严格审视标的质量与商誉占净资产是否会暴涨超 30%。',
    ],
  },
  '--+': {
    key: '--+',
    ocf: '-',
    icf: '-',
    fcf: '+',
    nickname: '⑤ 初创烧钱赌命型（风投 / 未盈利 Biotech）',
    level: '警惕核查',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40',
    story:
      '主业尚未跨过盈亏平衡点还在失血(-)，同时必须持续砸巨额研发与建厂(-)，完全依靠一级/二级市场不断融资输血(+)维持运转！高赔率伴随高归零风险。',
    typicalExamples: '早期未盈利创新药 Biotech、前沿硬科技/AI 早期烧钱赛道',
    checklist: [
      '必算「现金跑道 = 账面自由现金 / 单季净烧钱速度」——低于 18 个月极易折价增发抽血；',
      '小白尽量控制在极小探索仓位，严禁当成稳健白马重仓。',
    ],
  },
  '-++': {
    key: '-++',
    ocf: '-',
    icf: '+',
    fcf: '+',
    nickname: '⑥ 卖血借债濒死型（头号高危雷！）',
    level: '头号高危',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/40',
    story:
      '主业持续亏现金失血(-)，不得不一边变卖厂房/股权家产(+)、一边四处高息借债发债(+)才勉强不倒闭！这是绝大多数 ST 股与债务违约暴雷前的标准绝症画像。',
    typicalExamples: '陷入主业崩溃与债务泥潭的 ST 股、高负债暴雷地产/伪科技题材股',
    checklist: [
      '强烈建议直接一票否决拉黑回避！',
      '绝不要因为股价已经跌了 70% 或某天发了“跨界转型利好”就伸手接飞刀！',
    ],
  },
  '-+-': {
    key: '-+-',
    ocf: '-',
    icf: '+',
    fcf: '-',
    nickname: '⑦ 断臂求生清盘型',
    level: '头号高危',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/40',
    story:
      '主业亏钱(-)，外界银行和市场已经不肯再借新钱给它、反而逼它还旧债(-)，只能靠不断变卖核心厂房与股权(+)硬扛偿债。',
    typicalExamples: '融资通道关闭、正在被动收缩求生的困境重资产企业',
    checklist: [
      '检查短期有息负债是否已大于账面不受限现金（随时面临实质性违约）；',
      '非专业困境反转秃鹫基金，普通投资者一律远离。',
    ],
  },
  '---': {
    key: '---',
    ocf: '-',
    icf: '-',
    fcf: '-',
    nickname: '⑧ 坐吃山空烧老本型',
    level: '警惕核查',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/40',
    story:
      '主业亏现金(-)、还在花钱投资(-)、同时还在还债或分红(-)——三个水龙头全在往外漏水，全靠过去存下的老本现金硬撑！',
    typicalExamples: '周期行业寒冬底部的短暂逆势扩产期，或已步入衰退却未停下无效支出的老企业',
    checklist: [
      '核查账面净现金还能支撑几个季度，区分“周期龙头底部逆势抄底扩产”与“主业永久性衰退失血”。',
    ],
  },
};

const MOAT_OPTIONS = [
  '网络效应 (用户越多越强)',
  '高转换成本 (客户换不起)',
  '品牌溢价 / 专利牌照',
  '资源 / 规模绝对成本优势',
  '有效规模 (区域/细分垄断)',
  '暂无明显护城河 (需警惕！)',
];

const STAGE_OPTIONS = [
  '0~10% 导入概念期 (高波动)',
  '10~30% 爆发双击甜蜜期 (优选)',
  '30~70% 龙头定型成长期',
  '>70% 存量成熟/红利收息期',
];

interface FundamentalToolkitProps {
  onNavigateChapter: (chapterId: string) => void;
  onSaveMemoToReview: (entry: Omit<ReviewLogEntry, 'id' | 'createdAt'>) => void;
}

export const FundamentalToolkit: React.FC<FundamentalToolkitProps> = ({
  onNavigateChapter,
  onSaveMemoToReview,
}) => {
  // 工具 A：现金流 8 象限诊断器状态
  const [ocf, setOcf] = useState<Sign>('+');
  const [icf, setIcf] = useState<Sign>('-');
  const [fcf, setFcf] = useState<Sign>('-');

  const activeArchetype = CF_ARCHETYPES[`${ocf}${icf}${fcf}`];

  // 工具 B：买方 1 页投研备忘录生成器状态
  const [companyName, setCompanyName] = useState('');
  const [industryStage, setIndustryStage] = useState(STAGE_OPTIONS[1]);
  const [selectedMoats, setSelectedMoats] = useState<string[]>([MOAT_OPTIONS[2]]);
  const [bizSummary, setBizSummary] = useState('');
  const [coreThesis, setCoreThesis] = useState('');
  const [bearCase, setBearCase] = useState('-15%（净现金与高股息兜底）');
  const [baseCase, setBaseCase] = useState('+45%（业绩稳增+估值修复）');
  const [bullCase, setBullCase] = useState('+85%（戴维斯双击）');
  const [falsifyRules, setFalsifyRules] = useState('');
  const [copiedMemo, setCopiedMemo] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const toggleMoat = (m: string) => {
    setSelectedMoats((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const memoMarkdown = useMemo(() => {
    const title = companyName.trim() || '待研究目标公司';
    return [
      `# 买方 1 页投研备忘录 · ${title}`,
      `> 生成于 FinData Terminal v17.0 | 日期：${new Date().toISOString().slice(0, 10)}`,
      '',
      `## 1. 行业周期与现金流画像`,
      `- **行业所处阶段**：${industryStage}`,
      `- **现金流 8 象限定性**：\`经营(${ocf}) / 投资(${icf}) / 筹资(${fcf})\` → **${activeArchetype.nickname}**`,
      `- **已核验护城河**：${selectedMoats.length ? selectedMoats.join('、') : '未勾选'}`,
      '',
      `## 2. 商业模式与核心预期差（市场错在哪？）`,
      `- **生意本质**：${bizSummary.trim() || '（请补充卖给谁、是否复购、轻重资产及上下游话语权）'}`,
      `- **核心逻辑**：${coreThesis.trim() || '（请用 3 句话写清未来 3 年量×价×利×估值增长驱动）'}`,
      '',
      `## 3. 三情景非对称赔率表（要求上行/下行 ≥ 2.5:1）`,
      `- **悲观情景（安全垫）**：${bearCase}`,
      `- **基准情景（合理回报）**：${baseCase}`,
      `- **乐观情景（双击弹性）**：${bullCase}`,
      '',
      `## 4. 事前写死的 3 条证伪卖出红线`,
      falsifyRules.trim() || '1. 若核心产品毛利率连续 2 季大幅下滑且市占率流失；\n2. 若合同负债/经营现金流恶化导致净现比跌破 0.7；\n3. 若管理层出现盲目跨界高溢价并购或大股东高位异常减持。',
    ].join('\n');
  }, [
    companyName,
    industryStage,
    ocf,
    icf,
    fcf,
    activeArchetype.nickname,
    selectedMoats,
    bizSummary,
    coreThesis,
    bearCase,
    baseCase,
    bullCase,
    falsifyRules,
  ]);

  const handleCopyMemo = async () => {
    try {
      await navigator.clipboard.writeText(memoMarkdown);
      setCopiedMemo(true);
      setTimeout(() => setCopiedMemo(false), 1800);
    } catch {
      // 忽略剪贴板受限
    }
  };

  const handleArchiveMemo = () => {
    const title = companyName.trim() || '未命名公司';
    const sig = activeArchetype.level === '头号高危' ? 'red' : activeArchetype.level === '顶级白马' ? 'green' : 'neutral';
    onSaveMemoToReview({
      periodLabel: `公司投研备忘录 · ${title}`,
      cycleType: '事件专题复盘',
      macroRegime: `${industryStage} · 现金流(${ocf}/${icf}/${fcf})`,
      radarSignals: {
        credit: sig,
        curve: 'neutral',
        commodity: 'neutral',
        breadth: sig,
        sentiment: 'neutral',
      },
      waterValveNote: `护城河：${selectedMoats.join(' / ')} | 三情景赔率：悲观${bearCase} · 基准${baseCase} · 乐观${bullCase}`,
      coreThesis: `【商业模式】${bizSummary.trim() || '待补充'}\n【核心预期差】${coreThesis.trim() || '待补充'}`,
      falsifiableKpis:
        falsifyRules.trim() ||
        '若核心产品毛利率连续 2 季下滑或连续 2 季净现比 < 0.7，立即启动证伪复核退出',
      biasChecked: ['本期严格按清单执行(无显著情绪偏差)'],
      actionPlan: `持续按季度追踪 ${title} 财报 MD&A、现金流 8 象限变化与事前写死的 3 条证伪红线`,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2600);
  };

  return (
    <div className="space-y-5">
      {/* 顶部小白快速引导条 */}
      <div className="rounded-2xl border border-pink-500/25 bg-gradient-to-r from-pink-500/[0.08] via-purple-500/[0.05] to-transparent p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-600 dark:text-pink-400">
            <Sparkles className="w-3.5 h-3.5" />
            卷十二 · 买方基本面投研实战工具箱（专为零基础到进阶实操打造）
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            左边 3 秒用现金流量表三个正负号给任意公司定性；右边填完买方标准「1 页纸投研备忘录」即可一键归档到历史复盘库或导出 Markdown！
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 shrink-0">
          {(
            [
              ['ch45', 'Ch45 资产/利润表'],
              ['ch46', 'Ch46 现金流/年报'],
              ['ch47', 'Ch47 行研7步法'],
              ['ch48', 'Ch48 公司护城河'],
            ] as const
          ).map(([cid, label]) => (
            <button
              key={cid}
              onClick={() => onNavigateChapter(cid)}
              className="inline-flex items-center gap-1 rounded-lg border border-pink-500/30 bg-white/80 dark:bg-[#0D1321] hover:border-pink-500 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition"
            >
              <BookOpen className="w-3 h-3 text-pink-500" />
              {label}
              <ArrowUpRight className="w-3 h-3 opacity-60" />
            </button>
          ))}
        </div>
      </div>

      {/* ==================== 工具 A：现金流量表 8 象限一键秒诊器 ==================== */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-500" />
              工具 1 · 现金流量表「8 象限企业画像」3 秒诊断器
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              打开任意行情软件的财务摘要，依次点选该公司连续 2~3 年的三大现金流正负号：
            </p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${activeArchetype.badgeClass}`}>
            {activeArchetype.level} · ({ocf} / {icf} / {fcf})
          </span>
        </div>

        {/* 三个大按钮选择器 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                title: '① 经营活动现金流 (OCF)',
                sub: '主业干正事真赚回来的现金',
                val: ocf,
                set: setOcf,
                posHint: '+ 造血赚钱',
                negHint: '- 主业失血',
              },
              {
                title: '② 投资活动现金流 (ICF)',
                sub: '建新厂买设备(-) vs 卖资产/赎理财(+)',
                val: icf,
                set: setIcf,
                posHint: '+ 收缩/卖产回笼',
                negHint: '- 扩产/对外投资',
              },
              {
                title: '③ 筹资活动现金流 (FCF)',
                sub: '借债/定增拿钱(+) vs 还债/分红回购(-)',
                val: fcf,
                set: setFcf,
                posHint: '+ 借钱/融资输血',
                negHint: '- 还债/分红回购',
              },
            ] as const
          ).map((ctrl) => (
            <div
              key={ctrl.title}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3 space-y-2"
            >
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{ctrl.title}</div>
                <div className="text-[10.5px] text-slate-500">{ctrl.sub}</div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => ctrl.set('+')}
                  className={`rounded-lg border py-1.5 px-2 text-xs font-bold transition ${
                    ctrl.val === '+'
                      ? 'border-emerald-500 bg-emerald-500 text-white shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-500/50'
                  }`}
                >
                  {ctrl.posHint}
                </button>
                <button
                  type="button"
                  onClick={() => ctrl.set('-')}
                  className={`rounded-lg border py-1.5 px-2 text-xs font-bold transition ${
                    ctrl.val === '-'
                      ? 'border-blue-500 bg-blue-600 text-white shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500/50'
                  }`}
                >
                  {ctrl.negHint}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* 诊断结果卡 */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#080D18] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              诊断画像：{activeArchetype.nickname}
            </h3>
            <span className="text-[11px] text-slate-500 font-mono">
              常见样本：{activeArchetype.typicalExamples}
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed">
            {activeArchetype.story}
          </p>
          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-1">
            <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              {activeArchetype.level === '头号高危' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              )}
              机构研究员下一步必核动作：
            </div>
            {activeArchetype.checklist.map((item) => (
              <div key={item} className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-pink-500 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 工具 B：买方标准 1 页纸投研备忘录 (Investment Memo) ==================== */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-pink-500" />
              工具 2 · 买方标准「1 页纸公司投研备忘录 (Investment Memo)」生成器
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              每次准备重仓一家公司前，逼自己填完这 6 栏再下单——写不出来说明还没看懂！
            </p>
          </div>
          {savedToast && (
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-500">
              已同步归档至「个人周期复盘档案库」！
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 左侧填写表单 */}
          <div className="lg:col-span-7 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-500 block mb-1">1. 目标公司名称 / 代码</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="例：中国神华 (601088) / 招商银行"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-pink-500"
                />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">2. 行业渗透率生命周期定位</label>
                <select
                  value={industryStage}
                  onChange={(e) => setIndustryStage(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-2.5 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-pink-500"
                >
                  {STAGE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-slate-500 block mb-1.5">
                3. 护城河验真勾选（须有连续 5 年高 ROIC 财务支撑）：
              </label>
              <div className="flex flex-wrap gap-1.5">
                {MOAT_OPTIONS.map((m) => {
                  const active = selectedMoats.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleMoat(m)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-pink-500 bg-pink-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-pink-500/50'
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-slate-500 block mb-1">
                4. 商业模式一句话（卖给谁？是否高频复购/耗材？先收钱还是先垫钱？）
              </label>
              <input
                type="text"
                value={bizSummary}
                onChange={(e) => setBizSummary(e.target.value)}
                placeholder="例：煤电运一体化垄断，80%长协煤稳现金流，低维持性Capex，FCF充裕覆蓋70%高分红"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="text-slate-500 block mb-1">
                5. 核心投资逻辑与预期差（未来 3 年靠量/价/利/估值哪条赚钱？市场现在错在哪？）
              </label>
              <textarea
                rows={2}
                value={coreThesis}
                onChange={(e) => setCoreThesis(e.target.value)}
                placeholder="用 2~3 句话写清为什么当下赔率划算..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070B14] p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-pink-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-rose-500 font-semibold block mb-1">悲观情景 (下行底)</label>
                <input
                  type="text"
                  value={bearCase}
                  onChange={(e) => setBearCase(e.target.value)}
                  className="w-full rounded-lg border border-rose-500/30 bg-rose-500/[0.04] px-2.5 py-1.5 text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-sky-500 font-semibold block mb-1">基准情景 (合理赚)</label>
                <input
                  type="text"
                  value={baseCase}
                  onChange={(e) => setBaseCase(e.target.value)}
                  className="w-full rounded-lg border border-sky-500/30 bg-sky-500/[0.04] px-2.5 py-1.5 text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-emerald-500 font-semibold block mb-1">乐观情景 (双击弹)</label>
                <input
                  type="text"
                  value={bullCase}
                  onChange={(e) => setBullCase(e.target.value)}
                  className="w-full rounded-lg border border-emerald-500/30 bg-emerald-500/[0.04] px-2.5 py-1.5 text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-amber-600 dark:text-amber-400 font-semibold block mb-1">
                6. 事前写死的 3 条客观证伪卖出红线（触发即无条件退出，拒绝幻想！）
              </label>
              <textarea
                rows={2}
                value={falsifyRules}
                onChange={(e) => setFalsifyRules(e.target.value)}
                placeholder="例：1. 市场一批价跌破出厂价+15%；2. 合同负债连续两季负增长；3. 管理层宣布高溢价跨界并购..."
                className="w-full rounded-lg border border-amber-500/35 bg-amber-500/[0.04] p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleArchiveMemo}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:brightness-110 py-2.5 px-4 text-xs font-bold text-white shadow transition"
              >
                <Save className="w-3.5 h-3.5" />
                一键存入「周期复盘档案库」(3个月后回看验证)
              </button>
              <button
                type="button"
                onClick={handleCopyMemo}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] hover:border-pink-500 py-2.5 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 transition"
              >
                {copiedMemo ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    已复制 Markdown
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    复制 Markdown 报告
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 右侧实时 Markdown 投研备忘录预览 */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#070B14] flex flex-col overflow-hidden">
            <div className="px-3.5 py-2 border-b border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
              <span>Investment Memo 实时预览 (.md)</span>
              <span className="text-pink-400">买方 1 页标准</span>
            </div>
            <pre className="p-3.5 flex-1 overflow-x-auto text-[11px] leading-relaxed font-mono text-slate-200 whitespace-pre-wrap break-words">
              {memoMarkdown}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
};
