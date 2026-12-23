import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  AlertTriangle,
  Lightbulb,
  BookMarked,
  ArrowUpRight,
  ExternalLink,
  HelpCircle,
  StickyNote,
  Type,
  Layers,
  ListTree,
  X,
  ClipboardCheck,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  PenLine,
} from 'lucide-react';
import { db, findItemByRelatedCode } from '../data/db';
import type { DataItem, NavTab, AcademyChapter } from '../types';

interface AcademyProps {
  initialChapterId?: string;
  readChapters: string[];
  chapterNotes: Record<string, string>;
  onTrackChapter?: (chapterId: string) => void;
  onToggleChapterRead: (chapterId: string) => void;
  onSetChapterNote: (chapterId: string, text: string) => void;
  onSelectItem: (item: DataItem) => void;
  onNavigateTab: (tab: NavTab) => void;
  onStartChapterReview?: (chapter: AcademyChapter) => void;
}

const inlineCodeCache = new Map<string, DataItem | null>();

/**
 * 精准识别正文反引号中的百科代码/核心金融术语（如 US10Y、HY OAS、Vanna、DR007、ERP 等），
 * 仅对高置信度匹配返回 DataItem，避免把纯数学表达式或普通英文短语误判为百科链接。
 */
function resolveInlineCodeItem(rawToken: string): DataItem | undefined {
  const token = rawToken.trim();
  if (!token || token.length < 2 || token.length > 36) return undefined;
  // 排除明显数学等式或运算符表达式
  if (/[=×÷<>+]|≈|→/.test(token)) return undefined;

  const key = token.toLowerCase();
  if (inlineCodeCache.has(key)) {
    return inlineCodeCache.get(key) || undefined;
  }

  let hit = db.items.find((it) => it.code.toLowerCase() === key);
  if (!hit) {
    hit = db.items.find((it) =>
      it.code
        .toLowerCase()
        .split(/[\/,\s()]+/)
        .some((part) => part.length >= 2 && part === key)
    );
  }
  if (!hit && token.length >= 3) {
    hit = db.items.find(
      (it) =>
        it.name.toLowerCase() === key ||
        it.name.toLowerCase().includes(`(${key})`) ||
        it.name.toLowerCase().includes(`（${key}）`)
    );
  }

  inlineCodeCache.set(key, hit || null);
  return hit;
}

/**
 * 渲染行内 `代码` 胶囊片段：命中全库百科条目时升级为可点击一键直穿详情抽屉的交互胶囊
 */
function renderCodeSegments(
  text: string,
  onSelectItem?: (item: DataItem) => void
): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      const inner = part.slice(1, -1);
      const matchedItem = onSelectItem ? resolveInlineCodeItem(inner) : undefined;
      if (matchedItem && onSelectItem) {
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectItem(matchedItem);
            }}
            title={`点击查看百科详情：${matchedItem.name} (${matchedItem.code})`}
            className="mx-0.5 inline-flex items-baseline gap-0.5 rounded bg-blue-500/15 hover:bg-blue-600 border border-blue-500/35 hover:border-blue-600 px-1.5 py-0.2 font-mono text-[0.86em] font-semibold text-blue-700 dark:text-cyan-300 hover:text-white dark:hover:text-white transition cursor-pointer align-baseline"
          >
            <span>{inner}</span>
            <span className="text-[0.75em] opacity-75">↗</span>
          </button>
        );
      }
      return (
        <code
          key={idx}
          className="mx-0.5 rounded bg-blue-500/15 border border-blue-500/25 px-1.5 py-0.5 font-mono text-[0.86em] font-semibold text-blue-700 dark:text-cyan-300"
        >
          {inner}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * 轻量级安全行内富文本渲染：支持 **加粗**（含内部嵌套可点击 `代码` 胶囊）与独立 `代码` 标记
 */
function renderInlineRichText(
  text: string,
  onSelectItem?: (item: DataItem) => void
): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-slate-900 dark:text-white">
          {renderCodeSegments(part.slice(2, -2), onSelectItem)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{renderCodeSegments(part, onSelectItem)}</React.Fragment>;
  });
}

