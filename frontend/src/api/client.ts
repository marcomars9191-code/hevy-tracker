import axios from 'axios';
import {
  BodyMetric,
  Exercise,
  StatsResponse,
  WeeklyMuscleVolumeResponse,
  WorkoutRoutine,
  WorkoutSession,
  WorkoutSetItem
} from '../types/workout';
import { DEFAULT_API_BASE_URL } from '../config/appVersion';

const STORAGE_KEY_API_URL = 'hevy_api_base_url';

export function getApiBaseUrl(): string {
  const saved = window.localStorage.getItem(STORAGE_KEY_API_URL);
  if (saved && saved.trim()) {
    return saved.trim().replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE_URL.replace(/\/+$/, '');
}

export function setApiBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (!cleaned) {
    window.localStorage.removeItem(STORAGE_KEY_API_URL);
  } else {
    window.localStorage.setItem(STORAGE_KEY_API_URL, cleaned);
  }
}

const api = axios.create({
  timeout: 10000
});

api.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
  return config;
});

export interface ImportSummary {
  mode: string;
  exercisesImported: number;
  routinesImported: number;
  workoutsImported: number;
  bodyMetricsImported: number;
}

export interface AppVersionInfo {
  versionCode: number;
  versionName: string;
  releaseNotes: string;
  downloadUrl: string;
  forceUpdate: boolean;
}

export const workoutApi = {
  // 应用版本检测与连通性测试
  getLatestVersion: async (): Promise<AppVersionInfo> => {
    const { data } = await api.get<AppVersionInfo>('/app/version');
    return data;
  },

  checkServerHealth: async (
    customBaseUrl?: string
  ): Promise<{ status: string; versionName?: string; versionCode?: number }> => {
    const base = (customBaseUrl || getApiBaseUrl()).trim().replace(/\/+$/, '');
    const { data } = await axios.get(`${base}/app/health`, { timeout: 6000 });
    return data;
  },

  // 动作库
  getExercises: async (muscleGroup?: string, keyword?: string): Promise<Exercise[]> => {
    const { data } = await api.get<Exercise[]>('/exercises', {
      params: { muscleGroup, keyword }
    });
    return data;
  },

  createExercise: async (payload: {
    name: string;
    muscleGroup: string;
    equipment: string;
    notes?: string;
  }): Promise<Exercise> => {
    const { data } = await api.post<Exercise>('/exercises', payload);
    return data;
  },

  getLastPerformance: async (exerciseId: number): Promise<WorkoutSetItem[]> => {
    const { data } = await api.get<WorkoutSetItem[]>(`/exercises/${exerciseId}/last-performance`);
    return data;
  },

  getExerciseProgress: async (
    exerciseId: number
  ): Promise<Array<{ date: string; max1rm: number; maxWeight: number }>> => {
    const { data } = await api.get(`/exercises/${exerciseId}/progress`);
    return data;
  },

  // 训练计划模板
  getRoutines: async (): Promise<WorkoutRoutine[]> => {
    const { data } = await api.get<WorkoutRoutine[]>('/routines');
    return data;
  },

  createRoutine: async (payload: {
    name: string;
    description?: string;
    exercises: Array<{
      exerciseId: number;
      targetSets: number;
      targetReps: string;
      restSeconds: number;
    }>;
  }): Promise<WorkoutRoutine> => {
    const { data } = await api.post<WorkoutRoutine>('/routines', payload);
    return data;
  },

  deleteRoutine: async (id: number): Promise<void> => {
    await api.delete(`/routines/${id}`);
  },

  // 训练记录与统计
  getWorkouts: async (): Promise<WorkoutSession[]> => {
    const { data } = await api.get<WorkoutSession[]>('/workouts');
    return data;
  },

  saveWorkout: async (payload: {
    routineId?: number;
    name: string;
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
    const { data } = await api.post<WorkoutSession>('/workouts', payload);
    return data;
  },

  getStats: async (): Promise<StatsResponse> => {
    const { data } = await api.get<StatsResponse>('/workouts/stats');
    return data;
  },

  getWeeklyMuscleVolume: async (days: 7 | 28 = 7): Promise<WeeklyMuscleVolumeResponse> => {
    const { data } = await api.get<WeeklyMuscleVolumeResponse>('/workouts/muscle-volume', {
      params: { days }
    });
    return data;
  },

  // 体重指标
  getBodyMetrics: async (): Promise<BodyMetric[]> => {
    const { data } = await api.get<BodyMetric[]>('/body-metrics');
    return data;
  },

  saveBodyMetric: async (payload: BodyMetric): Promise<BodyMetric> => {
    const { data } = await api.post<BodyMetric>('/body-metrics', payload);
    return data;
  },

  // 数据备份导出与恢复
  exportJsonBackup: async (): Promise<Blob> => {
    const { data } = await api.get('/data/export/json', { responseType: 'blob' });
    return data;
  },

  exportCsvWorkouts: async (): Promise<Blob> => {
    const { data } = await api.get('/data/export/csv', { responseType: 'blob' });
    return data;
  },

  importJsonBackup: async (
    payload: unknown,
    mode: 'MERGE' | 'OVERWRITE' = 'MERGE'
  ): Promise<ImportSummary> => {
    const { data } = await api.post<ImportSummary>('/data/import/json', payload, {
      params: { mode }
    });
    return data;
  }
};
