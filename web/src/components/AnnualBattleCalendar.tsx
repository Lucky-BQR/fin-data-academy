import React, { useState } from 'react';
import {
  CalendarDays,
  Landmark,
  FileSpreadsheet,
  Flame,
  Coins,
  AlertTriangle,
  Sparkles,
  ArrowUpRight,
  RotateCcw,
  ClipboardCheck,
} from 'lucide-react';
import { findItemByRelatedCode } from '../data/db';
import type { DataItem } from '../types';

export interface MonthlyBattlePlan {
  month: number; // 1 ~ 12
  shortLabel: string;
  headline: string;
  themeTag: string;
  pitfall: string;
  centralBankAndPolicy: string[];
  earningsAndFlow: string[];
  commoditySeasonality: string[];
  liquidityAndFx: string[];
  relatedCodes: string[];
}

export const ANNUAL_BATTLE_CALENDAR: MonthlyBattlePlan[] = [
  {
    month: 1,
    shortLabel: '开门红',
    headline: '银行信贷“开门红” + 美股 Q4 财报启幕 + A 股业绩预告雷区',
    themeTag: '信贷冲量 · 预告排雷',
    pitfall:
      '1 月 31 日是 A 股年报业绩预告（预亏/大幅下滑/商誉减值）强制披露截止日，月末最后两周严防绩差中小盘突然暴雷！',
    centralBankAndPolicy: [
      '美联储 1 月底 FOMC 议息会议（定调开年降息/加息路径，无点阵图）',
      '美国财政部 1 月底发布 Q1 季度再融资声明 (QRA) 预告发债规模与久期',
      '中国地方两会密集召开，各省市 GDP 增速与基建赤字目标率先落地',
      '中国央行春节前常通过降准、MLF 或大额逆回购平滑跨节现金漏损',
    ],
    earningsAndFlow: [
      '美股 Q4 财报季拉开帷幕（摩根大通等大行率先发榜，随后科技巨头接力）',
      '美股企业回购黑窗期在上半月最严，中下旬财报落地后回购买盘重新释放',
      'A 股 1 月 31 日前强制披露亏损/业绩变动超 50% 的年报预告（避雷关键窗口）',
      '“一月效应”：机构新年新额度重新配置 + 去年底避税抛售的小盘股常现回补',
    ],
    commoditySeasonality: [
      '【铁矿石】西澳气旋飓风季 + 巴西雨季开始影响发货，叠加中国钢厂春节前补库，矿价易偏强',
      '【黄金】中国春节前金饰备货旺季，上海金溢价往往处于全年较高水平',
      '【原油/天然气】北半球隆冬取暖需求高峰，密切跟踪欧美寒潮与 EIA 天然气库存降幅',
      '【农产品】南美（巴西/阿根廷）大豆进入关键灌浆与早熟收割期，紧盯南美降雨',
    ],
    liquidityAndFx: [
      '中国商业银行“早投放、早收益”，1 月新增人民币贷款与社融常创全年最高单月天量',
      '个人每年 5 万美元购汇额度 1 月 1 日刷新，短期影响离岸人民币供需情绪',
      '春节前夕企业发年终奖与居民提现（M0 激增），资金利率 R007 易现季节性抬升',
    ],
    relatedCodes: ['US10Y', 'DR007', 'SHFE-AU', 'DCE-I'],
  },
  {
    month: 2,
    shortLabel: 'QRA/春躁',
    headline: '春节错位数据真空期 + 财政部 QRA 定调 + MSCI 季度调样',
    themeTag: '数据真空 · 题材博弈',
    pitfall:
      '中国 1~2 月经济数据（CPI/进出口/社融）受春节错位扰动极大，切忌用单月同比直接做线性外推，必须合并 1~2 月均值看趋势！',
    centralBankAndPolicy: [
      '美国财政部月初正式落地 Q1 QRA 长短债发债比例，直接牵动 10Y 美债期限溢价',
      '全国两会前政策预期升温，发改委与财政部酝酿年度赤字与超长期特别国债安排',
      '美国公布 1 月 CPI 年度权重调整与季调因子更新，常引发通胀超预期波动',
    ],
    earningsAndFlow: [
      '美股 Q4 财报季进入中后段（AI 算力龙头英伟达财报常成为全球科技情绪分水岭）',
      'MSCI 季度指数评审结果公布并于 2 月底生效，尾盘集合竞价出现被动资金放量异动',
      'A 股进入年报披露前的“春季躁动”窗口：宏观数据少、流动性宽裕，成长/主题弹性大',
    ],
    commoditySeasonality: [
      '【黑色系（螺纹/焦煤）】春节期间工地停工、钢厂累库，重点观察节后复工速度与表观消费斜率',
      '【大豆/豆粕】巴西大豆大面积收割上市，南美丰产贴水压力开始传导至芝加哥 CBOT 与连粕',
      '【原油】欧美炼厂开始进入春季检修前奏，汽油裂解价差逐步接棒取暖油',
      '【生猪】春节消费高峰结束进入传统需求淡季，猪价常面临季节性回落测试',
    ],
    liquidityAndFx: [
      '节后现金 (M0) 从居民手中大量回流银行体系，银行间流动性通常由紧转松',
      '美国居民开始陆续提交退税申报，TGA 账户余额波动加大',
      '关注日本“春斗”劳资薪资谈判初步风声，决定 3 月日本央行是否加息及日元套息流向',
    ],
    relatedCodes: ['DXY', 'USDJPY', 'CSI300', 'SHFE-RB'],
  },
  {
    month: 3,
    shortLabel: '两会/四巫',
    headline: '中国两会定调赤字 + 美联储点阵图 + 日本春斗 + 季末四巫日',
    themeTag: '政策明牌 · 季末大考',
    pitfall:
      '3 月中下旬叠加美股“四巫日”与月末银行 MPA 考核，期权 Gamma 剧烈释放叠加密集资金跨季，高波动日切忌追涨杀跌！',
    centralBankAndPolicy: [
      '中国全国两会（3 月上旬）：公布全年 GDP 目标、财政赤字率、专项债与特别国债额度',
      '美联储 3 月 FOMC 议息会议并发布全年首份经济预测摘要 (SEP) 与利率点阵图',
      '日本大型企业“春斗”薪资涨幅结果出炉，直接决定日本央行 (BOJ) 紧缩步伐',
    ],
    earningsAndFlow: [
      '3 月第三个周五：美股 Q1「四巫日」(Quadruple Witching)，股指与个股期权期货同日到期放巨量',
      '3 月中旬起美股进入 Q1 财报前企业股票回购静默黑窗期，少了一大托盘买家',
      '港股与 A 股权重核心公司密集发布年报与分红方案，高股息策略开始预热除权逻辑',
    ],
    commoditySeasonality: [
      '【铜/铝/螺纹】“金三银四”传统施工旺季启动，观察铜社会库存与螺纹钢去库拐点',
      '【天然气】北半球采暖季尾声，欧美天然气库存触底定型，转向夏季补库定价',
      '【农产品】3 月底美国农业部 (USDA) 公布重磅《种植意向报告》，决定玉米/大豆全年种植面积博弈',
      '【白糖】巴西中南部新榨季临近开榨，全球食糖供应焦点从印度/泰国转向巴西',
    ],
    liquidityAndFx: [
      '季末 3 月 31 日：中国银行面临一季度 MPA 考核，非银资金利率 R007 与 DR007 利差季节性走阔',
      '日本 3 月 31 日为财年结算日，日本本土机构汇回海外资金常在 3 月中下旬阶段性撑托日元',
      '月末最后一周全球养老金/均衡基金季度再平衡（股涨太多则卖股买债，反之亦然）',
    ],
    relatedCodes: ['US10Y', 'USDJPY', 'SHFE-CU', 'VIX'],
  },
  {
    month: 4,
    shortLabel: '财报决战',
    headline: 'A 股“四月决断”年报一季报大考 + 美国 4·15 报税抽水 + 政治局会议',
    themeTag: '业绩证伪 · 报税抽水',
    pitfall:
      '4 月是 A 股全年“业绩证伪”最惨烈的月份（俗称四月决断）！4 月 30 日前年报+一季报全数交卷，纯讲故事无现金流的高估值题材往往遭机构集中出清。',
    centralBankAndPolicy: [
      '4 月底中共中央政治局会议：一季度经济数据盘点后的首场最高层定调会议，校准全年稳增长力度',
      'IMF 与世界银行春季年会发布《全球经济展望》，更新各国债务与增速预测',
      '美国财政部 4 月底公布 Q2 季度再融资声明 (QRA) 借款规模预估',
    ],
    earningsAndFlow: [
      'A 股 4 月 30 日为全部上市公司年报与 Q1 季报法定披露大限，微盘/ST 退市风险高发期',
      '美股 Q1 财报季中旬启幕，华尔街高度关注企业利润率韧性与 AI 资本开支 (CapEx) 指引',
      '美股企业回购黑窗期在 4 月下旬随财报披露完毕逐步解禁，买盘回归',
    ],
    commoditySeasonality: [
      '【原油/成品油】北美炼厂春检收尾，开工率爬升备战 5 月底阵亡将士纪念日开启的驾驶季',
      '【铜/建筑钢材】中国制造业 PMI 与基建施工旺季峰值验证，决定周期股成色',
      '【美豆/玉米】美国中西部主产区开始春播，土壤墒情与降雨延误成为首个天气炒作点',
      '【动力煤】北方供暖全面停炉进入传统电煤消费淡季，港口煤价常面临季节性寻底与大秦线春季检修博弈',
    ],
    liquidityAndFx: [
      '4 月 15 日美国联邦个人与企业所得税申报大限：巨额税款涌入财政部 TGA 账户，短期直接抽干银行准备金！',
      '中国 4 月为季度缴税大月（企业所得税+增值税），下旬常出现短期资金面偏紧',
    ],
    relatedCodes: ['TGA', 'CN10Y', 'CSI1000', 'CL'],
  },
  {
    month: 5,
    shortLabel: '五穷/OPEC',
    headline: '美股“Sell in May”窗口 + 港股分红购汇前奏 + 能源与农作物播种',
    themeTag: '季节换挡 · 产区博弈',
    pitfall:
      '“Sell in May and Go Away” 并非铁律（在 AI 或宽松牛市中经常踏空），但它提醒你在财报真空期来临后，市场更容易受宏观数据与地缘消息主导而放大震荡！',
    centralBankAndPolicy: [
      '美联储 5 月初 FOMC 会议 + 美国财政部 Q2 QRA 发债久期明细正式公布',
      '中国央行关注 4 月社融季节性“小月”后是否通过 LPR 或结构性工具护航',
      'OPEC+ 往往在 5 月底至 6 月初召开半年度部长级会议，决定下半年原油减产配额',
    ],
    earningsAndFlow: [
      'A 股财报季结束进入长达 2 个月的业绩真空期，主线切换至高频景气度与产业政策催化',
      'MSCI 半年度大调整（5 月底生效），纳入/剔除标的规模大于 2/8 月季度调样',
      '美股企业回购窗口全面打开，成为 5 月美股重要下档支撑力量',
    ],
    commoditySeasonality: [
      '【原油/汽油】5 月底美国阵亡将士纪念日标志着北美夏季自驾出行高峰正式开幕，汽油裂解走强',
      '【美豆/玉米】USDA 5 月首次发布新年度全球供需平衡表 (WASDE)，奠定全年农作物库存消费比基调',
      '【电煤】南方气温开始攀升，电厂提前启动迎峰度夏补库招标，煤价往往在 5 月下旬企稳抬头',
      '【纯碱/玻璃】地产竣工链检验期叠加碱厂夏季集中检修计划公布',
    ],
    liquidityAndFx: [
      '港股中资蓝筹进入 6~8 月集中派息季前奏，中资企业在岸购汇换港币需求开始酝酿，对人民币形成季节性压力',
      '5 月中国财政缴税规模仍偏高，但发债节奏通常开始提速，密切关注政府债净融资',
    ],
    relatedCodes: ['HSI', 'USDCNH', 'CL', 'ZC'],
  },
  {
    month: 6,
    shortLabel: '年中大考',
    headline: '年中银行流动性大考 + 美联储点阵图更新 + 指数半年度大调样',
    themeTag: '半年度考 · 分红购汇',
    pitfall:
      '6 月下旬同时汇聚银行半年度考核、港股巨额分红购汇与美股四巫日，短期利率和汇率波动往往大幅放大，切勿误把跨季流动性紧张当成央行收紧货币！',
    centralBankAndPolicy: [
      '美联储 6 月 FOMC 议息会议并发布新版点阵图，校正下半年降息次数预期',
      '欧洲央行 (ECB) 与瑞士/加拿大等 G10 央行年中政策路径常在此月出现分化',
      '中国陆家嘴论坛（6 月中旬）历来是央行、金监与证监会释放重大金融改革信号的高光舞台',
    ],
    earningsAndFlow: [
      '沪深 300、中证 500、中证 1000、科创 50 等核心 A 股指数 6 月中旬半年度大调样生效',
      '6 月第三个周五：美股 Q2「四巫日」+ 富时罗素 (Russell) 年度指数大重构（全年单日最大尾盘成交量之一！）',
      '6 月中旬美股再度进入 Q2 财报前回购静默黑窗期',
    ],
    commoditySeasonality: [
      '【美豆/玉米】6 月底 USDA《实际种植面积与季度库存报告》堪比农产品“非农夜”，常引发瞬间涨跌停！',
      '【铝/工业硅】中国西南（云南/四川）进入丰水期，水电电价大幅下降，电解铝与工业硅复产提速压制成本端',
      '【动力煤】南方梅雨季结束后高温迅速接棒，水电出力强弱成为煤价涨跌核心胜负手',
      '【生猪】梅雨高温季生猪出栏体重下降、疫病风险上升，常催化下半年猪价预期',
    ],
    liquidityAndFx: [
      '6 月 30 日中国商业银行半年末 MPA 考核 + 理财资金回表，跨季 R007 资金利率季节性冲高',
      '港股中资大行与科技巨头集中分红派息高峰（6~7 月），集中购汇阶段性施压在岸人民币汇率',
      '6 月 15 日为美国企业季度缴税日，抽离部分美元流动性',
    ],
    relatedCodes: ['DR007', 'USDCNH', 'CSI300', 'SHFE-AL'],
  },
  {
    month: 7,
    shortLabel: '天气/政治局',
    headline: '美豆玉米“天气市”核心月 + 7 月政治局会议 + 科技股中报大考',
    themeTag: '天气博弈 · 下半年定调',
    pitfall:
      '7~8 月是欧美交易员传统暑期休假季，盘面深度（流动性）变薄，一旦遭遇突发通胀/非农数据或央行意外，极易引发类似 2024 年 8 月 5 日的放大版闪崩！',
    centralBankAndPolicy: [
      '7 月底中共中央政治局会议：下半年中国宏观政策、财政发力与地产/资本市场定调的头号风向标',
      '美联储 7 月底 FOMC 会议（通常为 9 月行动铺路并释放措辞微调信号）',
      '美国财政部 7 月底公布 Q3 QRA 发债规模与久期指引',
    ],
    earningsAndFlow: [
      '美股 Q2 财报季全面爆发（七巨头云计算增速、AI 商业化 ROI 与资本开支成绝对焦点）',
      'A 股 7 月 15 日前创业板/主板有条件披露中报业绩预告，绩优成长股率先走强',
      '美股企业回购黑窗期在 7 月下旬解除，且历史上 7 月上半月常为标普季节性较强窗口',
    ],
    commoditySeasonality: [
      '【美豆/美玉米】全年最核心的“天气市”！玉米授粉与大豆开花期若遇美国中西部高温干旱，极易引爆逼空行情',
      '【动力煤/天然气】北半球盛夏制冷用电高峰（迎峰度夏），日耗飙升测试电厂库存底线',
      '【电解铝/工业硅】云南水电满发丰水期中段，供给端释放最充沛',
      '【原油】北美驾驶季峰值 + 大西洋飓风季升温，墨西哥湾钻井平台随时面临停产扰动',
    ],
    liquidityAndFx: [
      '港股分红购汇高峰延续至 7 月中旬，下旬后人民币季节性贬值压力通常显著缓解',
      '中国 7 月为季度大税期，叠加上半年财政结余节奏，关注地方专项债发行提速',
    ],
    relatedCodes: ['NDX', 'ZS', 'CN10Y', 'CL'],
  },
  {
    month: 8,
    shortLabel: '杰克逊霍尔',
    headline: 'Jackson Hole 全球央行年会 + A 股中报大考 + 暑期薄流动性防闪崩',
    themeTag: '央行转向 · 薄盘防闪',
    pitfall:
      '8 月欧美机构休假导致订单簿极薄、做市商风控收紧，历史多次黑天鹅闪崩（如 2015.8、2024.8.5）发生在 8 月！切忌高杠杆裸奔，务必留出抗闪崩安全垫。',
    centralBankAndPolicy: [
      '8 月下旬「Jackson Hole 全球央行年会」：美联储主席主题演讲历来是重大货币周期转向的官宣舞台（如 2022 鹰派锤击、2024 鸽派定调降息）',
      '美国劳工部 (BLS) 公布年度非农就业基准初步修订，可能一次性重塑市场对就业强弱的认知',
    ],
    earningsAndFlow: [
      'A 股与港股 8 月 31 日前全部披露完毕中报（半年报），上半年盈利真实兑现度全面大清洗',
      'MSCI 季度调样 8 月底生效；美股零售巨头（沃尔玛/家得宝）发布财报，直接透视美国底层居民消费韧性',
      'A 股中报期业绩雷与下修盈利预测集中释放，估值锚逐步切向次年预期',
    ],
    commoditySeasonality: [
      '【大豆】8 月是美豆结荚灌浆定产最后关键期，天气溢价在下旬往往开始随丰产明朗而回吐',
      '【原油】北美夏季驾驶季接近尾声，炼厂准备转产冬季配方油，成品油裂解价差常自高位回落',
      '【黄金】印度排灯节及秋季婚庆季前金商开始逐步备货，现货实盘需求托底',
      '【铜/建材】中国高温多雨淡季尾声，提前交易 9~10 月“金九银十”补库预期',
    ],
    liquidityAndFx: [
      '8~9 月通常是中国地方政府专项债全年发行加速冲刺期，抽水与财政支出的时间差直接牵动长债收益率',
      '日本央行 7 月底会议后的余波叠加暑期薄流动性，需重点盯紧 USD/JPY 汇率与日元套息平仓警报',
    ],
    relatedCodes: ['VIX', 'USDJPY', 'XAUUSD', 'HY_OAS'],
  },
  {
    month: 9,
    shortLabel: '九月魔咒',
    headline: '美股历史最弱“九月魔咒” + 超级央行周点阵图 + 四巫日与双节',
    themeTag: '季节承压 · 超级央行周',
    pitfall:
      '过去近百年统计中，9 月是标普 500 平均回报最低、波动显著放大的月份（多重叠加：回购黑窗、共同基金财年结账避税、季末缴税、暑期归来调仓），切记提前控仓！',
    centralBankAndPolicy: [
      '9 月中旬「超级央行周」：美联储 (含新点阵图)、欧央行、英央行、日本央行密集落地，决定四季度主基调',
      '美国 9 月 30 日为联邦政府财年结束日，国会拨款僵局与“政府停摆”闹剧常在 9 月下旬上演',
      '中国 9 月底通常围绕稳增长目标与四季度冲刺出台增量宏观组合拳（如 2024.9.24）',
    ],
    earningsAndFlow: [
      '9 月中旬美股进入 Q3 财报前回购黑窗期，失去最大边际买盘',
      '9 月第三个周五：美股 Q3「四巫日」+ 标普 500 季度调样',
      '大量美国共同基金财年截至 9 月 30 日，提前开展盈利锁定与亏损头寸清仓',
    ],
    commoditySeasonality: [
      '【黑色/有色】“金九银十”施工旺季开启，重点核对工地资金到位率与五大钢材去库速度',
      '【原油】欧美炼厂启动秋季集中检修，原油进料需求季节性转弱',
      '【美豆/玉米】北美新季作物开始收割上市，传统“收割低点 (Harvest Low)”供应压力来袭',
      '【天然气】欧洲与美国注气入库收官冲刺，关注冬季拉尼娜/厄尔尼诺气象预警',
    ],
    liquidityAndFx: [
      '中国 9 月底叠加季末 MPA 考核 + 国庆长假前 7~10 天居民提现备付，跨季跨节资金需求最旺',
      '美国 9 月 15 日企业季度缴税大日，抽离银行体系准备金',
      '出口商在国庆长假前常集中结汇，阶段性支撑人民币汇率',
    ],
    relatedCodes: ['SPX', 'US10Y', 'CSI300', 'SHFE-RB'],
  },
  {
    month: 10,
    shortLabel: 'Q3财报/收割',
    headline: '美股 Q3 财报与次年预期切换 + A 股三季报 + 美国大选冲刺月',
    themeTag: '估值切换 · 波动高发',
    pitfall:
      '10 月既是历史大崩盘高发月（1929/1987/2008 均在 10 月），也是全年“黄金底部”高频诞生地（如 2022.10、2023.10）——别被恐慌甩下车，盯紧 HY OAS 与 QRA 抄底信号！',
    centralBankAndPolicy: [
      '美国财政部 10 月底发布 Q4 季度再融资声明 (QRA) 预估（2023.10 底正是 QRA 扭转美债破 5% 崩盘！）',
      '美国大选年（每 4 年）10 月为最后冲刺与民调剧烈摇摆期，关税/赤字/能源“大选交易”达到白热化',
      '中国 10 月下旬三季度 GDP 公布，市场开始提前博弈年底中央经济工作会议定调',
    ],
    earningsAndFlow: [
      'A 股 10 月 31 日前完成全部三季报披露，全年业绩基本定型，机构开始启动“估值切换”（按明年 PE 定价）',
      '美股 Q3 财报季中下旬高潮，企业回购黑窗期于月底解除，年底最大买盘即将回归',
      '美国公募共同基金 10 月 31 日前为传统“亏损抵税抛售 (Tax-Loss Harvesting)”大限，弱势股易遭超跌抛压',
    ],
    commoditySeasonality: [
      '【农产品】北美大豆玉米收割过半，传统季节性低点往往在 10 月中旬构筑，随后转入南美播种天气博弈',
      '【原油/柴油】炼厂秋检尾声，北半球冬季柴油/取暖油需求开始抬头',
      '【黄金】印度排灯节 (Diwali) 购金高峰落地，实物黄金买盘创下半年峰值',
      '【工业硅/电解铝】云南/四川即将由丰水期切入平枯水期，西南电力成本上行预期抬头',
    ],
    liquidityAndFx: [
      '中国国庆长假后现金回流，叠加 10 月季度缴税大月，资金面先松后紧',
      '外贸企业四季度出口结汇季节性开始逐步回暖',
    ],
    relatedCodes: ['SPX', 'HY_OAS', 'XAUUSD', 'ZS'],
  },
  {
    month: 11,
    shortLabel: '回购/冬季',
    headline: '美股回购火力全开 + 美国大选落地 + 北半球能源冬季行情',
    themeTag: '最强季节 · 业绩真空',
    pitfall:
      '11 月底中国债市与公募基金进入年度业绩冲刺与排名锁定阶段，公募抱团股与机构重仓债容易出现非基本面调仓博弈（如 2022.11 债市冲击）。',
    centralBankAndPolicy: [
      '美联储 11 月初 FOMC 会议 + 美国大选（偶数年的 11 月第一个周二，影响未来 4 年财政与关税周期）',
      '美国财政部月初正式落地 Q4 QRA 久期供给安排',
      '中国全国人大常委会双月例会（常涉及化债限额、预算调整等重大财政法案落地）',
    ],
    earningsAndFlow: [
      '11 月是美股全年统计胜率最高、企业回购买盘最凶猛的黄金月（11~12 月常现“年底拉升”）',
      'MSCI 半年度大调整（11 月底生效），被动指数资金大规模换仓',
      'A 股进入长达 4 个月（至次年 3 月）的财报真空期，成长风格与跨年政策主题活跃度上升',
      '美国感恩节“黑色星期五”与“网购星期一”消费数据成为全球零售与跨境电商晴雨表',
    ],
    commoditySeasonality: [
      '【天然气】欧美正式进入冬季取暖去库期，11 月极寒天气预报常引爆天然气单周暴涨 20%+',
      '【工业硅/电解铝】西南正式步入枯水期，水电涨价抬高成本底线并倒逼高耗能产能减产',
      '【螺纹/铁矿】中国北方天气转冷工地陆续停工进入建筑淡季，市场焦点切换为“冬储定价”与明年政策预期',
      '【动力煤】北方全面正式供暖，电厂日耗攀升启动冬季保供行情',
    ],
    liquidityAndFx: [
      '年末财政支出加速投放（财政存款大幅下降转化为商业银行超储），对国内流动性形成显著补血',
      '临近年底银行理财与机构资管产品预防赎回，倾向增持流动性好的短债与存单',
    ],
    relatedCodes: ['NDX', 'NG', 'SHFE-AL', 'CN10Y'],
  },
  {
    month: 12,
    shortLabel: '收官/定调',
    headline: '中央经济工作会议 + 美联储年度收官点阵图 + 年末调样与流动性博弈',
    themeTag: '跨年定调 · 圣诞薄盘',
    pitfall:
      '12 月下旬欧美进入圣诞新年假期，全球外汇、黄金与美债流动性骤降，同时 A 股/美股叠加机构年底结账排名与个税避税抛售，切勿在流动性枯竭日重仓博弈短线噪音！',
    centralBankAndPolicy: [
      '中共中央政治局会议（12 月上旬）与「中央经济工作会议」（12 月中旬）：一锤定音明年财政赤字、货币基调与核心产业主线！',
      '美联储 12 月中旬年度收官 FOMC 会议 + 更新次年最新利率点阵图与经济预测',
      '日本央行与欧洲央行年底最后一次议息定调明年跨年利差格局',
    ],
    earningsAndFlow: [
      '12 月中旬：沪深 300 / 中证 500 / 中证 1000 / 科创 50 半年度调样正式生效',
      '12 月第三个周五：全年最后一个美股「四巫日」+ 纳斯达克 100 年度成分股重排',
      '美股 12 月中旬再次进入 Q4 财报前回购静默黑窗；个人投资者在 12 月 31 日前完成亏损抵税卖盘，随后常出现“圣诞老人行情 (Santa Rally)”',
    ],
    commoditySeasonality: [
      '【黄金】每年 12 月下旬至次年 1 月是黄金近 20 年胜率最高的传统季节性旺季（中印春节/婚庆实物补库+新年配置盘）',
      '【铁矿石/螺纹】钢厂启动春节前原材料补库与建材冬储博弈，宏观会议预期主导盘面',
      '【天然气/取暖油】冬季耗气核心高峰月，紧盯欧美极地涡旋气象模型变化',
      '【铜】年度铜精矿长单加工费 (TC/RC) 谈判尘埃落定，揭示来年全球铜矿紧缺程度',
    ],
    liquidityAndFx: [
      '中国 12 月末：全年最重磅的财政集中投放（万亿级财政存款下放）对冲年终跨年 MPA 考核，常出现资金面“先紧后松”与债市抢跑“配置牛”',
      '中国外贸企业年底冲刺结汇发奖金，人民币在 12 月往往具备季节性结汇韧性',
      '欧美银行年底 G-SIB 监管打分日（12 月 31 日）：欧洲与华尔街大行极力压缩表内拆借规模，常导致跨年 SOFR 与交叉货币基差短期飙升！',
    ],
    relatedCodes: ['SOFR', 'XAUUSD', 'CN10Y', 'CSI300'],
  },
];

