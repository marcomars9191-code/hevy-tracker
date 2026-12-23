import {
  ANATOMY_MUSCLE_LABELS,
  Exercise,
  MUSCLE_GROUP_LABELS,
  MuscleId,
  expandMuscleIds
} from '../types/workout';
import type { SlimDatasetExercise } from '../storage/exerciseDatasetCache';

export type BodyViewSide = 'FRONT' | 'BACK';

export type BodyZoneId =
  | 'CHEST'
  | 'FRONT_SHOULDER'
  | 'BICEPS'
  | 'CORE'
  | 'QUADS'
  | 'INNER_THIGH'
  | 'TRAPS'
  | 'FOREARMS'
  | 'CALVES'
  | 'REAR_SHOULDER'
  | 'UPPER_BACK'
  | 'LATS'
  | 'LOWER_BACK'
  | 'TRICEPS'
  | 'GLUTES'
  | 'HAMSTRINGS'
  | 'OTHER_FULL_BODY';

export type EquipmentFilter =
  | 'ALL'
  | 'BARBELL'
  | 'DUMBBELL'
  | 'CABLE'
  | 'MACHINE'
  | 'BODYWEIGHT';

export type OtherSubTag = 'ALL' | 'CARDIO' | 'STRETCH' | 'NECK_OTHER';
export type FilterMode = 'BODY_MAP' | 'SIMPLE_LIST';
export type SheetDetent = 'HALF' | 'FULL';
export type LibraryScope = 'ALL' | 'LOCAL' | 'ONLINE';

export interface BodyZoneMeta {
  id: BodyZoneId;
  label: string;
  shortLabel: string;
  defaultSide: BodyViewSide;
  sides: BodyViewSide[];
  subMuscles: MuscleId[];
}

export const BODY_ZONE_LIST: BodyZoneId[] = [
  'CHEST',
  'FRONT_SHOULDER',
  'REAR_SHOULDER',
  'TRAPS',
  'UPPER_BACK',
  'LATS',
  'LOWER_BACK',
  'BICEPS',
  'TRICEPS',
  'FOREARMS',
  'CORE',
  'QUADS',
  'GLUTES',
  'HAMSTRINGS',
  'INNER_THIGH',
  'CALVES',
  'OTHER_FULL_BODY'
];

