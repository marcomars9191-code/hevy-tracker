import React from 'react';
import { AlertTriangle, ArrowRight, Clock, X } from 'lucide-react';
import { WorkoutAnomaly } from '../utils/workoutAnomaly';
import { sanitizeNumberInput } from '../utils/numberInput';
import { haptics } from '../utils/haptics';

interface AnomalyWarningSheetProps {
  mode: 'SET' | 'FINISH';
  anomalies: WorkoutAnomaly[];
  durationDraftMinutes?: string;
  onDurationDraftChange?: (val: string) => void;
  onLocateAnomaly: (anomaly: WorkoutAnomaly) => void;
  onClose: () => void;
  onIgnoreAndProceed: () => void;
  onSaveWithAdjustedDuration?: (minutes: number) => void;
}

const DURATION_PRESETS = [30, 45, 60, 90, 120];

export const AnomalyWarningSheet: React.FC<AnomalyWarningSheetProps> = ({
  mode,
  anomalies,
  durationDraftMinutes = '',
  onDurationDraftChange,
  onLocateAnomaly,
  onClose,
  onIgnoreAndProceed,
  onSaveWithAdjustedDuration
}) => {
  const hasDurationAnomaly = anomalies.some((a) => a.field === 'duration');
  const setAnomalies = anomalies.filter((a) => a.field !== 'duration');

  const parsedDurationMin = parseInt(durationDraftMinutes, 10);
  const isDurationDraftValid =
    Number.isFinite(parsedDurationMin) && parsedDurationMin >= 1 && parsedDurationMin <= 600;
  const durationAnomalyItem = anomalies.find((a) => a.field === 'duration');
  const hasAdjustedDuration =
    hasDurationAnomaly &&
    isDurationDraftValid &&
    durationAnomalyItem !== undefined &&
    parsedDurationMin !== durationAnomalyItem.currentValue;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          haptics.light();
          onClose();
        }
      }}
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-[2px] dark:bg-black/75 sm:items-center sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="异常数据提醒"
        className="animate-slide-up flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-amber-200 bg-white shadow-2xl dark:border-amber-500/30 dark:bg-[#131822] sm:rounded-3xl"
      >
        {/* 头部 */}
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 bg-amber-50/80 px-4 py-3.5 dark:border-slate-800 dark:bg-amber-500/10">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {mode === 'SET' ? '检测到本组数值异常' : '提交前请核对异常数据'}
              </h3>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                共发现 {anomalies.length} 项可能误填的数据，可返回修改或忽略继续
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onClose();
            }}
            aria-label="关闭提醒"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 异常清单 */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3.5">
          {setAnomalies.map((item) => (
            <div
              key={item.key}
              className="flex items-start justify-between gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/60 p-3 dark:border-amber-500/25 dark:bg-amber-500/10"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  {item.title}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800/90 dark:text-amber-200/80">
                  {item.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  onLocateAnomaly(item);
                }}
                className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-blue-600 shadow-sm ring-1 ring-slate-200 hover:bg-blue-50 dark:bg-slate-800 dark:text-blue-300 dark:ring-slate-700 dark:hover:bg-slate-700"
              >
                去修改
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ))}

          {hasDurationAnomaly && durationAnomalyItem && (
            <div className="space-y-2.5 rounded-2xl border border-blue-200/80 bg-blue-50/60 p-3 dark:border-blue-500/30 dark:bg-blue-500/10">
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {durationAnomalyItem.title}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {durationAnomalyItem.message}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-blue-200/60 pt-2.5 dark:border-blue-500/20">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    修改总时长（分钟）
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={durationDraftMinutes}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) =>
                      onDurationDraftChange?.(sanitizeNumberInput(e.target.value, false))
                    }
                    placeholder="如 60"
                    className="w-20 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-center font-mono text-xs font-bold text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DURATION_PRESETS.map((m) => {
                    const active = parsedDurationMin === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          haptics.light();
                          onDurationDraftChange?.(String(m));
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
                        }`}
                      >
                        {m} 分
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 底部操作条 */}
        <div className="flex gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-[#0B0E14]/60">
          {mode === 'SET' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  haptics.warning();
                  onIgnoreAndProceed();
                }}
                className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                忽略并完成本组
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  if (setAnomalies[0]) {
                    onLocateAnomaly(setAnomalies[0]);
                  } else {
                    onClose();
                  }
                }}
                className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
              >
                去修改
              </button>
            </>
          ) : setAnomalies.length === 0 && hasAdjustedDuration && onSaveWithAdjustedDuration ? (
            <>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  onClose();
                }}
                className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                返回继续训练
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.success();
                  onSaveWithAdjustedDuration(parsedDurationMin);
                }}
                className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
              >
                按 {parsedDurationMin} 分钟归档
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  haptics.warning();
                  onIgnoreAndProceed();
                }}
                className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {hasAdjustedDuration ? `按 ${parsedDurationMin} 分忽略并归档` : '忽略异常并归档'}
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  if (setAnomalies[0]) {
                    onLocateAnomaly(setAnomalies[0]);
                  } else {
                    onClose();
                  }
                }}
                className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
              >
                返回修改
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
