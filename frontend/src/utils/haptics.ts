import { isRestVibrateEnabled } from './restAlert';

export type HapticStyle = 'light' | 'medium' | 'success' | 'warning' | 'none';

function vibratePattern(pattern: number | number[]): void {
  if (!isRestVibrateEnabled()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // 忽略不支持震动的设备或浏览器环境
  }
}

/** 极轻点按反馈：普通按钮、导航切换、±15s、添加组 */
export function hapticLight(): void {
  vibratePattern(12);
}

/** 中等反馈：切换组类型 (N/W/D/F)、开始训练 */
export function hapticMedium(): void {
  vibratePattern(24);
}

/** 成功确认双段反馈：勾选完成一组、完成并归档训练 */
export function hapticSuccess(): void {
  vibratePattern([18, 40, 32]);
}

/** 警告/删除反馈：放弃训练、移除动作 */
export function hapticWarning(): void {
  vibratePattern([30, 35, 30]);
}

export function triggerHaptic(style: HapticStyle): void {
  switch (style) {
    case 'light':
      hapticLight();
      break;
    case 'medium':
      hapticMedium();
      break;
    case 'success':
      hapticSuccess();
      break;
    case 'warning':
      hapticWarning();
      break;
    case 'none':
    default:
      break;
  }
}

let globalHapticsInitialized = false;

/**
 * 全局注册按键触感反馈：
 * - 所有未显式标注 data-haptic 的 <button> 在点击时自动获得 12ms 轻震动
 * - 可通过 data-haptic="medium|success|warning|none" 覆盖单个按钮的反馈档位
 */
export function initGlobalButtonHaptics(): void {
  if (globalHapticsInitialized || typeof document === 'undefined') return;
  globalHapticsInitialized = true;

  document.addEventListener(
    'click',
    (event) => {
      const target = event.target as HTMLElement | null;
      const button = target?.closest('button');
      if (!button || button.disabled) return;

      const customStyle = (button.getAttribute('data-haptic') as HapticStyle | null) ?? 'light';
      triggerHaptic(customStyle);
    },
    { passive: true }
  );
}
