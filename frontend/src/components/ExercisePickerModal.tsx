import React, { useState } from 'react';
import { X, Search, Dumbbell } from 'lucide-react';
import { Exercise, MUSCLE_GROUP_LABELS, MuscleGroup } from '../types/workout';
import { haptics } from '../utils/haptics';

interface ExercisePickerModalProps {
  exercises: Exercise[];
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  exercises,
  onSelect,
  onClose
}) => {
  const [group, setGroup] = useState<MuscleGroup>('ALL');
  const [keyword, setKeyword] = useState('');

  const filtered = exercises.filter((ex) => {
    const matchGroup = group === 'ALL' || ex.muscleGroup === group;
    const matchKey = !keyword.trim() || ex.name.toLowerCase().includes(keyword.trim().toLowerCase());
    return matchGroup && matchKey;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="animate-slide-up flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-2xl border border-slate-800 bg-[#131822] shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <h3 className="text-base font-semibold text-white">选择训练动作</h3>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onClose();
            }}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-800 p-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索动作名称（如：卧推、划船、深蹲）..."
              className="w-full rounded-xl border border-slate-700 bg-[#0B0E14] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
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
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                  group === g
                    ? 'bg-blue-600 text-white shadow'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {MUSCLE_GROUP_LABELS[g]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-800/70 overflow-y-auto px-4">
          {filtered.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => {
                haptics.medium();
                onSelect(ex);
              }}
              className="flex w-full items-center justify-between py-3 text-left transition hover:bg-slate-800/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                  <Dumbbell className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-white">{ex.name}</div>
                  <div className="text-xs text-slate-400">
                    {MUSCLE_GROUP_LABELS[ex.muscleGroup]} · {ex.equipment}
                  </div>
                </div>
              </div>
              <span className="text-xs font-medium text-blue-400">+ 添加</span>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-500">未找到匹配的动作</div>
          )}
        </div>
      </div>
    </div>
  );
};
