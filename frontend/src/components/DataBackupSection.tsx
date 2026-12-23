import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  FileJson,
  FileSpreadsheet,
  Upload
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { ImportSummary, workoutApi } from '../api/client';
import { getLocalDateString } from '../utils/numberInput';
import { haptics } from '../utils/haptics';

interface DataBackupSectionProps {
  onRestored: () => void | Promise<void>;
}

/**
 * 数据备份与恢复卡片（JSON / CSV 导出、安卓剪贴板兜底、JSON 合并/覆盖恢复）
 * 已从 DashboardPage 迁移至设置弹窗内统一管理
 */
export const DataBackupSection: React.FC<DataBackupSectionProps> = ({ onRestored }) => {
  const [importMode, setImportMode] = useState<'MERGE' | 'OVERWRITE'>('MERGE');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportSummary | null>(null);
  const [exportTip, setExportTip] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const exportBlobSafely = async (blob: Blob, filename: string, mimeType: string) => {
    setExportTip(null);
    if (
      Capacitor.isNativePlatform() &&
      typeof navigator !== 'undefined' &&
      'share' in navigator
    ) {
      try {
        const file = new File([blob], filename, { type: mimeType });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: filename
          });
          setExportTip(`已呼出系统分享保存 ${filename}`);
          return;
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);

    if (Capacitor.isNativePlatform()) {
      setExportTip('若手机未弹出下载，请点击下方「复制 JSON 备份到剪贴板」粘贴保存');
    }
  };

  const handleExportJson = async () => {
    haptics.medium();
    try {
      const blob = await workoutApi.exportJsonBackup();
      const dateStr = getLocalDateString();
      await exportBlobSafely(blob, `hevy-tracker-backup-${dateStr}.json`, 'application/json');
      haptics.success();
    } catch {
      haptics.warning();
      alert('导出 JSON 备份失败，请确认存储或后端服务正常运行');
    }
  };

  const handleExportCsv = async () => {
    haptics.medium();
    try {
      const blob = await workoutApi.exportCsvWorkouts();
      const dateStr = getLocalDateString();
      await exportBlobSafely(blob, `hevy-tracker-workouts-${dateStr}.csv`, 'text/csv');
      haptics.success();
    } catch {
      haptics.warning();
      alert('导出 CSV 训练明细失败，请确认存储或后端服务正常运行');
    }
  };

  const handleCopyJsonBackup = async () => {
    haptics.light();
    try {
      const blob = await workoutApi.exportJsonBackup();
      const text = await blob.text();
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      haptics.success();
      setExportTip('完整 JSON 备份已复制到剪贴板，可粘贴到备忘录或微信文件传输助手保存');
    } catch {
      haptics.warning();
      alert('复制失败：当前环境不支持剪贴板写入');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      importMode === 'OVERWRITE' &&
      !window.confirm('覆盖模式将清空当前所有训练记录、模板与体重数据并替换为备份文件内容，确认继续？')
    ) {
      e.target.value = '';
      return;
    }

    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const summary = await workoutApi.importJsonBackup(parsed, importMode);
      haptics.success();
      setImportResult(summary);
      await onRestored();
    } catch {
      haptics.warning();
      alert('导入失败：请检查所选文件是否为有效的 Hevy Tracker JSON 备份文件');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0B0E14]/70">
      <div>
        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
          数据备份与恢复 (JSON / CSV)
        </h4>
        <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
          导出全量 JSON 快照用于卸载更新/换机恢复，或导出 CSV 明细表用于 Excel 分析
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleExportJson}
          className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50 px-2 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/40 dark:bg-blue-600/15 dark:text-blue-300 dark:hover:bg-blue-600/25"
        >
          <FileJson className="h-3.5 w-3.5 shrink-0" />
          <span>导出 JSON 备份</span>
        </button>
        <button
          type="button"
          onClick={handleExportCsv}
          className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-600/15 dark:text-emerald-300 dark:hover:bg-emerald-600/25"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
          <span>导出 CSV 明细</span>
        </button>
      </div>

      <button
        type="button"
        onClick={handleCopyJsonBackup}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#131822] dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <Copy className="h-3.5 w-3.5 shrink-0" />
        <span>复制 JSON 备份到剪贴板（安卓防丢兜底）</span>
      </button>

      {exportTip && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-2 text-[11px] text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
          {exportTip}
        </div>
      )}

      <div className="space-y-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="shrink-0 text-slate-500 dark:text-slate-400">恢复策略：</span>
          <select
            value={importMode}
            onChange={(e) => {
              haptics.light();
              setImportMode(e.target.value as 'MERGE' | 'OVERWRITE');
            }}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#131822] dark:text-slate-200"
          >
            <option value="MERGE">增量合并（去重追加）</option>
            <option value="OVERWRITE">清空覆盖（完全还原）</option>
          </select>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={importing}
          onClick={() => {
            haptics.light();
            fileInputRef.current?.click();
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
        >
          <Upload className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          <span>{importing ? '正在恢复...' : '选择 JSON 备份恢复'}</span>
        </button>
      </div>

      {importResult && (
        <div className="animate-modal-pop flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <div className="font-semibold">
              恢复完成（{importResult.mode === 'OVERWRITE' ? '清空覆盖模式' : '增量合并模式'}）
            </div>
            <div className="mt-0.5 text-emerald-700 dark:text-emerald-300/90">
              动作 {importResult.exercisesImported} 个 · 模板 {importResult.routinesImported} 套 · 训练 {importResult.workoutsImported} 次 · 体重 {importResult.bodyMetricsImported} 条
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
