import React, { useEffect, useRef, useState } from 'react';
import { Timer, Plus, Minus, SkipForward, Volume2, VolumeX } from 'lucide-react';
import {
  isRestSoundEnabled,
  setRestSoundEnabled,
  triggerRestCompleteAlert,
  unlockRestAudio
} from '../utils/restAlert';

interface RestTimerBarProps {
  endTimeMs: number | null;
  totalSeconds: number;
  onAdjust: (deltaSeconds: number) => void;
  onSkip: () => void;
  onComplete: () => void;
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  endTimeMs,
  totalSeconds,
  onAdjust,
  onSkip,
  onComplete
}) => {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isRestSoundEnabled());
  const onCompleteRef = useRef(onComplete);
  const soundEnabledRef = useRef(soundEnabled);
  const alertedEndTimeRef = useRef<number | null>(null);

  onCompleteRef.current = onComplete;
  soundEnabledRef.current = soundEnabled;

  useEffect(() => {
    if (!endTimeMs) {
      setSecondsLeft(0);
      return;
    }

    const updateRemaining = () => {
      const remaining = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0 && alertedEndTimeRef.current !== endTimeMs) {
        alertedEndTimeRef.current = endTimeMs;
        triggerRestCompleteAlert(soundEnabledRef.current);
        onCompleteRef.current();
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 250);
    return () => window.clearInterval(timer);
  }, [endTimeMs]);

  const toggleSound = () => {
    unlockRestAudio();
    setSoundEnabled((prev) => {
      const next = !prev;
      setRestSoundEnabled(next);
      return next;
    });
  };

  if (!endTimeMs || secondsLeft <= 0) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const pct = Math.min(100, Math.max(0, (secondsLeft / Math.max(1, totalSeconds)) * 100));

  return (
    <div className="fixed bottom-4 left-0 right-0 z-40 mx-auto max-w-2xl px-3">
      <div className="overflow-hidden rounded-2xl border border-blue-500/40 bg-[#131822]/95 shadow-2xl backdrop-blur">
        <div className="h-1 w-full bg-slate-800">
          <div
            className="h-full bg-blue-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Timer className="h-5 w-5 shrink-0 animate-pulse text-blue-400" />
            <div className="min-w-0">
              <div className="whitespace-nowrap text-[11px] text-slate-400">组间休息</div>
              <div className="font-mono text-xl font-bold leading-tight text-white">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? '关闭结束提示音' : '开启结束提示音'}
              aria-label={soundEnabled ? '关闭结束提示音' : '开启结束提示音'}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
                soundEnabled
                  ? 'border-blue-500/40 bg-blue-500/15 text-blue-300 hover:bg-blue-500/25'
                  : 'border-slate-700 bg-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                unlockRestAudio();
                onAdjust(-15);
              }}
              className="flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Minus className="h-3 w-3" /> 15s
            </button>
            <button
              type="button"
              onClick={() => {
                unlockRestAudio();
                onAdjust(15);
              }}
              className="flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Plus className="h-3 w-3" /> 15s
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <span>跳过</span>
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
