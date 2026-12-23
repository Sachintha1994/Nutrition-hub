import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import { dayName, WeightSheet } from '@/components/weight/weight-sheet';
import { Palette, Radius } from '@/constants/theme';
import { useAppState } from '@/hooks/useAppState';
import { formatKg } from '@/lib/weight';

/** The newest weight on Today. The card opens the chart, and + logs a weight. */
export function WeightCard() {
  const { state } = useAppState();
  const router = useRouter();
  const [logging, setLogging] = useState(false);
  const todayKey = state.calendar[state.calendar.length - 1].key;
  const last = state.weights[state.weights.length - 1];
  // A weight typed before the log existed has no date.
  const { weight } = state.userProfile;

  return (
    <View style={styles.card}>
      <Pressable
        nativeID="open-weight"
        accessibilityRole="button"
        accessibilityLabel={`Weight, ${weight ? formatKg(weight) : 'not logged'}. Open the chart`}
        style={({ pressed }) => [{ flex: 1 }, pressed && { opacity: 0.7 }]}
        onPress={() => router.push({ pathname: '/history', params: { show: 'weight' } })}>
        <Txt variant="strong">Weight</Txt>
        {weight ? <Txt variant="figure">{formatKg(weight)}</Txt> : null}
        <Txt variant="small" color={Palette.inkMuted}>
          {last ? dayName(last.key, todayKey) : 'Log it to see your progress'}
        </Txt>
      </Pressable>
      <IconButton
        id="log-weight"
        icon="add"
        label="Log weight"
        color="#FFFFFF"
        background={Palette.band}
        onPress={() => setLogging(true)}
      />
      {logging && <WeightSheet date={todayKey} onClose={() => setLogging(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: Radius.lg,
    backgroundColor: Palette.mist,
  },
});