export const BODY_ZONE_META: Record<BodyZoneId, BodyZoneMeta> = {
  CHEST: {
    id: 'CHEST',
    label: '胸部',
    shortLabel: '胸',
    defaultSide: 'FRONT',
    sides: ['FRONT'],
    subMuscles: ['upper_chest', 'chest', 'lower_chest']
  },
  FRONT_SHOULDER: {
    id: 'FRONT_SHOULDER',
    label: '前/中肩',
    shortLabel: '前肩',
    defaultSide: 'FRONT',
    sides: ['FRONT'],
    subMuscles: ['front_delts', 'side_delts']
  },
  REAR_SHOULDER: {
    id: 'REAR_SHOULDER',
    label: '后/中肩与肩袖',
    shortLabel: '后肩',
    defaultSide: 'BACK',
    sides: ['BACK'],
    subMuscles: ['rear_delts', 'side_delts', 'rotator_cuff']
  },
  TRAPS: {
    id: 'TRAPS',
    label: '斜方肌',
    shortLabel: '斜方',
    defaultSide: 'FRONT',
    sides: ['FRONT', 'BACK'],
    subMuscles: ['upper_traps', 'mid_lower_traps']
  },
  UPPER_BACK: {
    id: 'UPPER_BACK',
    label: '中上背',
    shortLabel: '上背',
    defaultSide: 'BACK',
    sides: ['BACK'],
    subMuscles: ['upper_back', 'mid_lower_traps']
  },
  LATS: {
    id: 'LATS',
    label: '背阔肌',
    shortLabel: '背阔',
    defaultSide: 'BACK',
    sides: ['BACK'],
    subMuscles: ['lats']
  },
  LOWER_BACK: {
    id: 'LOWER_BACK',
    label: '下背/竖脊肌',
    shortLabel: '下背',
    defaultSide: 'BACK',
    sides: ['BACK'],
    subMuscles: ['lower_back']
  },
  BICEPS: {
    id: 'BICEPS',
    label: '肱二头/肱肌',
    shortLabel: '二头',
    defaultSide: 'FRONT',
    sides: ['FRONT'],
    subMuscles: ['biceps', 'brachialis']
  },
  TRICEPS: {
    id: 'TRICEPS',
    label: '肱三头肌',
    shortLabel: '三头',
    defaultSide: 'BACK',
    sides: ['BACK'],
    subMuscles: ['triceps']
  },
  FOREARMS: {
    id: 'FOREARMS',
    label: '前臂',
    shortLabel: '前臂',
    defaultSide: 'FRONT',
    sides: ['FRONT', 'BACK'],
    subMuscles: ['forearms']
  },
  CORE: {
    id: 'CORE',
    label: '核心/腹肌',
    shortLabel: '核心',
    defaultSide: 'FRONT',
    sides: ['FRONT'],
    subMuscles: ['abs', 'lower_abs', 'obliques']
  },
  QUADS: {
    id: 'QUADS',
    label: '大腿前侧',
    shortLabel: '股四头',
    defaultSide: 'FRONT',
    sides: ['FRONT'],
    subMuscles: ['quads']
  },
  INNER_THIGH: {
    id: 'INNER_THIGH',
    label: '大腿内侧',
    shortLabel: '内收肌',
    defaultSide: 'FRONT',
    sides: ['FRONT'],
    subMuscles: ['adductors']
  },
  GLUTES: {
    id: 'GLUTES',
    label: '臀部',
    shortLabel: '臀部',
    defaultSide: 'BACK',
    sides: ['BACK'],
    subMuscles: ['glutes', 'abductors']
  },
  HAMSTRINGS: {
    id: 'HAMSTRINGS',
    label: '大腿后侧',
    shortLabel: '腘绳肌',
    defaultSide: 'BACK',
    sides: ['BACK'],
    subMuscles: ['hamstrings']
  },
  CALVES: {
    id: 'CALVES',
    label: '小腿',
    shortLabel: '小腿',
    defaultSide: 'FRONT',
    sides: ['FRONT', 'BACK'],
    subMuscles: ['calves']
  },
  OTHER_FULL_BODY: {
    id: 'OTHER_FULL_BODY',
    label: '全身/有氧',
    shortLabel: '其他',
    defaultSide: 'FRONT',
    sides: [],
    subMuscles: []
  }
};

export const ANATOMICAL_ZONE_PILLS: BodyZoneId[] = [
  'CHEST',
  'FRONT_SHOULDER',
  'REAR_SHOULDER',
  'TRAPS',
  'UPPER_BACK',
  'LATS',
  'LOWER_BACK',
  'BICEPS',
  'TRICEPS',
  'FOREARMS',
  'CORE',
  'QUADS',
  'GLUTES',
  'HAMSTRINGS',
  'INNER_THIGH',
  'CALVES',
  'OTHER_FULL_BODY'
];

export const EQUIPMENT_OPTIONS: Array<{ key: EquipmentFilter; label: string }> = [
  { key: 'ALL', label: '全部器械' },
  { key: 'BODYWEIGHT', label: '自重' },
  { key: 'DUMBBELL', label: '哑铃' },
  { key: 'BARBELL', label: '杠铃' },
  { key: 'CABLE', label: '绳索' },
  { key: 'MACHINE', label: '固定器械' }
];

export const OTHER_SUB_TAG_OPTIONS: Array<{ key: OtherSubTag; label: string }> = [
  { key: 'ALL', label: '全部其他' },
  { key: 'CARDIO', label: '心肺/有氧' },
  { key: 'STRETCH', label: '拉伸/放松' },
  { key: 'NECK_OTHER', label: '颈部/综合' }
];

/**
 * 细分肌群 -> 所属人体大区映射（涵盖 workout.ts 全部 25 个细分肌群）
 */
