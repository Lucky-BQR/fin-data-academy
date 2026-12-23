import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Compass,
  Sparkles,
  Keyboard,
  Smartphone,
  Cpu,
  Layers,
  Clock,
  ShieldCheck,
  ArrowUpRight,
  HelpCircle,
} from 'lucide-react';
import type { NavTab } from '../types';

interface UserGuideModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateTab: (tab: NavTab) => void;
  onNavigateChapter: (chapterId: string) => void;
  onOpenSearch: () => void;
  onOpenBackup: () => void;
}

type GuideSection = 'start' | 'roadmap' | 'modules' | 'daily' | 'sync' | 'survival';

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  open,
  onClose,
  onNavigateTab,
  onNavigateChapter,
  onOpenSearch,
  onOpenBackup,
}) => {
  const [sec, setSec] = useState<GuideSection>('start');

  if (!open) return null;

  const jumpTab = (tab: NavTab) => {
    onNavigateTab(tab);
    onClose();
  };

  const jumpChapter = (cid: string) => {
    onNavigateChapter(cid);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4">
      <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0D1321] shadow-2xl">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5 bg-slate-50/80 dark:bg-[#090E1A]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shrink-0">
              <HelpCircle className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                FinData Terminal v20.0 · 全站详细使用指南（52周学院 + 85+全市场基金组合版）
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                专为零基础小白到买方进阶打造的 3 分钟上手手册与 4 阶段通关路线
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="关闭使用指南"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 6 大指南目录标签（手机横滑不换行） */}
        <div className="flex overflow-x-auto no-scrollbar items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-2 bg-white dark:bg-[#0B111E]">
          {(
            [
              ['start', '1. 极速上手', Sparkles],
              ['roadmap', '2. 4阶段学法', Compass],
              ['survival', '3. 查数据与防骗', ShieldCheck],
              ['modules', '4. 10大板块', Layers],
              ['daily', '5. 节奏快捷键', Clock],
              ['sync', '6. 离线与迁移', Smartphone],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setSec(id)}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                sec === id
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {label}
            </button>
          ))}
        </div>

        {/* 正文滚动区 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
          {sec === 'start' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4 space-y-1.5">
                <div className="font-bold text-amber-700 dark:text-amber-300 text-sm">
                  一句话看懂这个网站：它是你的“私人买方研究学院 + 实战沙盘”
                </div>
                <p>
                  这不是实时盯盘软件，而是一座汇集 <strong>13 卷 52 篇深度专著（每周 1 篇刚好学满一年）· 27 大专题 908 条数据百科 · 300 道真题 · 独立「基金估值与组合台」· 独立「量化交易学院」· 12 场危机盲测</strong> 的终身学习终端。纯静态零后台，绝不上传任何个人隐私，完全免费、支持断网离线使用！
                </p>
              </div>

              <div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-2.5">
                  先认准顶部 4 个“每天必用提效神器”：
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">① 全局聚合秒搜 (Ctrl + K)</span>
                      <button
                        onClick={() => {
                          onClose();
                          onOpenSearch();
                        }}
                        className="text-[11px] font-bold text-blue-500 hover:underline inline-flex items-center gap-0.5"
                      >
                        立即体验 <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      看财报或新闻遇到不懂的词（如 <code>合同负债</code>、<code>商誉</code>、<code>US10Y</code>、<code>半导体</code>、<code>30年国债</code>），按 <code>Ctrl+K</code> 一秒搜遍 52 篇专著、908 条百科、85+ 基金超市与所有实战工具！
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-1.5">
                    <div className="font-bold text-slate-900 dark:text-white">② 四套高定主题一键切换</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      右上角可在 <strong>曜石金 / 钛蓝台 / 瓷白 / 暖纸</strong> 之间秒切。周末长时间看长文强烈建议切 <strong>「暖纸（经济学人护眼纸感）」</strong>，极度舒服不费眼！
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-1.5">
                    <div className="font-bold text-slate-900 dark:text-white">③ 顶部 16 全球宏观脉搏条</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      每周六由 GitHub Actions 自动刷新全球 16 个核心定价锚（美债 10Y、美元、黄金、中债等）。<strong>点击任意指标，右侧直接滑出百科深度拆解抽屉！</strong>
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">④ 一键备份、同步与导出电子书</span>
                      <button
                        onClick={() => {
                          onClose();
                          onOpenBackup();
                        }}
                        className="text-[11px] font-bold text-emerald-500 hover:underline inline-flex items-center gap-0.5"
                      >
                        打开中心 <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      换电脑或手机时，通过「跨端同步码」或 <code>.json</code> 文件 1 秒迁移所有打卡、笔记、错题与复盘日志，还能随时一键导出 Markdown 笔记与全本 12 卷电子书。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {sec === 'roadmap' && (
            <div className="space-y-3">
              <p className="text-slate-600 dark:text-slate-300">
                全站干货足够扎实学 6~12 个月！如果你是零基础小白，<strong>千万不要上来乱点</strong>，按下面 4 阶段推进最顺滑、最有成就感：
              </p>

              {[
                {
                  stage: '阶段 1 · 第 1~2 周（小白必走第一站！）',
                  title: '零基础读穿三张财务报表 + 3 天摸透行业 + 分析公司护城河',
                  color: '#EC4899',
                  steps: [
                    '先精读「深度学院 → 卷十二 (Ch45~Ch48)」：用开奶茶店大白话读透资产负债表、利润表、现金流 8 象限、行研 7 步法与 5 大真假护城河；',
                    '打开「学习路线与复盘 → 现金流8象限 & 1页投研备忘录」，拿茅台、招行、神华或宁德时代实操一遍；',
                    '随时用 Ctrl+K 查表 25（财报与行研入门 32 条）与第 21~22 组易混科目对比。',
                  ],
                  ctaLabel: '立即从第 45 篇零基础财报开读',
                  onCta: () => jumpChapter('ch45'),
                },
                {
                  stage: '阶段 2 · 第 3~5 周',
                  title: '跟读 6 大行业真龙头财报解剖 + 建立全球宏观水龙头大局观',
                  color: '#3B82F6',
                  steps: [
                    '读「卷十一 (Ch41~Ch42)」：亲眼看买方如何一行行拆解招行/神华/茅台/英伟达/百济/紫金/宁德；',
                    '在「全球作战地图」切换 5 大图层，再读「卷一 (Ch01~Ch05)」打通美债/美元/社融水龙头与指数/ETF 暗坑；',
                    '去「横向对比台」刷完前 10 组高频易混对照（中证1000 vs 国证1000、全收益 vs 价格指数等）。',
                  ],
                  ctaLabel: '去读第 41 篇龙头财报逐行解剖',
                  onCta: () => jumpChapter('ch41'),
                },
                {
                  stage: '阶段 3 · 第 6~10 周',
                  title: '搭建个人大类资产配置底座 + 12 场历史危机盲测穿越',
                  color: '#10B981',
                  steps: [
                    '选读卷三（货币周期）、卷五（机构博弈）、卷六（大类配置与行为金融）、卷九（REITs/转债/数据防骗）；',
                    '去「量化精算实验室」实测全天候 4 次危机压力测试与逆向 DCF，打印 24 条核心公式墙；',
                    '去「闪卡·题库·危机」挑战 12 场历史危机盲测穿越，并在月末写下你的第 1 份五维复盘档案！',
                  ],
                  ctaLabel: '去体验 12 场历史危机盲测',
                  onCta: () => jumpTab('drill'),
                },
                {
                  stage: '阶段 4 · 第 11 周起（独立进阶大类）',
                  title: '深度学习「量化交易与 Python 代码工程」并在自己电脑跑通实测',
                  color: '#14B8A6',
                  steps: [
                    '进入左侧独立大类「量化交易学院」，配合精读卷十 (Ch37~Ch40) 与 Ch43~Ch44（本地实盘搭建 + 量化爆仓尸检）；',
                    '在交互回测台亲手勾选「模拟漏写 shift(1) 未来函数作弊」对比开关，吃透 12 大造假红线 Diff；',
                    '在「05 本地实战包 quant_starter」复制 3 条命令，回自己电脑跑通 4 套完整 Python 脚本！',
                  ],
                  ctaLabel: '进入独立大类 · 量化交易学院',
                  onCta: () => jumpTab('quant'),
                },
              ].map((st) => (
                <div
                  key={st.stage}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span
                        className="inline-block rounded px-2 py-0.5 font-mono text-[10.5px] font-bold text-white"
                        style={{ backgroundColor: st.color }}
                      >
                        {st.stage}
                      </span>
                      <div className="mt-1 font-bold text-slate-900 dark:text-white">{st.title}</div>
                    </div>
                    <button
                      onClick={st.onCta}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1321] hover:border-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100 transition shrink-0"
                    >
                      {st.ctaLabel}
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {st.steps.map((line) => (
                      <li key={line} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {sec === 'survival' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/[0.06] p-3.5">
                <div className="text-xs font-bold text-cyan-700 dark:text-cyan-300">
                  卷十三（Ch49~Ch52）小白现实落地速查卡 · 随时点开照着做、一辈子不踩收割坑！
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['ch49', 'Ch49 查数据全导航'],
                      ['ch50', 'Ch50 上班族起步实操'],
                      ['ch51', 'Ch51 新闻与研报黑话'],
                      ['ch52', 'Ch52 金融防骗照妖镜'],
                    ] as const
                  ).map(([cid, lb]) => (
                    <button
                      key={cid}
                      onClick={() => jumpChapter(cid)}
                      className="rounded-lg border border-cyan-500/40 bg-white dark:bg-[#0D1321] hover:border-cyan-400 px-2.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-100 transition"
                    >
                      {lb} ↗
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-1.5">
                  <div className="font-bold text-slate-900 dark:text-white">① 黄金 6 站免费查一手数据</div>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <li>• <strong>原版年报 / 招股书 / 调研纪要</strong>：巨潮资讯网 <code>cninfo.com.cn</code></li>
                    <li>• <strong>ETF 实时溢价 / 可转债双低 / 期指贴水</strong>：集思录 <code>jisilu.cn</code></li>
                    <li>• <strong>美债10Y(DGS10) / 信用利差 / 降息概率</strong>：<code>FRED</code> + <code>CME FedWatch</code></li>
                    <li>• <strong>中债10Y / 宽基10年估值分位</strong>：中债网 + 理杏仁 / 韭圈儿</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-3.5 space-y-1.5">
                  <div className="font-bold text-slate-900 dark:text-white">② 卖方研报与财经新闻 5 条黑话速译</div>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <li>• 评级降为<strong>「中性 / 观望」</strong> = 卖方最高级别“快跑卖出”警报！</li>
                    <li>• <strong>「短期承压，静待拐点」</strong> = 业绩很难看且短期没好转；</li>
                    <li>• <strong>「多元布局第二曲线」</strong> = 老主业见顶被迫跨界；</li>
                    <li>• <strong>高送转 / 框架协议</strong> = 纯数字游戏或无约束大饼，查大股东解禁！</li>
                  </ul>
                </div>

                <div className="md:col-span-2 rounded-xl border border-rose-500/30 bg-rose-500/[0.05] p-3.5 space-y-1.5">
                  <div className="font-bold text-rose-600 dark:text-rose-400">
                    ③ 终身防割韭菜「5 条铁血护身符」（大额转钱前默念一遍！）
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700 dark:text-slate-200">
                    <div>1. 只走国家持牌大券商/大银行一级官方 App，陌生链接转账 100% 诈骗；</div>
                    <div>2. 凡承诺“保本保息年化 &gt; 5%~8%”违背不可能三角，直接拉黑；</div>
                    <div>3. 兜售“年化 80% 全自动量化软件 / 免费荐股涨停群”100% 是假回测或杀猪盘；</div>
                    <div>4. 买保险/理财必用 Excel <code>IRR()</code> 拆穿“20年翻倍=单利5%(真实复利仅3.53%)”话术；</div>
                    <div className="sm:col-span-2">5. 任何急着催你“今晚最后额度、马上打款”的转身就走——真正好资产永远等你先查完年报再决定！</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {sec === 'modules' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  ['dashboard', '1. 全景驾驶舱', '书房一键续读、16 周学习绿格子热力图、每日 5 分钟通勤微复盘、全球 24h 市场钟与 16 个免费官方一手源导航。'],
                  ['review', '2. 学习路线与复盘', '八维能力雷达补课处方、5 阶路线图、现金流 8 象限诊断器、买方 1 页投研备忘录、五维复盘日志、年报 15 问与 24 本书单。'],
                  ['academy', '3. 深度学院大典 (13卷52篇)', '支持专注沉浸模式、三档字号；正文里高亮的代码术语胶囊可直接点击滑出百科详解，篇尾自检追问可一键摘入个人笔记！'],
                  ['portfolio', '4. 基金估值与组合台 (独立大类)', '85+只国内全谱系标杆基金超市 + 自定义录入任意6位代码 + 10套实战组合预设 + 风险平价优化 + 0~100°估值温度计 + 12大排雷参数（纯比例零隐私）！'],
                  ['quant', '5. 量化交易学院 (独立大类)', '浏览器实时交互回测台（含未来函数作弊对比）、9 套工业级 Python 源码一键复制、12 大红线 Diff 与本地实战包 quant_starter。'],
                  ['atlas', '6. 全球作战地图', '离线 5 图层世界地图（20 经济体枢纽、跨境资金流、16 大宗产区咽喉、AI 芯片链、危机震中）；手机端带防误触锁屏开关。'],
                  ['explorer', '7. 全市场数据百科 (27表908条)', '随时按模块/难度/收藏筛选，点开任意条目可标「熟悉/已掌握」、记排雷心得笔记或一键「加入对比」。'],
                  ['comparator', '8. 横向对比台 (22组)', '同屏对比极易混淆的核心概念（如中证1000 vs 国证1000、应收 vs 合同负债 vs 商誉、四大龙头估值锚）。'],
                  ['sandbox', '9. 宏观与作战月历', '12 大跨资产宏观情景推演 + 9 条实体产业链 + 知识星系图 + 全年 1~12 月硬核作战日历（支持一键发起本月复盘）。'],
                  ['lab', '10. 量化精算实验室', '9 大金融工程交互引擎（双向/逆向 DCF、中美曲线骑乘、全天候压测、期权多腿、52 期货风控）+ 可打印 24 条公式墙。'],
                  ['drill', '11. 闪卡·题库·危机 (300题)', 'Anki SM-2 间隔重复防遗忘闪卡 + 300 道机构与防骗真题（含 90 道实战诊断）+ 12 场历史危机盲测穿越！'],
                ] as const
              ).map(([tab, name, desc]) => (
                <button
                  key={tab}
                  onClick={() => jumpTab(tab)}
                  className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] hover:border-amber-500/60 p-3 space-y-1 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white group-hover:text-amber-500 transition">
                      {name}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-500 shrink-0" />
                  </div>
                  <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {desc}
                  </p>
                </button>
              ))}
            </div>
          )}

          {sec === 'daily' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.05] p-3.5 space-y-1.5">
                  <div className="font-bold text-emerald-600 dark:text-emerald-400">工作日通勤 · 5 分钟</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    打开首页「今日通勤微复盘」：刷完 1 条未掌握核心指标 + 1 道快测题，有到期小红点就顺手翻 5 张 SM-2 闪卡，轻松点亮今日热力图绿格！
                  </p>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.05] p-3.5 space-y-1.5">
                  <div className="font-bold text-amber-600 dark:text-amber-400">周末书房 · 1 小时</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    切到「书房暖纸」主题 → 深度学院开「专注沉浸模式」精读 1 篇专著 → 展开篇尾自检追问并在底部写 3 行读后感 → 刷 10 道对应真题。
                  </p>
                </div>
                <div className="rounded-xl border border-purple-500/30 bg-purple-500/[0.05] p-3.5 space-y-1.5">
                  <div className="font-bold text-purple-600 dark:text-purple-400">每月末 · 20 分钟</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    去「作战月历」看本月重点并点「一键发起本月复盘」，填好五维红绿灯与 2 个可证伪 KPI；顺手点「备份导出」保存最新进度。
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080D18] p-4 space-y-2.5">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Keyboard className="w-4 h-4 text-sky-500" />
                  电脑端高频快捷键速查（刷题翻卡像飞一样快！）
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-white dark:bg-[#0D1321] border border-slate-200/80 dark:border-slate-800 px-3 py-2">
                    <span>打开全站四区聚合秒搜</span>
                    <kbd className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-bold">Ctrl + K</kbd>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white dark:bg-[#0D1321] border border-slate-200/80 dark:border-slate-800 px-3 py-2">
                    <span>关闭任意弹窗 / 详情抽屉</span>
                    <kbd className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-bold">Esc</kbd>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white dark:bg-[#0D1321] border border-slate-200/80 dark:border-slate-800 px-3 py-2">
                    <span>280 真题库极速作答与下一题</span>
                    <kbd className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-bold">A-D / 1-4 + Enter</kbd>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white dark:bg-[#0D1321] border border-slate-200/80 dark:border-slate-800 px-3 py-2">
                    <span>SM-2 闪卡翻面、评分与切换</span>
                    <kbd className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-bold">Space / 1-4 / ←→</kbd>
                  </div>
                </div>
              </div>
            </div>
          )}

          {sec === 'sync' && (
            <div className="space-y-3.5">
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/[0.06] p-4 space-y-1.5">
                <div className="font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4" />
                  1. 把网站装成手机离线 App（地铁断网照常学！）
                </div>
                <p className="text-xs leading-relaxed">
                  用手机浏览器打开线上地址：<strong>iPhone Safari</strong> 点底部「分享 → 添加到主屏幕」；<strong>安卓 Chrome/Edge</strong> 点右上角菜单「添加到主屏幕 / 安装应用」。首次加载后自动缓存，无网络也能看全套 48 篇专著、855 条数据与 280 题！
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4 space-y-2">
                <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  2. 换电脑 / 换手机 1 秒迁移全部学习进度与复盘笔记
                </div>
                <p className="text-xs leading-relaxed">
                  为了保护你的个人隐私，所有学习打卡、错题本、收藏、笔记与复盘均存在本机浏览器 <code>localStorage</code> 中（不上传任何陌生服务器）。<strong>换设备或清理浏览器缓存前</strong>：点右上角「备份导出」生成一串<strong>跨端同步码</strong>发给自己（或下载 <code>.json</code> 文件），在新设备点「导入」即可 1 秒满血恢复！
                </p>
              </div>

              <div className="rounded-xl border border-teal-500/30 bg-teal-500/[0.06] p-4 space-y-2">
                <div className="font-bold text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4" />
                  3. 回自己电脑一键克隆全套离线资产（电子书 / Excel v10 / Python 实战包）
                </div>
                <pre className="rounded-lg bg-[#070B14] border border-slate-800 p-3 overflow-x-auto font-mono text-[11px] text-emerald-300">
                  <code>{`# 国内推荐 Gitee 满速克隆（含全部代码、12卷电子书、Excel v10 与 quant_starter 实战包）
git clone https://gitee.com/Lucky-BQR/fin-data-academy.git`}</code>
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* 底部快捷行动条 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 bg-slate-50/80 dark:bg-[#090E1A]">
          <span className="text-[11px] text-slate-500">
            随时可点击顶部「使用指南」重新打开本手册 · 完整文档见仓内 <code>FinData_Terminal_详细使用指南.md</code>
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => jumpChapter('ch45')}
              className="inline-flex items-center gap-1 rounded-lg bg-pink-600 hover:bg-pink-500 px-3 py-1.5 text-xs font-bold text-white transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              小白从 Ch45 起步
            </button>
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              知道了，开始学习
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
