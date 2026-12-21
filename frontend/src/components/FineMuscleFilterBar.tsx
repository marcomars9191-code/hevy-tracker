import React from 'react';
import {
  ANATOMY_MUSCLE_LABELS,
  FineMuscleId,
  MUSCLE_GROUP_SHORT_LABELS,
  MUSCLE_SUBGROUPS,
  MuscleGroup,
  QUICK_FINE_MUSCLE_IDS
} from '../types/workout';
import { haptics } from '../utils/haptics';

interface FineMuscleFilterBarProps {
  group: MuscleGroup;
  fineMuscle: FineMuscleId | null;
  includeSecondary: boolean;
  onGroupChange: (g: MuscleGroup) => void;
  onFineMuscleChange: (m: FineMuscleId | null) => void;
  onIncludeSecondaryChange: (v: boolean) => void;
  compact?: boolean;
}

const GROUPS: MuscleGroup[] = ['ALL', 'CHEST', 'BACK', 'SHOULDERS', 'LEGS', 'ARMS', 'CORE'];

/**
 * 二级联动精细肌群筛选栏：
 * - 第一行：6 大肌群 + 「全部」（紧凑短词，手机端一屏尽览）
 * - 第二行：25 个细分部位（如三角肌前/中/后束、上斜方肌、中下斜方肌、菱形肌、上/中/下胸、臀中肌等）
 * - 右侧小开关：切换是否同时匹配「辅助/协同」肌群
 */
export const FineMuscleFilterBar: React.FC<FineMuscleFilterBarProps> = ({
  group,
  fineMuscle,
  includeSecondary,
  onGroupChange,
  onFineMuscleChange,
  onIncludeSecondaryChange,
  compact = false
}) => {
  const subList: FineMuscleId[] =
    group === 'ALL' ? QUICK_FINE_MUSCLE_IDS : MUSCLE_SUBGROUPS[group];

  const padClass = compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-xs';

  return (
    <div className="space-y-2">
      {/* 一级：大肌群 */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => {
              haptics.light();
              onGroupChange(g);
              // 切换大类时，如果已选细化肌群不属于新大类，则自动重置细分选中项
              if (fineMuscle && g !== 'ALL' && !MUSCLE_SUBGROUPS[g].includes(fineMuscle)) {
                onFineMuscleChange(null);
              }
            }}
            className={`shrink-0 whitespace-nowrap rounded-full font-semibold transition ${padClass} ${
              group === g
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {MUSCLE_GROUP_SHORT_LABELS[g]}
          </button>
        ))}
      </div>

      {/* 二级：细化肌群 + 含协同开关 */}
      <div className="flex items-center gap-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onFineMuscleChange(null);
            }}
            className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
              fineMuscle === null
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {group === 'ALL' ? '全部部位' : `全部${MUSCLE_GROUP_SHORT_LABELS[group]}`}
          </button>

          {subList.map((m) => {
            const active = fineMuscle === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  haptics.light();
                  onFineMuscleChange(active ? null : m);
                }}
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                  active
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-rose-50/80 text-rose-700 ring-1 ring-rose-200/70 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25 dark:hover:bg-rose-500/20'
                }`}
              >
                {ANATOMY_MUSCLE_LABELS[m]}
              </button>
            );
          })}
        </div>

        {fineMuscle && (
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onIncludeSecondaryChange(!includeSecondary);
            }}
            title="开启后将同时显示把该肌群作为协同/辅助部位的动作"
            className={`shrink-0 whitespace-nowrap rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
              includeSecondary
                ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {includeSecondary ? '含协同 ✓' : '仅主练'}
          </button>
        )}
      </div>
    </div>
  );
};
