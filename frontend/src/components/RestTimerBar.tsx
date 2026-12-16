import React, { useEffect } from 'react';
import { Timer, Plus, Minus, SkipForward } from 'lucide-react';

interface RestTimerBarProps {
  secondsLeft: number;
  totalSeconds: number;
  onTick: () => void;
  onAdjust: (delta: number) => void;
  onSkip: () => void;
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  secondsLeft,
  totalSeconds,
  onTick,
  onAdjust,
  onSkip
}) => {
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      onTick();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft, onTick]);

  if (secondsLeft <= 0) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const pct = Math.min(100, Math.max(0, (secondsLeft / Math.max(1, totalSeconds)) * 100));

  return (
    <div className="fixed bottom-16 left-0 right-0 z-40 mx-auto max-w-2xl px-3">
      <div className="overflow-hidden rounded-2xl border border-blue-500/40 bg-[#131822]/95 shadow-2xl backdrop-blur">
        <div className="h-1 w-full bg-slate-800">
          <div
            className="h-full bg-blue-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <Timer className="h-5 w-5 animate-pulse text-blue-400" />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">组间休息倒计时</div>
              <div className="font-mono text-xl font-bold text-white">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onAdjust(-15)}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Minus className="h-3.5 w-3.5" /> 15s
            </button>
            <button
              onClick={() => onAdjust(15)}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" /> 15s
            </button>
            <button
              onClick={onSkip}
              className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              跳过 <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
