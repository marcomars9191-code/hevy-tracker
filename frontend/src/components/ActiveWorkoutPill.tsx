import React, { useEffect, useState } from 'react';
import { ChevronUp, Clock, Timer } from 'lucide-react';
import { haptics } from '../utils/haptics';

export interface ActiveWorkoutSummary {
  name: string;
  elapsedSeconds: number;
  completedSetsCount: number;
  liveVolume: number;
  restEndTimeMs: number | null;
}

interface ActiveWorkoutPillProps {
  summary: ActiveWorkoutSummary;
  onExpand: () => void;
}

export const ActiveWorkoutPill: React.FC<ActiveWorkoutPillProps> = ({
  summary,
  onExpand
}) => {
  const [restLeft, setRestLeft] = useState(0);

  useEffect(() => {
    if (!summary.restEndTimeMs) {
      setRestLeft(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((summary.restEndTimeMs! - Date.now()) / 1000));
      setRestLeft(rem);
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [summary.restEndTimeMs]);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="animate-slide-up fixed bottom-[68px] left-0 right-0 z-30 mx-auto max-w-2xl px-3">
      <button
        type="button"
        onClick={() => {
          haptics.medium();
          onExpand();
        }}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-blue-500/45 bg-[#151D2B]/95 px-3.5 py-2.5 text-left shadow-2xl shadow-blue-950/60 backdrop-blur hover:border-blue-400/70"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-white">
              {summary.name || '进行中的训练'}
            </div>
            <div className="mt-0.5 flex items-center gap-2.5 text-[11px] text-slate-400">
              <span className="flex items-center gap-1 font-mono text-blue-300">
                <Clock className="h-3 w-3" /> {formatClock(summary.elapsedSeconds)}
              </span>
              <span>已完成 {summary.completedSetsCount} 组</span>
              <span className="text-emerald-400">{summary.liveVolume.toFixed(0)} kg</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {restLeft > 0 && (
            <span className="flex items-center gap-1 rounded-full border border-blue-500/40 bg-blue-600/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-300">
              <Timer className="h-3 w-3 animate-pulse" />
              {formatClock(restLeft)}
            </span>
          )}
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-600 text-white shadow">
            <ChevronUp className="h-4 w-4" />
          </span>
        </div>
      </button>
    </div>
  );
};
