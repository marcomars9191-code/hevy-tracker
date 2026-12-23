import React, { useRef } from 'react';
import { List, RotateCw, X } from 'lucide-react';
import { MuscleId } from '../types/workout';
import {
  BODY_ZONE_META,
  BodyViewSide,
  BodyZoneId,
  OtherSubTag,
  getActiveVisualZonesOnSide,
  getSelectionDisplayLabel,
  isSelectionVisibleOnSide
} from '../data/bodyMapConfig';
import { useTheme } from '../context/ThemeContext';
import { haptics } from '../utils/haptics';

interface InteractiveBodyFilterProps {
  viewSide: BodyViewSide;
  selectedZone: BodyZoneId | null;
  selectedSubMuscle: MuscleId | null;
  otherSubTag: OtherSubTag;
  includeSecondary: boolean;
  zoneCounts: Record<BodyZoneId, number>;
  allCount: number;
  activeResultCount: number;
  isOfflineEmpty?: boolean;
  onViewSideChange: (side: BodyViewSide) => void;
  onSelectZone: (zone: BodyZoneId | null) => void;
  onSwitchToSimpleList: () => void;
}

interface PointerStartState {
  id: number;
  x: number;
  y: number;
  t: number;
  zone: BodyZoneId;
}

const TAP_MAX_DIST_PX = 8;
const TAP_MAX_DURATION_MS = 350;

/**
 * 交互式单面 SVG 人体肌群筛选器（参考 react-body-highlighter 交互模式，零外部依赖）
 * - 单主蓝（#2563EB）+ 中性灰阶设计，浅/深双主题自适应
 * - 无两侧密集文字引线，采用浮标 + 透明外扩触控热区
 * - 内置 pointerdown/pointerup 位移(≤8px)与时长(≤350ms)防误触仲裁
 */
