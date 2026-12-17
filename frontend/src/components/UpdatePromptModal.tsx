import React from 'react';
import { Sparkles, Download, X } from 'lucide-react';
import { AppVersionInfo } from '../api/client';
import { APP_VERSION_NAME } from '../config/appVersion';
import { haptics } from '../utils/haptics';

interface UpdatePromptModalProps {
  versionInfo: AppVersionInfo;
  onDismiss: () => void;
}

export const UpdatePromptModal: React.FC<UpdatePromptModalProps> = ({
  versionInfo,
  onDismiss
}) => {
  const handleUpdateNow = () => {
    haptics.medium();
    if (versionInfo.downloadUrl) {
      window.open(versionInfo.downloadUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="animate-modal-pop w-full max-w-sm overflow-hidden rounded-2xl border border-blue-500/40 bg-[#131822] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-blue-600/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-400" />
            <h3 className="text-sm font-bold text-white">发现新版本，是否更新？</h3>
          </div>
          {!versionInfo.forceUpdate && (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onDismiss();
              }}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="关闭更新提示"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between rounded-xl bg-[#0B0E14] px-3 py-2 text-xs">
            <span className="text-slate-400">版本升级</span>
            <span className="font-mono font-semibold text-blue-400">
              v{APP_VERSION_NAME} → v{versionInfo.versionName}
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-300">更新内容：</div>
            <p className="whitespace-pre-line rounded-xl border border-slate-800 bg-[#0B0E14]/70 p-3 text-xs leading-relaxed text-slate-300">
              {versionInfo.releaseNotes || '包含功能优化与问题修复，建议及时更新。'}
            </p>
          </div>

          <div className="flex gap-2 pt-1">
            {!versionInfo.forceUpdate && (
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  onDismiss();
                }}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-800/80 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
              >
                稍后再说
              </button>
            )}
            <button
              type="button"
              onClick={handleUpdateNow}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white shadow shadow-blue-600/25 hover:bg-blue-500"
            >
              <Download className="h-3.5 w-3.5" /> 立即下载更新
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
