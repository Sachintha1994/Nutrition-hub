import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BottomSheet } from '@/components/food/bottom-sheet';
import { Button, Field, IconButton } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import { useAppState } from '@/hooks/useAppState';
import { dateFromKey } from '@/lib/dailyLog';
import { fieldHint, parseField } from '@/lib/profile';
import { shiftKey } from '@/lib/weight';

export const shortDate = (key: string) =>
  dateFromKey(key).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** Today, Yesterday, or the date. The year shows only when it is not this year. */
export function dayName(key: string, todayKey: string) {
  if (key === todayKey) return 'Today';
  if (key === shiftKey(todayKey, -1)) return 'Yesterday';
  return dateFromKey(key).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(key.slice(0, 4) !== todayKey.slice(0, 4) && { year: 'numeric' }),
  });
}

/** Logs the weight for one day. A day that already has a weight opens with it. */
export function WeightSheet({ date, onClose }: { date: string; onClose: () => void }) {
  const { state, logWeight } = useAppState();
  const todayKey = state.calendar[state.calendar.length - 1].key;
  const savedOn = (key: string) => String(state.weights.find((entry) => entry.key === key)?.kg ?? '');
  const [day, setDay] = useState(date);
  const [text, setText] = useState(() => savedOn(date));

  const kg = parseField('weight', text);
  const { weight } = state.userProfile;

  const move = (days: number) => {
    const next = shiftKey(day, days);
    setDay(next);
    setText(savedOn(next));
  };

  const save = () => {
    if (!kg) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    logWeight(day, kg);
    onClose();
  };

  return (
    <BottomSheet title="Log weight" note="One weight a day. A new one replaces it." onClose={onClose}>
      <View style={styles.day}>
        <IconButton id="weight-day-before" icon="chevron-back" label="Day before" onPress={() => move(-1)} />
        <Txt variant="strong" accessibilityLiveRegion="polite">
          {dayName(day, todayKey)}
        </Txt>
        {day < todayKey ? (
          <IconButton id="weight-day-after" icon="chevron-forward" label="Day after" onPress={() => move(1)} />
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>
      <Field
        id="field-log-weight"
        label="Weight"
        unit="kg"
        keyboardType="decimal-pad"
        autoFocus
        placeholder={weight ? `Last: ${weight}` : undefined}
        value={text}
        error={kg === undefined ? fieldHint('weight') : undefined}
        onChangeText={setText}
        onSubmitEditing={save}
      />
      <Button id="save-weight" label="Save weight" disabled={!kg} onPress={save} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  day: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
