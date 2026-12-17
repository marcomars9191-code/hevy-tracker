import React, { useState } from 'react';
import {
  Server,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  RotateCcw,
  Sun,
  Moon,
  X
} from 'lucide-react';
import {
  DEFAULT_GITHUB_RELEASE_API,
  StorageMode,
  getApiBaseUrl,
  getGithubToken,
  getStorageMode,
  getUpdateFeedUrl,
  setApiBaseUrl,
  setGithubToken,
  setStorageMode,
  setUpdateFeedUrl,
  workoutApi
} from '../api/client';
import { APP_VERSION_CODE, APP_VERSION_NAME } from '../config/appVersion';
import { useTheme } from '../context/ThemeContext';
import { haptics } from '../utils/haptics';

interface ServerSettingsModalProps {
  onClose: () => void;
  onSaved: () => void;
  onManualCheckUpdate: () => Promise<void>;
}

export const ServerSettingsModal: React.FC<ServerSettingsModalProps> = ({
  onClose,
  onSaved,
  onManualCheckUpdate
}) => {
  const { theme, setTheme } = useTheme();
  const [mode, setMode] = useState<StorageMode>(getStorageMode());
  const [urlInput, setUrlInput] = useState(getApiBaseUrl());
  const [updateUrlInput, setUpdateUrlInput] = useState(getUpdateFeedUrl());
  const [githubTokenInput, setGithubTokenInput] = useState(getGithubToken());
  const [testing, setTesting] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleTest = async () => {
    haptics.light();
    setTesting(true);
    setTestResult(null);
    try {
      const res = await workoutApi.checkServerHealth(urlInput);
      haptics.success();
      setTestResult({
        ok: true,
        msg: `连接成功！后端状态：${res.status}（服务端最新版本 v${res.versionName ?? '-'}）`
      });
    } catch {
      haptics.warning();
      setTestResult({
        ok: false,
        msg: '连接失败，请检查服务器公网 IP、端口（如 :3000/api 或 :8080/api）及防火墙放行规则。'
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    haptics.success();
    setStorageMode(mode);
    setApiBaseUrl(urlInput);
    setUpdateFeedUrl(updateUrlInput);
    setGithubToken(githubTokenInput);
    onSaved();
    onClose();
  };

  const handleCheckUpdate = async () => {
    haptics.light();
    setStorageMode(mode);
    setUpdateFeedUrl(updateUrlInput);
    setGithubToken(githubTokenInput);
    setCheckingUpdate(true);
    try {
      await onManualCheckUpdate();
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleResetDemo = () => {
    haptics.warning();
    if (!window.confirm('确认重置本地数据为初始示例数据？你已记录的本地训练将被清空，建议先导出 JSON 备份。')) {
      return;
    }
    workoutApi.resetLocalDemoData();
    onSaved();
    onClose();
  };

  return (
    <div className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm dark:bg-black/75">
      <div className="animate-modal-pop max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#131822]">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {mode === 'LOCAL' ? (
              <Smartphone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Server className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            )}
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">外观、模式与版本更新</h3>
          </div>
          <button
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
          {/* 界面主题切换 */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">界面主题</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setTheme('light');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                  theme === 'light'
                    ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/60 dark:bg-blue-500/15 dark:text-blue-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-400 dark:hover:border-slate-700'
                }`}
              >
                <Sun className="h-3.5 w-3.5 text-amber-500" /> 浅色白底
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  setTheme('dark');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                  theme === 'dark'
                    ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/60 dark:bg-blue-500/15 dark:text-blue-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-400 dark:hover:border-slate-700'
                }`}
              >
                <Moon className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" /> 深色暗黑
              </button>
            </div>
          </div>

          {/* 模式切换 */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">数据存储模式</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  setMode('LOCAL');
                }}
                className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                  mode === 'LOCAL'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/60 dark:bg-emerald-500/15 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-400 dark:hover:border-slate-700'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold">
                  <Smartphone className="h-3.5 w-3.5" /> 纯本地离线
                </span>
                <span className="mt-0.5 text-[10px] opacity-80">免服务器·健身房断网可用</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.medium();
                  setMode('REMOTE');
                }}
                className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                  mode === 'REMOTE'
                    ? 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-500/60 dark:bg-blue-500/15 dark:text-blue-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B0E14] dark:text-slate-400 dark:hover:border-slate-700'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold">
                  <Server className="h-3.5 w-3.5" /> 远程服务器
                </span>
                <span className="mt-0.5 text-[10px] opacity-80">连接阿里云/局域网后端</span>
              </button>
            </div>
          </div>

          {mode === 'LOCAL' ? (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0B0E14]/70">
              <div className="text-xs text-slate-600 dark:text-slate-300">
                当前所有训练计划、组数记录与图表均保存在本机存储中，无需任何服务器。可在「数据统计」页随时导出 JSON/CSV 备份。
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  免服务器更新检测源（GitHub Releases / 自定义 version.json）
                </label>
                <input
                  type="text"
                  value={updateUrlInput}
                  onChange={(e) => setUpdateUrlInput(e.target.value)}
                  placeholder={DEFAULT_GITHUB_RELEASE_API}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#131822] dark:text-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  GitHub Token（可选，仅私有仓库查 Releases 时填写）
                </label>
                <input
                  type="password"
                  value={githubTokenInput}
                  onChange={(e) => setGithubTokenInput(e.target.value)}
                  placeholder="公开仓库或自定义 JSON 链接无需填写"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#131822] dark:text-slate-200"
                />
              </div>

              <button
                type="button"
                onClick={handleResetDemo}
                className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
              >
                <RotateCcw className="h-3 w-3" /> 重置本地示例数据
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  后端 API 地址（阿里云 / 局域网）
                </label>
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="例如：http://47.xxx.xxx.xxx:3000/api"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B0E14] dark:text-white dark:focus:bg-[#0B0E14]"
                />
              </div>

              {testResult && (
                <div
                  className={`animate-modal-pop flex items-start gap-2 rounded-xl border p-2.5 text-xs ${
                    testResult.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                      : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                  <span>{testResult.msg}</span>
                </div>
              )}

              <button
                type="button"
                disabled={testing}
                onClick={handleTest}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {testing ? '测试中...' : '测试服务器连通性'}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700 dark:hover:bg-blue-500"
          >
            保存设置并刷新数据
          </button>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              当前版本：<span className="font-mono text-slate-800 dark:text-slate-200">v{APP_VERSION_NAME} ({APP_VERSION_CODE})</span>
            </div>
            <button
              type="button"
              disabled={checkingUpdate}
              onClick={handleCheckUpdate}
              className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:border-transparent dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
              检查更新
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
