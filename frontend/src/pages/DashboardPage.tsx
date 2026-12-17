import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import {
  Trophy,
  Flame,
  Calendar,
  Scale,
  Plus,
  Upload,
  FileJson,
  FileSpreadsheet,
  CheckCircle2
} from 'lucide-react';
import {
  BodyMetric,
  Exercise,
  StatsResponse,
  WorkoutSession
} from '../types/workout';
import { ImportSummary, workoutApi } from '../api/client';
import { MuscleRadarCard } from '../components/MuscleRadarCard';
import { useTheme } from '../context/ThemeContext';
import { haptics } from '../utils/haptics';

interface DashboardPageProps {
  stats: StatsResponse | null;
  sessions: WorkoutSession[];
  exercises: Exercise[];
  bodyMetrics: BodyMetric[];
  onRefreshMetrics: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  stats,
  sessions,
  exercises,
  bodyMetrics,
  onRefreshMetrics
}) => {
  const { isDark } = useTheme();
  const [selectedExId, setSelectedExId] = useState<number>(exercises[0]?.id || 1);
  const [exProgress, setExProgress] = useState<
    Array<{ date: string; max1rm: number; maxWeight: number }>
  >([]);
  const [weightInput, setWeightInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const [importMode, setImportMode] = useState<'MERGE' | 'OVERWRITE'>('MERGE');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportSummary | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const axisStroke = isDark ? '#64748B' : '#64748B';
  const tooltipStyle = isDark
    ? {
        backgroundColor: '#0B0E14',
        borderColor: '#334155',
        borderRadius: 12,
        color: '#F8FAFC',
        fontSize: 12
      }
    : {
        backgroundColor: '#FFFFFF',
        borderColor: '#E2E8F0',
        borderRadius: 12,
        color: '#0F172A',
        fontSize: 12,
        boxShadow: '0 10px 15px -3px rgba(15, 23, 42, 0.08)'
      };

  useEffect(() => {
    if (exercises.length > 0 && !exercises.some((e) => e.id === selectedExId)) {
      setSelectedExId(exercises[0].id);
    }
  }, [exercises, selectedExId]);

  useEffect(() => {
    if (!selectedExId) return;
    workoutApi.getExerciseProgress(selectedExId).then(setExProgress).catch(() => setExProgress([]));
  }, [selectedExId, sessions]);

  const handleAddWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightInput);
    if (!w || w < 20 || w > 300) {
      haptics.warning();
      return;
    }
    haptics.success();
    const today = new Date().toISOString().slice(0, 10);
    await workoutApi.saveBodyMetric({
      recordDate: today,
      weightKg: w,
      notes: noteInput.trim() || undefined
    });
    setWeightInput('');
    setNoteInput('');
    onRefreshMetrics();
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => {
      window.URL.revokeObjectURL(url);
    }, 1000);
  };

  const handleExportJson = async () => {
    haptics.medium();
    try {
      const blob = await workoutApi.exportJsonBackup();
      const dateStr = new Date().toISOString().slice(0, 10);
      triggerDownload(blob, `hevy-tracker-backup-${dateStr}.json`);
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
      const dateStr = new Date().toISOString().slice(0, 10);
      triggerDownload(blob, `hevy-tracker-workouts-${dateStr}.csv`);
      haptics.success();
    } catch {
      haptics.warning();
      alert('导出 CSV 训练明细失败，请确认存储或后端服务正常运行');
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
      setImportResult(summary);
      haptics.success();
      onRefreshMetrics();
    } catch {
      haptics.warning();
      alert('导入失败：请检查所选文件是否为有效的 Hevy Tracker JSON 备份文件');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div className="animate-tab-enter mx-auto max-w-2xl space-y-5 p-4 pb-24">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">训练数据看板</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          渐进超负荷追踪 · 肌群周容量、1RM 曲线与体重趋势
        </p>
      </div>

      {/* 核心指标卡片 */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> 累计训练
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">
            {stats?.totalWorkouts ?? 0}
            <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">次</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Flame className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> 累计容量
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {((stats?.totalVolumeKg ?? 0) / 1000).toFixed(1)}
            <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">吨</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" /> 个人纪录
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400">
            {stats?.totalPrs ?? 0}
            <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">PR</span>
          </div>
        </div>
      </div>

      {/* 每周各肌群训练组数分布雷达图与容量建议 */}
      <MuscleRadarCard refreshSignal={sessions.length} />

      {/* 单次训练总容量柱状图 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
        <div className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
          单次训练总容量趋势 (kg)
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats?.volumeTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="date" stroke={axisStroke} fontSize={11} />
              <YAxis stroke={axisStroke} fontSize={11} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="volume" name="总容量 (kg)" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 动作预估 1RM 进步曲线 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            动作预估 1RM 进步曲线
          </span>
          <select
            value={selectedExId}
            onChange={(e) => {
              haptics.light();
              setSelectedExId(Number(e.target.value));
            }}
            className="max-w-[180px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-200"
          >
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>
        {exProgress.length > 0 ? (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={exProgress}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="date" stroke={axisStroke} fontSize={11} />
                <YAxis stroke={axisStroke} fontSize={11} domain={['auto', 'auto']} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="max1rm"
                  name="预估 1RM (kg)"
                  stroke={isDark ? '#10B981' : '#059669'}
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
            该动作暂无多次训练记录，完成两次训练后自动生成渐进曲线
          </div>
        )}
      </div>

      {/* 体重追踪 */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
            <Scale className="h-4 w-4 text-sky-600 dark:text-sky-400" /> 体重变化追踪 (kg)
          </span>
          {bodyMetrics.length > 0 && (
            <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400">
              最新：{bodyMetrics[bodyMetrics.length - 1].weightKg} kg
            </span>
          )}
        </div>

        <form onSubmit={handleAddWeight} className="flex w-full items-center gap-2">
          <input
            type="number"
            step="0.1"
            required
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder="体重 kg"
            className="w-24 min-w-0 shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="备注（如：晨起空腹）"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <button
            type="submit"
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-sky-700"
          >
            <Plus className="h-3.5 w-3.5" /> 记录
          </button>
        </form>

        <div className="h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={bodyMetrics}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="recordDate" stroke={axisStroke} fontSize={10} />
              <YAxis stroke={axisStroke} fontSize={11} domain={['dataMin - 1', 'dataMax + 1']} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line
                type="monotone"
                dataKey="weightKg"
                name="体重 (kg)"
                stroke={isDark ? '#38BDF8' : '#0284C7'}
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 数据备份与迁移 */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            数据备份与恢复 (JSON / CSV)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            导出全量 JSON 快照用于跨设备迁移恢复，或导出 CSV 明细表用于 Excel / Python 离线分析
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50 px-2 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/40 dark:bg-blue-600/15 dark:text-blue-300 dark:hover:bg-blue-600/25"
          >
            <FileJson className="h-4 w-4 shrink-0" />
            <span>导出 JSON 备份</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-600/15 dark:text-emerald-300 dark:hover:bg-emerald-600/25"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0" />
            <span>导出 CSV 明细</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800/80">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">恢复策略：</span>
            <select
              value={importMode}
              onChange={(e) => {
                haptics.light();
                setImportMode(e.target.value as 'MERGE' | 'OVERWRITE');
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-200"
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
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            <Upload className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            {importing ? '正在恢复...' : '选择 JSON 备份恢复'}
          </button>
        </div>

        {importResult && (
          <div className="animate-modal-pop flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <div className="font-semibold">
                恢复完成（{importResult.mode === 'OVERWRITE' ? '清空覆盖模式' : '增量合并模式'}）
              </div>
              <div className="mt-0.5 text-emerald-700 dark:text-emerald-300/90">
                新增动作 {importResult.exercisesImported} 个 · 恢复模板 {importResult.routinesImported} 套 · 恢复训练 {importResult.workoutsImported} 次 · 更新体重 {importResult.bodyMetricsImported} 条
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 历史训练日志列表 */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          最近训练历史 ({sessions.length})
        </h2>
        {sessions.map((s) => {
          const prCount = s.sets.filter((st) => st.isPr).length;
          return (
            <div
              key={s.id}
              className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#131822]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                    {s.name}
                    {prCount > 0 && (
                      <span className="flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
                        <Trophy className="h-3 w-3" /> {prCount} PR
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {s.startTime.replace('T', ' ').slice(0, 16)} · 时长{' '}
                    {Math.round(s.durationSeconds / 60)} 分钟 · 总容量 {s.totalVolume} kg
                  </div>
                </div>
              </div>
              <div className="space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-700 dark:border-slate-800/80 dark:text-slate-300">
                {s.sets.map((st, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <span>
                      {st.exercise?.name} · 第 {st.setOrder} 组
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {st.weightKg}kg × {st.reps}
                      {st.isPr && (
                        <span className="ml-1.5 font-semibold text-amber-600 dark:text-amber-400">
                          ★ PR
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
