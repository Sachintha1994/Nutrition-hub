import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  KeyboardTypeOptions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import Svg, { Circle, Path, Defs, LinearGradient, Stop, Line } from 'react-native-svg';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';

import { useAppState } from '@/hooks/useAppState';
import { useResponsive } from '@/hooks/use-responsive';
import { FOOD_PRESETS } from '@/constants/foods';
import {
  Palette,
  Gradients,
  MacroColors,
  MealTypeStyle,
  Radius,
  BottomTabInset,
} from '@/constants/theme';
import {
  ScreenBackground,
  ScreenHeader,
  SegmentedControl,
  GlassCard,
  GradientView,
  GradientButton,
  ProgressRing,
  SectionHeader,
  IconBadge,
} from '@/components/ui/kit';

type Segment = 'summary' | 'trends' | 'profile';
type DietType = 'balanced' | 'highprotein' | 'keto' | 'vegan';
type IconName = React.ComponentProps<typeof Ionicons>['name'];

const SEGMENTS = [
  { key: 'summary', label: 'Summary', icon: 'grid' },
  { key: 'trends', label: 'Trends', icon: 'analytics' },
  { key: 'profile', label: 'Goals', icon: 'person' },
] as const;

const DIETS: { label: string; value: DietType; icon: IconName }[] = [
  { label: 'Balanced', value: 'balanced', icon: 'scale-outline' },
  { label: 'High Protein', value: 'highprotein', icon: 'barbell-outline' },
  { label: 'Keto', value: 'keto', icon: 'flame-outline' },
  { label: 'Vegan', value: 'vegan', icon: 'leaf-outline' },
];

const DIET_RATIOS: Record<DietType, { p: number; c: number; f: number }> = {
  balanced: { p: 0.25, c: 0.5, f: 0.25 },
  highprotein: { p: 0.35, c: 0.35, f: 0.3 },
  keto: { p: 0.25, c: 0.05, f: 0.7 },
  vegan: { p: 0.15, c: 0.65, f: 0.2 },
};

