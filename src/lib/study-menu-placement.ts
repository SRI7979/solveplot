type Rect = Pick<DOMRect, "left" | "top" | "right" | "bottom">;

// Constrain the menu to the visible intersection of the workspace and viewport.
// When the trigger is near the right edge, align their right edges instead.
export function studyMenuPlacement(
  trigger: Rect,
  pane: Rect | undefined,
  viewport: { width: number; height: number },
  preferredWidth: number,
  contentHeight: number,
) {
  const left = Math.max(0, pane?.left ?? 0) + 12;
  const right = Math.min(viewport.width, pane?.right ?? Infinity) - 12;
  const top = Math.max(0, pane?.top ?? 0) + 10;
  const bottom = Math.min(viewport.height, pane?.bottom ?? Infinity) - 10;
  if (
    right <= left ||
    trigger.bottom < top ||
    trigger.top > bottom ||
    trigger.right < left ||
    trigger.left > right
  )
    return null;

  const width = Math.min(right - left, Math.max(trigger.right - trigger.left, preferredWidth));
  const anchor = trigger.left + width <= right ? trigger.left : trigger.right - width;
  const above = trigger.top - top - 6;
  const below = bottom - trigger.bottom - 6;
  const up = below < Math.min(contentHeight, 268) && above > below;
  const maxHeight = Math.min(396, up ? above : below);
  if (maxHeight <= 0) return null;
  return {
    left: Math.max(left, Math.min(anchor, right - width)),
    width,
    maxHeight,
    up,
    edge: up ? trigger.top - 6 : trigger.bottom + 6,
  };
}