const FONT_SIZE_MAP = {
  sm: { body: 'text-[13px] leading-relaxed', heading: 'text-base', title: 'text-xl' },
  md: { body: 'text-[14.5px] leading-7', heading: 'text-lg', title: 'text-2xl' },
  lg: { body: 'text-[16px] leading-8', heading: 'text-xl', title: 'text-2xl sm:text-3xl' },
};

export const Academy: React.FC<AcademyProps> = ({
  initialChapterId,
  readChapters,
  chapterNotes,
  onTrackChapter,
  onToggleChapterRead,
  onSetChapterNote,
  onSelectItem,
  onNavigateTab,
  onStartChapterReview,
}) => {
  const chapters = db.academyChapters || [];
  const [activeId, setActiveId] = useState<string>(initialChapterId || chapters[0]?.id || 'ch01');
  const [query, setQuery] = useState('');
  const [volumeFilter, setVolumeFilter] = useState<string>('ALL');
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [focusMode, setFocusMode] = useState(false);
  const [openSelfChecks, setOpenSelfChecks] = useState<Record<number, boolean>>({});
  const [mobileCatalogOpen, setMobileCatalogOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const readerTopRef = useRef<HTMLDivElement>(null);
  const noteTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (initialChapterId) setActiveId(initialChapterId);
  }, [initialChapterId]);

  useEffect(() => {
    setOpenSelfChecks({});
    if (activeId && onTrackChapter) onTrackChapter(activeId);
  }, [activeId, onTrackChapter]);

  // 实时追踪文章阅读滚动进度条 (0% ~ 100%)
  useEffect(() => {
    const onScroll = () => {
      const el = readerTopRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(el.offsetHeight - window.innerHeight * 0.65, 1);
      const passed = Math.max(0, -rect.top + 80);
      setScrollPct(Math.min(100, Math.round((passed / totalScrollable) * 100)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeId]);

  const volumes = useMemo(() => {
    const map = new Map<string, { code: string; name: string; color: string; items: AcademyChapter[] }>();
    for (const ch of chapters) {
      if (!map.has(ch.volumeCode)) {
        map.set(ch.volumeCode, {
          code: ch.volumeCode,
          name: ch.volume,
          color: ch.volumeColor,
          items: [],
        });
      }
      map.get(ch.volumeCode)!.items.push(ch);
    }
    return Array.from(map.values());
  }, [chapters]);

  const filteredChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chapters.filter((ch) => {
      if (volumeFilter !== 'ALL' && ch.volumeCode !== volumeFilter) return false;
      if (!q) return true;
      return (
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
      );
    });
  }, [chapters, query, volumeFilter]);

  const activeIndex = chapters.findIndex((c) => c.id === activeId);
  const current = chapters[activeIndex] || chapters[0];
  const prevChapter = activeIndex > 0 ? chapters[activeIndex - 1] : null;
  const nextChapter = activeIndex >= 0 && activeIndex < chapters.length - 1 ? chapters[activeIndex + 1] : null;

  const isRead = current ? readChapters.includes(current.id) : false;
  const totalMinutes = useMemo(() => chapters.reduce((acc, c) => acc + c.readMinutes, 0), [chapters]);
  const readPct = chapters.length ? Math.round((readChapters.length / chapters.length) * 100) : 0;

  const selectChapter = (id: string) => {
    setActiveId(id);
    setMobileCatalogOpen(false);
    setTimeout(() => {
      readerTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const openRelatedCode = (code: string) => {
    const hit = findItemByRelatedCode(code);
    if (hit) onSelectItem(hit);
  };

  const appendSelfCheckToNote = (question: string, index: number) => {
    if (!current) return;
    const cleanQ = question.replace(/\*\*|`/g, '');
    const existing = chapterNotes[current.id] || '';
    const snippet = `【自检 #${index + 1}】${cleanQ}\n我的回答：`;
    const next = existing.trim() ? `${existing.trim()}\n\n${snippet}` : snippet;
    onSetChapterNote(current.id, next);
    setTimeout(() => {
      document.getElementById('academy-note-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      noteTextareaRef.current?.focus();
    }, 60);
  };

  const typo = FONT_SIZE_MAP[fontScale];

  if (!current) return null;

  const renderCatalogBody = (maxHeightClass: string) => (
    <div className="space-y-3">
      {/* 目录内搜索 */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`全文检索 ${chapters.length} 篇关键词（如 欧洲美元 / FVOCI / 泰勒规则 / 杠铃）...`}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#080D18] pl-8 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* 4 大书卷快速筛选胶囊 */}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setVolumeFilter('ALL')}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
            volumeFilter === 'ALL'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          全 {volumes.length} 卷 ({chapters.length})
        </button>
        {volumes.map((v) => (
          <button
            key={v.code}
            onClick={() => setVolumeFilter(v.code)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition flex items-center gap-1.5 ${
              volumeFilter === v.code
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: v.color }} />
            {v.code}
          </button>
        ))}
      </div>

      {/* 篇章列表 */}
      <div className={`space-y-3 overflow-y-auto pr-1 ${maxHeightClass}`}>
        {volumes
          .filter((v) => volumeFilter === 'ALL' || v.code === volumeFilter)
          .map((vol) => {
            const volChapters = vol.items.filter((c) => filteredChapters.some((f) => f.id === c.id));
            if (volChapters.length === 0) return null;
            const volReadCount = vol.items.filter((c) => readChapters.includes(c.id)).length;
            return (
              <div key={vol.code} className="space-y-1.5">
                <div className="flex items-center justify-between px-1.5 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: vol.color }} />
                    <span>{vol.name}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {volReadCount}/{vol.items.length}
                  </span>
                </div>
                <div className="space-y-1">
                  {volChapters.map((ch) => {
                    const active = ch.id === current.id;
                    const done = readChapters.includes(ch.id);
                    const hasNote = Boolean(chapterNotes[ch.id]?.trim());
                    return (
                      <button
                        key={ch.id}
                        onClick={() => selectChapter(ch.id)}
                        className={`w-full text-left rounded-xl border p-2.5 transition-all flex items-start gap-2.5 ${
                          active
                            ? 'border-blue-500 bg-blue-500/10 shadow-sm'
                            : 'border-slate-200/70 dark:border-slate-800/80 hover:border-blue-500/40 bg-slate-50/40 dark:bg-[#090F1D]'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <span
                              className={`inline-flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9.5px] font-bold ${
                                active
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {ch.chapterNum}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs font-bold leading-snug ${
                              active
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            第 {String(ch.chapterNum).padStart(2, '0')} 篇 · {ch.title}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                            <span className="inline-flex items-center gap-0.5">
                              <Clock className="w-2.5 h-2.5" /> {ch.readMinutes}分
                            </span>
                            <span>{ch.level}</span>
                            {hasNote && (
                              <span className="text-amber-500 font-semibold">含心得笔记</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

        {filteredChapters.length === 0 && (
          <div className="py-10 text-center text-xs text-slate-400">
            未检索到匹配关键词的篇章，请尝试换一个金融词汇。
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 顶部深度学院总览横幅（专注模式下收起，腾出整屏研读空间） */}
      {!focusMode && (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-[#0F172A] via-[#17203A] to-[#0D1321] p-4 sm:p-5 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-semibold text-purple-200 mb-1.5 sm:mb-2">
              <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              {volumes.length} 大书卷 · {chapters.length} 篇深度金融与经济学专著
            </div>
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
              深度学院 · 经济学、金融学与全球资本运行书房
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed hidden sm:block">
              覆盖全球数据底座、交易台微观结构、现代货币与国际收支、大国金融史、DCF估值与量化回测、微观博弈与宏观五大流派、30类机构对手盘、公司金融运作、大类资产配置与风控工程——文中所有代码一键穿透 {db.meta.totalItems} 条全库档案。
            </p>
          </div>
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 flex-1 sm:flex-none sm:min-w-[140px]">
              <div className="flex items-center justify-between text-[10px] text-slate-300">
                <span>精读进度</span>
                <span className="font-mono text-emerald-400 font-bold">{readPct}%</span>
              </div>
              <div className="mt-0.5 font-mono text-base sm:text-lg font-bold text-white tabular-nums">
                {readChapters.length}
                <span className="text-xs text-slate-400"> / {chapters.length} 篇</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all"
                  style={{ width: `${readPct}%` }}
                />
              </div>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-center hidden sm:block">
              <div className="text-[10px] text-slate-300">全 {volumes.length} 卷精读体量</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-amber-300 tabular-nums">
                ~{Math.round((totalMinutes / 60) * 10) / 10}h
              </div>
              <div className="text-[10px] text-slate-400">{totalMinutes} 分钟系统干货</div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* 移动端专属吸顶目录速切条（仅 < xl 显示，一进来直接读正文不翻长目录！） */}
      <div className="xl:hidden sticky top-[52px] z-20 rounded-xl border border-slate-200 dark:border-slate-700/90 bg-white/95 dark:bg-[#0D1321]/95 backdrop-blur-md px-3 py-2 shadow-sm flex items-center justify-between gap-2">
        <button
          onClick={() => setMobileCatalogOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm shrink-0"
        >
          <ListTree className="w-3.5 h-3.5" />
          目录 ({current.chapterNum}/{chapters.length})
        </button>
        <div className="min-w-0 flex-1 text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
          {current.title}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            disabled={!prevChapter}
            onClick={() => prevChapter && selectChapter(prevChapter.id)}
            aria-label="上一篇"
            className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            disabled={!nextChapter}
            onClick={() => nextChapter && selectChapter(nextChapter.id)}
            aria-label="下一篇"
            className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 disabled:opacity-30"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 移动端底部弹出完整 4 卷书房目录 Sheet */}
      {mobileCatalogOpen && (
        <div className="fixed inset-0 z-50 flex items-end xl:hidden">
          <div
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px]"
            onClick={() => setMobileCatalogOpen(false)}
          />
          <div className="relative z-10 w-full max-h-[86dvh] flex flex-col rounded-t-2xl bg-white dark:bg-[#0D1321] border-t border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden safe-bottom">
            <div className="flex justify-center pt-2 pb-1">
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>
            <div className="flex items-center justify-between px-4 pb-2.5 border-b border-slate-200 dark:border-slate-800">
              <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-500" />
                深度学院全 {volumes.length} 卷书卷目录 ({readChapters.length}/{chapters.length} 已精读)
              </div>
              <button
                onClick={() => setMobileCatalogOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto">{renderCatalogBody('max-h-[60dvh]')}</div>
          </div>
        </div>
      )}

      {/* 主体双栏书房布局：桌面左目录 + 右沉浸研读区（专注模式下正文宽屏居中） */}
      <div className={focusMode ? 'max-w-4xl mx-auto' : 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start'}>
        {/* 左侧 4 列：桌面端常驻 8 卷 32 篇结构化目录树 */}
        {!focusMode && (
          <aside className="hidden xl:block xl:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-4 shadow-sm xl:sticky xl:top-24">
            {renderCatalogBody('max-h-[620px]')}
          </aside>
        )}

        {/* 右侧 8 列：沉浸式研报级阅读主体 */}
        <article
          ref={readerTopRef}
          className={`${focusMode ? 'w-full' : 'xl:col-span-8'} rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] shadow-sm overflow-hidden scroll-mt-28`}
        >
          {/* 顶部阅读操控条 + 实时阅读进度细线 */}
          <div className="sticky top-[52px] xl:top-[56px] z-10 border-b border-slate-200 dark:border-slate-800 bg-slate-50/95 dark:bg-[#090F1D]/95 backdrop-blur-md">
            <div className="h-[2.5px] w-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${scrollPct}%`,
                  background: `linear-gradient(90deg, ${current.volumeColor}, #38BDF8)`,
                }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2.5 sm:py-3">
            <div className="flex items-center gap-2">
              <span
                className="rounded-md px-2 py-0.5 font-mono text-[11px] font-bold text-white"
                style={{ backgroundColor: current.volumeColor }}
              >
                {current.volumeCode} · 第 {String(current.chapterNum).padStart(2, '0')} 篇
              </span>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 hidden sm:inline">
                {current.volume}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* 专注沉浸阅读开关（桌面隐藏左侧目录与顶栏，全宽书房体验） */}
              <button
                onClick={() => setFocusMode((f) => !f)}
                title={focusMode ? '退出专注阅读，恢复左侧书卷目录' : '专注阅读模式：收起左侧目录，大屏沉浸研读'}
                className={`hidden sm:inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  focusMode
                    ? 'border-purple-500 bg-purple-600 text-white shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-purple-500/60'
                }`}
              >
                {focusMode ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    退出专注
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    专注阅读
                  </>
                )}
              </button>

              {/* 字号调节 */}
              <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-[11px]">
                <Type className="w-3 h-3 text-slate-400 mx-1.5" />
                {(['sm', 'md', 'lg'] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setFontScale(sz)}
                    className={`rounded px-2 py-0.5 font-semibold transition ${
                      fontScale === sz
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {sz === 'sm' ? '紧凑' : sz === 'md' ? '标准' : '舒适'}
                  </button>
                ))}
              </div>

              {/* 标记已精读按钮 */}
              <button
                onClick={() => onToggleChapterRead(current.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  isRead
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
                }`}
              >
                {isRead ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                {isRead ? '已精读打卡' : '标记已精读'}
              </button>
            </div>
            </div>
          </div>

          {/* 文章核心正文内容 */}
          <div className="p-4 sm:p-8 space-y-6 sm:space-y-7">
            {/* 篇章标题头 */}
            <header className="space-y-3 border-b border-slate-200/80 dark:border-slate-800 pb-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-semibold text-slate-600 dark:text-slate-300">
                  {current.level}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Clock className="w-3.5 h-3.5" /> 预计深度研读 {current.readMinutes} 分钟
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Layers className="w-3.5 h-3.5" /> 共 {current.sections.length} 大核心章节
                </span>
              </div>
              <h2 className={`font-editorial ${typo.title} font-extrabold tracking-tight text-slate-900 dark:text-white leading-snug`}>
                {current.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {current.subtitle}
              </p>

              {/* 本篇终极核心问题框（经济学人左金线杂志引文风） */}
              <div className="mt-4 rounded-r-xl border-l-[3px] border-amber-500 border-y border-r border-y-amber-500/20 border-r-amber-500/20 bg-amber-500/[0.06] dark:bg-amber-500/[0.08] p-4 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    本篇解决的终极问题
                  </div>
                  <div className="mt-1 font-editorial text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                    {current.coreQuestion}
                  </div>
                </div>
              </div>

              {/* 本篇文内章节快捷跳锚条 */}
              <div className="pt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-400 mr-0.5">本篇大纲速跳：</span>
                {current.sections.map((sec, si) => (
                  <button
                    key={si}
                    onClick={() =>
                      document
                        .getElementById(`academy-sec-${si}`)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                    className="rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/80 hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-cyan-300 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 transition max-w-full truncate"
                  >
                    {sec.heading.replace(/`+/g, '').slice(0, 20)}
                    {sec.heading.length > 20 ? '…' : ''}
                  </button>
                ))}
                <button
                  onClick={() =>
                    document
                      .getElementById('academy-note-box')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 transition"
                >
                  自检与笔记
                </button>
              </div>
            </header>

            {/* 本篇必背核心方程卡片组 */}
            {current.keyEquations.length > 0 && (
              <section className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <BookMarked className="w-3.5 h-3.5 text-cyan-500" />
                  本篇核心底层方程与量化恒等式
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {current.keyEquations.map((eq, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-amber-500/25 border-l-[3px] border-l-amber-500 bg-[#0C0F17] p-4 text-white shadow-sm"
                    >
                      <div className="text-[11px] font-semibold text-amber-400/90 mb-1.5">{eq.label}</div>
                      <div className="font-mono text-sm sm:text-base font-bold text-amber-200 leading-relaxed break-words">
                        {eq.formula}
                      </div>
                      <div className="mt-2 text-xs text-slate-300 leading-relaxed border-t border-white/10 pt-2">
                        {eq.note}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 正文各章节深度渲染 */}
            <div className="space-y-8">
              {current.sections.map((sec, sIdx) => (
                <section key={sIdx} id={`academy-sec-${sIdx}`} className="space-y-3.5 scroll-mt-32">
                  <h3
                    className={`font-editorial ${typo.heading} font-bold text-slate-900 dark:text-white flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800/80`}
                  >
                    <span
                      className="inline-block h-4 w-1 rounded-full shrink-0"
                      style={{ backgroundColor: current.volumeColor }}
                    />
                    <span>{renderInlineRichText(sec.heading, onSelectItem)}</span>
                  </h3>

                  {sec.lead && (
                    <p className={`${typo.body} text-slate-700 dark:text-slate-300`}>
                      {renderInlineRichText(sec.lead, onSelectItem)}
                    </p>
                  )}

                  {/* 结构化对比数据表 */}
                  {sec.table && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200">
                            {sec.table.headers.map((h, hi) => (
                              <th key={hi} className="px-3 py-2.5 font-bold border-b border-slate-200 dark:border-slate-700">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                          {sec.table.rows.map((row, ri) => (
                            <tr
                              key={ri}
                              className="bg-white dark:bg-[#0B111E] hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition"
                            >
                              {row.map((cell, ci) => (
                                <td
                                  key={ci}
                                  className={`px-3 py-2.5 leading-relaxed align-top ${
                                    ci === 0
                                      ? 'font-bold text-slate-900 dark:text-white min-w-[92px]'
                                      : 'text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {renderInlineRichText(cell, onSelectItem)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* 核心要点列表 */}
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="space-y-2.5">
                      {sec.bullets.map((b, bi) => (
                        <li
                          key={bi}
                          className={`flex items-start gap-2.5 ${typo.body} text-slate-700 dark:text-slate-300`}
                        >
                          <span
                            className="mt-2.5 h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: current.volumeColor }}
                          />
                          <span>{renderInlineRichText(b, onSelectItem)}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* 警示 / 洞察 / 经典案例高光盒 */}
                  {sec.callout && (
                    <div
                      className={`rounded-xl border p-4 flex items-start gap-3 ${
                        sec.callout.type === 'pitfall'
                          ? 'border-rose-500/35 bg-rose-500/5 text-slate-800 dark:text-slate-200'
                          : sec.callout.type === 'case'
                          ? 'border-amber-500/35 bg-amber-500/5 text-slate-800 dark:text-slate-200'
                          : 'border-cyan-500/35 bg-cyan-500/5 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {sec.callout.type === 'pitfall' ? (
                        <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                      ) : (
                        <Lightbulb
                          className={`w-5 h-5 shrink-0 mt-0.5 ${
                            sec.callout.type === 'case' ? 'text-amber-500' : 'text-cyan-500'
                          }`}
                        />
                      )}
                      <div className="space-y-1">
                        <div
                          className={`text-xs font-bold ${
                            sec.callout.type === 'pitfall'
                              ? 'text-rose-600 dark:text-rose-400'
                              : sec.callout.type === 'case'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-cyan-600 dark:text-cyan-400'
                          }`}
                        >
                          {sec.callout.title}
                        </div>
                        <p className="text-xs sm:text-[13.5px] leading-relaxed">
                          {renderInlineRichText(sec.callout.text, onSelectItem)}
                        </p>
                      </div>
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* 关联全库 579 条档案一键穿透区 */}
            {current.relatedCodes.length > 0 && (
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090F1D] p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-blue-500" />
                  一键穿透本篇关联的 {db.meta.totalItems} 条全库硬核档案（点击即滑出详情抽屉）
                </div>
                <div className="flex flex-wrap gap-2">
                  {current.relatedCodes.map((code) => (
                    <button
                      key={code}
                      onClick={() => openRelatedCode(code)}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-white dark:bg-slate-900 hover:bg-blue-600 hover:text-white hover:border-blue-600 px-2.5 py-1 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 transition shadow-xs"
                    >
                      {code}
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* 终端互动实验室联动直达 */}
            {current.linkedTools.length > 0 && (
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {current.linkedTools.map((tool, ti) => (
                  <button
                    key={ti}
                    onClick={() => onNavigateTab(tool.tab)}
                    className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-50 to-white dark:from-[#0C1324] dark:to-[#090E1B] p-3.5 hover:border-blue-500/60 transition"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-blue-600 dark:text-blue-400">
                      <span>{tool.label}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                    </div>
                    <p className="mt-1 text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {tool.hint}
                    </p>
                  </button>
                ))}
              </section>
            )}

            {/* 本篇自检思考题（带交互式参考线索折叠卡 + 一键摘入心得作答） */}
            {current.selfCheck.length > 0 && (
              <section className="rounded-xl border border-purple-500/25 bg-purple-500/5 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4" />
                    合上屏幕自检：真正读懂本篇的 {current.selfCheck.length} 个硬核追问
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    先自己口述答案，再展开线索核对或一键摘入笔记
                  </span>
                </div>
                <div className="space-y-2.5">
                  {current.selfCheck.map((q, qi) => {
                    const isOpen = Boolean(openSelfChecks[qi]);
                    const hintSec = current.sections[qi % Math.max(current.sections.length, 1)];
                    const hintEq = current.keyEquations[qi % Math.max(current.keyEquations.length, 1)];
                    return (
                      <div
                        key={qi}
                        className="rounded-xl border border-purple-500/20 bg-white/80 dark:bg-[#0B1222] p-3 space-y-2"
                      >
                        <div className="flex items-start gap-2 text-xs sm:text-[13.5px] text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                          <span className="mt-0.5 h-5 w-5 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-300 font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                            {qi + 1}
                          </span>
                          <span className="flex-1">{renderInlineRichText(q, onSelectItem)}</span>
                        </div>

                        <div className="pl-7 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSelfChecks((prev) => ({ ...prev, [qi]: !prev[qi] }))
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 px-2 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300 transition"
                          >
                            {isOpen ? (
                              <>
                                <ChevronUp className="w-3 h-3" /> 收起破题线索
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3 h-3" /> 展开破题线索
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => appendSelfCheckToNote(q, qi)}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 transition"
                          >
                            <PenLine className="w-3 h-3" />
                            摘入心得作答
                          </button>
                        </div>

                        {isOpen && (
                          <div className="ml-7 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#080D18] p-2.5 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed">
                            {hintSec && (
                              <div>
                                <span className="font-bold text-blue-600 dark:text-blue-400">
                                  核心对照章节：
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    document
                                      .getElementById(`academy-sec-${qi % current.sections.length}`)
                                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                                  }
                                  className="underline hover:text-blue-500"
                                >
                                  {hintSec.heading.replace(/`+/g, '')} ↗
                                </button>
                                {hintSec.lead && (
                                  <p className="mt-1 text-[11.5px] opacity-90 line-clamp-2">
                                    {hintSec.lead.replace(/\*\*|`/g, '')}
                                  </p>
                                )}
                              </div>
                            )}
                            {hintEq && (
                              <div className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
                                参考方程：{hintEq.label} → {hintEq.formula}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 个人研读心得笔记（本地持久保存 + 一键随备份导出 + 一键发起复盘） */}
            <section
              id="academy-note-box"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#080D18] p-4 space-y-2.5 scroll-mt-32"
            >
              <div className="flex items-start justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-start gap-1.5 leading-snug">
                  <StickyNote className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>我的本篇研读笔记与市场联想（自动保存，可随顶部「备份导出」生成 Markdown）</span>
                </label>
                <span className="text-[10px] text-slate-400 font-mono shrink-0 whitespace-nowrap mt-0.5">
                  {(chapterNotes[current.id] || '').length} 字
                </span>
              </div>
              <textarea
                ref={noteTextareaRef}
                rows={4}
                value={chapterNotes[current.id] || ''}
                onChange={(e) => onSetChapterNote(current.id, e.target.value)}
                placeholder="写下你读完本篇后的核心启发、联想到的大盘/行业现象，或准备进一步深挖的问题..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] p-3 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 leading-relaxed"
              />
              {onStartChapterReview && (
                <div className="flex justify-end pt-1">
                  <button
                    onClick={() => onStartChapterReview(current)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 transition"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    基于本篇新建专题复盘档案 →
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* 底部翻页与精读完成栏（移动端两行大拇指友好布局） */}
          <div className="px-4 sm:px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#090F1D] space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3">
            <div className="flex justify-center sm:order-2">
              <button
                onClick={() => onToggleChapterRead(current.id)}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 sm:py-2 text-xs font-bold transition ${
                  isRead
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isRead ? '本篇已精读' : '读完打卡 · 标记已精读'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:contents">
              {prevChapter ? (
                <button
                  onClick={() => selectChapter(prevChapter.id)}
                  className="sm:order-1 inline-flex items-center justify-start gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500/60 transition sm:max-w-[36%] min-w-0"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span className="truncate">上一篇</span>
                </button>
              ) : (
                <div className="sm:order-1" />
              )}

              {nextChapter ? (
                <button
                  onClick={() => selectChapter(nextChapter.id)}
                  className="sm:order-3 inline-flex items-center justify-end gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 px-3 py-2 text-xs font-semibold text-white shadow transition sm:max-w-[36%] min-w-0"
                >
                  <span className="truncate">下一篇</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              ) : (
                <div className="sm:order-3" />
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
