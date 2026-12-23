import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  ChevronRight,
  Database,
  BookOpen,
  X,
  Download,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import {
  ANATOMY_MUSCLE_LABELS,
  ConcreteMuscleGroup,
  Exercise,
  MUSCLE_GROUP_LABELS,
  MuscleGroup,
  MuscleId,
  expandMuscleIds,
  matchesSubMuscleFilter
} from '../types/workout';
import {
  buildExerciseSearchBlob,
  getEquipmentZhLabel,
  matchesSearchBlob
} from '../data/exerciseTranslator';
import { EXERCISES_DATASET_ATTRIBUTION } from '../data/exerciseGuides';
import {
  SlimDatasetExercise,
  buildPatchFromDatasetItem,
  findBestDatasetMatch,
  getCachedDatasetMeta,
  loadCachedDataset,
  syncExercisesDataset
} from '../storage/exerciseDatasetCache';
import { workoutApi } from '../api/client';
import { haptics } from '../utils/haptics';
import { ExerciseMediaThumb } from '../components/ExerciseMediaThumb';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { FineMuscleFilterBar } from '../components/FineMuscleFilterBar';

interface ExercisesPageProps {
  exercises: Exercise[];
  onRefresh: () => void | Promise<void>;
}

type LibraryScope = 'ALL' | 'LOCAL' | 'ONLINE';

const CONCRETE_GROUPS: ConcreteMuscleGroup[] = [
  'CHEST',
  'BACK',
  'SHOULDERS',
  'LEGS',
  'ARMS',
  'CORE'
];

const SHORT_GROUP_LABELS: Record<MuscleGroup, string> = {
  ALL: '全部',
  CHEST: '胸部',
  BACK: '背部',
  SHOULDERS: '肩部',
  LEGS: '腿臀',
  ARMS: '手臂',
  CORE: '核心'
};

const INITIAL_ONLINE_VISIBLE = 40;
const LOAD_MORE_STEP = 50;

function toPreviewExercise(item: SlimDatasetExercise): Exercise {
  return {
    id: -1,
    name: item.nameZh || item.name,
    nameEn: item.name,
    muscleGroup: item.muscleGroup,
    equipment: item.equipment,
    isCustom: false,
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
  };
}

