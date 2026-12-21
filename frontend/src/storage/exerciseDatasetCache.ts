import {
  BUILT_IN_EXERCISE_GUIDES,
  EXERCISES_DATASET_ATTRIBUTION,
  EXERCISES_DATASET_CDN_BASE,
  EXERCISES_DATASET_RAW_BASE,
  buildDatasetGifUrl,
  buildDatasetImageUrl,
  mapDatasetEquipment
} from '../data/exerciseGuides';
import {
  buildExerciseSearchBlob,
  getDatasetTargetZh,
  getEquipmentZhLabel,
  inferRefinedMusclesFromExercise,
  translateExerciseNameToZh
} from '../data/exerciseTranslator';
import { Exercise, MuscleGroup, MuscleId } from '../types/workout';

export interface SlimDatasetExercise {
  id: string;
  /** 英文原名 */
  name: string;
  /** 中文译名（离线辞典 + 复合术语翻译） */
  nameZh: string;
  bodyPart: string;
  muscleGroup: Exclude<MuscleGroup, 'ALL'>;
  equipment: string;
  equipmentZh: string;
  target: string;
  targetZh: string;
  secondaryMusclesRaw: string[];
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  imageUrl: string;
  gifUrl: string;
  instructions: string[];
  /** 预计算小写中英文/肌群同义词搜索索引 */
  searchBlob: string;
}

const IDB_NAME = 'hevy_exercise_dataset_db';
const IDB_VERSION = 1;
const IDB_STORE = 'catalog';
const IDB_KEY_ITEMS_V1 = 'items_v1';
const IDB_KEY_META_V1 = 'meta_v1';
const IDB_KEY_ITEMS_V2 = 'items_v2';
const IDB_KEY_META_V2 = 'meta_v2';

interface CacheMeta {
  count: number;
  syncedAtMs: number;
}

interface LegacyV1Item {
  id: string;
  name: string;
  bodyPart?: string;
  muscleGroup?: Exclude<MuscleGroup, 'ALL'>;
  equipment?: string;
  target?: string;
  secondaryMusclesRaw?: string[];
  imageUrl?: string;
  gifUrl?: string;
  instructions?: string[];
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB 打开失败'));
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openIdb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet(key: string, value: unknown): Promise<void> {
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // 忽略 IndexedDB 配额或隐私模式异常
  }
}

function enrichToV2(base: {
  id: string;
  name: string;
  bodyPart: string;
  equipment: string;
  target: string;
  secondaryMusclesRaw: string[];
  imageUrl: string;
  gifUrl: string;
  instructions: string[];
}): SlimDatasetExercise {
  const nameZh = translateExerciseNameToZh(base.name);
  const equipmentZh = getEquipmentZhLabel(base.equipment);
  const targetZh = getDatasetTargetZh(base.target);
  const refined = inferRefinedMusclesFromExercise(
    base.name,
    base.bodyPart,
    base.target,
    base.secondaryMusclesRaw
  );
  const searchBlob = buildExerciseSearchBlob({
    name: nameZh,
    nameZh,
    nameEn: base.name,
    muscleGroup: refined.muscleGroup,
    equipment: base.equipment,
    target: base.target,
    primaryMuscles: refined.primaryMuscles,
    secondaryMuscles: refined.secondaryMuscles
  });

  return {
    id: base.id,
    name: base.name,
    nameZh,
    bodyPart: base.bodyPart,
    muscleGroup: refined.muscleGroup,
    equipment: base.equipment,
    equipmentZh,
    target: base.target,
    targetZh,
    secondaryMusclesRaw: base.secondaryMusclesRaw,
    primaryMuscles: refined.primaryMuscles,
    secondaryMuscles: refined.secondaryMuscles,
    imageUrl: base.imageUrl,
    gifUrl: base.gifUrl,
    instructions: base.instructions,
    searchBlob
  };
}

export async function getCachedDatasetMeta(): Promise<CacheMeta | null> {
  const v2 = await idbGet<CacheMeta>(IDB_KEY_META_V2);
  if (v2) return v2;
  return idbGet<CacheMeta>(IDB_KEY_META_V1);
}

/**
 * 读取本地离线图库缓存；若设备上仅存有旧版 items_v1（纯英文 + 粗肌群），
 * 自动在本地无损升级为 items_v2（中文名 + 中文搜索索引 + 26 细分肌群），无需重新下载 17 MB！
 */
