import React, { useCallback, useEffect, useState } from 'react';
import {
  Dumbbell,
  CalendarDays,
  LayoutList,
  BarChart3,
  Award,
  Settings,
  RotateCcw,
  Sun,
  Moon
} from 'lucide-react';
import {
  BodyMetric,
  Exercise,
  StatsResponse,
  WorkoutRoutine,
  WorkoutSession
} from './types/workout';
import {
  AppVersionInfo,
  hasUpdateAvailable,
  workoutApi
} from './api/client';
import { APP_VERSION_NAME } from './config/appVersion';
import { RoutinesPage } from './pages/RoutinesPage';
import { ActiveWorkoutPage } from './pages/ActiveWorkoutPage';
import { DiaryFocusRequest, DiaryPage } from './pages/DiaryPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { DashboardPage } from './pages/DashboardPage';
import { UpdatePromptModal } from './components/UpdatePromptModal';
import { ServerSettingsModal, UpdateCheckStatus } from './components/ServerSettingsModal';
import { ActiveWorkoutPill, ActiveWorkoutSummary } from './components/ActiveWorkoutPill';
import {
  ActiveWorkoutDraft,
  clearWorkoutDraft,
  loadWorkoutDraft
} from './storage/workoutDraft';
import { useTheme } from './context/ThemeContext';
import { haptics } from './utils/haptics';

type Tab = 'workout' | 'diary' | 'exercises' | 'stats';

const VALID_TABS: Tab[] = ['workout', 'diary', 'exercises', 'stats'];

function readTabFromHash(): Tab {
  if (typeof window === 'undefined') return 'workout';
  const cleaned = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (VALID_TABS.includes(cleaned as Tab)) {
    return cleaned as Tab;
  }
  return 'workout';
}

function computeSummaryFromDraft(draft: ActiveWorkoutDraft): ActiveWorkoutSummary {
  const completed = draft.blocks.flatMap((b) => b.sets.filter((s) => s.completed));
  const liveVolume = completed.reduce(
    (sum, s) => sum + (Number(s.weightKg) || 0) * (Number(s.reps) || 0),
    0
  );
  const restSecondsLeft =
    draft.restEndTimeMs && draft.restEndTimeMs > Date.now()
      ? Math.max(0, Math.ceil((draft.restEndTimeMs - Date.now()) / 1000))
      : 0;
  return {
    name: draft.workoutName || '训练进行中',
    elapsedSeconds: Math.max(0, Math.floor((Date.now() - draft.startedAtMs) / 1000)),
    completedSets: completed.length,
    liveVolume,
    restSecondsLeft
  };
}