const macrosFor = (calories: number, diet: DietType) => {
  const r = DIET_RATIOS[diet];
  return {
    protein: Math.round((calories * r.p) / 4),
    carbs: Math.round((calories * r.c) / 4),
    fats: Math.round((calories * r.f) / 9),
  };
};

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export default function HomeScreen() {
  const {
    state,
    loading,
    deleteMeal,
    addWater,
    setWaterLevel,
    logCardio,
    updateProfile,
    resetDailyLogs,
  } = useAppState();
  const router = useRouter();
  const r = useResponsive();
  const { fs, sz, isSmall, isTablet, isWide, gutter, maxWidth, colWidth } = r;

  const [activeSegment, setActiveSegment] = useState<Segment>('summary');
  const [isEditingInlineGoals, setIsEditingInlineGoals] = useState(false);
  const [chartWidth, setChartWidth] = useState(0);

  // Profile field bindings
  const [profileName, setProfileName] = useState('');
  const [profileGoalCalories, setProfileGoalCalories] = useState('');
  const [profileWeight, setProfileWeight] = useState('');
  const [profileTargetWeight, setProfileTargetWeight] = useState('');
  const [profileDietType, setProfileDietType] = useState<DietType>('balanced');
  const [profileProtein, setProfileProtein] = useState('');
  const [profileCarbs, setProfileCarbs] = useState('');
  const [profileFats, setProfileFats] = useState('');

  // Status tracking for live edits
  const [activeEditingField, setActiveEditingField] = useState<string | null>(null);
  const [showSaveSuccess, setShowSaveSuccess] = useState<string | null>(null);
  const liveSaveTimeout = useRef<any>(null);

  useEffect(() => {
    if (!loading && state.userProfile) {
      if (activeEditingField !== 'name') setProfileName(state.userProfile.name);
      if (activeEditingField !== 'goalCalories') setProfileGoalCalories(String(state.userProfile.goalCalories));
      if (activeEditingField !== 'weight') setProfileWeight(String(state.userProfile.weight));
      if (activeEditingField !== 'targetWeight') setProfileTargetWeight(String(state.userProfile.targetWeight));
      setProfileDietType(state.userProfile.dietType);
      if (activeEditingField !== 'protein') setProfileProtein(String(state.userProfile.goalProtein));
      if (activeEditingField !== 'carbs') setProfileCarbs(String(state.userProfile.goalCarbs));
      if (activeEditingField !== 'fats') setProfileFats(String(state.userProfile.goalFats));
    }
  }, [loading, state.userProfile, activeEditingField]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ScreenBackground />
        <ActivityIndicator size="large" color={Palette.emerald} />
        <Text style={styles.loadingText}>Loading your health hub...</Text>
      </View>
    );
  }

  /* ----------------------------- Calculations ----------------------------- */

  let eatenCals = 0;
  let eatenProt = 0;
  let eatenCarbs = 0;
  let eatenFats = 0;
  state.logs.forEach((item) => {
    eatenCals += item.calories;
    eatenProt += item.protein;
    eatenCarbs += item.carbs;
    eatenFats += item.fats;
  });

  const goalCalories = state.userProfile.goalCalories || 2000;
  const activeBurn = state.activeBurn || 0;
  const remainingCals = goalCalories - eatenCals + activeBurn;
  const progressRatio = eatenCals / Math.max(1, goalCalories + activeBurn);

  const goalProt = state.userProfile.goalProtein || 130;
  const goalCarbs = state.userProfile.goalCarbs || 220;
  const goalFats = state.userProfile.goalFats || 65;

  const waterMl = state.waterLogged || 0;
  const activeGlasses = Math.min(8, Math.floor(waterMl / 250));

  const firstName = (state.userProfile.name || 'there').split(' ')[0];

  /* ------------------------------ Save logic ------------------------------ */

  const buildPayload = (field: string, value: any) => {
    const payload: any = {};
    if (field === 'name') payload.name = value;
    else if (field === 'goalCalories') payload.goalCalories = parseInt(value) || 2000;
    else if (field === 'weight') payload.weight = parseFloat(value) || 74;
    else if (field === 'targetWeight') payload.targetWeight = parseFloat(value) || 72;
    else if (field === 'protein') payload.goalProtein = parseInt(value) || 130;
    else if (field === 'carbs') payload.goalCarbs = parseInt(value) || 220;
    else if (field === 'fats') payload.goalFats = parseInt(value) || 65;
    return payload;
  };

  const flashSaved = (field: string) => {
    setShowSaveSuccess(field);
    setTimeout(() => {
      setShowSaveSuccess((current) => (current === field ? null : current));
    }, 1500);
  };

  const handleUpdateProfile = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateProfile({
      name: profileName,
      goalCalories: parseInt(profileGoalCalories) || 2000,
      weight: parseFloat(profileWeight) || 74,
      targetWeight: parseFloat(profileTargetWeight) || 72,
      dietType: profileDietType,
      goalProtein: parseInt(profileProtein) || 130,
      goalCarbs: parseInt(profileCarbs) || 220,
      goalFats: parseInt(profileFats) || 65,
    });
    flashSaved('all');
  };

  // Debounced live auto-save to avoid lag/dropped characters on the native UI thread
  const performLiveUpdate = (field: string, value: any) => {
    setActiveEditingField(field);
    setShowSaveSuccess(null);
    if (liveSaveTimeout.current) clearTimeout(liveSaveTimeout.current);
    liveSaveTimeout.current = setTimeout(() => {
      updateProfile(buildPayload(field, value));
      flashSaved(field);
    }, 500);
  };

  // Immediate save on blur so the last typed character is persisted
  const flushPendingSave = (field: string, value: any) => {
    if (liveSaveTimeout.current) clearTimeout(liveSaveTimeout.current);
    setActiveEditingField(null);
    updateProfile(buildPayload(field, value));
    flashSaved(field);
  };

  const handleDietChange = (diet: DietType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setProfileDietType(diet);
    const m = macrosFor(parseInt(profileGoalCalories) || 2000, diet);
    setProfileProtein(String(m.protein));
    setProfileCarbs(String(m.carbs));
    setProfileFats(String(m.fats));
    updateProfile({ dietType: diet, goalProtein: m.protein, goalCarbs: m.carbs, goalFats: m.fats });
    flashSaved('dietType');
  };

  /* --------------------------------- Chart -------------------------------- */

  const chartHeight = sz(isTablet ? 190 : 150);
  const week = state.calendar.slice(-7);
  const weekly = week.map((day) => day.calories);
  const weekLabels = week.map((day, i) =>
    i === week.length - 1 ? 'Today' : day.date.toLocaleDateString('en-US', { weekday: 'short' })
  );

  const buildChart = (w: number) => {
    const maxVal = Math.max(goalCalories * 1.25, ...weekly, 1);
    const padX = 10;
    const padY = 16;
    const stepX = (w - padX * 2) / Math.max(1, weekly.length - 1);
    const yFor = (v: number) => chartHeight - padY - (v / maxVal) * (chartHeight - padY * 2);
    const points = weekly.map((val, idx) => ({ x: padX + idx * stepX, y: yFor(val), val }));
    if (points.length === 0) return { dLine: '', dArea: '', points, goalY: 0 };

    let dLine = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const cp = stepX / 2;
      dLine += ` C ${points[i - 1].x + cp} ${points[i - 1].y}, ${points[i].x - cp} ${points[i].y}, ${points[i].x} ${points[i].y}`;
    }
    const dArea = `${dLine} L ${points[points.length - 1].x} ${chartHeight} L ${points[0].x} ${chartHeight} Z`;
    return { dLine, dArea, points, goalY: yFor(goalCalories) };
  };

  const chart = chartWidth > 0 ? buildChart(chartWidth) : null;
  // Average over the days with meals, so days before the first use don't pull it down.
  const loggedDays = week.filter((day) => day.hasMeals).length;
  const avgCals = Math.round(weekly.reduce((a, b) => a + b, 0) / Math.max(1, loggedDays));
  const bestDay = Math.max(...weekly, 0);

  /* ------------------------------- Sub-views ------------------------------ */

  const ringSize = isSmall ? 132 : isTablet ? 210 : 156;

  const heroCard = (
    <Animated.View entering={FadeInDown.duration(500)}>
      <GlassCard tint={Gradients.cardGlow} tintOpacity={0.06}>
        <View style={styles.heroRow}>
          <ProgressRing size={ringSize} stroke={isTablet ? 15 : 12} progress={progressRatio} colors={Gradients.heroRing}>
            <Text style={[styles.ringValue, { fontSize: fs(isTablet ? 40 : 30) }]}>
              {Math.abs(remainingCals)}
            </Text>
            <Text style={[styles.ringLabel, { fontSize: fs(11), color: remainingCals < 0 ? Palette.red : Palette.textSecondary }]}>
              {remainingCals < 0 ? 'kcal over' : 'kcal left'}
            </Text>
          </ProgressRing>

          <View style={styles.heroStats}>
            <StatRow
              icon="flag"
              color={Palette.emerald}
              label="Goal"
              value={`${goalCalories} kcal`}
              action={
                <Pressable
                  nativeID="edit-goals-inline"
                  hitSlop={8}
                  style={styles.editPill}
                  onPress={() => setIsEditingInlineGoals(!isEditingInlineGoals)}>
                  <Ionicons name={isEditingInlineGoals ? 'close' : 'create-outline'} size={14} color={Palette.emerald} />
                </Pressable>
              }
            />
            <StatRow icon="restaurant" color={Palette.cyan} label="Eaten" value={`${eatenCals} kcal`} />
            <StatRow icon="flame" color={Palette.orange} label="Burned" value={`${activeBurn} kcal`} />
          </View>
        </View>
      </GlassCard>
    </Animated.View>
  );

  const inlineGoalEditor = isEditingInlineGoals && (
    <Animated.View entering={FadeIn.duration(250)}>
      <GlassCard>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { fontSize: fs(16) }]}>Edit Daily Budgets</Text>
          <Pressable hitSlop={8} onPress={() => setIsEditingInlineGoals(false)}>
            <Ionicons name="close" size={20} color={Palette.textSecondary} />
          </Pressable>
        </View>
        <View style={{ gap: 12, marginTop: 14 }}>
          <MiniInput
            label="Calorie Budget (kcal)"
            value={profileGoalCalories}
            onChangeText={(val) => {
              setProfileGoalCalories(val);
              const m = macrosFor(parseInt(val) || 2000, profileDietType);
              setProfileProtein(String(m.protein));
              setProfileCarbs(String(m.carbs));
              setProfileFats(String(m.fats));
            }}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <MiniInput label="Protein (g)" value={profileProtein} onChangeText={setProfileProtein} color={MacroColors.protein} />
            <MiniInput label="Carbs (g)" value={profileCarbs} onChangeText={setProfileCarbs} color={MacroColors.carbs} />
            <MiniInput label="Fats (g)" value={profileFats} onChangeText={setProfileFats} color={MacroColors.fats} />
          </View>
          <GradientButton
            id="save-inline-budgets"
            label="Save Budgets"
            icon="checkmark"
            onPress={() => {
              handleUpdateProfile();
              setIsEditingInlineGoals(false);
            }}
          />
        </View>
      </GlassCard>
    </Animated.View>
  );

  const macros = (
    <View>
      <SectionHeader title="Macronutrients" subtitle="Daily goal breakdown" />
      <View style={styles.macrosRow}>
        <MacroCard name="Protein" eaten={eatenProt} goal={goalProt} color={MacroColors.protein} />
        <MacroCard name="Carbs" eaten={eatenCarbs} goal={goalCarbs} color={MacroColors.carbs} />
        <MacroCard name="Fats" eaten={eatenFats} goal={goalFats} color={MacroColors.fats} />
      </View>
    </View>
  );

  const widgets = (
    <View>
      <SectionHeader title="Quick Widgets" subtitle="Hydration & activity" />
      <View style={[styles.widgetsRow, { flexDirection: isSmall ? 'column' : 'row' }]}>
        {/* Water */}
        <GlassCard style={styles.widget} tint={Gradients.ocean} tintOpacity={0.05}>
          <View style={styles.widgetHeader}>
            <IconBadge icon="water" color={Palette.cyan} size={30} />
            <Text style={[styles.widgetTitle, { fontSize: fs(14) }]}>Water</Text>
          </View>
          <Text style={[styles.widgetValue, { fontSize: fs(24) }]}>
            {waterMl}
            <Text style={[styles.widgetUnit, { fontSize: fs(12) }]}> / 2000 ml</Text>
          </Text>
          <View style={styles.glassesRow}>
            {Array.from({ length: 8 }).map((_, idx) => (
              <Pressable
                key={idx}
                hitSlop={4}
                onPress={() => {
                  Haptics.selectionAsync();
                  setWaterLevel(idx + 1);
                }}
                style={[
                  styles.glass,
                  idx < activeGlasses && { backgroundColor: Palette.cyan, borderColor: Palette.cyan },
                ]}
              />
            ))}
          </View>
          <GradientButton id="add-water" label="+250 ml" icon="add" size="sm" colors={Gradients.ocean} onPress={() => addWater(250)} />
        </GlassCard>

        {/* Cardio */}
        <GlassCard style={styles.widget} tint={Gradients.fire} tintOpacity={0.05}>
          <View style={styles.widgetHeader}>
            <IconBadge icon="flame" color={Palette.orange} size={30} />
            <Text style={[styles.widgetTitle, { fontSize: fs(14) }]}>Cardio</Text>
          </View>
          <Text style={[styles.widgetValue, { fontSize: fs(24) }]}>
            {activeBurn}
            <Text style={[styles.widgetUnit, { fontSize: fs(12) }]}> kcal burned</Text>
          </Text>
          <View style={styles.cardioRow}>
            <Ionicons name="bicycle" size={fs(24)} color={activeBurn > 0 ? Palette.orange : Palette.textMuted} />
            <Text style={[styles.mutedText, { fontSize: fs(11), flex: 1 }]}>
              {activeBurn > 0 ? `${Math.round(activeBurn / 150)} workout(s) logged` : 'No workouts yet today'}
            </Text>
          </View>
          <GradientButton id="log-workout" label="Log +150" icon="add" size="sm" colors={Gradients.fire} onPress={logCardio} />
        </GlassCard>
      </View>
    </View>
  );

  const presetCardWidth = isTablet ? colWidth(isWide ? 4 : 3, 14) : sz(170);
  const presetCard = (food: (typeof FOOD_PRESETS)[number]) => (
    <Pressable
      key={food.id}
      nativeID={`preset-${food.id}`}
      style={({ pressed }) => [
        styles.presetCard,
        { width: presetCardWidth, height: presetCardWidth * (isTablet ? 0.8 : 1.05), transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push({ pathname: '/explore', params: { presetId: food.id } });
      }}>
      <Image source={{ uri: food.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
      <GradientView
        colors={['rgba(9,13,22,0)', 'rgba(9,13,22,0.92)']}
        start={{ x: 0, y: 0.25 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.presetBadge}>
        <Text style={styles.presetBadgeText}>{food.calories} kcal</Text>
      </View>
      <View style={styles.presetInfo}>
        <Text style={[styles.presetTitle, { fontSize: fs(13) }]} numberOfLines={2}>
          {food.name}
        </Text>
        <Text style={[styles.presetSub, { fontSize: fs(11) }]}>{food.macroType}</Text>
      </View>
    </Pressable>
  );

  const presets = (
    <View>
      <SectionHeader title="Quick Meals" subtitle="Tap to adjust portions and log" />
      {isTablet ? (
        <View style={styles.wrapGrid}>{FOOD_PRESETS.map(presetCard)}</View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -gutter }}
          contentContainerStyle={{ paddingHorizontal: gutter, gap: 12 }}>
          {FOOD_PRESETS.map(presetCard)}
        </ScrollView>
      )}
    </View>
  );

  /* -------------------------------- Trends -------------------------------- */

  const trendsView = (
    <View style={{ gap: 20 }}>
      <Animated.View entering={FadeInDown.duration(450)}>
        <GlassCard>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.mutedText, { fontSize: fs(12) }]}>Calorie Intake · Last 7 days</Text>
              <Text style={[styles.bigNumber, { fontSize: fs(28) }]}>
                {avgCals}
                <Text style={[styles.widgetUnit, { fontSize: fs(13) }]}> kcal avg</Text>
              </Text>
            </View>
            <IconBadge icon="trending-up" color={Palette.emerald} size={40} />
          </View>

          <View style={{ marginTop: 16 }} onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}>
            {chart && (
              <Svg width={chartWidth} height={chartHeight}>
                <Defs>
                  <LinearGradient id="hubAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor={Palette.emerald} stopOpacity={0.45} />
                    <Stop offset="100%" stopColor={Palette.cyan} stopOpacity={0} />
                  </LinearGradient>
                  <LinearGradient id="hubLineGrad" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0%" stopColor={Palette.emerald} />
                    <Stop offset="100%" stopColor={Palette.cyan} />
                  </LinearGradient>
                </Defs>
                {[0.25, 0.5, 0.75].map((f) => (
                  <Line key={f} x1={0} x2={chartWidth} y1={chartHeight * f} y2={chartHeight * f} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
                ))}
                <Line x1={0} x2={chartWidth} y1={chart.goalY} y2={chart.goalY} stroke={Palette.violet} strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="5,5" />
                <Path d={chart.dArea} fill="url(#hubAreaGrad)" />
                <Path d={chart.dLine} fill="none" stroke="url(#hubLineGrad)" strokeWidth={3} strokeLinecap="round" />
                {chart.points.map((p, idx) => {
                  const isToday = idx === chart.points.length - 1;
                  return (
                    <Circle
                      key={idx}
                      cx={p.x}
                      cy={p.y}
                      r={isToday ? 6 : 4}
                      fill={isToday ? Palette.cyan : Palette.bg}
                      stroke={isToday ? '#ffffff' : Palette.emerald}
                      strokeWidth={2}
                    />
                  );
                })}
              </Svg>
            )}
          </View>
          <View style={styles.axisRow}>
            {weekLabels.map((d, idx) => (
              <Text
                key={idx}
                style={[
                  styles.axisText,
                  { fontSize: fs(10) },
                  idx === weekLabels.length - 1 && { color: Palette.cyan, fontWeight: '800' },
                ]}>
                {d}
              </Text>
            ))}
          </View>
          <View style={styles.legendRow}>
            <View style={[styles.legendLine, { backgroundColor: Palette.violet }]} />
            <Text style={[styles.mutedText, { fontSize: fs(11) }]}>Daily goal ({goalCalories} kcal)</Text>
          </View>
        </GlassCard>
      </Animated.View>

      <View style={styles.statsGrid}>
        <MiniStat icon="analytics" color={Palette.emerald} label="Average" value={`${avgCals}`} unit="kcal" width={isTablet ? colWidth(3) : colWidth(3, 10)} />
        <MiniStat icon="trophy" color={Palette.amber} label="Peak day" value={`${bestDay}`} unit="kcal" width={isTablet ? colWidth(3) : colWidth(3, 10)} />
        <MiniStat icon="today" color={Palette.cyan} label="Today" value={`${eatenCals}`} unit="kcal" width={isTablet ? colWidth(3) : colWidth(3, 10)} />
      </View>

      <View>
        <SectionHeader
          title="Today's Meals"
          subtitle={`${state.logs.length} logged · ${eatenCals} kcal`}
          right={
            <Pressable nativeID="go-scan" onPress={() => router.push('/explore')} style={styles.linkPill}>
              <Ionicons name="add" size={14} color={Palette.emerald} />
              <Text style={styles.linkPillText}>Add</Text>
            </Pressable>
          }
        />
        {state.logs.length === 0 ? (
          <GlassCard style={styles.emptyCard}>
            <IconBadge icon="restaurant-outline" color={Palette.textSecondary} size={52} />
            <Text style={[styles.cardTitle, { fontSize: fs(16), marginTop: 10 }]}>No meals logged yet</Text>
            <Text style={[styles.mutedText, { fontSize: fs(12), textAlign: 'center' }]}>
              Search for a food in the Add Food tab to log your first meal.
            </Text>
          </GlassCard>
        ) : (
          <View style={styles.wrapGrid}>
            {state.logs
              .slice()
              .reverse()
              .map((item, i) => {
                const meta = MealTypeStyle[item.type] ?? MealTypeStyle.snack;
                return (
                  <Animated.View
                    key={item.id}
                    entering={FadeInDown.delay(i * 60).duration(350)}
                    style={{ width: isTablet ? colWidth(2) : '100%' }}>
                    <GlassCard style={styles.mealRow}>
                      <IconBadge icon={meta.icon} color={meta.color} size={42} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.mealTitle, { fontSize: fs(14) }]} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text style={[styles.mutedText, { fontSize: fs(11) }]} numberOfLines={1}>
                          {item.time} · {meta.label}
                        </Text>
                        <View style={styles.macroChips}>
                          <MacroChip label="P" value={item.protein} color={MacroColors.protein} />
                          <MacroChip label="C" value={item.carbs} color={MacroColors.carbs} />
                          <MacroChip label="F" value={item.fats} color={MacroColors.fats} />
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 8 }}>
                        <Text style={[styles.mealCals, { fontSize: fs(15) }]}>{item.calories}</Text>
                        <Pressable
                          nativeID={`delete-meal-${item.id}`}
                          hitSlop={8}
                          style={styles.trashBtn}
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            deleteMeal(item.id);
                          }}>
                          <Ionicons name="trash-outline" size={15} color={Palette.red} />
                        </Pressable>
                      </View>
                    </GlassCard>
                  </Animated.View>
                );
              })}
          </View>
        )}
      </View>

      <GradientButton
        id="reset-daily"
        label="Reset Daily Health Data"
        icon="refresh"
        variant="ghost"
        colors={[Palette.red, Palette.red]}
        onPress={resetDailyLogs}
      />
    </View>
  );

  /* -------------------------------- Profile ------------------------------- */

  const fields: {
    key: string;
    label: string;
    icon: IconName;
    value: string;
    set: (v: string) => void;
    keyboard?: KeyboardTypeOptions;
    placeholder?: string;
    color?: string;
  }[] = [
    { key: 'name', label: 'Display name', icon: 'person-outline', value: profileName, set: setProfileName, placeholder: 'Enter name' },
    { key: 'goalCalories', label: 'Calorie goal (kcal)', icon: 'flag-outline', value: profileGoalCalories, set: setProfileGoalCalories, keyboard: 'numeric', placeholder: '2000', color: MacroColors.calories },
    { key: 'weight', label: 'Current weight (kg)', icon: 'body-outline', value: profileWeight, set: setProfileWeight, keyboard: 'numeric', placeholder: '74' },
    { key: 'targetWeight', label: 'Target weight (kg)', icon: 'trophy-outline', value: profileTargetWeight, set: setProfileTargetWeight, keyboard: 'numeric', placeholder: '72' },
    { key: 'protein', label: 'Protein goal (g)', icon: 'fish-outline', value: profileProtein, set: setProfileProtein, keyboard: 'numeric', color: MacroColors.protein },
    { key: 'carbs', label: 'Carbs goal (g)', icon: 'pizza-outline', value: profileCarbs, set: setProfileCarbs, keyboard: 'numeric', color: MacroColors.carbs },
    { key: 'fats', label: 'Fats goal (g)', icon: 'water-outline', value: profileFats, set: setProfileFats, keyboard: 'numeric', color: MacroColors.fats },
  ];

  const weightDiff = (parseFloat(profileWeight) || 0) - (parseFloat(profileTargetWeight) || 0);
  const avatar = sz(isTablet ? 88 : 72);

  const profileView = (
    <View style={{ gap: 20 }}>
      <Animated.View entering={FadeInDown.duration(450)}>
        <GlassCard tint={Gradients.violet} tintOpacity={0.14} style={{ alignItems: 'center' }}>
          <GradientView colors={Gradients.violet} style={{ width: avatar, height: avatar, borderRadius: avatar / 2, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[styles.avatarText, { fontSize: avatar * 0.42 }]}>
              {profileName.charAt(0).toUpperCase() || 'A'}
            </Text>
          </GradientView>
          <Text style={[styles.profileName, { fontSize: fs(22) }]}>{profileName || 'Your name'}</Text>
          <Text style={[styles.mutedText, { fontSize: fs(12) }]}>
            {DIETS.find((d) => d.value === profileDietType)?.label} plan
          </Text>
          <View style={styles.profileStats}>
            <ProfileStat label="Current" value={`${profileWeight || '–'} kg`} />
            <View style={styles.profileDivider} />
            <ProfileStat label="Target" value={`${profileTargetWeight || '–'} kg`} />
            <View style={styles.profileDivider} />
            <ProfileStat label="To go" value={`${Math.abs(weightDiff).toFixed(1)} kg`} />
          </View>
        </GlassCard>
      </Animated.View>

      <View>
        <SectionHeader
          title="Diet Standard"
          subtitle="Macros are recalculated automatically"
          right={
            (showSaveSuccess === 'dietType' || showSaveSuccess === 'all') && (
              <Text style={styles.savedText}>✓ Saved</Text>
            )
          }
        />
        <View style={styles.wrapGrid}>
          {DIETS.map((diet) => {
            const active = profileDietType === diet.value;
            const w = isTablet ? colWidth(4, 12) : colWidth(2, 12);
            const inner = (
              <View style={styles.dietInner}>
                <Ionicons name={diet.icon} size={18} color={active ? '#04121A' : Palette.textSecondary} />
                <Text style={[styles.dietText, { fontSize: fs(13), color: active ? '#04121A' : Palette.text }]}>
                  {diet.label}
                </Text>
              </View>
            );
            return (
              <Pressable key={diet.value} nativeID={`diet-${diet.value}`} style={{ width: w }} onPress={() => handleDietChange(diet.value)}>
                {active ? (
                  <GradientView colors={Gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.dietPill}>
                    {inner}
                  </GradientView>
                ) : (
                  <View style={[styles.dietPill, styles.dietPillIdle]}>{inner}</View>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View>
        <SectionHeader title="Settings & Budgets" subtitle="Changes save automatically as you type" />
        <GlassCard>
          <View style={styles.wrapGrid}>
            {fields.map((f) => (
              <View key={f.key} style={{ width: isTablet ? colWidth(2, 12, r.contentWidth - 38) : '100%' }}>
                <FormField
                  id={`field-${f.key}`}
                  label={f.label}
                  icon={f.icon}
                  color={f.color}
                  value={f.value}
                  placeholder={f.placeholder}
                  keyboardType={f.keyboard}
                  isEditing={activeEditingField === f.key}
                  isSaved={showSaveSuccess === f.key || showSaveSuccess === 'all'}
                  onChangeText={(val) => {
                    f.set(val);
                    performLiveUpdate(f.key, val);
                  }}
                  onFocus={() => setActiveEditingField(f.key)}
                  onBlur={() => flushPendingSave(f.key, f.value)}
                />
              </View>
            ))}
          </View>
        </GlassCard>
      </View>

      <GradientButton id="update-profile" label="Update Profile Budgets" icon="checkmark-circle" size="lg" onPress={handleUpdateProfile} />
    </View>
  );

  /* -------------------------------- Render -------------------------------- */

  return (
    <View style={styles.root}>
      <ScreenBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scroll,
            { paddingHorizontal: gutter, maxWidth, paddingBottom: BottomTabInset + 40 },
          ]}>
          <ScreenHeader
            eyebrow={`${greeting()}, ${firstName}`}
            title="Your Daily Hub"
            right={
              <Pressable nativeID="header-avatar" onPress={() => setActiveSegment('profile')}>
                <GradientView colors={Gradients.violet} style={[styles.headerAvatar, { width: sz(46), height: sz(46), borderRadius: sz(23) }]}>
                  <Text style={[styles.avatarText, { fontSize: sz(18) }]}>{firstName.charAt(0).toUpperCase()}</Text>
                </GradientView>
              </Pressable>
            }
          />

          <SegmentedControl
            options={SEGMENTS}
            value={activeSegment}
            onChange={setActiveSegment}
            style={{ marginBottom: 22, maxWidth: isTablet ? 520 : undefined }}
          />

          {activeSegment === 'summary' && (
            <View style={{ gap: 22 }}>
              <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: 22 }}>
                <View style={{ flex: isTablet ? 1 : undefined, gap: 22 }}>
                  {heroCard}
                  {inlineGoalEditor}
                  {macros}
                </View>
                <View style={{ flex: isTablet ? 1 : undefined }}>{widgets}</View>
              </View>
              {presets}
            </View>
          )}

          {activeSegment === 'trends' && trendsView}
          {activeSegment === 'profile' && profileView}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Small components                             */
/* -------------------------------------------------------------------------- */

function StatRow({
  icon,
  color,
  label,
  value,
  action,
}: {
  icon: IconName;
  color: string;
  label: string;
  value: string;
  action?: React.ReactNode;
}) {
  const { fs } = useResponsive();
  return (
    <View style={styles.statRow}>
      <IconBadge icon={icon} color={color} size={34} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.mutedText, { fontSize: fs(11) }]}>{label}</Text>
        <Text style={[styles.statValue, { fontSize: fs(15) }]} numberOfLines={1}>
          {value}
        </Text>
      </View>
      {action}
    </View>
  );
}

function MacroCard({ name, eaten, goal, color }: { name: string; eaten: number; goal: number; color: string }) {
  const { fs, isSmall, isTablet } = useResponsive();
  const ring = isSmall ? 50 : isTablet ? 72 : 58;
  const pct = Math.round((eaten / Math.max(1, goal)) * 100);
  return (
    <GlassCard style={styles.macroCard}>
      <ProgressRing size={ring} stroke={6} progress={eaten / Math.max(1, goal)} colors={[color, color]}>
        <Text style={[styles.macroPct, { fontSize: fs(12), color }]}>{pct}%</Text>
      </ProgressRing>
      <Text style={[styles.macroName, { fontSize: fs(12) }]}>{name}</Text>
      <Text style={[styles.macroValue, { fontSize: fs(14) }]}>
        {eaten}
        <Text style={[styles.mutedText, { fontSize: fs(11) }]}>/{goal}g</Text>
      </Text>
    </GlassCard>
  );
}

function MiniInput({
  label,
  value,
  onChangeText,
  color = Palette.emerald,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  color?: string;
}) {
  const { fs } = useResponsive();
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={[styles.inputLabel, { fontSize: fs(11) }]} numberOfLines={1}>
        {label}
      </Text>
      <TextInput
        style={[styles.input, { fontSize: fs(15), borderColor: color + '40' }]}
        value={value}
        onChangeText={onChangeText}
        keyboardType="numeric"
        placeholderTextColor={Palette.textMuted}
      />
    </View>
  );
}

function FormField({
  id,
  label,
  icon,
  color = Palette.emerald,
  value,
  placeholder,
  keyboardType,
  isEditing,
  isSaved,
  onChangeText,
  onFocus,
  onBlur,
}: {
  id: string;
  label: string;
  icon: IconName;
  color?: string;
  value: string;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  isEditing: boolean;
  isSaved: boolean;
  onChangeText: (v: string) => void;
  onFocus: () => void;
  onBlur: () => void;
}) {
  const { fs } = useResponsive();
  return (
    <View style={{ gap: 7, marginBottom: 14 }}>
      <View style={styles.rowBetween}>
        <Text style={[styles.inputLabel, { fontSize: fs(12) }]}>{label}</Text>
        {isEditing && <Text style={[styles.statusText, { color: Palette.cyan }]}>Updating…</Text>}
        {!isEditing && isSaved && <Text style={styles.savedText}>✓ Saved</Text>}
      </View>
      <View style={[styles.inputWrap, isEditing && { borderColor: color, backgroundColor: color + '10' }]}>
        <Ionicons name={icon} size={17} color={isEditing ? color : Palette.textMuted} />
        <TextInput
          nativeID={id}
          style={[styles.inputBare, { fontSize: fs(15) }]}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onBlur={onBlur}
          keyboardType={keyboardType}
          placeholder={placeholder}
          placeholderTextColor={Palette.textMuted}
        />
      </View>
    </View>
  );
}

function MiniStat({
  icon,
  color,
  label,
  value,
  unit,
  width,
}: {
  icon: IconName;
  color: string;
  label: string;
  value: string;
  unit: string;
  width: number;
}) {
  const { fs } = useResponsive();
  return (
    <GlassCard style={{ width, gap: 8 }}>
      <IconBadge icon={icon} color={color} size={30} />
      <Text style={[styles.statValue, { fontSize: fs(18) }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        <Text style={[styles.mutedText, { fontSize: fs(10) }]}> {unit}</Text>
      </Text>
      <Text style={[styles.mutedText, { fontSize: fs(11) }]}>{label}</Text>
    </GlassCard>
  );
}

function MacroChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: color + '18', borderColor: color + '33' }]}>
      <Text style={[styles.chipText, { color }]}>
        {label} {value}g
      </Text>
    </View>
  );
}

