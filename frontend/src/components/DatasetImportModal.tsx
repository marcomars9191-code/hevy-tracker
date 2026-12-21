import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Search,
  Download,
  RefreshCw,
  CheckCircle2,
  Plus,
  AlertTriangle,
  Database,
  Sparkles
} from 'lucide-react';
import {
  ANATOMY_MUSCLE_LABELS,
  Exercise,
  MuscleGroup,
  MuscleId,
  matchesSubMuscleFilter
} from '../types/workout';
import { EXERCISES_DATASET_ATTRIBUTION } from '../data/exerciseGuides';
import { matchesSearchBlob } from '../data/exerciseTranslator';
import {
  SlimDatasetExercise,
  buildPatchFromDatasetItem,
  findBestDatasetMatch,
  getCachedDatasetMeta,
  loadCachedDataset,
  syncExercisesDataset
} from '../storage/exerciseDatasetCache';
import { ExerciseMediaThumb } from './ExerciseMediaThumb';
import { FineMuscleFilterBar } from './FineMuscleFilterBar';
import { workoutApi } from '../api/client';
import { haptics } from '../utils/haptics';

interface DatasetImportModalProps {
  existingExercises: Exercise[];
  onClose: () => void;
  onChanged: () => void | Promise<void>;
}

const SHORT_GROUP_LABELS: Record<MuscleGroup, string> = {
  ALL: '全部',
  CHEST: '胸部',
  BACK: '背部',
  SHOULDERS: '肩部',
  LEGS: '腿臀',
  ARMS: '手臂',
  CORE: '核心'
};

