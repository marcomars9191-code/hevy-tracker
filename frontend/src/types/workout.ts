export type MuscleGroup = 'ALL' | 'CHEST' | 'BACK' | 'SHOULDERS' | 'LEGS' | 'ARMS' | 'CORE';
export type SetType = 'WARMUP' | 'NORMAL' | 'DROP' | 'FAILURE';
export type VolumeStatus = 'LOW' | 'MAINTENANCE' | 'OPTIMAL' | 'HIGH';

/**
 * 精细解剖肌群标识（用于正面/背面人体肌群图高亮与细分筛选）
 * - 标准细分肌群共 24 项（CANONICAL_MUSCLE_IDS）
 * - 保留 3 个旧版粗粒度 ID（shoulders / traps / upper_back）以兼容历史数据与备份导入
 */
export type MuscleId =
  | 'upper_chest'
  | 'chest'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'rotator_cuff'
  | 'upper_traps'
  | 'mid_lower_traps'
  | 'rhomboids'
  | 'lats'
  | 'lower_back'
  | 'biceps'
  | 'brachialis'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'serratus'
  | 'glutes'
  | 'hip_abductors'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves'
  // 向后兼容旧版泛化标识
  | 'shoulders'
  | 'traps'
  | 'upper_back';

export type ConcreteMuscleGroup = Exclude<MuscleGroup, 'ALL'>;

export const ANATOMY_MUSCLE_LABELS: Record<MuscleId, string> = {
  upper_chest: '上胸',
  chest: '胸大肌（中/下）',
  front_delts: '三角肌前束',
  side_delts: '三角肌中束',
  rear_delts: '三角肌后束',
  rotator_cuff: '肩袖肌群',
  upper_traps: '上斜方肌',
  mid_lower_traps: '中/下斜方肌',
  rhomboids: '菱形肌',
  lats: '背阔肌',
  lower_back: '竖脊肌/下背',
  biceps: '肱二头肌',
  brachialis: '肱肌',
  triceps: '肱三头肌',
  forearms: '前臂肌群',
  abs: '腹直肌',
  obliques: '腹斜肌',
  serratus: '前锯肌',
  glutes: '臀大肌',
  hip_abductors: '臀中/小肌',
  quads: '股四头肌',
  hamstrings: '腘绳肌',
  adductors: '大腿内收肌',
  calves: '小腿肌群',
  // 旧版兼容显示
  shoulders: '三角肌（前/中）',
  traps: '斜方肌',
  upper_back: '中上背/菱形肌'
};

/** 24 个标准细分肌群按 6 大部位分组 */
export const SUB_MUSCLES_BY_GROUP: Record<ConcreteMuscleGroup, MuscleId[]> = {
  CHEST: ['upper_chest', 'chest'],
  BACK: ['upper_traps', 'mid_lower_traps', 'rhomboids', 'lats', 'lower_back'],
  SHOULDERS: ['front_delts', 'side_delts', 'rear_delts', 'rotator_cuff'],
  LEGS: ['glutes', 'hip_abductors', 'quads', 'hamstrings', 'adductors', 'calves'],
  ARMS: ['biceps', 'brachialis', 'triceps', 'forearms'],
  CORE: ['abs', 'obliques', 'serratus']
};

export const CANONICAL_MUSCLE_IDS: MuscleId[] = [
  ...SUB_MUSCLES_BY_GROUP.CHEST,
  ...SUB_MUSCLES_BY_GROUP.BACK,
  ...SUB_MUSCLES_BY_GROUP.SHOULDERS,
  ...SUB_MUSCLES_BY_GROUP.LEGS,
  ...SUB_MUSCLES_BY_GROUP.ARMS,
  ...SUB_MUSCLES_BY_GROUP.CORE
];

