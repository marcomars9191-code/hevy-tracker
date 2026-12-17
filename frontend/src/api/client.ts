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
import { APP_VERSION_CODE, APP_VERSION_NAME, DEFAULT_API_BASE_URL } from '../config/appVersion';
import { localDb } from '../storage/localDb';

export type StorageMode = 'LOCAL' | 'REMOTE';

const STORAGE_KEY_MODE = 'hevy_storage_mode';
const STORAGE_KEY_API_URL = 'hevy_api_base_url';
const STORAGE_KEY_UPDATE_URL = 'hevy_update_feed_url';
const STORAGE_KEY_GITHUB_TOKEN = 'hevy_github_token';

export const DEFAULT_GITHUB_RELEASE_API =
  'https://api.github.com/repos/marcomars9191-code/hevy-tracker/releases/latest';

export function getStorageMode(): StorageMode {
  const saved = window.localStorage.getItem(STORAGE_KEY_MODE);
  if (saved === 'REMOTE' || saved === 'LOCAL') {
    return saved;
  }
  // 默认本地离线模式：装上 APK 无需服务器即可直接在健身房使用
  return 'LOCAL';
}

export function setStorageMode(mode: StorageMode): void {
  window.localStorage.setItem(STORAGE_KEY_MODE, mode);
}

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

export function getUpdateFeedUrl(): string {
  const saved = window.localStorage.getItem(STORAGE_KEY_UPDATE_URL);
  return saved && saved.trim() ? saved.trim() : DEFAULT_GITHUB_RELEASE_API;
}

export function setUpdateFeedUrl(url: string): void {
  const cleaned = url.trim();
  if (!cleaned) {
    window.localStorage.removeItem(STORAGE_KEY_UPDATE_URL);
  } else {
    window.localStorage.setItem(STORAGE_KEY_UPDATE_URL, cleaned);
  }
}

export function getGithubToken(): string {
  return window.localStorage.getItem(STORAGE_KEY_GITHUB_TOKEN) || '';
}

export function setGithubToken(token: string): void {
  const cleaned = token.trim();
  if (!cleaned) {
    window.localStorage.removeItem(STORAGE_KEY_GITHUB_TOKEN);
  } else {
    window.localStorage.setItem(STORAGE_KEY_GITHUB_TOKEN, cleaned);
  }
}

/**
 * 比较语义化版本号（如 "1.1.0" > "1.0.3"）
 */
