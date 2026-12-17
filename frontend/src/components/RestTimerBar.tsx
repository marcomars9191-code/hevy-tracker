import React, { useEffect, useRef, useState } from 'react';
import { Timer, Plus, Minus, SkipForward, Volume2, VolumeX, Vibrate } from 'lucide-react';
import {
  isRestSoundEnabled,
  isRestVibrateEnabled,
  setRestSoundEnabled,
  setRestVibrateEnabled,
  triggerRestCompleteAlert,
  unlockRestAudio
} from '../utils/restAlert';
import { haptics } from '../utils/haptics';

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
  const [soundOn, setSoundOn] = useState(() => isRestSoundEnabled());
  const [vibrateOn, setVibrateOn] = useState(() => isRestVibrateEnabled());

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const alertedEndTimeRef = useRef<number | null>(null);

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
        triggerRestCompleteAlert();
        onCompleteRef.current();
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 250);
    return () => window.clearInterval(timer);
  }, [endTimeMs]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setRestSoundEnabled(next);
    haptics.light();
    if (next) {
      unlockRestAudio();
    }
  };

  const toggleVibrate = () => {
    const next = !vibrateOn;
    setVibrateOn(next);
    setRestVibrateEnabled(next);
    if (next && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(35);
    }
  };

  if (!endTimeMs || secondsLeft <= 0) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const pct = Math.min(100, Math.max(0, (secondsLeft / Math.max(1, totalSeconds)) * 100));

  return (
    <div className="animate-slide-up fixed bottom-4 left-0 right-0 z-40 mx-auto max-w-2xl px-3">
      <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white/95 shadow-xl shadow-slate-900/10 backdrop-blur dark:border-blue-500/40 dark:bg-[#131822]/95 dark:shadow-2xl">
        <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-blue-600 transition-all duration-300 dark:bg-blue-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Timer className="h-5 w-5 shrink-0 animate-pulse text-blue-600 dark:text-blue-400" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="whitespace-nowrap text-[11px] text-slate-500 dark:text-slate-400">组间休息</span>
                <button
                  type="button"
                  onClick={toggleSound}
                  title={soundOn ? '关闭提示音' : '开启提示音'}
                  className={`rounded p-0.5 transition ${
                    soundOn
                      ? 'text-blue-600 hover:bg-slate-100 dark:text-blue-400 dark:hover:bg-slate-800'
                      : 'text-slate-400 hover:bg-slate-100 dark:text-slate-600 dark:hover:bg-slate-800'
                  }`}
                >
                  {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={toggleVibrate}
                  title={vibrateOn ? '关闭震动提醒' : '开启震动提醒'}
                  className={`rounded p-0.5 transition ${
                    vibrateOn
                      ? 'text-emerald-600 hover:bg-slate-100 dark:text-emerald-400 dark:hover:bg-slate-800'
                      : 'text-slate-400 hover:bg-slate-100 dark:text-slate-600 dark:hover:bg-slate-800'
                  }`}
                >
                  <Vibrate className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="font-mono text-xl font-bold leading-tight text-slate-900 dark:text-white">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onAdjust(-15);
              }}
              className="flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Minus className="h-3 w-3" /> 15s
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onAdjust(15);
              }}
              className="flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Plus className="h-3 w-3" /> 15s
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.warning();
                onSkip();
              }}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 dark:hover:bg-blue-500"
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
