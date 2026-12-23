import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Trophy,
  Clock,
  Flame,
  Dumbbell,
  CheckCircle2,
  Plus,
  ListChecks
} from 'lucide-react';
import {
  Exercise,
  MUSCLE_GROUP_LABELS,
  SET_TYPE_BADGE,
  WorkoutSession,
  WorkoutSetItem
} from '../types/workout';
import { ExerciseMediaThumb } from '../components/ExerciseMediaThumb';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { haptics } from '../utils/haptics';

export interface DiaryFocusRequest {
  date: string;
  nonce: number;
}

interface DiaryPageProps {
  sessions: WorkoutSession[];
  exercises: Exercise[];
  focusRequest?: DiaryFocusRequest | null;
  onStartWorkout?: () => void;
  onRefreshExercises?: () => void | Promise<void>;
}

interface CalendarCell {
  dateKey: string;
  day: number;
  inCurrentMonth: boolean;
}

interface ExerciseGroupSummary {
  key: string;
  exercise?: Exercise;
  name: string;
  sets: WorkoutSetItem[];
  volumeKg: number;
  bestSet: WorkoutSetItem | null;
  prCount: number;
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];
const WEEKDAY_FULL = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const PREVIEW_EXERCISE_LIMIT = 3;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function getTodayKey(): string {
  const now = new Date();
  return formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * 优先直接提取本地 ISO 字符串前 10 位 (YYYY-MM-DD)，避免 UTC 转换造成日期错位
 */
function extractDateKey(iso?: string): string {
  if (!iso) return '';
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(iso.trim());
  if (m) return m[1];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
}

function extractTimeHm(iso?: string): string {
  if (!iso) return '';
  const m = /T(\d{2}:\d{2})/.exec(iso);
  if (m) return m[1];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function parseDateParts(dateKey: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (m) {
    return {
      year: Number(m[1]),
      month: Number(m[2]) - 1,
      day: Number(m[3])
    };
  }
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth(),
    day: now.getDate()
  };
}

function formatDateHeading(dateKey: string): string {
  const { year, month, day } = parseDateParts(dateKey);
  const d = new Date(year, month, day);
  return `${year}年${month + 1}月${day}日 ${WEEKDAY_FULL[d.getDay()]}`;
}

function formatVolume(kg: number): string {
  const rounded = Math.round(kg);
  return `${rounded} kg`;
}

function buildCalendarCells(year: number, month: number): CalendarCell[] {
  const firstDay = new Date(year, month, 1);
  // 周一作为一周起点：0=周一 ... 6=周日
  const leadingBlanks = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = leadingBlanks - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const prevDate = new Date(year, month - 1, day);
    cells.push({
      dateKey: formatDateKey(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate()),
      day,
      inCurrentMonth: false
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      dateKey: formatDateKey(year, month, d),
      day: d,
      inCurrentMonth: true
    });
  }

  const remainder = cells.length % 7;
  const trailingCount = remainder === 0 ? 0 : 7 - remainder;
  for (let d = 1; d <= trailingCount; d++) {
    const nextDate = new Date(year, month + 1, d);
    cells.push({
      dateKey: formatDateKey(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()),
      day: d,
      inCurrentMonth: false
    });
  }

  return cells;
}

function groupSessionExercises(
  session: WorkoutSession,
  exerciseMap: Map<number, Exercise>
): ExerciseGroupSummary[] {
  const map = new Map<string, ExerciseGroupSummary>();

  for (const st of session.sets || []) {
    const resolvedEx =
      (st.exerciseId !== undefined ? exerciseMap.get(st.exerciseId) : undefined) ||
      (st.exercise?.id !== undefined ? exerciseMap.get(st.exercise.id) : undefined) ||
      st.exercise;
    const name = resolvedEx?.name || st.exercise?.name || '未命名动作';
    const key =
      st.exerciseId !== undefined
        ? `id-${st.exerciseId}`
        : resolvedEx?.id !== undefined
        ? `id-${resolvedEx.id}`
        : `name-${name}`;

    let group = map.get(key);
    if (!group) {
      group = {
        key,
        exercise: resolvedEx,
        name,
        sets: [],
        volumeKg: 0,
        bestSet: null,
        prCount: 0
      };
      map.set(key, group);
    }

    group.sets.push(st);
    const w = Number(st.weightKg) || 0;
    const r = Number(st.reps) || 0;
    group.volumeKg += w * r;
    if (st.isPr) group.prCount += 1;

    const score = w * (1 + r / 30);
    const prevBestScore = group.bestSet
      ? (Number(group.bestSet.weightKg) || 0) * (1 + (Number(group.bestSet.reps) || 0) / 30)
      : -1;
    if (score > prevBestScore) {
      group.bestSet = st;
    }
  }

  return Array.from(map.values());
}

