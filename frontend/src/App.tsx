import React, { useCallback, useEffect, useState } from 'react';
import { Dumbbell, LayoutList, BarChart3, Award } from 'lucide-react';
import {
  BodyMetric,
  Exercise,
  StatsResponse,
  WorkoutRoutine,
  WorkoutSession
} from './types/workout';
import { workoutApi } from './api/client';
import { RoutinesPage } from './pages/RoutinesPage';
import { ActiveWorkoutPage } from './pages/ActiveWorkoutPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { DashboardPage } from './pages/DashboardPage';

type Tab = 'workout' | 'exercises' | 'stats';

export default function App() {
  const [tab, setTab] = useState<Tab>('workout');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([]);

  // 正在进行中的训练状态
  const [activeMode, setActiveMode] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<WorkoutRoutine | null>(null);
  const [justCompletedSession, setJustCompletedSession] = useState<WorkoutSession | null>(null);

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

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleStartRoutine = (routine: WorkoutRoutine) => {
    setSelectedRoutine(routine);
    setActiveMode(true);
  };

  const handleStartEmpty = () => {
    setSelectedRoutine(null);
    setActiveMode(true);
  };

  const handleWorkoutFinished = async (saved: WorkoutSession) => {
    setActiveMode(false);
    setSelectedRoutine(null);
    setJustCompletedSession(saved);
    await loadAll();
    setTab('stats');
  };

  if (activeMode) {
    return (
      <ActiveWorkoutPage
        routine={selectedRoutine}
        allExercises={exercises}
        onFinish={handleWorkoutFinished}
        onCancel={() => {
          setActiveMode(false);
          setSelectedRoutine(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100">
      {/* 刚完成训练时的 PR 祝贺横幅 */}
      {justCompletedSession && (
        <div className="mx-auto max-w-2xl px-4 pt-4">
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
              onClick={() => setJustCompletedSession(null)}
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

      {/* 底部导航栏（模仿 Hevy 经典三栏布局） */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800 bg-[#131822]/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-around py-2">
          <button
            onClick={() => setTab('workout')}
            className={`flex flex-col items-center gap-1 px-4 py-1 text-xs font-medium ${
              tab === 'workout' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Dumbbell className="h-5 w-5" />
            <span>训练计划</span>
          </button>
          <button
            onClick={() => setTab('exercises')}
            className={`flex flex-col items-center gap-1 px-4 py-1 text-xs font-medium ${
              tab === 'exercises' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutList className="h-5 w-5" />
            <span>动作库</span>
          </button>
          <button
            onClick={() => setTab('stats')}
            className={`flex flex-col items-center gap-1 px-4 py-1 text-xs font-medium ${
              tab === 'stats' ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span>数据统计</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
