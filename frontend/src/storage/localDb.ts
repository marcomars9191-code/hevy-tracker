import {
  BodyMetric,
  Exercise,
  MuscleGroup,
  MuscleVolumeItem,
  StatsResponse,
  VolumeStatus,
  WeeklyMuscleVolumeResponse,
  WorkoutRoutine,
  WorkoutSession
} from '../types/workout';
import { getBuiltInGuidePatch, getDefaultMusclesForGroup } from '../data/exerciseGuides';

const STORAGE_KEY = 'hevy_tracker_local_db_v1';

interface LocalDbState {
  version: number;
  initialized: boolean;
  nextIds: {
    exercise: number;
    routine: number;
    routineExercise: number;
    workout: number;
    workoutSet: number;
    bodyMetric: number;
  };
  exercises: Exercise[];
  routines: WorkoutRoutine[];
  workouts: WorkoutSession[];
  bodyMetrics: BodyMetric[];
}

function buildSeedExercise(
  id: number,
  name: string,
  muscleGroup: Exclude<MuscleGroup, 'ALL'>,
  equipment: string,
  notes: string
): Exercise {
  const guide = getBuiltInGuidePatch(name);
  const defaults = getDefaultMusclesForGroup(muscleGroup);
  return {
    id,
    name,
    muscleGroup,
    equipment,
    isCustom: false,
    notes,
    datasetId: guide?.datasetId,
    imageUrl: guide?.imageUrl,
    gifUrl: guide?.gifUrl,
    primaryMuscles: guide?.primaryMuscles ?? defaults.primary,
    secondaryMuscles: guide?.secondaryMuscles ?? defaults.secondary,
    instructions: guide?.instructions ?? [],
    tips: guide?.tips ?? [],
    attribution: guide?.attribution
  };
}

function defaultExercises(): Exercise[] {
  return [
    buildSeedExercise(1, '杠铃平板卧推', 'CHEST', 'BARBELL', '经典胸肌复合动作，注意肩胛收紧下沉。'),
    buildSeedExercise(2, '上斜哑铃卧推', 'CHEST', 'DUMBBELL', '针对上胸锁骨部，凳角建议 30 度左右。'),
    buildSeedExercise(3, '龙门架绳索夹胸', 'CHEST', 'CABLE', '孤立拉伸与顶峰收缩胸肌中缝。'),
    buildSeedExercise(4, '上斜凳胸部支撑划船', 'BACK', 'DUMBBELL', '减少下背代偿，精准刺激中上背与背阔肌。'),
    buildSeedExercise(5, '坐姿绳索划船', 'BACK', 'CABLE', '保持胸椎挺直，拉向肚脐附近。'),
    buildSeedExercise(6, '单臂高位下拉', 'BACK', 'CABLE', '纠正左右背部发力不平衡，强化背阔肌下沿。'),
    buildSeedExercise(7, '引体向上', 'BACK', 'BODYWEIGHT', '自重背部王牌动作，优先启动肩胛下压。'),
    buildSeedExercise(8, '站姿杠铃推举', 'SHOULDERS', 'BARBELL', '强化三角肌前束与核心稳定。'),
    buildSeedExercise(9, '哑铃侧平举', 'SHOULDERS', 'DUMBBELL', '针对三角肌中束，避免耸肩借力。'),
    buildSeedExercise(10, '绳索面拉', 'SHOULDERS', 'CABLE', '强化三角肌后束与肩袖肌群，改善圆肩。'),
    buildSeedExercise(11, '杠铃深蹲', 'LEGS', 'BARBELL', '下肢力量基石，保持核心绷紧膝盖对准脚尖。'),
    buildSeedExercise(12, '罗马尼亚硬拉 (RDL)', 'LEGS', 'BARBELL', '主打屈髋铰链，强化腘绳肌与臀大肌。'),
    buildSeedExercise(13, '坐姿腿屈伸', 'LEGS', 'MACHINE', '孤立刺激股四头肌，控制离心下放。'),
    buildSeedExercise(14, '杠铃弯举', 'ARMS', 'BARBELL', '固定大臂位置，避免甩腰借力。'),
    buildSeedExercise(15, '绳索下压', 'ARMS', 'CABLE', '强化肱三头肌，底端可稍作停顿。'),
    buildSeedExercise(16, '悬垂举腿', 'CORE', 'BODYWEIGHT', '卷动骨盆抬腿，而非单纯屈髋。')
  ];
}