interface AnnualBattleCalendarProps {
  onSelectItem: (item: DataItem) => void;
  onStartMonthReview?: (plan: MonthlyBattlePlan) => void;
}

export const AnnualBattleCalendar: React.FC<AnnualBattleCalendarProps> = ({
  onSelectItem,
  onStartMonthReview,
}) => {
  const currentMonth = new Date().getMonth() + 1;
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);

  const plan =
    ANNUAL_BATTLE_CALENDAR.find((m) => m.month === selectedMonth) || ANNUAL_BATTLE_CALENDAR[0];

  const handleJumpCode = (code: string) => {
    const target = findItemByRelatedCode(code);
    if (target) onSelectItem(target);
  };

  return (
    <div className="space-y-4">
      {/* 1~12 月作战月历选择器 */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-emerald-500" />
              全年 1~12 月全球金融、央行窗口与大宗商品硬核作战日历
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              机构交易台案头必备季节性规律：一屏总览每月央行/QRA 窗口、财报回购黑窗、10 大商品季节性与中美资金面暗流。
            </p>
          </div>
          {selectedMonth !== currentMonth && (
            <button
              onClick={() => setSelectedMonth(currentMonth)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              回到本月 ({currentMonth}月)
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
          {ANNUAL_BATTLE_CALENDAR.map((m) => {
            const isSelected = m.month === selectedMonth;
            const isNow = m.month === currentMonth;
            return (
              <button
                key={m.month}
                onClick={() => setSelectedMonth(m.month)}
                className={`relative rounded-xl border px-2 py-2 text-center transition ${
                  isSelected
                    ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                    : isNow
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:border-blue-500'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] text-slate-700 dark:text-slate-300 hover:border-blue-500/50'
                }`}
              >
                {isNow && (
                  <span
                    className={`absolute -top-1.5 right-1 rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
                      isSelected ? 'bg-amber-400 text-slate-950' : 'bg-emerald-500 text-white'
                    }`}
                  >
                    本月
                  </span>
                )}
                <div className="font-mono text-sm font-bold leading-tight">{m.month}月</div>
                <div
                  className={`mt-0.5 text-[10px] truncate ${
                    isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {m.shortLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 当月主线总指挥横幅 */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-[#101E3A] to-[#0B1120] p-4 sm:p-5 text-white shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-blue-500 px-2.5 py-1 font-mono text-xs font-bold text-white">
              {String(plan.month).padStart(2, '0')} 月作战清单
            </span>
            {plan.month === currentMonth && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                当前所处月份
              </span>
            )}
            <span className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-0.5 text-xs text-cyan-200 font-semibold">
              {plan.themeTag}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400">关联核查：</span>
            {plan.relatedCodes.map((code) => (
              <button
                key={code}
                onClick={() => handleJumpCode(code)}
                className="inline-flex items-center gap-0.5 rounded-md bg-white/10 hover:bg-blue-500/40 border border-white/15 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-200 transition"
              >
                {code}
                <ArrowUpRight className="w-3 h-3" />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h4 className="text-base sm:text-xl font-bold leading-snug">{plan.headline}</h4>
          {onStartMonthReview && (
            <button
              onClick={() => onStartMonthReview(plan)}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow transition"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              写入 {plan.month} 月复盘日志 →
            </button>
          )}
        </div>

        <div className="rounded-xl border border-amber-400/35 bg-amber-500/15 p-3 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-100 leading-relaxed">
            <strong className="text-amber-300">本月头号排雷警报：</strong>
            {plan.pitfall}
          </div>
        </div>
      </div>

      {/* 四大作战维度的 2×2 机构矩阵 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. 央行议息、财政 QRA 与宏观窗口 */}
        <div className="rounded-xl border border-blue-500/30 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="h-8 w-8 rounded-lg bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                01 · 央行议息、财政 QRA 与政策主窗口
              </div>
              <div className="text-[11px] text-slate-500">全球与国内利率、赤字与货币水龙头</div>
            </div>
          </div>
          <ul className="space-y-2">
            {plan.centralBankAndPolicy.map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed"
              >
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 2. 财报季、回购黑窗、四巫日与调样 */}
        <div className="rounded-xl border border-purple-500/30 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="h-8 w-8 rounded-lg bg-purple-500/15 text-purple-500 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                02 · 财报大考、回购黑窗、四巫日与调样
              </div>
              <div className="text-[11px] text-slate-500">股权微观结构、被动资金与筹码共振</div>
            </div>
          </div>
          <ul className="space-y-2">
            {plan.earningsAndFlow.map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed"
              >
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-purple-500 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 3. 全球 10 大商品硬核季节性 */}
        <div className="rounded-xl border border-amber-500/30 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="h-8 w-8 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                03 · 全球大宗商品硬核季节性必盯品种
              </div>
              <div className="text-[11px] text-slate-500">天气产区、检修旺季、丰枯水期与补库规律</div>
            </div>
          </div>
          <ul className="space-y-2">
            {plan.commoditySeasonality.map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed"
              >
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 4. 中美资金面、税期与汇率季节性 */}
        <div className="rounded-xl border border-emerald-500/30 bg-white dark:bg-[#0D1321] p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                04 · 中美资金面、税期考核与汇率暗流
              </div>
              <div className="text-[11px] text-slate-500">MPA 考核、TGA 缴税、港股分红与结汇潮</div>
            </div>
          </div>
          <ul className="space-y-2">
            {plan.liquidityAndFx.map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed"
              >
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 底部使用心法 */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090E1A] px-4 py-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Sparkles className="w-4 h-4 text-blue-500 shrink-0" />
        <span>
          <strong className="text-slate-700 dark:text-slate-200">复盘用法建议：</strong>
          每月月初做月度复盘时，先打开本页核对当月「排雷警报 + 四宫格日历」，避免把纯季节性资金扰动（如 4·15 报税、6 月分红购汇、季末 MPA）误读为宏观基本面反转！
        </span>
      </div>
    </div>
  );
};
