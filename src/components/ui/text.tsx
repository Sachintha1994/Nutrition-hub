import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, Palette } from '@/constants/theme';

export type TextVariant = keyof typeof variants;

export interface TxtProps extends TextProps {
  variant?: TextVariant;
  color?: string;
}

/** All text in the app. The variant sets the size and weight. */
export function Txt({ variant = 'body', color = Palette.ink, style, ...rest }: TxtProps) {
  return <Text style={[variants[variant], { color }, style]} {...rest} />;
}

const variants = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.4 },
  heading: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27 },
  figure: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 29 },
  strong: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 19 },
});
