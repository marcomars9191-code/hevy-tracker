import React, { useState } from 'react';
import {
  SlidersHorizontal,
  Sun,
  Moon,
  Volume2,
  Vibrate,
  RefreshCw,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';
import { workoutApi } from '../api/client';
import { APP_VERSION_NAME } from '../config/appVersion';
import { useTheme } from '../context/ThemeContext';
import { clearWorkoutDraft } from '../storage/workoutDraft';
import {
  isRestSoundEnabled,
  isRestVibrateEnabled,
  setRestSoundEnabled,
  setRestVibrateEnabled,
  unlockRestAudio
} from '../utils/restAlert';
import { DataBackupSection } from './DataBackupSection';
import { haptics } from '../utils/haptics';

export type UpdateCheckStatus = 'updated' | 'latest' | 'error';

interface ServerSettingsModalProps {
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  onDataCleared?: () => void;
  onManualCheckUpdate: () => Promise<UpdateCheckStatus>;
}

export const ServerSettingsModal: React.FC<ServerSettingsModalProps> = ({
  onClose,
  onSaved,
  onDataCleared,
  onManualCheckUpdate
}) => {
  const { isDark, setTheme } = useTheme();
  const [soundOn, setSoundOn] = useState(() => isRestSoundEnabled());
  const [vibrateOn, setVibrateOn] = useState(() => isRestVibrateEnabled());
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setRestSoundEnabled(next);
    haptics.light();
    if (next) unlockRestAudio();
  };

  const handleToggleVibrate = () => {
    const next = !vibrateOn;
    setVibrateOn(next);
    setRestVibrateEnabled(next);
    if (next) haptics.medium();
  };

  const handleCheckUpdate = async () => {
    haptics.light();
    setCheckingUpdate(true);
    setUpdateMsg(null);
    try {
      const status = await onManualCheckUpdate();
      if (status === 'latest') {
        setUpdateMsg({ ok: true, text: `当前已是最新版本（v${APP_VERSION_NAME}）` });
      } else if (status === 'error') {
        setUpdateMsg({ ok: false, text: '检查更新失败，请检查网络连接后重试。' });
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleClearRecords = () => {
    haptics.warning();
    if (
      !window.confirm(
        '确认清空所有训练记录、PR 统计、体重数据及当前未完成草稿？（动作库与训练计划模板会保留）'
      )
    ) {
      return;
    }
    workoutApi.clearLocalRecords();
    clearWorkoutDraft();
    onDataCleared?.();
    void onSaved();
    onClose();
  };

  const handleResetAll = () => {
    haptics.warning();
    if (
      !window.confirm(
        '确认全部重置？这会清空所有训练记录、体重、草稿、全部训练模板以及自定义动作，恢复为 16 个内置动作、0 模板、0 记录的初始状态。'
      )
    ) {
      return;
    }
    workoutApi.resetLocalData();
    clearWorkoutDraft();
    onDataCleared?.();
    void onSaved();
    onClose();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          haptics.light();
          onClose();
        }
      }}
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm dark:bg-black/75"
    >
      <div className="animate-modal-pop max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#131822]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#131822]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">应用设置</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onClose();
            }}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          {/* 外观主题 */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">外观主题</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setTheme('light');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                  !isDark
                    ? 'border-blue-300 bg-blue-50 text-blue-700'
                    : 'border-slate-800 bg-[#0B0E14] text-slate-400 hover:border-slate-700'
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> 浅色白底
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setTheme('dark');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                  isDark
                    ? 'border-blue-500/60 bg-blue-500/15 text-blue-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> 深色护眼
              </button>
            </div>
          </div>

          {/* 声音与震动反馈 */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0B0E14]/70">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">训练提醒与触感</div>
            <div className="flex items-center justify-between py-1">
              <span className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Volume2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                组间休息结束提示音
              </span>
              <button
                type="button"
                onClick={handleToggleSound}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  soundOn
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {soundOn ? '已开启' : '已关闭'}
              </button>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200/70 pt-2 dark:border-slate-800">
              <span className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Vibrate className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                按键触感与倒计时震动
              </span>
              <button
                type="button"
                onClick={handleToggleVibrate}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  vibrateOn
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {vibrateOn ? '已开启' : '已关闭'}
              </button>
            </div>
          </div>

          {/* 版本与更新检测 */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0B0E14]/70">
            <div className="flex items-center justify-between">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                当前版本：
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  v{APP_VERSION_NAME}
                </span>
              </div>
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={handleCheckUpdate}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                {checkingUpdate ? '检查中...' : '检查更新'}
              </button>
            </div>

            {updateMsg && (
              <div
                className={`animate-modal-pop flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[11px] ${
                  updateMsg.ok
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300'
                }`}
              >
                {updateMsg.ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{updateMsg.text}</span>
              </div>
            )}
          </div>

          {/* 数据备份与恢复（自「数据统计」页迁入） */}
          <DataBackupSection onRestored={onSaved} />

          {/* 数据清理与重置 */}
          <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="text-[11px] text-slate-400 dark:text-slate-500">
              清空前建议先在上方导出 JSON 备份；全部重置会清空模板和自定义动作
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleClearRecords}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0E14] dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3.5 w-3.5" /> 清空记录
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-medium text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" /> 全部重置
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