export function isNewerSemver(remoteVersion: string, localVersion: string): boolean {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('.')
      .map((part) => parseInt(part.replace(/\D.*$/, ''), 10) || 0);
  const r = parse(remoteVersion);
  const l = parse(localVersion);
  const len = Math.max(r.length, l.length);
  for (let i = 0; i < len; i++) {
    const rv = r[i] ?? 0;
    const lv = l[i] ?? 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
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

export function hasUpdateAvailable(info: AppVersionInfo | null): boolean {
  if (!info) return false;
  if (info.versionCode > 0 && info.versionCode > APP_VERSION_CODE) {
    return true;
  }
  if (info.versionName && isNewerSemver(info.versionName, APP_VERSION_NAME)) {
    return true;
  }
  return false;
}

export const workoutApi = {
  // 应用版本检测：远程模式走后端 /app/version，本地模式直连 GitHub Releases 或自定义 JSON
  getLatestVersion: async (): Promise<AppVersionInfo> => {
    if (getStorageMode() === 'REMOTE') {
      const { data } = await api.get<AppVersionInfo>('/app/version');
      return data;
    }

    const feedUrl = getUpdateFeedUrl();
    const token = getGithubToken();
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token && feedUrl.includes('api.github.com')) {
      headers.Authorization = `Bearer ${token}`;
    }

    const { data } = await axios.get<Record<string, unknown>>(feedUrl, {
      headers,
      timeout: 8000
    });

    // 兼容 GitHub Releases API 响应结构
    if (typeof data.tag_name === 'string') {
      const tagName = data.tag_name.replace(/^v/i, '');
      const assets = Array.isArray(data.assets)
        ? (data.assets as Array<{ name?: string; browser_download_url?: string }>)
        : [];
      const apkAsset = assets.find((a) => a.name && a.name.toLowerCase().endsWith('.apk'));
      const downloadUrl =
        apkAsset?.browser_download_url ||
        (typeof data.html_url === 'string' ? data.html_url : '');
      const notes =
        typeof data.body === 'string' && data.body.trim()
          ? data.body.trim()
          : `发现新版本 v${tagName}，点击即可下载安装最新 APK。`;

      return {
        versionCode: 0,
        versionName: tagName,
        releaseNotes: notes,
        downloadUrl,
        forceUpdate: false
      };
    }

    // 兼容自定义 version.json 响应结构
    return {
      versionCode: Number(data.versionCode) || 0,
      versionName: String(data.versionName || APP_VERSION_NAME),
      releaseNotes: String(data.releaseNotes || '常规功能优化与修复'),
      downloadUrl: String(data.downloadUrl || ''),
      forceUpdate: Boolean(data.forceUpdate)
    };
  },

  checkServerHealth: async (
    customBaseUrl?: string
  ): Promise<{ status: string; versionName?: string; versionCode?: number }> => {
    const base = (customBaseUrl || getApiBaseUrl()).trim().replace(/\/+$/, '');
    const { data } = await axios.get(`${base}/app/health`, { timeout: 6000 });
    return data;
  },

  resetLocalDemoData: (): void => {
    localDb.resetToSeed();
  },

  // 动作库
  getExercises: async (muscleGroup?: string, keyword?: string): Promise<Exercise[]> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.getExercises(muscleGroup, keyword);
    }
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
    if (getStorageMode() === 'LOCAL') {
      return localDb.createExercise(payload);
    }
    const { data } = await api.post<Exercise>('/exercises', payload);
    return data;
  },

  getLastPerformance: async (exerciseId: number): Promise<WorkoutSetItem[]> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.getLastPerformance(exerciseId);
    }
    const { data } = await api.get<WorkoutSetItem[]>(`/exercises/${exerciseId}/last-performance`);
    return data;
  },

  getExerciseProgress: async (
    exerciseId: number
  ): Promise<Array<{ date: string; max1rm: number; maxWeight: number }>> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.getExerciseProgress(exerciseId);
    }
    const { data } = await api.get(`/exercises/${exerciseId}/progress`);
    return data;
  },

  // 训练计划模板
  getRoutines: async (): Promise<WorkoutRoutine[]> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.getRoutines();
    }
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
    if (getStorageMode() === 'LOCAL') {
      return localDb.createRoutine(payload);
    }
    const { data } = await api.post<WorkoutRoutine>('/routines', payload);
    return data;
  },

  deleteRoutine: async (id: number): Promise<void> => {
    if (getStorageMode() === 'LOCAL') {
      localDb.deleteRoutine(id);
      return;
    }
    await api.delete(`/routines/${id}`);
  },

  // 训练记录与统计
  getWorkouts: async (): Promise<WorkoutSession[]> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.getWorkouts();
    }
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
    if (getStorageMode() === 'LOCAL') {
      return localDb.saveWorkout(payload);
    }
    const { data } = await api.post<WorkoutSession>('/workouts', payload);
    return data;
  },

  getStats: async (): Promise<StatsResponse> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.getStats();
    }
    const { data } = await api.get<StatsResponse>('/workouts/stats');
    return data;
  },

  getWeeklyMuscleVolume: async (days: 7 | 28 = 7): Promise<WeeklyMuscleVolumeResponse> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.getWeeklyMuscleVolume(days);
    }
    const { data } = await api.get<WeeklyMuscleVolumeResponse>('/workouts/muscle-volume', {
      params: { days }
    });
    return data;
  },

  // 体重指标
  getBodyMetrics: async (): Promise<BodyMetric[]> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.getBodyMetrics();
    }
    const { data } = await api.get<BodyMetric[]>('/body-metrics');
    return data;
  },

  saveBodyMetric: async (payload: BodyMetric): Promise<BodyMetric> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.saveBodyMetric(payload);
    }
    const { data } = await api.post<BodyMetric>('/body-metrics', payload);
    return data;
  },

  // 数据备份导出与恢复
  exportJsonBackup: async (): Promise<Blob> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.exportJsonBackup();
    }
    const { data } = await api.get('/data/export/json', { responseType: 'blob' });
    return data;
  },

  exportCsvWorkouts: async (): Promise<Blob> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.exportCsvWorkouts();
    }
    const { data } = await api.get('/data/export/csv', { responseType: 'blob' });
    return data;
  },

  importJsonBackup: async (
    payload: unknown,
    mode: 'MERGE' | 'OVERWRITE' = 'MERGE'
  ): Promise<ImportSummary> => {
    if (getStorageMode() === 'LOCAL') {
      return localDb.importJsonBackup(payload, mode);
    }
    const { data } = await api.post<ImportSummary>('/data/import/json', payload, {
      params: { mode }
    });
    return data;
  }
};
