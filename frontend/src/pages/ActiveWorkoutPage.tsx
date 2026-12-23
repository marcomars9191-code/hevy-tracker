import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  Clock,
  Award,
  XCircle,
  BellRing,
  ChevronDown,
  Info
} from 'lucide-react';
import {
  Exercise,
  SET_TYPE_BADGE,
  SetType,
  WorkoutRoutine,
  WorkoutSession,
  WorkoutSetItem
} from '../types/workout';
import { workoutApi } from '../api/client';
import { ExercisePickerModal } from '../components/ExercisePickerModal';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { ExerciseMediaThumb } from '../components/ExerciseMediaThumb';
import { RestTimerBar } from '../components/RestTimerBar';
import { ActiveWorkoutSummary } from '../components/ActiveWorkoutPill';
import { AnomalyWarningSheet } from '../components/AnomalyWarningSheet';
import {
  ActiveExerciseBlockDraft,
  ActiveWorkoutDraft,
  clearWorkoutDraft,
  saveWorkoutDraft
} from '../storage/workoutDraft';
import { unlockRestAudio } from '../utils/restAlert';
import {
  formatNumericDraft,
  normalizeRepsValue,
  normalizeRpeValue,
  normalizeWeightValue,
  sanitizeNumberInput
} from '../utils/numberInput';
import {
  WorkoutAnomaly,
  detectSetAnomalies,
  detectWorkoutAnomalies
} from '../utils/workoutAnomaly';
import { haptics } from '../utils/haptics';

interface ActiveWorkoutPageProps {
  routine: WorkoutRoutine | null;
  initialDraft?: ActiveWorkoutDraft | null;
  allExercises: Exercise[];
  isMinimized: boolean;
  onMinimize: () => void;
  onLiveStateChange: (summary: ActiveWorkoutSummary) => void;
  onFinish: (savedSession: WorkoutSession) => void;
  onCancel: () => void;
}

const SET_TYPES_CYCLE: SetType[] = ['NORMAL', 'WARMUP', 'DROP', 'FAILURE'];

function sanitizeDraftBlocks(blocks: ActiveExerciseBlockDraft[]): ActiveExerciseBlockDraft[] {
  return blocks.map((b) => ({
    ...b,
    sets: b.sets.map((s) => ({
      ...s,
      weightKg: Number(s.weightKg) || 0,
      reps: parseInt(String(s.reps), 10) || 0,
      rpe:
        s.rpe !== undefined && s.rpe !== null && Number.isFinite(Number(s.rpe))
          ? Number(s.rpe)
          : undefined
    }))
  }));
}

function makeCellKey(bIdx: number, sIdx: number, field: 'weight' | 'reps' | 'rpe'): string {
  return `${bIdx}-${sIdx}-${field}`;
}

