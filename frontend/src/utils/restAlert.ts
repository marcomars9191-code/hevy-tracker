const STORAGE_KEY_SOUND = 'hevy_rest_sound_enabled';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * 在用户点击手势（勾选完成组 / 调整时间）中调用，解除移动端浏览器与 Android WebView 的自动播放限制
 */
export function unlockRestAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // 忽略不支持音频上下文的环境
  }
}

export function isRestSoundEnabled(): boolean {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_SOUND);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function setRestSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_SOUND, String(enabled));
  } catch {
    // 忽略存储异常
  }
}

/**
 * 播放组间休息结束三连提示音（880Hz -> 880Hz -> 1175Hz）并触发手机节奏震动
 */
export function triggerRestCompleteAlert(soundEnabled = true): void {
  // 1. 手机震动提醒（三段节奏震动，与提示音同步）
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([180, 90, 180, 90, 320]);
    }
  } catch {
    // 忽略不支持 Vibration API 的设备
  }

  // 2. Web Audio API 合成提示音
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const beeps: Array<{ startOffset: number; duration: number; freq: number }> = [
      { startOffset: 0, duration: 0.14, freq: 880 },
      { startOffset: 0.24, duration: 0.14, freq: 880 },
      { startOffset: 0.48, duration: 0.28, freq: 1174.66 }
    ];

    for (const beep of beeps) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(beep.freq, now + beep.startOffset);

      // 平滑淡入淡出包络，避免扬声器产生“咔哒”爆音
      gain.gain.setValueAtTime(0.0001, now + beep.startOffset);
      gain.gain.exponentialRampToValueAtTime(0.32, now + beep.startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + beep.startOffset + beep.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + beep.startOffset);
      osc.stop(now + beep.startOffset + beep.duration + 0.02);
    }
  } catch {
    // 忽略音频调度异常
  }
}
