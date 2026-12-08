// 与 object-fit: cover 一致；视频、骨架、目标和命中区共用同一缩放与偏移。
export function coverVideoLayout(sourceWidth, sourceHeight, width, height) {
  if (![sourceWidth, sourceHeight, width, height].every(value => Number.isFinite(value) && value > 0)) return null;
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const renderedWidth = sourceWidth * scale;
  const renderedHeight = sourceHeight * scale;
  return { width: renderedWidth, height: renderedHeight, left: (width - renderedWidth) / 2, top: (height - renderedHeight) / 2 };
}
