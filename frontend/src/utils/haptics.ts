import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { isRestVibrateEnabled } from './restAlert';

function fallbackVibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // 忽略不支持震动的环境
  }
}

function runNativeOrFallback(
  nativeAction: () => Promise<void>,
  webPattern: number | number[]
): void {
  if (!isRestVibrateEnabled()) return;
  if (Capacitor.isNativePlatform()) {
    void nativeAction().catch(() => fallbackVibrate(webPattern));
  } else {
    fallbackVibrate(webPattern);
  }
}

/**
 * 原生级触感反馈工具（优先调用 Android 原生线性马达 @capacitor/haptics，Web 端自动降级为 Vibration API）
 * - light: 极轻点按感（切换标签、筛选肌群、加减 15s、切换组类型）
 * - medium: 中等确认感（开始训练、添加动作、切换模式）
 * - success: 清脆成功反馈（勾选完成一组、保存训练、记录体重、导出成功）
 * - warning: 警示短震（删除、跳过休息、放弃训练）
 */
export const haptics = {
  light: () =>
    runNativeOrFallback(() => Haptics.impact({ style: ImpactStyle.Light }), 12),
  medium: () =>
    runNativeOrFallback(() => Haptics.impact({ style: ImpactStyle.Medium }), 24),
  success: () =>
    runNativeOrFallback(
      () => Haptics.notification({ type: NotificationType.Success }),
      [18, 45, 32]
    ),
  warning: () =>
    runNativeOrFallback(
      () => Haptics.notification({ type: NotificationType.Warning }),
      [20, 40, 20]
    )
};
