import React, { useEffect, useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  Clock,
  Dumbbell,
  Award,
  XCircle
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
import { RestTimerBar } from '../components/RestTimerBar';

interface ActiveExerciseBlock {
  exercise: Exercise;
  restSeconds: number;
  sets: WorkoutSetItem[];
}

interface ActiveWorkoutPageProps {
  routine: WorkoutRoutine | null;
  allExercises: Exercise[];
  onFinish: (savedSession: WorkoutSession) => void;
  onCancel: () => void;
}

const SET_TYPES_CYCLE: SetType[] = ['NORMAL', 'WARMUP', 'DROP', 'FAILURE'];

export const ActiveWorkoutPage: React.FC<ActiveWorkoutPageProps> = ({
  routine,
  allExercises,
  onFinish,
  onCancel
}) => {
  const [workoutName, setWorkoutName] = useState(
    routine ? routine.name : '自由力量训练'
  );
  const [notes, setNotes] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [blocks, setBlocks] = useState<ActiveExerciseBlock[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [restLeft, setRestLeft] = useState(0);
  const [restTotal, setRestTotal] = useState(90);
  const [submitting, setSubmitting] = useState(false);

  // 训练总计时器
  useEffect(() => {
    const id = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // 初始化模板动作并拉取每个动作的历史最佳/上次表现
  useEffect(() => {
    const initFromRoutine = async () => {
      if (!routine) return;
      const loadedBlocks: ActiveExerciseBlock[] = [];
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
            previousText: prev ? `${prev.weightKg}kg × ${prev.reps}` : '—'
          };
        });

        loadedBlocks.push({
          exercise: re.exercise,
          restSeconds: re.restSeconds || 90,
          sets
        });
      }
      setBlocks(loadedBlocks);
    };
    initFromRoutine();
  }, [routine]);

  const handleAddExercise = async (exercise: Exercise) => {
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
        previousText: prev ? `${prev.weightKg}kg × ${prev.reps}` : '—'
      })
    );

    setBlocks((prev) => [
      ...prev,
      { exercise, restSeconds: 90, sets: initialSets }
    ]);
  };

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
          const next = { ...s, ...patch };
          // 勾选完成时触发组间休息倒计时
          if (patch.completed === true && !s.completed) {
            setRestTotal(b.restSeconds);
            setRestLeft(b.restSeconds);
          }
          return next;
        });
        return { ...b, sets: updatedSets };
      })
    );
  };

  const cycleSetType = (blockIdx: number, setIdx: number, current: SetType) => {
    const nextType =
      SET_TYPES_CYCLE[(SET_TYPES_CYCLE.indexOf(current) + 1) % SET_TYPES_CYCLE.length];
    updateSet(blockIdx, setIdx, { setType: nextType });
  };

  const addSetToBlock = (blockIdx: number) => {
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
              weightKg: last ? last.weightKg : 20,
              reps: last ? last.reps : 10,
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
    setBlocks((prev) => prev.filter((_, idx) => idx !== blockIdx));
  };

  const completedSets = blocks.flatMap((b) => b.sets.filter((s) => s.completed));
  const liveVolume = completedSets.reduce(
    (sum, s) => sum + (Number(s.weightKg) || 0) * (Number(s.reps) || 0),
    0
  );

  const handleFinishWorkout = async () => {
    if (completedSets.length === 0) {
      alert('请至少勾选完成 1 组训练后再结束！');
      return;
    }
    setSubmitting(true);
    try {
      const payloadSets = blocks.flatMap((b) =>
        b.sets
          .filter((s) => s.completed)
          .map((s, idx) => ({
            exerciseId: b.exercise.id,
            setOrder: idx + 1,
            setType: s.setType,
            weightKg: Number(s.weightKg) || 0,
            reps: Number(s.reps) || 0,
            rpe: s.rpe ? Number(s.rpe) : undefined,
            completed: true
          }))
      );

      const saved = await workoutApi.saveWorkout({
        routineId: routine?.id,
        name: workoutName.trim() || '力量训练',
        durationSeconds: Math.max(60, elapsedSeconds),
        notes,
        sets: payloadSets
      });
      onFinish(saved);
    } catch (err) {
      console.error(err);
      alert('保存训练记录失败，请检查后端服务是否启动');
    } finally {
      setSubmitting(false);
    }
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-36">
      {/* 顶部实时状态栏 */}
      <div className="sticky top-0 z-30 border-b border-slate-800 bg-[#0B0E14]/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onCancel}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
          >
            <XCircle className="h-4 w-4" /> 放弃
          </button>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1 font-mono text-slate-300">
              <Clock className="h-3.5 w-3.5 text-blue-400" /> {formatClock(elapsedSeconds)}
            </span>
            <span className="font-semibold text-emerald-400">
              容量 {liveVolume.toFixed(0)} kg
            </span>
            <span className="text-slate-400">已完成 {completedSets.length} 组</span>
          </div>
          <button
            disabled={submitting}
            onClick={handleFinishWorkout}
            className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-emerald-500 disabled:opacity-50"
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
          className="w-full bg-transparent text-xl font-bold text-white focus:outline-none"
          placeholder="输入训练标题..."
        />
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="mt-1 w-full bg-transparent text-xs text-slate-400 placeholder-slate-600 focus:outline-none"
          placeholder="添加本次训练备注（如：状态、睡眠、肩部活动度感受）..."
        />
      </div>

      {/* 动作组数记录卡片列表 */}
      <div className="space-y-4 px-4">
        {blocks.map((block, bIdx) => (
          <div
            key={`${block.exercise.id}-${bIdx}`}
            className="rounded-2xl border border-slate-800 bg-[#131822] p-4 shadow-sm"
          >
            <div className="mb-3 flex items-start justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-blue-400">
                  <Dumbbell className="h-4 w-4" />
                  {block.exercise.name}
                </h3>
                {block.exercise.notes && (
                  <p className="mt-0.5 text-xs text-slate-400">{block.exercise.notes}</p>
                )}
              </div>
              <button
                onClick={() => removeBlock(bIdx)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                title="移除动作"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {/* 表头 */}
            <div className="grid grid-cols-12 items-center gap-1.5 pb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <div className="col-span-2">组别</div>
              <div className="col-span-3">上次记录</div>
              <div className="col-span-2">重量(kg)</div>
              <div className="col-span-2">次数</div>
              <div className="col-span-1">RPE</div>
              <div className="col-span-2">完成</div>
            </div>

            {/* 各组明细 */}
            <div className="space-y-1.5">
              {block.sets.map((s, sIdx) => {
                const badge = SET_TYPE_BADGE[s.setType];
                return (
                  <div
                    key={sIdx}
                    className={`grid grid-cols-12 items-center gap-1.5 rounded-xl px-1 py-1.5 transition ${
                      s.completed ? 'bg-emerald-500/15' : 'bg-[#0B0E14]/60'
                    }`}
                  >
                    <div className="col-span-2 flex justify-center">
                      <button
                        onClick={() => cycleSetType(bIdx, sIdx, s.setType)}
                        title={`点击切换组类型（当前：${badge.label}）`}
                        className={`rounded-md border px-2 py-1 text-xs font-bold ${badge.color}`}
                      >
                        {s.setType === 'NORMAL' ? s.setOrder : badge.short}
                      </button>
                    </div>
                    <div className="col-span-3 text-center font-mono text-xs text-slate-400">
                      {s.previousText || '—'}
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        step="0.5"
                        value={s.weightKg}
                        onChange={(e) =>
                          updateSet(bIdx, sIdx, { weightKg: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full rounded-lg border border-slate-700/80 bg-[#1B2230] py-1 text-center font-mono text-sm font-semibold text-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        value={s.reps}
                        onChange={(e) =>
                          updateSet(bIdx, sIdx, { reps: parseInt(e.target.value, 10) || 0 })
                        }
                        className="w-full rounded-lg border border-slate-700/80 bg-[#1B2230] py-1 text-center font-mono text-sm font-semibold text-white focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div className="col-span-1">
                      <input
                        type="number"
                        step="0.5"
                        min="5"
                        max="10"
                        value={s.rpe ?? ''}
                        onChange={(e) =>
                          updateSet(bIdx, sIdx, {
                            rpe: e.target.value ? parseFloat(e.target.value) : undefined
                          })
                        }
                        className="w-full rounded-lg border border-slate-700/80 bg-[#1B2230] py-1 text-center font-mono text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div className="col-span-2 flex justify-center">
                      <button
                        onClick={() => updateSet(bIdx, sIdx, { completed: !s.completed })}
                        className={`flex h-8 w-10 items-center justify-center rounded-lg transition ${
                          s.completed
                            ? 'bg-emerald-500 text-slate-950 shadow'
                            : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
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
              onClick={() => addSetToBlock(bIdx)}
              className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-slate-700 py-1.5 text-xs font-medium text-slate-300 hover:border-blue-500 hover:text-blue-400"
            >
              <Plus className="h-3.5 w-3.5" /> 添加一组
            </button>
          </div>
        ))}

        <button
          onClick={() => setShowPicker(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600/15 py-3.5 text-sm font-semibold text-blue-400 ring-1 ring-blue-500/30 hover:bg-blue-600/25"
        >
          <Plus className="h-4 w-4" /> 添加训练动作
        </button>

        <div className="flex items-center justify-center gap-2 pt-2 text-[11px] text-slate-500">
          <Award className="h-3.5 w-3.5 text-amber-400" />
          <span>完成正式组后系统将自动计算 Epley 预估 1RM 并判定历史个人最佳 (PR)</span>
        </div>
      </div>

      {showPicker && (
        <ExercisePickerModal
          exercises={allExercises}
          onSelect={handleAddExercise}
          onClose={() => setShowPicker(false)}
        />
      )}

      <RestTimerBar
        secondsLeft={restLeft}
        totalSeconds={restTotal}
        onTick={() => setRestLeft((prev) => Math.max(0, prev - 1))}
        onAdjust={(delta) => {
          setRestLeft((prev) => Math.max(0, prev + delta));
          setRestTotal((prev) => Math.max(15, prev + delta));
        }}
        onSkip={() => setRestLeft(0)}
      />
    </div>
  );
};