function ProfileStat({ label, value }: { label: string; value: string }) {
  const { fs } = useResponsive();
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={[styles.statValue, { fontSize: fs(16) }]}>{value}</Text>
      <Text style={[styles.mutedText, { fontSize: fs(11) }]}>{label}</Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Palette.bg },
  scroll: { width: '100%', alignSelf: 'center' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14 },
  loadingText: { color: Palette.textSecondary, fontSize: 15, fontWeight: '600' },

  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  wrapGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  mutedText: { color: Palette.textSecondary, fontWeight: '500' },
  cardTitle: { color: Palette.text, fontWeight: '800' },
  bigNumber: { color: Palette.text, fontWeight: '800', letterSpacing: -0.6, marginTop: 4 },

  headerAvatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#ffffff', fontWeight: '800' },

  heroRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 20 },
  heroStats: { flex: 1, minWidth: 130, gap: 14 },
  ringValue: { color: Palette.text, fontWeight: '800', letterSpacing: -1 },
  ringLabel: { fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statValue: { color: Palette.text, fontWeight: '800', marginTop: 1 },
  editPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(52,211,153,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.3)',
  },

  macrosRow: { flexDirection: 'row', gap: 10 },
  macroCard: { flex: 1, alignItems: 'center', gap: 6 },
  macroPct: { fontWeight: '800' },
  macroName: { color: Palette.textSecondary, fontWeight: '700', marginTop: 4 },
  macroValue: { color: Palette.text, fontWeight: '800' },

  widgetsRow: { gap: 12 },
  widget: { flex: 1, gap: 12 },
  widgetHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  widgetTitle: { color: Palette.text, fontWeight: '800' },
  widgetValue: { color: Palette.text, fontWeight: '800', letterSpacing: -0.6 },
  widgetUnit: { color: Palette.textSecondary, fontWeight: '600', letterSpacing: 0 },
  glassesRow: { flexDirection: 'row', gap: 5 },
  glass: {
    flex: 1,
    height: 26,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: 'rgba(34,211,238,0.35)',
    backgroundColor: 'rgba(34,211,238,0.06)',
  },
  cardioRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 26 },

  presetCard: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Palette.bgElevated,
    borderWidth: 1,
    borderColor: Palette.border,
    justifyContent: 'flex-end',
  },
  presetBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(9,13,22,0.82)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  presetBadgeText: { color: Palette.emerald, fontSize: 11, fontWeight: '800' },
  presetInfo: { padding: 12 },
  presetTitle: { color: '#ffffff', fontWeight: '800' },
  presetSub: { color: Palette.textSecondary, fontWeight: '600', marginTop: 3 },

  axisRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  axisText: { color: Palette.textMuted, fontWeight: '600', textAlign: 'center', flex: 1 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  legendLine: { width: 18, height: 3, borderRadius: 2 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },

  linkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(52,211,153,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.3)',
  },
  linkPillText: { color: Palette.emerald, fontWeight: '800', fontSize: 12 },
  emptyCard: { alignItems: 'center', gap: 6, paddingVertical: 32 },
  mealRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mealTitle: { color: Palette.text, fontWeight: '800' },
  mealCals: { color: Palette.emerald, fontWeight: '800' },
  macroChips: { flexDirection: 'row', gap: 6, marginTop: 7, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: Radius.pill, borderWidth: 1 },
  chipText: { fontSize: 10, fontWeight: '800' },
  trashBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(248,113,113,0.12)',
  },

  profileName: { color: Palette.text, fontWeight: '800', marginTop: 12 },
  profileStats: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  profileDivider: { width: 1, height: 28, backgroundColor: Palette.border },
  dietPill: { borderRadius: Radius.md },
  dietPillIdle: { backgroundColor: Palette.card, borderWidth: 1, borderColor: Palette.border },
  dietInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13 },
  dietText: { fontWeight: '800' },

  inputLabel: { color: Palette.textSecondary, fontWeight: '700' },
  input: {
    color: Palette.text,
    fontWeight: '700',
    borderWidth: 1.5,
    borderRadius: Radius.sm + 2,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: Palette.border,
    borderRadius: Radius.md - 2,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  inputBare: { flex: 1, color: Palette.text, fontWeight: '700', paddingVertical: 12 },
  statusText: { fontSize: 11, fontWeight: '800' },
  savedText: { fontSize: 11, fontWeight: '800', color: Palette.emerald },
});
