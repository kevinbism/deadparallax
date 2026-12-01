/**
 * Parallax geometry. All values are in CSS pixels relative to the viewport.
 */

/**
 * How far an element has travelled through the viewport.
 * 0 = its top edge touches the bottom of the viewport (entering),
 * 1 = its bottom edge touches the top of the viewport (leaving).
 * Always driven by vertical page scroll, whatever the orientation.
 */
export const progress = (top: number, height: number, viewportHeight: number): number => {
  const span = viewportHeight + height;
  if (span <= 0) return 0.5;
  const p = (viewportHeight - top) / span;
  return p < 0 ? 0 : p > 1 ? 1 : p;
};

/**
 * Translation for a layer scaled by `scale` around its centre.
 * The scaled layer overhangs its box by (scale − 1) · size / 2 on each side,
 * so moving within ±that range never reveals an edge.
 *
 * Vertical: the layer starts shifted down and travels up while the page
 * scrolls down, i.e. against the scroll direction (it rises inside its frame).
 * Horizontal: the layer starts shifted left and travels right while the page
 * scrolls down.
 */
export const maxOffset = (size: number, scale: number): number => ((scale - 1) * size) / 2;

export const offset = (p: number, size: number, scale: number, horizontal: boolean): number =>
  (horizontal ? p * 2 - 1 : 1 - p * 2) * maxOffset(size, scale);
