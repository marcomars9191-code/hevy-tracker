import React, { useMemo, useState } from 'react';
import { X, Search, Plus, Info } from 'lucide-react';
import {
  ANATOMY_MUSCLE_LABELS,
  Exercise,
  MUSCLE_GROUP_LABELS,
  MuscleGroup
} from '../types/workout';
import { ExerciseMediaThumb } from './ExerciseMediaThumb';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { hapticLight } from '../utils/haptics';

interface ExercisePickerModalProps {
  exercises: Exercise[];
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
}

const GROUPS: MuscleGroup[] = ['ALL', 'CHEST', 'BACK', 'SHOULDERS', 'LEGS', 'ARMS', 'CORE'];

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  exercises,
  onSelect,
  onClose
}) => {
  const [group, setGroup] = useState<MuscleGroup>('ALL');
  const [query, setQuery] = useState('');
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);

  const filtered = useMemo(() => {
    return exercises.filter((ex) => {
      if (group !== 'ALL' && ex.muscleGroup !== group) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          ex.name.toLowerCase().includes(q) ||
          ex.equipment.toLowerCase().includes(q) ||
          (ex.notes || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [exercises, group, query]);

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-[#131822] dark:ring-1 dark:ring-slate-800 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">选择动作</h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索动作..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {GROUPS.map((g) => (
              <button
                key={g}
                onClick={() => {
                  hapticLight();
                  setGroup(g);
                }}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  group === g
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {MUSCLE_GROUP_LABELS[g]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-4 dark:divide-slate-800">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">没有找到匹配的动作</div>
          ) : (
            filtered.map((ex) => {
              const primaryLabel = ex.primaryMuscles?.length
                ? ex.primaryMuscles.map((m) => ANATOMY_MUSCLE_LABELS[m]).slice(0, 2).join('·')
                : MUSCLE_GROUP_LABELS[ex.muscleGroup];
              return (
                <div
                  key={ex.id}
                  onClick={() => {
                    hapticLight();
                    onSelect(ex);
                  }}
                  className="flex cursor-pointer items-center gap-3 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <ExerciseMediaThumb
                    imageUrl={ex.imageUrl}
                    gifUrl={ex.gifUrl}
                    name={ex.name}
                    size="sm"
                    showGifBadge
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {ex.name}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-400">
                      <span className="text-rose-500">{primaryLabel}</span> · {ex.equipment}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      hapticLight();
                      setPreviewExercise(ex);
                    }}
                    title="查看动作图解与肌群图"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/15 dark:hover:text-brand-300"
                  >
                    <Info className="h-4 w-4" />
                  </button>
                  <Plus className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                </div>
              );
            })
          )}
        </div>
      </div>

      {previewExercise && (
        <ExerciseDetailModal
          exercise={previewExercise}
          onClose={() => setPreviewExercise(null)}
        />
      )}
    </div>
  );
};