export const DatasetImportModal: React.FC<DatasetImportModalProps> = ({
  existingExercises,
  onClose,
  onChanged
}) => {
  const [catalog, setCatalog] = useState<SlimDatasetExercise[]>([]);
  const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const [loadingCache, setLoadingCache] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup>('ALL');
  const [fineMuscle, setFineMuscle] = useState<MuscleId | null>(null);
  const [includeSecondary, setIncludeSecondary] = useState(false);
  const [visibleCount, setVisibleCount] = useState(40);
  const [importingId, setImportingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [meta, items] = await Promise.all([
          getCachedDatasetMeta(),
          loadCachedDataset()
        ]);
        if (!active) return;
        if (items && items.length > 0) {
          setCatalog(items);
          setSyncedAt(meta?.syncedAtMs || Date.now());
        }
      } finally {
        if (active) setLoadingCache(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSync = async () => {
    haptics.light();
    setSyncing(true);
    setErrorMsg('');
    setNoticeMsg('');
    setProgressMsg('准备连接 GitHub...');
    try {
      const items = await syncExercisesDataset((msg) => setProgressMsg(msg));
      setCatalog(items);
      setSyncedAt(Date.now());
      haptics.success();
      setNoticeMsg(`已同步并缓存 ${items.length} 个中文动作索引与细分肌群分类。`);
    } catch (err) {
      haptics.warning();
      setErrorMsg(err instanceof Error ? err.message : '同步失败，请稍后重试');
    } finally {
      setSyncing(false);
      setProgressMsg('');
    }
  };

  const handleAutoMatchAll = async () => {
    if (catalog.length === 0) return;
    setErrorMsg('');
    setNoticeMsg('');
    const patches: Array<{ id: number; patch: Partial<Omit<Exercise, 'id'>> }> = [];
    for (const ex of existingExercises) {
      const hasLegacyCoarse =
        ex.primaryMuscles?.some((m) => m === 'shoulders' || m === 'traps') ||
        ex.secondaryMuscles?.some((m) => m === 'shoulders' || m === 'traps');
      if (
        ex.gifUrl &&
        ex.imageUrl &&
        ex.nameEn &&
        !hasLegacyCoarse &&
        ex.instructions &&
        ex.instructions.length > 0
      ) {
        continue;
      }
      const match = findBestDatasetMatch(ex, catalog);
      if (match) {
        patches.push({
          id: ex.id,
          patch: buildPatchFromDatasetItem(ex, match)
        });
      }
    }

    if (patches.length === 0) {
      setNoticeMsg('当前所有可匹配的动作均已补全图解与细分肌群信息。');
      return;
    }

    const updatedCount = await workoutApi.bulkPatchExercises(patches);
    await onChanged();
    haptics.success();
    setNoticeMsg(`已自动为 ${updatedCount} 个本地动作补全 GIF 动图、示意图与细分肌群！`);
  };

  const importedIdSet = useMemo(() => {
    const s = new Set<string>();
    for (const ex of existingExercises) {
      if (ex.datasetId) s.add(ex.datasetId);
      s.add(ex.name.trim().toLowerCase());
      if (ex.nameEn) s.add(ex.nameEn.trim().toLowerCase());
    }
    return s;
  }, [existingExercises]);

  const filtered = useMemo(() => {
    const hasQuery = Boolean(query.trim());
    const matched: Array<{ item: SlimDatasetExercise; rank: number }> = [];

    for (const item of catalog) {
      let rank = 0;
      if (fineMuscle) {
        const hit = matchesSubMuscleFilter(
          item.primaryMuscles,
          item.secondaryMuscles,
          fineMuscle,
          !includeSecondary
        );
        if (!hit) continue;
        rank = hit === 'PRIMARY' ? 0 : 1;
      } else if (group !== 'ALL' && item.muscleGroup !== group) {
        continue;
      }

      if (hasQuery && !matchesSearchBlob(item.searchBlob, query)) {
        continue;
      }

      matched.push({ item, rank });
    }

    if (fineMuscle) {
      matched.sort((a, b) => a.rank - b.rank);
    }

    return matched.map((m) => m.item);
  }, [catalog, query, group, fineMuscle, includeSecondary]);

  const visibleItems = filtered.slice(0, visibleCount);

  const handleImportOne = async (item: SlimDatasetExercise) => {
    setImportingId(item.id);
    setErrorMsg('');
    try {
      const targetName = item.nameZh || item.name;
      await workoutApi.createExercise({
        name: targetName,
        nameEn: item.name,
        muscleGroup: item.muscleGroup,
        equipment: item.equipment,
        notes: item.primaryMuscles.length
          ? `主练：${item.primaryMuscles.map((m) => ANATOMY_MUSCLE_LABELS[m]).join('、')}`
          : item.targetZh || (item.target ? `目标肌群：${item.target}` : ''),
        datasetId: item.id,
        imageUrl: item.imageUrl,
        gifUrl: item.gifUrl,
        primaryMuscles: item.primaryMuscles,
        secondaryMuscles: item.secondaryMuscles,
        instructions: item.instructions,
        tips: [],
        attribution: EXERCISES_DATASET_ATTRIBUTION
      });
      await onChanged();
      haptics.success();
    } catch (err) {
      haptics.warning();
      setErrorMsg(err instanceof Error ? err.message : '导入失败');
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={() => {
        haptics.light();
        onClose();
      }}
    >
      <div
        className="animate-slide-up flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#131822] dark:ring-1 dark:ring-slate-800 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部栏（优化手机端单行不掉孤字） */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 truncate text-base font-extrabold text-slate-900 dark:text-slate-100">
              <Database className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span className="truncate">在线图库（exercises-dataset）</span>
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              hasaneyldrm/exercises-dataset · 1,324 个中英双语动作
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onClose();
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 同步控制区（双按钮禁止孤字换行） */}
        <div className="space-y-2.5 border-b border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-[#0B0E14]/60">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-2.5 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60"
            >
              {syncing ? (
                <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5 shrink-0" />
              )}
              {catalog.length > 0 ? '重新同步索引' : '下载图库 (~17MB)'}
            </button>

            {catalog.length > 0 && (
              <button
                type="button"
                onClick={handleAutoMatchAll}
                className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-2.5 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                一键补全动作图解
              </button>
            )}
          </div>

          {syncedAt && !syncing && (
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                已缓存 <span className="font-bold text-slate-700 dark:text-slate-200">{catalog.length}</span> 个动作（
                {new Date(syncedAt).toLocaleString()}）
              </span>
              {(query || group !== 'ALL' || fineMuscle) && (
                <span className="shrink-0 font-semibold text-blue-600 dark:text-blue-400">
                  匹配 {filtered.length} 个
                </span>
              )}
            </div>
          )}

          {syncing && progressMsg && (
            <div className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              {progressMsg}
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          {noticeMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{noticeMsg}</span>
            </div>
          )}
        </div>

        {/* 检索区与列表 */}
        {loadingCache ? (
          <div className="py-12 text-center text-xs text-slate-400">读取本地图库缓存中...</div>
        ) : catalog.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <Database className="h-10 w-10 text-slate-300 dark:text-slate-700" />
            <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
              尚未下载在线动作索引
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-slate-400">
              建议在 Wi-Fi 下点击上方「下载图库」。索引会自动转为中文并按细分肌群分类缓存在 IndexedDB，不占 localStorage 空间。
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2.5 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setVisibleCount(40);
                  }}
                  placeholder="搜中文/英文/肌群：如 上斜方肌、三角肌后束、下拉、row..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setVisibleCount(40);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600"
                    aria-label="清空搜索"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <FineMuscleFilterBar
                group={group}
                fineMuscle={fineMuscle}
                includeSecondary={includeSecondary}
                compact
                onGroupChange={(g) => {
                  setGroup(g);
                  setVisibleCount(40);
                }}
                onFineMuscleChange={(m) => {
                  setFineMuscle(m);
                  setVisibleCount(40);
                }}
                onIncludeSecondaryChange={(v) => {
                  setIncludeSecondary(v);
                  setVisibleCount(40);
                }}
              />
            </div>

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-4 dark:divide-slate-800">
              {visibleItems.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  没有匹配当前筛选条件{query ? `「${query}」` : ''}的动作
                </div>
              ) : (
                <>
                  {visibleItems.map((item) => {
                    const exists =
                      importedIdSet.has(item.id) ||
                      importedIdSet.has((item.nameZh || '').trim().toLowerCase()) ||
                      importedIdSet.has(item.name.trim().toLowerCase());
                    const primaryLabels = item.primaryMuscles
                      .map((m) => ANATOMY_MUSCLE_LABELS[m])
                      .slice(0, 2)
                      .join(' · ');
                    return (
                      <div key={item.id} className="flex items-center gap-3 py-2.5">
                        <ExerciseMediaThumb
                          imageUrl={item.imageUrl}
                          gifUrl={item.gifUrl}
                          name={item.nameZh || item.name}
                          size="sm"
                          showGifBadge
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13px] font-bold text-slate-900 dark:text-slate-100">
                            {item.nameZh || item.name}
                          </div>
                          {item.nameZh && item.nameZh !== item.name && (
                            <div className="truncate text-[10px] capitalize text-slate-400">
                              {item.name}
                            </div>
                          )}
                          <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-slate-400">
                            <span>{SHORT_GROUP_LABELS[item.muscleGroup]}</span>
                            <span>·</span>
                            <span>{item.equipmentZh || item.equipment}</span>
                            {primaryLabels && (
                              <>
                                <span>·</span>
                                <span className="font-medium text-rose-600 dark:text-rose-400">
                                  {primaryLabels}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {exists ? (
                          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 dark:bg-slate-800">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            已有
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleImportOne(item)}
                            disabled={importingId === item.id}
                            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm transition active:scale-[0.97] disabled:opacity-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {importingId === item.id ? '导入中' : '导入'}
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {filtered.length > visibleCount && (
                    <div className="py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((c) => c + 50)}
                        className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        加载更多（剩余 {filtered.length - visibleCount} 个）
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
