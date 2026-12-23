import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Section } from '@/components/ui/kit';
import { Segments } from '@/components/ui/segments';
import { Txt } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { WeightChart } from '@/components/weight/weight-chart';
import { dayName, WeightSheet } from '@/components/weight/weight-sheet';
import { Palette } from '@/constants/theme';
import { useAppState } from '@/hooks/useAppState';
import { formatKg, inRange, type WeightEntry, type WeightRange } from '@/lib/weight';

const RANGES: { value: WeightRange; label: string }[] = [
  { value: 'month', label: '30 days' },
  { value: 'quarter', label: '90 days' },
  { value: 'all', label: 'All' },
];
const SHORT_LIST = 7;

/** The chart and its figures, for the green band. */
export function WeightBand() {
  const { state } = useAppState();
  const [range, setRange] = useState<WeightRange>('month');
  const { weights, calendar, userProfile } = state;
  const { weight, targetWeight } = userProfile;
  const todayKey = calendar[calendar.length - 1].key;

  if (weights.length === 0) {
    return <Txt color={Palette.onBandMuted}>Log your weight and your progress line starts here.</Txt>;
  }

  const shown = inRange(weights, range, todayKey);
  const change = shown.length > 1 ? shown[shown.length - 1].kg - shown[0].kg : null;
  return (
    <>
      <Segments id="weight-range" label="Time shown" options={RANGES} value={range} onChange={setRange} />
      {shown.length > 0 ? (
        <WeightChart entries={shown} target={targetWeight} todayKey={todayKey} />
      ) : (
        <Txt color={Palette.onBandMuted}>No weight logged in this time.</Txt>
      )}
      {weights.length === 1 && (
        <Txt color={Palette.onBandMuted}>Log again on another day to see the line.</Txt>
      )}
      <View style={styles.figures}>
        <Figure label="Change" value={change === null ? '–' : signed(change)} />
        <Figure label="Target" value={targetWeight ? formatKg(targetWeight) : 'Not set'} />
        <Figure label="To go" value={weight && targetWeight ? formatKg(Math.abs(weight - targetWeight)) : '–'} />
      </View>
    </>
  );
}

/** With a real minus sign. Never "-0.0". */
function signed(kg: number) {
  const text = formatKg(Math.abs(kg));
  if (Math.abs(kg) < 0.05) return text;
  return kg > 0 ? `+${text}` : `−${text}`;
}

/** The log button and every entry, newest first. */
export function WeightLog() {
  const { state, logWeight, deleteWeight } = useAppState();
  const toast = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const { weights, calendar } = state;
  const todayKey = calendar[calendar.length - 1].key;
  const newest = [...weights].reverse();

  const remove = ({ key, kg }: WeightEntry) => {
    deleteWeight(key);
    toast({ text: `Deleted ${formatKg(kg)}`, onUndo: () => logWeight(key, kg) });
  };

  return (
    <>
      <Button id="history-log-weight" label="Log weight" icon="add" onPress={() => setEditing(todayKey)} />
      {newest.length > 0 && (
        <Section title="Logged weights" note="Tap one to change it.">
          <View>
            {newest.slice(0, showAll ? undefined : SHORT_LIST).map((entry) => (
              <View key={entry.key} style={styles.row}>
                <Pressable
                  nativeID={`edit-weight-${entry.key}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${dayName(entry.key, todayKey)}, ${formatKg(entry.kg)}. Change`}
                  style={({ pressed }) => [styles.entry, pressed && { opacity: 0.7 }]}
                  onPress={() => setEditing(entry.key)}>
                  <Txt>{dayName(entry.key, todayKey)}</Txt>
                  <Txt variant="strong">{formatKg(entry.kg)}</Txt>
                </Pressable>
                <Pressable
                  nativeID={`delete-weight-${entry.key}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${dayName(entry.key, todayKey)}, ${formatKg(entry.kg)}`}
                  hitSlop={13}
                  onPress={() => remove(entry)}>
                  <Ionicons name="trash-outline" size={19} color={Palette.inkMuted} />
                </Pressable>
              </View>
            ))}
          </View>
          {newest.length > SHORT_LIST && !showAll && (
            <Button id="all-weights" label={`Show all ${newest.length}`} look="soft" onPress={() => setShowAll(true)} />
          )}
        </Section>
      )}
      {editing && <WeightSheet date={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt variant="small" color={Palette.onBandMuted}>
        {label}
      </Txt>
      <Txt variant="heading" color={Palette.onBand}>
        {value}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  figures: { flexDirection: 'row', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderBottomColor: Palette.line },
  entry: { flex: 1, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
});
