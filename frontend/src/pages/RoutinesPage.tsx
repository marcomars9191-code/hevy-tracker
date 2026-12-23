import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Dumbbell,
  Clock,
  X,
  MoreVertical,
  Pencil,
  Copy,
  ChevronUp,
  ChevronDown,
  CheckCircle2
} from 'lucide-react';
import { Exercise, WorkoutRoutine } from '../types/workout';
import { workoutApi } from '../api/client';
import { ExercisePickerModal } from '../components/ExercisePickerModal';
import { sanitizeNumberInput } from '../utils/numberInput';
import { haptics } from '../utils/haptics';

interface RoutinesPageProps {
  routines: WorkoutRoutine[];
  exercises: Exercise[];
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onStartEmpty: () => void;
  onRefresh: () => void;
}

interface DraftRoutineItem {
  localKey: string;
  exercise: Exercise;
  targetSets: number;
  targetSetsDraft: string;
  targetReps: string;
  restSeconds: number;
  restSecondsDraft: string;
}

function getUniqueCopyName(baseName: string, routines: WorkoutRoutine[]): string {
  const existing = new Set(routines.map((r) => r.name.trim().toLowerCase()));
  const first = `${baseName}（副本）`;
  if (!existing.has(first.toLowerCase())) return first;
  let seq = 2;
  while (existing.has(`${baseName}（副本 ${seq}）`.toLowerCase())) {
    seq++;
  }
  return `${baseName}（副本 ${seq}）`;
}

