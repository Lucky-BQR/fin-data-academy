import React, { useRef, useState } from 'react';
import {
  X,
  Download,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Copy,
  BookOpen,
} from 'lucide-react';
import { db } from '../data/db';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  onExportJson: () => string;
  onImportJson: (raw: string) => { ok: boolean; msg: string };
  onExportSyncCode: () => string;
  onImportSyncCode: (code: string) => { ok: boolean; msg: string };
  onExportMarkdown: () => string;
  onExportFullEbook: () => string;
}

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const BackupModal: React.FC<BackupModalProps> = ({
  open,
  onClose,
  onExportJson,
  onImportJson,
  onExportSyncCode,
  onImportSyncCode,
  onExportMarkdown,
  onExportFullEbook,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [syncInput, setSyncInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!open) return null;

  const dateTag = new Date().toISOString().slice(0, 10);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result || ''));
      setFeedback(res);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleCopySyncCode = async () => {
    const code = onExportSyncCode();
    try {
      await navigator.clipboard.writeText(code);
      setFeedback({
        ok: true,
        msg: `已复制跨端同步码（共 ${code.length} 字符）！直接通过微信发给手机/电脑，在另一端粘贴即可 3 秒无缝接续全部进度与复盘。`,
      });
    } catch {
      setSyncInput(code);
      setFeedback({
        ok: true,
        msg: '已将同步码填入下方输入框，请全选手动复制后粘贴到另一台设备！',
      });
    }
  };

  const handleApplySyncCode = () => {
    const res = onImportSyncCode(syncInput);
    setFeedback(res);
    if (res.ok) setSyncInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1321] p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              跨设备同步 · 备份迁移 · 电子书导出中心
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              100% 本地隐私存储；支持 3 秒剪贴板同步码手机↔电脑互传，及一键导出全本精装电子书。
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. 电脑 ↔ 手机 3 秒剪贴板同步码专区 */}
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/[0.06] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-cyan-500 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                电脑 ↔ 手机 · 3 秒剪贴板同步码（免传文件）
              </span>
            </div>
            <button
              onClick={handleCopySyncCode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition"
            >
              <Copy className="w-3.5 h-3.5" />
              一键复制本机同步码
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={syncInput}
              onChange={(e) => setSyncInput(e.target.value)}
              placeholder="在此粘贴另一台设备复制的 FDT9:... 同步码..."
              className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#070B14] px-3 py-1.5 font-mono text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
            />
            <button
              onClick={handleApplySyncCode}
              className="shrink-0 rounded-lg border border-cyan-500/40 bg-white dark:bg-slate-900 hover:bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-600 dark:text-cyan-400 transition"
            >
              粘贴恢复
            </button>
          </div>
        </div>

        {/* 2. 文件备份与电子书导出区 */}
        <div className="space-y-2.5">
          <button
            onClick={() => {
              downloadTextFile(
                `FinData深度学院全典_8卷32篇精装电子书_${dateTag}.md`,
                onExportFullEbook(),
                'text/markdown;charset=utf-8'
              );
              setFeedback({
                ok: true,
                msg: '已导出《8 卷 32 篇深度学院全本精装电子书 (.md)》，内含你写的个人研读心得，可直接导入 Obsidian / Notion / Typora 阅读！',
              });
            }}
            className="w-full flex items-center gap-3 rounded-xl border border-purple-500/30 bg-purple-500/[0.06] hover:border-purple-500/70 p-3.5 transition text-left"
          >
            <BookOpen className="w-5 h-5 text-purple-500 shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                一键导出《8 卷 32 篇全本精装 Markdown 电子书》(.md)
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                汇总全部 32 篇机构专著、核心公式、对照表与你写下的个人心得，适合 Obsidian / 离线收藏
              </div>
            </div>
          </button>

          <button
            onClick={() => {
              downloadTextFile(
                `FinData_个人笔记与复盘手册_${dateTag}.md`,
                onExportMarkdown(),
                'text/markdown;charset=utf-8'
              );
              setFeedback({
                ok: true,
                msg: '已生成个人专属复习手册（含收藏条目、盲测错题、学院心得与全部五维周期复盘档案）！',
              });
            }}
            className="w-full flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] p-3.5 hover:border-amber-500/60 transition text-left"
          >
            <FileText className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                导出个人收藏、错题、心得与周期复盘汇总 (.md)
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                自动排版生成你的个人专属复盘与排雷精华笔记
              </div>
            </div>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                downloadTextFile(
                  `FinData_Backup_${dateTag}.json`,
                  onExportJson(),
                  'application/json;charset=utf-8'
                );
                setFeedback({
                  ok: true,
                  msg: '已下载完整 JSON 备份文件（含进度、SM-2、学院笔记与周期复盘档案）。',
                });
              }}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] p-3 hover:border-blue-500/60 transition text-left"
            >
              <Download className="w-4 h-4 text-blue-500 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white">导出完整备份 (.json)</div>
                <div className="text-[11px] text-slate-500 truncate">
                  {db.meta.totalItems}条·{db.academyChapters?.length || 32}篇·{db.meta.totalQuizzes}题与复盘
                </div>
              </div>
            </button>

            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] p-3 hover:border-emerald-500/60 transition text-left"
            >
              <Upload className="w-4 h-4 text-emerald-500 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white">上传恢复备份 (.json)</div>
                <div className="text-[11px] text-slate-500 truncate">导入旧备份无损恢复</div>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleFileChange}
              />
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
              feedback.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.msg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
