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
  Exercise,
  MUSCLE_GROUP_LABELS,
  MuscleGroup
} from '../types/workout';
import { workoutApi } from '../api/client';
import { haptics } from '../utils/haptics';
import { ExerciseMediaThumb } from '../components/ExerciseMediaThumb';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { DatasetImportModal } from '../components/DatasetImportModal';

interface ExercisesPageProps {
  exercises: Exercise[];
  onRefresh: () => void | Promise<void>;
}

const GROUPS: MuscleGroup[] = ['ALL', 'CHEST', 'BACK', 'SHOULDERS', 'LEGS', 'ARMS', 'CORE'];

export const ExercisesPage: React.FC<ExercisesPageProps> = ({ exercises, onRefresh }) => {
  const [group, setGroup] = useState<MuscleGroup>('ALL');
  const [keyword, setKeyword] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [showDatasetModal, setShowDatasetModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState<Exclude<MuscleGroup, 'ALL'>>('BACK');
  const [newEquip, setNewEquip] = useState('DUMBBELL');
  const [newNotes, setNewNotes] = useState('');
  const [newInstructions, setNewInstructions] = useState('');
  const [newTips, setNewTips] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    return exercises.filter((ex) => {
      const matchG = group === 'ALL' || ex.muscleGroup === group;
      const q = keyword.trim().toLowerCase();
      const matchK =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        (ex.notes || '').toLowerCase().includes(q);
      return matchG && matchK;
    });
  }, [exercises, group, keyword]);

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
            已配图 {withMediaCount} 个 · 点击任意动作查看图解、肌群图与要领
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
              onChange={(e) => setNewGroup(e.target.value as Exclude<MuscleGroup, 'ALL'>)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
            >
              {GROUPS.filter((g) => g !== 'ALL').map((g) => (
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
          placeholder="搜索动作名称、器械或备注..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#131822] dark:text-white dark:placeholder-slate-500"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => {
              haptics.light();
              setGroup(g);
            }}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
              group === g
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#131822] dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {MUSCLE_GROUP_LABELS[g]}
          </button>
        ))}
      </div>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800/80 dark:border-slate-800 dark:bg-[#131822]">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-400 dark:text-slate-500">
            没有匹配的动作
          </div>
        ) : (
          filtered.map((ex) => {
            const primaryLabel = ex.primaryMuscles?.length
              ? ex.primaryMuscles.map((m) => ANATOMY_MUSCLE_LABELS[m]).slice(0, 2).join(' · ')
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
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-rose-600 dark:text-rose-400">
                      {primaryLabel}
                    </span>
                    <span>·</span>
                    <span>{ex.equipment}</span>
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
