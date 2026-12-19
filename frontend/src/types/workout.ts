export type MuscleGroup = 'ALL' | 'CHEST' | 'BACK' | 'SHOULDERS' | 'LEGS' | 'ARMS' | 'CORE';
export type SetType = 'WARMUP' | 'NORMAL' | 'DROP' | 'FAILURE';
export type VolumeStatus = 'LOW' | 'MAINTENANCE' | 'OPTIMAL' | 'HIGH';

/** 精细解剖肌群标识（用于正面/背面人体肌群图高亮） */
export type MuscleId =
  | 'chest'
  | 'shoulders'
  | 'rear_delts'
  | 'traps'
  | 'upper_back'
  | 'lats'
  | 'lower_back'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves';

export const ANATOMY_MUSCLE_LABELS: Record<MuscleId, string> = {
  chest: '胸大肌',
  shoulders: '三角肌前/中束',
  rear_delts: '三角肌后束',
  traps: '斜方肌',
  upper_back: '中上背/菱形肌',
  lats: '背阔肌',
  lower_back: '下背/竖脊肌',
  biceps: '肱二头肌',
  triceps: '肱三头肌',
  forearms: '前臂肌群',
  abs: '腹直肌',
  obliques: '腹斜肌',
  glutes: '臀大肌',
  quads: '股四头肌',
  hamstrings: '腘绳肌',
  adductors: '大腿内收肌',
  calves: '小腿肌群'
};

export interface Exercise {
  id: number;
  name: string;
  muscleGroup: Exclude<MuscleGroup, 'ALL'>;
  equipment: string;
  isCustom: boolean;
  notes?: string;
  /** exercises-dataset 中的原始 ID（如 0025-EIeI8Vf） */
  datasetId?: string;
  /** 动作静态示意图 URL（180x180 缩略图） */
  imageUrl?: string;
  /** 动作动态 GIF 示范 URL */
  gifUrl?: string;
  /** 主要训练肌群（深色高亮） */
  primaryMuscles?: MuscleId[];
  /** 辅助/协同肌群（浅色高亮） */
  secondaryMuscles?: MuscleId[];
  /** 分步训练方法 */
  instructions?: string[];
  /** 注意事项与常见错误 */
  tips?: string[];
  /** 媒体与数据来源标注 */
  attribution?: string;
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
