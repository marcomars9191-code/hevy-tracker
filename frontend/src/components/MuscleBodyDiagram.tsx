import React from 'react';
import { ANATOMY_MUSCLE_LABELS, MuscleId } from '../types/workout';
import { useTheme } from '../context/ThemeContext';

interface MuscleBodyDiagramProps {
  primaryMuscles?: MuscleId[];
  secondaryMuscles?: MuscleId[];
  compact?: boolean;
  className?: string;
}

/**
 * 双视图纯 SVG 人体肌群解剖图（正面 + 背面）
 * - 100% 离线可用，零外链依赖
 * - 玫瑰红高亮主练肌群，琥珀黄高亮辅助/协同肌群
 * - 自动适配浅色与深色模式
 */
export const MuscleBodyDiagram: React.FC<MuscleBodyDiagramProps> = ({
  primaryMuscles = [],
  secondaryMuscles = [],
  compact = false,
  className = ''
}) => {
  const { isDark } = useTheme();
  const primarySet = new Set<MuscleId>(primaryMuscles);
  const secondarySet = new Set<MuscleId>(secondaryMuscles.filter((m) => !primarySet.has(m)));

  const baseFill = isDark ? '#273244' : '#CBD5E1';
  const neutralFill = isDark ? '#1E2736' : '#E2E8F0';
  const strokeColor = isDark ? '#0F1520' : '#FFFFFF';
  const primaryFill = isDark ? '#F43F5E' : '#E11D48';
  const secondaryFill = isDark ? '#F59E0B' : '#F59E0B';

  const muscleColor = (id: MuscleId) => {
    if (primarySet.has(id)) return primaryFill;
    if (secondarySet.has(id)) return secondaryFill;
    return baseFill;
  };

  const muscleOpacity = (id: MuscleId) => {
    if (primarySet.has(id)) return 0.96;
    if (secondarySet.has(id)) return 0.88;
    return 1;
  };

  const svgWidth = compact ? 116 : 148;
  const svgHeight = compact ? 220 : 280;

  return (
    <div className={className}>
      {/* 图例 */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold">
        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-600 dark:bg-rose-500" />
          主练肌群
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          辅助/协同肌群
        </span>
      </div>

      {/* 正面 + 背面 双视图 */}
      <div className="flex items-center justify-around gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-2 py-4 dark:border-slate-800 dark:bg-[#0B0E14]/70">
        {/* 正面 */}
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 180 340"
            width={svgWidth}
            height={svgHeight}
            role="img"
            aria-label="正面训练肌群人体图"
            className="select-none"
          >
            {/* 头部与颈部 */}
            <ellipse cx="90" cy="27" rx="15" ry="19" fill={neutralFill} stroke={strokeColor} strokeWidth="1.5" />
            <path d="M81 44 L81 57 Q90 60 99 57 L99 44 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1.2" />

            {/* 斜方肌（正面） */}
            <path
              d="M64 62 Q76 53 82 54 L82 64 L61 68 Z"
              fill={muscleColor('traps')}
              fillOpacity={muscleOpacity('traps')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M116 62 Q104 53 98 54 L98 64 L119 68 Z"
              fill={muscleColor('traps')}
              fillOpacity={muscleOpacity('traps')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 三角肌前/中束 */}
            <path
              d="M61 65 Q48 67 45 81 Q44 92 50 97 L58 92 Q61 81 63 70 Z"
              fill={muscleColor('shoulders')}
              fillOpacity={muscleOpacity('shoulders')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M119 65 Q132 67 135 81 Q136 92 130 97 L122 92 Q119 81 117 70 Z"
              fill={muscleColor('shoulders')}
              fillOpacity={muscleOpacity('shoulders')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 胸大肌 */}
            <path
              d="M63 68 Q75 64 88 67 L88 94 Q75 98 62 92 Q59 81 63 68 Z"
              fill={muscleColor('chest')}
              fillOpacity={muscleOpacity('chest')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />
            <path
              d="M117 68 Q105 64 92 67 L92 94 Q105 98 118 92 Q121 81 117 68 Z"
              fill={muscleColor('chest')}
              fillOpacity={muscleOpacity('chest')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />

            {/* 肱二头肌 */}
            <path
              d="M46 98 Q41 114 43 128 L52 130 Q57 116 57 98 L51 96 Z"
              fill={muscleColor('biceps')}
              fillOpacity={muscleOpacity('biceps')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M134 98 Q139 114 137 128 L128 130 Q123 116 123 98 L129 96 Z"
              fill={muscleColor('biceps')}
              fillOpacity={muscleOpacity('biceps')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 前臂 */}
            <path
              d="M42 131 Q37 151 35 170 L42 172 Q48 153 52 133 Z"
              fill={muscleColor('forearms')}
              fillOpacity={muscleOpacity('forearms')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M138 131 Q143 151 145 170 L138 172 Q132 153 128 133 Z"
              fill={muscleColor('forearms')}
              fillOpacity={muscleOpacity('forearms')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />

            {/* 双手 */}
            <path d="M34 173 Q30 184 34 192 Q39 191 41 182 L42 174 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            <path d="M146 173 Q150 184 146 192 Q141 191 139 182 L138 174 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />

            {/* 腹直肌（分块视觉） */}
            <path
              d="M79 98 L88 98 L88 112 L78 112 Z"
              fill={muscleColor('abs')}
              fillOpacity={muscleOpacity('abs')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M92 98 L101 98 L102 112 L92 112 Z"
              fill={muscleColor('abs')}
              fillOpacity={muscleOpacity('abs')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M78 115 L88 115 L88 129 L78 129 Z"
              fill={muscleColor('abs')}
              fillOpacity={muscleOpacity('abs')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M92 115 L102 115 L102 129 L92 129 Z"
              fill={muscleColor('abs')}
              fillOpacity={muscleOpacity('abs')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M78 132 L88 132 L88 148 Q83 151 79 147 Z"
              fill={muscleColor('abs')}
              fillOpacity={muscleOpacity('abs')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M92 132 L102 132 L101 147 Q97 151 92 148 Z"
              fill={muscleColor('abs')}
              fillOpacity={muscleOpacity('abs')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M80 151 L88 152 L88 166 Q83 163 80 151 Z"
              fill={muscleColor('abs')}
              fillOpacity={muscleOpacity('abs')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M100 151 L92 152 L92 166 Q97 163 100 151 Z"
              fill={muscleColor('abs')}
              fillOpacity={muscleOpacity('abs')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />

            {/* 腹斜肌 */}
            <path
              d="M62 96 Q70 97 75 99 L75 147 Q67 148 63 139 Q61 118 62 96 Z"
              fill={muscleColor('obliques')}
              fillOpacity={muscleOpacity('obliques')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M118 96 Q110 97 105 99 L105 147 Q113 148 117 139 Q119 118 118 96 Z"
              fill={muscleColor('obliques')}
              fillOpacity={muscleOpacity('obliques')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />

            {/* 骨盆基底 */}
            <path
              d="M63 144 Q74 166 90 173 Q106 166 117 144 L117 152 Q105 170 90 178 Q75 170 63 152 Z"
              fill={neutralFill}
              stroke={strokeColor}
              strokeWidth="1"
            />

            {/* 大腿内收肌 */}
            <path
              d="M88 180 L84 226 L77 224 Q79 196 81 174 Z"
              fill={muscleColor('adductors')}
              fillOpacity={muscleOpacity('adductors')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M92 180 L96 226 L103 224 Q101 196 99 174 Z"
              fill={muscleColor('adductors')}
              fillOpacity={muscleOpacity('adductors')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />

            {/* 股四头肌 */}
            <path
              d="M61 155 Q56 184 58 219 Q63 231 74 233 Q78 211 79 175 Q70 167 61 155 Z"
              fill={muscleColor('quads')}
              fillOpacity={muscleOpacity('quads')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />
            <path
              d="M119 155 Q124 184 122 219 Q117 231 106 233 Q102 211 101 175 Q110 167 119 155 Z"
              fill={muscleColor('quads')}
              fillOpacity={muscleOpacity('quads')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />

            {/* 膝盖 */}
            <ellipse cx="68" cy="240" rx="8.5" ry="6.5" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            <ellipse cx="112" cy="240" rx="8.5" ry="6.5" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />

            {/* 小腿 */}
            <path
              d="M59 250 Q55 271 61 297 L66 307 L72 307 Q77 278 75 250 Z"
              fill={muscleColor('calves')}
              fillOpacity={muscleOpacity('calves')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M121 250 Q125 271 119 297 L114 307 L108 307 Q103 278 105 250 Z"
              fill={muscleColor('calves')}
              fillOpacity={muscleOpacity('calves')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 双脚 */}
            <path d="M59 310 Q56 323 64 326 L73 324 L72 310 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            <path d="M121 310 Q124 323 116 326 L107 324 L108 310 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
          </svg>
          <span className="mt-1 text-[11px] font-bold tracking-wider text-slate-400">正面</span>
        </div>

        {/* 背面 */}
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 180 340"
            width={svgWidth}
            height={svgHeight}
            role="img"
            aria-label="背面训练肌群人体图"
            className="select-none"
          >
            {/* 头部与颈部 */}
            <ellipse cx="90" cy="27" rx="15" ry="19" fill={neutralFill} stroke={strokeColor} strokeWidth="1.5" />
            <path d="M81 44 L81 56 Q90 58 99 56 L99 44 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1.2" />

            {/* 斜方肌（菱形背面） */}
            <path
              d="M82 54 Q90 52 98 54 L112 67 Q100 84 90 100 Q80 84 68 67 Z"
              fill={muscleColor('traps')}
              fillOpacity={muscleOpacity('traps')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 三角肌后束 */}
            <path
              d="M62 65 Q48 68 45 81 Q44 92 50 97 L59 91 Q62 79 66 70 Z"
              fill={muscleColor('rear_delts')}
              fillOpacity={muscleOpacity('rear_delts')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M118 65 Q132 68 135 81 Q136 92 130 97 L121 91 Q118 79 114 70 Z"
              fill={muscleColor('rear_delts')}
              fillOpacity={muscleOpacity('rear_delts')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 中上背 / 菱形肌 / 冈下肌 */}
            <path
              d="M67 71 Q77 83 88 99 L88 118 Q74 114 64 98 Q62 84 67 71 Z"
              fill={muscleColor('upper_back')}
              fillOpacity={muscleOpacity('upper_back')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M113 71 Q103 83 92 99 L92 118 Q106 114 116 98 Q118 84 113 71 Z"
              fill={muscleColor('upper_back')}
              fillOpacity={muscleOpacity('upper_back')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 背阔肌 */}
            <path
              d="M61 97 Q70 112 86 121 L84 147 Q72 146 64 137 Q58 117 61 97 Z"
              fill={muscleColor('lats')}
              fillOpacity={muscleOpacity('lats')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />
            <path
              d="M119 97 Q110 112 94 121 L96 147 Q108 146 116 137 Q122 117 119 97 Z"
              fill={muscleColor('lats')}
              fillOpacity={muscleOpacity('lats')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />

            {/* 下背 / 竖脊肌 */}
            <path
              d="M81 122 L88 122 L88 152 Q80 151 77 146 Z"
              fill={muscleColor('lower_back')}
              fillOpacity={muscleOpacity('lower_back')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M92 122 L99 122 L103 146 Q100 151 92 152 Z"
              fill={muscleColor('lower_back')}
              fillOpacity={muscleOpacity('lower_back')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />

            {/* 肱三头肌 */}
            <path
              d="M46 98 Q41 114 43 130 L52 131 Q58 116 58 98 L51 96 Z"
              fill={muscleColor('triceps')}
              fillOpacity={muscleOpacity('triceps')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M134 98 Q139 114 137 130 L128 131 Q122 116 122 98 L129 96 Z"
              fill={muscleColor('triceps')}
              fillOpacity={muscleOpacity('triceps')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 前臂 */}
            <path
              d="M42 131 Q37 151 35 170 L42 172 Q48 153 52 133 Z"
              fill={muscleColor('forearms')}
              fillOpacity={muscleOpacity('forearms')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M138 131 Q143 151 145 170 L138 172 Q132 153 128 133 Z"
              fill={muscleColor('forearms')}
              fillOpacity={muscleOpacity('forearms')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />

            {/* 双手 */}
            <path d="M34 173 Q30 184 34 192 Q39 191 41 182 L42 174 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            <path d="M146 173 Q150 184 146 192 Q141 191 139 182 L138 174 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />

            {/* 臀大肌 */}
            <path
              d="M62 149 Q73 153 88 154 L88 182 Q71 186 61 176 Q57 161 62 149 Z"
              fill={muscleColor('glutes')}
              fillOpacity={muscleOpacity('glutes')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />
            <path
              d="M118 149 Q107 153 92 154 L92 182 Q109 186 119 176 Q123 161 118 149 Z"
              fill={muscleColor('glutes')}
              fillOpacity={muscleOpacity('glutes')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />

            {/* 腘绳肌 */}
            <path
              d="M60 182 Q72 189 86 186 Q85 213 78 235 Q64 236 59 224 Q55 203 60 182 Z"
              fill={muscleColor('hamstrings')}
              fillOpacity={muscleOpacity('hamstrings')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />
            <path
              d="M120 182 Q108 189 94 186 Q95 213 102 235 Q116 236 121 224 Q125 203 120 182 Z"
              fill={muscleColor('hamstrings')}
              fillOpacity={muscleOpacity('hamstrings')}
              stroke={strokeColor}
              strokeWidth="1.4"
            />

            {/* 小腿腓肠肌 */}
            <path
              d="M59 248 Q54 270 61 298 L66 308 L72 308 Q79 278 75 248 Z"
              fill={muscleColor('calves')}
              fillOpacity={muscleOpacity('calves')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M121 248 Q126 270 119 298 L114 308 L108 308 Q101 278 105 248 Z"
              fill={muscleColor('calves')}
              fillOpacity={muscleOpacity('calves')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 双脚 */}
            <path d="M59 310 Q56 323 64 326 L73 324 L72 310 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            <path d="M121 310 Q124 323 116 326 L107 324 L108 310 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
          </svg>
          <span className="mt-1 text-[11px] font-bold tracking-wider text-slate-400">背面</span>
        </div>
      </div>

      {/* 肌群标签 */}
      {(primaryMuscles.length > 0 || secondarySet.size > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {primaryMuscles.map((id) => (
            <span
              key={`p-${id}`}
              className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-600 dark:bg-rose-400" />
              {ANATOMY_MUSCLE_LABELS[id]}
            </span>
          ))}
          {Array.from(secondarySet).map((id) => (
            <span
              key={`s-${id}`}
              className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {ANATOMY_MUSCLE_LABELS[id]}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
