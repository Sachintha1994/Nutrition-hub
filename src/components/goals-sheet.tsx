import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { View } from 'react-native';

import { DietPicker } from '@/components/diet-picker';
import { BottomSheet } from '@/components/food/bottom-sheet';
import { Button, Field } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import { useAppState } from '@/hooks/useAppState';
import { fieldHint, macrosFor, parseField, type DietType, type NumberField } from '@/lib/profile';

const MACROS = [
  { key: 'goalProtein', label: 'Protein' },
  { key: 'goalCarbs', label: 'Carbs' },
  { key: 'goalFats', label: 'Fats' },
] as const;

const WEIGHTS = [
  { key: 'weight', label: 'Weight now, optional' },
  { key: 'targetWeight', label: 'Target, optional' },
] as const;

/** Edits the name, calorie goal, diet, macros and weights. Nothing is saved until Save. */
export function GoalsSheet({ onClose }: { onClose: () => void }) {
  const { state, updateProfile } = useAppState();
  const profile = state.userProfile;
  const [name, setName] = useState(profile.name);
  const [diet, setDiet] = useState<DietType>(profile.dietType);
  const [values, setValues] = useState<Record<NumberField, string>>({
    goalCalories: String(profile.goalCalories),
    goalProtein: String(profile.goalProtein),
    goalCarbs: String(profile.goalCarbs),
    goalFats: String(profile.goalFats),
    weight: String(profile.weight ?? ''),
    targetWeight: String(profile.targetWeight ?? ''),
  });

  const fields = Object.keys(values) as NumberField[];
  const errorFor = (field: NumberField) =>
    parseField(field, values[field]) === undefined ? fieldHint(field) : undefined;
  const invalid = fields.some((field) => errorFor(field));

  const setValue = (field: NumberField, text: string) => setValues((current) => ({ ...current, [field]: text }));

  /** A new calorie goal or diet shares the calories out again. */
  const shareOut = (caloriesText: string, nextDiet: DietType) => {
    const calories = parseField('goalCalories', caloriesText);
    const macros = calories ? macrosFor(calories, nextDiet) : null;
    setValues((current) => ({
      ...current,
      goalCalories: caloriesText,
      ...(macros && {
        goalProtein: String(macros.goalProtein),
        goalCarbs: String(macros.goalCarbs),
        goalFats: String(macros.goalFats),
      }),
    }));
  };

  const save = () => {
    if (invalid) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateProfile({
      name: name.trim(),
      dietType: diet,
      ...Object.fromEntries(fields.map((field) => [field, parseField(field, values[field])])),
    });
    onClose();
  };

  return (
    <BottomSheet title="Your goals" note="Protein, carbs and fats follow your calories and diet." onClose={onClose}>
      <Field
        id="field-goalCalories"
        label="Calories a day"
        unit="kcal"
        keyboardType="number-pad"
        value={values.goalCalories}
        error={errorFor('goalCalories')}
        onChangeText={(text) => shareOut(text, diet)}
      />
      <View style={{ gap: 8 }}>
        <Txt variant="strong">Diet</Txt>
        <DietPicker
          value={diet}
          onChange={(next) => {
            Haptics.selectionAsync();
            setDiet(next);
            shareOut(values.goalCalories, next);
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {MACROS.map(({ key, label }) => (
          <View key={key} style={{ flex: 1 }}>
            <Field
              id={`field-${key}`}
              label={label}
              unit="g"
              keyboardType="number-pad"
              value={values[key]}
              error={errorFor(key)}
              onChangeText={(text) => setValue(key, text)}
            />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {WEIGHTS.map(({ key, label }) => (
          <View key={key} style={{ flex: 1 }}>
            <Field
              id={`field-${key}`}
              label={label}
              unit="kg"
              keyboardType="decimal-pad"
              value={values[key]}
              error={errorFor(key)}
              onChangeText={(text) => setValue(key, text)}
            />
          </View>
        ))}
      </View>
      <Field
        id="field-name"
        label="Name, optional"
        autoComplete="name"
        maxLength={40}
        value={name}
        onChangeText={setName}
      />
      <Button id="save-goals" label="Save goals" disabled={invalid} onPress={save} />
    </BottomSheet>
  );
}
