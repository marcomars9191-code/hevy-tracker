import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  Clock,
  Timer,
  X,
  Trophy,
  RotateCcw,
  Save,
  Info
} from 'lucide-react';
import {
  Exercise,
  SET_TYPE_BADGE,
  SetType,
  WorkoutRoutine,
  WorkoutSession
} from '../types/workout';
import { api } from '../api/client';
import { ExercisePickerModal } from '../components/ExercisePickerModal';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { ExerciseMediaThumb } from '../components/ExerciseMediaThumb';
import { notifyRestFinished } from '../utils/notifications';
import { hapticLight, hapticSuccess } from '../utils/haptics';

interface ActiveSetRow {
  localId: string;
  setType: SetType;
  weightKg: string;
  reps: string;
  rpe: string;
  completed: boolean;
  previousText: string;
}

interface ActiveExerciseBlock {
  exercise: Exercise;
  restSeconds: number;
  sets: ActiveSetRow[];
}

interface ActiveWorkoutPageProps {
  initialRoutine: WorkoutRoutine | null;
  initialName: string;
  allExercises: Exercise[];
  onFinished: () => Promise<void>;
  onCancel: () => void;
}

const SET_TYPE_CYCLE: SetType[] = ['NORMAL', 'WARMUP', 'DROP', 'FAILURE'];

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ActiveWorkoutPage: React.FC<ActiveWorkoutPageProps> = ({
  initialRoutine,
  initialName,
  allExercises,
  onFinished,
  onCancel
}) => {
  const [workoutName, setWorkoutName] = useState(
    initialRoutine?.name || initialName || '自由力量训练'
  );
  const [notes, setNotes] = useState('');
  const [startTimeIso] = useState(() => new Date().toISOString());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [blocks, setBlocks] = useState<ActiveExerciseBlock[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [guideExercise, setGuideExercise] = useState<Exercise | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [summarySession, setSummarySession] = useState<WorkoutSession | null>(null);

  // 组间休息倒计时
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(0);
  const notifiedRestRef = useRef(false);

  // 上一次训练记录映射（用于 PREVIOUS 回显与自动填充重量）
  const [previousMap, setPreviousMap] = useState<Map<number, Map<number, { weightKg: number; reps: number }>>>(
    () => new Map()
  );

  // 1) 正向总时长计时器
  useEffect(() => {
    const startMs = new Date(startTimeIso).getTime();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [startTimeIso]);

  // 2) 休息倒计时器（结束时触发震动 + 本地通知）
  useEffect(() => {
    if (restRemaining <= 0) return;
    notifiedRestRef.current = false;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          if (!notifiedRestRef.current) {
            notifiedRestRef.current = true;
            notifyRestFinished(workoutName);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRemaining, workoutName]);

  // 3) 读取历史记录并初始化模板动作块
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const workouts = await api.getWorkouts();
        if (!active) return;
        const map = new Map<number, Map<number, { weightKg: number; reps: number }>>();
        for (const w of workouts) {
          for (const s of w.sets) {
            const exId = s.exercise?.id ?? s.exerciseId;
            if (!exId || !s.completed || s.setType === 'WARMUP') continue;
            if (!map.has(exId)) {
              map.set(exId, new Map());
            }
            const inner = map.get(exId)!;
            if (!inner.has(s.setOrder)) {
              inner.set(s.setOrder, { weightKg: Number(s.weightKg), reps: s.reps });
            }
          }
        }
        setPreviousMap(map);

        if (initialRoutine) {
          const initBlocks: ActiveExerciseBlock[] = initialRoutine.exercises.map((re) => {
            const exPrev = map.get(re.exercise.id);
            const setCount = Math.max(1, re.targetSets || 3);
            const sets: ActiveSetRow[] = Array.from({ length: setCount }, (_, i) => {
              const p = exPrev?.get(i + 1);
              return {
                localId: `${re.exercise.id}-${i}-${Date.now()}`,
                setType: 'NORMAL',
                weightKg: p ? String(p.weightKg) : '',
                reps: p ? String(p.reps) : '',
                rpe: '',
                completed: false,
                previousText: p ? `${p.weightKg}kg × ${p.reps}` : '—'
              };
            });
            return {
              exercise: re.exercise,
              restSeconds: re.restSeconds || 90,
              sets
            };
          });
          setBlocks(initBlocks);
        }
      } catch {
        // 即使拉取历史失败也正常渲染空模板
      }
    })();
    return () => {
      active = false;
    };
  }, [initialRoutine]);

  const completedSetsCount = useMemo(
    () => blocks.reduce((acc, b) => acc + b.sets.filter((s) => s.completed).length, 0),
    [blocks]
  );

  const liveVolume = useMemo(
    () =>
      blocks.reduce(
        (acc, b) =>
          acc +
          b.sets.reduce((sAcc, s) => {
            if (!s.completed || s.setType === 'WARMUP') return sAcc;
            const w = parseFloat(s.weightKg) || 0;
            const r = parseInt(s.reps, 10) || 0;
            return sAcc + w * r;
          }, 0),
        0
      ),
    [blocks]
  );

  const addExerciseBlock = (exercise: Exercise) => {
    const exPrev = previousMap.get(exercise.id);
    const p1 = exPrev?.get(1);
    setBlocks((prev) => [
      ...prev,
      {
        exercise,
        restSeconds: 90,
        sets: [
          {
            localId: `${exercise.id}-0-${Date.now()}`,
            setType: 'NORMAL',
            weightKg: p1 ? String(p1.weightKg) : '',
            reps: p1 ? String(p1.reps) : '',
            rpe: '',
            completed: false,
            previousText: p1 ? `${p1.weightKg}kg × ${p1.reps}` : '—'
          }
        ]
      }
    ]);
    setShowPicker(false);
    hapticLight();
  };

  const removeExerciseBlock = (blockIdx: number) => {
    setBlocks((prev) => prev.filter((_, idx) => idx !== blockIdx));
    hapticLight();
  };

  const addSetRow = (blockIdx: number) => {
    setBlocks((prev) =>
      prev.map((b, idx) => {
        if (idx !== blockIdx) return b;
        const last = b.sets[b.sets.length - 1];
        const nextOrder = b.sets.length + 1;
        const p = previousMap.get(b.exercise.id)?.get(nextOrder);
        return {
          ...b,
          sets: [
            ...b.sets,
            {
              localId: `${b.exercise.id}-${nextOrder}-${Date.now()}`,
              setType: 'NORMAL',
              weightKg: last?.weightKg || (p ? String(p.weightKg) : ''),
              reps: last?.reps || (p ? String(p.reps) : ''),
              rpe: '',
              completed: false,
              previousText: p ? `${p.weightKg}kg × ${p.reps}` : '—'
            }
          ]
        };
      })
    );
    hapticLight();
  };

  const removeSetRow = (blockIdx: number, localId: string) => {
    setBlocks((prev) =>
      prev.map((b, idx) => {
        if (idx !== blockIdx) return b;
        if (b.sets.length <= 1) return b;
        return { ...b, sets: b.sets.filter((s) => s.localId !== localId) };
      })
    );
    hapticLight();
  };

  const cycleSetType = (blockIdx: number, localId: string) => {
    setBlocks((prev) =>
      prev.map((b, idx) => {
        if (idx !== blockIdx) return b;
        return {
          ...b,
          sets: b.sets.map((s) => {
            if (s.localId !== localId) return s;
            const cur = SET_TYPE_CYCLE.indexOf(s.setType);
            return { ...s, setType: SET_TYPE_CYCLE[(cur + 1) % SET_TYPE_CYCLE.length] };
          })
        };
      })
    );
    hapticLight();
  };

  const updateSetField = (
    blockIdx: number,
    localId: string,
    field: 'weightKg' | 'reps' | 'rpe',
    value: string
  ) => {
    setBlocks((prev) =>
      prev.map((b, idx) => {
        if (idx !== blockIdx) return b;
        return {
          ...b,
          sets: b.sets.map((s) => (s.localId === localId ? { ...s, [field]: value } : s))
        };
      })
    );
  };

  const toggleSetCompleted = (blockIdx: number, localId: string) => {
    let triggeredRest = 0;
    setBlocks((prev) =>
      prev.map((b, idx) => {
        if (idx !== blockIdx) return b;
        return {
          ...b,
          sets: b.sets.map((s) => {
            if (s.localId !== localId) return s;
            const nextCompleted = !s.completed;
            if (nextCompleted) {
              triggeredRest = b.restSeconds;
            }
            return { ...s, completed: nextCompleted };
          })
        };
      })
    );
    if (triggeredRest > 0) {
      setRestTotal(triggeredRest);
      setRestRemaining(triggeredRest);
      hapticSuccess();
    } else {
      hapticLight();
    }
  };

  const handleFinish = async () => {
    const setsPayload = blocks.flatMap((b) =>
      b.sets
        .filter((s) => s.completed)
        .map((s, idx) => ({
          exerciseId: b.exercise.id,
          setOrder: idx + 1,
          setType: s.setType,
          weightKg: Math.max(0, parseFloat(s.weightKg) || 0),
          reps: Math.max(0, parseInt(s.reps, 10) || 0),
          rpe: s.rpe ? parseFloat(s.rpe) : undefined,
          completed: true
        }))
    );

    if (setsPayload.length === 0) {
      setErrorMsg('请至少勾选完成 1 组训练再结束保存');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const saved = await api.createWorkout({
        routineId: initialRoutine?.id,
        name: workoutName.trim() || '力量训练',
        startTime: startTimeIso,
        endTime: new Date().toISOString(),
        durationSeconds: elapsedSec,
        notes: notes.trim(),
        sets: setsPayload
      });
      setRestRemaining(0);
      hapticSuccess();
      setSummarySession(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  // 训练完成结算弹层
  if (summarySession) {
    const prSets = summarySession.sets.filter((s) => s.completed && s.isPr);
    return (
      <div className="animate-fade-in space-y-5 py-6">
        <div className="rounded-3xl bg-gradient-to-br from-brand-600 to-indigo-700 p-6 text-center text-white shadow-xl">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
            <Trophy className="h-8 w-8 text-amber-300" />
          </div>
          <h2 className="text-2xl font-extrabold">训练完成！</h2>
          <p className="mt-1 text-sm text-white/80">{summarySession.name}</p>

          <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-black/15 p-3">
            <div>
              <div className="text-[11px] text-white/70">用时</div>
              <div className="mt-0.5 text-lg font-extrabold">
                {formatDuration(summarySession.durationSeconds)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-white/70">总容量</div>
              <div className="mt-0.5 text-lg font-extrabold">
                {Math.round(summarySession.totalVolume).toLocaleString()} kg
              </div>
            </div>
            <div>
              <div className="text-[11px] text-white/70">新纪录</div>
              <div className="mt-0.5 text-lg font-extrabold text-amber-300">
                {prSets.length} PR
              </div>
            </div>
          </div>
        </div>

        {prSets.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-amber-700 dark:text-amber-300">
              <Trophy className="h-4 w-4" />
              本次打破个人纪录 (PR)
            </div>
            <ul className="space-y-1.5 text-xs text-amber-900 dark:text-amber-200">
              {prSets.map((s, i) => (
                <li key={`${s.id ?? i}`} className="flex justify-between">
                  <span className="font-semibold">{s.exercise?.name}</span>
                  <span>
                    {s.weightKg}kg × {s.reps} (e1RM {s.estimated1rm?.toFixed(1)}kg)
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          onClick={onFinished}
          className="w-full rounded-2xl bg-brand-600 py-3.5 text-sm font-extrabold text-white shadow-lg transition active:scale-[0.98]"
        >
          返回训练记录
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-28">
      {/* 顶部实时控制台 */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B0E14]/90">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <input
              value={workoutName}
              onChange={(e) => setWorkoutName(e.target.value)}
              className="w-full bg-transparent text-lg font-extrabold text-slate-900 outline-none dark:text-slate-100"
            />
            <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-brand-600 dark:text-brand-400">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(elapsedSec)}
              </span>
              <span>{completedSetsCount} 组已完成</span>
              <span>{Math.round(liveVolume)} kg</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={onCancel}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-500 dark:border-slate-700 dark:text-slate-400"
            >
              取消
            </button>
            <button
              onClick={handleFinish}
              disabled={saving}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition active:scale-[0.97] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? '保存中' : '完成'}
            </button>
          </div>
        </div>

        {/* 休息倒计时条 */}
        {restRemaining > 0 && (
          <div className="mt-2.5 flex items-center justify-between rounded-xl bg-brand-600 px-3.5 py-2 text-white shadow-md">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 animate-pulse" />
              <span className="text-xs font-bold">组间休息</span>
              <span className="font-mono text-sm font-extrabold">
                {formatDuration(restRemaining)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              <button
                onClick={() => setRestRemaining((s) => Math.max(1, s - 15))}
                className="rounded-lg bg-white/15 px-2 py-1 hover:bg-white/25"
              >
                -15s
              </button>
              <button
                onClick={() => setRestRemaining((s) => s + 30)}
                className="rounded-lg bg-white/15 px-2 py-1 hover:bg-white/25"
              >
                +30s
              </button>
              <button
                onClick={() => setRestRemaining(0)}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {restTotal > 0 && restRemaining > 0 && (
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full bg-brand-500 transition-all duration-1000"
              style={{ width: `${Math.min(100, (restRemaining / restTotal) * 100)}%` }}
            />
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* 动作卡片列表 */}
      {blocks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center dark:border-slate-700 dark:bg-[#131822]">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            还没有添加任何动作
          </p>
          <button
            onClick={() => setShowPicker(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" />
            添加第一个动作
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {blocks.map((block, bIdx) => (
            <div
              key={`${block.exercise.id}-${bIdx}`}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#131822]"
            >
              {/* 动作卡片头部 */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-3 dark:border-slate-800">
                <div className="flex min-w-0 items-center gap-2.5">
                  <ExerciseMediaThumb
                    imageUrl={block.exercise.imageUrl}
                    gifUrl={block.exercise.gifUrl}
                    name={block.exercise.name}
                    size="sm"
                    showGifBadge
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold text-brand-700 dark:text-brand-300">
                      {block.exercise.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <span>{block.exercise.equipment}</span>
                      <span>·</span>
                      <span>休息 {block.restSeconds}s</span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      hapticLight();
                      setGuideExercise(block.exercise);
                    }}
                    title="查看动作图解、肌群图与要领"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/15 dark:hover:text-brand-300"
                  >
                    <Info className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeExerciseBlock(bIdx)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 组列表表头 */}
              <div className="grid grid-cols-[44px_1fr_72px_64px_40px_32px] items-center gap-1.5 px-3 py-2 text-[10px] font-bold uppercase text-slate-400">
                <span className="text-center">组</span>
                <span className="text-center">上次</span>
                <span className="text-center">KG</span>
                <span className="text-center">次</span>
                <span className="text-center">完成</span>
                <span />
              </div>

              {/* 组数据行 */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {block.sets.map((s, sIdx) => {
                  const badge = SET_TYPE_BADGE[s.setType];
                  return (
                    <div
                      key={s.localId}
                      className={`grid grid-cols-[44px_1fr_72px_64px_40px_32px] items-center gap-1.5 px-3 py-2 transition ${
                        s.completed ? 'bg-emerald-50/70 dark:bg-emerald-500/10' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => cycleSetType(bIdx, s.localId)}
                        className={`mx-auto flex h-7 w-9 items-center justify-center rounded-lg border text-xs font-extrabold ${badge.color}`}
                        title="点击切换热身/正式/递减/力竭组"
                      >
                        {s.setType === 'NORMAL' ? sIdx + 1 : badge.short}
                      </button>

                      <span className="truncate text-center text-[11px] font-medium text-slate-400">
                        {s.previousText}
                      </span>

                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min="0"
                        placeholder="0"
                        value={s.weightKg}
                        onChange={(e) => updateSetField(bIdx, s.localId, 'weightKg', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1.5 text-center text-sm font-bold text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
                      />

                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        placeholder="0"
                        value={s.reps}
                        onChange={(e) => updateSetField(bIdx, s.localId, 'reps', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1.5 text-center text-sm font-bold text-slate-900 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
                      />

                      <button
                        type="button"
                        onClick={() => toggleSetCompleted(bIdx, s.localId)}
                        className={`mx-auto flex h-8 w-8 items-center justify-center rounded-xl transition active:scale-95 ${
                          s.completed
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-slate-200/80 text-slate-400 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                      >
                        <Check className="h-4 w-4 stroke-[3]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => removeSetRow(bIdx, s.localId)}
                        disabled={block.sets.length <= 1}
                        className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:text-rose-500 disabled:opacity-30 dark:text-slate-600"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => addSetRow(bIdx)}
                className="flex w-full items-center justify-center gap-1 border-t border-slate-100 py-2.5 text-xs font-bold text-brand-600 transition hover:bg-brand-50/60 dark:border-slate-800 dark:text-brand-400 dark:hover:bg-brand-500/10"
              >
                <Plus className="h-3.5 w-3.5" />
                加一组
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 添加动作 & 备注 */}
      <button
        type="button"
        onClick={() => setShowPicker(true)}
        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-brand-300 bg-brand-50/50 py-3 text-sm font-bold text-brand-700 transition hover:bg-brand-50 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300"
      >
        <Plus className="h-4 w-4" />
        添加动作
      </button>

      <textarea
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="写点本次训练感受、疼痛或调整备注..."
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-brand-500 dark:border-slate-800 dark:bg-[#131822] dark:text-slate-100"
      />

      {showPicker && (
        <ExercisePickerModal
          exercises={allExercises}
          onSelect={addExerciseBlock}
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
    </div>
  );
};
