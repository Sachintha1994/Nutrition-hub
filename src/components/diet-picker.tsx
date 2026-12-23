import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui/text';
import { Palette, Radius } from '@/constants/theme';
import type { DietType } from '@/lib/profile';

export const DIETS: { label: string; value: DietType }[] = [
  { label: 'Balanced', value: 'balanced' },
  { label: 'High protein', value: 'highprotein' },
  { label: 'Keto', value: 'keto' },
  { label: 'Vegan', value: 'vegan' },
];

export function DietPicker({ value, onChange }: { value: DietType; onChange: (diet: DietType) => void }) {
  return (
    <View style={styles.grid}>
      {DIETS.map((diet) => {
        const active = value === diet.value;
        return (
          <Pressable
            key={diet.value}
            nativeID={`diet-${diet.value}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.option, active && styles.active]}
            onPress={() => onChange(diet.value)}>
            <Txt variant="strong" color={active ? '#FFFFFF' : Palette.ink}>
              {diet.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    flexGrow: 1,
    flexBasis: '40%',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: Palette.mist,
    paddingHorizontal: 12,
  },
  active: { backgroundColor: Palette.band },
});