function createCleanState(): LocalDbState {
  return {
    version: 3,
    initialized: true,
    nextIds: {
      exercise: 17,
      routine: 1,
      routineExercise: 1,
      workout: 1,
      workoutSet: 1,
      bodyMetric: 1
    },
    exercises: defaultExercises(),
    routines: [],
    workouts: [],
    bodyMetrics: []
  };
}

/**
 * 非破坏性自动补全升级：为老版本本地数据库中缺少图解、肌群解剖图、
 * 训练步骤或注意事项的动作补全默认数据，绝不覆盖用户自定义内容。
 */
function enrichExistingExercises(state: LocalDbState): boolean {
  let changed = false;
  for (const ex of state.exercises) {
    const guide = getBuiltInGuidePatch(ex.name);
    if (guide) {
      if (!ex.datasetId && guide.datasetId) {
        ex.datasetId = guide.datasetId;
        changed = true;
      }
      if (!ex.imageUrl && guide.imageUrl) {
        ex.imageUrl = guide.imageUrl;
        changed = true;
      }
      if (!ex.gifUrl && guide.gifUrl) {
        ex.gifUrl = guide.gifUrl;
        changed = true;
      }
      if ((!ex.primaryMuscles || ex.primaryMuscles.length === 0) && guide.primaryMuscles.length > 0) {
        ex.primaryMuscles = [...guide.primaryMuscles];
        changed = true;
      }
      if ((!ex.secondaryMuscles || ex.secondaryMuscles.length === 0) && guide.secondaryMuscles.length > 0) {
        ex.secondaryMuscles = [...guide.secondaryMuscles];
        changed = true;
      }
      if ((!ex.instructions || ex.instructions.length === 0) && guide.instructions.length > 0) {
        ex.instructions = [...guide.instructions];
        changed = true;
      }
      if ((!ex.tips || ex.tips.length === 0) && guide.tips.length > 0) {
        ex.tips = [...guide.tips];
        changed = true;
      }
      if (!ex.attribution && guide.attribution) {
        ex.attribution = guide.attribution;
        changed = true;
      }
    } else if (!ex.primaryMuscles || ex.primaryMuscles.length === 0) {
      const defaults = getDefaultMusclesForGroup(ex.muscleGroup);
      ex.primaryMuscles = defaults.primary;
      ex.secondaryMuscles = ex.secondaryMuscles?.length ? ex.secondaryMuscles : defaults.secondary;
      changed = true;
    }
  }
  if (state.version < 3) {
    state.version = 3;
    changed = true;
  }
  return changed;
}

function loadState(): LocalDbState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const clean = createCleanState();
      saveState(clean);
      return clean;
    }
    const parsed = JSON.parse(raw) as LocalDbState;
    if (!parsed || !Array.isArray(parsed.exercises)) {
      const clean = createCleanState();
      saveState(clean);
      return clean;
    }
    if (enrichExistingExercises(parsed)) {
      saveState(parsed);
    }
    return parsed;
  } catch {
    const clean = createCleanState();
    saveState(clean);
    return clean;
  }
}

