import React, { useState, useMemo } from 'react';
import {
  Flame,
  EyeOff,
  Eye,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  ShieldAlert,
  Trophy,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import type { CrisisDecisionRecord } from '../types';

interface CrisisMetric {
  label: string;
  value: string;
  tone: 'danger' | 'warn' | 'opportunity' | 'neutral';
}

interface CrisisChoice {
  title: string;
  allocation: string;
  returnPct: number;
  verdictTag: '顶级风控' | '稳健对冲' | '中庸持平' | '致命重伤';
  feedback: string;
}

interface CrisisScenario {
  id: string;
  code: string;
  blindTag: string;
  atmosphere: string;
  metrics: CrisisMetric[];
  choices: CrisisChoice[];
  revealTitle: string;
  revealDate: string;
  revealHorizon: string;
  realOutcomes: { asset: string; move: string; dir: 'up' | 'down' | 'flat' }[];
  masterLesson: string;
  linkedPrinciple: string;
}

export const CRISIS_SCENARIOS: CrisisScenario[] = [
  {
    id: 'crisis_2000_dotcom',
    code: '档案 #01',
    blindTag: '高估值 + 收益率倒挂期',
    atmosphere:
      '全市场都在谈论“新经济彻底颠覆传统估值框架”，科技指数一年翻倍，散户涌入成长基金。但你翻开宏观台账发现：央行已连续 6 次加息，长短端利差转负，高收益信用债利差悄然扩大，市场宽度急剧收窄，仅剩少数巨头还在创新高。',
    metrics: [
      { label: '科技核心指数动态PE', value: '88.5x (历史99%分位)', tone: 'danger' },
      { label: '美债 2s10s 利差', value: '-45 bps (深度倒挂)', tone: 'danger' },
      { label: '高收益信用利差 HY OAS', value: '520 bps (底部抬头+140bp)', tone: 'warn' },
      { label: '基准政策利率', value: '6.00% (1年累计+125bp)', tone: 'warn' },
      { label: '10Y 国债名义收益率', value: '6.25% (安全收益极高)', tone: 'opportunity' },
      { label: '市场上涨宽度 (创52周新高比例)', value: '背离骤降至 14%', tone: 'danger' },
    ],
    choices: [
      {
        title: '满仓追高主线科技龙头（押注“这次不一样”）',
        allocation: '85% 高估值科技成长 + 15% 杠杆融券做多',
        returnPct: -54.0,
        verdictTag: '致命重伤',
        feedback: '贴现率高企叠加信用收紧，杀估值一旦启动毫不留情，高仓位加杠杆直接触发腰斩式回撤。',
      },
      {
        title: '大幅减持高估值成长，切入长久期国债 + 低估价值防御',
        allocation: '50% 长期国债 + 30% 低PE现金奶牛价值股 + 20% 现金',
        returnPct: +16.8,
        verdictTag: '顶级风控',
        feedback: '精准捕捉“高名义利率 + 曲线倒挂 + 宽度背离”三重预警，长债吃票息+降息资本利得，价值股抗跌逆袭。',
      },
      {
        title: '经典 60/40 股债均衡躺平不动',
        allocation: '60% 市值加权宽基 + 40% 中短期综合债',
        returnPct: -9.5,
        verdictTag: '中庸持平',
        feedback: '债券缓冲了一部分下跌，但市值加权宽基里科技权重已被推至历史高位，仍承受了近双位数拖累。',
      },
      {
        title: '全仓转入高息垃圾债 (HY Bond) 吃票息',
        allocation: '80% 高收益信用债 + 20% 货币基金',
        returnPct: -14.2,
        verdictTag: '致命重伤',
        feedback: '在紧缩周期末端 HY OAS 刚刚抬头时买垃圾债，既没赚到衰退降息红利，又硬吃信用违约扩大的双杀。',
      },
    ],
    revealTitle: '2000年3月 · 纳斯达克科网泡沫大顶',
    revealDate: '2000-03',
    revealHorizon: '随后 12 个月跨资产真实走势',
    realOutcomes: [
      { asset: '纳斯达克100指数', move: '-58.4%', dir: 'down' },
      { asset: '标普500指数', move: '-21.6%', dir: 'down' },
      { asset: '美国10年+长期国债', move: '+19.8%', dir: 'up' },
      { asset: '罗素价值股 / 必需消费', move: '+12.4%', dir: 'up' },
    ],
    masterLesson:
      '【五维背离铁律】任何产业革命故事都逃不过资金成本与信用利差的重力约束。当「高估值 + 2s10s 倒挂 + HY OAS 抬头 + 市场宽度收缩」四灯同红时，不要去赌最后一个铜板，转向高安全票息国债与低估现金流资产是最佳护城河。',
    linkedPrinciple: '五维先行背离雷达 · 贴现率与估值非线性敏感性',
  },
  {
    id: 'crisis_2008_lehman',
    code: '档案 #02',
    blindTag: '银行间拆借异动期',
    atmosphere:
      '某百年投行刚刚濒临破产求救被拒，全球股市自高点已经回调了 25%，许多价值投资者开始喊“核心资产打七折、越跌越买”。但你盯紧离岸美元货币管道：银行间相互不信任，TED 利差失控飙升，商业票据市场几近冰封。',
    metrics: [
      { label: 'TED 利差 (拆借-国库券)', value: '215 bps → 直线飙升', tone: 'danger' },
      { label: '美股较前高累计回撤', value: '-25.2% (看似便宜)', tone: 'warn' },
      { label: 'HY OAS 高收益信用利差', value: '880 bps (仍在加速跳升)', tone: 'danger' },
      { label: 'WTI 原油价格', value: '从 $147 回落至 $101', tone: 'warn' },
      { label: '离岸美元互换基差', value: '深度折价 (全球闹美元荒)', tone: 'danger' },
      { label: '央行扩表 / 救市状态', value: '尚未推出量化宽松 QE', tone: 'warn' },
    ],
    choices: [
      {
        title: '“别人恐惧我贪婪”，立刻满仓抄底金融股与大宗商品',
        allocation: '70% 金融与周期股 + 30% 原油/铜多头',
        returnPct: -46.5,
        verdictTag: '致命重伤',
        feedback: '在货币地下管道（TED/CP）全面冻结、央行尚未真正兜底前接飞刀，遭遇最惨烈的流动性无差别强平。',
      },
      {
        title: '极度防御：紧握短期美元国库券 + 长债 + 少量黄金，静候央行兜底',
        allocation: '55% 短期国库券现金 + 30% 主权长债 + 15% 黄金',
        returnPct: +11.4,
        verdictTag: '顶级风控',
        feedback: '保住了 100% 本金并在避险主权债与美元上收获正收益，保留了半年后世纪大底的珍贵干火药！',
      },
      {
        title: '卖出所有股票，全仓买入实物黄金与白银抗危机',
        allocation: '60% 黄金 + 40% 白银',
        returnPct: -8.0,
        verdictTag: '中庸持平',
        feedback: '白银带有极强工业属性在通缩期暴跌，黄金第一波也被保证金追缴拖累，幸好之后率先企稳。',
      },
      {
        title: '保持 60% 股票不动，用 40% 现金分 2 笔一周内抄完',
        allocation: '80% 全球股票 + 20% 现金',
        returnPct: -31.0,
        verdictTag: '致命重伤',
        feedback: '左侧抄底节奏过快，还没等到信用管道疏通就把子弹打光，承受了系统性去杠杆的主跌浪。',
      },
    ],
    revealTitle: '2008年9月 · 雷曼破产与全球美元流动性危机',
    revealDate: '2008-09',
    revealHorizon: '随后 6 个月跨资产真实走势（至 2009.3 底部）',
    realOutcomes: [
      { asset: '标普500指数', move: '-42.8%', dir: 'down' },
      { asset: 'WTI 原油 / 伦铜', move: '-58.0%', dir: 'down' },
      { asset: '美元指数 DXY', move: '+14.2%', dir: 'up' },
      { asset: '美国长期国债 TLT', move: '+17.5%', dir: 'up' },
      { asset: '现货黄金', move: '+12.6% (先跌18%后V反)', dir: 'up' },
    ],
    masterLesson:
      '【流动性管道第一定律】普通回调看估值，系统性金融危机只看「货币地下管道」：只要银行间 TED 利差、商业票据和离岸美元互换基差仍在失控飙升且央行尚未印钞兜底，一切风险资产相关性瞬间趋近 1.0。活下来就是暴利！',
    linkedPrinciple: '离岸欧洲美元体系 · 肥尾相关性崩塌 · 干火药管理',
  },
  {
    id: 'crisis_2015_cn_leverage',
    code: '档案 #03',
    blindTag: '高杠杆全民狂热期',
    atmosphere:
      '大街小巷都在讨论“万点不是梦”“市梦率”，两市日成交额突破 2 万亿，成长板块动态市盈率冲破 130 倍。你在数据端监测到：场内融资余额占流通市值比例突破全球历史极值 4.7%，且监管刚下发严禁外部配资端口接入的核查函。',
    metrics: [
      { label: '两市融资余额 / 流通市值', value: '4.72% (国际警戒线约2.5%)', tone: 'danger' },
      { label: '高弹性成长指数 PE-TTM', value: '135x (历史绝对峰值)', tone: 'danger' },
      { label: '中小盘股指期货基差', value: '由升水骤转深度贴水', tone: 'warn' },
      { label: '场外高倍配资盘规模', value: '估算 > 1.5 万亿 (1:4~1:5杠杆)', tone: 'danger' },
      { label: '政策与监管风向', value: '发文严查场外违规配资接口', tone: 'danger' },
      { label: '10Y 国债 & 货币基金收益', value: '3.60% / 4.20% (无风险高息)', tone: 'opportunity' },
    ],
    choices: [
      {
        title: '趋势为王！继续满仓高弹性中小创+融资加杠杆冲最后一波',
        allocation: '100% 高弹性中小盘 + 50% 融资杠杆',
        returnPct: -68.0,
        verdictTag: '致命重伤',
        feedback: '踩踏发生时千股跌停毫无流动性，杠杆盘触发连续强平爆仓，本金遭遇毁灭性打击。',
      },
      {
        title: '清仓高估值杠杆品种，切入国债/货基 + 少量高息防御蓝筹',
        allocation: '70% 利率债与货币基金 + 20% 低估银行电力 + 10% 现金',
        returnPct: +5.2,
        verdictTag: '顶级风控',
        feedback: '在监管去杠杆的发令枪响起瞬间果断离场，完美躲过三轮千股跌停与流动性负反馈！',
      },
      {
        title: '换仓到“涨幅落后”的中盘滞涨题材股补涨',
        allocation: '90% 中盘滞涨股 + 10% 现金',
        returnPct: -42.0,
        verdictTag: '致命重伤',
        feedback: '系统性去杠杆踩踏下无分“补涨还是领涨”，杠杆强平会无差别卖出所有还能卖出的流动性股票。',
      },
      {
        title: '减仓至半仓宽基并买入少量看跌期权/对冲空单',
        allocation: '45% 沪深宽基 + 10% 股指贴水空单对冲 + 45% 货基',
        returnPct: -11.5,
        verdictTag: '稳健对冲',
        feedback: '虽有明显回撤，但半仓现金+对冲让你保住了绝大部分元气，且贴水扩大阶段空单保护了净值。',
      },
    ],
    revealTitle: '2015年6月 · A股场外配资去杠杆股灾',
    revealDate: '2015-06',
    revealHorizon: '随后 3 个月跨资产真实走势（6月~9月）',
    realOutcomes: [
      { asset: '创业板指 / 中证500', move: '-52.5%', dir: 'down' },
      { asset: '上证综指', move: '-41.2%', dir: 'down' },
      { asset: '10年期中国国债', move: '+4.8% (收益率下行)', dir: 'up' },
      { asset: '货币基金 / 现金', move: '+1.1%', dir: 'up' },
    ],
    masterLesson:
      '【反身性杠杆踩踏定律】泡沫何时破裂永远不是因为“贵”，而是因为「边际杠杆增量耗尽 + 监管去杠杆触发强平链条」。当两融占比破 4%、场外配资盛行叠加监管明确收紧时，切忌用“滞涨补涨”自我安慰！',
    linkedPrinciple: '索罗斯反身性七阶段 · 杠杆融资盘与流动性螺旋',
  },
  {
    id: 'crisis_2020_covid_march',
    code: '档案 #04',
    blindTag: '极端恐慌 · 流动性黑洞',
    atmosphere:
      '两周内核心股市连续 4 次触发熔断，恐慌指数 VIX 飙到 82.7 创有史以来最高值！最诡异的是连避险的黄金和美债也一度跟着美股暴跌（现金为王）。就在今晚，央行刚刚宣布「无上限 QE + 利率一次性归零 + 全球主要央行美元互换额度重启」。',
    metrics: [
      { label: '恐慌指数 VIX', value: '82.7 (历史绝对极值)', tone: 'opportunity' },
      { label: '高收益信用利差 HY OAS', value: '1,087 bps (违约定价极度悲观)', tone: 'opportunity' },
      { label: '美联储最新动作', value: '降息至0% + 无上限QE + 兜底信用债', tone: 'opportunity' },
      { label: '风险平价与对冲基金杠杆', value: '已被迫暴跌清盘出清完毕', tone: 'opportunity' },
      { label: '全市场现金类资产情绪', value: '极度恐慌，人人抢美元现金', tone: 'warn' },
      { label: '股债性价比 ERP', value: '突破历史 98% 极值分位', tone: 'opportunity' },
    ],
    choices: [
      {
        title: '“世界末日来了”，恐慌割肉全部股票转为 100% 美元现金',
        allocation: '100% 零息现金',
        returnPct: +0.2,
        verdictTag: '中庸持平',
        feedback: '在央行已亮出“无上限 QE 核武器”后才割在地板上，随后 12 个月踏空了百年一遇的流动性史诗牛市。',
      },
      {
        title: '逆势分批抄底：优质科技宽基 + 黄金 + 投资级信用债组合',
        allocation: '55% 全球优质科技与宽基 + 25% 黄金 + 20% 央行兜底信用债',
        returnPct: +58.6,
        verdictTag: '顶级风控',
        feedback: '完美识别“流动性黑洞的终点就是央行无上限兜底的起点”，无杠杆分批拿满股、金、信用债三重修复暴利！',
      },
      {
        title: '10 倍期货杠杆满仓抄底近月原油期货',
        allocation: '100% 高杠杆近月原油期货多头',
        returnPct: -85.0,
        verdictTag: '致命重伤',
        feedback: '没看懂实物交割库容限制与 Contango 陷阱！1 个月后 WTI 05 合约跌穿负油价 -$37.63，高杠杆直接穿仓倒欠钱！',
      },
      {
        title: '只买最保守的长期主权国债（收益率已跌至 0.65%）',
        allocation: '90% 长期美债 + 10% 现金',
        returnPct: -11.8,
        verdictTag: '中庸持平',
        feedback: '美债已在恐慌高点计入了零利率，随后财政天量发债+经济重启推升长端收益率，长债反而跑输所有风险资产。',
      },
    ],
    revealTitle: '2020年3月下旬 · 美股四熔断与美联储无上限 QE 转折点',
    revealDate: '2020-03',
    revealHorizon: '随后 12 个月跨资产真实走势（2020.3 ~ 2021.3）',
    realOutcomes: [
      { asset: '纳斯达克100指数', move: '+88.2%', dir: 'up' },
      { asset: '标普500 / 沪深300', move: '+74.5% / +42.0%', dir: 'up' },
      { asset: '现货黄金', move: '+18.5%', dir: 'up' },
      { asset: '投资级企业债 LQD', move: '+19.0%', dir: 'up' },
      { asset: '20Y+美国长期国债 TLT', move: '-14.2%', dir: 'down' },
    ],
    masterLesson:
      '【与 2008.9 的本质分野】同样是流动性危机，2008年9月央行还在犹豫，而 2020年3月23日美联储直接祭出「无上限 QE + 购买企业债 + 全球美元互换」，彻底掐灭了信用违约螺旋。永远区分「流动性黑洞中段」与「央行核弹兜底拐点」，同时敬畏期货实物交割的负油价陷阱！',
    linkedPrinciple: '全球四大水龙头 · 流动性危机拐点识别 · 期货交割排雷',
  },
  {
    id: 'crisis_2022_inflation_shock',
    code: '档案 #05',
    blindTag: '高通胀 + 零利率错配期',
    atmosphere:
      '过去两年“买科技成长 + 配 40% 国债”躺赢无敌。但今天宏观数据亮出刺眼警报：核心通胀 CPI 飙升至 7.0% 创 40 年新高，而 10Y 国债收益率居然只有 1.51%（实际利率深负 -1.05%），央行刚刚撕掉“通胀暂时论”标签，明确预告将加速加息并缩表。',
    metrics: [
      { label: '核心 CPI 同比增速', value: '7.0% (40年新高且粘性极强)', tone: 'danger' },
      { label: '10Y 美债名义收益率', value: '1.51% (严重滞后于通胀)', tone: 'danger' },
      { label: '10Y TIPS 实际利率', value: '-1.05% (极度负利率即将修复)', tone: 'danger' },
      { label: '科技核心指数远期 PE', value: '30.5x (极度对长端利率敏感)', tone: 'warn' },
      { label: '大宗能源与农产品库存', value: '处于 10 年历史低位 (Backwardation)', tone: 'opportunity' },
      { label: '货币政策转向信号', value: '明确开启暴力加息 + QT 缩表', tone: 'danger' },
    ],
    choices: [
      {
        title: '坚守经典 60/40 股债组合（相信“债跌股涨、股跌债涨”）',
        allocation: '60% 科技权重宽基 + 40% 长期国债',
        returnPct: -24.8,
        verdictTag: '致命重伤',
        feedback: '通胀冲击下股债相关性从负转正！长久期科技股杀估值、长久期国债杀久期，遭遇 40 年最惨烈“股债双杀”！',
      },
      {
        title: '大幅缩短久期！现金短债 + 能源/实物大宗 + 美元多头',
        allocation: '40% 短期国库券 + 35% 能源与商品期货ETF + 25% 美元现金/高股息',
        returnPct: +22.4,
        verdictTag: '顶级风控',
        feedback: '完美看穿“通胀粘性→实际利率暴涨→长久期资产全线承压”主线，短债吃飙升利率、能源吃供给短缺与展期正收益！',
      },
      {
        title: '满仓买入无盈利高成长 AI/SaaS 与超长久期 30Y 国债',
        allocation: '60% 长久期高成长股 + 40% 30Y超长债',
        returnPct: -41.5,
        verdictTag: '致命重伤',
        feedback: '两腿资产本质上都是“极高利率久期押注”，毫无分散效果，TIPS 实际利率从 -1% 飙到 +1.6% 把两边一起打穿。',
      },
      {
        title: '全仓黄金 + 少量消费龙头抗通胀',
        allocation: '60% 黄金 + 40% 必需消费龙头',
        returnPct: -1.8,
        verdictTag: '稳健对冲',
        feedback: '比 60/40 抗跌得多！但因为实际利率和美元飙升，黄金当年仅小幅震荡收平，未能如能源般大涨。',
      },
    ],
    revealTitle: '2022年1月 · 四十年通胀重燃与“股债双杀”元年',
    revealDate: '2022-01',
    revealHorizon: '随后 12 个月跨资产真实走势（2022全年）',
    realOutcomes: [
      { asset: '能源板块 XLE / 现货大宗', move: '+64.5% / +26.0%', dir: 'up' },
      { asset: '美元指数 DXY / 短债', move: '+8.2% / +2.5%', dir: 'up' },
      { asset: '纳斯达克100指数', move: '-32.6%', dir: 'down' },
      { asset: '20Y+美国长期国债 TLT', move: '-31.2%', dir: 'down' },
      { asset: '黄金 (美元计价)', move: '-0.3% (人民币计价+9%)', dir: 'flat' },
    ],
    masterLesson:
      '【通胀体制下的股债相关性反转】当核心矛盾是「增长衰退」时，国债是股市最好的降落伞；但当核心矛盾是「高通胀逼迫央行暴力加息」时，长债与长久期成长股同为“贴现率分母”的受害者，60/40 瞬间失效！唯有「短债现金 + 实物大宗 Backwardation」能穿越滞胀风暴。',
    linkedPrinciple: '美林时钟滞胀象限 · 股债相关性切换 · DV01 久期杀伤',
  },
  {
    id: 'crisis_2022_cn_bond_wealth',
    code: '档案 #06',
    blindTag: '固收理财负反馈冲击',
    atmosphere:
      '过去两年稳健低波的银行固收理财被视作“无风险保本替代”，规模高达近 30 万亿。但本月初宏观政策突然连出两大转向利好，资金面 DR007 骤升，10Y 国债收益率 10 天暴涨 25bp。你发现 3Y AA+ 信用利差正在疯狂走阔，全网开始讨论“我的稳健理财怎么突然亏钱了，赶紧赎回！”',
    metrics: [
      { label: '10Y 国债 10 日收益率变化', value: '+25 bps (急剧熊陡)', tone: 'danger' },
      { label: '银行间资金利率 DR007', value: '突破政策利率飙升至 2.2%+', tone: 'warn' },
      { label: '3Y AA+ 信用利差与二永债', value: '两周暴阔 +65 bps (抛压踩踏)', tone: 'danger' },
      { label: '银行净值型理财破净率', value: '飙升，散户赎回潮已启动', tone: 'danger' },
      { label: '大行自营与险资配置意愿', value: '静待信用利差超调后接盘', tone: 'opportunity' },
      { label: '短久期利率债与同业存单', value: '1Y AAA 存单收益率冲破 2.75%', tone: 'opportunity' },
    ],
    choices: [
      {
        title: '在理财净值刚开始急跌时，死扛满仓高票息低流动性长久期信用债',
        allocation: '100% 3~5Y 信用债与二级资本债基金',
        returnPct: -5.8,
        verdictTag: '致命重伤',
        feedback: '对固收组合而言一个月亏掉近 6% 相当于吐回两年的票息！没看清“散户赎回→被迫砸流动性差信用债→净值继续跌”的负反馈螺旋。',
      },
      {
        title: '第一时间切换为现金/短债躲避首轮砸盘，待信用利差飙至90%分位时反手接盘高等级二永债',
        allocation: '先期 80% 货币短债 → 12月中旬切入超跌 AAA 存单与二永债',
        returnPct: +5.4,
        verdictTag: '顶级风控',
        feedback: '教科书级机构交易台打法！先躲过非理性负债端赎回踩踏，再在流动性溢价极度错杀时捡起大行与险资抢着要的高息筹码！',
      },
      {
        title: '恐慌跟风在 12 月中旬信用利差历史最高点割肉全部债基转定存',
        allocation: '暴跌后割肉切入 1.5% 活期/定存',
        returnPct: -3.6,
        verdictTag: '中庸持平',
        feedback: '在散户踩踏尾声卖给大行和保险公司，不仅兑现了最大浮亏，还完美踏空了次年长达一年的债市大牛市。',
      },
      {
        title: '趁机 5 倍杠杆做空国债期货赌经济 V 型过热',
        allocation: '高杠杆做空 10Y 国债期货 T 合约',
        returnPct: -14.0,
        verdictTag: '致命重伤',
        feedback: '把短期“负债端赎回冲击”误判为“长期经济高通胀”，随后基本面弱修复叠加央行呵护流动性，空单迅速被打爆。',
      },
    ],
    revealTitle: '2022年11-12月 · 中国银行理财赎回负反馈债灾',
    revealDate: '2022-11',
    revealHorizon: '随后 4 个月债市与信用利差走势',
    realOutcomes: [
      { asset: '3Y AA+ 信用利差', move: '先飙阔+65bp → 随后全部收窄修复', dir: 'flat' },
      { asset: '银行二级资本债指数', move: '先急跌4.5% → 3个月后创历史新高', dir: 'up' },
      { asset: '1Y AAA 同业存单配置盘', move: '锁定 2.75% 高息+资本利得', dir: 'up' },
      { asset: '中长期纯债基金指数', move: '先撤2.2% → 次年涨幅+4.2%', dir: 'up' },
    ],
    masterLesson:
      '【读懂机构玩家负债端约束】二级市场最暴利的错杀往往不是基本面恶化，而是「负债端结构脆弱」引发的强制踩踏（如 2022 银行理财赎回、2024 雪球敲入）。看清谁在被迫卖、谁在场外拿着稳定负债（险资/银行自营）等着接盘，你就拥有了上帝视角！',
    linkedPrinciple: '机构玩家负债端硬约束 · 信用利差流动性错杀',
  },
  {
    id: 'crisis_2023_qra_5pct',
    code: '档案 #07',
    blindTag: '长端利率破顶 + 财政部窗口',
    atmosphere:
      '长端无风险利率直线飙升突破 5.00% 整数大关，科技股与主权长债连续 3 个月双双大跌，华尔街弥漫“长端利率奔向 6%、债务崩盘”的恐慌。但你翻开地下货币管道发现两点异常：高收益信用利差仅 430bps 极其淡定，且财政部即将在下周公布季度再融资发债结构 (QRA)。',
    metrics: [
      { label: '10Y 美债名义收益率', value: '5.01% (16年新高，严重超买)', tone: 'opportunity' },
      { label: '10Y TIPS 实际利率', value: '+2.52% (实体经济已显紧缩)', tone: 'opportunity' },
      { label: '高收益信用利差 HY OAS', value: '435 bps (毫无系统性违约风险)', tone: 'opportunity' },
      { label: '美股 3 个月回调幅度', value: '-10.5% (机构CTA仓位跌至低位)', tone: 'opportunity' },
      { label: '财政部 QRA 发债策略', value: '大概率削减长债供给、改发短债 T-Bills', tone: 'opportunity' },
      { label: '美联储官员表态', value: '暗示“长端利率飙升已替代一次加息”', tone: 'opportunity' },
    ],
    choices: [
      {
        title: '顺势做空美债 + 满仓看空美股（押注 10Y 利率突破 6%）',
        allocation: '50% 做空长债 + 50% 做空股指',
        returnPct: -24.5,
        verdictTag: '致命重伤',
        feedback: '忽略了财政部 QRA 久期阀门和美联储口头转鸽！发债放缓消息一出，10Y 收益率两月暴跌 120bp，空头惨遭双杀逼空！',
      },
      {
        title: '果断左侧布局“久期反转”：美股优质科技宽基 + 长期美债 + 黄金',
        allocation: '50% 科技成长宽基 + 30% 中长期国债 + 20% 黄金',
        returnPct: +26.8,
        verdictTag: '顶级风控',
        feedback: '精准捕捉财政部 QRA 压降长债供给的“隐形宽松”拐点！股、债、金三驾马车在随后 6 个月全线暴涨！',
      },
      {
        title: '只保留 100% 货币基金吃 5.3% 无风险利息观望',
        allocation: '100% 美元短期国库券',
        returnPct: +2.7,
        verdictTag: '稳健对冲',
        feedback: '零回撤稳赚 2.7% 半年票息，安全但错失了利率见顶回落带来的高赔率资产重估窗口。',
      },
      {
        title: '重仓做多原油和传统能源对冲通胀失控',
        allocation: '80% 原油与能源股 + 20% 现金',
        returnPct: -6.4,
        verdictTag: '中庸持平',
        feedback: '当时并非新一轮通胀失控，而是长债供给过剩推高期限溢价，高实际利率反而压制了油价。',
      },
    ],
    revealTitle: '2023年10月底 · 美债收益率破 5% 与耶伦财政部 QRA 反转',
    revealDate: '2023-10',
    revealHorizon: '随后 6 个月跨资产真实走势（2023.11 ~ 2024.4）',
    realOutcomes: [
      { asset: '纳斯达克100 / 标普500', move: '+28.5% / +24.8%', dir: 'up' },
      { asset: '现货黄金', move: '+21.2%', dir: 'up' },
      { asset: '10Y美债收益率', move: '5.01% → 3.85% (长债大涨+14%)', dir: 'up' },
      { asset: 'WTI 原油', move: '-8.5%', dir: 'down' },
    ],
    masterLesson:
      '【财政主导时代盯紧 QRA 阀门】2023 年以后，美国财政部每季度的「再融资声明 (QRA)」——究竟多发短债 (T-Bills，由 ON RRP 资金吸收，不抽市场久期) 还是多发长债 (Coupons)——已成为不亚于美联储议息会议的隐形货币阀门！同时，HY OAS 不恶化说明没有衰退危机。',
    linkedPrinciple: '美国财政部 QRA 久期供给机制 · 期限溢价与 HY OAS 校验',
  },
  {
    id: 'crisis_2024_cn_snowball',
    code: '档案 #08',
    blindTag: '结构化衍生品集中踩踏',
    atmosphere:
      '中小微盘股连续两周暴跌近 30%，市场恐慌达到冰点。你通过衍生品数据监测到：中证 500/1000 跌破密集雪球结构产品的敲入线，券商对冲台正被迫集中平掉股指期货多单，导致 IM 股指期货年化贴水飙至罕见的 -18%，同时量化多空 DMA 产品遭遇强平。此时“国家队”正式发文宣布扩大各类型 ETF 增持范围。',
    metrics: [
      { label: '中证1000 期货 IM 年化贴水', value: '-18.5% (历史极端错杀)', tone: 'opportunity' },
      { label: '微盘股指数 2 周跌幅', value: '-32.4% (DMA强平流动性黑洞)', tone: 'danger' },
      { label: '雪球产品集中敲入进度', value: '已集中释放超 70% 对冲抛压', tone: 'opportunity' },
      { label: '主权平准资金 (汇金) 公告', value: '明确扩大增持宽基与中小盘 ETF', tone: 'opportunity' },
      { label: '沪深300 / 中证500 PE 分位', value: '近 10 年历史 5% 底部区域', tone: 'opportunity' },
      { label: '两市跌停家数', value: '单日超千股跌停 (情绪冰点)', tone: 'warn' },
    ],
    choices: [
      {
        title: '趁着暴跌 4 倍杠杆抄底纯垃圾壳公司微盘股',
        allocation: '100% 融资杠杆赌微盘股反弹',
        returnPct: -22.0,
        verdictTag: '致命重伤',
        feedback: '即便后面强反弹，你在流动性未完全出清前上高杠杆，极易在黎明前最后两天被强平出局！',
      },
      {
        title: '无杠杆分批买入沪深300/中证500/1000 宽基 ETF（或深度贴水吃基差）',
        allocation: '50% 中证500/1000宽基ETF + 30% 沪深300高息ETF + 20% 国债',
        returnPct: +21.5,
        verdictTag: '顶级风控',
        feedback: '看透“衍生品敲入 + 量化强平”是一次性技术抛压而非经济归零！在汇金真金白银托底+极度贴水时无杠杆接筹，迅速斩获 V 型修复！',
      },
      {
        title: '恐慌割肉手中全部宽基 ETF，发誓永不碰权益',
        allocation: '地板割肉转为 100% 现金',
        returnPct: +0.5,
        verdictTag: '中庸持平',
        feedback: '把筹码在雪球和 DMA 强平的最后一棒交给了国家队与长线机构，完美卖在全年最低点。',
      },
      {
        title: '在年化 -18% 贴水处开空单做空 IM 股指期货顺势追空',
        allocation: '60% 做空 IM 股指期货 + 40% 现金',
        returnPct: -34.0,
        verdictTag: '致命重伤',
        feedback: '在 -18% 的极端年化贴水位置做空，既要硬付巨额贴水成本，又迎面撞上国家队救市与敲入抛压出清后的暴力反弹！',
      },
    ],
    revealTitle: '2024年1-2月 · A股雪球敲入与量化微盘踩踏底部',
    revealDate: '2024-02',
    revealHorizon: '随后 3 个月跨资产真实走势（2024.2 ~ 2024.5）',
    realOutcomes: [
      { asset: '中证1000 / 中证500 ETF', move: '+26.8% / +22.4%', dir: 'up' },
      { asset: '沪深300 / 红利ETF', move: '+16.5% / +15.2%', dir: 'up' },
      { asset: 'IM 股指期货基差', move: '年化贴水从 -18% 迅速收敛至 -4%', dir: 'up' },
      { asset: '30Y 超长国债', move: '+4.5%', dir: 'up' },
    ],
    masterLesson:
      '【技术性去杠杆踩踏的黄金买点】结构化产品（雪球）敲入与量化多空（DMA）强平制造的是「脉冲式、有明确存量上限」的技术抛压。一旦观察到「贴水极端化 + 存量敲入大部释放 + 主权真金白银入场托底」，绝不可加杠杆赌反弹，也绝不可在地板割肉或追空！',
    linkedPrinciple: '股指期货贴水年化测算 · 雪球对冲与量化拥挤踩踏',
  },
  {
    id: 'crisis_2024_yen_carry',
    code: '档案 #09',
    blindTag: '套息平仓黑天鹅闪崩',
    atmosphere:
      '黑色星期一！亚洲某低息融资货币央行意外鹰派加息，叠加美国非农略弱触发“萨姆规则”。短短两周套息融资货币暴涨 12%，日股单日暴跌 12.4% 创 1987 年以来最惨纪录，美股盘前熔断式急挫、VIX 盘中冲上 65！但你迅速扫描信用债市场：美国 HY OAS 信用利差仅 380bps，银行间美元拆借毫无异动。',
    metrics: [
      { label: '日经指数单日暴跌', value: '-12.4% (历史级去杠杆恐慌)', tone: 'danger' },
      { label: 'USD/JPY 两周变动', value: '161 → 142 (套息平仓剧烈逼空)', tone: 'danger' },
      { label: '美股恐慌指数 VIX 盘中', value: '65.7 (远超标普实际跌幅，期权逼空)', tone: 'opportunity' },
      { label: '美国 HY OAS 信用利差', value: '382 bps (远低于500bp衰退线)', tone: 'opportunity' },
      { label: '离岸美元流动性 FRA-OIS', value: '完全平稳，未见银行间挤兑', tone: 'opportunity' },
      { label: '市场拥挤仓位出清度', value: '日元空头与科技杠杆2天砍掉70%', tone: 'opportunity' },
    ],
    choices: [
      {
        title: '认定 1987 股灾重演，立刻开盘市价清仓全部美股与日股',
        allocation: '恐慌止损切入 100% 现金',
        returnPct: +1.0,
        verdictTag: '中庸持平',
        feedback: '把一次纯粹的“套息交易拥挤平仓 + VIX 流动性真空”当成了基本面大萧条，割在了 2024 下半年最佳黄金坑！',
      },
      {
        title: '用信用利差证伪系统性危机，逆势低吸被错杀的纳指/标普/日经宽基 + 黄金',
        allocation: '50% 全球核心宽基 + 25% 黄金 + 25% 短期美债缓冲',
        returnPct: +18.2,
        verdictTag: '顶级风控',
        feedback: '教科书级跨市场交叉验证！用 HY OAS 380bp 与平稳的银行间拆借证伪了“金融危机”，一周后行情即暴力 V 反创出新高！',
      },
      {
        title: '恐慌追涨：在 VIX=65 高位花大钱买入近月深度虚值看跌期权 (Put)',
        allocation: '40% 高 IV 虚值看跌期权 + 60% 现金',
        returnPct: -28.5,
        verdictTag: '致命重伤',
        feedback: '典型的高位追买隐含波动率！3 天后 VIX 从 65 暴跌回 20，遭遇史诗级 IV Crush 降波杀，期权价值瞬间蒸发 80%！',
      },
      {
        title: '在 USD/JPY=142 暴跌后，加 20 倍外汇杠杆追空美元做多日元',
        allocation: '高杠杆做多日元汇率',
        returnPct: -19.0,
        verdictTag: '致命重伤',
        feedback: '套息交易平仓第一波暴涨已经到位，日本央行副行长次日立刻出面安抚“市场不稳不加息”，汇率迅速反弹回 150+ 震爆追涨盘！',
      },
    ],
    revealTitle: '2024年8月5日 · 日元套息交易 (Carry Trade) 闪崩',
    revealDate: '2024-08',
    revealHorizon: '随后 3 个月跨资产真实走势（2024.8 ~ 2024.11）',
    realOutcomes: [
      { asset: '纳斯达克100 / 标普500', move: '+19.5% / +16.2%', dir: 'up' },
      { asset: '日经225指数', move: '+24.0% (自低点暴力收复)', dir: 'up' },
      { asset: '现货黄金', move: '+14.8%', dir: 'up' },
      { asset: '恐慌指数 VIX', move: '65.7 → 15.0 (极速 IV Crush)', dir: 'down' },
    ],
    masterLesson:
      '【区分“仓位踩踏闪崩”与“系统性信用危机”的唯一金标准】看 VIX 暴涨会吓破胆，看「HY OAS 信用利差 + 美元拆借基差」才会瞬间冷静！信用市场纹丝不动就证明经济底层未崩，只是高杠杆套息资金的拥挤平仓——这是送钱的黄金坑，绝不要在 VIX=65 时高位买 Put 吃 IV Crush！',
    linkedPrinciple: '日元套息交易链条 · HY OAS 信用校验 · 期权 IV Crush 排雷',
  },
  {
    id: 'crisis_2024_cn_924',
    code: '档案 #10',
    blindTag: '估值冰点 + 政策总攻拐点',
    atmosphere:
      '某大型经济体股市阴跌三年半，日成交萎缩至 5000 亿地量，投资者信心跌入冰窟，宽基 ERP 股债性价比飙至近十年 98% 极值，股息率大幅高于无风险国债。今天上午 9 点，央行与两大金融监管部门召开罕见联合发布会：同时降准降息、下调存量房贷利率，并史无前例首创 8000 亿直通股市的央行流动性互换与回购再贷款工具！',
    metrics: [
      { label: '宽基股债性价比 ERP', value: '7.65% (近10年98%极端低估)', tone: 'opportunity' },
      { label: '核心蓝筹股息率 vs 10Y国债', value: '3.4% vs 2.04% (显著倒挂)', tone: 'opportunity' },
      { label: 'A/H 股前期日均成交额', value: '5,000 亿地量 → 今日瞬间翻倍', tone: 'opportunity' },
      { label: '央行货币工具创新', value: '首创直达资本市场的 SFISF 互换便利', tone: 'opportunity' },
      { label: '全球对冲基金仓位分布', value: '外资低配至 5 年极值，空头极度拥挤', tone: 'opportunity' },
      { label: '10Y 国债收益率位置', value: '2.04% (历史极低，拥挤做多债市)', tone: 'warn' },
    ],
    choices: [
      {
        title: '“狼来了太多次”，继续 100% 抱团 30Y 超长国债并放空股指',
        allocation: '70% 30Y超长国债 + 30% 做空股指期货',
        returnPct: -18.5,
        verdictTag: '致命重伤',
        feedback: '用后视镜线性外推惯性思维，无视央行资产负债表首次直达股市的范式质变，空头在 6 个交易日内被史诗轧空！',
      },
      {
        title: '第一时间切换“杠铃进攻”：核心宽基/港股科技 + 保留部分红利与中短债打底',
        allocation: '60% 沪深300/恒生科技ETF + 20% 高股息红利 + 20% 短期国债',
        returnPct: +24.6,
        verdictTag: '顶级风控',
        feedback: '识别“极端低估 + 空头拥挤 + 央行新工具范式转变”的戴维斯双击，第一时间拿住主升浪，又因保留了 20% 固收在随后剧烈震荡中拿得住！',
      },
      {
        title: '前 5 天完全不敢动，等到第 6 天大涨 30% 后卖掉全部存款在情绪沸点满仓追入',
        allocation: '高位追涨 100% 高弹性题材股',
        returnPct: -15.2,
        verdictTag: '致命重伤',
        feedback: '经典情绪踏空→FOMO 追高！政策底第一波空头回补极其迅猛，在成交量冲破 3.4 万亿、全网沸腾日才满仓追高，立刻被短线回调套在山顶。',
      },
      {
        title: '完全按兵不动，继续 50% 债券 + 50% 高股息红利定投',
        allocation: '50% 纯债基金 + 50% 红利低波',
        returnPct: +7.4,
        verdictTag: '稳健对冲',
        feedback: '虽未吃满高弹性科技与券商暴涨，但稳健分享了估值修复红利且回撤极小，完美符合稳健型配置纪律！',
      },
    ],
    revealTitle: '2024年9月24日 · “924 政策转向”与港 A 史诗轧空行情',
    revealDate: '2024-09',
    revealHorizon: '随后 3 个月跨资产真实走势（2024.9.24 ~ 2024.12）',
    realOutcomes: [
      { asset: '恒生科技 / 科创创业宽基', move: '+38.0% (冲高+55%后回落震荡)', dir: 'up' },
      { asset: '沪深300指数', move: '+23.5%', dir: 'up' },
      { asset: 'A股成交额', move: '5000亿 → 峰值3.45万亿创历史记录', dir: 'up' },
      { asset: '30Y超长国债', move: '先急跌4% → 随后再度创高', dir: 'flat' },
    ],
    masterLesson:
      '【极端赔率 × 范式拐点 × 反 FOMO 纪律】当 ERP 处于 10 年极值、外资与机构仓位极度低配时，市场就像干透的柴堆；一旦央行推出史无前例的新资产负债表工具，一根火柴就会引发剧烈轧空。切记两点：要么在发令枪响当天凭赔率纪律果断行动，要么耐心等情绪沸点回落后的第二买点，绝不在 3 万亿天量沸点情绪 FOMO 满仓追高！',
    linkedPrinciple: '中国央行新工具箱 (SFISF) · ERP 极值赔率 · 反 FOMO 行为纪律',
  },
  {
    id: 'crisis_1997_asia_fx',
    code: '档案 #11',
    blindTag: '固定汇率 + 短债外债错配',
    atmosphere:
      '过去十年东亚新兴市场被誉为“经济奇迹”，多国维持钉住美元的固定汇率同时放开资本自由流动。为了赚取低息套利，当地银行和地产商疯狂借入廉价短期美元外债投向国内楼市。今天你翻开国际收支表惊出一身冷汗：某国经常账户逆差飙至 GDP 的 -8%，央行可用外汇储备快被远期空头打光，隔夜本币拆借利率被迫拉到 1000% 死守汇率！',
    metrics: [
      { label: '经常账户逆差 / GDP', value: '-8.1% (严重入不敷出)', tone: 'danger' },
      { label: '短期美元外债 / 可用外储', value: '> 165% (严重货币与期限错配)', tone: 'danger' },
      { label: '宏观制度组合', value: '固定汇率 + 资本自由流动 (违反不可能三角)', tone: 'danger' },
      { label: '外资对冲基金做空筹码', value: '远期外汇空头围攻央行外储', tone: 'danger' },
      { label: '美元与美国国债趋势', value: '美元走强 + 避险资金疯狂回流美债', tone: 'opportunity' },
      { label: '本国商业银行不良率', value: '楼市泡沫破裂、坏账隐性激增', tone: 'danger' },
    ],
    choices: [
      {
        title: '相信央行“绝不贬值”口头承诺，重仓买入当地高息地产股与本币存款',
        allocation: '70% 东南亚高息股市 + 30% 当地高息本币理财',
        returnPct: -58.0,
        verdictTag: '致命重伤',
        feedback: '汇率防线一旦击穿，本币瞬间腰斩 -50% 且股市再暴跌 -50%，遭遇最惨烈的“汇股双杀”！',
      },
      {
        title: '立刻撤离外债错配新兴市场，全面切换美元短中国债 + 优质欧美核心宽基',
        allocation: '55% 美元国债现金 + 35% 标普500核心宽基 + 10% 黄金',
        returnPct: +21.6,
        verdictTag: '顶级风控',
        feedback: '精准识破「不可能三角 + 短期美元外债错配」必然崩盘宿命，完美躲过新兴市场风暴并吃满回流美国的流动性红利！',
      },
      {
        title: '刚贬值 15% 时立刻冲进去满仓抄底暴跌的当地银行股',
        allocation: '100% 抄底东南亚银行与金融股',
        returnPct: -44.0,
        verdictTag: '致命重伤',
        feedback: '银行借的是美元债、放的是本币房贷！本币贬值 50% 直接让美元负债翻倍、瞬间砸穿全部银行资本金引发连环倒闭！',
      },
      {
        title: '保持 50% 美元现金 + 50% 亚洲高息新兴市场债观望',
        allocation: '50% 美元现金 + 50% 亚洲新兴债',
        returnPct: -12.5,
        verdictTag: '中庸持平',
        feedback: '一半美元现金救了一命，但新兴市场主权与企业信用违约潮仍造成明显拖累。',
      },
    ],
    revealTitle: '1997年7月 · 泰国泰铢失守与亚洲金融危机爆发',
    revealDate: '1997-07',
    revealHorizon: '随后 12 个月跨资产真实走势（1997.7 ~ 1998.7）',
    realOutcomes: [
      { asset: '泰铢/印尼盾/韩元汇率', move: '-45% ~ -80% 惨烈贬值', dir: 'down' },
      { asset: '东南亚及港股恒生指数', move: '-48% ~ -65%', dir: 'down' },
      { asset: '标普500 / 美国长期国债', move: '+24.5% / +14.8%', dir: 'up' },
      { asset: '美元指数 DXY', move: '+9.5%', dir: 'up' },
    ],
    masterLesson:
      '【蒙代尔不可能三角 × 货币错配死穴】一个国家如果同时想要固定汇率与资本自由流动，一旦出现「巨额经常账户逆差 + 短期外币外债远超外储」，就等于把命门暴露在国际热钱枪口下！看懂国际收支表与外储覆盖率，就能提前半年撤离新兴市场货币危机！',
    linkedPrinciple: '蒙代尔不可能三角 · 国际收支经常账户 · 短期外债货币错配',
  },
  {
    id: 'crisis_2023_svb_bankrun',
    code: '档案 #12',
    blindTag: '利率久期错配 + 推特数字挤兑',
    atmosphere:
      '过去 1 年美联储暴力加息近 500bp，全美第 16 大商业银行（专做硅谷科技创投大额存款）刚宣布抛售 210 亿美元国债/MBS 债券确认 18 亿美元实亏，并紧急增发股票补血失败！社交网络瞬间刷屏，储户用手机 App 在 24 小时内疯狂挤兑提走 420 亿美元存款，美国区域银行板块熔断暴跌、2Y 美债创 1987 年以来最大单日暴跌！',
    metrics: [
      { label: '该行未投保存款占比 (>25万美元)', value: '高达 88% (极度不稳定负债端!)', tone: 'danger' },
      { label: 'HTM 持有到期长债未实现浮亏', value: '超过全部一级核心资本金 100%+', tone: 'danger' },
      { label: '2Y 美债收益率 3 日变化', value: '5.07% → 3.98% (-109bp 史诗逼空!)', tone: 'opportunity' },
      { label: '美联储周末紧急救市工具', value: '设立 BTFP (按面值 100% 质押借钱兜底!)', tone: 'opportunity' },
      { label: '美国科技龙头账面净现金', value: '手握千亿净现金、反成利率下行受益者', tone: 'opportunity' },
      { label: '现货黄金与流动性预期', value: '市场迅速定价美联储救市转鸽', tone: 'opportunity' },
    ],
    choices: [
      {
        title: '认定“2008 雷曼 2.0”来临，恐慌做空美股科技巨头 + 买入区域银行股赌反弹',
        allocation: '50% 做空纳指100 + 50% 抄底暴跌的美国区域银行股',
        returnPct: -38.5,
        verdictTag: '致命重伤',
        feedback: '完美两头挨打！区域银行因商业模式与净息差永久受损继续阴跌甚至倒闭清零（第一共和银行随后倒闭），而科技巨头趁利率大跌与美联储 BTFP 放水暴力狂飙！',
      },
      {
        title: '看穿“利率久期错配 ≠ 信用危机”+ 美联储 BTFP 变相扩表，果断配置纳指科技龙头 + 黄金 + 短中主权债',
        allocation: '45% 科技龙头宽基 + 30% 现货黄金 + 25% 美国主权国债',
        returnPct: +27.4,
        verdictTag: '顶级风控',
        feedback: '一眼看穿美联储 BTFP 按面值 100% 托底债券直接掐断系统性挤兑，且 2 周扩表 3,000 亿美元变相放水，精准吃满纳指与黄金大涨主升浪！',
      },
      {
        title: '全仓转入美国高息区域银行优先股与次级债 (AT1) 捡便宜',
        allocation: '100% 区域银行与欧洲弱势银行 AT1 次级债',
        returnPct: -42.0,
        verdictTag: '致命重伤',
        feedback: '一周后瑞士信贷被瑞银紧急收购，170 亿美元瑞信 AT1 应急可转债被监管直接一夜清零减记，血洗盲目抄底银行次级债的资金！',
      },
      {
        title: '全部转为 100% 货币市场基金 (SGOV) 吃无风险利息观望',
        allocation: '100% 美国短期国库券 ETF',
        returnPct: +2.6,
        verdictTag: '稳健对冲',
        feedback: '安稳避开银行爆雷与瑞信 AT1 清零风险，零回撤稳收无风险票息，表现合格但错过了科技与黄金反转机会。',
      },
    ],
    revealTitle: '2023年3月 · 硅谷银行 (SVB) 推特挤兑倒闭与瑞信 AT1 清零',
    revealDate: '2023-03',
    revealHorizon: '随后 6 个月跨资产真实走势（2023.3 ~ 2023.9）',
    realOutcomes: [
      { asset: '纳斯达克100指数', move: '+29.4% (AI + BTFP放水共振)', dir: 'up' },
      { asset: '现货黄金', move: '+11.5% (首月冲破$2050)', dir: 'up' },
      { asset: '美国区域银行指数 KRE', move: '-24.0% (多家继续倒闭)', dir: 'down' },
      { asset: '瑞信 AT1 应急可转债', move: '-100.0% (监管直接清零!)', dir: 'down' },
    ],
    masterLesson:
      '【资产负债久期错配 DV01 × 央行 BTFP 兜底识别】硅谷银行倒闭不是因为买了垃圾资产（它买的是零违约美国国债！），而是因为「短负债活期存款 + 未对冲超长久期国债 DV01」！美联储周末立刻祭出按面值质押放款的 BTFP 直接堵死系统性传染——永远别去抄底商业模式受损的弱势银行股/AT1，而是拥抱央行变相扩表受益的核心优质资产与黄金！',
    linkedPrinciple: '债券 DV01 久期错配 · 机构负债端稳定性 · 瑞信 AT1 清偿顺位排雷',
  },
];

interface CrisisTimeMachineProps {
  crisisResults: Record<string, CrisisDecisionRecord>;
  onRecordCrisis: (record: CrisisDecisionRecord) => void;
  onResetCrisisRun: () => void;
}

export const CrisisTimeMachine: React.FC<CrisisTimeMachineProps> = ({
  crisisResults,
  onRecordCrisis,
  onResetCrisisRun,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const scenario = CRISIS_SCENARIOS[activeIdx] || CRISIS_SCENARIOS[0];
  const savedRecord = crisisResults[scenario.id];

  // 计算复利模拟净值（初始 ¥100.0 万）
  const stats = useMemo(() => {
    let nav = 100;
    let completed = 0;
    let topPicks = 0;
    let heavyLosses = 0;

    for (const sc of CRISIS_SCENARIOS) {
      const rec = crisisResults[sc.id];
      if (!rec) continue;
      completed += 1;
      nav *= 1 + rec.returnPct / 100;
      const ch = sc.choices[rec.choiceIndex];
      if (ch?.verdictTag === '顶级风控') topPicks += 1;
      if (ch?.verdictTag === '致命重伤') heavyLosses += 1;
    }

    const totalReturnPct = nav - 100;
    let rank = '待启程 · 盲测挑战者';
    if (completed > 0) {
      if (nav >= 145 && heavyLosses === 0) rank = '穿越周期 · 机构风控大师';
      else if (nav >= 115) rank = '稳健老兵 · 跑赢历史波动';
      else if (nav >= 90) rank = '市场幸存者 · 需强化排雷';
      else rank = '高危警报 · 亟需补修风控与杠杆课';
    }

    return { nav, totalReturnPct, completed, topPicks, heavyLosses, rank };
  }, [crisisResults]);

  const handleChoose = (choiceIndex: number) => {
    if (savedRecord) return;
    const ch = scenario.choices[choiceIndex];
    if (!ch) return;
    onRecordCrisis({
      scenarioId: scenario.id,
      choiceIndex,
      returnPct: ch.returnPct,
      playedAt: new Date().toLocaleDateString('zh-CN'),
    });
  };

  const toneStyle: Record<CrisisMetric['tone'], string> = {
    danger: 'border-rose-500/35 bg-rose-500/[0.06] text-rose-600 dark:text-rose-400',
    warn: 'border-amber-500/35 bg-amber-500/[0.06] text-amber-700 dark:text-amber-300',
    opportunity: 'border-emerald-500/35 bg-emerald-500/[0.06] text-emerald-700 dark:text-emerald-400',
    neutral: 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080D18] text-slate-700 dark:text-slate-300',
  };

  const verdictBadge: Record<CrisisChoice['verdictTag'], string> = {
    顶级风控: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border-emerald-500/40',
    稳健对冲: 'bg-blue-500/20 text-blue-600 dark:text-blue-300 border-blue-500/40',
    中庸持平: 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40',
    致命重伤: 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border-rose-500/40',
  };

  const pickedChoice = savedRecord ? scenario.choices[savedRecord.choiceIndex] : null;

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      {/* 顶部模拟资金净值与穿越进度仪表盘 */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-[#101C36] to-[#0B1120] p-4 sm:p-5 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
              <Flame className="w-3.5 h-3.5" />
              历史危机盲测穿越模拟器 · {CRISIS_SCENARIOS.length} 场真实史诗战役
            </div>
            <h3 className="text-base sm:text-lg font-bold tracking-tight">
              遮住年份与结局，仅凭客观盘面快照决策：你能穿越几轮金融周期？
            </h3>
            <p className="text-xs text-slate-300">
              当前战绩头衔：<span className="font-bold text-cyan-300">{stats.rank}</span> · 命中顶级风控{' '}
              <span className="font-mono font-bold text-emerald-400">{stats.topPicks}</span> 次
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-right">
              <div className="text-[10px] text-slate-300 uppercase">模拟复利净值 (初始 ¥100万)</div>
              <div className="flex items-baseline justify-end gap-2 mt-0.5">
                <span className="font-mono text-xl sm:text-2xl font-bold tabular-nums text-white">
                  ¥{stats.nav.toFixed(1)}万
                </span>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    stats.totalReturnPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {stats.totalReturnPct >= 0 ? '+' : ''}
                  {stats.totalReturnPct.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-center">
              <div className="text-[10px] text-slate-300">已穿越战役</div>
              <div className="font-mono text-xl font-bold tabular-nums text-amber-300 mt-0.5">
                {stats.completed}
                <span className="text-xs text-slate-400"> / {CRISIS_SCENARIOS.length}</span>
              </div>
            </div>

            {stats.completed > 0 && (
              <button
                onClick={() => {
                  onResetCrisisRun();
                  setActiveIdx(0);
                }}
                title="清空本次穿越净值记录重新挑战"
                className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/5 hover:bg-rose-500/25 hover:border-rose-400/50 px-3 py-2 text-xs font-semibold text-slate-200 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                重开挑战
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 10 场战役横向切换条（手机端流畅横滑不挤字） */}
      <div className="flex overflow-x-auto no-scrollbar items-center gap-1.5 pb-1">
        {CRISIS_SCENARIOS.map((sc, idx) => {
          const rec = crisisResults[sc.id];
          const active = idx === activeIdx;
          return (
            <button
              key={sc.id}
              onClick={() => setActiveIdx(idx)}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                  : rec
                    ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] text-slate-700 dark:text-slate-200 hover:border-blue-500/50'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0A0F1C] text-slate-500 hover:border-blue-500/50'
              }`}
            >
              <span className="font-mono">#{String(idx + 1).padStart(2, '0')}</span>
              {rec ? (
                <span
                  className={`font-mono text-[10px] font-bold px-1.5 py-0.2 rounded ${
                    active
                      ? 'bg-white/20 text-white'
                      : rec.returnPct >= 0
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {rec.returnPct >= 0 ? '+' : ''}
                  {rec.returnPct.toFixed(0)}%
                </span>
              ) : (
                <span className={`text-[10px] ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                  未测
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 主战役推演卡 */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 sm:p-6 shadow-sm space-y-5">
        {/* 顶栏：盲测锁状态或揭晓年份 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-slate-900 dark:bg-blue-600 px-2.5 py-1 font-mono text-xs font-bold text-white">
              {scenario.code} / {CRISIS_SCENARIOS.length}
            </span>
            <span className="rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
              {scenario.blindTag}
            </span>
          </div>

          {savedRecord ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <Eye className="w-3.5 h-3.5" />
              历史档案已解密：{scenario.revealDate}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-500 dark:text-slate-300">
              <EyeOff className="w-3.5 h-3.5 text-amber-500" />
              年份与结局已加密 · 请先盲测决策
            </span>
          )}
        </div>

        {/* 盘面氛围描述 */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#080D18] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-500 mb-1.5 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            当时市场氛围与盘面实况（已脱敏隐去真实年份）
          </div>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
            {scenario.atmosphere}
          </p>
        </div>

        {/* 6 张客观盘面数据快照 */}
        <div>
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
            核心宏观与交易台客观数据快照（决策唯一依据）
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {scenario.metrics.map((m) => (
              <div key={m.label} className={`rounded-xl border p-3 ${toneStyle[m.tone]}`}>
                <div className="text-[11px] opacity-80 font-medium">{m.label}</div>
                <div className="mt-1 font-mono text-xs sm:text-sm font-bold leading-snug">
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4 个决策选项 */}
        <div>
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2.5">
            {savedRecord
              ? '你的历史穿越决策与全策略复盘对比：'
              : '如果你正管理 ¥100 万核心组合，此刻你选择哪种仓位方案？'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {scenario.choices.map((ch, idx) => {
              const isPicked = savedRecord?.choiceIndex === idx;
              const isBest = ch.verdictTag === '顶级风控';
              const revealed = Boolean(savedRecord);

              let cardCls =
                'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0A101D] hover:border-blue-500 hover:bg-blue-500/[0.04] cursor-pointer';
              if (revealed) {
                if (isPicked) {
                  cardCls =
                    ch.returnPct >= 0
                      ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40'
                      : 'border-rose-500 bg-rose-500/10 ring-1 ring-rose-500/40';
                } else if (isBest) {
                  cardCls = 'border-emerald-500/45 bg-emerald-500/[0.04]';
                } else {
                  cardCls = 'border-slate-200 dark:border-slate-800 opacity-75';
                }
              }

              return (
                <button
                  key={idx}
                  disabled={revealed}
                  onClick={() => handleChoose(idx)}
                  className={`text-left rounded-xl border p-4 transition flex flex-col justify-between gap-2.5 ${cardCls}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 h-5 w-5 rounded-full bg-slate-200 dark:bg-slate-800 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-200">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {ch.title}
                        </span>
                      </div>
                      {isPicked && (
                        <span className="shrink-0 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          你的选择
                        </span>
                      )}
                    </div>
                    <div className="mt-2 pl-7 text-xs text-slate-500 dark:text-slate-400">
                      配置拆解：{ch.allocation}
                    </div>
                  </div>

                  {revealed && (
                    <div className="pl-7 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-bold ${verdictBadge[ch.verdictTag]}`}
                        >
                          {ch.verdictTag}
                        </span>
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            ch.returnPct >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          模拟净值 {ch.returnPct >= 0 ? '+' : ''}
                          {ch.returnPct.toFixed(1)}%
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {ch.feedback}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 揭晓真相与大师复盘面板 */}
        {savedRecord && pickedChoice && (
          <div className="rounded-2xl border border-blue-500/35 bg-blue-500/[0.06] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-500/20 pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400">
                  <Sparkles className="w-4 h-4" />
                  历史真相揭晓
                </div>
                <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {scenario.revealTitle}
                </h4>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="rounded-lg bg-white dark:bg-[#0D1321] border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  本场结果：
                  <strong
                    className={`ml-1 font-mono ${
                      pickedChoice.returnPct >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {pickedChoice.returnPct >= 0 ? '+' : ''}
                    {pickedChoice.returnPct.toFixed(1)}%
                  </strong>
                </span>
              </div>
            </div>

            {/* 随后真实跨资产走势矩阵 */}
            <div>
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                {scenario.revealHorizon}：
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                {scenario.realOutcomes.map((o) => (
                  <div
                    key={o.asset}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0D1321] p-3"
                  >
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{o.asset}</div>
                    <div
                      className={`mt-1 flex items-center gap-1 font-mono text-xs sm:text-sm font-bold ${
                        o.dir === 'up'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : o.dir === 'down'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      {o.dir === 'up' ? (
                        <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      ) : o.dir === 'down' ? (
                        <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Minus className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{o.move}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 机构大师复盘心法 */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <Trophy className="w-3.5 h-3.5" />
                  顶级交易台与大师复盘铁律
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-white/70 dark:bg-slate-900/60 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  <BookOpen className="w-3 h-3" />
                  关联框架：{scenario.linkedPrinciple}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-800 dark:text-amber-50 leading-relaxed">
                {scenario.masterLesson}
              </p>
            </div>
          </div>
        )}

        {/* 底部上一场 / 下一场控制条 */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={() =>
              setActiveIdx((prev) => (prev - 1 + CRISIS_SCENARIOS.length) % CRISIS_SCENARIOS.length)
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ChevronLeft className="w-4 h-4" /> 上一场
          </button>

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            所有历史战役战绩自动持久化，并同步计入你的 16 周学习绿格子热力图
          </div>

          <button
            onClick={() => setActiveIdx((prev) => (prev + 1) % CRISIS_SCENARIOS.length)}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white transition"
          >
            下一场战役 <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
