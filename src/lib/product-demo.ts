/** A staged teaching example, never a claimed live model response. */
export const REGRESSION_DEMO = {
  duration: 12,
  x: [1, 2, 4],
  y: [8, 15, 35],
  regression: "y_{1}\\sim ax_{1}^{2}+bx_{1}+c",
  evaluation: "a(10)^{2}+b(10)+c",
  coefficients: { a: 1, b: 4, c: 3 },
  answer: 143,
} as const;

export function easeDemo(progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  return p * p * (3 - 2 * p);
}
