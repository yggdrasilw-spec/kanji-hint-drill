export const guideSize = 109;

export function inkPoint(event, rect, rows = 1, bleed = 0) {
  if (!(rect.width > 0 && rect.height > 0)) return null;
  const clamp = value => Math.max(0, Math.min(1, value));
  return {
    x: clamp((event.clientX - rect.left) / rect.width) * (guideSize + 2 * bleed) - bleed,
    y: clamp((event.clientY - rect.top) / rect.height) * (guideSize * rows + 2 * bleed) - bleed
  };
}

// Preserve relative stroke positions and proportions. Only adjust drawings that
// leave the guide; the live board still displays the original drawing.
export function fitOverflowInk(strokes, rows = 1) {
  const width = guideSize, height = guideSize * rows;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const stroke of strokes) for (const p of stroke) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  if (!Number.isFinite(minX) || (minX >= 0 && maxX <= width && minY >= 0 && maxY <= height)) return strokes;
  const pad = 4;
  const scale = Math.min(1, (width - 2 * pad) / (maxX - minX), (height - 2 * pad) / (maxY - minY));
  const dx = Math.max(pad - minX * scale, Math.min(0, width - pad - maxX * scale));
  const dy = Math.max(pad - minY * scale, Math.min(0, height - pad - maxY * scale));
  return strokes.map(stroke => stroke.map(p => ({x:p.x*scale + dx, y:p.y*scale + dy})));
}
