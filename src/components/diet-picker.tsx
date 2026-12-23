import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { GradientView } from '@/components/ui/kit';
import { Gradients, Palette, Radius } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';
import type { DietType } from '@/lib/profile';

export const DIETS: {
  label: string;
  value: DietType;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}[] = [
  { label: 'Balanced', value: 'balanced', icon: 'scale-outline' },
  { label: 'High Protein', value: 'highprotein', icon: 'barbell-outline' },
  { label: 'Keto', value: 'keto', icon: 'flame-outline' },
  { label: 'Vegan', value: 'vegan', icon: 'leaf-outline' },
];

export function DietPicker({ value, onChange }: { value: DietType; onChange: (diet: DietType) => void }) {
  const { fs, isTablet } = useResponsive();
  return (
    <View style={styles.grid}>
      {DIETS.map((diet) => {
        const active = value === diet.value;
        const color = active ? '#04121A' : Palette.text;
        const inner = (
          <View style={styles.inner}>
            <Ionicons name={diet.icon} size={18} color={active ? color : Palette.textSecondary} />
            <Text style={[styles.label, { fontSize: fs(13), color }]}>{diet.label}</Text>
          </View>
        );
        return (
          <Pressable
            key={diet.value}
            nativeID={`diet-${diet.value}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{ flexGrow: 1, flexBasis: isTablet ? '20%' : '40%' }}
            onPress={() => onChange(diet.value)}>
            {active ? (
              <GradientView colors={Gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.pill}>
                {inner}
              </GradientView>
            ) : (
              <View style={[styles.pill, styles.pillIdle]}>{inner}</View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  pill: { borderRadius: Radius.md },
  pillIdle: { backgroundColor: Palette.card, borderWidth: 1, borderColor: Palette.border },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13 },
  label: { fontWeight: '800' },
});
