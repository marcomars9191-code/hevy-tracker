import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  ChevronRight,
  Database,
  BookOpen,
  X
} from 'lucide-react';
import {
  ANATOMY_MUSCLE_LABELS,
  ConcreteMuscleGroup,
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
import { workoutApi } from '../api/client';
import { haptics } from '../utils/haptics';
import { ExerciseMediaThumb } from '../components/ExerciseMediaThumb';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { DatasetImportModal } from '../components/DatasetImportModal';
import { FineMuscleFilterBar } from '../components/FineMuscleFilterBar';

interface ExercisesPageProps {
  exercises: Exercise[];
  onRefresh: () => void | Promise<void>;
}

const CONCRETE_GROUPS: ConcreteMuscleGroup[] = [
  'CHEST',
  'BACK',
  'SHOULDERS',
  'LEGS',
  'ARMS',
  'CORE'
];

export const ExercisesPage: React.FC<ExercisesPageProps> = ({ exercises, onRefresh }) => {
  const [group, setGroup] = useState<MuscleGroup>('ALL');
  const [fineMuscle, setFineMuscle] = useState<MuscleId | null>(null);
  const [includeSecondary, setIncludeSecondary] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [showDatasetModal, setShowDatasetModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState<ConcreteMuscleGroup>('BACK');
  const [newEquip, setNewEquip] = useState('DUMBBELL');
  const [newNotes, setNewNotes] = useState('');
  const [newInstructions, setNewInstructions] = useState('');
  const [newTips, setNewTips] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

  const withMediaCount = useMemo(
    () => exercises.filter((e) => Boolean(e.gifUrl || e.imageUrl)).length,
    [exercises]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      haptics.warning();
      return;
    }
    setSubmitting(true);
    try {
      await workoutApi.createExercise({
        name: newName.trim(),
        muscleGroup: newGroup,
        equipment: newEquip,
        notes: newNotes.trim() || undefined,
        instructions: newInstructions
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        tips: newTips
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
      });
      haptics.success();
      setNewName('');
      setNewNotes('');
      setNewInstructions('');
      setNewTips('');
      setShowAdd(false);
      await onRefresh();
    } catch {
      haptics.warning();
      alert('动作创建失败（可能名称已存在）');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-tab-enter mx-auto max-w-2xl space-y-4 p-4 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            动作库 ({exercises.length})
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            已配图 {withMediaCount} 个 · 细分肌群筛选，点击查看图解与要领
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              setShowDatasetModal(true);
            }}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
          >
            <Database className="h-3.5 w-3.5" />
            在线图库
          </button>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              setShowAdd((v) => !v);
            }}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
          >
            {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showAdd ? '收起' : '自定义动作'}
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="animate-modal-pop space-y-3 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm dark:border-blue-500/40 dark:bg-[#131822]"
        >
          <div className="text-sm font-semibold text-slate-900 dark:text-white">新增自定义动作</div>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="动作名称（如：靠墙天使 / 胸椎伸展）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value as ConcreteMuscleGroup)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
            >
              {CONCRETE_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {MUSCLE_GROUP_LABELS[g]}
                </option>
              ))}
            </select>
            <select
              value={newEquip}
              onChange={(e) => setNewEquip(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
            >
              <option value="BARBELL">杠铃 (BARBELL)</option>
              <option value="DUMBBELL">哑铃 (DUMBBELL)</option>
              <option value="CABLE">绳索 (CABLE)</option>
              <option value="MACHINE">固定器械 (MACHINE)</option>
              <option value="BODYWEIGHT">自重 (BODYWEIGHT)</option>
            </select>
          </div>
          <input
            type="text"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="动作要点提示（可选）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <textarea
            rows={2}
            value={newInstructions}
            onChange={(e) => setNewInstructions(e.target.value)}
            placeholder="分步训练方法（选填，每行一条步骤）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <textarea
            rows={2}
            value={newTips}
            onChange={(e) => setNewTips(e.target.value)}
            placeholder="注意事项与常见错误（选填，每行一条）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? '保存中...' : '保存动作'}
          </button>
        </form>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索中文/英文/细化肌群（如 上斜方肌、三角肌后束、卧推）..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#131822] dark:text-white dark:placeholder-slate-500"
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
        onGroupChange={setGroup}
        onFineMuscleChange={setFineMuscle}
        onIncludeSecondaryChange={setIncludeSecondary}
      />

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800/80 dark:border-slate-800 dark:bg-[#131822]">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-400 dark:text-slate-500">
            没有匹配的动作
          </div>
        ) : (
          filtered.map((ex) => {
            const primaryExpanded = expandMuscleIds(ex.primaryMuscles);
            const primaryLabel = primaryExpanded.length
              ? primaryExpanded.map((m) => ANATOMY_MUSCLE_LABELS[m]).slice(0, 2).join(' · ')
              : MUSCLE_GROUP_LABELS[ex.muscleGroup];
            const hasGuide = Boolean(
              (ex.instructions && ex.instructions.length > 0) ||
              (ex.tips && ex.tips.length > 0)
            );
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  haptics.light();
                  setSelectedExercise(ex);
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <ExerciseMediaThumb
                  imageUrl={ex.imageUrl}
                  gifUrl={ex.gifUrl}
                  name={ex.name}
                  size="md"
                  showGifBadge
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <span className="truncate">{ex.name}</span>
                    {ex.isCustom && (
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-0">
                        自定义
                      </span>
                    )}
                  </div>
                  {ex.nameEn && ex.nameEn !== ex.name && (
                    <div className="truncate text-[10px] capitalize text-slate-400">
                      {ex.nameEn}
                    </div>
                  )}
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-rose-600 dark:text-rose-400">
                      {primaryLabel}
                    </span>
                    <span>·</span>
                    <span>{getEquipmentZhLabel(ex.equipment)}</span>
                    {hasGuide && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400">
                          <BookOpen className="h-3 w-3" />
                          含教程
                        </span>
                      </>
                    )}
                  </div>
                  {ex.notes && (
                    <div className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                      {ex.notes}
                    </div>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
              </button>
            );
          })
        )}
      </div>

      {selectedExercise && (
        <ExerciseDetailModal
          exercise={selectedExercise}
          onClose={() => setSelectedExercise(null)}
          onUpdated={async (updated) => {
            setSelectedExercise(updated);
            await onRefresh();
          }}
          onOpenDatasetSync={() => {
            setSelectedExercise(null);
            setShowDatasetModal(true);
          }}
        />
      )}

      {showDatasetModal && (
        <DatasetImportModal
          existingExercises={exercises}
          onClose={() => setShowDatasetModal(false)}
          onChanged={onRefresh}
        />
      )}
    </div>
  );
};
