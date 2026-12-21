export type MuscleGroup = 'ALL' | 'CHEST' | 'BACK' | 'SHOULDERS' | 'LEGS' | 'ARMS' | 'CORE';
export type ConcreteMuscleGroup = Exclude<MuscleGroup, 'ALL'>;
export type SetType = 'WARMUP' | 'NORMAL' | 'DROP' | 'FAILURE';
export type VolumeStatus = 'LOW' | 'MAINTENANCE' | 'OPTIMAL' | 'HIGH';

/**
 * 精细解剖肌群标识（25 个标准细化部位 + 5 个旧版兼容别名）
 * 标准 25 部位覆盖：
 * - 胸部：上胸 / 中胸 / 下胸
 * - 肩部：三角肌前束 / 三角肌中束 / 三角肌后束
 * - 背部：上斜方肌 / 中下斜方肌 / 菱形肌 / 背阔肌 / 下背/竖脊肌
 * - 手臂：肱二头肌 / 肱肌 / 肱三头肌 / 前臂肌群
 * - 腿部：股四头肌 / 腘绳肌 / 臀大肌 / 臀中肌 / 大腿内收肌 / 小腿肌群
 * - 核心：上腹直肌 / 下腹直肌 / 腹斜肌 / 前锯肌
 */
export type FineMuscleId =
  | 'upper_chest'
  | 'mid_chest'
  | 'lower_chest'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'upper_traps'
  | 'mid_lower_traps'
  | 'rhomboids'
  | 'lats'
  | 'lower_back'
  | 'biceps'
  | 'brachialis'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'glute_med'
  | 'adductors'
  | 'calves'
  | 'upper_abs'
  | 'lower_abs'
  | 'obliques'
  | 'serratus';

/** 兼容旧版粗粒度 ID（仅用于历史记录/旧 JSON 备份无损读取） */
export type LegacyMuscleId = 'chest' | 'shoulders' | 'traps' | 'upper_back' | 'abs';

export type MuscleId = FineMuscleId | LegacyMuscleId;

export const ANATOMY_MUSCLE_LABELS: Record<MuscleId, string> = {
  // 胸部
  upper_chest: '上胸',
  mid_chest: '中胸',
  lower_chest: '下胸',
  // 肩部
  front_delts: '三角肌前束',
  side_delts: '三角肌中束',
  rear_delts: '三角肌后束',
  // 背部
  upper_traps: '上斜方肌',
  mid_lower_traps: '中下斜方肌',
  rhomboids: '菱形肌',
  lats: '背阔肌',
  lower_back: '下背/竖脊肌',
  // 手臂
  biceps: '肱二头肌',
  brachialis: '肱肌',
  triceps: '肱三头肌',
  forearms: '前臂肌群',
  // 腿部
  quads: '股四头肌',
  hamstrings: '腘绳肌',
  glutes: '臀大肌',
  glute_med: '臀中肌',
  adductors: '大腿内收肌',
  calves: '小腿肌群',
  // 核心
  upper_abs: '上腹直肌',
  lower_abs: '下腹直肌',
  obliques: '腹斜肌',
  serratus: '前锯肌',
  // 旧版兼容别名
  chest: '胸大肌',
  shoulders: '三角肌',
  traps: '斜方肌',
  upper_back: '中上背/菱形肌',
  abs: '腹直肌'
};

/** 6 大肌群与 25 个细化解剖肌群的二级联动映射 */
export const MUSCLE_SUBGROUPS: Record<ConcreteMuscleGroup, FineMuscleId[]> = {
  CHEST: ['upper_chest', 'mid_chest', 'lower_chest'],
  BACK: ['upper_traps', 'mid_lower_traps', 'rhomboids', 'lats', 'lower_back'],
  SHOULDERS: ['front_delts', 'side_delts', 'rear_delts'],
  LEGS: ['quads', 'hamstrings', 'glutes', 'glute_med', 'adductors', 'calves'],
  ARMS: ['biceps', 'brachialis', 'triceps', 'forearms'],
  CORE: ['upper_abs', 'lower_abs', 'obliques', 'serratus']
};

export const ALL_FINE_MUSCLE_IDS: FineMuscleId[] = [
  ...MUSCLE_SUBGROUPS.CHEST,
  ...MUSCLE_SUBGROUPS.BACK,
  ...MUSCLE_SUBGROUPS.SHOULDERS,
  ...MUSCLE_SUBGROUPS.LEGS,
  ...MUSCLE_SUBGROUPS.ARMS,
  ...MUSCLE_SUBGROUPS.CORE
];

/** 快捷精选细化部位（选中「全部」大类时展示） */
export const QUICK_FINE_MUSCLE_IDS: FineMuscleId[] = [
  'upper_chest',
  'mid_chest',
  'lower_chest',
  'front_delts',
  'side_delts',
  'rear_delts',
  'upper_traps',
  'mid_lower_traps',
  'rhomboids',
  'lats',
  'lower_back',
  'biceps',
  'brachialis',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'glute_med',
  'upper_abs',
  'lower_abs',
  'obliques',
  'serratus',
  'forearms',
  'adductors',
  'calves'
];

const LEGACY_EXPANSION: Record<LegacyMuscleId, FineMuscleId[]> = {
  chest: ['upper_chest', 'mid_chest', 'lower_chest'],
  shoulders: ['front_delts', 'side_delts'],
  traps: ['upper_traps', 'mid_lower_traps'],
  upper_back: ['mid_lower_traps', 'rhomboids'],
  abs: ['upper_abs', 'lower_abs']
};

/** 将可能包含旧版粗粒度 ID 的数组展开并去重为标准细化肌群 ID */
export function expandLegacyMuscleIds(ids?: MuscleId[]): FineMuscleId[] {
  if (!ids || ids.length === 0) return [];
  const out = new Set<FineMuscleId>();
  for (const id of ids) {
    if (id in LEGACY_EXPANSION) {
      for (const expanded of LEGACY_EXPANSION[id as LegacyMuscleId]) {
        out.add(expanded);
      }
    } else if (id in ANATOMY_MUSCLE_LABELS) {
      out.add(id as FineMuscleId);
    }
  }
  return Array.from(out);
}

/** 器械中文展示名 */
export const EQUIPMENT_LABELS: Record<string, string> = {
  BARBELL: '杠铃',
  DUMBBELL: '哑铃',
  CABLE: '绳索',
  MACHINE: '器械',
  BODYWEIGHT: '自重'
};

export function getEquipmentLabel(equipment?: string): string {
  if (!equipment) return '';
  const key = equipment.trim().toUpperCase();
  return EQUIPMENT_LABELS[key] || equipment;
}

export interface Exercise {
  id: number;
  name: string;
  /** 英文原名（从在线图库导入或匹配时保留，用于双语检索与精准匹配） */
  englishName?: string;
  muscleGroup: ConcreteMuscleGroup;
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

export interface BodyMetric {
  id?: number;
  recordDate: string;
  weightKg: number;
  bodyFatPct?: number;
  notes?: string;
}

export interface MuscleVolumeItem {
  muscleGroup: ConcreteMuscleGroup;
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

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  ALL: '全部肌群',
  CHEST: '胸部',
  BACK: '背部',
  SHOULDERS: '肩部',
  LEGS: '腿部',
  ARMS: '手臂',
  CORE: '核心'
};

/** 紧凑版筛选标签（防止窄屏手机横向截断） */
export const MUSCLE_GROUP_SHORT_LABELS: Record<MuscleGroup, string> = {
  ALL: '全部',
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