export default function App() {
  const { isDark, toggleTheme } = useTheme();

  // 启动时自动检查是否有因杀后台遗留的未完成训练草稿
  const [initialDraft, setInitialDraft] = useState<ActiveWorkoutDraft | null>(() =>
    loadWorkoutDraft()
  );
  const [restoredNotice, setRestoredNotice] = useState<boolean>(() => Boolean(initialDraft));

  const [tab, setTab] = useState<Tab>(() => readTabFromHash());
  const [diaryFocusRequest, setDiaryFocusRequest] = useState<DiaryFocusRequest | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([]);

  // 正在进行中的训练状态（支持收起为底部胶囊 + 杀后台自动恢复）
  const [activeMode, setActiveMode] = useState<boolean>(() => Boolean(initialDraft));
  const [isWorkoutMinimized, setIsWorkoutMinimized] = useState<boolean>(() =>
    initialDraft ? initialDraft.isMinimized : false
  );
  const [workoutSessionKey, setWorkoutSessionKey] = useState(0);
  const [selectedRoutine, setSelectedRoutine] = useState<WorkoutRoutine | null>(null);
  const [workoutSummary, setWorkoutSummary] = useState<ActiveWorkoutSummary>(() =>
    initialDraft
      ? computeSummaryFromDraft(initialDraft)
      : {
          name: '训练进行中',
          elapsedSeconds: 0,
          completedSets: 0,
          liveVolume: 0,
          restSecondsLeft: 0
        }
  );
  const [justCompletedSession, setJustCompletedSession] = useState<WorkoutSession | null>(null);

  // 版本检测与设置弹窗状态
  const [availableUpdate, setAvailableUpdate] = useState<AppVersionInfo | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // 监听 Hash 变化以支持前进/后退与外部直达 #/diary
  useEffect(() => {
    const handleHashChange = () => {
      setTab(readTabFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateToTab = useCallback((next: Tab) => {
    setTab(next);
    const targetHash = `#/${next}`;
    if (typeof window !== 'undefined' && window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, []);

  useEffect(() => {
    if (!restoredNotice) return;
    const timer = window.setTimeout(() => setRestoredNotice(false), 3800);
    return () => window.clearTimeout(timer);
  }, [restoredNotice]);

  const loadAll = useCallback(async () => {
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

  const checkForUpdate = useCallback(async (): Promise<UpdateCheckStatus> => {
    try {
      const info = await workoutApi.getLatestVersion();
      if (hasUpdateAvailable(info)) {
        setShowSettings(false);
        setAvailableUpdate(info);
        return 'updated';
      }
      return 'latest';
    } catch {
      return 'error';
    }
  }, []);

  useEffect(() => {
    loadAll();
    void checkForUpdate();
  }, [loadAll, checkForUpdate]);

  const confirmReplaceOngoingWorkout = (): boolean => {
    if (!activeMode) return true;
    haptics.warning();
    return window.confirm(
      `当前已有进行中的训练「${workoutSummary.name}」，是否放弃当前训练并开始新的训练？`
    );
  };

  const handleStartRoutine = (routine: WorkoutRoutine) => {
    if (!confirmReplaceOngoingWorkout()) {
      setIsWorkoutMinimized(false);
      return;
    }
    clearWorkoutDraft();
    setInitialDraft(null);
    setRestoredNotice(false);
    setSelectedRoutine(routine);
    setWorkoutSummary({
      name: routine.name,
      elapsedSeconds: 0,
      completedSets: 0,
      liveVolume: 0,
      restSecondsLeft: 0
    });
    setWorkoutSessionKey((k) => k + 1);
    setActiveMode(true);
    setIsWorkoutMinimized(false);
  };

  const handleStartEmpty = () => {
    if (!confirmReplaceOngoingWorkout()) {
      setIsWorkoutMinimized(false);
      return;
    }
    clearWorkoutDraft();
    setInitialDraft(null);
    setRestoredNotice(false);
    setSelectedRoutine(null);
    setWorkoutSummary({
      name: '自由力量训练',
      elapsedSeconds: 0,
      completedSets: 0,
      liveVolume: 0,
      restSecondsLeft: 0
    });
    setWorkoutSessionKey((k) => k + 1);
    setActiveMode(true);
    setIsWorkoutMinimized(false);
  };

  const handleWorkoutFinished = async (saved: WorkoutSession) => {
    clearWorkoutDraft();
    setInitialDraft(null);
    setActiveMode(false);
    setIsWorkoutMinimized(false);
    setSelectedRoutine(null);
    setJustCompletedSession(saved);
    const m = /^(\d{4}-\d{2}-\d{2})/.exec(saved.startTime || '');
    if (m) {
      setDiaryFocusRequest({ date: m[1], nonce: Date.now() });
    }
    await loadAll();
    navigateToTab('diary');
  };

  const handleWorkoutCanceled = () => {
    clearWorkoutDraft();
    setInitialDraft(null);
    setActiveMode(false);
    setIsWorkoutMinimized(false);
    setSelectedRoutine(null);
  };

  const handleDataCleared = () => {
    clearWorkoutDraft();
    setInitialDraft(null);
    setRestoredNotice(false);
    setActiveMode(false);
    setIsWorkoutMinimized(false);
    setSelectedRoutine(null);
    setJustCompletedSession(null);
    setDiaryFocusRequest(null);
    setWorkoutSummary({
      name: '训练进行中',
      elapsedSeconds: 0,
      completedSets: 0,
      liveVolume: 0,
      restSecondsLeft: 0
    });
  };

  const switchTab = (next: Tab) => {
    if (tab !== next) {
      haptics.light();
      navigateToTab(next);
    }
  };

  const showMinimizedPill = activeMode && isWorkoutMinimized;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#0B0E14] dark:text-slate-100">
      {/* 杀后台自动恢复草稿的浮动轻提示 */}
      {restoredNotice && (
        <div className="animate-slide-up fixed left-0 right-0 top-14 z-50 mx-auto max-w-md px-4">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white/95 px-3.5 py-2.5 text-xs text-emerald-700 shadow-lg backdrop-blur dark:border-emerald-500/40 dark:bg-[#131822]/95 dark:text-emerald-200 dark:shadow-2xl">
            <span className="flex items-center gap-2 font-medium">
              <RotateCcw className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              已自动恢复上次未完成的训练进度
            </span>
            <button
              type="button"
              onClick={() => setRestoredNotice(false)}
              className="shrink-0 text-[11px] text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            >
              知道了
            </button>
          </div>
        </div>
      )}

      {/* 顶部清爽应用栏：品牌 + 版本号 + 主题切换 + 设置 */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800/80 dark:bg-[#0B0E14]/90">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
              Hevy Tracker
            </span>
            <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              v{APP_VERSION_NAME}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                toggleTheme();
              }}
              title={isDark ? '切换为浅色主题' : '切换为深色主题'}
              aria-label={isDark ? '切换为浅色主题' : '切换为深色主题'}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#131822] dark:text-amber-400 dark:hover:border-slate-700"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5 text-slate-600" />}
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowSettings(true);
              }}
              className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#131822] dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
            >
              <Settings className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>设置</span>
            </button>
          </div>
        </div>
      </header>

      {/* 刚完成训练时的 PR 祝贺横幅 */}
      {justCompletedSession && (
        <div className="animate-slide-up mx-auto max-w-2xl px-4 pt-4">
          <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-500/40 dark:bg-amber-500/10">
            <div className="flex items-center gap-2.5">
              <Award className="h-5 w-5 text-amber-500 dark:text-amber-400" />
              <div className="text-xs">
                <div className="font-bold text-amber-800 dark:text-amber-300">
                  训练已归档：{justCompletedSession.name}
                </div>
                <div className="text-amber-700/90 dark:text-slate-300">
                  总容量 {justCompletedSession.totalVolume} kg · 达成{' '}
                  {justCompletedSession.sets.filter((s) => s.isPr).length} 项新 PR！
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setJustCompletedSession(null);
              }}
              className="text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            >
              关闭
            </button>
          </div>
        </div>
      )}

      {/* 主页面内容区：底部有悬浮胶囊时额外留白，防止遮挡最底部的按钮 */}
      <div className={showMinimizedPill ? 'pb-16' : ''}>
        {tab === 'workout' && (
          <RoutinesPage
            routines={routines}
            exercises={exercises}
            onStartRoutine={handleStartRoutine}
            onStartEmpty={handleStartEmpty}
            onRefresh={loadAll}
          />
        )}

        {tab === 'diary' && (
          <DiaryPage
            sessions={sessions}
            exercises={exercises}
            focusRequest={diaryFocusRequest}
            onStartWorkout={() => navigateToTab('workout')}
            onRefreshExercises={loadAll}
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
      </div>

      {/* 实时训练页常驻挂载，收起时仅隐藏，完整保留组数、总计时与组间倒计时 */}
      {activeMode && (
        <ActiveWorkoutPage
          key={workoutSessionKey}
          routine={selectedRoutine}
          initialDraft={initialDraft}
          allExercises={exercises}
          isMinimized={isWorkoutMinimized}
          onMinimize={() => setIsWorkoutMinimized(true)}
          onLiveStateChange={setWorkoutSummary}
          onFinish={handleWorkoutFinished}
          onCancel={handleWorkoutCanceled}
        />
      )}

      {/* 底部进行中训练悬浮胶囊（类似 Hevy 交互，点击立即恢复） */}
      {showMinimizedPill && (
        <ActiveWorkoutPill
          summary={workoutSummary}
          onExpand={() => setIsWorkoutMinimized(false)}
        />
      )}

      {/* 底部导航栏：四栏对称布局（训练计划 / 训练日记 / 动作库 / 数据统计） */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#131822]/95">
        <div className="mx-auto flex max-w-2xl items-center justify-around gap-0.5 px-1.5 py-1.5">
          <button
            type="button"
            onClick={() => switchTab('workout')}
            className={`flex flex-1 flex-col items-center gap-1 whitespace-nowrap rounded-xl px-1 py-1.5 text-[11px] font-medium sm:text-xs ${
              tab === 'workout'
                ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Dumbbell className={`h-5 w-5 transition-transform ${tab === 'workout' ? 'scale-110' : ''}`} />
            <span>训练计划</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('diary')}
            className={`flex flex-1 flex-col items-center gap-1 whitespace-nowrap rounded-xl px-1 py-1.5 text-[11px] font-medium sm:text-xs ${
              tab === 'diary'
                ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <CalendarDays className={`h-5 w-5 transition-transform ${tab === 'diary' ? 'scale-110' : ''}`} />
            <span>训练日记</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('exercises')}
            className={`flex flex-1 flex-col items-center gap-1 whitespace-nowrap rounded-xl px-1 py-1.5 text-[11px] font-medium sm:text-xs ${
              tab === 'exercises'
                ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <LayoutList className={`h-5 w-5 transition-transform ${tab === 'exercises' ? 'scale-110' : ''}`} />
            <span>动作库</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('stats')}
            className={`flex flex-1 flex-col items-center gap-1 whitespace-nowrap rounded-xl px-1 py-1.5 text-[11px] font-medium sm:text-xs ${
              tab === 'stats'
                ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <BarChart3 className={`h-5 w-5 transition-transform ${tab === 'stats' ? 'scale-110' : ''}`} />
            <span>数据统计</span>
          </button>
        </div>
      </nav>

      {/* 自动版本更新弹窗 */}
      {availableUpdate && (
        <UpdatePromptModal
          versionInfo={availableUpdate}
          onDismiss={() => setAvailableUpdate(null)}
        />
      )}

      {/* 应用设置弹窗 */}
      {showSettings && (
        <ServerSettingsModal
          onClose={() => setShowSettings(false)}
          onSaved={loadAll}
          onDataCleared={handleDataCleared}
          onManualCheckUpdate={checkForUpdate}
        />
      )}
    </div>
  );
}
