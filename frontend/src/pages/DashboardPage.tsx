import React, { useEffect, useState } from 'react';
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
import { Trophy, Flame, Calendar, Scale, Plus } from 'lucide-react';
import {
  BodyMetric,
  Exercise,
  StatsResponse,
  WorkoutSession
} from '../types/workout';
import { workoutApi } from '../api/client';
import { MuscleRadarCard } from '../components/MuscleRadarCard';
import { useTheme } from '../context/ThemeContext';
import { getLocalDateString } from '../utils/numberInput';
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

  const chartGridColor = isDark ? '#1E293B' : '#E2E8F0';
  const chartAxisColor = isDark ? '#94A3B8' : '#64748B';
  const chartTooltipStyle = isDark
    ? {
        backgroundColor: '#0B0E14',
        borderColor: '#334155',
        borderRadius: 12,
        color: '#F8FAFC',
        fontSize: 12
      }
    : {
        backgroundColor: '#FFFFFF',
        borderColor: '#CBD5E1',
        borderRadius: 12,
        color: '#0F172A',
        fontSize: 12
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
    const today = getLocalDateString();
    await workoutApi.saveBodyMetric({
      recordDate: today,
      weightKg: w,
      notes: noteInput.trim() || undefined
    });
    setWeightInput('');
    setNoteInput('');
    onRefreshMetrics();
  };

  return (
    <div className="animate-tab-enter mx-auto max-w-2xl space-y-5 p-4 pb-24">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">训练数据看板</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">渐进超负荷追踪 · 肌群周容量、1RM 曲线与体重趋势</p>
      </div>

      {/* 核心指标卡片 */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> 累计训练
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">
            {stats?.totalWorkouts ?? 0}
            <span className="ml-1 text-xs font-normal text-slate-400">次</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Flame className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> 累计容量
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {((stats?.totalVolumeKg ?? 0) / 1000).toFixed(1)}
            <span className="ml-1 text-xs font-normal text-slate-400">吨</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" /> 个人纪录
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400">
            {stats?.totalPrs ?? 0}
            <span className="ml-1 text-xs font-normal text-slate-400">PR</span>
          </div>
        </div>
      </div>

      {/* 每周各肌群训练组数分布雷达图与容量建议 */}
      <MuscleRadarCard refreshSignal={sessions.length} />

      {/* 单次训练总容量柱状图 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
        <div className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">单次训练总容量趋势 (kg)</div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats?.volumeTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
              <XAxis dataKey="date" stroke={chartAxisColor} fontSize={11} />
              <YAxis stroke={chartAxisColor} fontSize={11} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Bar dataKey="volume" name="总容量 (kg)" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 动作预估 1RM 进步曲线 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">动作预估 1RM 进步曲线</span>
          <select
            value={selectedExId}
            onChange={(e) => {
              haptics.light();
              setSelectedExId(Number(e.target.value));
            }}
            className="max-w-[180px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-200"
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
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                <XAxis dataKey="date" stroke={chartAxisColor} fontSize={11} />
                <YAxis stroke={chartAxisColor} fontSize={11} domain={['auto', 'auto']} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="max1rm"
                  name="预估 1RM (kg)"
                  stroke={isDark ? '#10B981' : '#059669'}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: isDark ? '#10B981' : '#059669' }}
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
            inputMode="decimal"
            required
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder="体重 kg"
            className="w-24 min-w-0 shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white dark:placeholder-slate-500"
          />
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="备注（如：晨起空腹）"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500"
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
              <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
              <XAxis dataKey="recordDate" stroke={chartAxisColor} fontSize={10} />
              <YAxis stroke={chartAxisColor} fontSize={11} domain={['dataMin - 1', 'dataMax + 1']} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Line
                type="monotone"
                dataKey="weightKg"
                name="体重 (kg)"
                stroke={isDark ? '#38BDF8' : '#0284C7'}
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: isDark ? '#38BDF8' : '#0284C7' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