export async function loadCachedDataset(): Promise<SlimDatasetExercise[] | null> {
  const v2 = await idbGet<SlimDatasetExercise[]>(IDB_KEY_ITEMS_V2);
  if (v2 && v2.length > 0 && v2[0].searchBlob && v2[0].nameZh) {
    return v2;
  }

  const v1 = await idbGet<LegacyV1Item[]>(IDB_KEY_ITEMS_V1);
  if (v1 && v1.length > 0) {
    const migrated: SlimDatasetExercise[] = v1
      .filter((it) => it && it.id && it.name)
      .map((it) =>
        enrichToV2({
          id: it.id,
          name: it.name,
          bodyPart: it.bodyPart || '',
          equipment: it.equipment || 'BODYWEIGHT',
          target: it.target || '',
          secondaryMusclesRaw: Array.isArray(it.secondaryMusclesRaw) ? it.secondaryMusclesRaw : [],
          imageUrl: it.imageUrl || buildDatasetImageUrl(it.id),
          gifUrl: it.gifUrl || buildDatasetGifUrl(it.id),
          instructions: Array.isArray(it.instructions) ? it.instructions : []
        })
      );

    if (migrated.length > 0) {
      const oldMeta = await idbGet<CacheMeta>(IDB_KEY_META_V1);
      await idbSet(IDB_KEY_ITEMS_V2, migrated);
      await idbSet(IDB_KEY_META_V2, {
        count: migrated.length,
        syncedAtMs: oldMeta?.syncedAtMs || Date.now()
      } satisfies CacheMeta);
      return migrated;
    }
  }

  return null;
}

