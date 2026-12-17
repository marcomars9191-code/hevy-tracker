export type MuscleGroup = 'ALL' | 'CHEST' | 'BACK' | 'SHOULDERS' | 'LEGS' | 'ARMS' | 'CORE';
export type SetType = 'WARMUP' | 'NORMAL' | 'DROP' | 'FAILURE';
export type VolumeStatus = 'LOW' | 'MAINTENANCE' | 'OPTIMAL' | 'HIGH';

export interface Exercise {
  id: number;
  name: string;
  muscleGroup: Exclude<MuscleGroup, 'ALL'>;
  equipment: string;
  isCustom: boolean;
  notes?: string;
}

export interface RoutineExercise {
  id: number;
  exercise: Exercise;
  orderIndex: number;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
}

export interface WorkoutRoutine {
  id: number;
  name: string;
  description?: string;
  createdAt: string;
  exercises: RoutineExercise[];
}

export interface WorkoutSetItem {
  id?: number;
  exercise?: Exercise;
  exerciseId?: number;
  setOrder: number;
  setType: SetType;
  weightKg: number;
  reps: number;
  rpe?: number;
  estimated1rm?: number;
  isPr?: boolean;
  completed: boolean;
  previousText?: string;
}

export interface WorkoutSession {
  id: number;
  routineId?: number;
  name: string;
  startTime: string;
  endTime: string;
  durationSeconds: number;
  totalVolume: number;
  notes?: string;
  sets: WorkoutSetItem[];
}

export interface StatsResponse {
  totalWorkouts: number;
  totalVolumeKg: number;
  totalPrs: number;
  volumeTrend: Array<{
    date: string;
    workoutName: string;
    volume: number;
  }>;
}

export interface MuscleVolumeItem {
  muscleGroup: Exclude<MuscleGroup, 'ALL'>;
  label: string;
  workingSets: number;
  weeklyAvgSets: number;
  totalVolumeKg: number;
  status: VolumeStatus;
  recommendedRange: string;
  advice: string;
}

export interface WeeklyMuscleVolumeResponse {
  days: number;
  totalWorkingSets: number;
  weeklyAvgTotalSets: number;
  overallAdvice: string;
  muscles: MuscleVolumeItem[];
}

export interface BodyMetric {
  id?: number;
  recordDate: string;
  weightKg: number;
  bodyFatPct?: number;
  notes?: string;
}

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  ALL: '全部肌群',
  CHEST: '胸部',
  BACK: '背部',
  SHOULDERS: '肩部',
  LEGS: '腿部',
  ARMS: '手臂',
  CORE: '核心'
};

export const SET_TYPE_BADGE: Record<SetType, { short: string; label: string; color: string }> = {
  WARMUP: {
    short: 'W',
    label: '热身组',
    color: 'text-amber-700 bg-amber-100 border-amber-200 dark:text-amber-400 dark:bg-amber-500/15 dark:border-amber-500/30'
  },
  NORMAL: {
    short: 'N',
    label: '正式组',
    color: 'text-slate-700 bg-slate-100 border-slate-200 dark:text-slate-200 dark:bg-slate-700/60 dark:border-slate-600'
  },
  DROP: {
    short: 'D',
    label: '递减组',
    color: 'text-purple-700 bg-purple-100 border-purple-200 dark:text-purple-400 dark:bg-purple-500/15 dark:border-purple-500/30'
  },
  FAILURE: {
    short: 'F',
    label: '力竭组',
    color: 'text-rose-700 bg-rose-100 border-rose-200 dark:text-rose-400 dark:bg-rose-500/15 dark:border-rose-500/30'
  }
};