const MUSCLE_TO_ZONES: Partial<Record<MuscleId, BodyZoneId[]>> = {
  upper_chest: ['CHEST'],
  chest: ['CHEST'],
  lower_chest: ['CHEST'],
  front_delts: ['FRONT_SHOULDER'],
  side_delts: ['FRONT_SHOULDER', 'REAR_SHOULDER'],
  rear_delts: ['REAR_SHOULDER'],
  rotator_cuff: ['REAR_SHOULDER'],
  upper_traps: ['TRAPS'],
  mid_lower_traps: ['TRAPS', 'UPPER_BACK'],
  upper_back: ['UPPER_BACK'],
  lats: ['LATS'],
  lower_back: ['LOWER_BACK'],
  biceps: ['BICEPS'],
  brachialis: ['BICEPS'],
  triceps: ['TRICEPS'],
  forearms: ['FOREARMS'],
  abs: ['CORE'],
  lower_abs: ['CORE'],
  obliques: ['CORE'],
  quads: ['QUADS'],
  adductors: ['INNER_THIGH'],
  glutes: ['GLUTES'],
  abductors: ['GLUTES'],
  hamstrings: ['HAMSTRINGS'],
  calves: ['CALVES'],
  shoulders: ['FRONT_SHOULDER', 'REAR_SHOULDER'],
  traps: ['TRAPS', 'UPPER_BACK']
};

/** 共有可见的细分肌群（切换正/背面时仍保持在当前视图可见） */
const SUB_MUSCLE_VISIBLE_SIDES: Partial<Record<MuscleId, BodyViewSide[]>> = {
  side_delts: ['FRONT', 'BACK'],
  upper_traps: ['FRONT', 'BACK'],
  mid_lower_traps: ['FRONT', 'BACK'],
  forearms: ['FRONT', 'BACK'],
  calves: ['FRONT', 'BACK']
};

export function normalizeEquipmentKey(raw?: string): Exclude<EquipmentFilter, 'ALL'> {
  const k = (raw || '').trim().toUpperCase();
  if (k === 'BARBELL' || k.includes('BARBELL') || k.includes('OLYMPIC')) return 'BARBELL';
  if (k === 'DUMBBELL' || k.includes('DUMBBELL') || k.includes('KETTLEBELL')) return 'DUMBBELL';
  if (k === 'CABLE' || k.includes('CABLE') || k.includes('ROPE')) return 'CABLE';
  if (
    k === 'MACHINE' ||
    k.includes('MACHINE') ||
    k.includes('LEVER') ||
    k.includes('SMITH') ||
    k.includes('SLED')
  ) {
    return 'MACHINE';
  }
  return 'BODYWEIGHT';
}

export interface ClassifiedFilterFields {
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  primaryZones: Set<BodyZoneId>;
  secondaryZones: Set<BodyZoneId>;
  primaryMuscleSet: Set<MuscleId>;
  secondaryMuscleSet: Set<MuscleId>;
  equipmentKey: Exclude<EquipmentFilter, 'ALL'>;
  otherSubTag: Exclude<OtherSubTag, 'ALL'> | null;
  isCardioOrOther: boolean;
  displayGroupLabel: string;
}

function addMusclesToZones(muscles: MuscleId[], target: Set<BodyZoneId>): void {
  for (const m of muscles) {
    const zones = MUSCLE_TO_ZONES[m];
    if (!zones) continue;
    for (const z of zones) target.add(z);
  }
}

/**
 * 统一分类归一化：
 * - 运行时修正既有 IndexedDB items_v2 缓存中 cardio/cardiovascular system 被兜底归入 CHEST 的问题
 * - 运行时修正 body_part='neck' 被归入 SHOULDERS 的问题（改为 TRAPS + OTHER_FULL_BODY / NECK_OTHER）
 * - 避免将 behind neck press/pulldown 或 neck press 误判为颈部训练
 * - 为无法对应到单一解剖肌群的全身/有氧/拉伸动作提供 OTHER_FULL_BODY 兜底，保证零孤儿数据
 */
