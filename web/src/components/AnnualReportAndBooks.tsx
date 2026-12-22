import React, { useState } from 'react';
import {
  FileSearch,
  Library,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ClipboardCheck,
  ArrowUpRight,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import type { LabTab } from '../pages/QuantLab';

type AuditMark = 'unmarked' | 'pass' | 'warn' | 'fail';

interface AnnualCheckItem {
  id: string;
  dim: string;
  question: string;
  howToVerify: string;
  redFlag: string;
}

const ANNUAL_REPORT_15_CHECKS: AnnualCheckItem[] = [
  // 一、商业模式与真伪护城河 (3问)
  {
    id: 'ar01',
    dim: '一、护城河与管理层诚信',
    question: '1. 过去 5 年毛利率与营业利润率是否高度稳定，是否具备提价抗通胀能力？',
    howToVerify: '查年报“主要会计数据和财务指标”连续 5 年毛利率曲线与同行龙二对比',
    redFlag: '营收狂飙但毛利率一路滑坡，说明深陷同质化内卷价格战！',
  },
  {
    id: 'ar02',
    dim: '一、护城河与管理层诚信',
    question: '2. 翻出 3 年前旧年报 MD&A：当年管理层画的战略目标与产能规划，今年兑现了几成？',
    howToVerify: '对比 3 年前与最新年报“管理层讨论与分析 / 经营计划”对照核验',
    redFlag: '年年换新热门概念口号、旧承诺闭口不提的管理层直接拉黑！',
  },
  {
    id: 'ar03',
    dim: '一、护城河与管理层诚信',
    question: '3. 前五大客户与前五大供应商占比是否健康，是否存在“大客户依赖或隐蔽关联方”？',
    howToVerify: '查年报“营业收入分行业/客户集中度”与附注“关联方及关联交易”',
    redFlag: '单一客户占比超 50% 或神秘新客户暴增贡献绝大部分利润增量',
  },
  // 二、利润质量与现金流真相 (3问)
  {
    id: 'ar04',
    dim: '二、利润含金量与现金流',
    question: '4. 过去 3~5 年累计【经营现金流净额 ÷ 归母净利润 (净现比)】是否持续 ≥ 0.8~1.0？',
    howToVerify: '利润表归母净利润 vs 现金流量表经营活动现金流净额',
    redFlag: '常年账面利润丰厚但经营现金流为负，典型的“纸面富贵”！',
  },
  {
    id: 'ar05',
    dim: '二、利润含金量与现金流',
    question: '5. 扣除资本开支 (CapEx) 后的真【自由现金流 FCF】是否为正且能轻松覆盖现金分红？',
    howToVerify: 'FCF = 经营现金流净额 - 购建固定/无形资产支付的现金',
    redFlag: '必须不停花掉超过 100% 利润去买新设备才能维持市占率（资本开支黑洞）',
  },
  {
    id: 'ar06',
    dim: '二、利润含金量与现金流',
    question: '6. 应收账款与存货增速是否与营收同步？有没有突然大幅拉长账期向渠道压货？',
    howToVerify: '查应收账款周转天数、存货周转天数及附注“账龄 1 年以上应收比例”',
    redFlag: '应收增速连续两倍于营收增速，往往是提前确认收入透支未来！',
  },
  // 三、资产负债表深度排雷 (3问)
  {
    id: 'ar07',
    dim: '三、资产负债表排雷照妖镜',
    question: '7. 是否存在致命【存贷双高】？货币资金利息收入收益率是否匹配银行真实活期/定期利率？',
    howToVerify: '查“货币资金(剔除受限资金)”vs“有息负债”，算【利息收入 ÷ 平均货币资金】',
    redFlag: '账面躺着上百亿现金却大借高息短债、利息收益率极低（高度疑似虚构存款或大股东占用！）',
  },
  {
    id: 'ar08',
    dim: '三、资产负债表排雷照妖镜',
    question: '8. 【商誉 ÷ 归母净资产】是否严控在 30% 以下？在建工程与研发资本化比例是否异常？',
    howToVerify: '查资产负债表商誉、开发支出及附注“商誉减值测试与业绩对赌期”',
    redFlag: '商誉占净资产 >30% 且对赌到期，或把大量常规研发费用资本化虚增利润！',
  },
  {
    id: 'ar09',
    dim: '三、资产负债表排雷照妖镜',
    question: '9. 控股股东股权质押比例是否安全？审计报告是否为“标准无保留意见”且未频繁更换审计所？',
    howToVerify: '查股东持股质押明细、重要承诺及审计报告意见段',
    redFlag: '实控人质押率 >70% 或年报前突然临阵更换小会计师事务所！',
  },
  // 四、资本配置与股东回报 (3问)
  {
    id: 'ar10',
    dim: '四、资本配置与股东回报',
    question: '10. 过去 5 年投入资本回报率【ROIC】是否持续高于加权资本成本【WACC】？',
    howToVerify: '算 NOPAT ÷ (有息负债 + 股东权益 - 冗余现金)，对照 WACC',
    redFlag: 'ROIC < WACC 的盲目扩张，规模越大反而越毁灭股东内在价值！',
  },
  {
    id: 'ar11',
    dim: '四、资本配置与股东回报',
    question: '11. 过去 3~5 年总稀释股本是在减少（真注销回购）还是膨胀（定增 + 巨额 SBC 伪回购）？',
    howToVerify: '查股本变动表及美/港股财报 SBC 股权激励占营收与回购比值',
    redFlag: '高呼百亿回购但每年发给高管的 SBC 远超回购额，总股本越回越多！',
  },
  {
    id: 'ar12',
    dim: '四、资本配置与股东回报',
    question: '12. 上市以来【累计现金分红 + 注销回购】是否大于【累计 IPO + 定增 + 配股融资总额】？',
    howToVerify: '查巨潮/理杏仁累计募资与累计分红比，分清“股东印钞机”还是“抽血机”',
    redFlag: '上市十年只圈钱不回馈、每隔两年就搞高位定增或低价配股！',
  },
  // 五、逆向预期差与事前验尸 (3问)
  {
    id: 'ar13',
    dim: '五、逆向预期差与反情绪防线',
    question: '13. 用本站「逆向 DCF」反推当前股价隐含的 5 年营收增速，它在商业常识上是悲观还是过度透支？',
    howToVerify: '点击下方按钮直达「逆向 DCF」代入真实股价求解 g_implied',
    redFlag: '现价隐含 5 年后营收要超过全行业总天花板，毫无容错安全边际！',
  },
  {
    id: 'ar14',
    dim: '五、逆向预期差与反情绪防线',
    question: '14. 我是否已锁定 2 个领先财报的【行业高频可证伪 KPI】用于未来每季度跟踪校验？',
    howToVerify: '对照本站第 13 表「18 行业高频 KPI 库」（如批价/月营收/铁水/BD首付款）',
    redFlag: '只有宏大叙事故事，没有 2 个季度内能证伪对错的硬数据锚！',
  },
  {
    id: 'ar15',
    dim: '五、逆向预期差与反情绪防线',
    question: '15. 【事前验尸】：假设 2 年后这笔研究腰斩惨败，最可能致命的 2 个灰犀牛风险是什么？',
    howToVerify: '强迫自己写下空头最强反驳论点（技术替代/政策集采/周期见顶/杠杆断裂）',
    redFlag: '完全想不出任何下跌理由——说明你已经陷入严重的确认偏误茧房！',
  },
];

interface ClassicBook {
  id: string;
  shelf: string;
  shelfColor: string;
  title: string;
  author: string;
  coreTakeaway: string;
  linkedChapterId: string;
  linkedChapterLabel: string;
}

const CROSS_DISCIPLINE_BOOKS: ClassicBook[] = [
  // 1. 宏观货币与债务周期 (4本)
  {
    id: 'bk01',
    shelf: '宏观货币与债务大周期',
    shelfColor: '#3B82F6',
    title: '《原则：应对变化中的世界秩序》',
    author: '瑞·达利欧',
    coreTakeaway: '500 年荷/英/美帝国与储备货币兴衰大周期：看懂债务、内部撕裂与外部博弈如何共振',
    linkedChapterId: 'ch14',
    linkedChapterLabel: '联动第14篇 · 大国金融兴衰史',
  },
  {
    id: 'bk02',
    shelf: '宏观货币与债务大周期',
    shelfColor: '#3B82F6',
    title: '《债务危机》',
    author: '瑞·达利欧',
    coreTakeaway: '解剖 48 次历史债务危机的经典模板：区分通缩式去杠杆、通胀式去杠杆与“和谐去杠杆”',
    linkedChapterId: 'ch12',
    linkedChapterLabel: '联动第12篇 · 主权化债与财政主导',
  },
  {
    id: 'bk03',
    shelf: '宏观货币与债务大周期',
    shelfColor: '#3B82F6',
    title: '《大衰退：宏观经济学的圣杯》',
    author: '辜朝明',
    coreTakeaway: '提出“资产负债表衰退”理论：解释日本泡沫破裂后零利率为何仍通缩，私人还债期唯有财政顶上',
    linkedChapterId: 'ch10',
    linkedChapterLabel: '联动第10篇 · 现代货币与推绳子效应',
  },
  {
    id: 'bk04',
    shelf: '宏观货币与债务大周期',
    shelfColor: '#3B82F6',
    title: '《新伦巴第街》(The New Lombard Street)',
    author: '佩里·梅尔林',
    coreTakeaway: '现代货币地下管道圣经：揭示美联储如何从“最后贷款人”演化为影子银行与回购市场的“最后做市商”',
    linkedChapterId: 'ch29',
    linkedChapterLabel: '联动第29篇 · 美元与人民币地下管道',
  },
  // 2. 价值投资、商业护城河与预期差 (4本)
  {
    id: 'bk05',
    shelf: '商业护城河与预期差估值',
    shelfColor: '#10B981',
    title: '《预期投资》(Expectations Investing)',
    author: '迈克尔·莫布森',
    coreTakeaway: '机构估值范式革命：教你怎么用“逆向 DCF”直接从股价反推市场隐含预期，专抓高赔率预期差！',
    linkedChapterId: 'ch15',
    linkedChapterLabel: '联动第15篇 · DCF三张表估值建模',
  },
  {
    id: 'bk06',
    shelf: '商业护城河与预期差估值',
    shelfColor: '#10B981',
    title: '《聪明的投资者》',
    author: '本杰明·格雷厄姆',
    coreTakeaway: '百年价值基石三大真理：股票是企业所有权、“市场先生”的躁郁情绪、以及永不过时的安全边际',
    linkedChapterId: 'ch32',
    linkedChapterLabel: '联动第32篇 · 百年大师坐标系',
  },
  {
    id: 'bk07',
    shelf: '商业护城河与预期差估值',
    shelfColor: '#10B981',
    title: '《股市真规则》',
    author: '帕特·多尔西',
    coreTakeaway: '晨星护城河评估实战手册：逐行业拆解无形资产、转换成本、网络效应与成本优势的财务验证',
    linkedChapterId: 'ch17',
    linkedChapterLabel: '联动第17篇 · 微观经济学与护城河',
  },
  {
    id: 'bk08',
    shelf: '商业护城河与预期差估值',
    shelfColor: '#10B981',
    title: '《怎样选择成长股》',
    author: '菲利普·费雪',
    coreTakeaway: '巴菲特“15%费雪基因”来源：系统传授“闲聊调研法 (Scuttlebutt)”验证企业竞争优势与研发转化',
    linkedChapterId: 'ch20',
    linkedChapterLabel: '联动第20篇 · 公司金融与资本配置',
  },
  // 3. 技术革命、人口大周期与地缘能源史 (4本)
  {
    id: 'bk09',
    shelf: '跨学科第一因：技术 · 人口 · 地缘',
    shelfColor: '#8B5CF6',
    title: '《技术革命与金融资本》',
    author: '卡洛塔·佩雷斯',
    coreTakeaway: '看穿 AI 浪潮必读神作：250 年 5 次技术革命皆遵循“导入狂热泡沫 → 崩盘洗牌 → 黄金应用展开”铁律',
    linkedChapterId: 'ch12',
    linkedChapterLabel: '联动第12篇 · 康波与四周期嵌套',
  },
  {
    id: 'bk10',
    shelf: '跨学科第一因：技术 · 人口 · 地缘',
    shelfColor: '#8B5CF6',
    title: '《人口大逆转》(The Great Demographic Reversal)',
    author: '查尔斯·古德哈特',
    coreTakeaway: '前英国央行委员预言：全球老龄化叠加逆全球化将终结 30 年低通胀红利，重塑劳动力定价与利率中枢',
    linkedChapterId: 'ch11',
    linkedChapterLabel: '联动第11篇 · 国际收支与再平衡',
  },
  {
    id: 'bk11',
    shelf: '跨学科第一因：技术 · 人口 · 地缘',
    shelfColor: '#8B5CF6',
    title: '《芯片战争》(Chip War)',
    author: '克里斯·米勒',
    coreTakeaway: '从硅谷到台积电、ASML 与全球半导体博弈全史：读懂现代科技供应链卡脖子咽喉与资本密集规律',
    linkedChapterId: 'ch08',
    linkedChapterLabel: '联动第08篇 · 实体供应链与主权暗线',
  },
  {
    id: 'bk12',
    shelf: '跨学科第一因：技术 · 人口 · 地缘',
    shelfColor: '#8B5CF6',
    title: '《石油大博弈 / 新版图》',
    author: '丹尼尔·耶金',
    coreTakeaway: '能源史普利策奖皇冠：彻底看懂石油美元、页岩油革命、中东海上咽喉与新能源电网转型的地缘密码',
    linkedChapterId: 'ch30',
    linkedChapterLabel: '联动第30篇 · 全球大宗季节与博弈',
  },
  // 4. 金融史、周期钟摆与反身性 (4本)
  {
    id: 'bk13',
    shelf: '金融危机史、周期与反身性',
    shelfColor: '#EF4444',
    title: '《金融炼金术》',
    author: '乔治·索罗斯',
    coreTakeaway: '反身性理论原典：股价预期如何反过来改变企业融资与基本面，亲历顶级宏观对冲基金的实时思考日记',
    linkedChapterId: 'ch23',
    linkedChapterLabel: '联动第23篇 · 反身性七阶段剖析',
  },
  {
    id: 'bk14',
    shelf: '金融危机史、周期与反身性',
    shelfColor: '#EF4444',
    title: '《投资最重要的事》&《周期》',
    author: '霍华德·马克斯',
    coreTakeaway: '橡树资本大师教父级二层思维：看懂市场情绪钟摆、信用窗口开关与“低买不是猜底，而是算赔率”',
    linkedChapterId: 'ch31',
    linkedChapterLabel: '联动第31篇 · 五维跨市场顶底雷达',
  },
  {
    id: 'bk15',
    shelf: '金融危机史、周期与反身性',
    shelfColor: '#EF4444',
    title: '《疯狂、惊恐和崩溃：金融危机史》',
    author: '查尔斯·金德尔伯格',
    coreTakeaway: '400 年投机泡沫解剖百科：从郁金香、南海泡沫到日本泡沫，印证明斯基时刻在人类历史反复上演',
    linkedChapterId: 'ch05',
    linkedChapterLabel: '联动第05篇 · 20次金融危机总复盘',
  },
  {
    id: 'bk16',
    shelf: '金融危机史、周期与反身性',
    shelfColor: '#EF4444',
    title: '《营救华尔街》(When Genius Failed)',
    author: '罗杰·洛温斯坦',
    coreTakeaway: '1998 LTCM 崩盘惊心动魄全实录：两位诺奖得主为何死于高杠杆、高斯正态 VaR 与危机相关性坍塌！',
    linkedChapterId: 'ch28',
    linkedChapterLabel: '联动第28篇 · 尾部黑天鹅与CVaR',
  },
  // 5. 量化工程、衍生品与反脆弱风控 (4本)
  {
    id: 'bk17',
    shelf: '量化工程、衍生品与反脆弱',
    shelfColor: '#EC4899',
    title: '《反脆弱》&《黑天鹅》',
    author: '纳西姆·塔勒布',
    coreTakeaway: '建立杠铃策略与切除左偏肥尾陷阱的哲学圣经：绝不去压路机前捡硬币，让极端波动成为你的朋友',
    linkedChapterId: 'ch24',
    linkedChapterLabel: '联动第24篇 · 杠铃策略与风控工程',
  },
  {
    id: 'bk18',
    shelf: '量化工程、衍生品与反脆弱',
    shelfColor: '#EC4899',
    title: '《战胜一切市场的人》',
    author: '爱德华·索普',
    coreTakeaway: '量化对冲与凯利公式实战鼻祖自传：从 21 点算牌到可转债套利、期权定价，展示纯粹数学赔率的魅力',
    linkedChapterId: 'ch13',
    linkedChapterLabel: '联动第13篇 · 遍历性与凯利数学',
  },
  {
    id: 'bk19',
    shelf: '量化工程、衍生品与反脆弱',
    shelfColor: '#EC4899',
    title: '《期权、期货及其他衍生产品》',
    author: '约翰·赫尔 (John Hull)',
    coreTakeaway: '华尔街衍生品“蓝宝书”：无套利定价、BSM、希腊字母、利率互换、CDS 与国债期货 CTD 的终极参考典籍',
    linkedChapterId: 'ch25',
    linkedChapterLabel: '联动第25-26篇 · 固收与曲面精算',
  },
  {
    id: 'bk20',
    shelf: '量化工程、衍生品与反脆弱',
    shelfColor: '#EC4899',
    title: '《主动投资组合管理》&《金融机器学习之应用》',
    author: '格里诺德 / 洛佩斯·德普拉多',
    coreTakeaway: '现代量化双璧：从 Grinold 基本定律 (IR=IC×√BR) 到防过拟合紧缩夏普 (DSR) 与 CPCV 工业级回测标准',
    linkedChapterId: 'ch27',
    linkedChapterLabel: '联动第27篇 · 现代量化工业流水线',
  },
  // 6. 行为金融、配置常识与多元思维底牌 (4本)
  {
    id: 'bk21',
    shelf: '行为金融与多元思维底牌',
    shelfColor: '#F59E0B',
    title: '《思考，快与慢》',
    author: '丹尼尔·卡尼曼',
    coreTakeaway: '行为金融学诺奖基石：系统 1 直觉与系统 2 理性、前景理论损失厌恶、锚定与过度自信的科学解剖',
    linkedChapterId: 'ch23',
    linkedChapterLabel: '联动第23篇 · 行为金融与纠偏清单',
  },
  {
    id: 'bk22',
    shelf: '行为金融与多元思维底牌',
    shelfColor: '#F59E0B',
    title: '《穷查理宝典》',
    author: '查理·芒格',
    coreTakeaway: '终身学习者精神图腾：用跨学科“多元思维模型格栅”+“反过来想”+“人类误判心理学”构筑智慧防线',
    linkedChapterId: 'ch32',
    linkedChapterLabel: '联动第32篇 · 个人五层操作系统',
  },
  {
    id: 'bk23',
    shelf: '行为金融与多元思维底牌',
    shelfColor: '#F59E0B',
    title: '《叙事经济学》',
    author: '罗伯特·席勒',
    coreTakeaway: '揭示市场故事如何像病毒一样传播并引发资产狂潮与踩踏，帮你识破缺乏硬 KPI 支撑的纯情绪叙事',
    linkedChapterId: 'ch23',
    linkedChapterLabel: '联动第23篇 · 群体泡沫与叙事检验',
  },
  {
    id: 'bk24',
    shelf: '行为金融与多元思维底牌',
    shelfColor: '#F59E0B',
    title: '《常识投资法》(The Little Book of Common Sense Investing)',
    author: '约翰·博格',
    coreTakeaway: '先锋领航创始人写给普通人的终极护城河：算清复利费率侵蚀铁律，用极低成本宽基稳拿市场平均复利',
    linkedChapterId: 'ch21',
    linkedChapterLabel: '联动第21篇 · 全球大类配置与费率',
  },
];

interface AnnualReportAndBooksProps {
  readBooks: string[];
  onToggleBookRead: (bookId: string) => void;
  onNavigateChapter: (chapterId: string) => void;
  onNavigateLab: (labTab: LabTab) => void;
  onTransferAuditToReview: (payload: { title: string; summary: string; kpis: string }) => void;
}

export const AnnualReportAndBooks: React.FC<AnnualReportAndBooksProps> = ({
  readBooks,
  onToggleBookRead,
  onNavigateChapter,
  onNavigateLab,
  onTransferAuditToReview,
}) => {
  const [companyName, setCompanyName] = useState('');
  const [marks, setMarks] = useState<Record<string, AuditMark>>({});
  const [shelfFilter, setShelfFilter] = useState<string>('ALL');

  const passCount = Object.values(marks).filter((m) => m === 'pass').length;
  const warnCount = Object.values(marks).filter((m) => m === 'warn').length;
  const failCount = Object.values(marks).filter((m) => m === 'fail').length;
  const markedTotal = passCount + warnCount + failCount;

  const setMark = (id: string, val: AuditMark) => {
    setMarks((prev) => ({ ...prev, [id]: prev[id] === val ? 'unmarked' : val }));
  };

  const handleSendToReview = () => {
    const name = companyName.trim() || '目标研究公司';
    const fails = ANNUAL_REPORT_15_CHECKS.filter((c) => marks[c.id] === 'fail').map((c) => c.question);
    const warns = ANNUAL_REPORT_15_CHECKS.filter((c) => marks[c.id] === 'warn').map((c) => c.question);
    const summaryLines = [
      `【一手年报 15 问体检结论】标的名称：${name} | 通过 ${passCount}/15 · 存疑 ${warnCount} · 红灯否决 ${failCount}`,
      fails.length > 0 ? `致命红灯项：\n- ${fails.join('\n- ')}` : '无红灯否决项。',
      warns.length > 0 ? `需继续跟踪的存疑项：\n- ${warns.join('\n- ')}` : '',
    ].filter(Boolean);

    onTransferAuditToReview({
      title: `一手年报精读复盘 · ${name}`,
      summary: summaryLines.join('\n'),
      kpis: `1. 跟踪 ${name} 未来 2 个季度的行业高频先行 KPI 与净现比；2. 用逆向 DCF 复核隐含增速是否出现预期差。`,
    });
  };

  const shelves = Array.from(new Set(CROSS_DISCIPLINE_BOOKS.map((b) => b.shelf)));
  const visibleBooks =
    shelfFilter === 'ALL'
      ? CROSS_DISCIPLINE_BOOKS
      : CROSS_DISCIPLINE_BOOKS.filter((b) => b.shelf === shelfFilter);

  return (
    <div className="space-y-6">
      {/* ==================== 板块 A：一手年报精读 15 问交互排雷体检单 ==================== */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSearch className="w-5 h-5 text-blue-500 shrink-0" />
              一手年报精读 15 问交互体检单（机构买方尽调 SOP）
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              打开巨潮资讯网或 SEC EDGAR 原件，边读 5 年年报边逐项点亮绿/黄/红灯——红灯一票否决，读完直接一键转存至周期复盘档案！
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="http://www.cninfo.com.cn"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-500/60"
            >
              巨潮资讯(A股) <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://www.sec.gov/edgar/searchedgar/companysearch"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-500/60"
            >
              SEC EDGAR(美股) <ExternalLink className="w-3 h-3" />
            </a>
            <button
              onClick={() => onNavigateLab('dcf_reverse_v10')}
              className="inline-flex items-center gap-1 rounded-lg bg-purple-600 hover:bg-purple-500 px-2.5 py-1.5 text-[11px] font-bold text-white transition"
            >
              去跑逆向 DCF <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* 公司名称输入框 + 实时体检结果条 */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#080D18] border border-slate-200/80 dark:border-slate-800 p-3">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">正在研读标的：</span>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="输入公司名（如 腾讯控股 / 贵州茅台 / 微软 / 长江电力）..."
              className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-1 font-bold">
              通过 {passCount}
            </span>
            <span className="rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 px-2 py-1 font-bold">
              存疑 {warnCount}
            </span>
            <span className="rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400 px-2 py-1 font-bold">
              红灯 {failCount}
            </span>
            <button
              onClick={() => setMarks({})}
              title="清空重置打勾"
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleSendToReview}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 font-sans text-xs font-bold text-white shadow-sm transition"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              转存为复盘档案 ({markedTotal}/15)
            </button>
          </div>
        </div>

        {/* 15 问逐项清单 */}
        <div className="space-y-2.5">
          {ANNUAL_REPORT_15_CHECKS.map((item) => {
            const m = marks[item.id] || 'unmarked';
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-3 transition ${
                  m === 'pass'
                    ? 'border-emerald-500/35 bg-emerald-500/[0.04]'
                    : m === 'warn'
                      ? 'border-amber-500/35 bg-amber-500/[0.04]'
                      : m === 'fail'
                        ? 'border-rose-500/40 bg-rose-500/[0.06]'
                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-[#090F1D]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="text-[10.5px] font-bold text-blue-600 dark:text-cyan-400">
                      {item.dim}
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white leading-snug">
                      {item.question}
                    </div>
                    <div className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      <strong>核查路径：</strong>
                      {item.howToVerify}
                    </div>
                    <div className="text-[11.5px] text-rose-600/90 dark:text-rose-400/90 leading-relaxed">
                      <strong>一票否决红旗：</strong>
                      {item.redFlag}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                    <button
                      onClick={() => setMark(item.id, 'pass')}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        m === 'pass'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-emerald-500/60'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      通过
                    </button>
                    <button
                      onClick={() => setMark(item.id, 'warn')}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        m === 'warn'
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-amber-500/60'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      存疑
                    </button>
                    <button
                      onClick={() => setMark(item.id, 'fail')}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        m === 'fail'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-rose-500/60'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      红灯
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================== 板块 B：24 本跨学科殿堂必读书单打卡墙 ==================== */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Library className="w-5 h-5 text-purple-500 shrink-0" />
              跨学科多元思维 · 24 本殿堂级原典书单打卡墙
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              跳出纯财务公式：融合货币管道、预期差估值、技术革命、人口大周期、地缘能源、危机史、量化与行为底牌（打卡进度自动纳入 3 秒同步码）
            </p>
          </div>
          <div className="rounded-xl bg-purple-500/10 border border-purple-500/30 px-3.5 py-2 text-center shrink-0">
            <div className="text-[10px] text-purple-600 dark:text-purple-300 font-semibold">原典已读打卡</div>
            <div className="font-mono text-base font-bold text-purple-600 dark:text-purple-400">
              {readBooks.length} / {CROSS_DISCIPLINE_BOOKS.length} 本
            </div>
          </div>
        </div>

        {/* 书架分类筛选胶囊 */}
        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 pb-0.5">
          <button
            onClick={() => setShelfFilter('ALL')}
            className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              shelfFilter === 'ALL'
                ? 'bg-purple-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            全部 6 大书架 ({CROSS_DISCIPLINE_BOOKS.length})
          </button>
          {shelves.map((sh) => (
            <button
              key={sh}
              onClick={() => setShelfFilter(sh)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                shelfFilter === sh
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {sh}
            </button>
          ))}
        </div>

        {/* 24 本书卡片网格 */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {visibleBooks.map((bk) => {
            const done = readBooks.includes(bk.id);
            return (
              <div
                key={bk.id}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition ${
                  done
                    ? 'border-emerald-500/40 bg-emerald-500/[0.05]'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#080D18]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: bk.shelfColor }}
                    >
                      {bk.shelf}
                    </span>
                    <button
                      onClick={() => onToggleBookRead(bk.id)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10.5px] font-bold transition ${
                        done
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-300 dark:border-slate-700 text-slate-500 hover:border-emerald-500'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {done ? '已精读' : '打卡'}
                    </button>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    {bk.title}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">作者：{bk.author}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {bk.coreTakeaway}
                  </p>
                </div>

                <button
                  onClick={() => onNavigateChapter(bk.linkedChapterId)}
                  className="inline-flex items-center justify-between gap-1 rounded-lg border border-blue-500/25 bg-blue-500/5 hover:bg-blue-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-blue-600 dark:text-cyan-300 transition"
                >
                  <span className="truncate">{bk.linkedChapterLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
