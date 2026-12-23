import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/food/bottom-sheet';
import { formStyles } from '@/components/food/styles';
import { GradientButton } from '@/components/ui/kit';
import type { FoodItem } from '@/constants/foods';
import { MacroColors, MealTypeStyle, Palette, Radius } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';
import type { CustomFood } from '@/hooks/useAppState';
import type { MealType } from '@/lib/dailyLog';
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
  onLog: (food: LoggedFood) => void;
  onClose: () => void;
}

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

const mealTypeNow = (): MealType => {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
};

export function FoodSheet({ selection, onLog, onClose }: FoodSheetProps) {
  const { fs } = useResponsive();
  const [mealType, setMealType] = useState<MealType>(mealTypeNow);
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
    <BottomSheet onClose={onClose}>
      <View style={[formStyles.row, { alignItems: 'flex-start' }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.category}>{category}</Text>
          <Text style={[formStyles.title, { fontSize: fs(20) }]}>{selection.food.name}</Text>
        </View>
        <Pressable style={formStyles.closeButton} hitSlop={8} onPress={onClose} accessibilityLabel="Close">
          <Ionicons name="close" size={20} color={Palette.text} />
        </Pressable>
      </View>

      <View style={formStyles.row}>
        <Total label="Calories" value={`${Math.round(total.calories)}`} color={MacroColors.calories} />
        <Total label="Protein" value={`${Math.round(total.protein)}g`} color={MacroColors.protein} />
        <Total label="Carbs" value={`${Math.round(total.carbs)}g`} color={MacroColors.carbs} />
        <Total label="Fats" value={`${Math.round(total.fats)}g`} color={MacroColors.fats} />
      </View>

      {selection.kind === 'meal' ? (
        <View style={{ gap: 8 }}>
          <Text style={formStyles.sectionTitle}>What is in it</Text>
          <Text style={formStyles.hint}>Typical values. Adjust the portions to match your plate.</Text>
          {parts.map((part, index) => (
            <View key={part.label} style={styles.part}>
              <View style={{ flex: 1 }}>
                <Text style={styles.partName}>{part.label}</Text>
                <Text style={formStyles.hint}>{Math.round(part.calories * part.portion)} kcal</Text>
              </View>
              <PartButton icon="remove" label={`Less ${part.label}`} onPress={() => changePortion(index, -0.1)} />
              <Text style={styles.portion}>{part.portion.toFixed(1)}x</Text>
              <PartButton icon="add" label={`More ${part.label}`} onPress={() => changePortion(index, 0.1)} />
              <PartButton
                icon="trash-outline"
                color={Palette.red}
                label={`Remove ${part.label}`}
                onPress={() => setParts((current) => current.filter((_, i) => i !== index))}
              />
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Text style={formStyles.sectionTitle}>
            {selection.kind === 'usda' ? 'Amount in grams' : 'Number of servings'}
          </Text>
          <TextInput
            nativeID="food-amount"
            style={formStyles.input}
            keyboardType="decimal-pad"
            selectTextOnFocus
            accessibilityLabel={selection.kind === 'usda' ? 'Amount in grams' : 'Number of servings'}
            value={amount}
            onChangeText={setAmount}
          />
          {!canLog && <Text style={formStyles.error}>Enter an amount above 0.</Text>}
          <View style={styles.servings}>
            {servings.map(({ label, grams }) => {
              const active = value === grams;
              return (
                <Pressable
                  key={label}
                  style={[styles.serving, active && styles.servingActive]}
                  onPress={() => setAmount(String(grams))}>
                  <Text style={[styles.servingText, active && { color: Palette.cyan }]}>
                    {label === '100 g' ? label : `${label} (${grams} g)`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <View style={{ gap: 8 }}>
        <Text style={formStyles.sectionTitle}>Meal</Text>
        <View style={formStyles.row}>
          {MEAL_TYPES.map((type) => {
            const meta = MealTypeStyle[type];
            const active = mealType === type;
            return (
              <Pressable
                key={type}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.meal, active && { backgroundColor: meta.color, borderColor: meta.color }]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setMealType(type);
                }}>
                <Ionicons name={meta.icon} size={16} color={active ? '#04121A' : Palette.textSecondary} />
                <Text style={[styles.mealText, { color: active ? '#04121A' : Palette.text }]} numberOfLines={1}>
                  {meta.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <GradientButton
        id="confirm-log-meal"
        label={`Log ${Math.round(total.calories)} kcal`}
        icon="checkmark-done"
        size="lg"
        onPress={log}
        style={!canLog && { opacity: 0.4 }}
      />
    </BottomSheet>
  );
}

function Total({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.total}>
      <Text style={[styles.totalValue, { color }]}>{value}</Text>
      <Text style={styles.totalLabel}>{label}</Text>
    </View>
  );
}

function PartButton({
  icon,
  label,
  color = Palette.text,
  onPress,
}: {
  icon: 'add' | 'remove' | 'trash-outline';
  label: string;
  color?: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.partButton} hitSlop={6} accessibilityLabel={label} onPress={onPress}>
      <Ionicons name={icon} size={16} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  category: {
    color: Palette.cyan,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 2,
  },
  total: {
    flex: 1,
    backgroundColor: Palette.card,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '900',
  },
  totalLabel: {
    color: Palette.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  part: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.bgElevated,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
  },
  partName: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  partButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  portion: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '800',
    minWidth: 30,
    textAlign: 'center',
  },
  servings: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  serving: {
    backgroundColor: Palette.card,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  servingActive: {
    borderColor: Palette.cyan,
  },
  servingText: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  meal: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.card,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 10,
  },
  mealText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
