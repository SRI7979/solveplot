export type CalculatorDock = "right" | null;

export function calculatorDockTarget(pointerX: number, viewportWidth: number): CalculatorDock {
  if (viewportWidth <= 900) return null;
  return pointerX >= viewportWidth - 40 ? "right" : null;
}

export function calculatorDockWidth(width: number, viewportWidth: number): number {
  return Math.round(Math.max(320, Math.min(width, Math.min(900, viewportWidth - 420))));
}
