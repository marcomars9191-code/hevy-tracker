import React, { useEffect, useState } from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { Activity, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { VolumeStatus, WeeklyMuscleVolumeResponse } from '../types/workout';
import { workoutApi } from '../api/client';
import { haptics } from '../utils/haptics';

interface MuscleRadarCardProps {
  refreshSignal: number;
}

const STATUS_META: Record<
  VolumeStatus,
  { badge: string; text: string; barColor: string }
> = {
  LOW: {
    badge: '容量偏低',
    text: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
    barColor: 'bg-amber-400'
  },
  MAINTENANCE: {
    badge: '维持/起步',
    text: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
    barColor: 'bg-sky-400'
  },
  OPTIMAL: {
    badge: '黄金增肌',
    text: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
    barColor: 'bg-emerald-400'
  },
  HIGH: {
    badge: '疲劳预警',
    text: 'text-rose-300 bg-rose-500/15 border-rose-500/30',
    barColor: 'bg-rose-400'
  }
};

export const MuscleRadarCard: React.FC<MuscleRadarCardProps> = ({ refreshSignal }) => {
  const [days, setDays] = useState<7 | 28>(7);
  const [data, setData] = useState<WeeklyMuscleVolumeResponse | null>(null);

  useEffect(() => {
    workoutApi
      .getWeeklyMuscleVolume(days)
      .then(setData)
      .catch(() => setData(null));
  }, [days, refreshSignal]);

  const muscles = data?.muscles ?? [];
  const maxVal = Math.max(12, ...muscles.map((m) => Math.ceil(m.weeklyAvgSets)));
  const hasHighFatigue = muscles.some((m) => m.status === 'HIGH');

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#131822] p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-white">
            <Activity className="h-4 w-4 text-blue-400" /> 每周各肌群有效组数分布
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            仅统计已完成正式组（已剔除热身组） · 增肌黄金建议 10-20 组/周
          </p>
        </div>

        <div className="flex shrink-0 rounded-lg border border-slate-700 bg-[#0B0E14] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => {
              if (days !== 7) {
                haptics.light();
                setDays(7);
              }
            }}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              days === 7 ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            近 7 天
          </button>
          <button
            type="button"
            onClick={() => {
              if (days !== 28) {
                haptics.light();
                setDays(28);
              }
            }}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              days === 28 ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            28天周均
          </button>
        </div>
      </div>

      {/* 雷达图 */}
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="74%" data={muscles}>
            <PolarGrid stroke="#252E40" />
            <PolarAngleAxis
              dataKey="label"
              tick={{ fill: '#CBD5E1', fontSize: 12, fontWeight: 600 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, maxVal]}
              tick={{ fill: '#64748B', fontSize: 10 }}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0B0E14',
                borderColor: '#334155',
                borderRadius: 12,
                fontSize: 12
              }}
              formatter={(value: number) => [`${value} 组/周`, '周均有效组']}
            />
            <Radar
              name="有效组数"
              dataKey="weeklyAvgSets"
              stroke="#38BDF8"
              strokeWidth={2}
              fill="#2563EB"
              fillOpacity={0.45}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* 综合容量与疲劳教练提示 */}
      {data && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
            hasHighFatigue
              ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
              : 'border-blue-500/30 bg-blue-500/10 text-blue-200'
          }`}
        >
          {hasHighFatigue ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          ) : data.totalWorkingSets >= 30 ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
          )}
          <div>
            <div className="font-semibold">
              {days === 7 ? '本周' : '近 4 周周均'}合计有效组：{data.weeklyAvgTotalSets} 组
            </div>
            <div className="mt-0.5 leading-relaxed opacity-90">{data.overallAdvice}</div>
          </div>
        </div>
      )}

      {/* 分肌群明细与建议 */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {muscles.map((m) => {
          const meta = STATUS_META[m.status];
          const fillPct = Math.min(100, Math.round((m.weeklyAvgSets / 20) * 100));
          return (
            <div
              key={m.muscleGroup}
              className="rounded-xl border border-slate-800/90 bg-[#0B0E14]/70 p-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">{m.label}</span>
                  <span className="font-mono text-xs text-slate-300">
                    {m.weeklyAvgSets} 组/周
                  </span>
                </div>
                <span
                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${meta.text}`}
                >
                  {meta.badge}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${meta.barColor}`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] leading-snug text-slate-400">{m.advice}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
