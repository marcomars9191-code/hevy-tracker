import React, { useState } from 'react';
import { Play, Plus, Trash2, Dumbbell, Clock, X } from 'lucide-react';
import { Exercise, WorkoutRoutine } from '../types/workout';
import { workoutApi } from '../api/client';
import { ExercisePickerModal } from '../components/ExercisePickerModal';
import { haptics } from '../utils/haptics';

interface RoutinesPageProps {
  routines: WorkoutRoutine[];
  exercises: Exercise[];
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onStartEmpty: () => void;
  onRefresh: () => void;
}

export const RoutinesPage: React.FC<RoutinesPageProps> = ({
  routines,
  exercises,
  onStartRoutine,
  onStartEmpty,
  onRefresh
}) => {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [selectedItems, setSelectedItems] = useState<
    Array<{ exercise: Exercise; targetSets: number; targetReps: string; restSeconds: number }>
  >([]);
  const [showPicker, setShowPicker] = useState(false);

  const handleSaveRoutine = async () => {
    if (!name.trim() || selectedItems.length === 0) {
      haptics.warning();
      alert('请填写模板名称并至少添加 1 个动作');
      return;
    }
    haptics.success();
    await workoutApi.createRoutine({
      name: name.trim(),
      description: desc.trim(),
      exercises: selectedItems.map((it) => ({
        exerciseId: it.exercise.id,
        targetSets: it.targetSets,
        targetReps: it.targetReps,
        restSeconds: it.restSeconds
      }))
    });
    setName('');
    setDesc('');
    setSelectedItems([]);
    setCreating(false);
    onRefresh();
  };

  const handleDelete = async (id: number) => {
    haptics.warning();
    if (!window.confirm('确认删除此训练计划模板？已记录的历史训练不受影响。')) {
      return;
    }
    await workoutApi.deleteRoutine(id);
    onRefresh();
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

      {/* 模板列表区 */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          我的训练计划模板 ({routines.length})
        </h2>
        <button
          type="button"
          onClick={() => {
            haptics.light();
            setCreating((v) => !v);
          }}
          className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          <Plus className="h-3.5 w-3.5" /> {creating ? '取消新建' : '新建模板'}
        </button>
      </div>

      {creating && (
        <div className="animate-modal-pop space-y-3 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm dark:border-blue-500/40 dark:bg-[#131822]">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="模板名称（如：腿日 · 下肢力量与后链）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <input
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="训练重点备注（可选）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />

          <div className="space-y-2">
            {selectedItems.map((item, idx) => (
              <div
                key={`${item.exercise.id}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#0B0E14]"
              >
                <span className="min-w-0 flex-1 truncate font-medium text-slate-900 dark:text-white">
                  {item.exercise.name}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <label className="text-slate-500 dark:text-slate-400">
                    组数
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={item.targetSets}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 1;
                        setSelectedItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, targetSets: val } : it))
                        );
                      }}
                      className="ml-1 w-10 rounded border border-slate-200 bg-white py-0.5 text-center text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>
                  <label className="text-slate-500 dark:text-slate-400">
                    休息(s)
                    <input
                      type="number"
                      step={15}
                      value={item.restSeconds}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 60;
                        setSelectedItems((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, restSeconds: val } : it))
                        );
                      }}
                      className="ml-1 w-12 rounded border border-slate-200 bg-white py-0.5 text-center text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>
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
              保存模板
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {routines.length === 0 && !creating && (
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
              onClick={() => {
                haptics.light();
                setCreating(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" /> 新建第一个模板
            </button>
          </div>
        )}

        {routines.map((rt) => (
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
              <button
                type="button"
                onClick={() => handleDelete(rt.id)}
                title="删除模板"
                className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-1">
              {rt.exercises.map((re) => (
                <div
                  key={re.id}
                  className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300"
                >
                  <span className="flex items-center gap-1.5">
                    <Dumbbell className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                    {re.exercise.name}
                  </span>
                  <span className="flex items-center gap-2 font-mono text-slate-500 dark:text-slate-400">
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
        ))}
      </div>

      {showPicker && (
        <ExercisePickerModal
          exercises={exercises}
          onSelect={(ex) => {
            haptics.light();
            setSelectedItems((prev) => [
              ...prev,
              { exercise: ex, targetSets: 3, targetReps: '8-12', restSeconds: 90 }
            ]);
            setShowPicker(false);
          }}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
};
