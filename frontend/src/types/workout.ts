export type MuscleGroup = 'ALL' | 'CHEST' | 'BACK' | 'SHOULDERS' | 'LEGS' | 'ARMS' | 'CORE';
export type ConcreteMuscleGroup = Exclude<MuscleGroup, 'ALL'>;
export type SetType = 'WARMUP' | 'NORMAL' | 'DROP' | 'FAILURE';
export type VolumeStatus = 'LOW' | 'MAINTENANCE' | 'OPTIMAL' | 'HIGH';

/**
 * 精细解剖肌群标识（共 26 个细分部位 + 2 个旧版兼容标识 shoulders/traps）
 * 用于双层肌群筛选、中文搜索以及正面/背面人体肌群解剖图高亮。
 */
export type MuscleId =
  // 胸部
  | 'upper_chest'
  | 'chest'
  | 'lower_chest'
  // 背部
  | 'upper_traps'
  | 'mid_lower_traps'
  | 'upper_back'
  | 'lats'
  | 'lower_back'
  // 肩部
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'rotator_cuff'
  // 腿部与臀部
  | 'glutes'
  | 'abductors'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves'
  // 手臂
  | 'biceps'
  | 'brachialis'
  | 'triceps'
  | 'forearms'
  // 核心
  | 'abs'
  | 'lower_abs'
  | 'obliques'
  // 旧版粗粒度兼容（仅兼容旧缓存与历史备份，UI 新筛选不单独列出）
  | 'shoulders'
  | 'traps';

export const ANATOMY_MUSCLE_LABELS: Record<MuscleId, string> = {
  upper_chest: '上胸',
  chest: '中胸',
  lower_chest: '下胸',
  upper_traps: '上斜方肌',
  mid_lower_traps: '中下斜方肌',
  upper_back: '菱形肌/上背',
  lats: '背阔肌',
  lower_back: '下背/竖脊肌',
  front_delts: '三角肌前束',
  side_delts: '三角肌中束',
  rear_delts: '三角肌后束',
  rotator_cuff: '肩袖肌群',
  glutes: '臀大肌',
  abductors: '臀中/小肌',
  quads: '股四头肌',
  hamstrings: '腘绳肌',
  adductors: '大腿内收肌',
  calves: '小腿肌群',
  biceps: '肱二头肌',
  brachialis: '肱肌/肱桡肌',
  triceps: '肱三头肌',
  forearms: '前臂肌群',
  abs: '腹直肌',
  lower_abs: '下腹',
  obliques: '腹斜肌',
  shoulders: '三角肌',
  traps: '斜方肌'
};

/** 6 大部位 -> 精细肌群分层结构（不含旧版兼容别名） */
export const REFINED_MUSCLE_GROUPS: Array<{
  group: ConcreteMuscleGroup;
  label: string;
  muscles: MuscleId[];
}> = [
  { group: 'CHEST', label: '胸部', muscles: ['upper_chest', 'chest', 'lower_chest'] },
  {
    group: 'BACK',
    label: '背部',
    muscles: ['upper_traps', 'mid_lower_traps', 'upper_back', 'lats', 'lower_back']
  },
  {
    group: 'SHOULDERS',
    label: '肩部',
    muscles: ['front_delts', 'side_delts', 'rear_delts', 'rotator_cuff']
  },
  {
    group: 'LEGS',
    label: '腿部',
    muscles: ['quads', 'hamstrings', 'glutes', 'abductors', 'adductors', 'calves']
  },
  {
    group: 'ARMS',
    label: '手臂',
    muscles: ['biceps', 'brachialis', 'triceps', 'forearms']
  },
  {
    group: 'CORE',
    label: '核心',
    muscles: ['abs', 'lower_abs', 'obliques']
  }
];

/** 当筛选处于「全部肌群」时快捷展示的高频细分部位标签 */
export const HOT_SUB_MUSCLES: MuscleId[] = [
  'upper_traps',
  'mid_lower_traps',
  'front_delts',
  'side_delts',
  'rear_delts',
  'rotator_cuff',
  'upper_chest',
  'chest',
  'lower_chest',
  'lats',
  'upper_back',
  'lower_back',
  'glutes',
  'abductors',
  'quads',
  'hamstrings',
  'adductors',
  'calves',
  'biceps',
  'brachialis',
  'triceps',
  'forearms',
  'abs',
  'lower_abs',
  'obliques'
];

/** 供编辑器使用的纯细分肌群列表（隐藏旧版兼容粗标签） */
export const EDITABLE_MUSCLE_IDS: MuscleId[] = REFINED_MUSCLE_GROUPS.flatMap((g) => g.muscles);

/** 旧版粗粒度肌群向精细肌群展开映射（用于人体图渲染与筛选兼容） */
export const LEGACY_MUSCLE_EXPANSION: Partial<Record<MuscleId, MuscleId[]>> = {
  shoulders: ['front_delts', 'side_delts', 'rear_delts'],
  traps: ['upper_traps', 'mid_lower_traps']
};

/** 反向映射：某细分肌群兼容匹配哪些旧版粗标签 */
const REFINED_TO_LEGACY_MATCH: Partial<Record<MuscleId, MuscleId>> = {
  front_delts: 'shoulders',
  side_delts: 'shoulders',
  rear_delts: 'shoulders',
  upper_traps: 'traps',
  mid_lower_traps: 'traps'
};

export function expandMuscleIds(ids?: MuscleId[]): MuscleId[] {
  if (!ids || ids.length === 0) return [];
  const out = new Set<MuscleId>();
  for (const id of ids) {
    const exp = LEGACY_MUSCLE_EXPANSION[id];
    if (exp) {
      exp.forEach((m) => out.add(m));
    } else {
      out.add(id);
    }
  }
  return Array.from(out);
}

/** 获取某个细分肌群所属的大部位 */
export function getMuscleGroupForSubMuscle(sub: MuscleId): ConcreteMuscleGroup {
  for (const entry of REFINED_MUSCLE_GROUPS) {
    if (entry.muscles.includes(sub)) return entry.group;
  }
  if (sub === 'shoulders') return 'SHOULDERS';
  if (sub === 'traps') return 'BACK';
  return 'CHEST';
}

/** 判断动作是否命中指定细分肌群筛选；返回 PRIMARY / SECONDARY / null */
export function matchesSubMuscleFilter(
  primary: MuscleId[] | undefined,
  secondary: MuscleId[] | undefined,
  filterId: MuscleId,
  primaryOnly: boolean
): 'PRIMARY' | 'SECONDARY' | null {
  const legacyMatch = REFINED_TO_LEGACY_MATCH[filterId];
  const expandedTargets = LEGACY_MUSCLE_EXPANSION[filterId];

  const listMatches = (list?: MuscleId[]) => {
    if (!list || list.length === 0) return false;
    if (list.includes(filterId)) return true;
    if (legacyMatch && list.includes(legacyMatch)) return true;
    if (expandedTargets && expandedTargets.some((t) => list.includes(t))) return true;
    return false;
  };

  if (listMatches(primary)) return 'PRIMARY';
  if (!primaryOnly && listMatches(secondary)) return 'SECONDARY';
  return null;
}

export interface Exercise {
  id: number;
  name: string;
  /** 英文原名（从在线图库导入时保留，便于中英文联合检索） */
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