function splitToSteps(val: unknown): string[] {
  if (Array.isArray(val) && val.length > 0) {
    return val.map((x) => String(x).trim()).filter(Boolean);
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(/\r?\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * 提取步骤说明：优先使用 hasaneyldrm/exercises-dataset 官方的 instruction_steps.zh 数组，
 * 其次回退 instructions.zh 字符串，最后回退英文步骤。
 */
function extractInstructions(raw: Record<string, unknown>): string[] {
  const stepObj = raw.instruction_steps;
  if (stepObj && typeof stepObj === 'object' && !Array.isArray(stepObj)) {
    const obj = stepObj as Record<string, unknown>;
    const zhSteps = splitToSteps(obj.zh ?? obj['zh-CN'] ?? obj['zh-cn']);
    if (zhSteps.length > 0) return zhSteps;
    const enSteps = splitToSteps(obj.en);
    if (enSteps.length > 0) return enSteps;
  }

  const inst = raw.instructions;
  if (Array.isArray(inst)) {
    return inst.map((x) => String(x).trim()).filter(Boolean);
  }
  if (inst && typeof inst === 'object') {
    const obj = inst as Record<string, unknown>;
    const zhVal = splitToSteps(obj.zh ?? obj['zh-CN'] ?? obj['zh-cn']);
    if (zhVal.length > 0) return zhVal;
    const enVal = splitToSteps(obj.en);
    if (enVal.length > 0) return enVal;
  }
  return [];
}

function extractName(raw: Record<string, unknown>): string {
  if (typeof raw.name === 'string' && raw.name.trim()) return raw.name.trim();
  if (raw.name && typeof raw.name === 'object') {
    const obj = raw.name as Record<string, unknown>;
    const zh = obj.zh ?? obj['zh-CN'];
    if (typeof zh === 'string' && zh.trim()) return zh.trim();
    if (typeof obj.en === 'string' && obj.en.trim()) return obj.en.trim();
  }
  return 'Unknown Exercise';
}

function normalizeRecord(raw: Record<string, unknown>): SlimDatasetExercise | null {
  const mediaId = String(raw.media_id || raw.id || '').trim();
  const imageField = String(raw.image || '').trim();
  const gifField = String(raw.gif_url || raw.gifUrl || '').trim();

  const imageUrl = imageField
    ? buildDatasetImageUrl(imageField)
    : mediaId
    ? buildDatasetImageUrl(mediaId)
    : '';
  const gifUrl = gifField
    ? buildDatasetGifUrl(gifField)
    : mediaId
    ? buildDatasetGifUrl(mediaId)
    : '';

  if (!imageUrl && !gifUrl) return null;

  const target = String(raw.target || '').trim();
  const secondaryRaw = Array.isArray(raw.secondary_muscles)
    ? raw.secondary_muscles.map((x) => String(x).trim()).filter(Boolean)
    : Array.isArray(raw.secondaryMuscles)
    ? raw.secondaryMuscles.map((x) => String(x).trim()).filter(Boolean)
    : [];

  const bodyPart = String(raw.body_part || raw.bodyPart || raw.muscle_group || '').trim();
  const equipmentRaw = String(raw.equipment || '').trim();
  const englishName = extractName(raw);

  return enrichToV2({
    id: mediaId || englishName,
    name: englishName,
    bodyPart,
    equipment: mapDatasetEquipment(equipmentRaw),
    target,
    secondaryMusclesRaw: secondaryRaw,
    imageUrl,
    gifUrl,
    instructions: extractInstructions(raw)
  });
}

/**
 * 从 hasaneyldrm/exercises-dataset 按需拉取 data/exercises.json，
 * 解析中文译名、中文步骤与 26 项精细肌群后写入 IndexedDB（items_v2）。
 */
export async function syncExercisesDataset(
  onProgress?: (msg: string) => void
): Promise<SlimDatasetExercise[]> {
  const urls = [
    `${EXERCISES_DATASET_RAW_BASE}/data/exercises.json`,
    `${EXERCISES_DATASET_CDN_BASE}/data/exercises.json`
  ];

  let lastErr: unknown = null;
  for (const url of urls) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);
    try {
      onProgress?.(
        url.includes('jsdelivr') ? '备用 CDN 下载图库数据中...' : '正在从 GitHub 拉取 1,324 个动作图库...'
      );
      const resp = await fetch(url, { signal: controller.signal });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      onProgress?.('正在生成中文动作名、细分肌群与中文步骤索引...');
      const json = (await resp.json()) as unknown;
      const list = Array.isArray(json)
        ? json
        : json &&
          typeof json === 'object' &&
          Array.isArray((json as Record<string, unknown>).exercises)
        ? ((json as Record<string, unknown>).exercises as unknown[])
        : [];

      const slim: SlimDatasetExercise[] = [];
      for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const normalized = normalizeRecord(item as Record<string, unknown>);
        if (normalized) slim.push(normalized);
      }

      if (slim.length === 0) {
        throw new Error('数据集格式解析为空');
      }

      await idbSet(IDB_KEY_ITEMS_V2, slim);
      await idbSet(IDB_KEY_META_V2, { count: slim.length, syncedAtMs: Date.now() } satisfies CacheMeta);
      onProgress?.(`已同步 ${slim.length} 个动作图解（含中文与细分肌群）`);
      return slim;
    } catch (err) {
      lastErr = err;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('下载图库失败，请检查网络连接后重试');
}

function scoreMatch(candidateName: string, query: string): number {
  const c = candidateName.toLowerCase().trim();
  const q = query.toLowerCase().trim();
  if (!c || !q) return 0;
  if (c === q) return 100;
  if (c.includes(q)) return 80 - Math.min(20, Math.abs(c.length - q.length));
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 0;
  let matched = 0;
  for (const t of tokens) {
    if (c.includes(t)) matched++;
  }
  return matched === tokens.length ? 65 : Math.round((matched / tokens.length) * 40);
}

/**
 * 在已同步的 1,324 动作索引中为本地动作寻找最佳匹配（支持英文与中文名）
 */
export function findBestDatasetMatch(
  exercise: Exercise,
  catalog: SlimDatasetExercise[]
): SlimDatasetExercise | null {
  if (catalog.length === 0) return null;

  if (exercise.datasetId) {
    const exact = catalog.find((item) => item.id === exercise.datasetId);
    if (exact) return exact;
  }

  const builtIn = BUILT_IN_EXERCISE_GUIDES[exercise.name];
  const queries = builtIn
    ? [...builtIn.englishMatchCandidates, exercise.name]
    : exercise.nameEn
    ? [exercise.nameEn, exercise.name]
    : [exercise.name];

  let best: SlimDatasetExercise | null = null;
  let bestScore = 0;

  for (const item of catalog) {
    for (const q of queries) {
      const scoreEn = scoreMatch(item.name, q);
      const scoreZh = scoreMatch(item.nameZh, q);
      const score = Math.max(scoreEn, scoreZh);
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }
  }

  return bestScore >= 55 ? best : null;
}

function hasCoarseMuscle(list?: MuscleId[]): boolean {
  if (!list || list.length === 0) return true;
  return list.some((m) => m === 'shoulders' || m === 'traps');
}

export function buildPatchFromDatasetItem(
  existing: Exercise,
  item: SlimDatasetExercise
): Partial<Exercise> {
  return {
    nameEn: existing.nameEn || item.name,
    datasetId: item.id,
    imageUrl: item.imageUrl,
    gifUrl: item.gifUrl,
    primaryMuscles: hasCoarseMuscle(existing.primaryMuscles)
      ? item.primaryMuscles
      : existing.primaryMuscles,
    secondaryMuscles: hasCoarseMuscle(existing.secondaryMuscles)
      ? item.secondaryMuscles
      : existing.secondaryMuscles,
    instructions:
      existing.instructions && existing.instructions.length > 0
        ? existing.instructions
        : item.instructions,
    attribution: EXERCISES_DATASET_ATTRIBUTION
  };
}
