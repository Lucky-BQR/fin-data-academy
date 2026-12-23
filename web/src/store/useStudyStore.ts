import { useState, useEffect, useCallback, useMemo } from 'react';
import type {
  StudyStatus,
  Sm2CardState,
  Sm2Rating,
  ReviewLogEntry,
  CrisisDecisionRecord,
  ThemeMode,
} from '../types';
import { db, itemByUid } from '../data/db';

const STORAGE_KEY = 'fin_data_academy_v3_state';
const LEGACY_V2_KEY = 'fin_data_academy_v2_state';
const DAY_MS = 24 * 60 * 60 * 1000;

/** 返回本地时区的 YYYY-MM-DD 日期键，供 16 周热力图与每日微复盘使用 */
export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function bumpTodayActivity(
  prev: Record<string, number> | undefined,
  delta = 1
): Record<string, number> {
  const today = getLocalDateKey();
  const next: Record<string, number> = { ...(prev || {}) };
  next[today] = (next[today] || 0) + delta;
  // 仅保留最近 200 天的活跃日志，避免 localStorage 无限膨胀
  const keys = Object.keys(next).sort();
  if (keys.length > 200) {
    for (const k of keys.slice(0, keys.length - 200)) {
      delete next[k];
    }
  }
  return next;
}

function normalizeThemeMode(raw: unknown): ThemeMode {
  if (raw === 'obsidian' || raw === 'terminal' || raw === 'light' || raw === 'paper') return raw;
  if (raw === 'dark') return 'obsidian';
  return 'obsidian';
}

export interface PersistedStudyState {
  theme: ThemeMode;
  statuses: Record<string, StudyStatus>;
  sm2: Record<string, Sm2CardState>;
  bookmarks: string[];
  notes: Record<string, string>;
  compareUids: string[];
  wrongQuizIds: string[];
  solvedQuizIds: string[];
  readChapters: string[];
  lastChapterId?: string;
  chapterNotes: Record<string, string>;
  reviewLogs: ReviewLogEntry[];
  readBooks: string[];
  studyActivity: Record<string, number>;
  crisisResults: Record<string, CrisisDecisionRecord>;
}

const DEFAULT_STATE: PersistedStudyState = {
  theme: 'obsidian',
  statuses: {},
  sm2: {},
  bookmarks: [],
  notes: {},
  compareUids: ['cn_equity_012', 'cn_equity_022', 'cn_equity_003'],
  wrongQuizIds: [],
  solvedQuizIds: [],
  readChapters: [],
  lastChapterId: 'ch01',
  chapterNotes: {},
  reviewLogs: [],
  readBooks: [],
  studyActivity: {},
  crisisResults: {},
};

function loadInitial(): PersistedStudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_V2_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      theme: normalizeThemeMode(parsed?.theme),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

/**
 * 标准 Anki SM-2 间隔重复调度算法计算下一复习时间
 */
export function computeNextSm2(prev: Sm2CardState | undefined, rating: Sm2Rating): Sm2CardState {
  const now = Date.now();
  const base: Sm2CardState = prev ?? {
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    nextReviewAt: now,
    lastReviewedAt: now,
  };

  const qualityMap: Record<Sm2Rating, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qualityMap[rating];

  let ef = base.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  ef = Math.max(1.3, Number(ef.toFixed(2)));

  let repetitions = base.repetitions;
  let intervalDays = base.intervalDays;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0.01; // 约15分钟后即可立即再次巩固
  } else if (rating === 'hard') {
    repetitions = Math.max(1, repetitions);
    intervalDays = repetitions <= 1 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
  } else if (rating === 'good') {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * ef);
  } else {
    // easy
    repetitions += 1;
    if (repetitions === 1) intervalDays = 4;
    else if (repetitions === 2) intervalDays = 10;
    else intervalDays = Math.round(intervalDays * ef * 1.3);
  }

  return {
    repetitions,
    intervalDays,
    easeFactor: ef,
    lastReviewedAt: now,
    nextReviewAt: now + intervalDays * DAY_MS,
  };
}

