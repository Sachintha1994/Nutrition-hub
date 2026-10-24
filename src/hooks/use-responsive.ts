import { useWindowDimensions } from 'react-native';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Central responsive helper. Breakpoints:
 *  - small phone  : width < 360  (iPhone SE / mini)
 *  - phone        : 360 - 767
 *  - tablet       : >= 768 (iPad portrait), wide >= 1024 (iPad landscape / desktop)
 */
export function useResponsive() {
  const { width, height } = useWindowDimensions();

  const isSmall = width < 360;
  const isTablet = width >= 768;
  const isWide = width >= 1024;

  const gutter = isSmall ? 14 : isTablet ? 32 : 20;
  const maxWidth = isWide ? 1120 : isTablet ? 920 : width;
  const containerWidth = Math.min(width, maxWidth);
  const contentWidth = containerWidth - gutter * 2;

  // Typography/element scale relative to a 390pt reference phone.
  const ratio = clamp(width / 390, 0.86, 1.2);
  const fs = (size: number) => Math.round(size * ratio);
  const sz = (size: number) => Math.round(size * clamp(width / 390, 0.85, 1.35));

  /** Width of a single item in a grid with `cols` columns and `gap` spacing. */
  const colWidth = (cols: number, gap = 12, total = contentWidth) =>
    Math.floor((total - gap * (cols - 1)) / cols);

  return {
    width,
    height,
    isSmall,
    isTablet,
    isWide,
    gutter,
    maxWidth,
    contentWidth,
    fs,
    sz,
    colWidth,
  };
}