export function classifyFilterItem(input: {
  name: string;
  nameEn?: string;
  bodyPart?: string;
  target?: string;
  notes?: string;
  muscleGroup: string;
  equipment: string;
  primaryMuscles?: MuscleId[];
  secondaryMuscles?: MuscleId[];
}): ClassifiedFilterFields {
  const bp = (input.bodyPart || '').trim().toLowerCase();
  const tg = (input.target || '').trim().toLowerCase();
  const en = (input.nameEn || input.name || '').trim().toLowerCase();
  const notes = (input.notes || '').trim();
  const equipmentKey = normalizeEquipmentKey(input.equipment);

  const isCardio =
    bp.includes('cardio') ||
    tg.includes('cardiovascular') ||
    tg === 'cardio' ||
    tg.includes('full body') ||
    notes === '全身/有氧';

  const enForNeck = en
    .replace(/\bbehind(?:[- ]the)?[- ]neck\b/g, ' ')
    .replace(/\bneck press\b/g, ' ');

  const isNeck =
    !isCardio &&
    (bp.includes('neck') ||
      tg.includes('neck') ||
      tg.includes('sternocleidomastoid') ||
      /\bneck\b/.test(enForNeck));

  const isStretchWord = /\b(stretch|mobility|foam roll|myofascial|warm[- ]?up)\b/.test(en);

  if (isCardio) {
    return {
      primaryMuscles: [],
      secondaryMuscles: [],
      primaryZones: new Set<BodyZoneId>(['OTHER_FULL_BODY']),
      secondaryZones: new Set<BodyZoneId>(),
      primaryMuscleSet: new Set<MuscleId>(),
      secondaryMuscleSet: new Set<MuscleId>(),
      equipmentKey,
      otherSubTag: 'CARDIO',
      isCardioOrOther: true,
      displayGroupLabel: '全身/有氧'
    };
  }

  let primary = expandMuscleIds(input.primaryMuscles);
  let secondary = expandMuscleIds(input.secondaryMuscles);

  if (isNeck) {
    const hasExplicitNonNeck =
      /\b(delt|shoulder press|lateral raise|front raise|overhead press|arnold|upright row|face pull|behind(?:[- ]the)?[- ]neck|neck press|pulldown|pull[- ]?up)\b/.test(
        en
      ) && !/\bneck (stretch|flexion|extension|rotation|side|bridge|resistance)\b/.test(en);
    if (!hasExplicitNonNeck) {
      primary = ['upper_traps'];
      secondary = [];
    }
  }

  const primarySet = new Set<MuscleId>(primary);
  const secondarySet = new Set<MuscleId>(secondary.filter((m) => !primarySet.has(m)));

  const primaryZones = new Set<BodyZoneId>();
  const secondaryZones = new Set<BodyZoneId>();

  addMusclesToZones(primary, primaryZones);
  addMusclesToZones(Array.from(secondarySet), secondaryZones);

  // 清除主/协同重复大区
  for (const z of primaryZones) {
    secondaryZones.delete(z);
  }

  let otherSubTag: Exclude<OtherSubTag, 'ALL'> | null = null;
  if (isNeck && primaryZones.has('TRAPS')) {
    primaryZones.add('OTHER_FULL_BODY');
    otherSubTag = 'NECK_OTHER';
  }

  // 若未命中任何解剖热区，兜底归入 OTHER_FULL_BODY（拉伸优先标 STRETCH）
  if (primaryZones.size === 0) {
    primaryZones.add('OTHER_FULL_BODY');
    otherSubTag = isStretchWord ? 'STRETCH' : 'NECK_OTHER';
  }

  const isCardioOrOther =
    primaryZones.size === 1 && primaryZones.has('OTHER_FULL_BODY');

  let displayGroupLabel = MUSCLE_GROUP_LABELS[input.muscleGroup as keyof typeof MUSCLE_GROUP_LABELS] || '其他';
  if (isCardioOrOther) {
    displayGroupLabel = otherSubTag === 'STRETCH' ? '拉伸/放松' : '全身/有氧';
  } else if (isNeck && primaryZones.has('TRAPS')) {
    displayGroupLabel = '颈部/斜方';
  }

  return {
    primaryMuscles: primary,
    secondaryMuscles: Array.from(secondarySet),
    primaryZones,
    secondaryZones,
    primaryMuscleSet: primarySet,
    secondaryMuscleSet: secondarySet,
    equipmentKey,
    otherSubTag,
    isCardioOrOther,
    displayGroupLabel
  };
}