/** 热门细分肌群（用于「全部」模式下快速直达高频细分部位） */
export const FEATURED_SUB_MUSCLES: MuscleId[] = [
  'upper_chest',
  'front_delts',
  'side_delts',
  'rear_delts',
  'upper_traps',
  'mid_lower_traps',
  'rhomboids',
  'lats',
  'rotator_cuff',
  'glutes',
  'hip_abductors',
  'quads',
  'hamstrings',
  'biceps',
  'brachialis',
  'triceps'
];

/** 旧版粗粒度肌群 ID 到精细 ID 的透明展开映射 */
export const LEGACY_MUSCLE_EXPANSION: Partial<Record<MuscleId, MuscleId[]>> = {
  shoulders: ['front_delts', 'side_delts'],
  traps: ['upper_traps', 'mid_lower_traps'],
  upper_back: ['rhomboids', 'mid_lower_traps']
};

/** 展开一组肌群 ID（用于人体图高亮与细分筛选兼容历史数据） */
export function expandMuscleIds(ids?: MuscleId[]): Set<MuscleId> {
  const out = new Set<MuscleId>();
  if (!ids) return out;
  for (const id of ids) {
    out.add(id);
    const expanded = LEGACY_MUSCLE_EXPANSION[id];
    if (expanded) {
      for (const e of expanded) out.add(e);
    }
  }
  return out;
}

/** 判断某动作是否命中指定细分肌群筛选（自动兼容旧 ID） */
export function matchesSubMuscle(
  primaryMuscles: MuscleId[] | undefined,
  secondaryMuscles: MuscleId[] | undefined,
  subFilter: MuscleId | 'ALL',
  includeSecondary = false
): boolean {
  if (subFilter === 'ALL') return true;
  const prim = expandMuscleIds(primaryMuscles);
  if (prim.has(subFilter)) return true;
  if (includeSecondary) {
    const sec = expandMuscleIds(secondaryMuscles);
    if (sec.has(subFilter)) return true;
  }
  return false;
}

export const EQUIPMENT_ZH_LABELS: Record<string, string> = {
  BARBELL: '杠铃',
  DUMBBELL: '哑铃',
  CABLE: '绳索',
  MACHINE: '固定器械',
  BODYWEIGHT: '自重'
};

export function formatEquipmentZh(equipment?: string): string {
  if (!equipment) return '';
  const key = equipment.toUpperCase();
  return EQUIPMENT_ZH_LABELS[key] || equipment;
}

export interface Exercise {
  id: number;
  name: string;
  /** 英文原名（从在线图库导入时保留，便于对照与再次匹配） */
  nameEn?: string;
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
  /** 主要训练肌群（玫瑰红高亮） */
  primaryMuscles?: MuscleId[];
  /** 辅助/协同肌群（琥珀黄高亮） */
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

/** 移动端紧凑型横滑标签（防止小屏末尾「核心」被裁切） */
export const MUSCLE_GROUP_SHORT_LABELS: Record<MuscleGroup, string> = {
  ALL: '全部',
  CHEST: '胸部',
  BACK: '背部',
  SHOULDERS: '肩部',
  LEGS: '腿臀',
  ARMS: '手臂',
  CORE: '核心'
};

export const SET_TYPE_BADGE: Record<SetType, { short: string; label: string; color: string }> = {
  WARMUP: {
    short: 'W',
    label: '热身组',
    color:
      'text-amber-700 bg-amber-100 border-amber-200 dark:text-amber-400 dark:bg-amber-500/15 dark:border-amber-500/30'
  },
  NORMAL: {
    short: 'N',
    label: '正式组',
    color:
      'text-slate-700 bg-slate-100 border-slate-200 dark:text-slate-200 dark:bg-slate-700/60 dark:border-slate-600'
  },
  DROP: {
    short: 'D',
    label: '递减组',
    color:
      'text-purple-700 bg-purple-100 border-purple-200 dark:text-purple-400 dark:bg-purple-500/15 dark:border-purple-500/30'
  },
  FAILURE: {
    short: 'F',
    label: '力竭组',
    color:
      'text-rose-700 bg-rose-100 border-rose-200 dark:text-rose-400 dark:bg-rose-500/15 dark:border-rose-500/30'
  }
};
