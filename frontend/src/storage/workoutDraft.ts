import { Exercise, WorkoutSetItem } from '../types/workout';

export interface ActiveExerciseBlockDraft {
  exercise: Exercise;
  restSeconds: number;
  sets: WorkoutSetItem[];
}

export interface ActiveWorkoutDraft {
  version: 1;
  routineId?: number;
  workoutName: string;
  notes: string;
  startedAtMs: number;
  blocks: ActiveExerciseBlockDraft[];
  restEndTimeMs: number | null;
  restTotal: number;
  isMinimized: boolean;
  updatedAtMs: number;
}

const DRAFT_STORAGE_KEY = 'hevy_active_workout_draft_v1';
const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 超过 24 小时的孤立草稿视为过期

export function loadWorkoutDraft(): ActiveWorkoutDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<ActiveWorkoutDraft>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      typeof parsed.startedAtMs !== 'number' ||
      !Array.isArray(parsed.blocks)
    ) {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      return null;
    }

    const updatedAt = typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : parsed.startedAtMs;
    if (Date.now() - updatedAt > DRAFT_MAX_AGE_MS) {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      return null;
    }

    return {
      version: 1,
      routineId: parsed.routineId,
      workoutName: typeof parsed.workoutName === 'string' ? parsed.workoutName : '自由力量训练',
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      startedAtMs: parsed.startedAtMs,
      blocks: parsed.blocks,
      restEndTimeMs:
        typeof parsed.restEndTimeMs === 'number' && parsed.restEndTimeMs > Date.now()
          ? parsed.restEndTimeMs
          : null,
      restTotal: typeof parsed.restTotal === 'number' && parsed.restTotal > 0 ? parsed.restTotal : 90,
      isMinimized: Boolean(parsed.isMinimized),
      updatedAtMs: updatedAt
    };
  } catch {
    return null;
  }
}

export function saveWorkoutDraft(draft: Omit<ActiveWorkoutDraft, 'version' | 'updatedAtMs'>): void {
  try {
    const payload: ActiveWorkoutDraft = {
      ...draft,
      version: 1,
      updatedAtMs: Date.now()
    };
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 忽略隐私模式或存储配额异常，不阻塞正常记录
  }
}

export function clearWorkoutDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // 忽略异常
  }
}
