import React, { useState } from 'react';
import { Search, Plus, Dumbbell } from 'lucide-react';
import { Exercise, MUSCLE_GROUP_LABELS, MuscleGroup } from '../types/workout';
import { workoutApi } from '../api/client';
import { haptics } from '../utils/haptics';

interface ExercisesPageProps {
  exercises: Exercise[];
  onRefresh: () => void;
}

export const ExercisesPage: React.FC<ExercisesPageProps> = ({ exercises, onRefresh }) => {
  const [group, setGroup] = useState<MuscleGroup>('ALL');
  const [keyword, setKeyword] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState<Exclude<MuscleGroup, 'ALL'>>('BACK');
  const [newEquip, setNewEquip] = useState('DUMBBELL');
  const [newNotes, setNewNotes] = useState('');

  const filtered = exercises.filter((ex) => {
    const matchG = group === 'ALL' || ex.muscleGroup === group;
    const matchK = !keyword.trim() || ex.name.toLowerCase().includes(keyword.trim().toLowerCase());
    return matchG && matchK;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      haptics.warning();
      return;
    }
    try {
      await workoutApi.createExercise({
        name: newName.trim(),
        muscleGroup: newGroup,
        equipment: newEquip,
        notes: newNotes.trim() || undefined
      });
      haptics.success();
      setNewName('');
      setNewNotes('');
      setShowAdd(false);
      onRefresh();
    } catch {
      haptics.warning();
      alert('动作创建失败（可能名称已存在）');
    }
  };

  return (
    <div className="animate-tab-enter mx-auto max-w-2xl space-y-4 p-4 pb-24">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            动作库 ({exercises.length})
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            按肌群与器械检索，或添加你的专属康复/孤立动作
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            haptics.light();
            setShowAdd((v) => !v);
          }}
          className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> 自定义动作
        </button>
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
              {(['CHEST', 'BACK', 'SHOULDERS', 'LEGS', 'ARMS', 'CORE'] as const).map((g) => (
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
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            保存动作
          </button>
        </form>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索动作..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#131822] dark:text-white dark:placeholder-slate-500"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]).map((g) => (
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

      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm dark:divide-slate-800/80 dark:border-slate-800 dark:bg-[#131822]">
        {filtered.map((ex) => (
          <div key={ex.id} className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-slate-800 dark:text-blue-400">
                <Dumbbell className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {ex.name}
                  {ex.isCustom && (
                    <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-0">
                      自定义
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {MUSCLE_GROUP_LABELS[ex.muscleGroup]} · {ex.equipment}
                </div>
                {ex.notes && (
                  <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                    {ex.notes}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
