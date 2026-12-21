import React from 'react';
import {
  ANATOMY_MUSCLE_LABELS,
  FineMuscleId,
  MuscleId,
  expandLegacyMuscleIds
} from '../types/workout';
import { useTheme } from '../context/ThemeContext';

interface MuscleBodyDiagramProps {
  primaryMuscles?: MuscleId[];
  secondaryMuscles?: MuscleId[];
  compact?: boolean;
  className?: string;
}

/**
 * 双视图纯 SVG 人体肌群解剖图（正面 + 背面 · 25 个细化解剖区域）
 * - 100% 离线可用，零外链依赖
 * - 独立区分上/中/下胸、三角肌前/中/后束、上斜方肌/中下斜方肌/菱形肌、
 *   上/下腹直肌、前锯肌、肱肌、臀中肌等细化肌群
 * - 自动兼容旧版粗粒度 ID（chest / shoulders / traps / upper_back / abs）
 * - 自动适配浅色与深色模式
 */
export const MuscleBodyDiagram: React.FC<MuscleBodyDiagramProps> = ({
  primaryMuscles = [],
  secondaryMuscles = [],
  compact = false,
  className = ''
}) => {
  const { isDark } = useTheme();
  const expandedPrimary = expandLegacyMuscleIds(primaryMuscles);
  const primarySet = new Set<FineMuscleId>(expandedPrimary);
  const expandedSecondary = expandLegacyMuscleIds(secondaryMuscles).filter(
    (m) => !primarySet.has(m)
  );
  const secondarySet = new Set<FineMuscleId>(expandedSecondary);

  const baseFill = isDark ? '#273244' : '#CBD5E1';
  const neutralFill = isDark ? '#1E2736' : '#E2E8F0';
  const strokeColor = isDark ? '#0F1520' : '#FFFFFF';
  const primaryFill = isDark ? '#F43F5E' : '#E11D48';
  const secondaryFill = '#F59E0B';

  const muscleColor = (id: FineMuscleId) => {
    if (primarySet.has(id)) return primaryFill;
    if (secondarySet.has(id)) return secondaryFill;
    return baseFill;
  };

  const muscleOpacity = (id: FineMuscleId) => {
    if (primarySet.has(id)) return 0.97;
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
            aria-label="正面精细训练肌群人体图"
            className="select-none"
          >
            {/* 头部与颈部 */}
            <ellipse cx="90" cy="27" rx="15" ry="19" fill={neutralFill} stroke={strokeColor} strokeWidth="1.5" />
            <path d="M81 44 L81 56 Q90 59 99 56 L99 44 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1.2" />

            {/* 上斜方肌（颈肩斜坡） */}
            <path
              d="M62 62 Q73 50 82 51 L82 61 L59 66 Z"
              fill={muscleColor('upper_traps')}
              fillOpacity={muscleOpacity('upper_traps')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M118 62 Q107 50 98 51 L98 61 L121 66 Z"
              fill={muscleColor('upper_traps')}
              fillOpacity={muscleOpacity('upper_traps')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />

            {/* 三角肌中束（肩外侧帽状） */}
            <path
              d="M54 67 Q45 71 43 82 Q42 92 49 97 L54 92 Q50 82 54 67 Z"
              fill={muscleColor('side_delts')}
              fillOpacity={muscleOpacity('side_delts')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M126 67 Q135 71 137 82 Q138 92 131 97 L126 92 Q130 82 126 67 Z"
              fill={muscleColor('side_delts')}
              fillOpacity={muscleOpacity('side_delts')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 三角肌前束（肩前侧） */}
            <path
              d="M61 66 Q53 69 51 82 Q52 90 57 93 L62 84 Q63 74 63 66 Z"
              fill={muscleColor('front_delts')}
              fillOpacity={muscleOpacity('front_delts')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M119 66 Q127 69 129 82 Q128 90 123 93 L118 84 Q117 74 117 66 Z"
              fill={muscleColor('front_delts')}
              fillOpacity={muscleOpacity('front_delts')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 上胸（锁骨束） */}
            <path
              d="M64 65 Q76 61 88 64 L88 73 Q74 72 62 74 Z"
              fill={muscleColor('upper_chest')}
              fillOpacity={muscleOpacity('upper_chest')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M116 65 Q104 61 92 64 L92 73 Q106 72 118 74 Z"
              fill={muscleColor('upper_chest')}
              fillOpacity={muscleOpacity('upper_chest')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 中胸（胸肋束） */}
            <path
              d="M62 75 Q74 73 88 74 L88 86 Q74 87 61 85 Q60 80 62 75 Z"
              fill={muscleColor('mid_chest')}
              fillOpacity={muscleOpacity('mid_chest')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M118 75 Q106 73 92 74 L92 86 Q106 87 119 85 Q120 80 118 75 Z"
              fill={muscleColor('mid_chest')}
              fillOpacity={muscleOpacity('mid_chest')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 下胸（腹束） */}
            <path
              d="M61 86 Q74 88 88 87 L88 95 Q74 98 63 93 Z"
              fill={muscleColor('lower_chest')}
              fillOpacity={muscleOpacity('lower_chest')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M119 86 Q106 88 92 87 L92 95 Q106 98 117 93 Z"
              fill={muscleColor('lower_chest')}
              fillOpacity={muscleOpacity('lower_chest')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 前锯肌（肋骨侧缘） */}
            <path
              d="M61 96 L69 98 L70 113 L61 116 Z"
              fill={muscleColor('serratus')}
              fillOpacity={muscleOpacity('serratus')}
              stroke={strokeColor}
              strokeWidth="1"
            />
            <path
              d="M119 96 L111 98 L110 113 L119 116 Z"
              fill={muscleColor('serratus')}
              fillOpacity={muscleOpacity('serratus')}
              stroke={strokeColor}
              strokeWidth="1"
            />

            {/* 肱二头肌 */}
            <path
              d="M48 98 Q44 113 46 127 L54 128 Q58 114 57 98 Z"
              fill={muscleColor('biceps')}
              fillOpacity={muscleOpacity('biceps')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M132 98 Q136 113 134 127 L126 128 Q122 114 123 98 Z"
              fill={muscleColor('biceps')}
              fillOpacity={muscleOpacity('biceps')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 肱肌（大臂外下缘） */}
            <path
              d="M43 108 Q40 119 42 130 L46 129 Q44 119 46 109 Z"
              fill={muscleColor('brachialis')}
              fillOpacity={muscleOpacity('brachialis')}
              stroke={strokeColor}
              strokeWidth="1"
            />
            <path
              d="M137 108 Q140 119 138 130 L134 129 Q136 119 134 109 Z"
              fill={muscleColor('brachialis')}
              fillOpacity={muscleOpacity('brachialis')}
              stroke={strokeColor}
              strokeWidth="1"
            />

            {/* 前臂 */}
            <path
              d="M42 132 Q37 151 35 170 L42 172 Q48 153 52 133 Z"
              fill={muscleColor('forearms')}
              fillOpacity={muscleOpacity('forearms')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M138 132 Q143 151 145 170 L138 172 Q132 153 128 133 Z"
              fill={muscleColor('forearms')}
              fillOpacity={muscleOpacity('forearms')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />

            {/* 双手 */}
            <path d="M34 173 Q30 184 34 192 Q39 191 41 182 L42 174 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            <path d="M146 173 Q150 184 146 192 Q141 191 139 182 L138 174 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />

            {/* 上腹直肌（上两排） */}
            <path d="M79 98 L88 98 L88 112 L78 112 Z" fill={muscleColor('upper_abs')} fillOpacity={muscleOpacity('upper_abs')} stroke={strokeColor} strokeWidth="1.1" />
            <path d="M92 98 L101 98 L102 112 L92 112 Z" fill={muscleColor('upper_abs')} fillOpacity={muscleOpacity('upper_abs')} stroke={strokeColor} strokeWidth="1.1" />
            <path d="M78 114 L88 114 L88 128 L78 128 Z" fill={muscleColor('upper_abs')} fillOpacity={muscleOpacity('upper_abs')} stroke={strokeColor} strokeWidth="1.1" />
            <path d="M92 114 L102 114 L102 128 L92 128 Z" fill={muscleColor('upper_abs')} fillOpacity={muscleOpacity('upper_abs')} stroke={strokeColor} strokeWidth="1.1" />

            {/* 下腹直肌（下两排） */}
            <path d="M78 130 L88 130 L88 146 Q83 149 79 145 Z" fill={muscleColor('lower_abs')} fillOpacity={muscleOpacity('lower_abs')} stroke={strokeColor} strokeWidth="1.1" />
            <path d="M92 130 L102 130 L101 145 Q97 149 92 146 Z" fill={muscleColor('lower_abs')} fillOpacity={muscleOpacity('lower_abs')} stroke={strokeColor} strokeWidth="1.1" />
            <path d="M80 149 L88 150 L88 165 Q83 162 80 149 Z" fill={muscleColor('lower_abs')} fillOpacity={muscleOpacity('lower_abs')} stroke={strokeColor} strokeWidth="1.1" />
            <path d="M100 149 L92 150 L92 165 Q97 162 100 149 Z" fill={muscleColor('lower_abs')} fillOpacity={muscleOpacity('lower_abs')} stroke={strokeColor} strokeWidth="1.1" />

            {/* 腹斜肌 */}
            <path
              d="M61 117 Q68 114 75 113 L75 147 Q67 148 63 139 Q61 129 61 117 Z"
              fill={muscleColor('obliques')}
              fillOpacity={muscleOpacity('obliques')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M119 117 Q112 114 105 113 L105 147 Q113 148 117 139 Q119 129 119 117 Z"
              fill={muscleColor('obliques')}
              fillOpacity={muscleOpacity('obliques')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 臀中肌外侧可见缘 */}
            <path
              d="M59 144 Q62 153 62 161 L56 159 Q56 151 59 144 Z"
              fill={muscleColor('glute_med')}
              fillOpacity={muscleOpacity('glute_med')}
              stroke={strokeColor}
              strokeWidth="1"
            />
            <path
              d="M121 144 Q118 153 118 161 L124 159 Q124 151 121 144 Z"
              fill={muscleColor('glute_med')}
              fillOpacity={muscleOpacity('glute_med')}
              stroke={strokeColor}
              strokeWidth="1"
            />

            {/* 骨盆基底 */}
            <path
              d="M63 145 Q74 166 90 173 Q106 166 117 145 L117 153 Q105 170 90 178 Q75 170 63 153 Z"
              fill={neutralFill}
              stroke={strokeColor}
              strokeWidth="1"
            />

            {/* 大腿内收肌 */}
            <path d="M88 180 L84 226 L77 224 Q79 196 81 174 Z" fill={muscleColor('adductors')} fillOpacity={muscleOpacity('adductors')} stroke={strokeColor} strokeWidth="1.1" />
            <path d="M92 180 L96 226 L103 224 Q101 196 99 174 Z" fill={muscleColor('adductors')} fillOpacity={muscleOpacity('adductors')} stroke={strokeColor} strokeWidth="1.1" />

            {/* 股四头肌 */}
            <path d="M61 157 Q56 184 58 219 Q63 231 74 233 Q78 211 79 175 Q70 167 61 157 Z" fill={muscleColor('quads')} fillOpacity={muscleOpacity('quads')} stroke={strokeColor} strokeWidth="1.3" />
            <path d="M119 157 Q124 184 122 219 Q117 231 106 233 Q102 211 101 175 Q110 167 119 157 Z" fill={muscleColor('quads')} fillOpacity={muscleOpacity('quads')} stroke={strokeColor} strokeWidth="1.3" />

            {/* 膝盖 */}
            <ellipse cx="68" cy="240" rx="8.5" ry="6.5" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            <ellipse cx="112" cy="240" rx="8.5" ry="6.5" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />

            {/* 小腿 */}
            <path d="M59 250 Q55 271 61 297 L66 307 L72 307 Q77 278 75 250 Z" fill={muscleColor('calves')} fillOpacity={muscleOpacity('calves')} stroke={strokeColor} strokeWidth="1.3" />
            <path d="M121 250 Q125 271 119 297 L114 307 L108 307 Q103 278 105 250 Z" fill={muscleColor('calves')} fillOpacity={muscleOpacity('calves')} stroke={strokeColor} strokeWidth="1.3" />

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
            aria-label="背面精细训练肌群人体图"
            className="select-none"
          >
            {/* 头部与颈部 */}
            <ellipse cx="90" cy="27" rx="15" ry="19" fill={neutralFill} stroke={strokeColor} strokeWidth="1.5" />
            <path d="M81 44 L81 55 Q90 57 99 55 L99 44 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1.2" />

            {/* 上斜方肌（颈后肩上三角） */}
            <path
              d="M82 51 Q90 49 98 51 L116 66 Q90 70 64 66 Z"
              fill={muscleColor('upper_traps')}
              fillOpacity={muscleOpacity('upper_traps')}
              stroke={strokeColor}
              strokeWidth="1.2"
            />

            {/* 三角肌中束外缘 */}
            <path
              d="M54 67 Q45 71 43 82 Q42 92 49 97 L53 91 Q50 81 54 67 Z"
              fill={muscleColor('side_delts')}
              fillOpacity={muscleOpacity('side_delts')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M126 67 Q135 71 137 82 Q138 92 131 97 L127 91 Q130 81 126 67 Z"
              fill={muscleColor('side_delts')}
              fillOpacity={muscleOpacity('side_delts')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 三角肌后束 */}
            <path
              d="M64 67 Q56 69 54 78 Q53 86 58 92 L65 86 Q66 76 64 67 Z"
              fill={muscleColor('rear_delts')}
              fillOpacity={muscleOpacity('rear_delts')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M116 67 Q124 69 126 78 Q127 86 122 92 L115 86 Q114 76 116 67 Z"
              fill={muscleColor('rear_delts')}
              fillOpacity={muscleOpacity('rear_delts')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 菱形肌（肩胛内侧） */}
            <path
              d="M68 69 L84 71 L84 91 L67 89 Z"
              fill={muscleColor('rhomboids')}
              fillOpacity={muscleOpacity('rhomboids')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M112 69 L96 71 L96 91 L113 89 Z"
              fill={muscleColor('rhomboids')}
              fillOpacity={muscleOpacity('rhomboids')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 中下斜方肌（脊柱两侧中束与下尖三角） */}
            <path
              d="M85 69 L95 69 L97 91 L90 113 L83 91 Z"
              fill={muscleColor('mid_lower_traps')}
              fillOpacity={muscleOpacity('mid_lower_traps')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M67 90 L82 92 L82 103 L70 98 Z"
              fill={muscleColor('mid_lower_traps')}
              fillOpacity={muscleOpacity('mid_lower_traps')}
              stroke={strokeColor}
              strokeWidth="1"
            />
            <path
              d="M113 90 L98 92 L98 103 L110 98 Z"
              fill={muscleColor('mid_lower_traps')}
              fillOpacity={muscleOpacity('mid_lower_traps')}
              stroke={strokeColor}
              strokeWidth="1"
            />

            {/* 背阔肌 */}
            <path
              d="M62 96 Q71 108 86 116 L84 147 Q72 146 64 137 Q58 117 62 96 Z"
              fill={muscleColor('lats')}
              fillOpacity={muscleOpacity('lats')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M118 96 Q109 108 94 116 L96 147 Q108 146 116 137 Q122 117 118 96 Z"
              fill={muscleColor('lats')}
              fillOpacity={muscleOpacity('lats')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 下背 / 竖脊肌 */}
            <path
              d="M80 117 L88 117 L88 152 Q80 151 77 146 Z"
              fill={muscleColor('lower_back')}
              fillOpacity={muscleOpacity('lower_back')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M100 117 L92 117 L92 152 Q100 151 103 146 Z"
              fill={muscleColor('lower_back')}
              fillOpacity={muscleOpacity('lower_back')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 肱三头肌 */}
            <path
              d="M48 98 Q44 114 46 130 L54 131 Q58 116 58 98 Z"
              fill={muscleColor('triceps')}
              fillOpacity={muscleOpacity('triceps')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M132 98 Q136 114 134 130 L126 131 Q122 116 122 98 Z"
              fill={muscleColor('triceps')}
              fillOpacity={muscleOpacity('triceps')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 肱肌外缘 */}
            <path
              d="M43 108 Q40 120 42 130 L46 129 Q44 119 46 109 Z"
              fill={muscleColor('brachialis')}
              fillOpacity={muscleOpacity('brachialis')}
              stroke={strokeColor}
              strokeWidth="1"
            />
            <path
              d="M137 108 Q140 120 138 130 L134 129 Q136 119 134 109 Z"
              fill={muscleColor('brachialis')}
              fillOpacity={muscleOpacity('brachialis')}
              stroke={strokeColor}
              strokeWidth="1"
            />

            {/* 前臂 */}
            <path d="M42 132 Q37 151 35 170 L42 172 Q48 153 52 133 Z" fill={muscleColor('forearms')} fillOpacity={muscleOpacity('forearms')} stroke={strokeColor} strokeWidth="1.2" />
            <path d="M138 132 Q143 151 145 170 L138 172 Q132 153 128 133 Z" fill={muscleColor('forearms')} fillOpacity={muscleOpacity('forearms')} stroke={strokeColor} strokeWidth="1.2" />

            {/* 双手 */}
            <path d="M34 173 Q30 184 34 192 Q39 191 41 182 L42 174 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            <path d="M146 173 Q150 184 146 192 Q141 191 139 182 L138 174 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />

            {/* 臀中肌（上外侧弧带） */}
            <path
              d="M60 147 Q70 147 80 151 L78 159 Q67 156 59 158 Q58 152 60 147 Z"
              fill={muscleColor('glute_med')}
              fillOpacity={muscleOpacity('glute_med')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M120 147 Q110 147 100 151 L102 159 Q113 156 121 158 Q122 152 120 147 Z"
              fill={muscleColor('glute_med')}
              fillOpacity={muscleOpacity('glute_med')}
              stroke={strokeColor}
              strokeWidth="1.1"
            />

            {/* 臀大肌 */}
            <path
              d="M60 160 Q71 157 88 155 L88 183 Q70 187 60 176 Q57 167 60 160 Z"
              fill={muscleColor('glutes')}
              fillOpacity={muscleOpacity('glutes')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            <path
              d="M120 160 Q109 157 92 155 L92 183 Q110 187 120 176 Q123 167 120 160 Z"
              fill={muscleColor('glutes')}
              fillOpacity={muscleOpacity('glutes')}
              stroke={strokeColor}
              strokeWidth="1.3"
            />

            {/* 腘绳肌 */}
            <path d="M60 183 Q72 190 86 186 Q85 213 78 235 Q64 236 59 224 Q55 203 60 183 Z" fill={muscleColor('hamstrings')} fillOpacity={muscleOpacity('hamstrings')} stroke={strokeColor} strokeWidth="1.3" />
            <path d="M120 183 Q108 190 94 186 Q95 213 102 235 Q116 236 121 224 Q125 203 120 183 Z" fill={muscleColor('hamstrings')} fillOpacity={muscleOpacity('hamstrings')} stroke={strokeColor} strokeWidth="1.3" />

            {/* 小腿腓肠肌 */}
            <path d="M59 248 Q54 270 61 298 L66 308 L72 308 Q79 278 75 248 Z" fill={muscleColor('calves')} fillOpacity={muscleOpacity('calves')} stroke={strokeColor} strokeWidth="1.3" />
            <path d="M121 248 Q126 270 119 298 L114 308 L108 308 Q101 278 105 248 Z" fill={muscleColor('calves')} fillOpacity={muscleOpacity('calves')} stroke={strokeColor} strokeWidth="1.3" />

            {/* 双脚 */}
            <path d="M59 310 Q56 323 64 326 L73 324 L72 310 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            <path d="M121 310 Q124 323 116 326 L107 324 L108 310 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
          </svg>
          <span className="mt-1 text-[11px] font-bold tracking-wider text-slate-400">背面</span>
        </div>
      </div>

      {/* 细化肌群标签 */}
      {(expandedPrimary.length > 0 || expandedSecondary.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {expandedPrimary.map((id) => (
            <span
              key={`p-${id}`}
              className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-600 dark:bg-rose-400" />
              {ANATOMY_MUSCLE_LABELS[id]}
            </span>
          ))}
          {expandedSecondary.map((id) => (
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
