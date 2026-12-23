import { StyleSheet } from 'react-native';

import { Palette, Radius } from '@/constants/theme';

/** Styles shared by the food sheet and the custom food form. */
export const formStyles = StyleSheet.create({
  title: {
    color: Palette.text,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  sectionTitle: {
    color: Palette.text,
    fontSize: 14,
    fontWeight: '800',
  },
  hint: {
    color: Palette.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  error: {
    color: Palette.red,
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    backgroundColor: Palette.card,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    color: Palette.text,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
