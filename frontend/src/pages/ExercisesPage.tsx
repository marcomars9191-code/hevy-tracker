import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Database,
  BookOpen,
  X,
  Download,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  MoreVertical,
  List,
  RotateCcw,
  Check,
  Activity
} from 'lucide-react';
import {
  ANATOMY_MUSCLE_LABELS,
  ConcreteMuscleGroup,
  Exercise,
  MUSCLE_GROUP_LABELS,
  MuscleId
} from '../types/workout';
import {
  buildExerciseSearchBlob,
  getEquipmentZhLabel,
  matchesSearchBlob
} from '../data/exerciseTranslator';
import { EXERCISES_DATASET_ATTRIBUTION } from '../data/exerciseGuides';
import {
  ANATOMICAL_ZONE_PILLS,
  BODY_ZONE_LIST,
  BODY_ZONE_META,
  BodyViewSide,
  BodyZoneId,
  ClassifiedFilterFields,
  EQUIPMENT_OPTIONS,
  EquipmentFilter,
  FilterMode,
  LibraryScope,
  OTHER_SUB_TAG_OPTIONS,
  OtherSubTag,
  SheetDetent,
  classifyLocalExercise,
  classifyOnlineExercise,
  getSelectionDisplayLabel,
  matchesZoneAndMuscle
} from '../data/bodyMapConfig';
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
import { InteractiveBodyFilter } from '../components/InteractiveBodyFilter';

interface ExercisesPageProps {
  exercises: Exercise[];
  onRefresh: () => void | Promise<void>;
}

interface IndexedLocalItem {
  kind: 'LOCAL';
  ex: Exercise;
  classified: ClassifiedFilterFields;
  searchBlob: string;
}

interface IndexedOnlineItem {
  kind: 'ONLINE';
  item: SlimDatasetExercise;
  classified: ClassifiedFilterFields;
  searchBlob: string;
}

const CONCRETE_GROUPS: ConcreteMuscleGroup[] = [
  'CHEST',
  'BACK',
  'SHOULDERS',
  'LEGS',
  'ARMS',
  'CORE'
];

const INITIAL_ONLINE_VISIBLE = 40;
const LOAD_MORE_STEP = 50;
const FILTER_MODE_STORAGE_KEY = 'hevy_exercise_filter_mode_v1';
const DRAG_TOGGLE_PX = 40;
const LIST_TOP_COLLAPSE_PX = 32;

function readSavedFilterMode(): FilterMode {
  try {
    const val = window.localStorage.getItem(FILTER_MODE_STORAGE_KEY);
    if (val === 'SIMPLE_LIST' || val === 'BODY_MAP') return val;
  } catch {
    // 忽略受限存储异常
  }
  return 'BODY_MAP';
}

function saveFilterMode(mode: FilterMode): void {
  try {
    window.localStorage.setItem(FILTER_MODE_STORAGE_KEY, mode);
  } catch {
    // 忽略受限存储异常
  }
}

function toPreviewExercise(
  item: SlimDatasetExercise,
  classified: ClassifiedFilterFields
): Exercise {
  return {
    id: -1,
    name: item.nameZh || item.name,
    nameEn: item.name,
    muscleGroup: item.muscleGroup,
    equipment: item.equipment,
    isCustom: false,
    notes: classified.isCardioOrOther
      ? classified.displayGroupLabel
      : classified.primaryMuscles.length
      ? `主练：${classified.primaryMuscles.map((m) => ANATOMY_MUSCLE_LABELS[m]).join('、')}`
      : item.targetZh || (item.target ? `目标肌群：${item.target}` : ''),
    datasetId: item.id,
    imageUrl: item.imageUrl,
    gifUrl: item.gifUrl,
    primaryMuscles: classified.primaryMuscles,
    secondaryMuscles: classified.secondaryMuscles,
    instructions: item.instructions,
    tips: [],
    attribution: EXERCISES_DATASET_ATTRIBUTION
  };
}

function createZeroZoneCounts(): Record<BodyZoneId, number> {
  const counts = {} as Record<BodyZoneId, number>;
  for (const z of BODY_ZONE_LIST) counts[z] = 0;
  return counts;
}

