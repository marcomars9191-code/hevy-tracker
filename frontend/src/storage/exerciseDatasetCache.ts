import {
  BUILT_IN_EXERCISE_GUIDES,
  EXERCISES_DATASET_ATTRIBUTION,
  EXERCISES_DATASET_CDN_BASE,
  EXERCISES_DATASET_RAW_BASE,
  buildDatasetGifUrl,
  buildDatasetImageUrl,
  isAllLegacyMuscleIds,
  mapDatasetBodyPartToGroup,
  mapDatasetEquipment
} from '../data/exerciseGuides';
import {
  classifyFineMuscles,
  translateEquipmentToZh,
  translateExerciseNameToZh
} from '../data/exerciseTranslator';
import { ConcreteMuscleGroup, Exercise, FineMuscleId } from '../types/workout';

export interface SlimDatasetExercise {
  id: string;
  /** 英文原名（来自 exercises-dataset） */
  name: string;
  /** 中文动作名（优先使用上游中文字段，缺失时由离线翻译引擎生成） */
  nameZh: string;
  bodyPart: string;
  muscleGroup: ConcreteMuscleGroup;
  equipment: string;
  equipmentZh: string;
  target: string;
  secondaryMusclesRaw: string[];
  primaryMuscles: FineMuscleId[];
  secondaryMuscles: FineMuscleId[];
  imageUrl: string;
  gifUrl: string;
  instructions: string[];
  hasZhInstructions?: boolean;
}

const IDB_NAME = 'hevy_exercise_dataset_db';
const IDB_VERSION = 1;
const IDB_STORE = 'catalog';
const IDB_KEY_ITEMS_V1 = 'items_v1';
const IDB_KEY_ITEMS_V2 = 'items_v2';
const IDB_KEY_META = 'meta_v1';
const CURRENT_SCHEMA_VERSION = 2;

