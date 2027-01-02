/* AI-Playground · js/math.js — 共享数值工具（temperature 与 attention 实验页共用）
 * 纯函数，无 DOM 依赖，无副作用。
 */

/**
 * 将数值解析结果钳制到 [min, max]；NaN / 非有限数回落到 fallback。
 */
export function clampNumber(value, min, max, fallback) {
  const num = typeof value === 'number' ? value : parseFloat(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * 数值稳定的 softmax(values / temperature)。
 * 先减 max(values) 再除以 temperature，确保最大指数恒为 0，避免低温或大值下 exp 上溢。
 * 返回概率数组（总和为 1）。
 */
export function softmax(values, temperature) {
  const max = Math.max(...values);
  const exps = values.map((v) => Math.exp((v - max) / temperature));
  const sum = exps.reduce((acc, v) => acc + v, 0);
  return exps.map((v) => v / sum);
}
