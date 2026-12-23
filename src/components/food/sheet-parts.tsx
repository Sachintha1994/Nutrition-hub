import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FoodArt } from '@/components/ui/food-art';
import { formatNumber } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import { MacroColors, MealTypeStyle, Palette, Radius } from '@/constants/theme';
import type { MealType } from '@/lib/dailyLog';
import type { Nutrition } from '@/lib/foodSearch';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

/** The calories and macros of what is about to be logged. */
export function Totals({ total }: { total: Nutrition }) {
  // Where the calories come from: 4 kcal in a gram of protein or carbs, 9 in a gram of fat.
  const energy = [
    { key: 'protein', kcal: total.protein * 4, color: MacroColors.protein },
    { key: 'carbs', kcal: total.carbs * 4, color: MacroColors.carbs },
    { key: 'fats', kcal: total.fats * 9, color: MacroColors.fats },
  ];
  return (
    <View style={styles.totals}>
      <Txt variant="title">{formatNumber(total.calories)} kcal</Txt>
      <View style={styles.split}>
        {energy.map(({ key, kcal, color }) =>
          kcal > 0 ? <View key={key} style={{ flex: kcal, backgroundColor: color }} /> : null
        )}
      </View>
      <View style={{ flexDirection: 'row' }}>
        <Total label="Protein" grams={total.protein} color={MacroColors.protein} />
        <Total label="Carbs" grams={total.carbs} color={MacroColors.carbs} />
        <Total label="Fats" grams={total.fats} color={MacroColors.fats} />
      </View>
    </View>
  );
}

function Total({ label, grams, color }: { label: string; grams: number; color: string }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={[styles.swatch, { backgroundColor: color }]} />
        <Txt variant="strong">{Math.round(grams)} g</Txt>
      </View>
      <Txt variant="small" color={Palette.inkMuted}>
        {label}
      </Txt>
    </View>
  );
}

export function MealPicker({ value, onChange }: { value: MealType; onChange: (type: MealType) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt variant="strong">Add to</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {MEAL_TYPES.map((type) => {
          const meta = MealTypeStyle[type];
          const active = value === type;
          return (
            <Pressable
              key={type}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.meal, active && styles.chosen]}
              onPress={() => {
                Haptics.selectionAsync();
                onChange(type);
              }}>
              <FoodArt name={meta.art} size={40} />
              <Txt
                variant="small"
                color={active ? '#FFFFFF' : Palette.ink}
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.2}>
                {meta.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  totals: { gap: 10, padding: 16, borderRadius: Radius.md, backgroundColor: Palette.mist },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  split: { flexDirection: 'row', gap: 3, height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: Palette.line },
  meal: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    backgroundColor: Palette.mist,
    borderRadius: Radius.sm,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  chosen: { backgroundColor: Palette.band },
});