export function classifyLocalExercise(
  ex: Exercise,
  catalogById: Map<string, SlimDatasetExercise>
): ClassifiedFilterFields {
  const linked = ex.datasetId ? catalogById.get(ex.datasetId) : undefined;
  return classifyFilterItem({
    name: ex.name,
    nameEn: ex.nameEn || linked?.name,
    bodyPart: linked?.bodyPart,
    target: linked?.target,
    notes: ex.notes,
    muscleGroup: ex.muscleGroup,
    equipment: ex.equipment,
    primaryMuscles: ex.primaryMuscles,
    secondaryMuscles: ex.secondaryMuscles
  });
}

export function classifyOnlineExercise(item: SlimDatasetExercise): ClassifiedFilterFields {
  return classifyFilterItem({
    name: item.nameZh || item.name,
    nameEn: item.name,
    bodyPart: item.bodyPart,
    target: item.target,
    muscleGroup: item.muscleGroup,
    equipment: item.equipment,
    primaryMuscles: item.primaryMuscles,
    secondaryMuscles: item.secondaryMuscles
  });
}

export function matchesZoneAndMuscle(
  classified: ClassifiedFilterFields,
  zone: BodyZoneId | null,
  subMuscle: MuscleId | null,
  otherSubTag: OtherSubTag,
  includeSecondary: boolean
): boolean {
  if (!zone) return true;

  if (zone === 'OTHER_FULL_BODY') {
    if (!classified.primaryZones.has('OTHER_FULL_BODY')) return false;
    if (otherSubTag === 'ALL') return true;
    return classified.otherSubTag === otherSubTag;
  }

  if (subMuscle) {
    if (classified.primaryMuscleSet.has(subMuscle)) return true;
    if (includeSecondary && classified.secondaryMuscleSet.has(subMuscle)) return true;
    return false;
  }

  if (classified.primaryZones.has(zone)) return true;
  if (includeSecondary && classified.secondaryZones.has(zone)) return true;
  return false;
}

/**
 * 判断某个大区或细分部位在当前视图面是否直接可见
 */
export function isSelectionVisibleOnSide(
  zone: BodyZoneId | null,
  subMuscle: MuscleId | null,
  side: BodyViewSide
): boolean {
  if (!zone || zone === 'OTHER_FULL_BODY') return true;
  if (subMuscle) {
    const subSides = SUB_MUSCLE_VISIBLE_SIDES[subMuscle];
    if (subSides) return subSides.includes(side);
  }
  return BODY_ZONE_META[zone].sides.includes(side);
}

/**
 * 计算在当前视图面应以主蓝色高亮的 SVG 热区集合
 */
export function getActiveVisualZonesOnSide(
  zone: BodyZoneId | null,
  subMuscle: MuscleId | null,
  side: BodyViewSide
): Set<BodyZoneId> {
  const out = new Set<BodyZoneId>();
  if (!zone || zone === 'OTHER_FULL_BODY') return out;

  if (subMuscle) {
    const mapped = MUSCLE_TO_ZONES[subMuscle] || [];
    for (const z of mapped) {
      if (BODY_ZONE_META[z].sides.includes(side)) {
        out.add(z);
      }
    }
    if (out.size > 0) return out;
  }

  if (BODY_ZONE_META[zone].sides.includes(side)) {
    out.add(zone);
  }
  return out;
}

export function getSelectionDisplayLabel(
  zone: BodyZoneId | null,
  subMuscle: MuscleId | null,
  otherSubTag: OtherSubTag
): string {
  if (!zone) return '全部部位';
  if (zone === 'OTHER_FULL_BODY') {
    if (otherSubTag === 'CARDIO') return '心肺/有氧';
    if (otherSubTag === 'STRETCH') return '拉伸/放松';
    if (otherSubTag === 'NECK_OTHER') return '颈部/综合';
    return '全身/有氧';
  }
  if (subMuscle) return ANATOMY_MUSCLE_LABELS[subMuscle];
  return BODY_ZONE_META[zone].label;
}

export function getOppositeSide(side: BodyViewSide): BodyViewSide {
  return side === 'FRONT' ? 'BACK' : 'FRONT';
}