export const InteractiveBodyFilter: React.FC<InteractiveBodyFilterProps> = ({
  viewSide,
  selectedZone,
  selectedSubMuscle,
  otherSubTag,
  includeSecondary: _includeSecondary,
  zoneCounts,
  allCount,
  activeResultCount,
  isOfflineEmpty = false,
  onViewSideChange,
  onSelectZone,
  onSwitchToSimpleList
}) => {
  const { isDark } = useTheme();
  const pointerStartRef = useRef<PointerStartState | null>(null);

  const primaryActiveZones = getActiveVisualZonesOnSide(
    selectedZone,
    selectedSubMuscle,
    viewSide
  );
  const isVisibleHere = isSelectionVisibleOnSide(selectedZone, selectedSubMuscle, viewSide);
  const isOtherSelected = selectedZone === 'OTHER_FULL_BODY';
  const targetSideForHiddenZone: BodyViewSide =
    selectedZone && selectedZone !== 'OTHER_FULL_BODY'
      ? BODY_ZONE_META[selectedZone].defaultSide
      : viewSide;

  const displayLabel = getSelectionDisplayLabel(selectedZone, selectedSubMuscle, otherSubTag);

  // 色彩收敛：单一主蓝 #2563EB + 中性灰阶（无玫红强调）
  const neutralFill = isDark ? '#1E293B' : '#E2E8F0';
  const strokeColor = isDark ? '#0F172A' : '#FFFFFF';
  const baseMuscleFill = isDark ? '#334155' : '#CBD5E1';
  const emptyMuscleFill = isDark ? '#253042' : '#DCE3EC';
  const activeFill = '#2563EB';

  const getFill = (zone: BodyZoneId) => {
    if (isOfflineEmpty) return neutralFill;
    if (primaryActiveZones.has(zone)) return activeFill;
    const count = zoneCounts[zone] ?? 0;
    return count === 0 ? emptyMuscleFill : baseMuscleFill;
  };

  const getOpacity = (zone: BodyZoneId) => {
    if (isOfflineEmpty) return 0.55;
    if (primaryActiveZones.has(zone)) return 0.96;
    const count = zoneCounts[zone] ?? 0;
    return count === 0 ? 0.55 : 0.95;
  };

  const triggerZoneToggle = (zone: BodyZoneId) => {
    if (isOfflineEmpty) return;
    haptics.light();
    onSelectZone(selectedZone === zone ? null : zone);
  };

  const bindZoneEvents = (zone: BodyZoneId) => {
    const label = BODY_ZONE_META[zone].label;
    const count = zoneCounts[zone] ?? 0;
    const isPressed = primaryActiveZones.has(zone);

    return {
      role: 'button' as const,
      tabIndex: isOfflineEmpty ? -1 : 0,
      'aria-label': `${label}，${count} 个动作`,
      'aria-pressed': isPressed,
      className: isOfflineEmpty
        ? 'outline-none'
        : 'cursor-pointer outline-none focus-visible:opacity-80',
      style: { WebkitTapHighlightColor: 'transparent' as const },
      onPointerDown: (e: React.PointerEvent<SVGGElement>) => {
        if (isOfflineEmpty) return;
        pointerStartRef.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          t: Date.now(),
          zone
        };
      },
      onPointerUp: (e: React.PointerEvent<SVGGElement>) => {
        const start = pointerStartRef.current;
        pointerStartRef.current = null;
        if (!start || start.id !== e.pointerId || start.zone !== zone) return;
        const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
        const dt = Date.now() - start.t;
        if (dist <= TAP_MAX_DIST_PX && dt <= TAP_MAX_DURATION_MS) {
          triggerZoneToggle(zone);
        }
      },
      onPointerCancel: () => {
        pointerStartRef.current = null;
      },
      onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerZoneToggle(zone);
        }
      }
    };
  };

  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-3 pb-2 pt-2 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
      {/* 顶部简洁浮标（不占用人体两侧空间，无引线） */}
      <div className="flex min-h-[26px] w-full items-center justify-center">
        {isOfflineEmpty ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            未下载在线索引 · 仅展示本地动作
          </span>
        ) : !selectedZone ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <span>点选{viewSide === 'FRONT' ? '正面' : '背面'}肌群筛选</span>
            <span className="font-mono text-slate-400 dark:text-slate-500">·</span>
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
              {activeResultCount}
            </span>
          </span>
        ) : !isOtherSelected && !isVisibleHere ? (
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onViewSideChange(targetSideForHiddenZone);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200 transition active:scale-[0.98] dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30"
          >
            <span>
              已选：{displayLabel}（{targetSideForHiddenZone === 'FRONT' ? '正面' : '背面'}）
            </span>
            <RotateCw className="h-3 w-3 shrink-0" />
            <span>切回</span>
          </button>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 py-0.5 pl-2.5 pr-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30">
            <span>
              已选：{displayLabel} · <strong className="font-mono">{activeResultCount}</strong> 个
            </span>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onSelectZone(null);
              }}
              aria-label="清除当前部位筛选"
              className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-200/70 text-blue-800 hover:bg-blue-200 dark:bg-blue-500/30 dark:text-blue-100"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </div>
        )}
      </div>

      {/* 单面居中交互 SVG（viewBox 含充足外侧留白供透明热区外扩） */}
      <div className="relative my-0.5 flex w-full items-center justify-center select-none">
        {viewSide === 'FRONT' ? (
          <svg
            viewBox="0 0 260 350"
            role="group"
            aria-label="正面人体肌群筛选图"
            className="h-[clamp(192px,28dvh,264px)] w-auto select-none"
            style={{
              WebkitTapHighlightColor: 'transparent',
              touchAction: 'manipulation'
            }}
          >
            {/* 非交互基底轮廓：头部、颈部、骨盆、膝盖、手、脚 */}
            <g pointerEvents="none">
              <ellipse cx="130" cy="27" rx="15" ry="18" fill={neutralFill} stroke={strokeColor} strokeWidth="1.5" />
              <path d="M121 43 L121 56 Q130 59 139 56 L139 43 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1.2" />
              <path d="M101 149 Q114 170 130 177 Q146 170 159 149 L159 158 Q145 174 130 182 Q115 174 101 158 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
              <ellipse cx="107" cy="244" rx="9" ry="7" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
              <ellipse cx="153" cy="244" rx="9" ry="7" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
              {/* 双手 */}
              <path d="M72 175 Q67 187 72 195 Q77 194 79 185 L80 176 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
              <path d="M188 175 Q193 187 188 195 Q183 194 181 185 L180 176 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
              {/* 双脚 */}
              <path d="M98 313 Q95 326 104 329 L113 327 L112 313 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
              <path d="M162 313 Q165 326 156 329 L147 327 L148 313 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            </g>

            {/* 胸部（CHEST） */}
            <g {...bindZoneEvents('CHEST')}>
              <rect x="99" y="64" width="62" height="34" rx="8" fill="transparent" />
              <path
                d="M103 67 Q115 62 128 65 L128 94 Q114 98 100 92 Q98 79 103 67 Z"
                fill={getFill('CHEST')}
                fillOpacity={getOpacity('CHEST')}
                stroke={strokeColor}
                strokeWidth="1.4"
                className="transition-colors duration-150"
              />
              <path
                d="M157 67 Q145 62 132 65 L132 94 Q146 98 160 92 Q162 79 157 67 Z"
                fill={getFill('CHEST')}
                fillOpacity={getOpacity('CHEST')}
                stroke={strokeColor}
                strokeWidth="1.4"
                className="transition-colors duration-150"
              />
              {/* 轻解剖分隔线（上/中胸参考，纯视觉） */}
              <path d="M104 75 Q116 73 128 75 M156 75 Q144 73 132 75" fill="none" stroke={strokeColor} strokeOpacity="0.45" strokeWidth="0.9" pointerEvents="none" />
            </g>

            {/* 核心 / 腹肌（CORE） */}
            <g {...bindZoneEvents('CORE')}>
              <rect x="97" y="98" width="66" height="72" rx="10" fill="transparent" />
              {/* 腹斜肌 */}
              <path d="M100 97 Q108 98 113 101 L113 149 Q105 151 101 141 Q99 119 100 97 Z" fill={getFill('CORE')} fillOpacity={getOpacity('CORE')} stroke={strokeColor} strokeWidth="1.1" className="transition-colors duration-150" />
              <path d="M160 97 Q152 98 147 101 L147 149 Q155 151 159 141 Q161 119 160 97 Z" fill={getFill('CORE')} fillOpacity={getOpacity('CORE')} stroke={strokeColor} strokeWidth="1.1" className="transition-colors duration-150" />
              {/* 腹直肌 4 排 */}
              <path d="M117 99 L128 99 L128 113 L116 113 Z M132 99 L143 99 L144 113 L132 113 Z" fill={getFill('CORE')} fillOpacity={getOpacity('CORE')} stroke={strokeColor} strokeWidth="1.1" className="transition-colors duration-150" />
              <path d="M116 116 L128 116 L128 130 L116 130 Z M132 116 L144 116 L144 130 L132 130 Z" fill={getFill('CORE')} fillOpacity={getOpacity('CORE')} stroke={strokeColor} strokeWidth="1.1" className="transition-colors duration-150" />
              <path d="M116 133 L128 133 L128 149 Q122 152 117 148 Z M132 133 L144 133 L143 148 Q138 152 132 149 Z" fill={getFill('CORE')} fillOpacity={getOpacity('CORE')} stroke={strokeColor} strokeWidth="1.1" className="transition-colors duration-150" />
              <path d="M118 152 L128 153 L128 168 Q121 165 118 152 Z M142 152 L132 153 L132 168 Q139 165 142 152 Z" fill={getFill('CORE')} fillOpacity={getOpacity('CORE')} stroke={strokeColor} strokeWidth="1.1" className="transition-colors duration-150" />
            </g>

            {/* 股四头肌（QUADS） */}
            <g {...bindZoneEvents('QUADS')}>
              <rect x="74" y="160" width="44" height="80" rx="12" fill="transparent" />
              <rect x="142" y="160" width="44" height="80" rx="12" fill="transparent" />
              <path d="M99 160 Q93 189 96 223 Q101 236 113 237 Q117 214 118 179 Q108 171 99 160 Z" fill={getFill('QUADS')} fillOpacity={getOpacity('QUADS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M161 160 Q167 189 164 223 Q159 236 147 237 Q143 214 142 179 Q152 171 161 160 Z" fill={getFill('QUADS')} fillOpacity={getOpacity('QUADS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 大腿内侧（INNER_THIGH，置顶确保易点中） */}
            <g {...bindZoneEvents('INNER_THIGH')}>
              <rect x="108" y="176" width="44" height="62" rx="10" fill="transparent" />
              <path d="M128 183 L124 230 L116 228 Q118 200 120 178 Z" fill={getFill('INNER_THIGH')} fillOpacity={getOpacity('INNER_THIGH')} stroke={strokeColor} strokeWidth="1.2" className="transition-colors duration-150" />
              <path d="M132 183 L136 230 L144 228 Q142 200 140 178 Z" fill={getFill('INNER_THIGH')} fillOpacity={getOpacity('INNER_THIGH')} stroke={strokeColor} strokeWidth="1.2" className="transition-colors duration-150" />
            </g>

            {/* 斜方肌（TRAPS，含颈肩外扩热区） */}
            <g {...bindZoneEvents('TRAPS')}>
              <rect x="92" y="38" width="76" height="28" rx="10" fill="transparent" />
              <path d="M101 63 Q113 51 122 52 L122 62 L98 67 Z" fill={getFill('TRAPS')} fillOpacity={getOpacity('TRAPS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M159 63 Q147 51 138 52 L138 62 L162 67 Z" fill={getFill('TRAPS')} fillOpacity={getOpacity('TRAPS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 前/中肩（FRONT_SHOULDER，向外扩展热区避免与胸冲突） */}
            <g {...bindZoneEvents('FRONT_SHOULDER')}>
              <ellipse cx="80" cy="80" rx="23" ry="20" fill="transparent" />
              <ellipse cx="180" cy="80" rx="23" ry="20" fill="transparent" />
              <path d="M100 66 Q86 68 83 82 Q82 93 89 98 L98 92 Q100 80 102 68 Z" fill={getFill('FRONT_SHOULDER')} fillOpacity={getOpacity('FRONT_SHOULDER')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M160 66 Q174 68 177 82 Q178 93 171 98 L162 92 Q160 80 158 68 Z" fill={getFill('FRONT_SHOULDER')} fillOpacity={getOpacity('FRONT_SHOULDER')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 肱二头/肱肌（BICEPS，向外扩展热区） */}
            <g {...bindZoneEvents('BICEPS')}>
              <rect x="44" y="96" width="52" height="39" rx="12" fill="transparent" />
              <rect x="164" y="96" width="52" height="39" rx="12" fill="transparent" />
              <path d="M84 99 Q79 115 81 130 L90 132 Q95 117 95 99 L89 97 Z" fill={getFill('BICEPS')} fillOpacity={getOpacity('BICEPS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M176 99 Q181 115 179 130 L170 132 Q165 117 165 99 L171 97 Z" fill={getFill('BICEPS')} fillOpacity={getOpacity('BICEPS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 前臂（FOREARMS，外扩至空白边缘保证大热区） */}
            <g {...bindZoneEvents('FOREARMS')}>
              <rect x="30" y="135" width="60" height="58" rx="14" fill="transparent" />
              <rect x="170" y="135" width="60" height="58" rx="14" fill="transparent" />
              <path d="M80 133 Q75 153 73 172 L80 174 Q86 155 90 135 Z" fill={getFill('FOREARMS')} fillOpacity={getOpacity('FOREARMS')} stroke={strokeColor} strokeWidth="1.2" className="transition-colors duration-150" />
              <path d="M180 133 Q185 153 187 172 L180 174 Q174 155 170 135 Z" fill={getFill('FOREARMS')} fillOpacity={getOpacity('FOREARMS')} stroke={strokeColor} strokeWidth="1.2" className="transition-colors duration-150" />
            </g>

            {/* 小腿（CALVES，外扩热区） */}
            <g {...bindZoneEvents('CALVES')}>
              <rect x="64" y="250" width="58" height="68" rx="14" fill="transparent" />
              <rect x="138" y="250" width="58" height="68" rx="14" fill="transparent" />
              <path d="M98 254 Q93 275 99 301 L105 310 L111 310 Q117 282 114 254 Z" fill={getFill('CALVES')} fillOpacity={getOpacity('CALVES')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M162 254 Q167 275 161 301 L155 310 L149 310 Q143 282 146 254 Z" fill={getFill('CALVES')} fillOpacity={getOpacity('CALVES')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>
          </svg>
        ) : (
          <svg
            viewBox="0 0 260 350"
            role="group"
            aria-label="背面人体肌群筛选图"
            className="h-[clamp(192px,28dvh,264px)] w-auto select-none"
            style={{
              WebkitTapHighlightColor: 'transparent',
              touchAction: 'manipulation'
            }}
          >
            {/* 非交互基底轮廓 */}
            <g pointerEvents="none">
              <ellipse cx="130" cy="27" rx="15" ry="18" fill={neutralFill} stroke={strokeColor} strokeWidth="1.5" />
              <path d="M121 43 L121 55 Q130 58 139 55 L139 43 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1.2" />
              {/* 双手 */}
              <path d="M72 175 Q67 187 72 195 Q77 194 79 185 L80 176 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
              <path d="M188 175 Q193 187 188 195 Q183 194 181 185 L180 176 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
              {/* 双脚 */}
              <path d="M98 313 Q95 326 104 329 L113 327 L112 313 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
              <path d="M162 313 Q165 326 156 329 L147 327 L148 313 Z" fill={neutralFill} stroke={strokeColor} strokeWidth="1" />
            </g>

            {/* 背阔肌（LATS：左右背翼独立大热区，避免被上背/下背遮挡） */}
            <g {...bindZoneEvents('LATS')}>
              <rect x="88" y="96" width="32" height="52" rx="10" fill="transparent" />
              <rect x="140" y="96" width="32" height="52" rx="10" fill="transparent" />
              <path d="M100 98 Q109 112 125 120 L123 149 Q110 148 102 139 Q96 119 100 98 Z" fill={getFill('LATS')} fillOpacity={getOpacity('LATS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M160 98 Q151 112 135 120 L137 149 Q150 148 158 139 Q164 119 160 98 Z" fill={getFill('LATS')} fillOpacity={getOpacity('LATS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 中上背 / 菱形肌（UPPER_BACK：收窄至 y=70..102 避免吞掉背阔肌） */}
            <g {...bindZoneEvents('UPPER_BACK')}>
              <rect x="108" y="70" width="44" height="32" rx="8" fill="transparent" />
              <path d="M106 72 Q116 83 128 99 L128 117 Q113 113 103 98 Q101 84 106 72 Z" fill={getFill('UPPER_BACK')} fillOpacity={getOpacity('UPPER_BACK')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M154 72 Q144 83 132 99 L132 117 Q147 113 157 98 Q159 84 154 72 Z" fill={getFill('UPPER_BACK')} fillOpacity={getOpacity('UPPER_BACK')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 下背 / 竖脊肌（LOWER_BACK：收窄避免压住背阔与臀部） */}
            <g {...bindZoneEvents('LOWER_BACK')}>
              <rect x="114" y="114" width="32" height="34" rx="8" fill="transparent" />
              <path d="M119 120 L128 120 L128 152 Q119 151 115 146 Z" fill={getFill('LOWER_BACK')} fillOpacity={getOpacity('LOWER_BACK')} stroke={strokeColor} strokeWidth="1.2" className="transition-colors duration-150" />
              <path d="M141 120 L132 120 L132 152 Q141 151 145 146 Z" fill={getFill('LOWER_BACK')} fillOpacity={getOpacity('LOWER_BACK')} stroke={strokeColor} strokeWidth="1.2" className="transition-colors duration-150" />
            </g>

            {/* 臀部（GLUTES：含臀大肌与臀中/小肌弧带） */}
            <g {...bindZoneEvents('GLUTES')}>
              <rect x="92" y="149" width="76" height="39" rx="12" fill="transparent" />
              <path d="M100 151 Q112 155 128 156 L128 185 Q110 189 99 178 Q95 163 100 151 Z" fill={getFill('GLUTES')} fillOpacity={getOpacity('GLUTES')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M160 151 Q148 155 132 156 L132 185 Q150 189 161 178 Q165 163 160 151 Z" fill={getFill('GLUTES')} fillOpacity={getOpacity('GLUTES')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M100 157 Q110 157 120 161 M160 157 Q150 157 140 161" fill="none" stroke={strokeColor} strokeOpacity="0.4" strokeWidth="0.9" pointerEvents="none" />
            </g>

            {/* 大腿后侧 / 腘绳肌（HAMSTRINGS） */}
            <g {...bindZoneEvents('HAMSTRINGS')}>
              <rect x="78" y="188" width="48" height="56" rx="12" fill="transparent" />
              <rect x="134" y="188" width="48" height="56" rx="12" fill="transparent" />
              <path d="M98 185 Q111 192 126 189 Q125 216 117 239 Q103 240 97 228 Q93 207 98 185 Z" fill={getFill('HAMSTRINGS')} fillOpacity={getOpacity('HAMSTRINGS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M162 185 Q149 192 134 189 Q135 216 143 239 Q157 240 163 228 Q167 207 162 185 Z" fill={getFill('HAMSTRINGS')} fillOpacity={getOpacity('HAMSTRINGS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 斜方肌（TRAPS） */}
            <g {...bindZoneEvents('TRAPS')}>
              <rect x="92" y="38" width="76" height="32" rx="10" fill="transparent" />
              <path d="M121 51 Q130 49 139 51 L156 67 Q139 74 130 82 Q121 74 104 67 Z" fill={getFill('TRAPS')} fillOpacity={getOpacity('TRAPS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 后/中肩与肩袖（REAR_SHOULDER） */}
            <g {...bindZoneEvents('REAR_SHOULDER')}>
              <ellipse cx="79" cy="81" rx="24" ry="20" fill="transparent" />
              <ellipse cx="181" cy="81" rx="24" ry="20" fill="transparent" />
              <path d="M101 66 Q86 68 83 82 Q82 93 89 98 L98 92 Q101 80 105 70 Z" fill={getFill('REAR_SHOULDER')} fillOpacity={getOpacity('REAR_SHOULDER')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M159 66 Q174 68 177 82 Q178 93 171 98 L162 92 Q159 80 155 70 Z" fill={getFill('REAR_SHOULDER')} fillOpacity={getOpacity('REAR_SHOULDER')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 肱三头肌（TRICEPS） */}
            <g {...bindZoneEvents('TRICEPS')}>
              <rect x="44" y="96" width="52" height="39" rx="12" fill="transparent" />
              <rect x="164" y="96" width="52" height="39" rx="12" fill="transparent" />
              <path d="M84 99 Q79 115 81 131 L90 133 Q96 117 96 99 L89 97 Z" fill={getFill('TRICEPS')} fillOpacity={getOpacity('TRICEPS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M176 99 Q181 115 179 131 L170 133 Q164 117 164 99 L171 97 Z" fill={getFill('TRICEPS')} fillOpacity={getOpacity('TRICEPS')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>

            {/* 前臂（FOREARMS） */}
            <g {...bindZoneEvents('FOREARMS')}>
              <rect x="30" y="135" width="60" height="58" rx="14" fill="transparent" />
              <rect x="170" y="135" width="60" height="58" rx="14" fill="transparent" />
              <path d="M80 133 Q75 153 73 172 L80 174 Q86 155 90 135 Z" fill={getFill('FOREARMS')} fillOpacity={getOpacity('FOREARMS')} stroke={strokeColor} strokeWidth="1.2" className="transition-colors duration-150" />
              <path d="M180 133 Q185 153 187 172 L180 174 Q174 155 170 135 Z" fill={getFill('FOREARMS')} fillOpacity={getOpacity('FOREARMS')} stroke={strokeColor} strokeWidth="1.2" className="transition-colors duration-150" />
            </g>

            {/* 小腿腓肠肌（CALVES） */}
            <g {...bindZoneEvents('CALVES')}>
              <rect x="64" y="248" width="58" height="70" rx="14" fill="transparent" />
              <rect x="138" y="248" width="58" height="70" rx="14" fill="transparent" />
              <path d="M98 252 Q93 274 99 301 L105 310 L111 310 Q118 281 114 252 Z" fill={getFill('CALVES')} fillOpacity={getOpacity('CALVES')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
              <path d="M162 252 Q167 274 161 301 L155 310 L149 310 Q142 281 146 252 Z" fill={getFill('CALVES')} fillOpacity={getOpacity('CALVES')} stroke={strokeColor} strokeWidth="1.3" className="transition-colors duration-150" />
            </g>
          </svg>
        )}
      </div>

      {/* 底部兜底入口行：全部部位 / 全身/有氧 / 列表模式降级切换 */}
      <div className="mt-0.5 flex w-full items-center justify-between gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800/80">
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onSelectZone(null);
            }}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              selectedZone === null
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <span>全部部位</span>
            {!isOfflineEmpty && <span className="font-mono text-[10px] opacity-85">({allCount})</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              haptics.light();
              onSelectZone(selectedZone === 'OTHER_FULL_BODY' ? null : 'OTHER_FULL_BODY');
            }}
            className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              selectedZone === 'OTHER_FULL_BODY'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <span>全身/有氧</span>
            {!isOfflineEmpty && (
              <span className="font-mono text-[10px] opacity-85">
                ({zoneCounts.OTHER_FULL_BODY ?? 0})
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            haptics.light();
            onSwitchToSimpleList();
          }}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <List className="h-3.5 w-3.5" />
          <span>列表模式</span>
        </button>
      </div>
    </div>
  );
};
