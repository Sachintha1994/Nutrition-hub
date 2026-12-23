import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BandColumn, Bar, formatNumber, Screen, Section } from '@/components/ui/kit';
import { Fill } from '@/components/ui/motion';
import { Segments } from '@/components/ui/segments';
import { Txt } from '@/components/ui/text';
import { WeightBand, WeightLog } from '@/components/weight/weight-history';
import { Palette, Radius } from '@/constants/theme';
import { useAppState } from '@/hooks/useAppState';
import type { CalendarDay } from '@/lib/dailyLog';

const MILESTONES = [7, 14, 30, 60, 100, 200, 365, 500, 1000];
const CHART_HEIGHT = 150;
const VIEWS: { value: 'calories' | 'weight'; label: string }[] = [
  { value: 'calories', label: 'Calories' },
  { value: 'weight', label: 'Weight' },
];

const dayStatus = (day: CalendarDay) =>
  day.isCompleted
    ? `On track, ${formatNumber(day.calories)} kcal`
    : day.hasMeals
      ? `Below goal, ${formatNumber(day.calories)} kcal`
      : 'No meals logged';

const weekday = (day: CalendarDay, style: 'short' | 'narrow') =>
  day.date.toLocaleDateString('en-US', { weekday: style });

const longDate = (day: CalendarDay) =>
  day.date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export default function HistoryScreen() {
  const { state } = useAppState();
  const router = useRouter();
  // In the address, so Today can open either view.
  const showWeight = useLocalSearchParams<{ show?: string }>().show === 'weight';
  const { calendar, streak, trackedDays, userProfile } = state;
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  // Today is selected until another day is tapped.
  const selected = calendar.find((day) => day.key === selectedKey) ?? calendar[calendar.length - 1];
  const week = calendar.slice(-7);
  // Average over the days with meals, so days before the first use don't pull it down.
  const loggedDays = week.filter((day) => day.hasMeals).length;
  const average = week.reduce((sum, day) => sum + day.calories, 0) / Math.max(1, loggedDays);
  const highest = Math.max(...week.map((day) => day.calories));
  const onTrack = calendar.filter((day) => day.isCompleted).length;
  const milestone = MILESTONES.find((days) => days > streak) ?? streak;

  const calorieHistory = (
    <>
      <View style={styles.streak}>
        <View style={styles.streakTop}>
          <Txt variant="heading">{streak > 0 ? `${streak}-day streak` : 'No streak yet'}</Txt>
          <Txt variant="strong">Next: {milestone} days</Txt>
        </View>
        <Bar progress={streak / Math.max(1, milestone)} color={Palette.turmeric} track="#FFFFFF" />
        {streak === 0 && <Txt>Log a meal today to start one.</Txt>}
      </View>

      <Section
        title="Last 5 weeks"
        note={`On track ${onTrack} of ${trackedDays} ${trackedDays === 1 ? 'day' : 'days'}`}>
        <View style={styles.calendar}>
          {calendar.slice(0, 7).map((day) => (
            <Txt key={day.key} variant="small" color={Palette.inkMuted} style={styles.weekday}>
              {weekday(day, 'narrow')}
            </Txt>
          ))}
          {calendar.map((day) => (
            <Pressable
              key={day.key}
              accessibilityRole="button"
              accessibilityState={{ selected: day.key === selected.key }}
              accessibilityLabel={`${longDate(day)}, ${dayStatus(day)}`}
              style={styles.dayCell}
              onPress={() => setSelectedKey(day.key)}>
              <View
                style={[
                  styles.day,
                  day.hasMeals ? { backgroundColor: Palette.belowGoal } : styles.empty,
                  day.isCompleted && { backgroundColor: Palette.onTrack },
                  day.key === selected.key && styles.daySelected,
                ]}>
                <Txt variant="small" maxFontSizeMultiplier={1.2} color={day.isCompleted ? '#FFFFFF' : Palette.ink}>
                  {day.date.getDate()}
                </Txt>
              </View>
            </Pressable>
          ))}
        </View>
        <View style={styles.selected} accessibilityLiveRegion="polite">
          <Txt variant="strong">{longDate(selected)}</Txt>
          <Txt>{dayStatus(selected)}</Txt>
        </View>
        <View style={styles.legend}>
          <Legend color={Palette.onTrack} label="On track" />
          <Legend color={Palette.belowGoal} label="Below goal" />
          <Legend label="No meals" />
        </View>
      </Section>
    </>
  );

  return (
    <Screen
      title="History"
      band={
        <BandColumn style={{ gap: 16 }}>
          <Segments
            id="history-view"
            label="What to show"
            options={VIEWS}
            value={showWeight ? 'weight' : 'calories'}
            onChange={(show) => router.setParams({ show })}
          />
          {showWeight ? (
            <WeightBand />
          ) : (
            <>
              <Txt color={Palette.onBandMuted}>Calories in the last 7 days</Txt>
              <WeekChart week={week} goal={userProfile.goalCalories} />
              <View style={styles.figures}>
                <Figure label="Daily average" value={average} />
                <Figure label="Highest day" value={highest} />
                <Figure label="Goal line" value={userProfile.goalCalories} />
              </View>
            </>
          )}
        </BandColumn>
      }>
      {showWeight ? <WeightLog /> : calorieHistory}
    </Screen>
  );
}

