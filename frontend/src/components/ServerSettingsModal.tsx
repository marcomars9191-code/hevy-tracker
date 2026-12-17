import React, { useState } from 'react';
import { Server, CheckCircle2, AlertCircle, RefreshCw, X } from 'lucide-react';
import { getApiBaseUrl, setApiBaseUrl, workoutApi } from '../api/client';
import { APP_VERSION_CODE, APP_VERSION_NAME } from '../config/appVersion';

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
  const [urlInput, setUrlInput] = useState(getApiBaseUrl());
  const [testing, setTesting] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await workoutApi.checkServerHealth(urlInput);
      setTestResult({
        ok: true,
        msg: `连接成功！后端状态：${res.status}（服务端最新版本 v${res.versionName ?? '-'}）`
      });
    } catch {
      setTestResult({
        ok: false,
        msg: '连接失败，请检查服务器公网 IP、端口（如 :3000/api 或 :8080/api）及阿里云安全组放行规则。'
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    setApiBaseUrl(urlInput);
    onSaved();
    onClose();
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    try {
      await onManualCheckUpdate();
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-[#131822] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-blue-400" />
            <h3 className="text-sm font-bold text-white">服务器连接与版本更新</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">后端 API 地址（阿里云 / 局域网）</label>
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="例如：http://47.xxx.xxx.xxx:3000/api"
              className="w-full rounded-xl border border-slate-700 bg-[#0B0E14] px-3 py-2 font-mono text-xs text-white focus:border-blue-500 focus:outline-none"
            />
            <p className="text-[11px] text-slate-500">
              Web 浏览器同源访问填 <code className="text-slate-300">/api</code>；Android APK 请填阿里云公网地址如{' '}
              <code className="text-slate-300">http://你的IP:3000/api</code>
            </p>
          </div>

          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs ${
                testResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              )}
              <span>{testResult.msg}</span>
            </div>
          )}

          <div className="flex gap-2">
            <button
              disabled={testing}
              onClick={handleTest}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
            >
              {testing ? '测试中...' : '测试连通性'}
            </button>
            <button
              onClick={handleSave}
              className="flex-1 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              保存并刷新数据
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-3">
            <div className="text-xs text-slate-400">
              当前客户端版本：<span className="font-mono text-slate-200">v{APP_VERSION_NAME} ({APP_VERSION_CODE})</span>
            </div>
            <button
              disabled={checkingUpdate}
              onClick={handleCheckUpdate}
              className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-blue-300 hover:bg-slate-700 disabled:opacity-50"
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