export const ExercisesPage: React.FC<ExercisesPageProps> = ({ exercises, onRefresh }) => {
  // 统一筛选状态机（人体图模式与列表降级模式共享同一份状态）
  const [keyword, setKeyword] = useState('');
  const [viewSide, setViewSide] = useState<BodyViewSide>('FRONT');
  const [selectedZone, setSelectedZone] = useState<BodyZoneId | null>(null);
  const [selectedSubMuscle, setSelectedSubMuscle] = useState<MuscleId | null>(null);
  const [otherSubTag, setOtherSubTag] = useState<OtherSubTag>('ALL');
  const [includeSecondary, setIncludeSecondary] = useState(false);
  const [equipment, setEquipment] = useState<EquipmentFilter>('ALL');
  const [scope, setScope] = useState<LibraryScope>('ALL');
  const [sheetDetent, setSheetDetent] = useState<SheetDetent>('HALF');
  const [filterMode, setFilterMode] = useState<FilterMode>(() => readSavedFilterMode());

  // 顶部弹出菜单与器械下拉菜单
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showEquipMenu, setShowEquipMenu] = useState(false);

  // 新建自定义动作弹窗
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
  const [previewOnlineEntry, setPreviewOnlineEntry] = useState<IndexedOnlineItem | null>(null);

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

  // 抽屉手势状态引用
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const handleDragRef = useRef<{ y: number; moved: boolean; id: number } | null>(null);
  const listTouchStartYRef = useRef<number | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const equipMenuRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
      toastTimerRef.current = null;
    }, 2400);
  };

  const showNotice = (msg: string) => {
    setNoticeMsg(msg);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setNoticeMsg('');
      noticeTimerRef.current = null;
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // 点击外部关闭下拉菜单
  useEffect(() => {
    if (!showMoreMenu && !showEquipMenu) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (showMoreMenu && moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setShowMoreMenu(false);
      }
      if (showEquipMenu && equipMenuRef.current && !equipMenuRef.current.contains(target)) {
        setShowEquipMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [showMoreMenu, showEquipMenu]);

  // 加载 IndexedDB 缓存（旧版 v1 自动无损升至中文 v2）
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

  const updateFilterMode = (next: FilterMode) => {
    setFilterMode(next);
    saveFilterMode(next);
  };

  const resetPagination = () => {
    setVisibleOnlineCount(INITIAL_ONLINE_VISIBLE);
  };

  const handleSelectZone = (zone: BodyZoneId | null) => {
    setSelectedZone(zone);
    setSelectedSubMuscle(null);
    setOtherSubTag('ALL');
    resetPagination();
  };

  const handleResetFilters = () => {
    haptics.light();
    setKeyword('');
    setSelectedZone(null);
    setSelectedSubMuscle(null);
    setOtherSubTag('ALL');
    setIncludeSecondary(false);
    setEquipment('ALL');
    resetPagination();
  };

  const handleSync = async () => {
    if (syncing) return;
    setShowMoreMenu(false);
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
      showNotice(`已同步并缓存 ${items.length} 个中英双语动作索引。`);
    } catch (err) {
      haptics.warning();
      setErrorMsg(err instanceof Error ? err.message : '同步失败，请稍后重试');
    } finally {
      setSyncing(false);
      setProgressMsg('');
    }
  };

  const handleAutoMatchAll = async () => {
    setShowMoreMenu(false);
    if (catalog.length === 0) return;
    setErrorMsg('');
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
        const patch = buildPatchFromDatasetItem(ex, match);
        if (
          ex.notes?.trim() === '全身/有氧' ||
          ex.notes?.trim() === '拉伸/放松' ||
          match.bodyPart?.toLowerCase().includes('cardio') ||
          match.target?.toLowerCase().includes('cardiovascular')
        ) {
          patch.primaryMuscles = [];
          patch.secondaryMuscles = [];
        }
        patches.push({ id: ex.id, patch });
      }
    }

    if (patches.length === 0) {
      showNotice('当前所有可匹配的动作均已补全图解与细分肌群信息。');
      return;
    }

    const updatedCount = await workoutApi.bulkPatchExercises(patches);
    await onRefresh();
    haptics.success();
    showNotice(`已自动为 ${updatedCount} 个本地动作补全动图与细分肌群。`);
  };

  // 预构建检索与映射索引（仅在 exercises / catalog 变化时计算，保证筛选 <50ms）
  const { catalogById, importedIdSet, indexedLocal, indexedOnline } = useMemo(() => {
    const cMap = new Map<string, SlimDatasetExercise>();
    for (const item of catalog) cMap.set(item.id, item);

    const idSet = new Set<string>();
    const localArr: IndexedLocalItem[] = [];
    for (const ex of exercises) {
      if (ex.datasetId) idSet.add(ex.datasetId);
      idSet.add(ex.name.trim().toLowerCase());
      if (ex.nameEn) idSet.add(ex.nameEn.trim().toLowerCase());

      const classified = classifyLocalExercise(ex, cMap);
      const blobExtra = classified.isCardioOrOther ? '全身 有氧 心肺 拉伸 cardio stretch' : '';
      const searchBlob = `${buildExerciseSearchBlob({
        name: ex.name,
        nameEn: ex.nameEn,
        muscleGroup: ex.muscleGroup,
        equipment: ex.equipment,
        primaryMuscles: classified.primaryMuscles,
        secondaryMuscles: classified.secondaryMuscles,
        notes: ex.notes
      })} ${blobExtra}`;

      localArr.push({
        kind: 'LOCAL',
        ex,
        classified,
        searchBlob
      });
    }

    const onlineArr: IndexedOnlineItem[] = [];
    for (const item of catalog) {
      const exists =
        idSet.has(item.id) ||
        idSet.has((item.nameZh || '').trim().toLowerCase()) ||
        idSet.has(item.name.trim().toLowerCase());
      if (exists) continue;
      const classified = classifyOnlineExercise(item);
      const extraTokens = classified.isCardioOrOther
        ? '全身 有氧 心肺 拉伸 cardio stretch'
        : classified.otherSubTag === 'NECK_OTHER'
        ? '颈部 斜方 neck'
        : '';
      onlineArr.push({
        kind: 'ONLINE',
        item,
        classified,
        searchBlob: extraTokens ? `${item.searchBlob} ${extraTokens}` : item.searchBlob
      });
    }

    return {
      catalogById: cMap,
      importedIdSet: idSet,
      indexedLocal: localArr,
      indexedOnline: onlineArr
    };
  }, [exercises, catalog]);

  // 避免 lint 提示未使用（保留给统计或调试扩展）
  void catalogById;
  void importedIdSet;

  // 单次遍历完成过滤 + 全部分面动态计数（严禁硬编码）
  const computed = useMemo(() => {
    const hasKeyword = Boolean(keyword.trim());

    const inScopePool: Array<IndexedLocalItem | IndexedOnlineItem> =
      scope === 'LOCAL'
        ? indexedLocal
        : scope === 'ONLINE'
        ? indexedOnline
        : [...indexedLocal, ...indexedOnline];

    const zoneCounts = createZeroZoneCounts();
    const subMuscleCounts: Partial<Record<MuscleId, number>> = {};
    const otherTagCounts: Record<OtherSubTag, number> = {
      ALL: 0,
      CARDIO: 0,
      STRETCH: 0,
      NECK_OTHER: 0
    };
    const equipCounts: Record<EquipmentFilter, number> = {
      ALL: 0,
      BARBELL: 0,
      DUMBBELL: 0,
      CABLE: 0,
      MACHINE: 0,
      BODYWEIGHT: 0
    };

    const filteredLocal: IndexedLocalItem[] = [];
    const filteredOnline: IndexedOnlineItem[] = [];

    let poolMatchingKeywordAndEquip = 0;
    let crossZoneKeywordCount = 0;
    let withSecondaryRescueCount = 0;
    let scopeAllCount = 0;
    let scopeLocalCount = 0;
    let scopeOnlineCount = 0;
    let zoneCountWithoutEquip = 0;

    // 1) 为 scope 切换标签统计全部生效条件下的真实数量
    const checkAllActive = (entry: IndexedLocalItem | IndexedOnlineItem): boolean => {
      if (hasKeyword && !matchesSearchBlob(entry.searchBlob, keyword)) return false;
      if (equipment !== 'ALL' && entry.classified.equipmentKey !== equipment) return false;
      return matchesZoneAndMuscle(
        entry.classified,
        selectedZone,
        selectedSubMuscle,
        otherSubTag,
        includeSecondary
      );
    };

    for (const entry of indexedLocal) {
      if (checkAllActive(entry)) {
        scopeLocalCount++;
        if (scope !== 'ONLINE') filteredLocal.push(entry);
      }
    }
    for (const entry of indexedOnline) {
      if (checkAllActive(entry)) {
        scopeOnlineCount++;
        if (scope !== 'LOCAL') filteredOnline.push(entry);
      }
    }
    scopeAllCount = scopeLocalCount + scopeOnlineCount;

    // 2) 分面聚合计数：当前 scope 下计算大区 / 细分 / 器械 / 解围计数
    const activeSubMuscles =
      selectedZone && selectedZone !== 'OTHER_FULL_BODY'
        ? BODY_ZONE_META[selectedZone].subMuscles
        : [];
    for (const m of activeSubMuscles) subMuscleCounts[m] = 0;

    for (const entry of inScopePool) {
      const kwMatch = !hasKeyword || matchesSearchBlob(entry.searchBlob, keyword);
      if (!kwMatch) continue;

      const eqMatch = equipment === 'ALL' || entry.classified.equipmentKey === equipment;
      const zoneMatch = matchesZoneAndMuscle(
        entry.classified,
        selectedZone,
        selectedSubMuscle,
        otherSubTag,
        includeSecondary
      );

      if (eqMatch) {
        poolMatchingKeywordAndEquip++;
        crossZoneKeywordCount++;

        // 大区计数（叠加 keyword + equipment，不叠加当前自身肌群过滤）
        for (const z of BODY_ZONE_LIST) {
          if (matchesZoneAndMuscle(entry.classified, z, null, 'ALL', includeSecondary)) {
            zoneCounts[z]++;
          }
        }

        // 当前大区细分部位计数（与点击该细分后的列表条数严格相等）
        if (selectedZone === 'OTHER_FULL_BODY') {
          if (entry.classified.primaryZones.has('OTHER_FULL_BODY')) {
            otherTagCounts.ALL++;
            const ot = entry.classified.otherSubTag;
            if (ot) otherTagCounts[ot]++;
          }
        } else if (selectedZone && activeSubMuscles.length > 0) {
          for (const m of activeSubMuscles) {
            if (matchesZoneAndMuscle(entry.classified, selectedZone, m, 'ALL', includeSecondary)) {
              subMuscleCounts[m] = (subMuscleCounts[m] ?? 0) + 1;
            }
          }
        }

        // 若开启「含协同」能救回多少条
        if (
          selectedZone &&
          selectedZone !== 'OTHER_FULL_BODY' &&
          !includeSecondary &&
          matchesZoneAndMuscle(entry.classified, selectedZone, selectedSubMuscle, 'ALL', true)
        ) {
          withSecondaryRescueCount++;
        }
      }

      // 器械下拉选项计数（叠加 keyword + 肌群条件，不叠加自身器械过滤）
      if (zoneMatch) {
        equipCounts.ALL++;
        equipCounts[entry.classified.equipmentKey]++;
        zoneCountWithoutEquip++;
      }
    }

    // 主练优先排序（当开启含协同并选中具体肌群/大区时）
    if (selectedZone && selectedZone !== 'OTHER_FULL_BODY' && includeSecondary) {
      const rankOf = (entry: IndexedLocalItem | IndexedOnlineItem) => {
        if (selectedSubMuscle) {
          return entry.classified.primaryMuscleSet.has(selectedSubMuscle) ? 0 : 1;
        }
        return entry.classified.primaryZones.has(selectedZone) ? 0 : 1;
      };
      filteredLocal.sort((a, b) => rankOf(a) - rankOf(b));
      filteredOnline.sort((a, b) => rankOf(a) - rankOf(b));
    }

    return {
      filteredLocal,
      filteredOnline,
      zoneCounts,
      subMuscleCounts,
      otherTagCounts,
      equipCounts,
      poolMatchingKeywordAndEquip,
      crossZoneKeywordCount,
      withSecondaryRescueCount,
      zoneCountWithoutEquip,
      scopeAllCount,
      scopeLocalCount,
      scopeOnlineCount
    };
  }, [
    indexedLocal,
    indexedOnline,
    scope,
    keyword,
    equipment,
    selectedZone,
    selectedSubMuscle,
    otherSubTag,
    includeSecondary
  ]);

  const visibleOnlineItems = useMemo(
    () => computed.filteredOnline.slice(0, visibleOnlineCount),
    [computed.filteredOnline, visibleOnlineCount]
  );

  const activeResultCount =
    scope === 'LOCAL'
      ? computed.filteredLocal.length
      : scope === 'ONLINE'
      ? computed.filteredOnline.length
      : computed.filteredLocal.length + computed.filteredOnline.length;

  const hasAnyFilter = Boolean(
    keyword.trim() ||
      selectedZone !== null ||
      selectedSubMuscle !== null ||
      equipment !== 'ALL' ||
      includeSecondary
  );

  const isOfflineEmpty = !loadingCache && catalog.length === 0;
  const activeEquipLabel =
    equipment === 'ALL'
      ? '器械'
      : EQUIPMENT_OPTIONS.find((o) => o.key === equipment)?.label || '器械';

  const handleImportOne = async (entry: IndexedOnlineItem) => {
    const { item, classified } = entry;
    setImportingId(item.id);
    setErrorMsg('');
    try {
      const targetName = item.nameZh || item.name;
      await workoutApi.createExercise({
        name: targetName,
        nameEn: item.name,
        muscleGroup: item.muscleGroup,
        equipment: item.equipment,
        notes: classified.isCardioOrOther
          ? '全身/有氧'
          : classified.primaryMuscles.length
          ? `主练：${classified.primaryMuscles.map((m) => ANATOMY_MUSCLE_LABELS[m]).join('、')}`
          : item.targetZh || (item.target ? `目标肌群：${item.target}` : ''),
        datasetId: item.id,
        imageUrl: item.imageUrl,
        gifUrl: item.gifUrl,
        primaryMuscles: classified.isCardioOrOther ? [] : classified.primaryMuscles,
        secondaryMuscles: classified.isCardioOrOther ? [] : classified.secondaryMuscles,
        instructions: item.instructions,
        tips: [],
        attribution: EXERCISES_DATASET_ATTRIBUTION
      });
      await onRefresh();
      haptics.success();
      showToast(`已导入「${targetName}」`);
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
      showToast('已新建自定义动作');
    } catch {
      haptics.warning();
      alert('动作创建失败（可能名称已存在）');
    } finally {
      setSubmitting(false);
    }
  };

  // 抓手条拖拽与点击仲裁（touch-action: none，防止误关或滚动穿透）
  const onHandlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    handleDragRef.current = { y: e.clientY, moved: false, id: e.pointerId };
  };

  const onHandlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = handleDragRef.current;
    if (!d || d.id !== e.pointerId) return;
    if (Math.abs(e.clientY - d.y) > 6) {
      d.moved = true;
    }
  };

  const onHandlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = handleDragRef.current;
    handleDragRef.current = null;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y;
    if (!d.moved || Math.abs(dy) < DRAG_TOGGLE_PX) {
      haptics.light();
      setSheetDetent((prev) => (prev === 'HALF' ? 'FULL' : 'HALF'));
      return;
    }
    if (dy <= -DRAG_TOGGLE_PX && sheetDetent === 'HALF') {
      haptics.light();
      setSheetDetent('FULL');
    } else if (dy >= DRAG_TOGGLE_PX && sheetDetent === 'FULL') {
      haptics.light();
      setSheetDetent('HALF');
    }
  };

  // FULL 态列表滚动到顶部后继续明确下拉 >=32px 才回缩至 HALF
  const onListTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (sheetDetent !== 'FULL') {
      listTouchStartYRef.current = null;
      return;
    }
    const el = listScrollRef.current;
    listTouchStartYRef.current = el && el.scrollTop <= 0 ? e.touches[0].clientY : null;
  };

  const onListTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (sheetDetent !== 'FULL' || listTouchStartYRef.current === null) return;
    const el = listScrollRef.current;
    if (!el || el.scrollTop > 0) {
      listTouchStartYRef.current = null;
      return;
    }
    const dy = e.touches[0].clientY - listTouchStartYRef.current;
    if (dy >= LIST_TOP_COLLAPSE_PX) {
      listTouchStartYRef.current = null;
      haptics.light();
      setSheetDetent('HALF');
    }
  };

  const onListTouchEnd = () => {
    listTouchStartYRef.current = null;
  };

  const summaryFilterText = useMemo(() => {
    const parts: string[] = [];
    if (filterMode === 'BODY_MAP') {
      parts.push(viewSide === 'FRONT' ? '正面' : '背面');
    }
    parts.push(getSelectionDisplayLabel(selectedZone, selectedSubMuscle, otherSubTag));
    if (equipment !== 'ALL') {
      parts.push(activeEquipLabel);
    }
    if (includeSecondary && selectedZone && selectedZone !== 'OTHER_FULL_BODY') {
      parts.push('含协同');
    }
    return parts.join(' · ');
  }, [filterMode, viewSide, selectedZone, selectedSubMuscle, otherSubTag, equipment, activeEquipLabel, includeSecondary]);

  const showLocalSection = scope === 'ALL' || scope === 'LOCAL';
  const showOnlineSection = scope === 'ALL' || scope === 'ONLINE';
  const showSubMuscleRow = Boolean(selectedZone) && sheetDetent === 'HALF';

  return (
    <div className="animate-tab-enter relative mx-auto flex h-[calc(100vh-120px)] max-w-2xl flex-col overflow-hidden px-3 pt-2 supports-[height:100dvh]:h-[calc(100dvh-120px)] sm:px-4">
      {/* 1. 紧凑标题栏：同步与图解补全收口至此，释放首屏空间 */}
      {sheetDetent === 'HALF' && (
        <div className="flex shrink-0 items-center justify-between gap-2 pb-1.5">
          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="shrink-0 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              动作库
            </h1>
            <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              我的 <strong className="font-mono text-slate-700 dark:text-slate-200">{exercises.length}</strong>
              {catalog.length > 0 && (
                <>
                  {' '}
                  · 图库 <strong className="font-mono text-slate-700 dark:text-slate-200">{catalog.length}</strong>
                </>
              )}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowAdd(true);
              }}
              aria-label="新建自定义动作"
              title="新建自定义动作"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 active:scale-95"
            >
              <Plus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              aria-label={catalog.length > 0 ? '重新同步索引' : '下载在线图库'}
              title={catalog.length > 0 ? '重新同步索引' : '下载在线图库 (~17MB)'}
              className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-[#131822] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {syncing ? (
                <RefreshCw className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
              ) : catalog.length > 0 ? (
                <RefreshCw className="h-3.5 w-3.5" />
              ) : (
                <>
                  <Download className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-blue-600" />
                </>
              )}
            </button>

            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setShowMoreMenu((v) => !v);
                  setShowEquipMenu(false);
                }}
                aria-label="更多操作"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131822] dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <MoreVertical className="h-4 w-4" />
              </button>

              {showMoreMenu && (
                <div className="animate-modal-pop absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-700 dark:bg-[#1A2130]">
                  <button
                    type="button"
                    onClick={handleSync}
                    disabled={syncing}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    <div className="min-w-0">
                      <div>{catalog.length > 0 ? '重新同步索引' : '下载在线图库 (~17MB)'}</div>
                      {syncedAt && (
                        <div className="truncate text-[10px] font-normal text-slate-400">
                          上次：{new Date(syncedAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleAutoMatchAll}
                    disabled={catalog.length === 0}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                    <span>一键补全动作图解</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setShowMoreMenu(false);
                      updateFilterMode(filterMode === 'BODY_MAP' ? 'SIMPLE_LIST' : 'BODY_MAP');
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <List className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                    <span>{filterMode === 'BODY_MAP' ? '切换为列表筛选模式' : '切换为人体图筛选模式'}</span>
                  </button>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      handleResetFilters();
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span>重置所有筛选</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 仅在同步中 / 异常 / 提示 / 首次未缓存时展示的细状态条 */}
      {(syncing || errorMsg || noticeMsg || (isOfflineEmpty && sheetDetent === 'HALF')) && (
        <div className="mb-1.5 shrink-0 space-y-1">
          {syncing && (
            <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-1.5 text-[11px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" />
              <span className="truncate">{progressMsg || '同步中...'}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-1.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
              <span className="flex min-w-0 items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span className="truncate">{errorMsg}</span>
              </span>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="shrink-0 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {noticeMsg && !syncing && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-blue-50 px-3 py-1.5 text-[11px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <span className="flex min-w-0 items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{noticeMsg}</span>
              </span>
              <button
                type="button"
                onClick={() => setNoticeMsg('')}
                className="shrink-0 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {isOfflineEmpty && !syncing && !errorMsg && sheetDetent === 'HALF' && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-blue-200 bg-blue-50/70 px-3 py-1.5 text-[11px] text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
              <span className="truncate">首次使用请下载图库索引（约 17MB）</span>
              <button
                type="button"
                onClick={handleSync}
                className="shrink-0 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-blue-700"
              >
                下载
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. 紧凑搜索框 */}
      <div className="relative shrink-0">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            resetPagination();
          }}
          placeholder="搜中文 / 英文 / 肌群"
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#131822] dark:text-white dark:placeholder-slate-500"
        />
        {keyword && (
          <button
            type="button"
            onClick={() => {
              setKeyword('');
              resetPagination();
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="清空搜索"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 3A. HALF 态：单排控制条（正面/背面 + 器械下拉）+ 人体图/列表降级 + 联动细分胶囊 */}
      {sheetDetent === 'HALF' ? (
        <div className="shrink-0 space-y-2 pb-2 pt-2">
          {/* 单排控制条 */}
          <div className="flex items-center justify-between gap-2">
            {filterMode === 'BODY_MAP' ? (
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-[#0F141D]">
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setViewSide('FRONT');
                  }}
                  className={`rounded-lg px-3.5 py-1 text-xs font-semibold transition ${
                    viewSide === 'FRONT'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  正面
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setViewSide('BACK');
                  }}
                  className={`rounded-lg px-3.5 py-1 text-xs font-semibold transition ${
                    viewSide === 'BACK'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  背面
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  updateFilterMode('BODY_MAP');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 shadow-sm dark:border-slate-700 dark:bg-[#131822] dark:text-blue-400"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>切回人体图</span>
              </button>
            )}

            {/* 器械单选下拉（附实时分面计数） */}
            <div className="relative" ref={equipMenuRef}>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setShowEquipMenu((v) => !v);
                  setShowMoreMenu(false);
                }}
                aria-expanded={showEquipMenu}
                className={`inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition ${
                  equipment !== 'ALL'
                    ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131822] dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <span>{activeEquipLabel}</span>
                {!isOfflineEmpty && (
                  <span className="font-mono text-[10px] opacity-80">
                    ({computed.equipCounts[equipment]})
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </button>

              {showEquipMenu && (
                <div className="animate-modal-pop absolute right-0 top-9 z-50 w-44 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-[#1A2130]">
                  {EQUIPMENT_OPTIONS.map((opt) => {
                    const selected = equipment === opt.key;
                    const count = computed.equipCounts[opt.key];
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          haptics.light();
                          setEquipment(opt.key);
                          setShowEquipMenu(false);
                          resetPagination();
                        }}
                        className={`flex w-full items-center justify-between px-3.5 py-2 text-xs transition ${
                          selected
                            ? 'bg-blue-50 font-bold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                            : 'font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          {selected ? (
                            <Check className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                          ) : (
                            <span className="w-3.5" />
                          )}
                          <span>{opt.label}</span>
                        </span>
                        {!isOfflineEmpty && (
                          <span className="font-mono text-[11px] opacity-70">{count}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 主筛选区：人体图模式 OR 单色列表降级模式 */}
          {filterMode === 'BODY_MAP' ? (
            <InteractiveBodyFilter
              viewSide={viewSide}
              selectedZone={selectedZone}
              selectedSubMuscle={selectedSubMuscle}
              otherSubTag={otherSubTag}
              includeSecondary={includeSecondary}
              zoneCounts={computed.zoneCounts}
              allCount={computed.poolMatchingKeywordAndEquip}
              activeResultCount={activeResultCount}
              isOfflineEmpty={isOfflineEmpty}
              onViewSideChange={setViewSide}
              onSelectZone={handleSelectZone}
              onSwitchToSimpleList={() => updateFilterMode('SIMPLE_LIST')}
            />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    handleSelectZone(null);
                  }}
                  className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition ${
                    selectedZone === null
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  全部部位{!isOfflineEmpty ? ` (${computed.poolMatchingKeywordAndEquip})` : ''}
                </button>
                {ANATOMICAL_ZONE_PILLS.map((z) => {
                  const meta = BODY_ZONE_META[z];
                  const active = selectedZone === z;
                  const count = computed.zoneCounts[z] ?? 0;
                  return (
                    <button
                      key={z}
                      type="button"
                      onClick={() => {
                        haptics.light();
                        handleSelectZone(active ? null : z);
                      }}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {meta.label}
                      {!isOfflineEmpty ? ` (${count})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 粗→细两级联动展开条：仅选中大区后渲染 1 行细分部位胶囊（全蓝灰体系，无玫红） */}
          {showSubMuscleRow && selectedZone && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {selectedZone === 'OTHER_FULL_BODY' ? (
                OTHER_SUB_TAG_OPTIONS.map((tag) => {
                  const active = otherSubTag === tag.key;
                  const count = computed.otherTagCounts[tag.key];
                  return (
                    <button
                      key={tag.key}
                      type="button"
                      onClick={() => {
                        haptics.light();
                        setOtherSubTag(tag.key);
                        resetPagination();
                      }}
                      className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30'
                      }`}
                    >
                      {tag.label}
                      {!isOfflineEmpty ? ` (${count})` : ''}
                    </button>
                  );
                })
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setSelectedSubMuscle(null);
                      resetPagination();
                    }}
                    className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      selectedSubMuscle === null
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30'
                    }`}
                  >
                    全部{BODY_ZONE_META[selectedZone].label}
                    {!isOfflineEmpty ? ` (${computed.zoneCounts[selectedZone]})` : ''}
                  </button>

                  {BODY_ZONE_META[selectedZone].subMuscles.map((m) => {
                    const active = selectedSubMuscle === m;
                    const count = computed.subMuscleCounts[m] ?? 0;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          haptics.light();
                          setSelectedSubMuscle(active ? null : m);
                          resetPagination();
                        }}
                        className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30'
                        }`}
                      >
                        {ANATOMY_MUSCLE_LABELS[m]}
                        {!isOfflineEmpty ? ` (${count})` : ''}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      setIncludeSecondary((v) => !v);
                      resetPagination();
                    }}
                    className={`shrink-0 whitespace-nowrap rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                      includeSecondary
                        ? 'border-blue-300 bg-blue-100 text-blue-800 dark:border-blue-500/40 dark:bg-blue-500/20 dark:text-blue-200'
                        : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {includeSecondary ? '含协同 ✓' : '仅主练'}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        /* 3B. FULL 态：人体图收起为单行紧凑筛选摘要条（让列表占屏 >=85%） */
        <div className="my-1.5 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm dark:border-slate-800 dark:bg-[#131822]">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              setSheetDetent('HALF');
            }}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <span className="truncate">{summaryFilterText}</span>
            <span className="shrink-0 font-mono text-[11px] font-normal text-slate-400">
              ({activeResultCount})
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            {hasAnyFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                重置
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setSheetDetent('HALF');
              }}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
            >
              <span>改选</span>
              <ChevronDown className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {/* 4. 双态结果列表抽屉（半屏预览态 / 全屏浏览态） */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-3xl border border-b-0 border-slate-200 bg-white shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-[#131822]">
        {/* 抓手条：支持垂直拖滑 >=40px 或单击切换双态 */}
        <div
          role="button"
          tabIndex={0}
          aria-label={sheetDetent === 'HALF' ? '上拉展开全屏列表' : '下拉收起至人体图视图'}
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={onHandlePointerUp}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              haptics.light();
              setSheetDetent((prev) => (prev === 'HALF' ? 'FULL' : 'HALF'));
            }
          }}
          style={{ touchAction: 'none' }}
          className="flex shrink-0 cursor-grab select-none flex-col items-center justify-center gap-1 py-2 active:cursor-grabbing"
        >
          <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
            {sheetDetent === 'HALF' ? (
              <>
                <ChevronUp className="h-3 w-3" />
                <span>上拉展开列表（{activeResultCount}）</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" />
                <span>下拉返回人体图</span>
              </>
            )}
          </span>
        </div>

        {/* 范围切换条（全部 / 我的 / 可导入）+ 重置筛选 */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-3 pb-2 dark:border-slate-800/80">
          <div className="flex min-w-0 items-center gap-1.5">
            {(
              [
                { key: 'ALL', label: `全部 (${computed.scopeAllCount})` },
                { key: 'LOCAL', label: `我的 (${computed.scopeLocalCount})` },
                { key: 'ONLINE', label: `可导入 (${computed.scopeOnlineCount})` }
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
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
            >
              <RotateCcw className="h-3 w-3" />
              <span>重置</span>
            </button>
          )}
        </div>

        {/* 可滚动结果区域 */}
        <div
          ref={listScrollRef}
          onTouchStart={onListTouchStart}
          onTouchMove={onListTouchMove}
          onTouchEnd={onListTouchEnd}
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-6"
        >
          {/* 0 结果智能解围与跨大区搜索提示（在线未缓存时避免与下方引导重复） */}
          {activeResultCount === 0 && !(scope === 'ONLINE' && catalog.length === 0) && (
            <div className="flex flex-col items-center justify-center gap-2.5 px-5 py-8 text-center">
              <Database className="h-7 w-7 text-slate-300 dark:text-slate-700" />
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {loadingCache ? '正在读取本地图库缓存...' : '当前筛选条件下暂无匹配动作'}
              </div>

              {!loadingCache && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                  {selectedZone &&
                    selectedZone !== 'OTHER_FULL_BODY' &&
                    !includeSecondary &&
                    computed.withSecondaryRescueCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          setIncludeSecondary(true);
                          resetPagination();
                        }}
                        className="rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm hover:bg-blue-700"
                      >
                        含协同肌群下有 {computed.withSecondaryRescueCount} 个 · 一键开启
                      </button>
                    )}

                  {selectedZone &&
                    keyword.trim() &&
                    computed.crossZoneKeywordCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          handleSelectZone(null);
                        }}
                        className="rounded-xl bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30"
                      >
                        其他部位匹配 {computed.crossZoneKeywordCount} 个 · 查看全部
                      </button>
                    )}

                  {selectedZone &&
                    equipment !== 'ALL' &&
                    computed.zoneCountWithoutEquip > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          setEquipment('ALL');
                          resetPagination();
                        }}
                        className="rounded-xl bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                      >
                        保留肌群，清空器械 ({computed.zoneCountWithoutEquip})
                      </button>
                    )}

                  {hasAnyFilter && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      查看全部大区结果
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 区块 1：我的动作（已收录） */}
          {showLocalSection && computed.filteredLocal.length > 0 && (
            <section>
              <div className="sticky top-0 z-10 flex items-center justify-between bg-slate-50/95 px-3.5 py-1.5 text-[11px] font-bold text-slate-500 backdrop-blur dark:bg-[#0F141D]/95 dark:text-slate-400">
                <span>我的动作（{computed.filteredLocal.length}）</span>
                <span className="font-normal text-slate-400">点击查看/编辑</span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {computed.filteredLocal.map((entry) => {
                  const { ex, classified } = entry;
                  const primaryLabel = classified.isCardioOrOther
                    ? classified.displayGroupLabel
                    : classified.primaryMuscles.length
                    ? classified.primaryMuscles
                        .map((m) => ANATOMY_MUSCLE_LABELS[m])
                        .slice(0, 2)
                        .join(' · ')
                    : classified.displayGroupLabel;
                  const hasGuide = Boolean(
                    (ex.instructions && ex.instructions.length > 0) ||
                      (ex.tips && ex.tips.length > 0)
                  );
                  return (
                    <button
                      key={`local-${ex.id}`}
                      type="button"
                      onClick={() => {
                        haptics.light();
                        setSelectedExercise(ex);
                      }}
                      className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <ExerciseMediaThumb
                        imageUrl={ex.imageUrl}
                        gifUrl={ex.gifUrl}
                        name={ex.name}
                        size="md"
                        showGifBadge
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[13px] font-bold text-slate-900 dark:text-white">
                          <span className="truncate">{ex.name}</span>
                          {ex.isCustom && (
                            <span className="shrink-0 rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-0">
                              自定义
                            </span>
                          )}
                        </div>
                        {ex.nameEn && ex.nameEn !== ex.name && (
                          <div className="truncate text-[10px] capitalize text-slate-400">
                            {ex.nameEn}
                          </div>
                        )}
                        <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                          <span className="font-medium text-blue-600 dark:text-blue-400">
                            {primaryLabel}
                          </span>
                          <span>·</span>
                          <span>{getEquipmentZhLabel(ex.equipment)}</span>
                          {hasGuide && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5 text-slate-500 dark:text-slate-400">
                                <BookOpen className="h-2.5 w-2.5" />
                                教程
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 区块 2：在线图库 · 可导入（去重后） */}
          {showOnlineSection &&
            (catalog.length === 0 ? (
              scope === 'ONLINE' && (
                <div className="px-5 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                  {loadingCache ? '读取本地图库缓存中...' : '尚未下载在线动作索引，点击右上角图标下载'}
                </div>
              )
            ) : (
              computed.filteredOnline.length > 0 && (
                <section>
                  <div className="sticky top-0 z-10 flex items-center justify-between bg-slate-50/95 px-3.5 py-1.5 text-[11px] font-bold text-slate-500 backdrop-blur dark:bg-[#0F141D]/95 dark:text-slate-400">
                    <span>在线图库 · 可导入（{computed.filteredOnline.length}）</span>
                    <span className="font-normal text-slate-400">点击预览</span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {visibleOnlineItems.map((entry) => {
                      const { item, classified } = entry;
                      const displayTitle = item.nameZh || item.name;
                      const primaryLabels = classified.isCardioOrOther
                        ? ''
                        : classified.primaryMuscles
                            .map((m) => ANATOMY_MUSCLE_LABELS[m])
                            .slice(0, 2)
                            .join(' · ');

                      return (
                        <div
                          key={`online-${item.id}`}
                          className="flex items-center gap-3 px-3.5 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              haptics.light();
                              setPreviewOnlineEntry(entry);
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
                              <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                                <span>{classified.displayGroupLabel}</span>
                                <span>·</span>
                                <span>{item.equipmentZh || getEquipmentZhLabel(item.equipment)}</span>
                                {primaryLabels && (
                                  <>
                                    <span>·</span>
                                    <span className="font-medium text-blue-600 dark:text-blue-400">
                                      {primaryLabels}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleImportOne(entry)}
                            disabled={importingId === item.id}
                            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm transition active:scale-[0.97] disabled:opacity-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>{importingId === item.id ? '导入中' : '导入'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {computed.filteredOnline.length > visibleOnlineCount && (
                    <div className="border-t border-slate-100 px-4 py-3 text-center dark:border-slate-800/80">
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          setVisibleOnlineCount((c) => c + LOAD_MORE_STEP);
                        }}
                        className="w-full rounded-xl bg-slate-100 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        加载更多（剩余 {computed.filteredOnline.length - visibleOnlineCount} 个）
                      </button>
                    </div>
                  )}
                </section>
              )
            ))}
        </div>
      </div>

      {/* 轻量导入成功提示 */}
      {toastMsg && (
        <div className="pointer-events-none fixed bottom-20 left-0 right-0 z-50 flex justify-center px-4">
          <div className="animate-modal-pop inline-flex items-center gap-1.5 rounded-full bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-blue-600">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-300 dark:text-white" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}

      {/* 新建自定义动作弹窗（不挤压首屏分类区） */}
      {showAdd && (
        <div
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setShowAdd(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="animate-slide-up max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-800 dark:bg-[#131822] sm:rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-slate-900 dark:text-white">新增自定义动作</div>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="动作名称（如：靠墙天使 / 胸椎伸展）"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white dark:placeholder-slate-500"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500"
            />
            <textarea
              rows={2}
              value={newInstructions}
              onChange={(e) => setNewInstructions(e.target.value)}
              placeholder="分步训练方法（选填，每行一条）"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500"
            />
            <textarea
              rows={2}
              value={newTips}
              onChange={(e) => setNewTips(e.target.value)}
              placeholder="注意事项与常见错误（选填，每行一条）"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? '保存中...' : '保存动作'}
            </button>
          </form>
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
          onOpenDatasetSync={() => {
            setSelectedExercise(null);
            setSheetDetent('HALF');
            void handleSync();
          }}
        />
      )}

      {/* 在线动作只读预览弹窗 */}
      {previewOnlineEntry && (
        <ExerciseDetailModal
          exercise={toPreviewExercise(previewOnlineEntry.item, previewOnlineEntry.classified)}
          onClose={() => setPreviewOnlineEntry(null)}
        />
      )}
    </div>
  );
};