/** Seven bars against the goal line. Turmeric means the day was on track. */
function WeekChart({ week, goal }: { week: CalendarDay[]; goal: number }) {
  const max = Math.max(goal * 1.15, ...week.map((day) => day.calories));
  return (
    <View>
      <View style={{ height: CHART_HEIGHT }}>
        <View style={[styles.goalLine, { bottom: (goal / max) * CHART_HEIGHT }]} />

        <View style={styles.bars}>
          {week.map((day) => (
            <View key={day.key} accessible accessibilityLabel={`${longDate(day)}, ${dayStatus(day)}`} style={styles.barCell}>
              <Fill
                axis="height"
                progress={day.calories / max}
                style={{
                  width: '100%',
                  maxWidth: 44,
                  minHeight: 4,
                  borderTopLeftRadius: 8,
                  borderTopRightRadius: 8,
                  backgroundColor: day.isCompleted ? Palette.turmeric : day.hasMeals ? Palette.leafLight : '#2A6650',
                }}
              />
            </View>
          ))}
        </View>
      </View>
      <View style={styles.axis}>
        {week.map((day, i) => (
          <Txt
            key={day.key}
            variant="small"
            maxFontSizeMultiplier={1.1}
            numberOfLines={1}
            color={i === week.length - 1 ? Palette.onBand : Palette.onBandMuted}
            style={{ flex: 1, textAlign: 'center' }}>
            {i === week.length - 1 ? 'Today' : weekday(day, 'short')}
          </Txt>
        ))}
      </View>
    </View>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt variant="small" color={Palette.onBandMuted}>
        {label}
      </Txt>
      <Txt variant="figure" color={Palette.onBand}>
        {formatNumber(value)}
      </Txt>
    </View>
  );
}

function Legend({ color, label }: { color?: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, color ? { backgroundColor: color } : styles.empty]} />
      <Txt variant="small" color={Palette.inkMuted}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  figures: { flexDirection: 'row', gap: 16 },
  bars: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  barCell: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  axis: { flexDirection: 'row', gap: 8, marginTop: 8 },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Palette.onBandMuted,
  },
  streak: { gap: 12, padding: 18, borderRadius: Radius.lg, backgroundColor: Palette.turmericSoft },
  streakTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  calendar: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 6, maxWidth: 480 },
  // Seven to a row, so each row is one week.
  weekday: { width: '14.28%', textAlign: 'center' },
  dayCell: { width: '14.28%', alignItems: 'center', paddingVertical: 2 },
  day: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { borderWidth: 1.5, borderColor: Palette.line },
  daySelected: { borderWidth: 3, borderColor: Palette.ink },
  selected: { padding: 14, borderRadius: Radius.md, backgroundColor: Palette.mist },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 14, height: 14, borderRadius: 7 },
});
