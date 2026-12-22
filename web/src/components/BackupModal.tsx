import React, { useRef, useState } from 'react';
import { X, Download, Upload, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { db } from '../data/db';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  onExportJson: () => string;
  onImportJson: (raw: string) => { ok: boolean; msg: string };
  onExportMarkdown: () => string;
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
  onExportMarkdown,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1321] p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              学习进度、笔记与复习手册 · 备份中心
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              防止浏览器清理缓存丢失进度，支持跨电脑迁移或一键生成 Markdown 笔记
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => {
              downloadTextFile(
                `FinData_Backup_${dateTag}.json`,
                onExportJson(),
                'application/json;charset=utf-8'
              );
              setFeedback({ ok: true, msg: '已下载完整 JSON 备份（含掌握状态、SM-2复习排期、收藏、个人笔记与错题本）。' });
            }}
            className="w-full flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] p-4 hover:border-blue-500/60 transition text-left"
          >
            <Download className="w-5 h-5 text-blue-500 shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                导出完整进度与笔记备份 (.json)
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                完整保留 {db.meta.totalItems} 条学习进度、{db.academyChapters?.length || 32} 篇深度学院精读心得、个人周期复盘档案、Anki SM-2 参数与 {db.meta.totalQuizzes} 题答题记录
              </div>
            </div>
          </button>

          <button
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] p-4 hover:border-emerald-500/60 transition text-left"
          >
            <Upload className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                导入并恢复本地备份 (.json)
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                上传先前导出的 JSON 备份文件，立即无损恢复全部进度与个人笔记
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleFileChange}
            />
          </button>

          <button
            onClick={() => {
              downloadTextFile(
                `金融数据重点复习手册_${dateTag}.md`,
                onExportMarkdown(),
                'text/markdown;charset=utf-8'
              );
              setFeedback({ ok: true, msg: '已导出 Markdown 个人重点复习手册（含收藏条目、个人笔记与错题解析）。' });
            }}
            className="w-full flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080D18] p-4 hover:border-purple-500/60 transition text-left"
          >
            <FileText className="w-5 h-5 text-purple-500 shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                一键导出我的收藏/笔记/错题手册 (.md)
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                直接导入 Obsidian / Notion / 飞书文档随时复盘阅读
              </div>
            </div>
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
              feedback.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
            }`}
          >
            {feedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{feedback.msg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