function saveState(state: LocalDbState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function computeE1rm(weightKg: number, reps: number): number {
  if (!weightKg || weightKg <= 0 || !reps || reps <= 0) return 0;
  return Number((weightKg * (1 + reps / 30)).toFixed(2));
}

function getPreviousMap(workouts: WorkoutSession[], excludeWorkoutId?: number): Map<number, Map<number, string>> {
  const map = new Map<number, Map<number, string>>();
  const sorted = [...workouts]
    .filter((w) => w.id !== excludeWorkoutId)
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  for (const w of sorted) {
    const seenEx = new Set<number>();
    for (const s of w.sets) {
      const exId = s.exercise?.id ?? s.exerciseId;
      if (!exId || !s.completed || s.setType === 'WARMUP') continue;
      if (!map.has(exId)) {
        map.set(exId, new Map<number, string>());
      }
      const orderMap = map.get(exId)!;
      if (!orderMap.has(s.setOrder)) {
        orderMap.set(s.setOrder, `${Number(s.weightKg)}kg × ${s.reps}`);
      }
      seenEx.add(exId);
    }
    if (seenEx.size > 0 && sorted.indexOf(w) > 30) break;
  }
  return map;
}

function enrichWorkoutSets(state: LocalDbState, workout: WorkoutSession): WorkoutSession {
  const prevMap = getPreviousMap(state.workouts, workout.id);
  const exMap = new Map(state.exercises.map((e) => [e.id, e]));
  return {
    ...workout,
    sets: workout.sets.map((s) => {
      const exId = s.exercise?.id ?? s.exerciseId;
      const exercise = (exId ? exMap.get(exId) : undefined) || s.exercise;
      return {
        ...s,
        exercise,
        exerciseId: exId,
        previousText: exId ? prevMap.get(exId)?.get(s.setOrder) : undefined
      };
    })
  };
}

export const localDb = {
  getExercises(muscleGroup?: MuscleGroup, query?: string): Exercise[] {
    const state = loadState();
    return state.exercises.filter((ex) => {
      if (muscleGroup && muscleGroup !== 'ALL' && ex.muscleGroup !== muscleGroup) return false;
      if (query && query.trim()) {
        const q = query.trim().toLowerCase();
        const matchName = ex.name.toLowerCase().includes(q);
        const matchEquip = ex.equipment.toLowerCase().includes(q);
        const matchNotes = (ex.notes || '').toLowerCase().includes(q);
        if (!matchName && !matchEquip && !matchNotes) return false;
      }
      return true;
    });
  },

  createExercise(payload: {
    name: string;
    muscleGroup: Exclude<MuscleGroup, 'ALL'>;
    equipment: string;
    notes?: string;
    datasetId?: string;
    imageUrl?: string;
    gifUrl?: string;
    primaryMuscles?: Exercise['primaryMuscles'];
    secondaryMuscles?: Exercise['secondaryMuscles'];
    instructions?: string[];
    tips?: string[];
    attribution?: string;
  }): Exercise {
    const state = loadState();
    const defaults = getDefaultMusclesForGroup(payload.muscleGroup);
    const created: Exercise = {
      id: state.nextIds.exercise++,
      name: payload.name.trim(),
      muscleGroup: payload.muscleGroup,
      equipment: payload.equipment,
      isCustom: true,
      notes: payload.notes?.trim() || '',
      datasetId: payload.datasetId,
      imageUrl: payload.imageUrl,
      gifUrl: payload.gifUrl,
      primaryMuscles:
        payload.primaryMuscles && payload.primaryMuscles.length > 0
          ? payload.primaryMuscles
          : defaults.primary,
      secondaryMuscles: payload.secondaryMuscles ?? defaults.secondary,
      instructions: payload.instructions ?? [],
      tips: payload.tips ?? [],
      attribution: payload.attribution
    };
    state.exercises.push(created);
    saveState(state);
    return created;
  },

  updateExercise(id: number, patch: Partial<Omit<Exercise, 'id'>>): Exercise {
    const state = loadState();
    const target = state.exercises.find((e) => e.id === id);
    if (!target) {
      throw new Error('未找到该动作');
    }
    const updated: Exercise = {
      ...target,
      ...patch,
      id: target.id
    };
    const idx = state.exercises.findIndex((e) => e.id === id);
    state.exercises[idx] = updated;
    // 同步更新模板中引用的动作对象，确保各处展示一致
    for (const r of state.routines) {
      for (const re of r.exercises) {
        if (re.exercise.id === id) {
          re.exercise = updated;
        }
      }
    }
    saveState(state);
    return updated;
  },

  bulkPatchExercises(patches: Array<{ id: number; patch: Partial<Omit<Exercise, 'id'>> }>): number {
    if (patches.length === 0) return 0;
    const state = loadState();
    let count = 0;
    const patchMap = new Map(patches.map((p) => [p.id, p.patch]));
    state.exercises = state.exercises.map((ex) => {
      const p = patchMap.get(ex.id);
      if (!p) return ex;
      count++;
      return { ...ex, ...p, id: ex.id };
    });
    const exMap = new Map(state.exercises.map((e) => [e.id, e]));
    for (const r of state.routines) {
      for (const re of r.exercises) {
        const refreshed = exMap.get(re.exercise.id);
        if (refreshed) re.exercise = refreshed;
      }
    }
    saveState(state);
    return count;
  },

  getRoutines(): WorkoutRoutine[] {
    const state = loadState();
    const exMap = new Map(state.exercises.map((e) => [e.id, e]));
    return state.routines.map((r) => ({
      ...r,
      exercises: r.exercises.map((re) => ({
        ...re,
        exercise: exMap.get(re.exercise.id) || re.exercise
      }))
    }));
  },

  createRoutine(payload: {
    name: string;
    description?: string;
    exercises: Array<{ exerciseId: number; targetSets: number; targetReps: string; restSeconds: number }>;
  }): WorkoutRoutine {
    const state = loadState();
    const exMap = new Map(state.exercises.map((e) => [e.id, e]));
    const routine: WorkoutRoutine = {
      id: state.nextIds.routine++,
      name: payload.name.trim(),
      description: payload.description?.trim() || '',
      createdAt: new Date().toISOString(),
      exercises: payload.exercises.map((item, idx) => {
        const ex = exMap.get(item.exerciseId);
        if (!ex) {
          throw new Error(`未找到动作 ID: ${item.exerciseId}`);
        }
        return {
          id: state.nextIds.routineExercise++,
          exercise: ex,
          orderIndex: idx + 1,
          targetSets: item.targetSets,
          targetReps: item.targetReps,
          restSeconds: item.restSeconds
        };
      })
    };
    state.routines.push(routine);
    saveState(state);
    return routine;
  },

  deleteRoutine(id: number) {
    const state = loadState();
    state.routines = state.routines.filter((r) => r.id !== id);
    saveState(state);
  },

  getWorkouts(): WorkoutSession[] {
    const state = loadState();
    return [...state.workouts]
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime())
      .map((w) => enrichWorkoutSets(state, w));
  },

  createWorkout(payload: {
    routineId?: number;
    name: string;
    startTime: string;
    endTime: string;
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
    const exMap = new Map(state.exercises.map((e) => [e.id, e]));

    const historicalMax = new Map<number, number>();
    for (const w of state.workouts) {
      for (const s of w.sets) {
        const exId = s.exercise?.id ?? s.exerciseId;
        if (!exId || !s.completed || s.setType === 'WARMUP') continue;
        const e1 = s.estimated1rm ?? computeE1rm(s.weightKg, s.reps);
        if (e1 > (historicalMax.get(exId) ?? 0)) {
          historicalMax.set(exId, e1);
        }
      }
    }

    let totalVolume = 0;
    const savedSets = payload.sets.map((s) => {
      const ex = exMap.get(s.exerciseId);
      if (!ex) throw new Error(`未找到动作 ID: ${s.exerciseId}`);
      const e1rm = computeE1rm(s.weightKg, s.reps);
      let isPr = false;
      if (s.completed && s.setType !== 'WARMUP') {
        totalVolume += s.weightKg * s.reps;
        const prevBest = historicalMax.get(ex.id) ?? 0;
        if (e1rm > prevBest && e1rm > 0) {
          isPr = true;
          historicalMax.set(ex.id, e1rm);
        }
      }
      return {
        id: state.nextIds.workoutSet++,
        exercise: ex,
        exerciseId: ex.id,
        setOrder: s.setOrder,
        setType: s.setType as WorkoutSession['sets'][number]['setType'],
        weightKg: s.weightKg,
        reps: s.reps,
        rpe: s.rpe,
        estimated1rm: e1rm,
        isPr,
        completed: s.completed
      };
    });

    const session: WorkoutSession = {
      id: state.nextIds.workout++,
      routineId: payload.routineId,
      name: payload.name.trim(),
      startTime: payload.startTime,
      endTime: payload.endTime,
      durationSeconds: payload.durationSeconds,
      totalVolume: Number(totalVolume.toFixed(2)),
      notes: payload.notes || '',
      sets: savedSets
    };

    state.workouts.push(session);
    saveState(state);
    return enrichWorkoutSets(state, session);
  },

  deleteWorkout(id: number) {
    const state = loadState();
    state.workouts = state.workouts.filter((w) => w.id !== id);
    saveState(state);
  },

  getStats(): StatsResponse {
    const state = loadState();
    const sorted = [...state.workouts].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
    const totalVolumeKg = sorted.reduce((acc, w) => acc + (w.totalVolume || 0), 0);
    const totalPrs = sorted.reduce(
      (acc, w) => acc + w.sets.filter((s) => s.completed && s.isPr).length,
      0
    );
    const volumeTrend = sorted.slice(-15).map((w) => ({
      date: w.startTime.slice(5, 10),
      workoutName: w.name,
      volume: Number((w.totalVolume || 0).toFixed(2))
    }));
    return {
      totalWorkouts: sorted.length,
      totalVolumeKg: Number(totalVolumeKg.toFixed(2)),
      totalPrs,
      volumeTrend
    };
  },

  getMuscleVolume(days = 7): WeeklyMuscleVolumeResponse {
    const state = loadState();
    const safeDays = Math.min(Math.max(days, 1), 90);
    const weeks = safeDays / 7;
    const cutoff = Date.now() - safeDays * 86400000;

    const specs: Array<{
      group: Exclude<MuscleGroup, 'ALL'>;
      label: string;
      min: number;
      max: number;
      high: number;
    }> = [
      { group: 'CHEST', label: '胸部', min: 10, max: 20, high: 22 },
      { group: 'BACK', label: '背部', min: 10, max: 20, high: 22 },
      { group: 'SHOULDERS', label: '肩部', min: 8, max: 16, high: 18 },
      { group: 'LEGS', label: '腿部', min: 10, max: 20, high: 22 },
      { group: 'ARMS', label: '手臂', min: 6, max: 14, high: 18 },
      { group: 'CORE', label: '核心', min: 6, max: 12, high: 16 }
    ];

    const setCounts: Record<string, number> = {};
    const volCounts: Record<string, number> = {};
    for (const sp of specs) {
      setCounts[sp.group] = 0;
      volCounts[sp.group] = 0;
    }

    const exMap = new Map(state.exercises.map((e) => [e.id, e]));
    let totalWorkingSets = 0;

    for (const w of state.workouts) {
      if (new Date(w.startTime).getTime() < cutoff) continue;
      for (const s of w.sets) {
        if (!s.completed || s.setType === 'WARMUP') continue;
        const exId = s.exercise?.id ?? s.exerciseId;
        const g = (exId ? exMap.get(exId)?.muscleGroup : undefined) || s.exercise?.muscleGroup;
        if (!g) continue;
        setCounts[g] = (setCounts[g] || 0) + 1;
        volCounts[g] = (volCounts[g] || 0) + s.weightKg * s.reps;
        totalWorkingSets += 1;
      }
    }

    const muscles: MuscleVolumeItem[] = specs.map((sp) => {
      const ws = setCounts[sp.group] || 0;
      const avg = Number((ws / weeks).toFixed(1));
      const vol = Number((volCounts[sp.group] || 0).toFixed(1));
      let status: VolumeStatus;
      let advice: string;
      if (avg < 4) {
        status = 'LOW';
        advice = `当前周均容量偏低（${avg} 组），建议本周补充 1–2 次 ${sp.label} 训练（如增加 3–4 组复合动作）。`;
      } else if (avg < sp.min) {
        status = 'MAINTENANCE';
        advice = `处于维持区间（${avg} 组/周），若目标是增肌建议再补充 ${Math.max(1, Math.round(sp.min - avg))} 组。`;
      } else if (avg <= sp.high) {
        status = 'OPTIMAL';
        advice = `容量理想（${avg} 组/周），保持渐进超负荷与充足睡眠恢复即可。`;
      } else {
        status = 'HIGH';
        advice = `容量偏高（${avg} 组/周），留意酸痛与力量状态，必要时安排减载。`;
      }
      return {
        muscleGroup: sp.group,
        label: sp.label,
        workingSets: ws,
        weeklyAvgSets: avg,
        totalVolumeKg: vol,
        status,
        recommendedRange: `${sp.min}-${sp.max} 组/周`,
        advice
      };
    });

    const lowList = muscles.filter((m) => m.status === 'LOW').map((m) => m.label);
    const highList = muscles.filter((m) => m.status === 'HIGH').map((m) => m.label);
    const weeklyAvgTotal = Number((totalWorkingSets / weeks).toFixed(1));

    let overallAdvice: string;
    if (totalWorkingSets === 0) {
      overallAdvice = `最近 ${safeDays} 天还没有记录正式组数据，点击「开始训练」记下你的第一次训练吧！`;
    } else if (highList.length > 0 && lowList.length > 0) {
      overallAdvice = `最近 ${safeDays} 天周均完成 ${weeklyAvgTotal} 组正式组；${highList.join('、')}容量较高，注意恢复，同时可适度加强${lowList.join('、')}。`;
    } else if (lowList.length > 0) {
      overallAdvice = `最近 ${safeDays} 天周均完成 ${weeklyAvgTotal} 组正式组；目前${lowList.join('、')}容量偏低，建议下次训练优先补强。`;
    } else {
      overallAdvice = `最近 ${safeDays} 天周均完成 ${weeklyAvgTotal} 组正式组，各肌群分配均衡，保持渐进超负荷节奏。`;
    }

    return {
      days: safeDays,
      totalWorkingSets,
      weeklyAvgTotalSets: weeklyAvgTotal,
      overallAdvice,
      muscles
    };
  },

  getBodyMetrics(): BodyMetric[] {
    const state = loadState();
    return [...state.bodyMetrics].sort(
      (a, b) => new Date(a.recordDate).getTime() - new Date(b.recordDate).getTime()
    );
  },

  createBodyMetric(payload: {
    recordDate: string;
    weightKg: number;
    bodyFatPct?: number;
    notes?: string;
  }): BodyMetric {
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

  deleteBodyMetric(id: number) {
    const state = loadState();
    state.bodyMetrics = state.bodyMetrics.filter((m) => m.id !== id);
    saveState(state);
  },

  exportWorkoutsCsv(): string {
    const state = loadState();
    const lines = ['"workout_id","workout_name","start_time","exercise_name","muscle_group","set_order","set_type","weight_kg","reps","rpe","completed","is_pr","volume_kg"'];
    for (const w of state.workouts) {
      for (const s of w.sets) {
        const vol = s.completed && s.setType !== 'WARMUP' ? (s.weightKg * s.reps).toFixed(2) : '0.00';
        const row = [
          w.id,
          `"${(w.name || '').replace(/"/g, '""')}"`,
          w.startTime,
          `"${(s.exercise?.name || '').replace(/"/g, '""')}"`,
          s.exercise?.muscleGroup || '',
          s.setOrder,
          s.setType,
          s.weightKg,
          s.reps,
          s.rpe ?? '',
          s.completed,
          Boolean(s.isPr),
          vol
        ].join(',');
        lines.push(row);
      }
    }
    return lines.join('\n');
  },

  exportJsonBackup(): string {
    return JSON.stringify(loadState(), null, 2);
  },

  importJsonBackup(raw: string): { workouts: number; routines: number; metrics: number } {
    const parsed = JSON.parse(raw) as Partial<LocalDbState>;
    if (!parsed || !Array.isArray(parsed.exercises) || !Array.isArray(parsed.workouts)) {
      throw new Error('备份文件格式无效，缺少必要的动作或训练记录字段');
    }
    const maxEx = Math.max(16, ...parsed.exercises.map((e) => e.id || 0));
    const routines = Array.isArray(parsed.routines) ? parsed.routines : [];
    const maxR = Math.max(0, ...routines.map((r) => r.id || 0));
    const maxRe = Math.max(
      0,
      ...routines.flatMap((r) => (r.exercises || []).map((re) => re.id || 0))
    );
    const maxW = Math.max(0, ...parsed.workouts.map((w) => w.id || 0));
    const maxWs = Math.max(
      0,
      ...parsed.workouts.flatMap((w) => (w.sets || []).map((s) => s.id || 0))
    );
    const bodyMetrics = Array.isArray(parsed.bodyMetrics) ? parsed.bodyMetrics : [];
    const maxM = Math.max(0, ...bodyMetrics.map((m) => m.id || 0));

    const next: LocalDbState = {
      version: 3,
      initialized: true,
      nextIds: {
        exercise: maxEx + 1,
        routine: maxR + 1,
        routineExercise: maxRe + 1,
        workout: maxW + 1,
        workoutSet: maxWs + 1,
        bodyMetric: maxM + 1
      },
      exercises: parsed.exercises,
      routines,
      workouts: parsed.workouts,
      bodyMetrics
    };
    enrichExistingExercises(next);
    saveState(next);
    return {
      workouts: next.workouts.length,
      routines: next.routines.length,
      metrics: next.bodyMetrics.length
    };
  },

  clearWorkoutData() {
    const state = loadState();
    state.workouts = [];
    state.bodyMetrics = [];
    state.nextIds.workout = 1;
    state.nextIds.workoutSet = 1;
    state.nextIds.bodyMetric = 1;
    saveState(state);
  },

  resetAllLocalData() {
    const clean = createCleanState();
    saveState(clean);
  }
};
