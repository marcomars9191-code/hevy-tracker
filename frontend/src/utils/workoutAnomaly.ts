import { SET_TYPE_BADGE, WorkoutSetItem } from '../types/workout';

export type AnomalyField = 'weight' | 'reps' | 'rpe' | 'duration';

export interface WorkoutAnomaly {
  key: string;
  blockIdx?: number;
  setIdx?: number;
  exerciseName?: string;
  setLabel?: string;
  field: AnomalyField;
  currentValue: number;
  title: string;
  message: string;
}

export interface AnomalyBlockInput {
  exercise: {
    id: number;
    name: string;
  };
  sets: WorkoutSetItem[];
}

export const ANOMALY_LIMITS = {
  maxWeightKg: 500,
  spikeMultiplier: 3,
  spikeMinDeltaKg: 60,
  maxReps: 100,
  minRpe: 1,
  maxRpe: 10,
  maxDurationMin: 180,
  shortDurationMinSets: 3,
  shortDurationSec: 180,
  manySetsThreshold: 6,
  manySetsMinDurationSec: 600
} as const;

export function parsePreviousWeightKg(previousText?: string): number | null {
  if (!previousText) return null;
  const match = previousText.trim().match(/^(\d+(?:\.\d+)?)\s*(?:kg)?\s*[×x*]/i);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function getSetLabel(set: WorkoutSetItem, setIdx: number): string {
  if (set.setType === 'NORMAL') {
    return `第 ${set.setOrder || setIdx + 1} 组`;
  }
  const badge = SET_TYPE_BADGE[set.setType];
  return badge ? `${badge.label} (${badge.short})` : `第 ${setIdx + 1} 组`;
}

export function detectSetAnomalies(
  exerciseName: string,
  blockIdx: number,
  setIdx: number,
  set: WorkoutSetItem,
  ignoredKeys: Set<string>
): WorkoutAnomaly[] {
  const anomalies: WorkoutAnomaly[] = [];
  const setLabel = getSetLabel(set, setIdx);

  const weight = Number(set.weightKg) || 0;
  if (weight > ANOMALY_LIMITS.maxWeightKg) {
    const key = `s:${blockIdx}:${setIdx}:weight:${weight}`;
    if (!ignoredKeys.has(key)) {
      anomalies.push({
        key,
        blockIdx,
        setIdx,
        exerciseName,
        setLabel,
        field: 'weight',
        currentValue: weight,
        title: `重量偏高（${weight} kg）`,
        message: `${exerciseName} · ${setLabel} 超过常规上限 ${ANOMALY_LIMITS.maxWeightKg} kg，可能误输入了多余数字。`
      });
    }
  } else if (weight > 0) {
    const prevWeight = parsePreviousWeightKg(set.previousText);
    if (
      prevWeight !== null &&
      weight >= prevWeight * ANOMALY_LIMITS.spikeMultiplier &&
      weight - prevWeight >= ANOMALY_LIMITS.spikeMinDeltaKg
    ) {
      const key = `s:${blockIdx}:${setIdx}:weight:${weight}`;
      if (!ignoredKeys.has(key)) {
        anomalies.push({
          key,
          blockIdx,
          setIdx,
          exerciseName,
          setLabel,
          field: 'weight',
          currentValue: weight,
          title: `重量突增（${weight} kg）`,
          message: `${exerciseName} · ${setLabel} 上次为 ${prevWeight} kg，本次突增超过 ${ANOMALY_LIMITS.spikeMultiplier} 倍。`
        });
      }
    }
  }

  const reps = Number(set.reps) || 0;
  if (reps > ANOMALY_LIMITS.maxReps) {
    const key = `s:${blockIdx}:${setIdx}:reps:${reps}`;
    if (!ignoredKeys.has(key)) {
      anomalies.push({
        key,
        blockIdx,
        setIdx,
        exerciseName,
        setLabel,
        field: 'reps',
        currentValue: reps,
        title: `次数偏高（${reps} 次）`,
        message: `${exerciseName} · ${setLabel} 超过常规上限 ${ANOMALY_LIMITS.maxReps} 次，请核对是否误填。`
      });
    }
  }

  if (set.rpe !== undefined && set.rpe !== null) {
    const rpe = Number(set.rpe);
    if (
      Number.isFinite(rpe) &&
      (rpe < ANOMALY_LIMITS.minRpe || rpe > ANOMALY_LIMITS.maxRpe)
    ) {
      const key = `s:${blockIdx}:${setIdx}:rpe:${rpe}`;
      if (!ignoredKeys.has(key)) {
        anomalies.push({
          key,
          blockIdx,
          setIdx,
          exerciseName,
          setLabel,
          field: 'rpe',
          currentValue: rpe,
          title: `RPE 超出范围（${rpe}）`,
          message: `${exerciseName} · ${setLabel} 常规 RPE 范围为 ${ANOMALY_LIMITS.minRpe}–${ANOMALY_LIMITS.maxRpe}。`
        });
      }
    }
  }

  return anomalies;
}

export function detectDurationAnomaly(
  elapsedSeconds: number,
  completedSetsCount: number,
  ignoredKeys: Set<string>
): WorkoutAnomaly | null {
  const mins = Math.max(0, Math.round(elapsedSeconds / 60));

  if (elapsedSeconds > ANOMALY_LIMITS.maxDurationMin * 60) {
    const key = `duration:high:${mins}`;
    if (ignoredKeys.has(key)) return null;
    const hours = (elapsedSeconds / 3600).toFixed(1);
    return {
      key,
      field: 'duration',
      currentValue: mins,
      title: `总时长异常偏长（约 ${hours} 小时 / ${mins} 分钟）`,
      message: `超过 ${ANOMALY_LIMITS.maxDurationMin} 分钟，疑似训练结束后忘记点击完成，可直接在下方修正。`
    };
  }

  if (
    completedSetsCount >= ANOMALY_LIMITS.manySetsThreshold &&
    elapsedSeconds < ANOMALY_LIMITS.manySetsMinDurationSec
  ) {
    const key = `duration:low:${mins}:${completedSetsCount}`;
    if (ignoredKeys.has(key)) return null;
    const mm = Math.floor(elapsedSeconds / 60);
    const ss = elapsedSeconds % 60;
    return {
      key,
      field: 'duration',
      currentValue: mins,
      title: `总时长异常偏短（${mm}分${String(ss).padStart(2, '0')}秒）`,
      message: `已完成 ${completedSetsCount} 组但用时不足 ${Math.round(ANOMALY_LIMITS.manySetsMinDurationSec / 60)} 分钟，可在下方修改实际时长或忽略。`
    };
  }

  if (
    completedSetsCount >= ANOMALY_LIMITS.shortDurationMinSets &&
    elapsedSeconds < ANOMALY_LIMITS.shortDurationSec
  ) {
    const key = `duration:low:${mins}:${completedSetsCount}`;
    if (ignoredKeys.has(key)) return null;
    const mm = Math.floor(elapsedSeconds / 60);
    const ss = elapsedSeconds % 60;
    return {
      key,
      field: 'duration',
      currentValue: mins,
      title: `总时长异常偏短（${mm}分${String(ss).padStart(2, '0')}秒）`,
      message: `已完成 ${completedSetsCount} 组但用时不足 ${Math.round(ANOMALY_LIMITS.shortDurationSec / 60)} 分钟，可在下方修改实际时长或忽略。`
    };
  }

  return null;
}

export function detectWorkoutAnomalies(
  blocks: AnomalyBlockInput[],
  elapsedSeconds: number,
  ignoredKeys: Set<string>
): WorkoutAnomaly[] {
  const result: WorkoutAnomaly[] = [];
  let completedSetsCount = 0;

  blocks.forEach((block, bIdx) => {
    block.sets.forEach((set, sIdx) => {
      if (!set.completed) return;
      completedSetsCount++;
      result.push(
        ...detectSetAnomalies(block.exercise.name, bIdx, sIdx, set, ignoredKeys)
      );
    });
  });

  const durationAnomaly = detectDurationAnomaly(
    elapsedSeconds,
    completedSetsCount,
    ignoredKeys
  );
  if (durationAnomaly) {
    result.push(durationAnomaly);
  }

  return result;
}
