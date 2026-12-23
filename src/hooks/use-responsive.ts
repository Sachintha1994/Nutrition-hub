import { useWindowDimensions } from 'react-native';

/**
 * Breakpoints:
 *  - small phone  : width < 360
 *  - phone        : 360 - 767
 *  - tablet       : >= 768
 */
export function useResponsive() {
  const { width } = useWindowDimensions();
  const isSmall = width < 360;
  const isTablet = width >= 768;
  const gutter = isSmall ? 16 : isTablet ? 32 : 20;
  const maxWidth = isTablet ? 960 : width;
  return { width, isSmall, isTablet, gutter, maxWidth };
}
