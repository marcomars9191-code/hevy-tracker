import React from 'react';
import { ChevronUp, Timer, Dumbbell } from 'lucide-react';
import { haptics } from '../utils/haptics';

export interface ActiveWorkoutSummary {
  name: string;
  elapsedSeconds: number;
  completedSets: number;
  liveVolume: number;
  restSecondsLeft: number;
}

interface ActiveWorkoutPillProps {
  summary: ActiveWorkoutSummary;
  onExpand: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ActiveWorkoutPill: React.FC<ActiveWorkoutPillProps> = ({
  summary,
  onExpand
}) => {
  const isResting = summary.restSecondsLeft > 0;

  return (
    <div className="animate-slide-up fixed bottom-[68px] left-0 right-0 z-30 mx-auto max-w-2xl px-3">
      <button
        type="button"
        onClick={() => {
          haptics.medium();
          onExpand();
        }}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-white/95 px-3.5 py-2.5 text-left shadow-xl shadow-slate-900/10 backdrop-blur hover:border-blue-300 dark:border-blue-500/45 dark:bg-[#131822]/95 dark:shadow-2xl dark:shadow-black/60 dark:hover:border-blue-400/70"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {/* 动态呼吸指示灯 + 图标 */}
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-600/20 dark:text-blue-400">
            <Dumbbell className="h-4 w-4" />
            <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
          </div>

          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
              {summary.name || '训练进行中'}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {formatClock(summary.elapsedSeconds)}
              </span>
              <span>·</span>
              <span>{summary.completedSets} 组</span>
              <span>·</span>
              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                {summary.liveVolume.toFixed(0)} kg
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isResting && (
            <span className="flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 font-mono text-xs font-bold text-blue-700 ring-1 ring-blue-200 dark:bg-blue-600/25 dark:text-blue-300 dark:ring-blue-500/40">
              <Timer className="h-3.5 w-3.5 animate-pulse" />
              {formatClock(summary.restSecondsLeft)}
            </span>
          )}
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-200">
            <ChevronUp className="h-4 w-4" />
          </div>
        </div>
      </button>
    </div>
  );
};
