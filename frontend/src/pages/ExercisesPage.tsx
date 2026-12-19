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
import { api } from '../api/client';
import { hapticLight, hapticSuccess } from '../utils/haptics';
import { ExerciseMediaThumb } from '../components/ExerciseMediaThumb';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { DatasetImportModal } from '../components/DatasetImportModal';

interface ExercisesPageProps {
  exercises: Exercise[];
  onRefresh: () => Promise<void>;
}

const GROUPS: MuscleGroup[] = ['ALL', 'CHEST', 'BACK', 'SHOULDERS', 'LEGS', 'ARMS', 'CORE'];

export const ExercisesPage: React.FC<ExercisesPageProps> = ({ exercises, onRefresh }) => {
  const [group, setGroup] = useState<MuscleGroup>('ALL');
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [showDatasetModal, setShowDatasetModal] = useState(false);

  // 自定义动作表单状态
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<Exclude<MuscleGroup, 'ALL'>>('CHEST');
  const [equipment, setEquipment] = useState('DUMBBELL');
  const [notes, setNotes] = useState('');
  const [instructionsText, setInstructionsText] = useState('');
  const [tipsText, setTipsText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    return exercises.filter((ex) => {
      if (group !== 'ALL' && ex.muscleGroup !== group) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const matchName = ex.name.toLowerCase().includes(q);
        const matchEquip = ex.equipment.toLowerCase().includes(q);
        const matchNotes = (ex.notes || '').toLowerCase().includes(q);
        if (!matchName && !matchEquip && !matchNotes) return false;
      }
      return true;
    });
  }, [exercises, group, query]);

  const withGifCount = useMemo(
    () => exercises.filter((e) => Boolean(e.gifUrl || e.imageUrl)).length,
    [exercises]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await api.createExercise({
        name: name.trim(),
        muscleGroup,
        equipment,
        notes: notes.trim(),
        instructions: instructionsText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        tips: tipsText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
      });
      setName('');
      setNotes('');
      setInstructionsText('');
      setTipsText('');
      setShowCreate(false);
      await onRefresh();
      hapticSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">动作库</h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            共 {exercises.length} 个动作 · 已配图 {withGifCount} 个 · 点击任意动作查看图解与肌群图
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              hapticLight();
              setShowDatasetModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 transition active:scale-[0.97] dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300"
          >
            <Database className="h-3.5 w-3.5" />
            在线图库
          </button>
          <button
            onClick={() => {
              hapticLight();
              setShowCreate((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition active:scale-[0.97]"
          >
            {showCreate ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showCreate ? '收起' : '自定义'}
          </button>
        </div>
      </div>

      {/* 新增自定义动作 */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="animate-fade-in space-y-3 rounded-2xl border border-brand-100 bg-white p-4 shadow-sm dark:border-brand-500/20 dark:bg-[#131822]"
        >
          <div className="text-sm font-bold text-slate-900 dark:text-slate-100">新增自定义动作</div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="动作名称，如：史密斯机上斜卧推"
            required
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100 dark:focus:bg-[#0B0E14]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={muscleGroup}
              onChange={(e) => setMuscleGroup(e.target.value as Exclude<MuscleGroup, 'ALL'>)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
            >
              {GROUPS.filter((g) => g !== 'ALL').map((g) => (
                <option key={g} value={g}>
                  {MUSCLE_GROUP_LABELS[g]}
                </option>
              ))}
            </select>
            <select
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
            >
              <option value="BARBELL">BARBELL (杠铃)</option>
              <option value="DUMBBELL">DUMBBELL (哑铃)</option>
              <option value="CABLE">CABLE (绳索)</option>
              <option value="MACHINE">MACHINE (器械)</option>
              <option value="BODYWEIGHT">BODYWEIGHT (自重)</option>
            </select>
          </div>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="简短要点（选填）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100 dark:focus:bg-[#0B0E14]"
          />
          <textarea
            rows={2}
            value={instructionsText}
            onChange={(e) => setInstructionsText(e.target.value)}
            placeholder="训练步骤（选填，每行一条）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100 dark:focus:bg-[#0B0E14]"
          />
          <textarea
            rows={2}
            value={tipsText}
            onChange={(e) => setTipsText(e.target.value)}
            placeholder="注意事项（选填，每行一条）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-brand-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100 dark:focus:bg-[#0B0E14]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {submitting ? '保存中...' : '保存动作'}
            </button>
          </div>
        </form>
      )}

      {/* 搜索与肌群筛选 */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索动作名称、器械或备注..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm shadow-sm outline-none focus:border-brand-500 dark:border-slate-800 dark:bg-[#131822] dark:text-slate-100"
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
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                group === g
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-[#131822] dark:text-slate-300 dark:ring-slate-800'
              }`}
            >
              {MUSCLE_GROUP_LABELS[g]}
            </button>
          ))}
        </div>
      </div>

      {/* 动作列表（带示意图缩略图 + 肌群提示 + 点击打开详情） */}
      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-[#131822]">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-400">没有匹配的动作</div>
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
                  hapticLight();
                  setSelectedExercise(ex);
                }}
                className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-slate-50 active:bg-slate-100/80 dark:hover:bg-slate-800/50 dark:active:bg-slate-800"
              >
                <ExerciseMediaThumb
                  imageUrl={ex.imageUrl}
                  gifUrl={ex.gifUrl}
                  name={ex.name}
                  size="md"
                  showGifBadge
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {ex.name}
                    </span>
                    {ex.isCustom && (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                        自定义
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-rose-600 dark:text-rose-400">
                      {primaryLabel}
                    </span>
                    <span>·</span>
                    <span>{ex.equipment}</span>
                    {hasGuide && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 text-brand-600 dark:text-brand-400">
                          <BookOpen className="h-3 w-3" />
                          含教程
                        </span>
                      </>
                    )}
                  </div>
                  {ex.notes && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                      {ex.notes}
                    </p>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
              </button>
            );
          })
        )}
      </div>

      {/* 动作详情弹窗 */}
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

      {/* 在线 1,324 动作图库同步/导入弹窗 */}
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