export const RoutinesPage: React.FC<RoutinesPageProps> = ({
  routines,
  exercises,
  onStartRoutine,
  onStartEmpty,
  onRefresh
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [editingRoutineId, setEditingRoutineId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [selectedItems, setSelectedItems] = useState<DraftRoutineItem[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const keyCounterRef = useRef(0);
  const formRef = useRef<HTMLDivElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const nextLocalKey = (exId: number) => {
    keyCounterRef.current += 1;
    return `ri-${exId}-${keyCounterRef.current}`;
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
      toastTimerRef.current = null;
    }, 2200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // 点击外部或按 Escape 关闭卡片右上角更多菜单
  useEffect(() => {
    if (openMenuId === null) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  const resetForm = () => {
    setEditingRoutineId(null);
    setName('');
    setDesc('');
    setSelectedItems([]);
    setFormOpen(false);
  };

  const openCreateForm = () => {
    haptics.light();
    if (formOpen && editingRoutineId === null) {
      resetForm();
      return;
    }
    setEditingRoutineId(null);
    setName('');
    setDesc('');
    setSelectedItems([]);
    setFormOpen(true);
  };

  const openEditForm = (rt: WorkoutRoutine) => {
    haptics.light();
    setOpenMenuId(null);
    setEditingRoutineId(rt.id);
    setName(rt.name);
    setDesc(rt.description || '');
    setSelectedItems(
      rt.exercises.map((re) => ({
        localKey: nextLocalKey(re.exercise.id),
        exercise: re.exercise,
        targetSets: re.targetSets || 3,
        targetSetsDraft: String(re.targetSets || 3),
        targetReps: re.targetReps || '8-12',
        restSeconds: re.restSeconds || 90,
        restSecondsDraft: String(re.restSeconds || 90)
      }))
    );
    setFormOpen(true);
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleDuplicateRoutine = async (rt: WorkoutRoutine) => {
    haptics.medium();
    setOpenMenuId(null);
    const copyName = getUniqueCopyName(rt.name, routines);
    await workoutApi.createRoutine({
      name: copyName,
      description: rt.description,
      exercises: rt.exercises.map((re) => ({
        exerciseId: re.exercise.id,
        targetSets: re.targetSets || 3,
        targetReps: re.targetReps || '8-12',
        restSeconds: re.restSeconds || 90
      }))
    });
    haptics.success();
    showToast(`已复制为「${copyName}」`);
    onRefresh();
  };

  const handleDelete = async (rt: WorkoutRoutine) => {
    haptics.warning();
    setOpenMenuId(null);
    if (!window.confirm(`确认删除训练计划「${rt.name}」？已记录的历史训练不受影响。`)) {
      return;
    }
    await workoutApi.deleteRoutine(rt.id);
    if (editingRoutineId === rt.id) {
      resetForm();
    }
    showToast(`已删除「${rt.name}」`);
    onRefresh();
  };

  const handleSaveRoutine = async () => {
    if (!name.trim() || selectedItems.length === 0) {
      haptics.warning();
      alert('请填写模板名称并至少添加 1 个动作');
      return;
    }
    const payload = {
      name: name.trim(),
      description: desc.trim() || undefined,
      exercises: selectedItems.map((it) => ({
        exerciseId: it.exercise.id,
        targetSets: Math.min(20, Math.max(1, it.targetSets || 1)),
        targetReps: it.targetReps.trim() || '8-12',
        restSeconds: Math.max(15, it.restSeconds || 90)
      }))
    };

    if (editingRoutineId !== null) {
      await workoutApi.updateRoutine(editingRoutineId, payload);
      haptics.success();
      showToast(`已更新「${payload.name}」`);
    } else {
      await workoutApi.createRoutine(payload);
      haptics.success();
      showToast(`已创建「${payload.name}」`);
    }
    resetForm();
    onRefresh();
  };

  const moveItem = (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= selectedItems.length) return;
    haptics.light();
    setSelectedItems((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return next;
    });
  };

  const handleConfirmMultipleExercises = (picked: Exercise[]) => {
    if (picked.length === 0) return;
    setSelectedItems((prev) => [
      ...prev,
      ...picked.map((ex) => ({
        localKey: nextLocalKey(ex.id),
        exercise: ex,
        targetSets: 3,
        targetSetsDraft: '3',
        targetReps: '8-12',
        restSeconds: 90,
        restSecondsDraft: '90'
      }))
    ]);
    showToast(`已添加 ${picked.length} 个动作`);
  };

  return (
    <div className="animate-tab-enter mx-auto max-w-2xl space-y-5 p-4 pb-24">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">开始训练</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            选择分化模板一键开练，或开启空白训练
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            haptics.medium();
            onStartEmpty();
          }}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> 空白训练
        </button>
      </div>

      {/* 模板列表标题与新建按钮 */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          我的训练计划模板 ({routines.length})
        </h2>
        <button
          type="button"
          onClick={openCreateForm}
          className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          {formOpen && editingRoutineId === null ? (
            <>
              <X className="h-3.5 w-3.5" /> 取消新建
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" /> 新建模板
            </>
          )}
        </button>
      </div>

      {/* 新建 / 编辑训练计划表单 */}
      {formOpen && (
        <div
          ref={formRef}
          className="animate-modal-pop space-y-3 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm dark:border-blue-500/40 dark:bg-[#131822]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
              {editingRoutineId !== null ? '编辑训练计划模板' : '新建训练计划模板'}
            </span>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                resetForm();
              }}
              className="text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              取消
            </button>
          </div>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="模板名称（如：腿日 · 下肢力量与后链）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white dark:placeholder-slate-500"
          />
          <input
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="训练重点备注（可选）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500"
          />

          <div className="space-y-2">
            {selectedItems.map((item, idx) => (
              <div
                key={item.localKey}
                className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0B0E14]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 flex-1 truncate font-semibold text-slate-900 dark:text-white">
                    {idx + 1}. {item.exercise.name}
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label="上移"
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === selectedItems.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label="下移"
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        haptics.light();
                        setSelectedItems((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      title="移除该动作"
                      className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-slate-800 dark:hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <label className="flex items-center gap-1">
                    <span>组数</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={item.targetSetsDraft}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => {
                        const clean = sanitizeNumberInput(e.target.value, false);
                        const num = Math.min(20, Math.max(0, parseInt(clean, 10) || 0));
                        setSelectedItems((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, targetSetsDraft: clean, targetSets: num } : it
                          )
                        );
                      }}
                      onBlur={() => {
                        setSelectedItems((prev) =>
                          prev.map((it, i) => {
                            if (i !== idx) return it;
                            const safe = Math.min(20, Math.max(1, it.targetSets || 3));
                            return { ...it, targetSets: safe, targetSetsDraft: String(safe) };
                          })
                        );
                      }}
                      className="w-10 rounded-md border border-slate-200 bg-white py-0.5 text-center font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>

                  <label className="flex items-center gap-1">
                    <span>次数</span>
                    <input
                      type="text"
                      value={item.targetReps}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, targetReps: val } : it))
                        );
                      }}
                      placeholder="8-12"
                      className="w-14 rounded-md border border-slate-200 bg-white py-0.5 text-center font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>

                  <label className="flex items-center gap-1">
                    <span>休息(s)</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={item.restSecondsDraft}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => {
                        const clean = sanitizeNumberInput(e.target.value, false);
                        const num = Math.max(0, parseInt(clean, 10) || 0);
                        setSelectedItems((prev) =>
                          prev.map((it, i) =>
                            i === idx
                              ? { ...it, restSecondsDraft: clean, restSeconds: num }
                              : it
                          )
                        );
                      }}
                      onBlur={() => {
                        setSelectedItems((prev) =>
                          prev.map((it, i) => {
                            if (i !== idx) return it;
                            const safe = Math.min(600, Math.max(15, it.restSeconds || 90));
                            return { ...it, restSeconds: safe, restSecondsDraft: String(safe) };
                          })
                        );
                      }}
                      className="w-12 rounded-md border border-slate-200 bg-white py-0.5 text-center font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowPicker(true);
              }}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              + 添加动作到模板
            </button>
            <button
              type="button"
              onClick={handleSaveRoutine}
              className="flex-1 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {editingRoutineId !== null ? '保存修改' : '保存模板'}
            </button>
          </div>
        </div>
      )}

      {/* 模板卡片列表 */}
      <div className="space-y-3">
        {routines.length === 0 && !formOpen && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-4 py-10 text-center dark:border-slate-700 dark:bg-[#131822]/60">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              暂无训练计划模板
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              点击下方创建你的专属分化模板，或直接点右上角「空白训练」开练
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" /> 新建第一个模板
            </button>
          </div>
        )}

        {routines.map((rt) => {
          const isMenuOpen = openMenuId === rt.id;
          return (
            <div
              key={rt.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 dark:border-slate-800 dark:bg-[#131822] dark:hover:border-slate-700"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{rt.name}</h3>
                  {rt.description && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {rt.description}
                    </p>
                  )}
                </div>

                {/* 右上角更多操作菜单（复制 / 删除 / 编辑） */}
                <div
                  className="relative shrink-0"
                  ref={isMenuOpen ? menuContainerRef : null}
                >
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setOpenMenuId(isMenuOpen ? null : rt.id);
                    }}
                    aria-label="计划更多操作"
                    aria-expanded={isMenuOpen}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>

                  {isMenuOpen && (
                    <div className="animate-modal-pop absolute right-0 top-10 z-30 w-36 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-[#1A2130]">
                      <button
                        type="button"
                        onClick={() => void handleDuplicateRoutine(rt)}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Copy className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                        <span>复制计划</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(rt)}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>编辑计划</span>
                      </button>
                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                      <button
                        type="button"
                        onClick={() => void handleDelete(rt)}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>删除计划</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 space-y-1">
                {rt.exercises.map((re) => (
                  <div
                    key={re.id}
                    className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Dumbbell className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                      <span className="truncate">{re.exercise.name}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 font-mono text-slate-500 dark:text-slate-400">
                      <span>
                        {re.targetSets} 组 × {re.targetReps}
                      </span>
                      <span className="flex items-center gap-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                        <Clock className="h-3 w-3" /> {re.restSeconds}s
                      </span>
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  onStartRoutine(rt);
                }}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> 开始此计划训练
              </button>
            </div>
          );
        })}
      </div>

      {/* 轻量操作提示 */}
      {toastMsg && (
        <div className="pointer-events-none fixed bottom-20 left-0 right-0 z-40 flex justify-center px-4">
          <div className="animate-modal-pop inline-flex items-center gap-1.5 rounded-full bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-blue-600">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400 dark:text-white" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}

      {showPicker && (
        <ExercisePickerModal
          exercises={exercises}
          multiSelect
          existingExerciseIds={selectedItems.map((it) => it.exercise.id)}
          onConfirmMultiple={handleConfirmMultipleExercises}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
};
