import {
  BodyMetric,
  Exercise,
  MuscleGroup,
  StatsResponse,
  WeeklyMuscleVolumeResponse,
  WorkoutRoutine,
  WorkoutSession
} from '../types/workout';
import { localDb } from '../storage/localDb';
import { getApiBaseUrl, getDataMode } from '../config/runtime';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const res = await fetch(`${baseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {})
    },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: '请求失败' }));
    throw new Error(err.message || err.error || `HTTP ${res.status}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}

function isLocal(): boolean {
  return getDataMode() === 'LOCAL';
}

export const api = {
  getExercises: async (muscleGroup?: MuscleGroup, query?: string): Promise<Exercise[]> => {
    if (isLocal()) return localDb.getExercises(muscleGroup, query);
    const params = new URLSearchParams();
    if (muscleGroup && muscleGroup !== 'ALL') params.set('muscleGroup', muscleGroup);
    if (query) params.set('query', query);
    return request<Exercise[]>(`/exercises?${params.toString()}`);
  },

  createExercise: async (payload: {
    name: string;
    muscleGroup: Exclude<MuscleGroup, 'ALL'>;
    equipment: string;
    notes?: string;
    datasetId?: string;
    imageUrl?: string;
    gifUrl?: string;
    primaryMuscles?: Exercise['primaryMuscles'];
    secondaryMuscles?: Exercise['secondaryMuscles'];
    instructions?: string[];
    tips?: string[];
    attribution?: string;
  }): Promise<Exercise> => {
    if (isLocal()) return localDb.createExercise(payload);
    return request<Exercise>('/exercises', { method: 'POST', body: JSON.stringify(payload) });
  },

  updateExercise: async (id: number, patch: Partial<Omit<Exercise, 'id'>>): Promise<Exercise> => {
    if (isLocal()) return localDb.updateExercise(id, patch);
    return request<Exercise>(`/exercises/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
  },

  bulkPatchExercises: async (
    patches: Array<{ id: number; patch: Partial<Omit<Exercise, 'id'>> }>
  ): Promise<number> => {
    if (isLocal()) return localDb.bulkPatchExercises(patches);
    // 远端模式逐条尝试更新，忽略不支持的端点
    let count = 0;
    for (const item of patches) {
      try {
        await request<Exercise>(`/exercises/${item.id}`, {
          method: 'PATCH',
          body: JSON.stringify(item.patch)
        });
        count++;
      } catch {
        // skip
      }
    }
    return count;
  },

  getRoutines: async (): Promise<WorkoutRoutine[]> => {
    if (isLocal()) return localDb.getRoutines();
    return request<WorkoutRoutine[]>('/routines');
  },

  createRoutine: async (payload: {
    name: string;
    description?: string;
    exercises: Array<{ exerciseId: number; targetSets: number; targetReps: string; restSeconds: number }>;
  }): Promise<WorkoutRoutine> => {
    if (isLocal()) return localDb.createRoutine(payload);
    return request<WorkoutRoutine>('/routines', { method: 'POST', body: JSON.stringify(payload) });
  },

  deleteRoutine: async (id: number): Promise<void> => {
    if (isLocal()) {
      localDb.deleteRoutine(id);
      return;
    }
    return request<void>(`/routines/${id}`, { method: 'DELETE' });
  },

  getWorkouts: async (): Promise<WorkoutSession[]> => {
    if (isLocal()) return localDb.getWorkouts();
    return request<WorkoutSession[]>('/workouts');
  },

  createWorkout: async (payload: {
    routineId?: number;
    name: string;
    startTime: string;
    endTime: string;
    durationSeconds: number;
    notes?: string;
    sets: Array<{
      exerciseId: number;
      setOrder: number;
      setType: string;
      weightKg: number;
      reps: number;
      rpe?: number;
      completed: boolean;
    }>;
  }): Promise<WorkoutSession> => {
    if (isLocal()) return localDb.createWorkout(payload);
    return request<WorkoutSession>('/workouts', { method: 'POST', body: JSON.stringify(payload) });
  },

  deleteWorkout: async (id: number): Promise<void> => {
    if (isLocal()) {
      localDb.deleteWorkout(id);
      return;
    }
    return request<void>(`/workouts/${id}`, { method: 'DELETE' });
  },

  getStats: async (): Promise<StatsResponse> => {
    if (isLocal()) return localDb.getStats();
    return request<StatsResponse>('/stats');
  },

  getMuscleVolume: async (days = 7): Promise<WeeklyMuscleVolumeResponse> => {
    if (isLocal()) return localDb.getMuscleVolume(days);
    return request<WeeklyMuscleVolumeResponse>(`/stats/muscle-volume?days=${days}`);
  },

  getBodyMetrics: async (): Promise<BodyMetric[]> => {
    if (isLocal()) return localDb.getBodyMetrics();
    return request<BodyMetric[]>('/body-metrics');
  },

  createBodyMetric: async (payload: {
    recordDate: string;
    weightKg: number;
    bodyFatPct?: number;
    notes?: string;
  }): Promise<BodyMetric> => {
    if (isLocal()) return localDb.createBodyMetric(payload);
    return request<BodyMetric>('/body-metrics', { method: 'POST', body: JSON.stringify(payload) });
  },

  deleteBodyMetric: async (id: number): Promise<void> => {
    if (isLocal()) {
      localDb.deleteBodyMetric(id);
      return;
    }
    return request<void>(`/body-metrics/${id}`, { method: 'DELETE' });
  },

  exportWorkoutsCsv: async (): Promise<string> => {
    if (isLocal()) return localDb.exportWorkoutsCsv();
    const baseUrl = getApiBaseUrl();
    const res = await fetch(`${baseUrl}/export/workouts.csv`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  },

  exportJsonBackup: async (): Promise<string> => {
    return localDb.exportJsonBackup();
  },

  importJsonBackup: async (raw: string) => {
    return localDb.importJsonBackup(raw);
  },

  clearWorkoutData: async (): Promise<void> => {
    localDb.clearWorkoutData();
  },

  resetAllLocalData: async (): Promise<void> => {
    localDb.resetAllLocalData();
  }
};