export const ExercisesPage: React.FC<ExercisesPageProps> = ({ exercises, onRefresh }) => {
  // 统一筛选与搜索状态（同时作用于「我的动作」与内嵌「在线图库」）
  const [group, setGroup] = useState<MuscleGroup>('ALL');
  const [fineMuscle, setFineMuscle] = useState<MuscleId | null>(null);
  const [includeSecondary, setIncludeSecondary] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [scope, setScope] = useState<LibraryScope>('ALL');

  // 自定义动作表单状态
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState<ConcreteMuscleGroup>('BACK');
  const [newEquip, setNewEquip] = useState('DUMBBELL');
  const [newNotes, setNewNotes] = useState('');
  const [newInstructions, setNewInstructions] = useState('');
  const [newTips, setNewTips] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 动作详情 / 在线预览弹窗
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [previewOnlineItem, setPreviewOnlineItem] = useState<SlimDatasetExercise | null>(null);

  // 内嵌在线图库（exercises-dataset）状态
  const [catalog, setCatalog] = useState<SlimDatasetExercise[]>([]);
  const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const [loadingCache, setLoadingCache] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [visibleOnlineCount, setVisibleOnlineCount] = useState(INITIAL_ONLINE_VISIBLE);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [highlightSync, setHighlightSync] = useState(false);

  const syncCardRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
      toastTimerRef.current = null;
    }, 2400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  // 页面加载时读取 IndexedDB 本地缓存（若存在旧版 v1 会自动无损升级为中文 v2）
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
    for (const ex of exercises) {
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
    await onRefresh();
    haptics.success();
    setNoticeMsg(`已自动为 ${updatedCount} 个本地动作补全 GIF 动图、示意图与细分肌群！`);
  };

  const importedIdSet = useMemo(() => {
    const s = new Set<string>();
    for (const ex of exercises) {
      if (ex.datasetId) s.add(ex.datasetId);
      s.add(ex.name.trim().toLowerCase());
      if (ex.nameEn) s.add(ex.nameEn.trim().toLowerCase());
    }
    return s;
  }, [exercises]);

  // 本地「我的动作」筛选结果
  const filteredLocal = useMemo(() => {
    const hasQuery = Boolean(keyword.trim());
    const matched: Array<{ ex: Exercise; rank: number }> = [];

    for (const ex of exercises) {
      let rank = 0;
      if (fineMuscle) {
        const hit = matchesSubMuscleFilter(
          ex.primaryMuscles,
          ex.secondaryMuscles,
          fineMuscle,
          !includeSecondary
        );
        if (!hit) continue;
        rank = hit === 'PRIMARY' ? 0 : 1;
      } else if (group !== 'ALL' && ex.muscleGroup !== group) {
        continue;
      }

      if (hasQuery) {
        const blob = buildExerciseSearchBlob({
          name: ex.name,
          nameEn: ex.nameEn,
          muscleGroup: ex.muscleGroup,
          equipment: ex.equipment,
          primaryMuscles: ex.primaryMuscles,
          secondaryMuscles: ex.secondaryMuscles,
          notes: ex.notes
        });
        if (!matchesSearchBlob(blob, keyword)) continue;
      }

      matched.push({ ex, rank });
    }

    if (fineMuscle) {
      matched.sort((a, b) => a.rank - b.rank);
    }

    return matched.map((m) => m.ex);
  }, [exercises, group, fineMuscle, includeSecondary, keyword]);

  // 在线图库中尚未导入本地的动作（去重，避免与上方「我的动作」重复出现）
  const filteredOnline = useMemo(() => {
    const hasQuery = Boolean(keyword.trim());
    const matched: Array<{ item: SlimDatasetExercise; rank: number }> = [];

    for (const item of catalog) {
      const exists =
        importedIdSet.has(item.id) ||
        importedIdSet.has((item.nameZh || '').trim().toLowerCase()) ||
        importedIdSet.has(item.name.trim().toLowerCase());
      if (exists) continue;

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

      if (hasQuery && !matchesSearchBlob(item.searchBlob, keyword)) {
        continue;
      }

      matched.push({ item, rank });
    }

    if (fineMuscle) {
      matched.sort((a, b) => a.rank - b.rank);
    }

    return matched.map((m) => m.item);
  }, [catalog, importedIdSet, keyword, group, fineMuscle, includeSecondary]);

  const visibleOnlineItems = useMemo(
    () => filteredOnline.slice(0, visibleOnlineCount),
    [filteredOnline, visibleOnlineCount]
  );

  const withMediaCount = useMemo(
    () => exercises.filter((e) => Boolean(e.gifUrl || e.imageUrl)).length,
    [exercises]
  );

  const hasActiveFilter = Boolean(keyword.trim() || group !== 'ALL' || fineMuscle);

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
      await onRefresh();
      haptics.success();
      showToast(`已导入「${targetName}」到我的动作`);
    } catch (err) {
      haptics.warning();
      setErrorMsg(err instanceof Error ? err.message : '导入失败');
    } finally {
      setImportingId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      haptics.warning();
      return;
    }
    setSubmitting(true);
    try {
      await workoutApi.createExercise({
        name: newName.trim(),
        muscleGroup: newGroup,
        equipment: newEquip,
        notes: newNotes.trim() || undefined,
        instructions: newInstructions
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        tips: newTips
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
      });
      haptics.success();
      setNewName('');
      setNewNotes('');
      setNewInstructions('');
      setNewTips('');
      setShowAdd(false);
      await onRefresh();
    } catch {
      haptics.warning();
      alert('动作创建失败（可能名称已存在）');
    } finally {
      setSubmitting(false);
    }
  };

  const focusInlineSyncCard = () => {
    setSelectedExercise(null);
    setHighlightSync(true);
    window.setTimeout(() => {
      syncCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightSync(false);
      highlightTimerRef.current = null;
    }, 2200);
  };

  const showLocalSection = scope === 'ALL' || scope === 'LOCAL';
  const showOnlineSection = scope === 'ALL' || scope === 'ONLINE';

  return (
    <div className="animate-tab-enter mx-auto max-w-2xl space-y-4 p-4 pb-24">
      {/* 顶部标题与自定义动作入口 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            动作库
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            我的动作 {exercises.length} 个（已配图 {withMediaCount}）
            {catalog.length > 0 ? ` · 在线索引 ${catalog.length} 个` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            haptics.light();
            setShowAdd((v) => !v);
          }}
          className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
        >
          {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAdd ? '收起' : '自定义动作'}
        </button>
      </div>

      {/* 新增自定义动作表单 */}
      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="animate-modal-pop space-y-3 rounded-2xl border border-blue-200 bg-white p-4 shadow-sm dark:border-blue-500/40 dark:bg-[#131822]"
        >
          <div className="text-sm font-semibold text-slate-900 dark:text-white">新增自定义动作</div>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="动作名称（如：靠墙天使 / 胸椎伸展）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value as ConcreteMuscleGroup)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
            >
              {CONCRETE_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {MUSCLE_GROUP_LABELS[g]}
                </option>
              ))}
            </select>
            <select
              value={newEquip}
              onChange={(e) => setNewEquip(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white"
            >
              <option value="BARBELL">杠铃 (BARBELL)</option>
              <option value="DUMBBELL">哑铃 (DUMBBELL)</option>
              <option value="CABLE">绳索 (CABLE)</option>
              <option value="MACHINE">固定器械 (MACHINE)</option>
              <option value="BODYWEIGHT">自重 (BODYWEIGHT)</option>
            </select>
          </div>
          <input
            type="text"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="动作要点提示（可选）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <textarea
            rows={2}
            value={newInstructions}
            onChange={(e) => setNewInstructions(e.target.value)}
            placeholder="分步训练方法（选填，每行一条步骤）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <textarea
            rows={2}
            value={newTips}
            onChange={(e) => setNewTips(e.target.value)}
            placeholder="注意事项与常见错误（选填，每行一条）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500 dark:focus:bg-[#0B0E14]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? '保存中...' : '保存动作'}
          </button>
        </form>
      )}

      {/* 内嵌在线图库同步与一键补全控制条 */}
      <div
        ref={syncCardRef}
        className={`space-y-2.5 rounded-2xl border p-3.5 shadow-sm transition-all ${
          highlightSync
            ? 'border-blue-400 bg-blue-50/70 ring-2 ring-blue-300/60 dark:border-blue-500 dark:bg-blue-500/15 dark:ring-blue-500/30'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131822]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
              <Database className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
              <span className="truncate">在线图库（exercises-dataset）</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {loadingCache
                ? '读取本地图库缓存中...'
                : catalog.length > 0
                ? `已缓存 ${catalog.length} 个动作${syncedAt ? `（${new Date(syncedAt).toLocaleString()}）` : ''}`
                : 'hasaneyldrm/exercises-dataset · 1,324 个中英双语动作（Wi-Fi 下首次下载约 17MB）'}
            </p>
          </div>
          {catalog.length > 0 && hasActiveFilter && (
            <span className="shrink-0 whitespace-nowrap rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              待导入 {filteredOnline.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-2.5 py-2 text-xs font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60"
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
              className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-2.5 py-2 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              一键补全动作图解
            </button>
          )}
        </div>

        {syncing && progressMsg && (
          <div className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
            <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" />
            <span>{progressMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {noticeMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{noticeMsg}</span>
          </div>
        )}
      </div>

      {/* 统一搜索框 */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setVisibleOnlineCount(INITIAL_ONLINE_VISIBLE);
          }}
          placeholder="搜中文/英文/肌群：如 上斜方肌、三角肌后束、卧推、row..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#131822] dark:text-white dark:placeholder-slate-500"
        />
        {keyword && (
          <button
            type="button"
            onClick={() => {
              setKeyword('');
              setVisibleOnlineCount(INITIAL_ONLINE_VISIBLE);
            }}
            className="absolute right-2.5 top-2 rounded-full p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="清空搜索"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 统一两级精细肌群筛选栏 */}
      <FineMuscleFilterBar
        group={group}
        fineMuscle={fineMuscle}
        includeSecondary={includeSecondary}
        onGroupChange={(g) => {
          setGroup(g);
          setVisibleOnlineCount(INITIAL_ONLINE_VISIBLE);
        }}
        onFineMuscleChange={(m) => {
          setFineMuscle(m);
          setVisibleOnlineCount(INITIAL_ONLINE_VISIBLE);
        }}
        onIncludeSecondaryChange={(v) => {
          setIncludeSecondary(v);
          setVisibleOnlineCount(INITIAL_ONLINE_VISIBLE);
        }}
      />

      {/* 范围切换（全部 / 我的动作 / 未导入） */}
      <div className="flex items-center gap-1.5">
        {(
          [
            { key: 'ALL', label: `全部 (${filteredLocal.length + filteredOnline.length})` },
            { key: 'LOCAL', label: `我的动作 (${filteredLocal.length})` },
            { key: 'ONLINE', label: `在线可导入 (${filteredOnline.length})` }
          ] as Array<{ key: LibraryScope; label: string }>
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              haptics.light();
              setScope(tab.key);
            }}
            className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              scope === tab.key
                ? 'bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-900'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 区块 1：我的动作（已入库） */}
      {showLocalSection && (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs font-extrabold text-slate-600 dark:text-slate-300">
              我的动作（{filteredLocal.length}）
            </h2>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              点击查看动图、肌群图与编辑
            </span>
          </div>

          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800/80 dark:border-slate-800 dark:bg-[#131822]">
            {filteredLocal.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                当前筛选下暂无已入库动作
                {catalog.length > 0 && scope === 'ALL' && filteredOnline.length > 0
                  ? '，可直接在下方「在线图库」导入'
                  : ''}
              </div>
            ) : (
              filteredLocal.map((ex) => {
                const primaryExpanded = expandMuscleIds(ex.primaryMuscles);
                const primaryLabel = primaryExpanded.length
                  ? primaryExpanded.map((m) => ANATOMY_MUSCLE_LABELS[m]).slice(0, 2).join(' · ')
                  : MUSCLE_GROUP_LABELS[ex.muscleGroup];
                const hasGuide = Boolean(
                  (ex.instructions && ex.instructions.length > 0) ||
                    (ex.tips && ex.tips.length > 0)
                );
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setSelectedExercise(ex);
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <ExerciseMediaThumb
                      imageUrl={ex.imageUrl}
                      gifUrl={ex.gifUrl}
                      name={ex.name}
                      size="md"
                      showGifBadge
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                        <span className="truncate">{ex.name}</span>
                        {ex.isCustom && (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-0">
                            自定义
                          </span>
                        )}
                      </div>
                      {ex.nameEn && ex.nameEn !== ex.name && (
                        <div className="truncate text-[10px] capitalize text-slate-400">
                          {ex.nameEn}
                        </div>
                      )}
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-rose-600 dark:text-rose-400">
                          {primaryLabel}
                        </span>
                        <span>·</span>
                        <span>{getEquipmentZhLabel(ex.equipment)}</span>
                        {hasGuide && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400">
                              <BookOpen className="h-3 w-3" />
                              含教程
                            </span>
                          </>
                        )}
                      </div>
                      {ex.notes && (
                        <div className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                          {ex.notes}
                        </div>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                  </button>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* 区块 2：在线图库 · 可导入（直接内嵌在同一页面，无需打开独立页面/弹窗） */}
      {showOnlineSection && (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-600 dark:text-slate-300">
              <span>在线图库 · 可导入（{filteredOnline.length}）</span>
            </h2>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              点击动作预览 · 右侧一键导入
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#131822]">
            {loadingCache ? (
              <div className="px-4 py-10 text-center text-xs text-slate-400">
                读取本地图库缓存中...
              </div>
            ) : catalog.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <Database className="h-8 w-8 text-slate-300 dark:text-slate-700" />
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  尚未下载在线动作索引
                </div>
                <p className="max-w-xs text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
                  在上方点击「下载图库 (~17MB)」即可直接在动作库内搜索、预览并导入 1,324 个中英双语动作。索引缓存在 IndexedDB，不占 localStorage 空间。
                </p>
              </div>
            ) : visibleOnlineItems.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-slate-400 dark:text-slate-500">
                {hasActiveFilter
                  ? `没有更多匹配当前筛选条件${keyword.trim() ? `「${keyword.trim()}」` : ''}的未导入动作`
                  : '所有在线动作均已导入到我的动作中'}
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {visibleOnlineItems.map((item) => {
                    const primaryLabels = item.primaryMuscles
                      .map((m) => ANATOMY_MUSCLE_LABELS[m])
                      .slice(0, 2)
                      .join(' · ');
                    const displayTitle = item.nameZh || item.name;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            haptics.light();
                            setPreviewOnlineItem(item);
                          }}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <ExerciseMediaThumb
                            imageUrl={item.imageUrl}
                            gifUrl={item.gifUrl}
                            name={displayTitle}
                            size="md"
                            showGifBadge
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-bold text-slate-900 dark:text-slate-100">
                              {displayTitle}
                            </div>
                            {item.nameZh && item.nameZh !== item.name && (
                              <div className="truncate text-[10px] capitalize text-slate-400">
                                {item.name}
                              </div>
                            )}
                            <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-slate-400">
                              <span>{SHORT_GROUP_LABELS[item.muscleGroup]}</span>
                              <span>·</span>
                              <span>{item.equipmentZh || getEquipmentZhLabel(item.equipment)}</span>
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
                        </button>

                        <button
                          type="button"
                          onClick={() => handleImportOne(item)}
                          disabled={importingId === item.id}
                          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm transition active:scale-[0.97] disabled:opacity-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {importingId === item.id ? '导入中' : '导入'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {filteredOnline.length > visibleOnlineCount && (
                  <div className="border-t border-slate-100 py-3 text-center dark:border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => {
                        haptics.light();
                        setVisibleOnlineCount((c) => c + LOAD_MORE_STEP);
                      }}
                      className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      加载更多（剩余 {filteredOnline.length - visibleOnlineCount} 个）
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* 轻量导入反馈提示 */}
      {toastMsg && (
        <div className="pointer-events-none fixed bottom-20 left-0 right-0 z-40 flex justify-center px-4">
          <div className="animate-modal-pop inline-flex items-center gap-1.5 rounded-full bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-emerald-600">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400 dark:text-white" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}

      {/* 本地动作详情 / 编辑弹窗 */}
      {selectedExercise && (
        <ExerciseDetailModal
          exercise={selectedExercise}
          onClose={() => setSelectedExercise(null)}
          onUpdated={async (updated) => {
            setSelectedExercise(updated);
            await onRefresh();
          }}
          onOpenDatasetSync={focusInlineSyncCard}
        />
      )}

      {/* 在线动作只读预览弹窗 */}
      {previewOnlineItem && (
        <ExerciseDetailModal
          exercise={toPreviewExercise(previewOnlineItem)}
          onClose={() => setPreviewOnlineItem(null)}
        />
      )}
    </div>
  );
};