export function useStudyStore() {
  const [state, setState] = useState<PersistedStudyState>(loadInitial);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 忽略隐私模式配额错误
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    const mode = normalizeThemeMode(state.theme);
    root.setAttribute('data-theme', mode);
    const isDarkTheme = mode === 'obsidian' || mode === 'terminal';
    if (isDarkTheme) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const colorMap: Record<ThemeMode, string> = {
        obsidian: '#080A0F',
        terminal: '#050914',
        light: '#F6F8FB',
        paper: '#F3EDE2',
      };
      metaTheme.setAttribute('content', colorMap[mode]);
    }
  }, [state.theme]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setState((prev) => ({ ...prev, theme: mode }));
  }, []);

  const toggleTheme = useCallback(() => {
    const order: ThemeMode[] = ['obsidian', 'terminal', 'light', 'paper'];
    setState((prev) => {
      const cur = normalizeThemeMode(prev.theme);
      const next = order[(order.indexOf(cur) + 1) % order.length];
      return { ...prev, theme: next };
    });
  }, []);

  const setItemStatus = useCallback((uid: string, status: StudyStatus) => {
    setState((prev) => {
      const next = { ...prev.statuses };
      if (status === 'unlearned') {
        delete next[uid];
      } else {
        next[uid] = status;
      }
      return {
        ...prev,
        statuses: next,
        studyActivity:
          status === 'unlearned' ? prev.studyActivity || {} : bumpTodayActivity(prev.studyActivity, 1),
      };
    });
  }, []);

  // SM-2 闪卡复习评分，并联动更新熟练状态与今日活跃度
  const reviewSm2Card = useCallback((uid: string, rating: Sm2Rating) => {
    setState((prev) => {
      const nextCard = computeNextSm2(prev.sm2[uid], rating);
      const nextStatuses = { ...prev.statuses };
      if (rating === 'again') {
        nextStatuses[uid] = 'unlearned';
      } else if (rating === 'hard') {
        nextStatuses[uid] = 'familiar';
      } else {
        nextStatuses[uid] = nextCard.repetitions >= 2 || rating === 'easy' ? 'mastered' : 'familiar';
      }
      return {
        ...prev,
        sm2: { ...prev.sm2, [uid]: nextCard },
        statuses: nextStatuses,
        studyActivity: bumpTodayActivity(prev.studyActivity, 1),
      };
    });
  }, []);

  const dueReviewUids = useMemo(() => {
    const now = Date.now();
    return Object.entries(state.sm2)
      .filter(([, card]) => card.nextReviewAt <= now)
      .sort((a, b) => a[1].nextReviewAt - b[1].nextReviewAt)
      .map(([uid]) => uid);
  }, [state.sm2]);

  const toggleBookmark = useCallback((uid: string) => {
    setState((prev) => {
      const exists = prev.bookmarks.includes(uid);
      return {
        ...prev,
        bookmarks: exists ? prev.bookmarks.filter((id) => id !== uid) : [uid, ...prev.bookmarks],
      };
    });
  }, []);

  const setItemNote = useCallback((uid: string, text: string) => {
    setState((prev) => {
      const next = { ...prev.notes };
      if (!text.trim()) {
        delete next[uid];
      } else {
        next[uid] = text;
      }
      return { ...prev, notes: next };
    });
  }, []);

  const toggleCompareUid = useCallback((uid: string) => {
    setState((prev) => {
      if (prev.compareUids.includes(uid)) {
        return { ...prev, compareUids: prev.compareUids.filter((id) => id !== uid) };
      }
      const next = [...prev.compareUids, uid].slice(-4);
      return { ...prev, compareUids: next };
    });
  }, []);

  const setCompareUids = useCallback((uids: string[]) => {
    setState((prev) => ({ ...prev, compareUids: uids.slice(0, 4) }));
  }, []);

  const recordQuizResult = useCallback((quizId: string, isCorrect: boolean) => {
    setState((prev) => {
      const solved = prev.solvedQuizIds.includes(quizId)
        ? prev.solvedQuizIds
        : [...prev.solvedQuizIds, quizId];
      const wrong = isCorrect
        ? prev.wrongQuizIds.filter((id) => id !== quizId)
        : prev.wrongQuizIds.includes(quizId)
          ? prev.wrongQuizIds
          : [...prev.wrongQuizIds, quizId];
      return {
        ...prev,
        solvedQuizIds: solved,
        wrongQuizIds: wrong,
        studyActivity: bumpTodayActivity(prev.studyActivity, 1),
      };
    });
  }, []);

  const toggleChapterRead = useCallback((chapterId: string) => {
    setState((prev) => {
      const exists = prev.readChapters.includes(chapterId);
      return {
        ...prev,
        lastChapterId: chapterId,
        readChapters: exists
          ? prev.readChapters.filter((id) => id !== chapterId)
          : [...prev.readChapters, chapterId],
        studyActivity: exists ? prev.studyActivity || {} : bumpTodayActivity(prev.studyActivity, 2),
      };
    });
  }, []);

  const setLastChapterId = useCallback((chapterId: string) => {
    setState((prev) => (prev.lastChapterId === chapterId ? prev : { ...prev, lastChapterId: chapterId }));
  }, []);

  const setChapterNote = useCallback((chapterId: string, text: string) => {
    setState((prev) => {
      const next = { ...prev.chapterNotes };
      if (!text.trim()) {
        delete next[chapterId];
      } else {
        next[chapterId] = text;
      }
      return { ...prev, chapterNotes: next };
    });
  }, []);

  const addReviewLog = useCallback((entry: Omit<ReviewLogEntry, 'id' | 'createdAt'>) => {
    const newEntry: ReviewLogEntry = {
      ...entry,
      id: `rev_${Date.now()}`,
      createdAt: new Date().toLocaleString('zh-CN'),
    };
    setState((prev) => ({
      ...prev,
      reviewLogs: [newEntry, ...(prev.reviewLogs || [])],
      studyActivity: bumpTodayActivity(prev.studyActivity, 3),
    }));
  }, []);

  const updateReviewRetro = useCallback((id: string, retroVerdict: string) => {
    setState((prev) => ({
      ...prev,
      reviewLogs: (prev.reviewLogs || []).map((r) =>
        r.id === id ? { ...r, retroVerdict } : r
      ),
    }));
  }, []);

  const deleteReviewLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reviewLogs: (prev.reviewLogs || []).filter((r) => r.id !== id),
    }));
  }, []);

  const toggleBookRead = useCallback((bookId: string) => {
    setState((prev) => {
      const cur = prev.readBooks || [];
      const exists = cur.includes(bookId);
      return {
        ...prev,
        readBooks: exists ? cur.filter((id) => id !== bookId) : [...cur, bookId],
        studyActivity: exists ? prev.studyActivity || {} : bumpTodayActivity(prev.studyActivity, 2),
      };
    });
  }, []);

  const recordCrisisResult = useCallback((record: CrisisDecisionRecord) => {
    setState((prev) => ({
      ...prev,
      crisisResults: {
        ...(prev.crisisResults || {}),
        [record.scenarioId]: record,
      },
      studyActivity: bumpTodayActivity(prev.studyActivity, 2),
    }));
  }, []);

  const resetCrisisRun = useCallback(() => {
    setState((prev) => ({
      ...prev,
      crisisResults: {},
    }));
  }, []);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        app: `FinData Terminal v${db.meta.version}`,
        exportedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2
    );
  }, [state]);

  const importBackupJson = useCallback((rawText: string): { ok: boolean; msg: string } => {
    try {
      const parsed = JSON.parse(rawText);
      const payload = parsed?.data ?? parsed;
      if (!payload || typeof payload !== 'object') {
        return { ok: false, msg: 'JSON 格式不符合备份结构' };
      }
      setState((prev) => ({
        ...DEFAULT_STATE,
        ...payload,
        theme: payload.theme ? normalizeThemeMode(payload.theme) : prev.theme,
      }));
      return { ok: true, msg: '学习进度、SM-2复习排期、收藏与个人笔记已完整恢复！' };
    } catch {
      return { ok: false, msg: '无法解析 JSON 文件，请确认上传的是有效的备份文件。' };
    }
  }, []);

  const exportMarkdownHandbook = useCallback(() => {
    const lines: string[] = [
      '# 全球与中国金融市场数据端 · 个人重点复习手册',
      `> 导出时间：${new Date().toLocaleString('zh-CN')} | 基于 FinData Terminal v${db.meta.version}`,
      '',
    ];

    lines.push(`## 一、我的收藏条目 (${state.bookmarks.length} 条)`);
    if (state.bookmarks.length === 0) {
      lines.push('_暂未收藏条目，在百科中点击星标即可加入。_', '');
    } else {
      for (const uid of state.bookmarks) {
        const it = itemByUid[uid];
        if (!it) continue;
        lines.push(`### ${it.name} (\`${it.code}\`) · ${it.moduleName}`);
        lines.push(`- **核心机制/摘要**：${it.summary}`);
        lines.push(`- **排雷铁律**：${it.pitfall}`);
        if (state.notes[uid]) {
          lines.push(`- **我的笔记**：${state.notes[uid]}`);
        }
        lines.push('');
      }
    }

    const noteUids = Object.keys(state.notes).filter((uid) => !state.bookmarks.includes(uid));
    if (noteUids.length > 0) {
      lines.push(`## 二、其他个人笔记 (${noteUids.length} 条)`);
      for (const uid of noteUids) {
        const it = itemByUid[uid];
        if (!it) continue;
        lines.push(`- **${it.name} (\`${it.code}\`)**：${state.notes[uid]}`);
      }
      lines.push('');
    }

    lines.push(`## 三、盲测错题本 (${state.wrongQuizIds.length} 题)`);
    if (state.wrongQuizIds.length === 0) {
      lines.push('_目前错题本为空，继续保持！_', '');
    } else {
      for (const qid of state.wrongQuizIds) {
        const q = db.quizBank.find((x) => x.id === qid);
        if (!q) continue;
        lines.push(`- **[${q.id.toUpperCase()}] ${q.question}**`);
        lines.push(`  - 正确答案：${String.fromCharCode(65 + q.answer)}. ${q.options[q.answer]}`);
        lines.push(`  - 原理解析：${q.explanation}`);
      }
      lines.push('');
    }
    const chNoteIds = Object.keys(state.chapterNotes || {});
    if (chNoteIds.length > 0) {
      lines.push(`## 四、深度学院个人研读心得 (${chNoteIds.length} 篇)`);
      for (const chId of chNoteIds) {
        const ch = db.academyChapters?.find((c) => c.id === chId);
        if (!ch) continue;
        lines.push(`### 第 ${ch.chapterNum} 篇：${ch.title}`);
        lines.push(state.chapterNotes[chId]);
        lines.push('');
      }
    }

    const logs = state.reviewLogs || [];
    if (logs.length > 0) {
      lines.push(`## 五、个人周期复盘与五维宏观档案 (${logs.length} 期)`);
      for (const lg of logs) {
        lines.push(`### [${lg.cycleType}] ${lg.periodLabel} (${lg.createdAt})`);
        lines.push(`- **宏观象限判断**：${lg.macroRegime}`);
        lines.push(
          `- **五维背离红绿灯**：信用(${lg.radarSignals.credit}) · 曲线(${lg.radarSignals.curve}) · 商品(${lg.radarSignals.commodity}) · 宽度(${lg.radarSignals.breadth}) · 情绪(${lg.radarSignals.sentiment})`
        );
        if (lg.waterValveNote) lines.push(`- **水龙头快照**：${lg.waterValveNote}`);
        if (lg.coreThesis) lines.push(`- **核心研判与学习收获**：${lg.coreThesis}`);
        if (lg.falsifiableKpis) lines.push(`- **可证伪客观 KPI**：${lg.falsifiableKpis}`);
        if (lg.biasChecked.length > 0) lines.push(`- **行为偏差自省**：${lg.biasChecked.join(' / ')}`);
        if (lg.actionPlan) lines.push(`- **下周期行动计划**：${lg.actionPlan}`);
        if (lg.retroVerdict) lines.push(`- **事后回看验证**：${lg.retroVerdict}`);
        lines.push('');
      }
    }

    const crisisList = Object.values(state.crisisResults || {});
    if (crisisList.length > 0) {
      let nav = 100;
      for (const c of crisisList) {
        nav *= 1 + c.returnPct / 100;
      }
      lines.push(
        `## 六、历史危机盲测穿越战绩 (${crisisList.length}/12 战役 · 模拟净值 ¥${nav.toFixed(1)} 万)`
      );
      for (const c of crisisList) {
        const sign = c.returnPct >= 0 ? '+' : '';
        lines.push(`- 战役 \`${c.scenarioId}\`：策略 #${c.choiceIndex + 1} · 本场收益 ${sign}${c.returnPct.toFixed(1)}% (${c.playedAt})`);
      }
      lines.push('');
    }
    return lines.join('\n');
  }, [state]);

  const exportSyncCode = useCallback(() => {
    // 剔除空对象/空数组字段以极度精简同步码长度，适配微信/备忘录 3 秒电脑↔手机互传
    const compact: Record<string, unknown> = { theme: state.theme };
    if (Object.keys(state.statuses).length) compact.statuses = state.statuses;
    if (Object.keys(state.sm2).length) compact.sm2 = state.sm2;
    if (state.bookmarks.length) compact.bookmarks = state.bookmarks;
    if (Object.keys(state.notes).length) compact.notes = state.notes;
    if (state.compareUids.length) compact.compareUids = state.compareUids;
    if (state.wrongQuizIds.length) compact.wrongQuizIds = state.wrongQuizIds;
    if (state.solvedQuizIds.length) compact.solvedQuizIds = state.solvedQuizIds;
    if (state.readChapters.length) compact.readChapters = state.readChapters;
    if (state.lastChapterId) compact.lastChapterId = state.lastChapterId;
    if (Object.keys(state.chapterNotes).length) compact.chapterNotes = state.chapterNotes;
    if ((state.reviewLogs || []).length) compact.reviewLogs = state.reviewLogs;
    if ((state.readBooks || []).length) compact.readBooks = state.readBooks;
    if (Object.keys(state.studyActivity || {}).length) compact.studyActivity = state.studyActivity;
    if (Object.keys(state.crisisResults || {}).length) compact.crisisResults = state.crisisResults;

    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return `FDT9:${btoa(binary)}`;
  }, [state]);

  const importSyncCode = useCallback(
    (rawInput: string): { ok: boolean; msg: string } => {
      const trimmed = rawInput.trim();
      if (!trimmed) return { ok: false, msg: '请先粘贴从另一台设备复制的同步码。' };
      try {
        if (trimmed.startsWith('{')) {
          return importBackupJson(trimmed);
        }
        const body = trimmed.startsWith('FDT9:') ? trimmed.slice(5) : trimmed;
        const binary = atob(body.replace(/\s+/g, ''));
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const jsonText = new TextDecoder().decode(bytes);
        return importBackupJson(jsonText);
      } catch {
        return { ok: false, msg: '同步码解析失败，请确认完整复制了以 FDT9: 开头的全部字符。' };
      }
    },
    [importBackupJson]
  );

  const exportFullAcademyEbook = useCallback(() => {
    const chapters = db.academyChapters || [];
    const lines: string[] = [
      '# 经济学、现代金融学、二级市场数据端与全球资本运行全典',
      `> FinData Terminal v${db.meta.version} · 共 ${new Set(chapters.map((c) => c.volumeCode)).size} 大书卷 ${chapters.length} 篇机构级专著（含个人研读心得）`,
      `> 导出时间：${new Date().toLocaleString('zh-CN')}`,
      '',
      '## 全书总目录',
      '',
    ];

    let curVol = '';
    for (const ch of chapters) {
      if (ch.volume !== curVol) {
        curVol = ch.volume;
        lines.push(`### ${ch.volume}`);
      }
      lines.push(`- 第 ${String(ch.chapterNum).padStart(2, '0')} 篇：${ch.title}（${ch.level} · 约${ch.readMinutes}分钟）`);
    }
    lines.push('', '---', '');

    for (const ch of chapters) {
      lines.push(`## 第 ${String(ch.chapterNum).padStart(2, '0')} 篇 · ${ch.title}`);
      lines.push(`> **所属书卷**：${ch.volume} | **难度**：${ch.level} | **预计研读**：${ch.readMinutes} 分钟`);
      lines.push(`> **本篇终极问题**：${ch.coreQuestion}`);
      lines.push('');

      if (ch.keyEquations && ch.keyEquations.length > 0) {
        lines.push('### 核心底层方程与量化恒等式');
        for (const eq of ch.keyEquations) {
          lines.push(`- **${eq.label}**：\`${eq.formula}\``);
          if (eq.note) lines.push(`  - 说明：${eq.note}`);
        }
        lines.push('');
      }

      for (const sec of ch.sections) {
        lines.push(`### ${sec.heading}`);
        if (sec.lead) lines.push(sec.lead, '');
        if (sec.table) {
          const headers = sec.table.headers.map((h) => h.replace(/\n/g, ' '));
          lines.push(`| ${headers.join(' | ')} |`);
          lines.push(`| ${headers.map(() => '---').join(' | ')} |`);
          for (const row of sec.table.rows) {
            lines.push(`| ${row.map((c) => c.replace(/\n/g, '<br/>').replace(/\|/g, '\\|')).join(' | ')} |`);
          }
          lines.push('');
        }
        if (sec.bullets) {
          for (const b of sec.bullets) {
            lines.push(`- ${b}`);
          }
          lines.push('');
        }
        if (sec.callout) {
          lines.push(`> **[${sec.callout.title}]** ${sec.callout.text}`, '');
        }
      }

      if (ch.selfCheck && ch.selfCheck.length > 0) {
        lines.push('### 合上屏幕自检追问');
        ch.selfCheck.forEach((q, idx) => lines.push(`${idx + 1}. ${q}`));
        lines.push('');
      }

      const myNote = state.chapterNotes?.[ch.id]?.trim();
      if (myNote) {
        lines.push('### 我的本篇个人研读心得');
        lines.push(myNote, '');
      }
      lines.push('---', '');
    }

    return lines.join('\n');
  }, [state.chapterNotes]);

  const resetProgress = useCallback(() => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      theme: prev.theme,
    }));
  }, []);

  return {
    state,
    dueReviewUids,
    setThemeMode,
    toggleTheme,
    setItemStatus,
    reviewSm2Card,
    toggleBookmark,
    setItemNote,
    toggleCompareUid,
    setCompareUids,
    recordQuizResult,
    toggleChapterRead,
    setLastChapterId,
    setChapterNote,
    addReviewLog,
    updateReviewRetro,
    deleteReviewLog,
    toggleBookRead,
    recordCrisisResult,
    resetCrisisRun,
    exportBackupJson,
    importBackupJson,
    exportSyncCode,
    importSyncCode,
    exportMarkdownHandbook,
    exportFullAcademyEbook,
    resetProgress,
  };
}