export const ActiveWorkoutPage: React.FC<ActiveWorkoutPageProps> = ({
  routine,
  initialDraft = null,
  allExercises,
  isMinimized,
  onMinimize,
  onLiveStateChange,
  onFinish,
  onCancel
}) => {
  const [workoutName, setWorkoutName] = useState(
    initialDraft ? initialDraft.workoutName : routine ? routine.name : '自由力量训练'
  );
  const [notes, setNotes] = useState(initialDraft ? initialDraft.notes : '');
  const [startedAtMs] = useState<number>(() =>
    initialDraft ? initialDraft.startedAtMs : Date.now()
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() =>
    Math.max(
      0,
      Math.floor((Date.now() - (initialDraft ? initialDraft.startedAtMs : Date.now())) / 1000)
    )
  );
  const [blocks, setBlocks] = useState<ActiveExerciseBlockDraft[]>(() =>
    initialDraft ? sanitizeDraftBlocks(initialDraft.blocks) : []
  );
  const [showPicker, setShowPicker] = useState(false);
  const [guideExercise, setGuideExercise] = useState<Exercise | null>(null);
  const [restEndTimeMs, setRestEndTimeMs] = useState<number | null>(() =>
    initialDraft && initialDraft.restEndTimeMs && initialDraft.restEndTimeMs > Date.now()
      ? initialDraft.restEndTimeMs
      : null
  );
  const [restTotal, setRestTotal] = useState<number>(() =>
    initialDraft ? initialDraft.restTotal : 90
  );
  const [restFinishedBanner, setRestFinishedBanner] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // 字符串草稿态：彻底消除受控 <input type="number"> 回退 0 导致 "040" / "022555" 前导零问题
  const [inputDrafts, setInputDrafts] = useState<Record<string, string>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // 异常值提醒状态
  const [ignoredAnomalyKeys, setIgnoredAnomalyKeys] = useState<Set<string>>(() => new Set());
  const [pendingSetConfirm, setPendingSetConfirm] = useState<{
    bIdx: number;
    sIdx: number;
    anomalies: WorkoutAnomaly[];
  } | null>(null);
  const [pendingFinishAnomalies, setPendingFinishAnomalies] = useState<WorkoutAnomaly[] | null>(
    null
  );
  const [durationDraftMinutes, setDurationDraftMinutes] = useState('');

  // 防止模板异步加载前用空数组覆盖有效草稿
  const [isReadyToPersist, setIsReadyToPersist] = useState<boolean>(
    Boolean(initialDraft || !routine)
  );
  const effectiveRoutineId = initialDraft?.routineId ?? routine?.id;

  // 基于真实开始时间戳计算训练时长，即使被杀后台重开也不会丢时间
  useEffect(() => {
    const syncElapsed = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)));
    };
    syncElapsed();
    const id = window.setInterval(syncElapsed, 1000);
    return () => window.clearInterval(id);
  }, [startedAtMs]);

  // 仅在新开模板训练（无草稿）时从模板初始化动作与历史上次记录
  useEffect(() => {
    if (initialDraft || !routine) return;
    let cancelled = false;

    const initFromRoutine = async () => {
      const loadedBlocks: ActiveExerciseBlockDraft[] = [];
      for (const re of routine.exercises) {
        let prevSets: WorkoutSetItem[] = [];
        try {
          prevSets = await workoutApi.getLastPerformance(re.exercise.id);
        } catch {
          prevSets = [];
        }

        const sets: WorkoutSetItem[] = Array.from({ length: re.targetSets }).map((_, idx) => {
          const prev = prevSets[idx];
          return {
            exerciseId: re.exercise.id,
            setOrder: idx + 1,
            setType: 'NORMAL',
            weightKg: prev ? prev.weightKg : 20,
            reps: prev ? prev.reps : 10,
            rpe: prev?.rpe ?? 8,
            completed: false,
            previousText: prev ? `${prev.weightKg}×${prev.reps}` : '—'
          };
        });

        loadedBlocks.push({
          exercise: re.exercise,
          restSeconds: re.restSeconds || 90,
          sets
        });
      }
      if (!cancelled) {
        setBlocks(loadedBlocks);
        setIsReadyToPersist(true);
      }
    };

    initFromRoutine();
    return () => {
      cancelled = true;
    };
  }, [routine, initialDraft]);

  // 自动持久化进行中训练草稿到 localStorage
  const latestDraftRef = useRef({
    routineId: effectiveRoutineId,
    workoutName,
    notes,
    startedAtMs,
    blocks,
    restEndTimeMs,
    restTotal,
    isMinimized
  });

  useEffect(() => {
    latestDraftRef.current = {
      routineId: effectiveRoutineId,
      workoutName,
      notes,
      startedAtMs,
      blocks,
      restEndTimeMs,
      restTotal,
      isMinimized
    };
    if (!isReadyToPersist) return;
    saveWorkoutDraft(latestDraftRef.current);
  }, [
    isReadyToPersist,
    effectiveRoutineId,
    workoutName,
    notes,
    startedAtMs,
    blocks,
    restEndTimeMs,
    restTotal,
    isMinimized
  ]);

  // 切后台 / 即将卸载页面时强制兜底落盘一次
  useEffect(() => {
    if (!isReadyToPersist) return;
    const flushDraft = () => {
      saveWorkoutDraft(latestDraftRef.current);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushDraft();
      }
    };
    window.addEventListener('pagehide', flushDraft);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', flushDraft);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isReadyToPersist]);

  const completedSets = blocks.flatMap((b) => b.sets.filter((s) => s.completed));
  const liveVolume = completedSets.reduce(
    (sum, s) => sum + (Number(s.weightKg) || 0) * (Number(s.reps) || 0),
    0
  );

  // 实时同步训练摘要给底部悬浮胶囊
  useEffect(() => {
    const restSecondsLeft = restEndTimeMs
      ? Math.max(0, Math.ceil((restEndTimeMs - Date.now()) / 1000))
      : 0;

    onLiveStateChange({
      name: workoutName.trim() || '力量训练',
      elapsedSeconds,
      completedSets: completedSets.length,
      liveVolume,
      restSecondsLeft
    });
  }, [workoutName, elapsedSeconds, completedSets.length, liveVolume, restEndTimeMs, onLiveStateChange]);

  const handleAddExercise = async (exercise: Exercise) => {
    haptics.medium();
    setShowPicker(false);
    let prevSets: WorkoutSetItem[] = [];
    try {
      prevSets = await workoutApi.getLastPerformance(exercise.id);
    } catch {
      prevSets = [];
    }

    const initialSets: WorkoutSetItem[] = (prevSets.length > 0 ? prevSets : [null, null, null]).map(
      (prev, idx) => ({
        exerciseId: exercise.id,
        setOrder: idx + 1,
        setType: 'NORMAL',
        weightKg: prev ? prev.weightKg : 20,
        reps: prev ? prev.reps : 10,
        rpe: 8,
        completed: false,
        previousText: prev ? `${prev.weightKg}×${prev.reps}` : '—'
      })
    );

    setBlocks((prev) => [
      ...prev,
      { exercise, restSeconds: 90, sets: initialSets }
    ]);
  };

  const startRestTimer = useCallback((seconds: number) => {
    // 在用户点击勾选完成组的同步手势内解锁 Web Audio API，防止移动端静音策略拦截
    unlockRestAudio();
    const duration = Math.max(15, seconds || 90);
    setRestFinishedBanner(false);
    setRestTotal(duration);
    setRestEndTimeMs(Date.now() + duration * 1000);
  }, []);

  const handleAdjustRest = useCallback((deltaSeconds: number) => {
    setRestEndTimeMs((prev) => {
      if (!prev) return null;
      const next = prev + deltaSeconds * 1000;
      if (next <= Date.now()) return null;
      return next;
    });
    setRestTotal((prev) => Math.max(15, prev + deltaSeconds));
  }, []);

  const handleSkipRest = useCallback(() => {
    setRestEndTimeMs(null);
    setRestFinishedBanner(false);
  }, []);

  const handleCompleteRest = useCallback(() => {
    setRestEndTimeMs(null);
    setRestFinishedBanner(true);
    window.setTimeout(() => {
      setRestFinishedBanner(false);
    }, 3500);
  }, []);

  const updateSet = (
    blockIdx: number,
    setIdx: number,
    patch: Partial<WorkoutSetItem>
  ) => {
    setBlocks((prev) =>
      prev.map((b, bIdx) => {
        if (bIdx !== blockIdx) return b;
        const updatedSets = b.sets.map((s, sIdx) => {
          if (sIdx !== setIdx) return s;
          return { ...s, ...patch };
        });
        return { ...b, sets: updatedSets };
      })
    );
  };

  // 将当前尚未 blur 的输入草稿同步归一进 blocks 副本（用于打勾/提交校验）
  const flushDraftsIntoBlocks = (): ActiveExerciseBlockDraft[] => {
    const entries = Object.entries(inputDrafts);
    if (entries.length === 0) return blocks;

    const nextBlocks = blocks.map((b, bIdx) => ({
      ...b,
      sets: b.sets.map((s, sIdx) => {
        const wk = makeCellKey(bIdx, sIdx, 'weight');
        const rk = makeCellKey(bIdx, sIdx, 'reps');
        const pk = makeCellKey(bIdx, sIdx, 'rpe');
        let next = s;
        if (wk in inputDrafts) {
          next = { ...next, weightKg: normalizeWeightValue(inputDrafts[wk]) };
        }
        if (rk in inputDrafts) {
          next = { ...next, reps: normalizeRepsValue(inputDrafts[rk]) };
        }
        if (pk in inputDrafts) {
          next = { ...next, rpe: normalizeRpeValue(inputDrafts[pk]) };
        }
        return next;
      })
    }));
    setBlocks(nextBlocks);
    setInputDrafts({});
    return nextBlocks;
  };

  const handleToggleCompleted = (blockIdx: number, setIdx: number) => {
    const flushedBlocks = flushDraftsIntoBlocks();
    const targetBlock = flushedBlocks[blockIdx];
    const targetSet = targetBlock?.sets[setIdx];
    if (!targetBlock || !targetSet) return;

    if (targetSet.completed) {
      haptics.light();
      updateSet(blockIdx, setIdx, { completed: false });
      return;
    }

    const anomalies = detectSetAnomalies(
      targetBlock.exercise.name,
      blockIdx,
      setIdx,
      targetSet,
      ignoredAnomalyKeys
    );
    if (anomalies.length > 0) {
      haptics.warning();
      setPendingSetConfirm({ bIdx: blockIdx, sIdx: setIdx, anomalies });
      return;
    }

    haptics.success();
    updateSet(blockIdx, setIdx, { completed: true });
    startRestTimer(targetBlock.restSeconds);
  };

  const handleIgnorePendingSet = () => {
    if (!pendingSetConfirm) return;
    const { bIdx, sIdx, anomalies } = pendingSetConfirm;
    setIgnoredAnomalyKeys((prev) => {
      const next = new Set(prev);
      anomalies.forEach((a) => next.add(a.key));
      return next;
    });
    const targetBlock = blocks[bIdx];
    setPendingSetConfirm(null);
    updateSet(bIdx, sIdx, { completed: true });
    haptics.success();
    if (targetBlock) {
      startRestTimer(targetBlock.restSeconds);
    }
  };

  const focusAnomalyField = (anomaly: WorkoutAnomaly) => {
    setPendingSetConfirm(null);
    setPendingFinishAnomalies(null);
    if (
      anomaly.blockIdx === undefined ||
      anomaly.setIdx === undefined ||
      anomaly.field === 'duration'
    ) {
      return;
    }
    const key = makeCellKey(anomaly.blockIdx, anomaly.setIdx, anomaly.field);
    window.setTimeout(() => {
      const el = inputRefs.current[key];
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => {
        el.focus();
        el.select();
      }, 160);
    }, 60);
  };

  const handleWeightFocus = (bIdx: number, sIdx: number, currentVal: number) => {
    const key = makeCellKey(bIdx, sIdx, 'weight');
    setInputDrafts((prev) => ({ ...prev, [key]: formatNumericDraft(currentVal) }));
  };

  const handleWeightChange = (bIdx: number, sIdx: number, raw: string) => {
    const cleaned = sanitizeNumberInput(raw, true);
    const key = makeCellKey(bIdx, sIdx, 'weight');
    setInputDrafts((prev) => ({ ...prev, [key]: cleaned }));
    updateSet(bIdx, sIdx, { weightKg: normalizeWeightValue(cleaned) });
  };

  const handleWeightBlur = (bIdx: number, sIdx: number) => {
    const key = makeCellKey(bIdx, sIdx, 'weight');
    setInputDrafts((prev) => {
      if (!(key in prev)) return prev;
      const normalized = normalizeWeightValue(prev[key]);
      updateSet(bIdx, sIdx, { weightKg: normalized });
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleRepsFocus = (bIdx: number, sIdx: number, currentVal: number) => {
    const key = makeCellKey(bIdx, sIdx, 'reps');
    setInputDrafts((prev) => ({ ...prev, [key]: formatNumericDraft(currentVal) }));
  };

  const handleRepsChange = (bIdx: number, sIdx: number, raw: string) => {
    const cleaned = sanitizeNumberInput(raw, false);
    const key = makeCellKey(bIdx, sIdx, 'reps');
    setInputDrafts((prev) => ({ ...prev, [key]: cleaned }));
    updateSet(bIdx, sIdx, { reps: normalizeRepsValue(cleaned) });
  };

  const handleRepsBlur = (bIdx: number, sIdx: number) => {
    const key = makeCellKey(bIdx, sIdx, 'reps');
    setInputDrafts((prev) => {
      if (!(key in prev)) return prev;
      const normalized = normalizeRepsValue(prev[key]);
      updateSet(bIdx, sIdx, { reps: normalized });
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleRpeFocus = (bIdx: number, sIdx: number, currentVal: number | undefined) => {
    const key = makeCellKey(bIdx, sIdx, 'rpe');
    setInputDrafts((prev) => ({ ...prev, [key]: formatNumericDraft(currentVal) }));
  };

  const handleRpeChange = (bIdx: number, sIdx: number, raw: string) => {
    const cleaned = sanitizeNumberInput(raw, true);
    const key = makeCellKey(bIdx, sIdx, 'rpe');
    setInputDrafts((prev) => ({ ...prev, [key]: cleaned }));
    updateSet(bIdx, sIdx, { rpe: normalizeRpeValue(cleaned) });
  };

  const handleRpeBlur = (bIdx: number, sIdx: number) => {
    const key = makeCellKey(bIdx, sIdx, 'rpe');
    setInputDrafts((prev) => {
      if (!(key in prev)) return prev;
      const normalized = normalizeRpeValue(prev[key]);
      updateSet(bIdx, sIdx, { rpe: normalized });
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const cycleSetType = (blockIdx: number, setIdx: number, current: SetType) => {
    haptics.light();
    const nextType =
      SET_TYPES_CYCLE[(SET_TYPES_CYCLE.indexOf(current) + 1) % SET_TYPES_CYCLE.length];
    updateSet(blockIdx, setIdx, { setType: nextType });
  };

  const addSetToBlock = (blockIdx: number) => {
    haptics.light();
    setBlocks((prev) =>
      prev.map((b, idx) => {
        if (idx !== blockIdx) return b;
        const last = b.sets[b.sets.length - 1];
        return {
          ...b,
          sets: [
            ...b.sets,
            {
              exerciseId: b.exercise.id,
              setOrder: b.sets.length + 1,
              setType: 'NORMAL',
              weightKg: last ? Number(last.weightKg) || 0 : 20,
              reps: last ? Number(last.reps) || 0 : 10,
              rpe: last?.rpe ?? 8,
              completed: false,
              previousText: '—'
            }
          ]
        };
      })
    );
  };

  const removeBlock = (blockIdx: number) => {
    const target = blocks[blockIdx];
    if (!target) return;
    haptics.warning();
    const hasCompleted = target.sets.some((s) => s.completed);
    if (
      hasCompleted &&
      !window.confirm(`「${target.exercise.name}」已有已完成的组数，确认移除该动作？`)
    ) {
      return;
    }
    setInputDrafts({});
    setIgnoredAnomalyKeys(new Set());
    setBlocks((prev) => prev.filter((_, idx) => idx !== blockIdx));
  };

  const persistWorkout = async (
    targetBlocks: ActiveExerciseBlockDraft[],
    durationSecondsOverride?: number
  ) => {
    setSubmitting(true);
    try {
      const payloadSets = targetBlocks.flatMap((b) =>
        b.sets
          .filter((s) => s.completed)
          .map((s, idx) => ({
            exerciseId: b.exercise.id,
            setOrder: idx + 1,
            setType: s.setType,
            weightKg: Number(s.weightKg) || 0,
            reps: Number(s.reps) || 0,
            rpe: s.rpe !== undefined ? Number(s.rpe) : undefined,
            completed: true
          }))
      );

      const finalDuration =
        durationSecondsOverride !== undefined
          ? Math.max(60, durationSecondsOverride)
          : Math.max(60, elapsedSeconds);

      const saved = await workoutApi.saveWorkout({
        routineId: effectiveRoutineId,
        name: workoutName.trim() || '力量训练',
        durationSeconds: finalDuration,
        notes,
        sets: payloadSets
      });
      clearWorkoutDraft();
      haptics.success();
      onFinish(saved);
    } catch (err) {
      console.error(err);
      haptics.warning();
      alert('保存训练记录失败，请检查存储或后端服务状态');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishWorkout = async () => {
    const flushedBlocks = flushDraftsIntoBlocks();
    const doneSets = flushedBlocks.flatMap((b) => b.sets.filter((s) => s.completed));
    if (doneSets.length === 0) {
      haptics.warning();
      alert('请至少勾选完成 1 组训练后再结束！');
      return;
    }

    const anomalies = detectWorkoutAnomalies(
      flushedBlocks,
      elapsedSeconds,
      ignoredAnomalyKeys
    );
    if (anomalies.length > 0) {
      haptics.warning();
      const hasDuration = anomalies.some((a) => a.field === 'duration');
      if (hasDuration) {
        setDurationDraftMinutes(String(Math.max(1, Math.round(elapsedSeconds / 60))));
      }
      setPendingFinishAnomalies(anomalies);
      return;
    }

    await persistWorkout(flushedBlocks);
  };

  const handleIgnoreFinishAndSave = async () => {
    if (!pendingFinishAnomalies) return;
    const anomalies = pendingFinishAnomalies;
    setIgnoredAnomalyKeys((prev) => {
      const next = new Set(prev);
      anomalies.forEach((a) => next.add(a.key));
      return next;
    });

    const durationItem = anomalies.find((a) => a.field === 'duration');
    const parsedMin = parseInt(durationDraftMinutes, 10);
    const adjustedSec =
      durationItem &&
      Number.isFinite(parsedMin) &&
      parsedMin >= 1 &&
      parsedMin <= 600 &&
      parsedMin !== durationItem.currentValue
        ? parsedMin * 60
        : undefined;

    setPendingFinishAnomalies(null);
    await persistWorkout(blocks, adjustedSec);
  };

  const handleSaveWithAdjustedDuration = async (minutes: number) => {
    setPendingFinishAnomalies(null);
    await persistWorkout(blocks, minutes * 60);
  };

  const handleDiscardWorkout = () => {
    haptics.warning();
    if (window.confirm('确认放弃本次训练？当前未保存的组数记录将会清空。')) {
      clearWorkoutDraft();
      onCancel();
    }
  };

  const formatClock = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className={`fixed inset-0 z-40 overflow-y-auto bg-slate-50 transition-colors duration-200 dark:bg-[#0B0E14] ${
        isMinimized ? 'hidden' : 'animate-slide-up block'
      }`}
    >
      <div className="mx-auto max-w-2xl space-y-4 pb-36">
        {/* 顶部实时状态栏：左侧向下收起胶囊、中间实时数据、右侧完成训练 */}
        <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-[#0B0E14]/95">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onMinimize();
              }}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700"
              title="收起到底部胶囊，随时点击恢复"
            >
              <ChevronDown className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" /> 收起
            </button>
            <div className="flex min-w-0 items-center gap-2 text-[11px] sm:gap-4 sm:text-xs">
              <span className="flex shrink-0 items-center gap-1 whitespace-nowrap font-mono font-medium text-slate-700 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> {formatClock(elapsedSeconds)}
              </span>
              <span className="max-w-[92px] truncate whitespace-nowrap font-semibold text-emerald-600 dark:text-emerald-400 sm:max-w-none">
                {Math.round(liveVolume)} kg
              </span>
              <span className="shrink-0 whitespace-nowrap text-slate-500 dark:text-slate-400">
                {completedSets.length} 组
              </span>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinishWorkout}
              className="shrink-0 whitespace-nowrap rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting ? '保存中...' : '完成训练'}
            </button>
          </div>
        </div>

        {/* 训练名称与备注 */}
        <div className="px-4">
          <input
            type="text"
            value={workoutName}
            onChange={(e) => setWorkoutName(e.target.value)}
            className="w-full bg-transparent text-xl font-bold text-slate-900 placeholder-slate-400 focus:outline-none dark:text-white dark:placeholder-slate-600"
            placeholder="输入训练标题..."
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full bg-transparent text-xs text-slate-500 placeholder-slate-400 focus:outline-none dark:text-slate-400 dark:placeholder-slate-600"
            placeholder="添加本次训练备注（如：状态、睡眠、肩部活动度感受）..."
          />
        </div>

        {/* 动作组数记录卡片列表 */}
        <div className="space-y-4 px-3 sm:px-4">
          {blocks.map((block, bIdx) => (
            <div
              key={`${block.exercise.id}-${bIdx}`}
              className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-[#131822] sm:p-4"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <ExerciseMediaThumb
                    imageUrl={block.exercise.imageUrl}
                    gifUrl={block.exercise.gifUrl}
                    name={block.exercise.name}
                    size="sm"
                    showGifBadge
                  />
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-blue-600 dark:text-blue-400">
                      {block.exercise.name}
                    </h3>
                    {block.exercise.notes && (
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {block.exercise.notes}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setGuideExercise(block.exercise);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                    title="查看动作图解、肌群图与要领"
                  >
                    <Info className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBlock(bIdx)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-rose-400"
                    title="移除动作"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 表头 */}
              <div className="grid grid-cols-[32px_minmax(0,1fr)_60px_46px_46px_38px] items-center gap-1.5 pb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <div>组别</div>
                <div>上次</div>
                <div>重量</div>
                <div>次数</div>
                <div>RPE</div>
                <div>完成</div>
              </div>

              {/* 各组明细 */}
              <div className="space-y-1.5">
                {block.sets.map((s, sIdx) => {
                  const badge = SET_TYPE_BADGE[s.setType];
                  const weightKey = makeCellKey(bIdx, sIdx, 'weight');
                  const repsKey = makeCellKey(bIdx, sIdx, 'reps');
                  const rpeKey = makeCellKey(bIdx, sIdx, 'rpe');

                  const displayWeight =
                    weightKey in inputDrafts
                      ? inputDrafts[weightKey]
                      : formatNumericDraft(s.weightKg);
                  const displayReps =
                    repsKey in inputDrafts
                      ? inputDrafts[repsKey]
                      : formatNumericDraft(s.reps);
                  const displayRpe =
                    rpeKey in inputDrafts
                      ? inputDrafts[rpeKey]
                      : formatNumericDraft(s.rpe);

                  return (
                    <div
                      key={sIdx}
                      className={`grid grid-cols-[32px_minmax(0,1fr)_60px_46px_46px_38px] items-center gap-1.5 rounded-xl px-1 py-1.5 transition-colors duration-200 ${
                        s.completed
                          ? 'bg-emerald-50 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:ring-emerald-500/25'
                          : 'bg-slate-50 dark:bg-[#0B0E14]/60'
                      }`}
                    >
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => cycleSetType(bIdx, sIdx, s.setType)}
                          title={`点击切换组类型（当前：${badge.label}）`}
                          className={`flex h-7 w-7 items-center justify-center rounded-md border text-xs font-bold ${badge.color}`}
                        >
                          {s.setType === 'NORMAL' ? s.setOrder : badge.short}
                        </button>
                      </div>
                      <div className="truncate text-center font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {s.previousText || '—'}
                      </div>
                      <div>
                        <input
                          ref={(el) => {
                            inputRefs.current[weightKey] = el;
                          }}
                          type="text"
                          inputMode="decimal"
                          value={displayWeight}
                          onFocus={(e) => {
                            handleWeightFocus(bIdx, sIdx, s.weightKg);
                            e.currentTarget.select();
                          }}
                          onChange={(e) => handleWeightChange(bIdx, sIdx, e.target.value)}
                          onBlur={() => handleWeightBlur(bIdx, sIdx)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-1 py-1 text-center font-mono text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#1B2230] dark:text-white sm:text-sm"
                        />
                      </div>
                      <div>
                        <input
                          ref={(el) => {
                            inputRefs.current[repsKey] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          value={displayReps}
                          onFocus={(e) => {
                            handleRepsFocus(bIdx, sIdx, s.reps);
                            e.currentTarget.select();
                          }}
                          onChange={(e) => handleRepsChange(bIdx, sIdx, e.target.value)}
                          onBlur={() => handleRepsBlur(bIdx, sIdx)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-1 py-1 text-center font-mono text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#1B2230] dark:text-white sm:text-sm"
                        />
                      </div>
                      <div>
                        <input
                          ref={(el) => {
                            inputRefs.current[rpeKey] = el;
                          }}
                          type="text"
                          inputMode="decimal"
                          value={displayRpe}
                          onFocus={(e) => {
                            handleRpeFocus(bIdx, sIdx, s.rpe);
                            e.currentTarget.select();
                          }}
                          onChange={(e) => handleRpeChange(bIdx, sIdx, e.target.value)}
                          onBlur={() => handleRpeBlur(bIdx, sIdx)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-1 py-1 text-center font-mono text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#1B2230] dark:text-slate-100"
                        />
                      </div>
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => handleToggleCompleted(bIdx, sIdx)}
                          className={`flex h-8 w-9 items-center justify-center rounded-lg ${
                            s.completed
                              ? 'animate-check-pop bg-emerald-500 text-white shadow-sm shadow-emerald-500/30 dark:text-slate-950'
                              : 'border border-slate-200 bg-white text-slate-400 hover:bg-slate-100 dark:border-0 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[2.5]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => addSetToBlock(bIdx)}
                className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-1.5 text-xs font-medium text-slate-600 hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-600 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:border-blue-500 dark:hover:bg-transparent dark:hover:text-blue-400"
              >
                <Plus className="h-3.5 w-3.5" /> 添加一组
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() => {
              haptics.light();
              setShowPicker(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-50 py-3.5 text-sm font-semibold text-blue-600 ring-1 ring-blue-200 hover:bg-blue-100 dark:bg-blue-600/15 dark:text-blue-400 dark:ring-blue-500/30 dark:hover:bg-blue-600/25"
          >
            <Plus className="h-4 w-4" /> 添加训练动作
          </button>

          {/* 放弃训练移至底部（Hevy 原生防误触交互） */}
          <button
            type="button"
            onClick={handleDiscardWorkout}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 py-3 text-xs font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20"
          >
            <XCircle className="h-4 w-4" /> 放弃本次训练
          </button>

          <div className="flex items-center justify-center gap-2 pt-1 text-[11px] text-slate-400 dark:text-slate-500">
            <Award className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
            <span>每组记录自动本地暂存，切后台或误关 App 重新打开仍可无缝续练</span>
          </div>
        </div>

        {showPicker && (
          <ExercisePickerModal
            exercises={allExercises}
            onSelect={handleAddExercise}
            onClose={() => setShowPicker(false)}
          />
        )}

        {guideExercise && (
          <ExerciseDetailModal
            exercise={guideExercise}
            onClose={() => setGuideExercise(null)}
            onUpdated={(updated) => {
              setGuideExercise(updated);
              setBlocks((prev) =>
                prev.map((b) =>
                  b.exercise.id === updated.id ? { ...b, exercise: updated } : b
                )
              );
            }}
          />
        )}

        {/* 单组异常值提醒底部弹窗 */}
        {pendingSetConfirm && (
          <AnomalyWarningSheet
            mode="SET"
            anomalies={pendingSetConfirm.anomalies}
            onLocateAnomaly={focusAnomalyField}
            onClose={() => setPendingSetConfirm(null)}
            onIgnoreAndProceed={handleIgnorePendingSet}
          />
        )}

        {/* 结束训练时的异常值与总时长提醒底部弹窗 */}
        {pendingFinishAnomalies && (
          <AnomalyWarningSheet
            mode="FINISH"
            anomalies={pendingFinishAnomalies}
            durationDraftMinutes={durationDraftMinutes}
            onDurationDraftChange={setDurationDraftMinutes}
            onLocateAnomaly={focusAnomalyField}
            onClose={() => setPendingFinishAnomalies(null)}
            onIgnoreAndProceed={() => void handleIgnoreFinishAndSave()}
            onSaveWithAdjustedDuration={(mins) => void handleSaveWithAdjustedDuration(mins)}
          />
        )}

        {/* 休息结束瞬时视觉提醒条 */}
        {restFinishedBanner && !isMinimized && (
          <div className="animate-slide-up fixed bottom-4 left-0 right-0 z-40 mx-auto max-w-2xl px-3">
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-500 bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-xl">
              <BellRing className="h-4 w-4 animate-bounce" />
              <span>组间休息结束，准备开始下一组！</span>
            </div>
          </div>
        )}
      </div>

      {/* 组间倒计时组件常驻挂载，即使训练页收起成胶囊也能在归零时响铃+震动 */}
      <RestTimerBar
        endTimeMs={restEndTimeMs}
        totalSeconds={restTotal}
        onAdjust={handleAdjustRest}
        onSkip={handleSkipRest}
        onComplete={handleCompleteRest}
      />
    </div>
  );
};