export interface CacheMeta {
  count: number;
  syncedAtMs: number;
  schemaVersion?: number;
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

function hasChinese(str: string): boolean {
  return /[\u4e00-\u9fa5]/.test(str);
}

/**
 * 为缓存中的旧版条目（items_v1）无损补充中文动作名、中文器械名及 25 细化解剖肌群，
 * 让已下载过 1,324 个动作的用户无需重新下载 17 MB 即可立即体验中文与细化筛选。
 */
function upgradeLegacyCatalogItem(raw: Partial<SlimDatasetExercise>): SlimDatasetExercise | null {
  const enName = String(raw.name || '').trim();
  if (!enName && !raw.nameZh) return null;

  const classified = classifyFineMuscles({
    name: enName || String(raw.nameZh || ''),
    target: raw.target,
    secondaryRaw: raw.secondaryMusclesRaw,
    bodyPart: raw.bodyPart
  });

  const existingZh = raw.nameZh && raw.nameZh.trim() ? raw.nameZh.trim() : '';
  const nameZh = existingZh || translateExerciseNameToZh(enName);
  const equipment = raw.equipment || mapDatasetEquipment('');
  const equipmentZh = raw.equipmentZh || translateEquipmentToZh(equipment);
  const instructions = Array.isArray(raw.instructions) ? raw.instructions : [];

  return {
    id: String(raw.id || enName),
    name: enName || nameZh,
    nameZh,
    bodyPart: raw.bodyPart || '',
    muscleGroup: raw.muscleGroup || mapDatasetBodyPartToGroup(raw.bodyPart || raw.target),
    equipment,
    equipmentZh,
    target: raw.target || '',
    secondaryMusclesRaw: Array.isArray(raw.secondaryMusclesRaw) ? raw.secondaryMusclesRaw : [],
    primaryMuscles: classified.primaryMuscles,
    secondaryMuscles: classified.secondaryMuscles,
    imageUrl: raw.imageUrl || '',
    gifUrl: raw.gifUrl || '',
    instructions,
    hasZhInstructions: raw.hasZhInstructions ?? instructions.some((line) => hasChinese(line))
  };
}

export async function getCachedDatasetMeta(): Promise<CacheMeta | null> {
  return idbGet<CacheMeta>(IDB_KEY_META);
}

export async function loadCachedDataset(): Promise<{
  items: SlimDatasetExercise[];
  upgradedFromV1: boolean;
} | null> {
  // 优先读取已完成中文化与细化分类的 v2 索引
  const v2 = await idbGet<SlimDatasetExercise[]>(IDB_KEY_ITEMS_V2);
  if (v2 && v2.length > 0) {
    return { items: v2, upgradedFromV1: false };
  }

  // 自动无损迁移旧版 v1 英文缓存（无需重下 17 MB）
  const v1 = await idbGet<Array<Partial<SlimDatasetExercise>>>(IDB_KEY_ITEMS_V1);
  if (v1 && v1.length > 0) {
    const upgraded: SlimDatasetExercise[] = [];
    for (const item of v1) {
      const next = upgradeLegacyCatalogItem(item);
      if (next) upgraded.push(next);
    }
    if (upgraded.length > 0) {
      const prevMeta = await getCachedDatasetMeta();
      await idbSet(IDB_KEY_ITEMS_V2, upgraded);
      await idbSet(IDB_KEY_META, {
        count: upgraded.length,
        syncedAtMs: prevMeta?.syncedAtMs || Date.now(),
        schemaVersion: CURRENT_SCHEMA_VERSION
      } satisfies CacheMeta);
      return { items: upgraded, upgradedFromV1: true };
    }
  }

  return null;
}

function extractInstructions(raw: Record<string, unknown>): {
  lines: string[];
  hasZh: boolean;
} {
  // 先检测常见的多语言中文字段变体
  const zhField = raw.instructions_zh ?? raw.instructionsZh;
  if (Array.isArray(zhField) && zhField.length > 0) {
    const lines = zhField.map((x) => String(x).trim()).filter(Boolean);
    if (lines.length > 0) return { lines, hasZh: lines.some(hasChinese) };
  }
  if (typeof zhField === 'string' && zhField.trim()) {
    const lines = zhField
      .split(/\r?\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length > 0) return { lines, hasZh: lines.some(hasChinese) };
  }

  const inst = raw.instructions;
  if (Array.isArray(inst)) {
    const lines = inst.map((x) => String(x).trim()).filter(Boolean);
    return { lines, hasZh: lines.some(hasChinese) };
  }
  if (inst && typeof inst === 'object') {
    const obj = inst as Record<string, unknown>;
    const zhVal = obj.zh ?? obj['zh-CN'] ?? obj['zh-cn'] ?? obj['zh_CN'] ?? obj.cn;
    if (Array.isArray(zhVal) && zhVal.length > 0) {
      const lines = zhVal.map((x) => String(x).trim()).filter(Boolean);
      return { lines, hasZh: lines.some(hasChinese) };
    }
    if (typeof zhVal === 'string' && zhVal.trim()) {
      const lines = zhVal
        .split(/\r?\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      return { lines, hasZh: lines.some(hasChinese) };
    }
    const enVal = obj.en;
    if (Array.isArray(enVal) && enVal.length > 0) {
      const lines = enVal.map((x) => String(x).trim()).filter(Boolean);
      return { lines, hasZh: false };
    }
    if (typeof enVal === 'string' && enVal.trim()) {
      const lines = enVal
        .split(/\r?\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      return { lines, hasZh: false };
    }
  }
  return { lines: [], hasZh: false };
}

function extractNames(raw: Record<string, unknown>): { en: string; zh: string } {
  let en = '';
  let zh = '';

  if (typeof raw.name_zh === 'string' && raw.name_zh.trim()) zh = raw.name_zh.trim();
  if (typeof raw.nameZh === 'string' && raw.nameZh.trim()) zh = raw.nameZh.trim();
  if (typeof raw.name_en === 'string' && raw.name_en.trim()) en = raw.name_en.trim();

  if (typeof raw.name === 'string' && raw.name.trim()) {
    const val = raw.name.trim();
    if (hasChinese(val)) {
      if (!zh) zh = val;
    } else if (!en) {
      en = val;
    }
  } else if (raw.name && typeof raw.name === 'object') {
    const obj = raw.name as Record<string, unknown>;
    const zCandidate = obj.zh ?? obj['zh-CN'] ?? obj['zh-cn'] ?? obj.cn;
    if (typeof zCandidate === 'string' && zCandidate.trim() && !zh) {
      zh = zCandidate.trim();
    }
    if (typeof obj.en === 'string' && obj.en.trim() && !en) {
      en = obj.en.trim();
    }
  }

  // 检查 translations 字段（若上游提供）
  if (!zh && raw.translations && typeof raw.translations === 'object') {
    const tObj = raw.translations as Record<string, unknown>;
    const zhTrans = tObj.zh ?? tObj['zh-CN'] ?? tObj['zh-cn'];
    if (zhTrans && typeof zhTrans === 'object') {
      const tn = (zhTrans as Record<string, unknown>).name;
      if (typeof tn === 'string' && tn.trim()) zh = tn.trim();
    }
  }

  const finalEn = en || zh || 'Unknown Exercise';
  const finalZh = zh || translateExerciseNameToZh(finalEn);
  return { en: finalEn, zh: finalZh };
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

  const { en, zh } = extractNames(raw);
  const target = String(raw.target || '').trim();
  const secondaryRaw = Array.isArray(raw.secondary_muscles)
    ? raw.secondary_muscles.map((x) => String(x).trim()).filter(Boolean)
    : Array.isArray(raw.secondaryMuscles)
    ? raw.secondaryMuscles.map((x) => String(x).trim()).filter(Boolean)
    : [];

  const bodyPart = String(raw.body_part || raw.bodyPart || raw.muscle_group || '').trim();
  const equipmentRaw = String(raw.equipment || '').trim();
  const equipment = mapDatasetEquipment(equipmentRaw);
  const equipmentZh = translateEquipmentToZh(equipmentRaw || equipment);

  const classified = classifyFineMuscles({
    name: en,
    target,
    secondaryRaw,
    bodyPart
  });
  const inst = extractInstructions(raw);

  return {
    id: mediaId || en,
    name: en,
    nameZh: zh,
    bodyPart,
    muscleGroup: mapDatasetBodyPartToGroup(bodyPart || target),
    equipment,
    equipmentZh,
    target,
    secondaryMusclesRaw: secondaryRaw,
    primaryMuscles: classified.primaryMuscles,
    secondaryMuscles: classified.secondaryMuscles,
    imageUrl,
    gifUrl,
    instructions: inst.lines,
    hasZhInstructions: inst.hasZh
  };
}

/**
 * 从 hasaneyldrm/exercises-dataset 按需拉取 data/exercises.json，
 * 解析翻译并细化肌群分类后写入 IndexedDB (items_v2)。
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
        url.includes('jsdelivr')
          ? '备用 CDN 下载图库数据中...'
          : '正在从 GitHub 拉取 1,324 个动作图库...'
      );
      const resp = await fetch(url, { signal: controller.signal });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      onProgress?.('正在生成中文名称并细化 25 个肌群分类...');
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
      await idbSet(IDB_KEY_META, {
        count: slim.length,
        syncedAtMs: Date.now(),
        schemaVersion: CURRENT_SCHEMA_VERSION
      } satisfies CacheMeta);
      onProgress?.(`已同步 ${slim.length} 个中文动作索引`);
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

  if (exercise.datasetId) {
    const exact = catalog.find((item) => item.id === exercise.datasetId);
    if (exact) return exact;
  }

  const builtIn = BUILT_IN_EXERCISE_GUIDES[exercise.name];
  const queries = [
    ...(exercise.englishName ? [exercise.englishName] : []),
    ...(builtIn ? builtIn.englishMatchCandidates : []),
    exercise.name
  ];

  let best: SlimDatasetExercise | null = null;
  let bestScore = 0;

  for (const item of catalog) {
    for (const q of queries) {
      const enScore = scoreMatch(item.name, q);
      const zhScore = scoreMatch(item.nameZh, q);
      const score = Math.max(enScore, zhScore);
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
  const shouldUpgradeMuscles = isAllLegacyMuscleIds(existing.primaryMuscles);
  return {
    datasetId: item.id,
    englishName: existing.englishName || item.name,
    imageUrl: item.imageUrl,
    gifUrl: item.gifUrl,
    primaryMuscles: shouldUpgradeMuscles ? item.primaryMuscles : existing.primaryMuscles,
    secondaryMuscles:
      shouldUpgradeMuscles || !existing.secondaryMuscles || existing.secondaryMuscles.length === 0
        ? item.secondaryMuscles
        : existing.secondaryMuscles,
    instructions:
      existing.instructions && existing.instructions.length > 0
        ? existing.instructions
        : item.instructions,
    attribution: EXERCISES_DATASET_ATTRIBUTION
  };
}
