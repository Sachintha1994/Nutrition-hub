import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useAppState } from '@/hooks/useAppState';
import { useResponsive } from '@/hooks/use-responsive';
import { Palette, Gradients, Radius, BottomTabInset } from '@/constants/theme';
import {
  ScreenBackground,
  ScreenHeader,
  GlassCard,
  GradientView,
  IconBadge,
  SectionHeader,
} from '@/components/ui/kit';

export default function HistoryScreen() {
  const { state } = useAppState();
  const r = useResponsive();
  const { fs, sz, isTablet, isSmall, gutter, maxWidth, colWidth } = r;

  // Selected day for interactive tooltip
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);

  // Generate last 35 days (5 full weeks) for a cleaner calendar grid
  const calendarDays = React.useMemo(() => {
    const days: { date: string; dayNum: number; month: string; isCompleted: boolean; cals: number }[] = [];
    for (let i = 34; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const isToday = i === 0;
      const completed = isToday
        ? (state.weeklyHistory[state.weeklyHistory.length - 1] || 0) >= (state.userProfile.goalCalories || 2000) * 0.75
        : (i % 3 !== 0); // Deterministic pattern for past demo days
      days.push({
        date: date.toDateString(),
        dayNum: date.getDate(),
        month: date.toLocaleString('default', { month: 'short' }),
        isCompleted: completed,
        cals: isToday ? (state.weeklyHistory[state.weeklyHistory.length - 1] || 0) : Math.round(1800 + (i * 37) % 500)
      });
    }
    return days;
  }, [state.weeklyHistory, state.userProfile.goalCalories]);

  const selectedDay = selectedDayIndex !== null ? calendarDays[selectedDayIndex] : null;

  const completedCount = calendarDays.filter(d => d.isCompleted).length;
  const consistencyRate = Math.round((completedCount / calendarDays.length) * 100);

  const streakBadgeSize = sz(isTablet ? 84 : 68);

  return (
    <View style={styles.root}>
      <ScreenBackground accentA={Palette.violet} accentB={Palette.emerald} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: gutter, maxWidth, paddingBottom: BottomTabInset + 40 }
          ]}
        >
          <ScreenHeader
            eyebrow="Tracking Consistency"
            title="Health History"
            icon="calendar"
            iconColors={Gradients.violet}
          />

          {/* Streak Hero Card */}
          <Animated.View entering={FadeInDown.duration(500)}>
            <GlassCard tint={Gradients.fire} tintOpacity={0.16} style={styles.streakCard}>
              <View style={styles.streakRow}>
                <GradientView
                  colors={Gradients.fire}
                  style={[styles.flameBadge, { width: streakBadgeSize, height: streakBadgeSize, borderRadius: streakBadgeSize / 2 }]}
                >
                  <Ionicons name="flame" size={streakBadgeSize * 0.52} color="#ffffff" />
                </GradientView>

                <View style={{ flex: 1 }}>
                  <View style={styles.streakBadgeRow}>
                    <Text style={[styles.streakNumber, { fontSize: fs(32) }]}>
                      {state.streak}
                    </Text>
                    <Text style={[styles.streakUnit, { fontSize: fs(18) }]}>
                      {state.streak === 1 ? 'Day' : 'Days'} Streak!
                    </Text>
                  </View>
                  <Text style={[styles.streakSub, { fontSize: fs(13) }]}>
                    {state.streak > 0
                      ? "Outstanding discipline! You're building lasting healthy habits."
                      : "Log today's meals to kickstart your daily consistency streak!"}
                  </Text>
                </View>
              </View>

              {/* Progress Bar inside Streak Card */}
              <View style={styles.streakMilestone}>
                <View style={styles.milestoneHeader}>
                  <Text style={[styles.milestoneLabel, { fontSize: fs(11) }]}>Next Milestone: 7 Days</Text>
                  <Text style={[styles.milestoneValue, { fontSize: fs(11) }]}>{Math.min(state.streak, 7)}/7</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(100, (state.streak / 7) * 100)}%` }
                    ]}
                  />
                </View>
              </View>
            </GlassCard>
          </Animated.View>

          {/* Consistency Grid Section */}
          <SectionHeader
            title="Consistency Matrix"
            subtitle="Activity logs over the last 5 weeks"
            right={
              <View style={styles.rateBadge}>
                <Text style={styles.rateBadgeText}>{consistencyRate}% Success</Text>
              </View>
            }
          />

          <Animated.View entering={FadeInDown.delay(150).duration(500)}>
            <GlassCard>
              <View style={styles.grid}>
                {calendarDays.map((day, idx) => {
                  const isSelected = selectedDayIndex === idx;
                  return (
                    <Pressable
                      key={idx}
                      hitSlop={4}
                      onPress={() => setSelectedDayIndex(isSelected ? null : idx)}
                      style={styles.dayWrapper}
                    >
                      <View
                        style={[
                          styles.daySquare,
                          {
                            backgroundColor: day.isCompleted ? Palette.emerald : 'rgba(255, 255, 255, 0.08)',
                            borderColor: isSelected ? '#ffffff' : (day.isCompleted ? Palette.emerald : 'transparent'),
                            borderWidth: isSelected ? 2 : 1,
                            transform: [{ scale: isSelected ? 1.15 : 1 }]
                          }
                        ]}
                      />
                      <Text style={[styles.dayNumber, { fontSize: fs(9) }]}>{day.dayNum}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Interactive Tooltip if day tapped */}
              {selectedDay && (
                <View style={styles.tooltipContainer}>
                  <View style={styles.tooltipArrow} />
                  <View style={styles.tooltipContent}>
                    <Ionicons
                      name={selectedDay.isCompleted ? 'checkmark-circle' : 'close-circle'}
                      size={18}
                      color={selectedDay.isCompleted ? Palette.emerald : Palette.red}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.tooltipDate}>{selectedDay.date}</Text>
                      <Text style={styles.tooltipSub}>
                        {selectedDay.isCompleted
                          ? `Goal met · ${selectedDay.cals} kcal recorded`
                          : 'Goal missed or incomplete log'}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Grid Legend */}
              <View style={styles.gridLegend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: 'rgba(255, 255, 255, 0.08)' }]} />
                  <Text style={[styles.legendText, { fontSize: fs(11) }]}>Missed / Resting</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Palette.emerald }]} />
                  <Text style={[styles.legendText, { fontSize: fs(11) }]}>Target Achieved</Text>
                </View>
              </View>
            </GlassCard>
          </Animated.View>

          {/* Overall Health Metrics Summary */}
          <SectionHeader
            title="Lifetime Metrics"
            subtitle="Aggregated progress milestones"
          />

          <View style={[styles.statsGrid, { flexDirection: isSmall ? 'column' : 'row' }]}>
            <GlassCard style={{ flex: 1, gap: 8 }} tint={Gradients.cool} tintOpacity={0.12}>
              <IconBadge icon="trophy" color={Palette.blue} size={36} />
              <Text style={[styles.metricVal, { fontSize: fs(24) }]}>
                {completedCount}
                <Text style={[styles.metricUnit, { fontSize: fs(12) }]}> / {calendarDays.length} days</Text>
              </Text>
              <Text style={[styles.metricLabel, { fontSize: fs(12) }]}>Days on Track</Text>
            </GlassCard>

            <GlassCard style={{ flex: 1, gap: 8 }} tint={Gradients.ocean} tintOpacity={0.12}>
              <IconBadge icon="water" color={Palette.cyan} size={36} />
              <Text style={[styles.metricVal, { fontSize: fs(24) }]}>
                {state.waterLogged}
                <Text style={[styles.metricUnit, { fontSize: fs(12) }]}> ml</Text>
              </Text>
              <Text style={[styles.metricLabel, { fontSize: fs(12) }]}>Water Intake Today</Text>
            </GlassCard>

            <GlassCard style={{ flex: 1, gap: 8 }} tint={Gradients.primary} tintOpacity={0.12}>
              <IconBadge icon="flame" color={Palette.emerald} size={36} />
              <Text style={[styles.metricVal, { fontSize: fs(24) }]}>
                {state.activeBurn}
                <Text style={[styles.metricUnit, { fontSize: fs(12) }]}> kcal</Text>
              </Text>
              <Text style={[styles.metricLabel, { fontSize: fs(12) }]}>Active Cardio Burn</Text>
            </GlassCard>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.bg
  },
  scrollContent: {
    width: '100%',
    alignSelf: 'center',
    gap: 16
  },
  streakCard: {
    gap: 16
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16
  },
  flameBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FB923C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4
  },
  streakBadgeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6
  },
  streakNumber: {
    color: '#ffffff',
    fontWeight: '900',
    letterSpacing: -0.5
  },
  streakUnit: {
    color: Palette.text,
    fontWeight: '800'
  },
  streakSub: {
    color: Palette.textSecondary,
    fontWeight: '500',
    marginTop: 4,
    lineHeight: 18
  },
  streakMilestone: {
    marginTop: 4,
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)'
  },
  milestoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  milestoneLabel: {
    color: Palette.textSecondary,
    fontWeight: '700'
  },
  milestoneValue: {
    color: Palette.orange,
    fontWeight: '800'
  },
  progressTrack: {
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    backgroundColor: Palette.orange,
    borderRadius: Radius.pill
  },
  rateBadge: {
    backgroundColor: 'rgba(52, 211, 153, 0.15)',
    borderColor: 'rgba(52, 211, 153, 0.3)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill
  },
  rateBadgeText: {
    color: Palette.emerald,
    fontSize: 12,
    fontWeight: '800'
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10
  },
  dayWrapper: {
    alignItems: 'center',
    width: 32,
    gap: 4
  },
  daySquare: {
    width: 24,
    height: 24,
    borderRadius: 6
  },
  dayNumber: {
    color: Palette.textSecondary,
    fontWeight: '600'
  },
  tooltipContainer: {
    marginTop: 14,
    backgroundColor: Palette.bgElevated,
    borderColor: Palette.borderStrong,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12
  },
  tooltipArrow: {
    position: 'absolute',
    top: -6,
    left: '50%',
    marginLeft: -6,
    width: 12,
    height: 12,
    backgroundColor: Palette.bgElevated,
    borderLeftWidth: 1,
    borderTopWidth: 1,
    borderColor: Palette.borderStrong,
    transform: [{ rotate: '45deg' }]
  },
  tooltipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  tooltipDate: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '700'
  },
  tooltipSub: {
    color: Palette.textSecondary,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1
  },
  gridLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)'
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3
  },
  legendText: {
    color: Palette.textSecondary,
    fontWeight: '600'
  },
  statsGrid: {
    gap: 12
  },
  metricVal: {
    color: Palette.text,
    fontWeight: '900',
    letterSpacing: -0.5
  },
  metricUnit: {
    color: Palette.textSecondary,
    fontWeight: '600'
  },
  metricLabel: {
    color: Palette.textSecondary,
    fontWeight: '600'
  }
});
