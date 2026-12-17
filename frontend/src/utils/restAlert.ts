const STORAGE_KEY_SOUND = 'hevy_rest_sound_enabled';
const STORAGE_KEY_VIBRATE = 'hevy_rest_vibrate_enabled';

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

export function isRestSoundEnabled(): boolean {
  const val = window.localStorage.getItem(STORAGE_KEY_SOUND);
  return val === null ? true : val === 'true';
}

export function setRestSoundEnabled(enabled: boolean): void {
  window.localStorage.setItem(STORAGE_KEY_SOUND, String(enabled));
}

export function isRestVibrateEnabled(): boolean {
  const val = window.localStorage.getItem(STORAGE_KEY_VIBRATE);
  return val === null ? true : val === 'true';
}

export function setRestVibrateEnabled(enabled: boolean): void {
  window.localStorage.setItem(STORAGE_KEY_VIBRATE, String(enabled));
}

/**
 * 必须在用户点击交互（如勾选完成某组）的同步事件中调用，
 * 用于解锁移动端浏览器 / Android WebView 的 Web Audio API 自动播放限制。
 */
export function unlockRestAudio(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    // 播放极短静音脉冲以确保音频通道处于唤醒状态
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // 忽略不支持环境的异常
  }
}

/**
 * 播放清脆的三段式计时结束提示音（880Hz -> 880Hz -> 1320Hz）
 */
export function playRestBeep(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const notes = [
      { freq: 880, start: 0, duration: 0.14 },
      { freq: 880, start: 0.2, duration: 0.14 },
      { freq: 1320, start: 0.4, duration: 0.32 }
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      // 平滑淡入淡出，避免产生刺耳爆音
      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.35, now + note.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.02);
    }
  } catch {
    // 忽略音频播放失败
  }
}

/**
 * 触发手机三段式震动提醒（短-短-长）
 */
export function triggerRestVibration(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([180, 100, 180, 100, 380]);
    }
  } catch {
    // 忽略不支持震动的设备
  }
}

/**
 * 倒计时自然归零时统一触发提示音与震动
 */
export function triggerRestCompleteAlert(): void {
  if (isRestSoundEnabled()) {
    playRestBeep();
  }
  if (isRestVibrateEnabled()) {
    triggerRestVibration();
  }
}
