import React, { useCallback, useEffect, useState } from 'react';
import { Dumbbell, LayoutList, BarChart3, Award, Settings } from 'lucide-react';
import {
  BodyMetric,
  Exercise,
  StatsResponse,
  WorkoutRoutine,
  WorkoutSession
} from './types/workout';
import {
  AppVersionInfo,
  getStorageMode,
  hasUpdateAvailable,
  workoutApi
} from './api/client';
import { APP_VERSION_NAME } from './config/appVersion';
import { RoutinesPage } from './pages/RoutinesPage';
import { ActiveWorkoutPage } from './pages/ActiveWorkoutPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { DashboardPage } from './pages/DashboardPage';
import { UpdatePromptModal } from './components/UpdatePromptModal';
import { ServerSettingsModal } from './components/ServerSettingsModal';
import {
  ActiveWorkoutCapsule,
  ActiveWorkoutSummary
} from './components/ActiveWorkoutCapsule';
import { haptics } from './utils/haptics';

type Tab = 'workout' | 'exercises' | 'stats';

export default function App() {
  const [tab, setTab] = useState<Tab>('workout');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([]);

  // 正在进行中的训练状态（支持收起为底部悬浮胶囊，随时点击恢复）
  const [activeMode, setActiveMode] = useState(false);
  const [activeWorkoutKey, setActiveWorkoutKey] = useState(0);
  const [isWorkoutMinimized, setIsWorkoutMinimized] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<WorkoutRoutine | null>(null);
  const [workoutSummary, setWorkoutSummary] = useState<ActiveWorkoutSummary | null>(null);
  const [justCompletedSession, setJustCompletedSession] = useState<WorkoutSession | null>(null);

  // 版本检测与运行模式设置状态
  const [availableUpdate, setAvailableUpdate] = useState<AppVersionInfo | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [storageMode, setStorageModeState] = useState(getStorageMode());

  const loadAll = useCallback(async () => {
    setStorageModeState(getStorageMode());
    try {
      const [exData, rtData, wkData, stData, bmData] = await Promise.all([
        workoutApi.getExercises(),
        workoutApi.getRoutines(),
        workoutApi.getWorkouts(),
        workoutApi.getStats(),
        workoutApi.getBodyMetrics()
      ]);
      setExercises(exData);
      setRoutines(rtData);
      setSessions(wkData);
      setStats(stData);
      setBodyMetrics(bmData);
    } catch (err) {
      console.error('Failed to load initial data:', err);
    }
  }, []);

  const checkForUpdate = useCallback(async (manual = false) => {
    try {
      const info = await workoutApi.getLatestVersion();
      if (hasUpdateAvailable(info)) {
        setAvailableUpdate(info);
      } else if (manual) {
        alert(`当前已是最新版本（v${APP_VERSION_NAME}）`);
      }
    } catch {
      if (manual) {
        alert('检查更新失败：若为私有 GitHub 仓库，请在设置中填写 GitHub Token 或自定义公开 version.json 链接。');
      }
    }
  }, []);

  useEffect(() => {
    loadAll();
    checkForUpdate(false);
  }, [loadAll, checkForUpdate]);

  const confirmReplaceOngoing = (): boolean => {
    if (!activeMode) return true;
    const currentName = workoutSummary?.name || '力量训练';
    return window.confirm(`当前有正在进行的训练「${currentName}」，是否放弃当前训练并开始新的训练？`);
  };

  const handleStartRoutine = (routine: WorkoutRoutine) => {
    if (!confirmReplaceOngoing()) return;
    setSelectedRoutine(routine);
    setActiveWorkoutKey((k) => k + 1);
    setWorkoutSummary({
      name: routine.name,
      elapsedSeconds: 0,
      completedSetsCount: 0,
      liveVolume: 0,
      restEndTimeMs: null
    });
    setActiveMode(true);
    setIsWorkoutMinimized(false);
  };

  const handleStartEmpty = () => {
    if (!confirmReplaceOngoing()) return;
    setSelectedRoutine(null);
    setActiveWorkoutKey((k) => k + 1);
    setWorkoutSummary({
      name: '自由力量训练',
      elapsedSeconds: 0,
      completedSetsCount: 0,
      liveVolume: 0,
      restEndTimeMs: null
    });
    setActiveMode(true);
    setIsWorkoutMinimized(false);
  };

  const handleWorkoutFinished = async (saved: WorkoutSession) => {
    setActiveMode(false);
    setIsWorkoutMinimized(false);
    setSelectedRoutine(null);
    setWorkoutSummary(null);
    setJustCompletedSession(saved);
    await loadAll();
    setTab('stats');
  };

  const handleWorkoutCancelled = () => {
    setActiveMode(false);
    setIsWorkoutMinimized(false);
    setSelectedRoutine(null);
    setWorkoutSummary(null);
  };

  const switchTab = (next: Tab) => {
    if (tab !== next) {
      haptics.light();
      setTab(next);
    }
  };

  const showMainShell = !activeMode || isWorkoutMinimized;

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100">
      {/* 保持 ActiveWorkoutPage 挂载，收起时仅隐藏界面，计时器/组数/休息提醒全部后台保活 */}
      {activeMode && (
        <ActiveWorkoutPage
          key={activeWorkoutKey}
          routine={selectedRoutine}
          allExercises={exercises}
          isMinimized={isWorkoutMinimized}
          onMinimize={() => setIsWorkoutMinimized(true)}
          onStatusChange={setWorkoutSummary}
          onFinish={handleWorkoutFinished}
          onCancel={handleWorkoutCancelled}
        />
      )}

      {showMainShell && (
        <div className={activeMode && isWorkoutMinimized ? 'pb-16' : ''}>
          {/* 顶部轻量应用栏：品牌 + 当前存储模式 / 检查更新入口 */}
          <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#0B0E14]/90 backdrop-blur">
            <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold tracking-tight text-white">Hevy Tracker</span>
                <span className="rounded-md bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  v{APP_VERSION_NAME}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                    storageMode === 'LOCAL'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-blue-500/15 text-blue-300'
                  }`}
                >
                  {storageMode === 'LOCAL' ? '本地离线' : '云端模式'}
                </span>
              </div>
              <button
                onClick={() => {
                  haptics.light();
                  setShowSettings(true);
                }}
                className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#131822] px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
              >
                <Settings className="h-3.5 w-3.5 text-blue-400" />
                <span>模式 / 更新</span>
              </button>
            </div>
          </header>

          {/* 刚完成训练时的 PR 祝贺横幅 */}
          {justCompletedSession && (
            <div className="animate-slide-up mx-auto max-w-2xl px-4 pt-4">
              <div className="flex items-center justify-between rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Award className="h-5 w-5 text-amber-400" />
                  <div className="text-xs">
                    <div className="font-bold text-amber-300">
                      训练已归档：{justCompletedSession.name}
                    </div>
                    <div className="text-slate-300">
                      总容量 {justCompletedSession.totalVolume} kg · 达成{' '}
                      {justCompletedSession.sets.filter((s) => s.isPr).length} 项新 PR！
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    haptics.light();
                    setJustCompletedSession(null);
                  }}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  关闭
                </button>
              </div>
            </div>
          )}

          {tab === 'workout' && (
            <RoutinesPage
              routines={routines}
              exercises={exercises}
              onStartRoutine={handleStartRoutine}
              onStartEmpty={handleStartEmpty}
              onRefresh={loadAll}
            />
          )}

          {tab === 'exercises' && <ExercisesPage exercises={exercises} onRefresh={loadAll} />}

          {tab === 'stats' && (
            <DashboardPage
              stats={stats}
              sessions={sessions}
              exercises={exercises}
              bodyMetrics={bodyMetrics}
              onRefreshMetrics={loadAll}
            />
          )}

          {/* Hevy 风格底部悬浮训练胶囊（训练收起时常驻于底部导航栏上方） */}
          {activeMode && isWorkoutMinimized && workoutSummary && (
            <ActiveWorkoutCapsule
              summary={workoutSummary}
              onExpand={() => setIsWorkoutMinimized(false)}
            />
          )}

          {/* 底部导航栏（模仿 Hevy 经典三栏布局） */}
          <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800 bg-[#131822]/95 backdrop-blur">
            <div className="mx-auto flex max-w-2xl items-center justify-around py-1.5">
              <button
                onClick={() => switchTab('workout')}
                className={`flex flex-col items-center gap-1 rounded-xl px-5 py-1.5 text-xs font-medium ${
                  tab === 'workout'
                    ? 'bg-blue-500/10 text-blue-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Dumbbell className={`h-5 w-5 transition-transform ${tab === 'workout' ? 'scale-110' : ''}`} />
                <span>训练计划</span>
              </button>
              <button
                onClick={() => switchTab('exercises')}
                className={`flex flex-col items-center gap-1 rounded-xl px-5 py-1.5 text-xs font-medium ${
                  tab === 'exercises'
                    ? 'bg-blue-500/10 text-blue-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutList className={`h-5 w-5 transition-transform ${tab === 'exercises' ? 'scale-110' : ''}`} />
                <span>动作库</span>
              </button>
              <button
                onClick={() => switchTab('stats')}
                className={`flex flex-col items-center gap-1 rounded-xl px-5 py-1.5 text-xs font-medium ${
                  tab === 'stats'
                    ? 'bg-blue-500/10 text-blue-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BarChart3 className={`h-5 w-5 transition-transform ${tab === 'stats' ? 'scale-110' : ''}`} />
                <span>数据统计</span>
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* 自动版本更新弹窗 */}
      {availableUpdate && (
        <UpdatePromptModal
          versionInfo={availableUpdate}
          onDismiss={() => setAvailableUpdate(null)}
        />
      )}

      {/* 运行模式与版本检查设置弹窗 */}
      {showSettings && (
        <ServerSettingsModal
          onClose={() => setShowSettings(false)}
          onSaved={loadAll}
          onManualCheckUpdate={() => checkForUpdate(true)}
        />
      )}
    </div>
  );
}