export const DiaryPage: React.FC<DiaryPageProps> = ({
  sessions,
  exercises,
  focusRequest = null,
  onStartWorkout,
  onRefreshExercises
}) => {
  const todayKey = getTodayKey();
  const initialParts = parseDateParts(focusRequest?.date || todayKey);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [selectedDate, setSelectedDate] = useState<string>(focusRequest?.date || todayKey);
  const [expandedAllExercises, setExpandedAllExercises] = useState<Record<number, boolean>>({});
  const [expandedSetDetails, setExpandedSetDetails] = useState<Record<number, boolean>>({});
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);

  useEffect(() => {
    if (!focusRequest?.date) return;
    const p = parseDateParts(focusRequest.date);
    setViewYear(p.year);
    setViewMonth(p.month);
    setSelectedDate(focusRequest.date);
  }, [focusRequest]);

  const exerciseMap = useMemo(() => {
    const map = new Map<number, Exercise>();
    for (const ex of exercises) {
      map.set(ex.id, ex);
    }
    return map;
  }, [exercises]);

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    for (const s of sessions) {
      const key = extractDateKey(s.startTime) || extractDateKey(s.endTime);
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(s);
      map.set(key, list);
    }
    // 同日多练按开始时间倒序排列
    for (const list of map.values()) {
      list.sort((a, b) => (b.startTime || '').localeCompare(a.startTime || ''));
    }
    return map;
  }, [sessions]);

  const calendarCells = useMemo(
    () => buildCalendarCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const currentMonthPrefix = `${viewYear}-${pad2(viewMonth + 1)}-`;

  const monthStats = useMemo(() => {
    let workoutDays = 0;
    let totalSessions = 0;
    let totalVolumeKg = 0;
    let totalPrs = 0;

    for (const [dateKey, list] of sessionsByDate.entries()) {
      if (!dateKey.startsWith(currentMonthPrefix) || list.length === 0) continue;
      workoutDays += 1;
      totalSessions += list.length;
      for (const s of list) {
        totalVolumeKg += Number(s.totalVolume) || 0;
        totalPrs += (s.sets || []).filter((st) => st.isPr).length;
      }
    }

    return { workoutDays, totalSessions, totalVolumeKg, totalPrs };
  }, [sessionsByDate, currentMonthPrefix]);

  const selectedSessions = useMemo(
    () => sessionsByDate.get(selectedDate) || [],
    [sessionsByDate, selectedDate]
  );

  const now = new Date();
  const isViewingCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth() && selectedDate === todayKey;

  const shiftMonth = (delta: number) => {
    haptics.light();
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleGoToday = () => {
    haptics.light();
    const current = new Date();
    setViewYear(current.getFullYear());
    setViewMonth(current.getMonth());
    setSelectedDate(getTodayKey());
  };

  const handleSelectCell = (cell: CalendarCell) => {
    haptics.light();
    setSelectedDate(cell.dateKey);
    if (!cell.inCurrentMonth) {
      const p = parseDateParts(cell.dateKey);
      setViewYear(p.year);
      setViewMonth(p.month);
    }
  };

  const toggleShowAllExercises = (sessionId: number) => {
    haptics.light();
    setExpandedAllExercises((prev) => ({ ...prev, [sessionId]: !prev[sessionId] }));
  };

  const toggleShowSetDetails = (sessionId: number) => {
    haptics.light();
    setExpandedSetDetails((prev) => ({ ...prev, [sessionId]: !prev[sessionId] }));
  };

  return (
    <div className="animate-tab-enter mx-auto max-w-2xl space-y-4 p-4 pb-24">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <CalendarDays className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
            训练日记
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            每次完成训练自动打卡 · 点击日期回看当日计划与动作
          </p>
        </div>
        {!isViewingCurrentMonth && (
          <button
            type="button"
            onClick={handleGoToday}
            className="shrink-0 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/35 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
          >
            回到今天
          </button>
        )}
      </div>

      {/* 月度打卡日历卡片 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#131822] sm:p-4">
        {/* 月份切换头 */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="上一个月"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="text-center">
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
              {viewYear}年 {viewMonth + 1}月
            </div>
            <div className="mt-0.5 flex flex-wrap items-center justify-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
              <span>
                打卡 <strong className="font-mono text-emerald-600 dark:text-emerald-400">{monthStats.workoutDays}</strong> 天
              </span>
              <span>·</span>
              <span>
                完成 <strong className="font-mono text-slate-700 dark:text-slate-200">{monthStats.totalSessions}</strong> 次
              </span>
              <span>·</span>
              <span>
                容量 <strong className="font-mono text-blue-600 dark:text-blue-400">{(monthStats.totalVolumeKg / 1000).toFixed(1)}</strong> 吨
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="下一个月"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* 星期表头 */}
        <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 dark:text-slate-500">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        {/* 日期网格 */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell) => {
            const daySessions = sessionsByDate.get(cell.dateKey) || [];
            const hasWorkout = daySessions.length > 0;
            const hasPr = daySessions.some((s) => (s.sets || []).some((st) => st.isPr));
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDate;

            let cellStyle =
              'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70';
            if (!cell.inCurrentMonth) {
              cellStyle =
                'text-slate-300 hover:bg-slate-50 dark:text-slate-700 dark:hover:bg-slate-800/40';
            }
            if (hasWorkout && !isSelected) {
              cellStyle = cell.inCurrentMonth
                ? 'bg-emerald-50/80 text-emerald-900 ring-1 ring-emerald-200/70 hover:bg-emerald-100/80 dark:bg-emerald-500/12 dark:text-emerald-200 dark:ring-emerald-500/25 dark:hover:bg-emerald-500/20'
                : 'bg-emerald-50/40 text-emerald-700/60 dark:bg-emerald-500/5 dark:text-emerald-400/50';
            }
            if (isToday && !isSelected) {
              cellStyle = hasWorkout
                ? 'bg-emerald-50 text-emerald-900 ring-2 ring-blue-500/70 dark:bg-emerald-500/15 dark:text-white dark:ring-blue-400/80'
                : 'bg-blue-50/80 text-blue-700 ring-1 ring-blue-400/70 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/60';
            }
            if (isSelected) {
              cellStyle =
                'bg-blue-600 text-white shadow-sm shadow-blue-600/30 dark:bg-blue-600 dark:text-white';
            }

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => handleSelectCell(cell)}
                aria-label={`${cell.dateKey}${hasWorkout ? `，已完成 ${daySessions.length} 次训练` : ''}`}
                className={`relative flex h-12 flex-col items-center justify-center rounded-xl transition ${cellStyle}`}
              >
                <span className="font-mono text-xs font-bold leading-none">{cell.day}</span>

                {/* 完成训练标记行 */}
                <div className="mt-1 flex h-2 items-center justify-center gap-0.5">
                  {hasWorkout && (
                    <>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isSelected
                            ? 'bg-emerald-300'
                            : 'bg-emerald-500 dark:bg-emerald-400'
                        }`}
                      />
                      {daySessions.length > 1 && (
                        <span
                          className={`text-[8px] font-bold leading-none ${
                            isSelected ? 'text-white/90' : 'text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {daySessions.length}
                        </span>
                      )}
                      {hasPr && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? 'bg-amber-300' : 'bg-amber-500 dark:bg-amber-400'
                          }`}
                        />
                      )}
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* 图例 */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              已完成训练
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400" />
              含新 PR
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm ring-1 ring-blue-500/70" />
              今日
            </span>
          </div>
          {monthStats.totalPrs > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
              <Trophy className="h-3 w-3" />
              本月 {monthStats.totalPrs} PR
            </span>
          )}
        </div>
      </div>

      {/* 日历下方：选中日期的训练计划与部分动作展示 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {formatDateHeading(selectedDate)}
            </h2>
            {selectedDate === todayKey && (
              <span className="shrink-0 rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-0">
                今天
              </span>
            )}
          </div>
          {selectedSessions.length > 0 ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
              <CheckCircle2 className="h-3 w-3" />
              已完成 {selectedSessions.length} 次
            </span>
          ) : (
            <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">休息日</span>
          )}
        </div>

        {selectedSessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-10 text-center dark:border-slate-800 dark:bg-[#131822]/60">
            <Dumbbell className="h-8 w-8 text-slate-300 dark:text-slate-700" />
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              当日暂无已完成的训练计划
            </div>
            <p className="max-w-xs text-xs text-slate-400 dark:text-slate-500">
              完成一次训练后，日历上会自动点亮完成标记，点击日期即可回顾动作与组数。
            </p>
            {selectedDate === todayKey && onStartWorkout && (
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  onStartWorkout();
                }}
                className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                去开始今日训练
              </button>
            )}
          </div>
        ) : (
          selectedSessions.map((session) => {
            const groups = groupSessionExercises(session, exerciseMap);
            const prCount = (session.sets || []).filter((st) => st.isPr).length;
            const showAllEx = Boolean(expandedAllExercises[session.id]);
            const showSets = Boolean(expandedSetDetails[session.id]);
            const hasMoreExercises = groups.length > PREVIEW_EXERCISE_LIMIT;
            const displayedGroups =
              showAllEx || showSets ? groups : groups.slice(0, PREVIEW_EXERCISE_LIMIT);
            const hiddenCount = Math.max(0, groups.length - PREVIEW_EXERCISE_LIMIT);
            const startHm = extractTimeHm(session.startTime);
            const durationMins = Math.max(1, Math.round((session.durationSeconds || 0) / 60));

            return (
              <div
                key={session.id}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#131822]"
              >
                {/* 当日训练计划头部摘要 */}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-base font-bold text-slate-900 dark:text-white">
                        {session.name}
                      </span>
                      {prCount > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:ring-0">
                          <Trophy className="h-3 w-3 text-amber-500 dark:text-amber-400" />
                          {prCount} PR
                        </span>
                      )}
                    </div>
                    {startHm && (
                      <span className="shrink-0 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        {startHm}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-blue-500 dark:text-blue-400" />
                      {durationMins} 分钟
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                      总容量 {formatVolume(session.totalVolume)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ListChecks className="h-3.5 w-3.5 text-slate-400" />
                      {groups.length} 个动作 · {(session.sets || []).length} 组
                    </span>
                  </div>
                </div>

                {session.notes && session.notes.trim() && (
                  <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:bg-[#0B0E14]/70 dark:text-slate-300">
                    备注：{session.notes}
                  </div>
                )}

                {/* 动作预览列表（默认展示前 3 个动作摘要） */}
                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800/80">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    <span>
                      训练动作{!showAllEx && !showSets && hasMoreExercises ? `（预览前 ${PREVIEW_EXERCISE_LIMIT} / ${groups.length} 项）` : `（共 ${groups.length} 项）`}
                    </span>
                    <span>组数 · 最佳组</span>
                  </div>

                  <div className="space-y-2">
                    {displayedGroups.map((g) => {
                      const canPreview = Boolean(g.exercise);
                      const bestText = g.bestSet
                        ? `${g.bestSet.weightKg}kg × ${g.bestSet.reps}`
                        : '—';
                      return (
                        <div
                          key={g.key}
                          className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800/80 dark:bg-[#0B0E14]/55"
                        >
                          <button
                            type="button"
                            disabled={!canPreview}
                            onClick={() => {
                              if (!g.exercise) return;
                              haptics.light();
                              setPreviewExercise(g.exercise);
                            }}
                            className="flex w-full items-center gap-2.5 text-left disabled:cursor-default"
                          >
                            <ExerciseMediaThumb
                              imageUrl={g.exercise?.imageUrl}
                              gifUrl={g.exercise?.gifUrl}
                              name={g.name}
                              size="sm"
                              showGifBadge={false}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                                  {g.name}
                                </span>
                                {g.prCount > 0 && (
                                  <span className="shrink-0 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                                    ★ {g.prCount} PR
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                {g.exercise?.muscleGroup
                                  ? `${MUSCLE_GROUP_LABELS[g.exercise.muscleGroup]} · `
                                  : ''}
                                {g.sets.length} 组 · 容量 {formatVolume(g.volumeKg)}
                              </div>
                            </div>
                            <span className="shrink-0 font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                              {bestText}
                            </span>
                          </button>

                          {/* 展开查看该动作每组明细 */}
                          {showSets && (
                            <div className="mt-2 space-y-1 border-t border-slate-200/70 pt-2 dark:border-slate-800">
                              {g.sets.map((st, sIdx) => {
                                const badge = SET_TYPE_BADGE[st.setType] || SET_TYPE_BADGE.NORMAL;
                                return (
                                  <div
                                    key={`${g.key}-s-${sIdx}`}
                                    className="flex items-center justify-between text-[11px]"
                                  >
                                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                                      <span
                                        className={`inline-flex h-4 w-4 items-center justify-center rounded border text-[9px] font-bold ${badge.color}`}
                                      >
                                        {st.setType === 'NORMAL' ? st.setOrder : badge.short}
                                      </span>
                                      <span>第 {st.setOrder} 组</span>
                                      {st.rpe !== undefined && (
                                        <span className="font-mono text-[10px] text-slate-400">
                                          RPE {st.rpe}
                                        </span>
                                      )}
                                    </div>
                                    <div className="font-mono text-slate-700 dark:text-slate-200">
                                      {st.weightKg}kg × {st.reps}
                                      {st.isPr && (
                                        <span className="ml-1.5 font-semibold text-amber-600 dark:text-amber-400">
                                          ★ PR
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 底部折叠/展开控制条 */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {hasMoreExercises && !showSets && (
                    <button
                      type="button"
                      onClick={() => toggleShowAllExercises(session.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {showAllEx ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          收起部分动作
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          展开其余 {hiddenCount} 个动作
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleShowSetDetails(session.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/12 dark:text-blue-300 dark:hover:bg-blue-500/20"
                  >
                    {showSets ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        收起每组明细
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        查看每组明细
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {previewExercise && (
        <ExerciseDetailModal
          exercise={previewExercise}
          onClose={() => setPreviewExercise(null)}
          onUpdated={async (updated) => {
            setPreviewExercise(updated);
            await onRefreshExercises?.();
          }}
        />
      )}
    </div>
  );
};
