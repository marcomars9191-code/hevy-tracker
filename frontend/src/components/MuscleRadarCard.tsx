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
    text: 'text-amber-700 bg-amber-50 border-amber-200',
    barColor: 'bg-amber-500'
  },
  MAINTENANCE: {
    badge: '维持/起步',
    text: 'text-sky-700 bg-sky-50 border-sky-200',
    barColor: 'bg-sky-500'
  },
  OPTIMAL: {
    badge: '黄金增肌',
    text: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    barColor: 'bg-emerald-500'
  },
  HIGH: {
    badge: '疲劳预警',
    text: 'text-rose-700 bg-rose-50 border-rose-200',
    barColor: 'bg-rose-500'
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
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <Activity className="h-4 w-4 text-blue-600" /> 每周各肌群有效组数分布
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            仅统计已完成正式组（已剔除热身组） · 增肌黄金建议 10-20 组/周
          </p>
        </div>

        <div className="flex shrink-0 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px]">
          <button
            onClick={() => {
              haptics.light();
              setDays(7);
            }}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              days === 7 ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            近 7 天
          </button>
          <button
            onClick={() => {
              haptics.light();
              setDays(28);
            }}
            className={`rounded-md px-2.5 py-1 font-medium transition ${
              days === 28 ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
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
            <PolarGrid stroke="#E2E8F0" />
            <PolarAngleAxis
              dataKey="label"
              tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, maxVal]}
              tick={{ fill: '#94A3B8', fontSize: 10 }}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E8F0',
                borderRadius: 12,
                color: '#0F172A',
                fontSize: 12,
                boxShadow: '0 10px 15px -3px rgba(15, 23, 42, 0.08)'
              }}
              formatter={(value: number) => [`${value} 组/周`, '周均有效组']}
            />
            <Radar
              name="有效组数"
              dataKey="weeklyAvgSets"
              stroke="#2563EB"
              strokeWidth={2}
              fill="#3B82F6"
              fillOpacity={0.3}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* 综合容量与疲劳教练提示 */}
      {data && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
            hasHighFatigue
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-blue-200 bg-blue-50 text-blue-800'
          }`}
        >
          {hasHighFatigue ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          ) : data.totalWorkingSets >= 30 ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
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
              className="rounded-xl border border-slate-100 bg-slate-50 p-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">{m.label}</span>
                  <span className="font-mono text-xs text-slate-600">
                    {m.weeklyAvgSets} 组/周
                  </span>
                </div>
                <span
                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${meta.text}`}
                >
                  {meta.badge}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${meta.barColor}`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] leading-snug text-slate-500">{m.advice}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
