import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BottomSheet } from '@/components/food/bottom-sheet';
import { Button, Field, formatNumber } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { Palette, Radius } from '@/constants/theme';
import { useAppState } from '@/hooks/useAppState';
import { amountHint, GLASS_ML, parseAmount, SIP_ML, sipsToMl } from '@/lib/amounts';
import { dayKey } from '@/lib/dailyLog';

export interface AmountSheetProps {
  kind: 'water' | 'cardio';
  /** Takes the amount away from today instead of adding it. */
  remove: boolean;
  onClose: () => void;
}

const SHEETS = {
  water: {
    field: 'sips',
    label: 'Sips',
    unit: 'sips',
    look: 'water',
    quick: [3, 5, 10, 15, 20],
    addTitle: 'Add water',
    removeTitle: 'Take away water',
    note: `Count your sips. One is about ${SIP_ML} ml for an average adult.`,
  },
  cardio: {
    field: 'cardio',
    label: 'Calories burned',
    unit: 'kcal',
    look: 'spice',
    quick: [50, 100, 200, 300],
    addTitle: 'Add cardio',
    removeTitle: 'Take away cardio',
    note: 'Type the calories your watch or machine shows.',
  },
} as const;

/** Adds water by sips, or the cardio calories the person types. Also takes them away. */
export function AmountSheet({ kind, remove, onClose }: AmountSheetProps) {
  const { state, changeWater, changeCardio } = useAppState();
  const toast = useToast();
  const [text, setText] = useState('');

  const isWater = kind === 'water';
  const { field, label, unit, look, quick, addTitle, removeTitle, note } = SHEETS[kind];
  const resultUnit = isWater ? 'ml' : 'kcal';
  const logged = isWater ? state.waterLogged : state.activeBurn;
  const typed = parseAmount(field, text);
  const amountOf = (value: number) => {
    const amount = isWater ? sipsToMl(value) : value;
    // No more than there is, so Undo gives back exactly what was taken.
    return remove ? Math.min(amount, logged) : amount;
  };
  const amount = typed ? amountOf(typed) : 0;
  const verb = remove ? 'Take away' : 'Add';

  const save = (value: number) => {
    if (value <= 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const date = dayKey(new Date());
    const change = isWater ? changeWater : changeCardio;
    const signed = remove ? -value : value;
    change(signed, date);
    onClose();
    toast({
      text: `${remove ? 'Took away' : 'Added'} ${formatNumber(value)} ${resultUnit} of ${kind}`,
      onUndo: () => change(-signed, date),
    });
  };

  return (
    <BottomSheet
      title={remove ? removeTitle : addTitle}
      note={remove ? `Today has ${formatNumber(logged)} ${resultUnit}.` : note}
      onClose={onClose}>
      <Field
        id={`field-${field}`}
        label={label}
        unit={unit}
        keyboardType="number-pad"
        autoFocus
        value={text}
        error={typed === undefined ? amountHint(field) : undefined}
        onChangeText={setText}
        onSubmitEditing={() => save(amount)}
      />
      <View style={styles.quick}>
        {quick.map((value) => {
          const selected = typed === value;
          return (
            <Pressable
              key={value}
              nativeID={`quick-${value}`}
              accessibilityRole="button"
              accessibilityLabel={`${value} ${unit}`}
              accessibilityState={{ selected }}
              style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && { opacity: 0.6 }]}
              onPress={() => {
                Haptics.selectionAsync();
                setText(String(value));
              }}>
              <Txt variant="strong" color={selected ? '#FFFFFF' : Palette.band}>
                {value}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Button
        id={`save-${kind}`}
        look={look}
        label={amount > 0 ? `${verb} ${formatNumber(amount)} ${resultUnit}` : verb}
        disabled={amount <= 0}
        onPress={() => save(amount)}
      />
      {isWater && !remove && (
        <Button id="add-glass" look="soft" label={`Add a full glass, ${GLASS_ML} ml`} onPress={() => save(GLASS_ML)} />
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexGrow: 1,
    minWidth: 54,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    backgroundColor: Palette.mist,
  },
  selected: { backgroundColor: Palette.band },
});
