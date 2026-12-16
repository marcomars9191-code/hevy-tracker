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
  const [selectedExId, setSelectedExId] = useState<number>(exercises[0]?.id || 1);
  const [exProgress, setExProgress] = useState<
    Array<{ date: string; max1rm: number; maxWeight: number }>
  >([]);
  const [weightInput, setWeightInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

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
    if (!w || w < 20 || w > 300) return;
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

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 pb-24">
      <div>
        <h1 className="text-xl font-bold text-white">训练数据看板</h1>
        <p className="text-xs text-slate-400">渐进超负荷追踪 · 容量、1RM 曲线与体重趋势</p>
      </div>

      {/* 核心指标卡片 */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-slate-800 bg-[#131822] p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Calendar className="h-3.5 w-3.5 text-blue-400" /> 累计训练
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-white">
            {stats?.totalWorkouts ?? 0}
            <span className="ml-1 text-xs font-normal text-slate-400">次</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#131822] p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Flame className="h-3.5 w-3.5 text-emerald-400" /> 累计容量
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">
            {((stats?.totalVolumeKg ?? 0) / 1000).toFixed(1)}
            <span className="ml-1 text-xs font-normal text-slate-400">吨</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#131822] p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Trophy className="h-3.5 w-3.5 text-amber-400" /> 个人纪录
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-400">
            {stats?.totalPrs ?? 0}
            <span className="ml-1 text-xs font-normal text-slate-400">PR</span>
          </div>
        </div>
      </div>

      {/* 单次训练总容量柱状图 */}
      <div className="rounded-2xl border border-slate-800 bg-[#131822] p-4">
        <div className="mb-3 text-sm font-semibold text-white">单次训练总容量趋势 (kg)</div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats?.volumeTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
              <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
              <YAxis stroke="#64748B" fontSize={11} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0B0E14', borderColor: '#334155', fontSize: 12 }}
              />
              <Bar dataKey="volume" name="总容量 (kg)" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 动作预估 1RM 进步曲线 */}
      <div className="rounded-2xl border border-slate-800 bg-[#131822] p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-white">动作预估 1RM 进步曲线</span>
          <select
            value={selectedExId}
            onChange={(e) => setSelectedExId(Number(e.target.value))}
            className="max-w-[180px] rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-1 text-xs text-slate-200"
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
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B0E14', borderColor: '#334155', fontSize: 12 }}
                />
                <Line
                  type="monotone"
                  dataKey="max1rm"
                  name="预估 1RM (kg)"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-500">
            该动作暂无多次训练记录，完成两次训练后自动生成渐进曲线
          </div>
        )}
      </div>

      {/* 体重追踪 */}
      <div className="rounded-2xl border border-slate-800 bg-[#131822] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
            <Scale className="h-4 w-4 text-sky-400" /> 体重变化追踪 (kg)
          </span>
          {bodyMetrics.length > 0 && (
            <span className="font-mono text-xs text-sky-400">
              最新：{bodyMetrics[bodyMetrics.length - 1].weightKg} kg
            </span>
          )}
        </div>

        <form onSubmit={handleAddWeight} className="flex gap-2">
          <input
            type="number"
            step="0.1"
            required
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder="今日体重 kg"
            className="w-28 rounded-xl border border-slate-700 bg-[#0B0E14] px-3 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="备注（如：晨起空腹）"
            className="flex-1 rounded-xl border border-slate-700 bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-300 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className="flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
          >
            <Plus className="h-3.5 w-3.5" /> 记录
          </button>
        </form>

        <div className="h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={bodyMetrics}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
              <XAxis dataKey="recordDate" stroke="#64748B" fontSize={10} />
              <YAxis stroke="#64748B" fontSize={11} domain={['dataMin - 1', 'dataMax + 1']} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0B0E14', borderColor: '#334155', fontSize: 12 }}
              />
              <Line
                type="monotone"
                dataKey="weightKg"
                name="体重 (kg)"
                stroke="#38BDF8"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 历史训练日志列表 */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold text-slate-300">最近训练历史 ({sessions.length})</h2>
        {sessions.map((s) => {
          const prCount = s.sets.filter((st) => st.isPr).length;
          return (
            <div
              key={s.id}
              className="rounded-2xl border border-slate-800 bg-[#131822] p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 font-bold text-white">
                    {s.name}
                    {prCount > 0 && (
                      <span className="flex items-center gap-0.5 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-400">
                        <Trophy className="h-3 w-3" /> {prCount} PR
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400">
                    {s.startTime.replace('T', ' ').slice(0, 16)} · 时长{' '}
                    {Math.round(s.durationSeconds / 60)} 分钟 · 总容量 {s.totalVolume} kg
                  </div>
                </div>
              </div>
              <div className="space-y-1 border-t border-slate-800/80 pt-2 text-xs text-slate-300">
                {s.sets.map((st, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <span>
                      {st.exercise?.name} · 第 {st.setOrder} 组
                    </span>
                    <span className="font-mono text-slate-400">
                      {st.weightKg}kg × {st.reps}
                      {st.isPr && <span className="ml-1.5 text-amber-400">★ PR</span>}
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
