import {
  BUILT_IN_EXERCISE_GUIDES,
  EXERCISES_DATASET_ATTRIBUTION,
  EXERCISES_DATASET_CDN_BASE,
  EXERCISES_DATASET_RAW_BASE,
  buildDatasetGifUrl,
  buildDatasetImageUrl,
  mapDatasetBodyPartToGroup,
  mapDatasetEquipment,
  mapDatasetMuscleToIds
} from '../data/exerciseGuides';
import { Exercise, MuscleGroup, MuscleId } from '../types/workout';

export interface SlimDatasetExercise {
  id: string;
  name: string;
  bodyPart: string;
  muscleGroup: Exclude<MuscleGroup, 'ALL'>;
  equipment: string;
  target: string;
  secondaryMusclesRaw: string[];
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  imageUrl: string;
  gifUrl: string;
  instructions: string[];
}

const IDB_NAME = 'hevy_exercise_dataset_db';
const IDB_VERSION = 1;
const IDB_STORE = 'catalog';
const IDB_KEY_ITEMS = 'items_v1';
const IDB_KEY_META = 'meta_v1';

interface CacheMeta {
  count: number;
  syncedAtMs: number;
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

export async function getCachedDatasetMeta(): Promise<CacheMeta | null> {
  return idbGet<CacheMeta>(IDB_KEY_META);
}

export async function loadCachedDataset(): Promise<SlimDatasetExercise[] | null> {
  return idbGet<SlimDatasetExercise[]>(IDB_KEY_ITEMS);
}

function extractInstructions(raw: Record<string, unknown>): string[] {
  const inst = raw.instructions;
  if (Array.isArray(inst)) {
    return inst.map((x) => String(x)).filter(Boolean);
  }
  if (inst && typeof inst === 'object') {
    const obj = inst as Record<string, unknown>;
    const zhVal = obj.zh ?? obj['zh-CN'] ?? obj['zh-cn'];
    if (Array.isArray(zhVal) && zhVal.length > 0) {
      return zhVal.map((x) => String(x)).filter(Boolean);
    }
    if (typeof zhVal === 'string' && zhVal.trim()) {
      return zhVal
        .split(/\r?\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    const enVal = obj.en;
    if (Array.isArray(enVal) && enVal.length > 0) {
      return enVal.map((x) => String(x)).filter(Boolean);
    }
    if (typeof enVal === 'string' && enVal.trim()) {
      return enVal
        .split(/\r?\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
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

  const primarySet = new Set<MuscleId>(mapDatasetMuscleToIds(target));
  const secondarySet = new Set<MuscleId>();
  for (const m of secondaryRaw) {
    for (const mapped of mapDatasetMuscleToIds(m)) {
      if (!primarySet.has(mapped)) {
        secondarySet.add(mapped);
      }
    }
  }

  const bodyPart = String(raw.body_part || raw.bodyPart || raw.muscle_group || '').trim();
  const equipmentRaw = String(raw.equipment || '').trim();

  return {
    id: mediaId || `${extractName(raw)}`,
    name: extractName(raw),
    bodyPart,
    muscleGroup: mapDatasetBodyPartToGroup(bodyPart || target),
    equipment: mapDatasetEquipment(equipmentRaw),
    target,
    secondaryMusclesRaw: secondaryRaw,
    primaryMuscles: Array.from(primarySet),
    secondaryMuscles: Array.from(secondarySet),
    imageUrl,
    gifUrl,
    instructions: extractInstructions(raw)
  };
}

/**
 * 从 hasaneyldrm/exercises-dataset 按需拉取 data/exercises.json，
 * 解析精简后写入 IndexedDB，供离线检索与一键为本地动作补图使用。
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
      onProgress?.(url.includes('jsdelivr') ? '备用 CDN 下载图库数据中...' : '正在从 GitHub 拉取 1,324 个动作图库...');
      const resp = await fetch(url, { signal: controller.signal });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      onProgress?.('正在解析动作索引与中文指南...');
      const json = (await resp.json()) as unknown;
      const list = Array.isArray(json)
        ? json
        : json && typeof json === 'object' && Array.isArray((json as Record<string, unknown>).exercises)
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

      await idbSet(IDB_KEY_ITEMS, slim);
      await idbSet(IDB_KEY_META, { count: slim.length, syncedAtMs: Date.now() } satisfies CacheMeta);
      onProgress?.(`已同步 ${slim.length} 个动作图解`);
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
 * 在已同步的 1,324 动作索引中为本地动作寻找最佳匹配
 */
export function findBestDatasetMatch(
  exercise: Exercise,
  catalog: SlimDatasetExercise[]
): SlimDatasetExercise | null {
  if (catalog.length === 0) return null;

  // 若已有 datasetId，直接精确命中
  if (exercise.datasetId) {
    const exact = catalog.find((item) => item.id === exercise.datasetId);
    if (exact) return exact;
  }

  const builtIn = BUILT_IN_EXERCISE_GUIDES[exercise.name];
  const queries = builtIn ? builtIn.englishMatchCandidates : [exercise.name];

  let best: SlimDatasetExercise | null = null;
  let bestScore = 0;

  for (const item of catalog) {
    for (const q of queries) {
      const score = scoreMatch(item.name, q);
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }
  }

  return bestScore >= 55 ? best : null;
}

export function buildPatchFromDatasetItem(
  existing: Exercise,
  item: SlimDatasetExercise
): Partial<Exercise> {
  return {
    datasetId: item.id,
    imageUrl: item.imageUrl,
    gifUrl: item.gifUrl,
    primaryMuscles:
      existing.primaryMuscles && existing.primaryMuscles.length > 0
        ? existing.primaryMuscles
        : item.primaryMuscles,
    secondaryMuscles:
      existing.secondaryMuscles && existing.secondaryMuscles.length > 0
        ? existing.secondaryMuscles
        : item.secondaryMuscles,
    instructions:
      existing.instructions && existing.instructions.length > 0
        ? existing.instructions
        : item.instructions,
    attribution: EXERCISES_DATASET_ATTRIBUTION
  };
}
