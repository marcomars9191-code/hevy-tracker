import React, { useMemo, useState } from 'react';
import { X, Search, Info, Plus, Check } from 'lucide-react';
import {
  ANATOMY_MUSCLE_LABELS,
  Exercise,
  MUSCLE_GROUP_LABELS,
  MuscleGroup,
  MuscleId,
  expandMuscleIds,
  matchesSubMuscleFilter
} from '../types/workout';
import {
  buildExerciseSearchBlob,
  getEquipmentZhLabel,
  matchesSearchBlob
} from '../data/exerciseTranslator';
import { ExerciseMediaThumb } from './ExerciseMediaThumb';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { FineMuscleFilterBar } from './FineMuscleFilterBar';
import { haptics } from '../utils/haptics';

interface ExercisePickerModalProps {
  exercises: Exercise[];
  onSelect?: (exercise: Exercise) => void;
  onClose: () => void;
  /** 开启多选模式（新建/编辑训练计划模板时一次勾选多个动作） */
  multiSelect?: boolean;
  /** 当前计划中已存在的动作 ID（展示「已在计划中」提示防误重复添加） */
  existingExerciseIds?: number[];
  /** 多选确认回调，按勾选顺序返回动作列表 */
  onConfirmMultiple?: (selected: Exercise[]) => void;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  exercises,
  onSelect,
  onClose,
  multiSelect = false,
  existingExerciseIds = [],
  onConfirmMultiple
}) => {
  const [group, setGroup] = useState<MuscleGroup>('ALL');
  const [fineMuscle, setFineMuscle] = useState<MuscleId | null>(null);
  const [includeSecondary, setIncludeSecondary] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const existingSet = useMemo(() => new Set(existingExerciseIds), [existingExerciseIds]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const exerciseMap = useMemo(
    () => new Map(exercises.map((ex) => [ex.id, ex])),
    [exercises]
  );

  const filtered = useMemo(() => {
    const hasQuery = Boolean(keyword.trim());
    const matched: Array<{ ex: Exercise; rank: number }> = [];

    for (const ex of exercises) {
      let rank = 0;
      if (fineMuscle) {
        const hit = matchesSubMuscleFilter(
          ex.primaryMuscles,
          ex.secondaryMuscles,
          fineMuscle,
          !includeSecondary
        );
        if (!hit) continue;
        rank = hit === 'PRIMARY' ? 0 : 1;
      } else if (group !== 'ALL' && ex.muscleGroup !== group) {
        continue;
      }

      if (hasQuery) {
        const blob = buildExerciseSearchBlob({
          name: ex.name,
          nameEn: ex.nameEn,
          muscleGroup: ex.muscleGroup,
          equipment: ex.equipment,
          primaryMuscles: ex.primaryMuscles,
          secondaryMuscles: ex.secondaryMuscles,
          notes: ex.notes
        });
        if (!matchesSearchBlob(blob, keyword)) continue;
      }

      matched.push({ ex, rank });
    }

    if (fineMuscle) {
      matched.sort((a, b) => a.rank - b.rank);
    }

    return matched.map((m) => m.ex);
  }, [exercises, group, fineMuscle, includeSecondary, keyword]);

  const handleRowClick = (ex: Exercise) => {
    if (multiSelect) {
      haptics.light();
      setSelectedIds((prev) =>
        prev.includes(ex.id) ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]
      );
      return;
    }
    haptics.medium();
    onSelect?.(ex);
  };

  const handleConfirmMulti = () => {
    if (selectedIds.length === 0) return;
    const picked: Exercise[] = [];
    for (const id of selectedIds) {
      const ex = exerciseMap.get(id);
      if (ex) picked.push(ex);
    }
    haptics.success();
    onConfirmMultiple?.(picked);
    onClose();
  };

  return (
    <>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            haptics.light();
            onClose();
          }
        }}
        className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[2px] dark:bg-black/75 sm:items-center sm:p-4"
      >
        <div className="animate-slide-up flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#131822] sm:rounded-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {multiSelect ? '选择训练动作（可多选）' : '选择训练动作'}
            </h3>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onClose();
              }}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-2.5 border-b border-slate-100 p-4 dark:border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜中文 / 英文 / 部位"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white dark:placeholder-slate-500"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword('')}
                  className="absolute right-2.5 top-2 rounded-full p-1 text-slate-400 hover:text-slate-600"
                  aria-label="清空搜索"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <FineMuscleFilterBar
              group={group}
              fineMuscle={fineMuscle}
              includeSecondary={includeSecondary}
              compact
              onGroupChange={setGroup}
              onFineMuscleChange={setFineMuscle}
              onIncludeSecondaryChange={setIncludeSecondary}
            />
          </div>

          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-4 dark:divide-slate-800/70">
            {filtered.map((ex) => {
              const primaryExpanded = expandMuscleIds(ex.primaryMuscles);
              const primaryLabel = primaryExpanded.length
                ? primaryExpanded.map((m) => ANATOMY_MUSCLE_LABELS[m]).slice(0, 2).join(' · ')
                : MUSCLE_GROUP_LABELS[ex.muscleGroup];
              const isSelected = multiSelect && selectedSet.has(ex.id);
              const alreadyInRoutine = multiSelect && existingSet.has(ex.id);

              return (
                <div
                  key={ex.id}
                  onClick={() => handleRowClick(ex)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2.5 py-3 text-left transition ${
                    isSelected
                      ? '-mx-2 rounded-xl bg-blue-50/80 px-2 dark:bg-blue-500/15'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <ExerciseMediaThumb
                      imageUrl={ex.imageUrl}
                      gifUrl={ex.gifUrl}
                      name={ex.name}
                      size="sm"
                      showGifBadge
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          {ex.name}
                        </span>
                        {alreadyInRoutine && (
                          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            已在计划中
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        <span className="text-blue-600 dark:text-blue-400">{primaryLabel}</span> ·{' '}
                        {getEquipmentZhLabel(ex.equipment)}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        haptics.light();
                        setPreviewExercise(ex);
                      }}
                      title="查看动作图解与肌群图"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-500/15 dark:hover:text-blue-300"
                    >
                      <Info className="h-4 w-4" />
                    </button>
                    {multiSelect ? (
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full border transition ${
                          isSelected
                            ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                            : 'border-slate-300 bg-white text-slate-400 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    ) : (
                      <Plus className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="py-10 text-center text-sm text-slate-400 dark:text-slate-500">
                未找到匹配的动作
              </div>
            )}
          </div>

          {multiSelect && (
            <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-[#0B0E14]/90">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setSelectedIds([]);
                  }}
                  className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  清空
                </button>
              )}
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleConfirmMulti}
                className="flex-1 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-45"
              >
                {selectedIds.length > 0
                  ? `确认添加（已选 ${selectedIds.length} 项）`
                  : '请勾选要添加的动作'}
              </button>
            </div>
          )}
        </div>
      </div>

      {previewExercise && (
        <ExerciseDetailModal
          exercise={previewExercise}
          onClose={() => setPreviewExercise(null)}
        />
      )}
    </>
  );
};
