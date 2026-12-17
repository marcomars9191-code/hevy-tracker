import {
  BodyMetric,
  Exercise,
  MUSCLE_GROUP_LABELS,
  MuscleGroup,
  MuscleVolumeItem,
  SetType,
  StatsResponse,
  VolumeStatus,
  WeeklyMuscleVolumeResponse,
  WorkoutRoutine,
  WorkoutSession,
  WorkoutSetItem
} from '../types/workout';
import type { ImportSummary } from '../api/client';

type ConcreteMuscleGroup = Exclude<MuscleGroup, 'ALL'>;

interface LocalDbState {
  initialized: boolean;
  nextIds: {
    exercise: number;
    routine: number;
    routineExercise: number;
    session: number;
    set: number;
    bodyMetric: number;
  };
  exercises: Exercise[];
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  bodyMetrics: BodyMetric[];
}

const DB_STORAGE_KEY = 'hevy_tracker_local_db_v1';

const CANONICAL_GROUPS: ConcreteMuscleGroup[] = [
  'CHEST',
  'BACK',
  'SHOULDERS',
  'LEGS',
  'ARMS',
  'CORE'
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function toIsoLocal(date: Date): string {
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function toDateOnly(date: Date): string {
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatMonthDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(5, 10);
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function calculateEstimated1RM(weightKg: number, reps: number): number {
  if (!weightKg || weightKg <= 0 || !reps || reps <= 0) return 0;
  if (reps === 1) return round2(weightKg);
  return round2(weightKg * (1 + reps / 30));
}

function normalizeMuscleGroup(val?: string): ConcreteMuscleGroup {
  const upper = (val || 'CHEST').toUpperCase();
  if ((CANONICAL_GROUPS as string[]).includes(upper)) {
    return upper as ConcreteMuscleGroup;
  }
  return 'CHEST';
}

function normalizeSetType(val?: string): SetType {
  const upper = (val || 'NORMAL').toUpperCase();
  if (upper === 'WARMUP' || upper === 'NORMAL' || upper === 'DROP' || upper === 'FAILURE') {
    return upper;
  }
  return 'NORMAL';
}

function buildSeedState(): LocalDbState {
  const state: LocalDbState = {
    initialized: true,
    nextIds: {
      exercise: 1,
      routine: 1,
      routineExercise: 1,
      session: 1,
      set: 1,
      bodyMetric: 1
    },
    exercises: [],
    routines: [],
    sessions: [],
    bodyMetrics: []
  };

  const addEx = (
    name: string,
    muscleGroup: ConcreteMuscleGroup,
    equipment: string,
    notes?: string
  ): Exercise => {
    const ex: Exercise = {
      id: state.nextIds.exercise++,
      name,
      muscleGroup,
      equipment,
      isCustom: false,
      notes
    };
    state.exercises.push(ex);
    return ex;
  };

  const benchPress = addEx('杠铃平板卧推', 'CHEST', 'BARBELL', '肩胛骨后缩下沉，控制离心');
  const inclineDbPress = addEx('上斜哑铃卧推', 'CHEST', 'DUMBBELL', '30度上斜凳，侧重上胸');
  addEx('龙门架绳索夹胸', 'CHEST', 'CABLE', '顶峰收缩1秒');

  const chestSupportedRow = addEx(
    '上斜凳胸部支撑划船',
    'BACK',
    'DUMBBELL',
    '减少下背代偿，专注中下斜方与背阔'
  );
  const seatedCableRow = addEx('坐姿绳索划船', 'BACK', 'CABLE', '保持胸椎挺直，肘部贴近躯干');
  const singleArmPulldown = addEx(
    '单臂高位下拉',
    'BACK',
    'CABLE',
    '改善左右两侧肩胛活动度不对称'
  );
  addEx('引体向上', 'BACK', 'BODYWEIGHT');

  addEx('站姿杠铃推举', 'SHOULDERS', 'BARBELL');
  const lateralRaise = addEx('哑铃侧平举', 'SHOULDERS', 'DUMBBELL', '微屈肘，肩胛平面抬起');
  const facePull = addEx('绳索面拉', 'SHOULDERS', 'CABLE', '强化三角肌后束与肩袖肌群');

  addEx('杠铃深蹲', 'LEGS', 'BARBELL');
  addEx('罗马尼亚硬拉 (RDL)', 'LEGS', 'BARBELL');
  addEx('坐姿腿屈伸', 'LEGS', 'MACHINE');

  addEx('杠铃弯举', 'ARMS', 'BARBELL');
  const tricepPushdown = addEx('绳索下压', 'ARMS', 'CABLE');
  addEx('悬垂举腿', 'CORE', 'BODYWEIGHT');

  const now = new Date();
  const pullRoutine: WorkoutRoutine = {
    id: state.nextIds.routine++,
    name: '拉日 · 背部与后束强化 (Pull)',
    description: '胸部支撑划船 + 单臂下拉纠正两侧发力均衡',
    createdAt: toIsoLocal(new Date(now.getTime() - 2 * 86400000)),
    exercises: [
      { id: state.nextIds.routineExercise++, exercise: chestSupportedRow, orderIndex: 0, targetSets: 4, targetReps: '8-12', restSeconds: 90 },
      { id: state.nextIds.routineExercise++, exercise: singleArmPulldown, orderIndex: 1, targetSets: 3, targetReps: '10-12', restSeconds: 75 },
      { id: state.nextIds.routineExercise++, exercise: seatedCableRow, orderIndex: 2, targetSets: 3, targetReps: '10-12', restSeconds: 90 },
      { id: state.nextIds.routineExercise++, exercise: facePull, orderIndex: 3, targetSets: 3, targetReps: '12-15', restSeconds: 60 }
    ]
  };

  const pushRoutine: WorkoutRoutine = {
    id: state.nextIds.routine++,
    name: '推日 · 胸肩三头肌肥大 (Push)',
    description: '复合推举为主，中等次数容量积累',
    createdAt: toIsoLocal(new Date(now.getTime() - 86400000)),
    exercises: [
      { id: state.nextIds.routineExercise++, exercise: benchPress, orderIndex: 0, targetSets: 4, targetReps: '6-10', restSeconds: 120 },
      { id: state.nextIds.routineExercise++, exercise: inclineDbPress, orderIndex: 1, targetSets: 3, targetReps: '8-12', restSeconds: 90 },
      { id: state.nextIds.routineExercise++, exercise: lateralRaise, orderIndex: 2, targetSets: 4, targetReps: '12-15', restSeconds: 60 },
      { id: state.nextIds.routineExercise++, exercise: tricepPushdown, orderIndex: 3, targetSets: 3, targetReps: '10-12', restSeconds: 60 }
    ]
  };

  state.routines.push(pushRoutine, pullRoutine);

  const buildSet = (
    exercise: Exercise,
    setOrder: number,
    setType: SetType,
    weightKg: number,
    reps: number,
    rpe: number,
    isPr: boolean
  ): WorkoutSetItem => ({
    id: state.nextIds.set++,
    exercise,
    exerciseId: exercise.id,
    setOrder,
    setType,
    weightKg,
    reps,
    rpe,
    estimated1rm: calculateEstimated1RM(weightKg, reps),
    isPr,
    completed: true
  });

  const d4 = new Date(now.getTime() - 4 * 86400000);
  const d4End = new Date(d4.getTime() + 52 * 60000);
  const pullSets: WorkoutSetItem[] = [
    buildSet(chestSupportedRow, 1, 'NORMAL', 16, 12, 8.0, true),
    buildSet(chestSupportedRow, 2, 'NORMAL', 18, 10, 8.5, true),
    buildSet(chestSupportedRow, 3, 'NORMAL', 18, 9, 9.0, false),
    buildSet(singleArmPulldown, 1, 'NORMAL', 25, 12, 8.0, true),
    buildSet(singleArmPulldown, 2, 'NORMAL', 25, 11, 8.5, false),
    buildSet(seatedCableRow, 1, 'NORMAL', 40, 12, 8.0, true),
    buildSet(seatedCableRow, 2, 'NORMAL', 45, 10, 8.5, true)
  ];

  const d2 = new Date(now.getTime() - 2 * 86400000);
  const d2End = new Date(d2.getTime() + 48 * 60000);
  const pushSets: WorkoutSetItem[] = [
    buildSet(benchPress, 1, 'WARMUP', 40, 10, 6.0, false),
    buildSet(benchPress, 2, 'NORMAL', 60, 8, 8.0, true),
    buildSet(benchPress, 3, 'NORMAL', 62.5, 7, 8.5, true),
    buildSet(inclineDbPress, 1, 'NORMAL', 18, 10, 8.0, true),
    buildSet(inclineDbPress, 2, 'NORMAL', 18, 9, 8.5, false),
    buildSet(lateralRaise, 1, 'NORMAL', 8, 15, 8.5, true)
  ];

  const calcVol = (sets: WorkoutSetItem[]) =>
    round2(sets.reduce((acc, s) => acc + s.weightKg * s.reps, 0));

  state.sessions.push(
    {
      id: state.nextIds.session++,
      routineId: pushRoutine.id,
      name: pushRoutine.name,
      startTime: toIsoLocal(d2),
      endTime: toIsoLocal(d2End),
      durationSeconds: 2880,
      totalVolume: calcVol(pushSets),
      sets: pushSets
    },
    {
      id: state.nextIds.session++,
      routineId: pullRoutine.id,
      name: pullRoutine.name,
      startTime: toIsoLocal(d4),
      endTime: toIsoLocal(d4End),
      durationSeconds: 3120,
      totalVolume: calcVol(pullSets),
      sets: pullSets
    }
  );

  const d14 = new Date(now.getTime() - 14 * 86400000);
  const d7 = new Date(now.getTime() - 7 * 86400000);
  state.bodyMetrics.push(
    { id: state.nextIds.bodyMetric++, recordDate: toDateOnly(d14), weightKg: 54.2, notes: '增肌期起点' },
    { id: state.nextIds.bodyMetric++, recordDate: toDateOnly(d7), weightKg: 54.8, notes: '练后全脂奶+乳清蛋白补充' },
    { id: state.nextIds.bodyMetric++, recordDate: toDateOnly(now), weightKg: 55.3, notes: '状态稳定，训练容量稳步提升' }
  );

  return state;
}

function loadState(): LocalDbState {
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDbState;
      if (parsed && parsed.initialized && Array.isArray(parsed.exercises)) {
        return parsed;
      }
    }
  } catch {
    // 忽略损坏数据，回退重新初始化
  }
  const seeded = buildSeedState();
  saveState(seeded);
  return seeded;
}

function saveState(state: LocalDbState): void {
  window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(state));
}

