import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BottomSheet } from '@/components/food/bottom-sheet';
import { MealPicker, Totals } from '@/components/food/sheet-parts';
import { Button, Field, formatNumber, IconButton } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import type { FoodItem } from '@/constants/foods';
import { Palette, Radius } from '@/constants/theme';
import type { CustomFood } from '@/hooks/useAppState';
import { mealTypeAt, type MealType } from '@/lib/dailyLog';
import { parseAmount, scaleNutrition, type Nutrition, type UsdaFood } from '@/lib/foodSearch';

export type Selection =
  | { kind: 'usda'; food: UsdaFood }
  | { kind: 'custom'; food: CustomFood }
  | { kind: 'meal'; food: FoodItem };

export interface LoggedFood extends Nutrition {
  name: string;
  category: string;
  portion: number;
  mealType: MealType;
}

interface FoodSheetProps {
  selection: Selection;
  /** The meal the person came to add to; the time of day decides when there is none. */
  initialMealType?: MealType | null;
  onLog: (food: LoggedFood) => void;
  onClose: () => void;
}

export function FoodSheet({ selection, initialMealType, onLog, onClose }: FoodSheetProps) {
  const [mealType, setMealType] = useState<MealType>(() => initialMealType ?? mealTypeAt(new Date().getHours()));
  // Grams for a USDA food, servings for a saved food.
  const [amount, setAmount] = useState(() =>
    selection.kind === 'usda' ? String(selection.food.servings[0]?.grams ?? 100) : '1'
  );
  const [parts, setParts] = useState(() =>
    selection.kind === 'meal' ? selection.food.components.map((part) => ({ ...part, portion: 1 })) : []
  );

  const value = parseAmount(amount);
  const factor = selection.kind === 'usda' ? value / 100 : selection.kind === 'custom' ? value : 1;
  const total: Nutrition =
    selection.kind === 'meal'
      ? parts.reduce<Nutrition>(
          (sum, part) => {
            const scaled = scaleNutrition(part, part.portion);
            return {
              calories: sum.calories + scaled.calories,
              protein: sum.protein + scaled.protein,
              carbs: sum.carbs + scaled.carbs,
              fats: sum.fats + scaled.fats,
            };
          },
          { calories: 0, protein: 0, carbs: 0, fats: 0 }
        )
      : scaleNutrition(selection.food, factor);

  const canLog = selection.kind === 'meal' ? parts.length > 0 : value > 0;
  const category =
    selection.kind === 'usda' ? selection.food.group : selection.kind === 'custom' ? 'My food' : selection.food.category;

  const changePortion = (index: number, delta: number) =>
    setParts((current) =>
      current.map((part, i) =>
        i === index ? { ...part, portion: Math.max(0.1, Number((part.portion + delta).toFixed(1))) } : part
      )
    );

  const log = () => {
    if (!canLog) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onLog({ ...total, name: selection.food.name, category, portion: factor, mealType });
  };

  const servings =
    selection.kind === 'usda' ? [...selection.food.servings, { label: '100 g', grams: 100 }] : [];

  return (
    <BottomSheet title={selection.food.name} note={category} onClose={onClose}>
      <Totals total={total} />

      {selection.kind === 'meal' ? (
        <View>
          <Txt variant="strong">What is in it</Txt>
          <Txt variant="small" color={Palette.inkMuted}>
            Typical values. Adjust the portions to match your plate.
          </Txt>
          {parts.map((part, index) => (
            <View key={part.label} style={styles.part}>
              <View style={{ flex: 1 }}>
                <Txt>{part.label}</Txt>
                <Txt variant="small" color={Palette.inkMuted}>
                  {Math.round(part.calories * part.portion)} kcal
                </Txt>
              </View>
              <IconButton icon="remove" label={`Less ${part.label}`} onPress={() => changePortion(index, -0.1)} />
              <Txt variant="strong" style={styles.portion}>
                {part.portion.toFixed(1)}x
              </Txt>
              <IconButton icon="add" label={`More ${part.label}`} onPress={() => changePortion(index, 0.1)} />
              <IconButton
                icon="trash-outline"
                color={Palette.inkMuted}
                background="transparent"
                label={`Remove ${part.label}`}
                onPress={() => setParts((current) => current.filter((_, i) => i !== index))}
              />
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <Field
            id="food-amount"
            label={selection.kind === 'usda' ? 'Amount' : 'Number of servings'}
            unit={selection.kind === 'usda' ? 'g' : undefined}
            keyboardType="decimal-pad"
            selectTextOnFocus
            value={amount}
            error={canLog ? undefined : 'Enter an amount above 0.'}
            onChangeText={setAmount}
          />
          {servings.length > 0 && (
            <View style={styles.servings}>
              {servings.map(({ label, grams }) => {
                const active = value === grams;
                return (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.serving, active && styles.chosen]}
                    onPress={() => setAmount(String(grams))}>
                    <Txt variant="small" color={active ? '#FFFFFF' : Palette.ink}>
                      {label === '100 g' ? label : `${label} (${grams} g)`}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      )}

      <MealPicker value={mealType} onChange={setMealType} />

      <Button
        id="confirm-log-meal"
        label={`Add ${formatNumber(total.calories)} kcal`}
        disabled={!canLog}
        onPress={log}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  part: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Palette.line,
  },
  portion: { minWidth: 38, textAlign: 'center' },
  servings: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  serving: {
    justifyContent: 'center',
    minHeight: 42,
    backgroundColor: Palette.mist,
    borderRadius: Radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  chosen: { backgroundColor: Palette.band },
});
