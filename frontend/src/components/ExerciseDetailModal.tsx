import React, { useEffect, useState } from 'react';
import {
  X,
  BookOpen,
  ShieldAlert,
  Edit3,
  Save,
  Image as ImageIcon,
  Play,
  RefreshCw,
  Download,
  WifiOff,
  ExternalLink,
  Check,
  AlertTriangle
} from 'lucide-react';
import {
  ANATOMY_MUSCLE_LABELS,
  Exercise,
  MUSCLE_GROUP_LABELS,
  MuscleId,
  REFINED_MUSCLE_GROUPS,
  expandMuscleIds
} from '../types/workout';
import { getEquipmentZhLabel } from '../data/exerciseTranslator';
import { MuscleBodyDiagram } from './MuscleBodyDiagram';
import { getDefaultMusclesForGroup } from '../data/exerciseGuides';
import { workoutApi } from '../api/client';
import { haptics } from '../utils/haptics';

interface ExerciseDetailModalProps {
  exercise: Exercise;
  onClose: () => void;
  onUpdated?: (updated: Exercise) => void;
  onOpenDatasetSync?: () => void;
}

function isGeneralExercise(exercise: Exercise): boolean {
  const t = (exercise.notes || '').trim();
  return (
    t === '全身/有氧' ||
    t === '拉伸/放松' ||
    (Boolean(exercise.datasetId) &&
      Array.isArray(exercise.primaryMuscles) &&
      exercise.primaryMuscles.length === 0)
  );
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  onClose,
  onUpdated,
  onOpenDatasetSync
}) => {
  const generalNoMuscle = isGeneralExercise(exercise);
  const trimmedNotes = (exercise.notes || '').trim();

  const [activeTab, setActiveTab] = useState<'VISUAL' | 'GUIDE'>('VISUAL');
  const [mediaMode, setMediaMode] = useState<'GIF' | 'IMAGE'>(
    exercise.gifUrl ? 'GIF' : 'IMAGE'
  );
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  // 编辑模式状态
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [draftNotes, setDraftNotes] = useState(exercise.notes || '');
  const [draftInstructions, setDraftInstructions] = useState(
    (exercise.instructions || []).join('\n')
  );
  const [draftTips, setDraftTips] = useState((exercise.tips || []).join('\n'));
  const [draftImageUrl, setDraftImageUrl] = useState(exercise.imageUrl || '');
  const [draftGifUrl, setDraftGifUrl] = useState(exercise.gifUrl || '');
  const [draftPrimary, setDraftPrimary] = useState<MuscleId[]>(() => {
    const exp = expandMuscleIds(exercise.primaryMuscles);
    if (exp.length > 0) return exp;
    return generalNoMuscle ? [] : getDefaultMusclesForGroup(exercise.muscleGroup).primary;
  });
  const [draftSecondary, setDraftSecondary] = useState<MuscleId[]>(() => {
    const prim = new Set<MuscleId>(expandMuscleIds(exercise.primaryMuscles));
    const exp = expandMuscleIds(exercise.secondaryMuscles).filter((m) => !prim.has(m));
    if (exp.length > 0) return exp;
    if (generalNoMuscle && prim.size === 0) return [];
    return getDefaultMusclesForGroup(exercise.muscleGroup).secondary.filter((m) => !prim.has(m));
  });

  useEffect(() => {
    const isGeneral = isGeneralExercise(exercise);
    setMediaMode(exercise.gifUrl ? 'GIF' : 'IMAGE');
    setImgError(false);
    setEditing(false);
    setSaveError('');
    setDraftNotes(exercise.notes || '');
    setDraftInstructions((exercise.instructions || []).join('\n'));
    setDraftTips((exercise.tips || []).join('\n'));
    setDraftImageUrl(exercise.imageUrl || '');
    setDraftGifUrl(exercise.gifUrl || '');
    const def = getDefaultMusclesForGroup(exercise.muscleGroup);
    const prim = expandMuscleIds(exercise.primaryMuscles);
    const resolvedPrim = prim.length > 0 ? prim : isGeneral ? [] : def.primary;
    const primSet = new Set<MuscleId>(resolvedPrim);
    const rawSec = expandMuscleIds(exercise.secondaryMuscles).filter((m) => !primSet.has(m));
    const resolvedSec = rawSec.length > 0 ? rawSec : isGeneral && prim.length === 0 ? [] : def.secondary.filter((m) => !primSet.has(m));
    setDraftPrimary(resolvedPrim);
    setDraftSecondary(resolvedSec);
  }, [exercise]);

  const currentSrc = (() => {
    const raw =
      mediaMode === 'GIF'
        ? exercise.gifUrl || exercise.imageUrl
        : exercise.imageUrl || exercise.gifUrl;
    if (!raw) return '';
    if (reloadNonce === 0) return raw;
    return `${raw}${raw.includes('?') ? '&' : '?'}r=${reloadNonce}`;
  })();

  useEffect(() => {
    if (currentSrc) {
      setImgLoading(true);
      setImgError(false);
    } else {
      setImgLoading(false);
      setImgError(false);
    }
  }, [currentSrc]);

  const effectivePrimary = (() => {
    const exp = expandMuscleIds(exercise.primaryMuscles);
    if (exp.length > 0) return exp;
    return generalNoMuscle ? [] : getDefaultMusclesForGroup(exercise.muscleGroup).primary;
  })();
  const effectiveSecondary = (() => {
    const primSet = new Set<MuscleId>(effectivePrimary);
    return expandMuscleIds(exercise.secondaryMuscles).filter((m) => !primSet.has(m));
  })();
  const isEmptyGeneralDiagram =
    generalNoMuscle && effectivePrimary.length === 0 && effectiveSecondary.length === 0;

  const instructions = exercise.instructions || [];
  const tips = exercise.tips || [];

  const togglePrimary = (id: MuscleId) => {
    haptics.light();
    setDraftPrimary((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setDraftSecondary((prev) => prev.filter((x) => x !== id));
  };

  const toggleSecondary = (id: MuscleId) => {
    haptics.light();
    if (draftPrimary.includes(id)) return;
    setDraftSecondary((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError('');
    try {
      const updated = await workoutApi.updateExercise(exercise.id, {
        notes: draftNotes.trim(),
        instructions: draftInstructions
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        tips: draftTips
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        imageUrl: draftImageUrl.trim() || undefined,
        gifUrl: draftGifUrl.trim() || undefined,
        primaryMuscles: draftPrimary,
        secondaryMuscles: draftSecondary
      });
      haptics.success();
      setEditing(false);
      onUpdated?.(updated);
    } catch (err) {
      haptics.warning();
      setSaveError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={() => {
        haptics.light();
        onClose();
      }}
    >
      <div
        className="animate-slide-up flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#131822] dark:ring-1 dark:ring-slate-800 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-start justify-between border-b border-slate-100 px-5 pb-3 pt-4 dark:border-slate-800">
          <div className="min-w-0 pr-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="truncate text-lg font-extrabold text-slate-900 dark:text-slate-100">
                {exercise.name}
              </h2>
              {exercise.isCustom && (
                <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">
                  自定义
                </span>
              )}
            </div>
            {exercise.nameEn && exercise.nameEn !== exercise.name && (
              <div className="mt-0.5 truncate text-[11px] capitalize text-slate-400">
                {exercise.nameEn}
              </div>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                {isEmptyGeneralDiagram
                  ? trimmedNotes === '拉伸/放松'
                    ? '拉伸/放松'
                    : '全身/有氧'
                  : MUSCLE_GROUP_LABELS[exercise.muscleGroup]}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {getEquipmentZhLabel(exercise.equipment)}
              </span>
              {exercise.datasetId && (
                <span className="font-mono text-[10px] text-slate-400">
                  ID: {exercise.datasetId}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {onUpdated && !editing && (
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setEditing(true);
                  setActiveTab('GUIDE');
                }}
                title="编辑动作指南与图解"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400"
              >
                <Edit3 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onClose();
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 视图切换 Tabs */}
        {!editing && (
          <div className="flex gap-1 border-b border-slate-100 px-4 py-2 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setActiveTab('VISUAL');
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                activeTab === 'VISUAL'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              动作图解与肌群图
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setActiveTab('GUIDE');
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                activeTab === 'GUIDE'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              训练方法与注意 ({instructions.length}/{tips.length})
            </button>
          </div>
        )}

        {/* 内容滚动区 */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {editing ? (
            <div className="space-y-4">
              {saveError && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {saveError}
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  简短提示 / 个人备注
                </label>
                <input
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="例如：握距与肩同宽，手肘略内收..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    静态示意图 URL
                  </label>
                  <input
                    value={draftImageUrl}
                    onChange={(e) => setDraftImageUrl(e.target.value)}
                    placeholder="https://.../images/xxx.jpg"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    GIF 动图 URL
                  </label>
                  <input
                    value={draftGifUrl}
                    onChange={(e) => setDraftGifUrl(e.target.value)}
                    placeholder="https://.../videos/xxx.gif"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
                  />
                </div>
              </div>

              {/* 精细主练肌群（按 6 大类分组） */}
              <div>
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  主练肌群（精细部位，玫瑰红高亮）
                </div>
                <div className="mt-2 space-y-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-[#0B0E14]/60">
                  {REFINED_MUSCLE_GROUPS.map(({ group, label, muscles }) => (
                    <div key={`gp-${group}`} className="flex flex-wrap items-center gap-1.5">
                      <span className="w-8 shrink-0 text-[10px] font-bold text-slate-400">
                        {label}
                      </span>
                      {muscles.map((m) => {
                        const active = draftPrimary.includes(m);
                        return (
                          <button
                            key={`ep-${m}`}
                            type="button"
                            onClick={() => togglePrimary(m)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                              active
                                ? 'bg-rose-600 text-white shadow-sm'
                                : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
                            }`}
                          >
                            {active && <Check className="h-2.5 w-2.5" />}
                            {ANATOMY_MUSCLE_LABELS[m]}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* 精细协同肌群（按 6 大类分组） */}
              <div>
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  辅助 / 协同肌群（琥珀黄高亮）
                </div>
                <div className="mt-2 space-y-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-[#0B0E14]/60">
                  {REFINED_MUSCLE_GROUPS.map(({ group, label, muscles }) => (
                    <div key={`gs-${group}`} className="flex flex-wrap items-center gap-1.5">
                      <span className="w-8 shrink-0 text-[10px] font-bold text-slate-400">
                        {label}
                      </span>
                      {muscles.map((m) => {
                        const isPrim = draftPrimary.includes(m);
                        const active = draftSecondary.includes(m) && !isPrim;
                        return (
                          <button
                            key={`es-${m}`}
                            type="button"
                            disabled={isPrim}
                            onClick={() => toggleSecondary(m)}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                              isPrim
                                ? 'cursor-not-allowed bg-slate-100 text-slate-300 dark:bg-slate-900 dark:text-slate-700'
                                : active
                                ? 'bg-amber-500 text-white shadow-sm'
                                : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
                            }`}
                          >
                            {ANATOMY_MUSCLE_LABELS[m]}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  训练方法（每行一条步骤）
                </label>
                <textarea
                  rows={5}
                  value={draftInstructions}
                  onChange={(e) => setDraftInstructions(e.target.value)}
                  placeholder="第一步...&#10;第二步...&#10;第三步..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  注意事项（每行一条要点）
                </label>
                <textarea
                  rows={4}
                  value={draftTips}
                  onChange={(e) => setDraftTips(e.target.value)}
                  placeholder="避免耸肩代偿...&#10;保持手腕中立..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed outline-none focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-100"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setEditing(false);
                  }}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? '保存中...' : '保存修改'}
                </button>
              </div>
            </div>
          ) : activeTab === 'VISUAL' ? (
            <div className="space-y-5">
              {/* 动作示意图 / GIF 区域 */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    动作示意图
                  </span>
                  {exercise.gifUrl && exercise.imageUrl && (
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          setMediaMode('GIF');
                        }}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                          mediaMode === 'GIF'
                            ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <Play className="h-3 w-3" />
                        GIF 动图
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          setMediaMode('IMAGE');
                        }}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                          mediaMode === 'IMAGE'
                            ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <ImageIcon className="h-3 w-3" />
                        静态图
                      </button>
                    </div>
                  )}
                </div>

                {currentSrc && !imgError ? (
                  <div className="relative flex min-h-[210px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-slate-700">
                    {imgLoading && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/90 text-xs text-slate-400">
                        <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />
                        正在加载动作演示...
                      </div>
                    )}
                    <img
                      key={currentSrc}
                      src={currentSrc}
                      alt={exercise.name}
                      onLoad={() => setImgLoading(false)}
                      onError={() => {
                        setImgLoading(false);
                        setImgError(true);
                      }}
                      className="max-h-60 w-auto rounded-lg object-contain"
                    />
                  </div>
                ) : currentSrc && imgError ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center dark:border-slate-700 dark:bg-[#0B0E14]/60">
                    <WifiOff className="h-7 w-7 text-slate-400" />
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      示范图暂时无法加载（可能当前处于离线状态）
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        haptics.light();
                        setReloadNonce((n) => n + 1);
                      }}
                      className="mt-1 inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-blue-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-blue-300 dark:ring-slate-700"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      重试加载
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-7 text-center dark:border-slate-700 dark:bg-[#0B0E14]/60">
                    <ImageIcon className="h-7 w-7 text-slate-400" />
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      该动作暂未关联在线示范动图
                    </div>
                    <p className="max-w-xs text-[11px] leading-relaxed text-slate-400">
                      在「动作库」页顶部直接同步 hasaneyldrm/exercises-dataset（1,324 个动作），即可自动匹配 GIF 动图与细分肌群。
                    </p>
                    {onOpenDatasetSync && (
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          onOpenDatasetSync();
                        }}
                        className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        去动作库顶部同步
                      </button>
                    )}
                  </div>
                )}

                {exercise.attribution && (
                  <a
                    href="https://github.com/hasaneyldrm/exercises-dataset"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    {exercise.attribution}
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                )}
              </div>

              {/* 精细肌群人体图 */}
              <div>
                <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  训练肌群人体图（精细解剖分区）
                </div>
                <MuscleBodyDiagram
                  primaryMuscles={effectivePrimary}
                  secondaryMuscles={effectiveSecondary}
                />
                {isEmptyGeneralDiagram && (
                  <p className="mt-2 text-center text-[11px] text-slate-400 dark:text-slate-500">
                    该动作属于全身/有氧或综合拉伸，无单一局部高亮肌群
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {exercise.notes && (
                <div className="rounded-2xl bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-blue-900 ring-1 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-200 dark:ring-blue-500/20">
                  <span className="font-bold">动作要点：</span>
                  {exercise.notes}
                </div>
              )}

              <div>
                <div className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  分步训练方法
                </div>
                {instructions.length > 0 ? (
                  <ol className="space-y-2">
                    {instructions.map((step, i) => (
                      <li
                        key={`st-${i}`}
                        className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#0B0E14]/60"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                          {i + 1}
                        </span>
                        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                          {step}
                        </p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-xs text-slate-400 dark:border-slate-700">
                    暂无分步步骤，点击右上角编辑按钮可自行补充，或在动作库顶部同步图库。
                  </div>
                )}
              </div>

              <div>
                <div className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <ShieldAlert className="h-4 w-4" />
                  注意事项与常见错误
                </div>
                {tips.length > 0 ? (
                  <ul className="space-y-2">
                    {tips.map((tip, i) => (
                      <li
                        key={`tp-${i}`}
                        className="flex items-start gap-2.5 rounded-2xl border border-amber-200/70 bg-amber-50/70 px-3.5 py-2.5 dark:border-amber-500/25 dark:bg-amber-500/10"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                          {tip}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-center text-xs text-slate-400 dark:border-slate-700">
                    暂无注意事项，点击右上角编辑按钮可添加个人护肩/发力提醒。
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