function escapeCsv(val?: string | null): string {
  if (!val) return '';
  const needQuotes = val.includes(',') || val.includes('"') || val.includes('\n') || val.includes('\r');
  const escaped = val.replace(/"/g, '""');
  return needQuotes ? `"${escaped}"` : escaped;
}

export const localDb = {
  resetToSeed(): void {
    const seeded = buildSeedState();
    saveState(seeded);
  },

  getExercises(muscleGroup?: string, keyword?: string): Exercise[] {
    const state = loadState();
    const hasGroup = Boolean(muscleGroup && muscleGroup.trim() && muscleGroup.toUpperCase() !== 'ALL');
    const hasKey = Boolean(keyword && keyword.trim());
    const keyLower = (keyword || '').trim().toLowerCase();

    return state.exercises.filter((ex) => {
      const matchG = !hasGroup || ex.muscleGroup.toUpperCase() === muscleGroup!.toUpperCase();
      const matchK = !hasKey || ex.name.toLowerCase().includes(keyLower);
      return matchG && matchK;
    });
  },

  createExercise(payload: {
    name: string;
    muscleGroup: string;
    equipment: string;
    notes?: string;
  }): Exercise {
    const state = loadState();
    const nameTrimmed = payload.name.trim();
    if (state.exercises.some((e) => e.name.toLowerCase() === nameTrimmed.toLowerCase())) {
      throw new Error('该动作名称已存在');
    }
    const created: Exercise = {
      id: state.nextIds.exercise++,
      name: nameTrimmed,
      muscleGroup: normalizeMuscleGroup(payload.muscleGroup),
      equipment: (payload.equipment || 'DUMBBELL').toUpperCase(),
      isCustom: true,
      notes: payload.notes
    };
    state.exercises.push(created);
    saveState(state);
    return created;
  },

  getLastPerformance(exerciseId: number): WorkoutSetItem[] {
    const state = loadState();
    const sorted = [...state.sessions].sort((a, b) => b.startTime.localeCompare(a.startTime));
    for (const s of sorted) {
      const matched = s.sets
        .filter((st) => (st.exercise?.id ?? st.exerciseId) === exerciseId && st.completed)
        .sort((a, b) => a.setOrder - b.setOrder);
      if (matched.length > 0) {
        return matched;
      }
    }
    return [];
  },

  getExerciseProgress(
    exerciseId: number
  ): Array<{ date: string; max1rm: number; maxWeight: number }> {
    const state = loadState();
    const chronological = [...state.sessions].sort((a, b) => a.startTime.localeCompare(b.startTime));
    const points: Array<{ date: string; max1rm: number; maxWeight: number }> = [];

    for (const s of chronological) {
      const matched = s.sets.filter(
        (st) => (st.exercise?.id ?? st.exerciseId) === exerciseId && st.completed
      );
      if (matched.length === 0) continue;
      let max1rm = 0;
      let maxWeight = 0;
      for (const st of matched) {
        const est = st.estimated1rm ?? calculateEstimated1RM(st.weightKg, st.reps);
        if (est > max1rm) max1rm = est;
        if (st.weightKg > maxWeight) maxWeight = st.weightKg;
      }
      points.push({
        date: formatMonthDay(s.startTime),
        max1rm: round2(max1rm),
        maxWeight: round2(maxWeight)
      });
    }
    return points;
  },

  getRoutines(): WorkoutRoutine[] {
    const state = loadState();
    return [...state.routines].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  createRoutine(payload: {
    name: string;
    description?: string;
    exercises: Array<{
      exerciseId: number;
      targetSets: number;
      targetReps: string;
      restSeconds: number;
    }>;
  }): WorkoutRoutine {
    const state = loadState();
    const routineExercises = payload.exercises.map((item, idx) => {
      const ex = state.exercises.find((e) => e.id === item.exerciseId);
      if (!ex) throw new Error(`Exercise not found: ${item.exerciseId}`);
      return {
        id: state.nextIds.routineExercise++,
        exercise: ex,
        orderIndex: idx,
        targetSets: item.targetSets || 3,
        targetReps: item.targetReps || '8-12',
        restSeconds: item.restSeconds || 90
      };
    });

    const created: WorkoutRoutine = {
      id: state.nextIds.routine++,
      name: payload.name.trim(),
      description: payload.description,
      createdAt: toIsoLocal(new Date()),
      exercises: routineExercises
    };
    state.routines.unshift(created);
    saveState(state);
    return created;
  },

  deleteRoutine(id: number): void {
    const state = loadState();
    state.routines = state.routines.filter((r) => r.id !== id);
    saveState(state);
  },

  getWorkouts(): WorkoutSession[] {
    const state = loadState();
    return [...state.sessions].sort((a, b) => b.startTime.localeCompare(a.startTime));
  },

  saveWorkout(payload: {
    routineId?: number;
    name: string;
    durationSeconds: number;
    notes?: string;
    sets: Array<{
      exerciseId: number;
      setOrder: number;
      setType: string;
      weightKg: number;
      reps: number;
      rpe?: number;
      completed: boolean;
    }>;
  }): WorkoutSession {
    const state = loadState();
    const endDate = new Date();
    const duration = payload.durationSeconds || 2700;
    const startDate = new Date(endDate.getTime() - duration * 1000);

    // 预计算历史最高 1RM 缓存
    const max1rmCache = new Map<number, number>();
    for (const s of state.sessions) {
      for (const st of s.sets) {
        if (!st.completed) continue;
        const exId = st.exercise?.id ?? st.exerciseId;
        if (!exId) continue;
        const est = st.estimated1rm ?? calculateEstimated1RM(st.weightKg, st.reps);
        if (est > (max1rmCache.get(exId) ?? 0)) {
          max1rmCache.set(exId, est);
        }
      }
    }

    let totalVolume = 0;
    const builtSets: WorkoutSetItem[] = [];

    for (const setReq of payload.sets) {
      const exercise = state.exercises.find((e) => e.id === setReq.exerciseId);
      if (!exercise) continue;

      const completed = Boolean(setReq.completed);
      const setType = normalizeSetType(setReq.setType);
      const est1rm = completed ? calculateEstimated1RM(setReq.weightKg, setReq.reps) : 0;
      const prevMax = max1rmCache.get(exercise.id) ?? 0;

      let isPr = false;
      if (completed && setType !== 'WARMUP' && est1rm > prevMax) {
        isPr = true;
        max1rmCache.set(exercise.id, est1rm);
      }

      if (completed) {
        totalVolume += setReq.weightKg * setReq.reps;
      }

      builtSets.push({
        id: state.nextIds.set++,
        exercise,
        exerciseId: exercise.id,
        setOrder: setReq.setOrder,
        setType,
        weightKg: setReq.weightKg,
        reps: setReq.reps,
        rpe: setReq.rpe,
        estimated1rm: est1rm,
        isPr,
        completed
      });
    }

    const session: WorkoutSession = {
      id: state.nextIds.session++,
      routineId: payload.routineId,
      name: payload.name.trim() || '力量训练',
      startTime: toIsoLocal(startDate),
      endTime: toIsoLocal(endDate),
      durationSeconds: duration,
      totalVolume: round2(totalVolume),
      notes: payload.notes,
      sets: builtSets
    };

    state.sessions.unshift(session);
    saveState(state);
    return session;
  },

  getStats(): StatsResponse {
    const sessions = this.getWorkouts();
    const totalVolumeKg = round2(sessions.reduce((sum, s) => sum + (s.totalVolume || 0), 0));
    const totalPrs = sessions.reduce(
      (sum, s) => sum + s.sets.filter((st) => Boolean(st.isPr)).length,
      0
    );

    const chronological = [...sessions].reverse();
    const volumeTrend = chronological.map((s) => ({
      date: formatMonthDay(s.startTime),
      workoutName: s.name,
      volume: s.totalVolume
    }));

    return {
      totalWorkouts: sessions.length,
      totalVolumeKg,
      totalPrs,
      volumeTrend
    };
  },

  getWeeklyMuscleVolume(rawDays: 7 | 28 = 7): WeeklyMuscleVolumeResponse {
    const days = rawDays === 28 ? 28 : 7;
    const weeks = days / 7;
    const cutoffMs = Date.now() - days * 86400000;

    const setCounts: Record<ConcreteMuscleGroup, number> = {
      CHEST: 0,
      BACK: 0,
      SHOULDERS: 0,
      LEGS: 0,
      ARMS: 0,
      CORE: 0
    };
    const volumeByGroup: Record<ConcreteMuscleGroup, number> = {
      CHEST: 0,
      BACK: 0,
      SHOULDERS: 0,
      LEGS: 0,
      ARMS: 0,
      CORE: 0
    };

    const sessions = this.getWorkouts().filter((s) => new Date(s.startTime).getTime() >= cutoffMs);

    let totalWorkingSets = 0;
    for (const s of sessions) {
      for (const st of s.sets) {
        if (!st.completed || st.setType === 'WARMUP') continue;
        const g = st.exercise?.muscleGroup;
        if (!g || !(g in setCounts)) continue;
        setCounts[g] += 1;
        volumeByGroup[g] += (st.weightKg || 0) * (st.reps || 0);
        totalWorkingSets += 1;
      }
    }

    const lowGroups: string[] = [];
    const highGroups: string[] = [];
    const muscles: MuscleVolumeItem[] = CANONICAL_GROUPS.map((group) => {
      const workingSets = setCounts[group];
      const weeklyAvgSets = round1(workingSets / weeks);
      const label = MUSCLE_GROUP_LABELS[group];

      let status: VolumeStatus;
      let advice: string;
      if (weeklyAvgSets < 6) {
        status = 'LOW';
        advice = '低于最低有效容量（MEV），建议本周补充 1~2 个动作达到 8~12 组';
        lowGroups.push(label);
      } else if (weeklyAvgSets < 10) {
        status = 'MAINTENANCE';
        advice = '处于维持/起步区间，增肌期可逐步增加至 10~16 组';
      } else if (weeklyAvgSets <= 20) {
        status = 'OPTIMAL';
        advice = '处于黄金增肌容量区间（MAV），保持渐进超负荷即可';
      } else {
        status = 'HIGH';
        advice = '接近最大可恢复容量（MRV），注意关节与睡眠恢复，必要时安排减载';
        highGroups.push(label);
      }

      return {
        muscleGroup: group,
        label,
        workingSets,
        weeklyAvgSets,
        totalVolumeKg: round1(volumeByGroup[group]),
        status,
        recommendedRange: '10-20 组/周',
        advice
      };
    });

    const weeklyAvgTotalSets = round1(totalWorkingSets / weeks);
    let overallAdvice = '';
    if (totalWorkingSets === 0) {
      overallAdvice = `近 ${days} 天暂无有效正式组记录，先从推拉模板开始本周第一次训练吧！`;
    } else if (highGroups.length > 0) {
      overallAdvice = `${highGroups.join('、')} 周容量偏高，请注意疲劳管理与睡眠恢复，避免过度训练。`;
    } else {
      const chestAvg = muscles.find((m) => m.muscleGroup === 'CHEST')?.weeklyAvgSets ?? 0;
      const backAvg = muscles.find((m) => m.muscleGroup === 'BACK')?.weeklyAvgSets ?? 0;
      if (chestAvg > 0 && backAvg === 0) {
        overallAdvice = '近期推类（胸部）容量明显高于拉类（背部），建议尽快安排一次背部拉日训练以维持肩背体态平衡。';
      } else if (lowGroups.length > 0) {
        overallAdvice = `当前 ${lowGroups.join('、')} 刺激组数偏低，下次训练可优先补足这些薄弱肌群。`;
      } else {
        overallAdvice = '各主要肌群容量分布均衡且处于高效增肌区间，继续稳步推进重量或次数！';
      }
    }

    return {
      days,
      totalWorkingSets,
      weeklyAvgTotalSets,
      overallAdvice,
      muscles
    };
  },

  getBodyMetrics(): BodyMetric[] {
    const state = loadState();
    return [...state.bodyMetrics].sort((a, b) => a.recordDate.localeCompare(b.recordDate));
  },

  saveBodyMetric(payload: BodyMetric): BodyMetric {
    const state = loadState();
    const existing = state.bodyMetrics.find((m) => m.recordDate === payload.recordDate);
    if (existing) {
      existing.weightKg = payload.weightKg;
      existing.bodyFatPct = payload.bodyFatPct;
      existing.notes = payload.notes;
      saveState(state);
      return existing;
    }
    const created: BodyMetric = {
      id: state.nextIds.bodyMetric++,
      recordDate: payload.recordDate,
      weightKg: payload.weightKg,
      bodyFatPct: payload.bodyFatPct,
      notes: payload.notes
    };
    state.bodyMetrics.push(created);
    saveState(state);
    return created;
  },

  exportJsonBackup(): Blob {
    const state = loadState();
    const payload = {
      version: '1.0',
      exportedAt: toIsoLocal(new Date()),
      exercises: state.exercises.map((ex) => ({
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        equipment: ex.equipment,
        isCustom: ex.isCustom,
        notes: ex.notes
      })),
      routines: this.getRoutines().map((rt) => ({
        name: rt.name,
        description: rt.description,
        createdAt: rt.createdAt,
        exercises: rt.exercises.map((re) => ({
          exerciseName: re.exercise.name,
          muscleGroup: re.exercise.muscleGroup,
          equipment: re.exercise.equipment,
          orderIndex: re.orderIndex,
          targetSets: re.targetSets,
          targetReps: re.targetReps,
          restSeconds: re.restSeconds
        }))
      })),
      workouts: this.getWorkouts().map((ws) => ({
        name: ws.name,
        startTime: ws.startTime,
        endTime: ws.endTime,
        durationSeconds: ws.durationSeconds,
        totalVolume: ws.totalVolume,
        notes: ws.notes,
        sets: ws.sets.map((st) => ({
          exerciseName: st.exercise?.name ?? '',
          muscleGroup: st.exercise?.muscleGroup ?? 'CHEST',
          equipment: st.exercise?.equipment ?? 'BARBELL',
          setOrder: st.setOrder,
          setType: st.setType,
          weightKg: st.weightKg,
          reps: st.reps,
          rpe: st.rpe,
          estimated1rm: st.estimated1rm,
          isPr: st.isPr,
          completed: st.completed
        }))
      })),
      bodyMetrics: this.getBodyMetrics().map((bm) => ({
        recordDate: bm.recordDate,
        weightKg: bm.weightKg,
        bodyFatPct: bm.bodyFatPct,
        notes: bm.notes
      }))
    };

    return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  },

  exportCsvWorkouts(): Blob {
    const lines: string[] = [
      '\uFEFF训练日期,训练名称,训练时长(分钟),动作名称,主练肌群,器械类型,组序号,组类型,重量(kg),次数,RPE,预估1RM(kg),是否PR,训练备注'
    ];
    for (const s of this.getWorkouts()) {
      const dateStr = s.startTime.replace('T', ' ').slice(0, 16);
      const durationMin = Math.round((s.durationSeconds || 0) / 60);
      for (const st of s.sets) {
        lines.push(
          [
            escapeCsv(dateStr),
            escapeCsv(s.name),
            String(durationMin),
            escapeCsv(st.exercise?.name ?? ''),
            escapeCsv(st.exercise?.muscleGroup ?? ''),
            escapeCsv(st.exercise?.equipment ?? ''),
            String(st.setOrder ?? 1),
            escapeCsv(st.setType),
            String(st.weightKg ?? 0),
            String(st.reps ?? 0),
            st.rpe != null ? String(st.rpe) : '',
            String(st.estimated1rm ?? 0),
            st.isPr ? 'PR' : '',
            escapeCsv(s.notes)
          ].join(',')
        );
      }
    }
    return new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
  },

  importJsonBackup(raw: unknown, mode: 'MERGE' | 'OVERWRITE' = 'MERGE'): ImportSummary {
    if (!raw || typeof raw !== 'object') {
      throw new Error('无效的备份文件格式');
    }
    const payload = raw as {
      exercises?: Array<{ name?: string; muscleGroup?: string; equipment?: string; isCustom?: boolean; notes?: string }>;
      routines?: Array<{
        name?: string;
        description?: string;
        createdAt?: string;
        exercises?: Array<{
          exerciseName?: string;
          muscleGroup?: string;
          equipment?: string;
          orderIndex?: number;
          targetSets?: number;
          targetReps?: string;
          restSeconds?: number;
        }>;
      }>;
      workouts?: Array<{
        name?: string;
        startTime?: string;
        endTime?: string;
        durationSeconds?: number;
        totalVolume?: number;
        notes?: string;
        sets?: Array<{
          exerciseName?: string;
          muscleGroup?: string;
          equipment?: string;
          setOrder?: number;
          setType?: string;
          weightKg?: number;
          reps?: number;
          rpe?: number;
          estimated1rm?: number;
          isPr?: boolean;
          completed?: boolean;
        }>;
      }>;
      bodyMetrics?: Array<{
        recordDate?: string;
        weightKg?: number;
        bodyFatPct?: number;
        notes?: string;
      }>;
    };

    const overwrite = mode === 'OVERWRITE';
    const state: LocalDbState = overwrite
      ? {
          initialized: true,
          nextIds: { exercise: 1, routine: 1, routineExercise: 1, session: 1, set: 1, bodyMetric: 1 },
          exercises: [],
          routines: [],
          sessions: [],
          bodyMetrics: []
        }
      : loadState();

    const exMap = new Map<string, Exercise>();
    for (const ex of state.exercises) {
      exMap.set(ex.name.trim().toLowerCase(), ex);
    }

    const resolveOrCreateEx = (name?: string, muscleGroup?: string, equipment?: string): Exercise | null => {
      if (!name || !name.trim()) return null;
      const key = name.trim().toLowerCase();
      const hit = exMap.get(key);
      if (hit) return hit;
      const created: Exercise = {
        id: state.nextIds.exercise++,
        name: name.trim(),
        muscleGroup: normalizeMuscleGroup(muscleGroup),
        equipment: (equipment || 'BARBELL').toUpperCase(),
        isCustom: true
      };
      state.exercises.push(created);
      exMap.set(key, created);
      return created;
    };

    let exercisesImported = 0;
    for (const eb of payload.exercises ?? []) {
      if (!eb.name || !eb.name.trim()) continue;
      const key = eb.name.trim().toLowerCase();
      if (!exMap.has(key)) {
        const created: Exercise = {
          id: state.nextIds.exercise++,
          name: eb.name.trim(),
          muscleGroup: normalizeMuscleGroup(eb.muscleGroup),
          equipment: (eb.equipment || 'BARBELL').toUpperCase(),
          isCustom: eb.isCustom ?? true,
          notes: eb.notes
        };
        state.exercises.push(created);
        exMap.set(key, created);
        exercisesImported++;
      }
    }

    const existingRoutineNames = new Set(state.routines.map((r) => r.name.trim().toLowerCase()));
    let routinesImported = 0;
    for (const rb of payload.routines ?? []) {
      if (!rb.name || !rb.name.trim()) continue;
      const rKey = rb.name.trim().toLowerCase();
      if (!overwrite && existingRoutineNames.has(rKey)) continue;

      const exList = (rb.exercises ?? [])
        .map((reb, idx) => {
          const ex = resolveOrCreateEx(reb.exerciseName, reb.muscleGroup, reb.equipment);
          if (!ex) return null;
          return {
            id: state.nextIds.routineExercise++,
            exercise: ex,
            orderIndex: reb.orderIndex ?? idx,
            targetSets: reb.targetSets ?? 3,
            targetReps: reb.targetReps ?? '8-12',
            restSeconds: reb.restSeconds ?? 90
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      state.routines.push({
        id: state.nextIds.routine++,
        name: rb.name.trim(),
        description: rb.description,
        createdAt: rb.createdAt || toIsoLocal(new Date()),
        exercises: exList
      });
      existingRoutineNames.add(rKey);
      routinesImported++;
    }

    const fp = (name: string, start: string) => `${name.trim().toLowerCase()}|${start.slice(0, 16)}`;
    const existingWorkoutKeys = new Set(state.sessions.map((s) => fp(s.name, s.startTime)));
    let workoutsImported = 0;

    const sortedWorkouts = [...(payload.workouts ?? [])].sort((a, b) =>
      (a.startTime || '').localeCompare(b.startTime || '')
    );

    for (const wb of sortedWorkouts) {
      if (!wb.name || !wb.name.trim()) continue;
      const startTime = wb.startTime || toIsoLocal(new Date());
      const key = fp(wb.name, startTime);
      if (!overwrite && existingWorkoutKeys.has(key)) continue;

      const durationSeconds = wb.durationSeconds ?? 2700;
      const endTime =
        wb.endTime || toIsoLocal(new Date(new Date(startTime).getTime() + durationSeconds * 1000));

      let totalVol = 0;
      const sets: WorkoutSetItem[] = [];
      (wb.sets ?? []).forEach((sb, idx) => {
        const ex = resolveOrCreateEx(sb.exerciseName, sb.muscleGroup, sb.equipment);
        if (!ex) return;
        const weightKg = Number(sb.weightKg) || 0;
        const reps = Number(sb.reps) || 0;
        const completed = sb.completed ?? true;
        const est1rm =
          sb.estimated1rm != null
            ? Number(sb.estimated1rm)
            : completed
            ? calculateEstimated1RM(weightKg, reps)
            : 0;
        if (completed) totalVol += weightKg * reps;

        sets.push({
          id: state.nextIds.set++,
          exercise: ex,
          exerciseId: ex.id,
          setOrder: sb.setOrder ?? idx + 1,
          setType: normalizeSetType(sb.setType),
          weightKg,
          reps,
          rpe: sb.rpe,
          estimated1rm: est1rm,
          isPr: Boolean(sb.isPr),
          completed
        });
      });

      state.sessions.push({
        id: state.nextIds.session++,
        name: wb.name.trim(),
        startTime,
        endTime,
        durationSeconds,
        totalVolume: wb.totalVolume != null ? round2(Number(wb.totalVolume)) : round2(totalVol),
        notes: wb.notes,
        sets
      });
      existingWorkoutKeys.add(key);
      workoutsImported++;
    }

    let bodyMetricsImported = 0;
    for (const bmb of payload.bodyMetrics ?? []) {
      if (!bmb.recordDate || bmb.weightKg == null) continue;
      const hit = state.bodyMetrics.find((m) => m.recordDate === bmb.recordDate);
      if (hit) {
        hit.weightKg = Number(bmb.weightKg);
        hit.bodyFatPct = bmb.bodyFatPct != null ? Number(bmb.bodyFatPct) : undefined;
        hit.notes = bmb.notes;
      } else {
        state.bodyMetrics.push({
          id: state.nextIds.bodyMetric++,
          recordDate: bmb.recordDate,
          weightKg: Number(bmb.weightKg),
          bodyFatPct: bmb.bodyFatPct != null ? Number(bmb.bodyFatPct) : undefined,
          notes: bmb.notes
        });
      }
      bodyMetricsImported++;
    }

    saveState(state);
    return {
      mode,
      exercisesImported,
      routinesImported,
      workoutsImported,
      bodyMetricsImported
    };
  }
};
