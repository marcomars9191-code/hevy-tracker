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
  MUSCLE_GROUP_LABELS,
  MuscleGroup
} from '../types/workout';
import { EXERCISES_DATASET_ATTRIBUTION } from '../data/exerciseGuides';
import {
  SlimDatasetExercise,
  buildPatchFromDatasetItem,
  findBestDatasetMatch,
  getCachedDatasetMeta,
  loadCachedDataset,
  syncExercisesDataset
} from '../storage/exerciseDatasetCache';
import { ExerciseMediaThumb } from './ExerciseMediaThumb';
import { workoutApi } from '../api/client';
import { haptics } from '../utils/haptics';

interface DatasetImportModalProps {
  existingExercises: Exercise[];
  onClose: () => void;
  onChanged: () => void | Promise<void>;
}

const GROUPS: MuscleGroup[] = ['ALL', 'CHEST', 'BACK', 'SHOULDERS', 'LEGS', 'ARMS', 'CORE'];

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
        if (meta && items && items.length > 0) {
          setCatalog(items);
          setSyncedAt(meta.syncedAtMs);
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
      setNoticeMsg(`已缓存 ${items.length} 个动作图解到本地离线索引（IndexedDB）。`);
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
      if (ex.gifUrl && ex.imageUrl && ex.instructions && ex.instructions.length > 0) {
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
      setNoticeMsg('当前所有可匹配的动作均已补全图解。');
      return;
    }

    const updatedCount = await workoutApi.bulkPatchExercises(patches);
    await onChanged();
    haptics.success();
    setNoticeMsg(`已自动为 ${updatedCount} 个本地动作补全 GIF 动图、示意图和训练肌群！`);
  };

  const importedIdSet = useMemo(() => {
    const s = new Set<string>();
    for (const ex of existingExercises) {
      if (ex.datasetId) s.add(ex.datasetId);
      s.add(ex.name.trim().toLowerCase());
    }
    return s;
  }, [existingExercises]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      if (group !== 'ALL' && item.muscleGroup !== group) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.target.toLowerCase().includes(q) ||
        item.equipment.toLowerCase().includes(q)
      );
    });
  }, [catalog, query, group]);

  const visibleItems = filtered.slice(0, visibleCount);

  const handleImportOne = async (item: SlimDatasetExercise) => {
    setImportingId(item.id);
    setErrorMsg('');
    try {
      await workoutApi.createExercise({
        name: item.name,
        muscleGroup: item.muscleGroup,
        equipment: item.equipment,
        notes: item.target ? `目标肌群：${item.target}` : '',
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
        {/* 顶部栏 */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-slate-100">
              <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              在线图库（exercises-dataset）
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              来自 hasaneyldrm/exercises-dataset · 约 1,324 个动作图解
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onClose();
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 同步控制区 */}
        <div className="space-y-2.5 border-b border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-[#0B0E14]/60">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60"
            >
              {syncing ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {catalog.length > 0 ? '重新同步索引' : '首次下载图库 (~17 MB)'}
            </button>

            {catalog.length > 0 && (
              <button
                type="button"
                onClick={handleAutoMatchAll}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                一键补全现有动作图解
              </button>
            )}
          </div>

          {syncedAt && !syncing && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              已缓存 <span className="font-bold text-slate-700 dark:text-slate-200">{catalog.length}</span> 个动作（
              {new Date(syncedAt).toLocaleString()}）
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
              {noticeMsg}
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
              建议在 Wi-Fi 下点击上方「首次下载图库」。索引会精简缓存在 IndexedDB 中，不占用 localStorage 空间，且支持给内置 16 个动作自动补全动图。
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setVisibleCount(40);
                  }}
                  placeholder="搜索英文动作名 / 目标肌群 / 器械，如 bench press..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
                />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {GROUPS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setGroup(g);
                      setVisibleCount(40);
                    }}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      group === g
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {MUSCLE_GROUP_LABELS[g]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-4 dark:divide-slate-800">
              {visibleItems.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  没有匹配「{query}」的动作
                </div>
              ) : (
                <>
                  {visibleItems.map((item) => {
                    const exists =
                      importedIdSet.has(item.id) ||
                      importedIdSet.has(item.name.trim().toLowerCase());
                    return (
                      <div key={item.id} className="flex items-center gap-3 py-2.5">
                        <ExerciseMediaThumb
                          imageUrl={item.imageUrl}
                          gifUrl={item.gifUrl}
                          name={item.name}
                          size="sm"
                          showGifBadge
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold capitalize text-slate-900 dark:text-slate-100">
                            {item.name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                            <span>{MUSCLE_GROUP_LABELS[item.muscleGroup]}</span>
                            <span>·</span>
                            <span>{item.equipment}</span>
                            {item.primaryMuscles[0] && (
                              <>
                                <span>·</span>
                                <span className="text-rose-500">
                                  {ANATOMY_MUSCLE_LABELS[item.primaryMuscles[0]]}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {exists ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 dark:bg-slate-800">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            已有
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleImportOne(item)}
                            disabled={importingId === item.id}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm transition active:scale-[0.97] disabled:opacity-50"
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
