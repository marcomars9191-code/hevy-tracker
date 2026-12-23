/**
 * 移动端数字输入清洗与归一化工具
 * 用于规避 Android WebView 下受控 <input type="number"> 回退为 0 后拼接出 "040"、"022555" 的问题
 */

export function sanitizeNumberInput(raw: string, allowDecimal: boolean): string {
  let cleaned = raw.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, '');

  if (allowDecimal) {
    const firstDot = cleaned.indexOf('.');
    if (firstDot !== -1) {
      cleaned =
        cleaned.slice(0, firstDot + 1) +
        cleaned.slice(firstDot + 1).replace(/\./g, '');
    }
  }

  // 清除前导零："040" -> "40"，"022555" -> "22555"，"00.5" -> "0.5"；保留 "" / "0" / "0."
  if (cleaned.length > 1 && cleaned.startsWith('0') && cleaned[1] !== '.') {
    cleaned = cleaned.replace(/^0+(?=\d)/, '');
    if (cleaned === '') cleaned = '0';
  }

  return cleaned;
}

export function parseNumberOrZero(raw: string): number {
  if (!raw || raw === '.') return 0;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function normalizeWeightValue(raw: string): number {
  const n = parseNumberOrZero(raw);
  return Number(n.toFixed(2));
}

export function normalizeRepsValue(raw: string): number {
  const n = parseNumberOrZero(raw);
  return Math.floor(n);
}

export function normalizeRpeValue(raw: string): number | undefined {
  if (!raw || raw === '.') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Number(n.toFixed(1));
}

export function formatNumericDraft(value: number | undefined | null): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return '';
  return String(Number(value));
}

export function getLocalDateString(date: Date = new Date()): string {
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
