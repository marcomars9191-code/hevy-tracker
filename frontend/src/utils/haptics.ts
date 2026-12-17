import { isRestVibrateEnabled } from './restAlert';

function vibrate(pattern: number | number[]): void {
  try {
    if (!isRestVibrateEnabled()) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // 忽略不支持震动的环境
  }
}

/**
 * 触感反馈工具（基于 Android WebView Vibration API）
 * - light: 极轻点按感（切换标签、加减 15s、切换组类型）
 * - medium: 中等确认感（开始训练、新建模板）
 * - success: 轻快双震（勾选完成一组、保存训练、记录体重）
 * - warning: 警示短震（删除动作、跳过休息、放弃训练）
 */
export const haptics = {
  light: () => vibrate(12),
  medium: () => vibrate(24),
  success: () => vibrate([18, 45, 32]),
  warning: () => vibrate([20, 40, 20])
};
