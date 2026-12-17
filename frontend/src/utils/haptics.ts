import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { isRestVibrateEnabled } from './restAlert';

function webVibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // 忽略不支持震动的环境
  }
}

function runNativeOrWeb(nativeCall: () => Promise<void>, fallbackPattern: number | number[]): void {
  if (!isRestVibrateEnabled()) return;
  if (Capacitor.isNativePlatform()) {
    void nativeCall().catch(() => webVibrate(fallbackPattern));
  } else {
    webVibrate(fallbackPattern);
  }
}

/**
 * 原生级触感反馈引擎：
 * - Android APK 环境下优先调用 Capacitor Native Haptics（清脆线性马达触感）
 * - 浏览器 Web/PWA 环境下自动回退到 Vibration API
 */
export const haptics = {
  /** 极轻点按感：切换底部 Tab、筛选肌群、±15s、切换组类型 */
  light: () => runNativeOrWeb(() => Haptics.impact({ style: ImpactStyle.Light }), 12),

  /** 中等确认感：开始训练、添加动作、导出备份、切换运行模式 */
  medium: () => runNativeOrWeb(() => Haptics.impact({ style: ImpactStyle.Medium }), 24),

  /** 成功回弹感：勾选完成一组、归档训练、保存模板、记录体重 */
  success: () =>
    runNativeOrWeb(() => Haptics.notification({ type: NotificationType.Success }), [18, 45, 32]),

  /** 警示短震：跳过倒计时、删除项目、放弃训练 */
  warning: () =>
    runNativeOrWeb(() => Haptics.notification({ type: NotificationType.Warning }), [20, 40, 20])
};
