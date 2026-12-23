import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { GoalsSheet } from '@/components/goals-sheet';
import { BandColumn, Bar, Button, formatNumber, IconButton, IconDisc, Screen, Section } from '@/components/ui/kit';
import { BananaLeaf, Plate } from '@/components/ui/leaf';
import { Txt } from '@/components/ui/text';
import { MacroColors, MealTypeStyle, Palette, Radius } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';
import { useAppState, type MealLog } from '@/hooks/useAppState';
import type { MealType } from '@/lib/dailyLog';

const MEAL_TYPES = Object.keys(MealTypeStyle) as MealType[];
const GLASS_ML = 250;
const GLASSES = 8;

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const sumOf = (logs: MealLog[], key: 'calories' | 'protein' | 'carbs' | 'fats') =>
  logs.reduce((sum, meal) => sum + meal[key], 0);

export default function TodayScreen() {
  const { state, loading, deleteMeal, addWater, setWaterLevel, logCardio } = useAppState();
  const { width, isTablet } = useResponsive();
  const router = useRouter();
  const [editingGoals, setEditingGoals] = useState(false);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Palette.turmeric} accessibilityLabel="Loading" />
      </View>
    );
  }

  const { logs, activeBurn, waterLogged, userProfile } = state;
  const { goalCalories, goalProtein, goalCarbs, goalFats } = userProfile;
  const eaten = sumOf(logs, 'calories');
  const left = goalCalories + activeBurn - eaten;
  const firstName = userProfile.name.trim().split(' ')[0];
  const plateSize = isTablet ? 260 : Math.min(236, width * 0.6);

  const band = (
    <>
      <BananaLeaf height={plateSize + 34}>
        <Plate size={plateSize} progress={eaten / Math.max(1, goalCalories + activeBurn)} over={left < 0}>
          <Txt
            maxFontSizeMultiplier={1.2}
            variant="title"
            style={{ fontSize: plateSize * 0.2, lineHeight: plateSize * 0.23 }}>
            {formatNumber(Math.abs(left))}
          </Txt>
          <Txt
            maxFontSizeMultiplier={1.2}
            variant="strong"
            color={left < 0 ? Palette.danger : Palette.inkMuted}>
            {left < 0 ? 'kcal over' : 'kcal left'}
          </Txt>
        </Plate>
      </BananaLeaf>
      <BandColumn style={styles.figures}>
        <Figure label="Eaten" value={eaten} />
        <Figure label="Burned" value={activeBurn} />
        <Pressable
          nativeID="edit-goals"
          accessibilityRole="button"
          accessibilityLabel={`Goal, ${goalCalories} kcal. Edit goals`}
          style={({ pressed }) => [styles.goal, pressed && { opacity: 0.7 }]}
          onPress={() => setEditingGoals(true)}>
          <Figure label="Goal" value={goalCalories} />
          <Ionicons name="pencil" size={17} color={Palette.turmeric} />
        </Pressable>
      </BandColumn>
    </>
  );

  const macros = (
    <View style={styles.macros}>
      <Macro label="Protein" eaten={sumOf(logs, 'protein')} goal={goalProtein} color={MacroColors.protein} />
      <Macro label="Carbs" eaten={sumOf(logs, 'carbs')} goal={goalCarbs} color={MacroColors.carbs} />
      <Macro label="Fats" eaten={sumOf(logs, 'fats')} goal={goalFats} color={MacroColors.fats} />
    </View>
  );

  const meals = (
    <Section title="Meals">
      <View>
        {MEAL_TYPES.map((type, i) => (
          <MealGroup
            key={type}
            type={type}
            first={i === 0}
            logs={logs.filter((meal) => meal.type === type)}
            onAdd={() => router.push({ pathname: '/explore', params: { mealType: type } })}
            onDelete={deleteMeal}
          />
        ))}
      </View>
    </Section>
  );

  const glasses = Math.min(GLASSES, Math.floor(waterLogged / GLASS_ML));
  const water = (
    <View style={[styles.panel, { backgroundColor: Palette.waterSoft }]}>
      <View style={styles.panelTop}>
        <Txt variant="heading">Water</Txt>
        <Txt variant="strong">
          {formatNumber(waterLogged)} of {formatNumber(GLASS_ML * GLASSES)} ml
        </Txt>
      </View>
      <View style={styles.glasses}>
        {Array.from({ length: GLASSES }, (_, i) => {
          const full = i < glasses;
          // Tapping the last full glass empties it again.
          const next = i + 1 === glasses ? i : i + 1;
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`Set water to ${next * GLASS_ML} ml`}
              style={styles.glassTouch}
              onPress={() => {
                Haptics.selectionAsync();
                setWaterLevel(next);
              }}>
              <View style={styles.glass}>{full && <View style={styles.glassWater} />}</View>
            </Pressable>
          );
        })}
      </View>
      <Button id="add-water" label="Add 250 ml" icon="add" look="water" onPress={() => addWater(GLASS_ML)} />
    </View>
  );

  const cardio = (
    <View style={[styles.panel, { backgroundColor: Palette.paprikaSoft }]}>
      <View style={styles.panelTop}>
        <Txt variant="heading">Cardio</Txt>
        <Txt variant="strong">{activeBurn > 0 ? `${formatNumber(activeBurn)} kcal burned` : 'Nothing logged yet'}</Txt>
      </View>
      <Button id="log-workout" label="Add 150 kcal" icon="add" look="spice" onPress={logCardio} />
    </View>
  );

  return (
    <>
      <Screen
        kicker={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
        title={firstName ? `${greeting()}, ${firstName}` : greeting()}
        band={band}>
        {macros}
        <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: 32 }}>
          <View style={isTablet && { flex: 1.3 }}>{meals}</View>
          <View style={[{ gap: 14 }, isTablet && { flex: 1 }]}>
            {water}
            {cardio}
          </View>
        </View>
      </Screen>
      {editingGoals && <GoalsSheet onClose={() => setEditingGoals(false)} />}
    </>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <View>
      <Txt variant="small" color={Palette.onBandMuted}>
        {label}
      </Txt>
      <Txt variant="figure" color={Palette.onBand}>
        {formatNumber(value)}
      </Txt>
    </View>
  );
}

function Macro({ label, eaten, goal, color }: { label: string; eaten: number; goal: number; color: string }) {
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Txt variant="strong">{label}</Txt>
      <Bar progress={eaten / Math.max(1, goal)} color={color} />
      <Txt variant="small" color={Palette.inkMuted}>
        {eaten} of {goal} g
      </Txt>
    </View>
  );
}

/** Grams of one macro, in the colour of its bar at the top of the page. */
function MacroDot({ grams, color }: { grams: number; color: string }) {
  return (
    <View style={styles.macroDot}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Txt variant="small" color={Palette.inkMuted}>
        {grams} g
      </Txt>
    </View>
  );
}

interface MealGroupProps {
  type: MealType;
  first: boolean;
  logs: MealLog[];
  onAdd: () => void;
  onDelete: (id: string) => void;
}

function MealGroup({ type, first, logs, onAdd, onDelete }: MealGroupProps) {
  const meta = MealTypeStyle[type];
  return (
    <View style={[styles.meal, !first && styles.divided]}>
      <View style={styles.mealTop}>
        <IconDisc icon={meta.icon} color={meta.color} background={meta.soft} />
        <View style={{ flex: 1 }}>
          <Txt variant="strong" style={{ fontSize: 18 }}>
            {meta.label}
          </Txt>
          <Txt variant="small" color={Palette.inkMuted}>
            {logs.length > 0 ? `${formatNumber(sumOf(logs, 'calories'))} kcal` : 'Nothing yet'}
          </Txt>
        </View>
        <IconButton id={`add-${type}`} icon="add" label={`Add to ${meta.label.toLowerCase()}`} onPress={onAdd} />
      </View>
      {logs.map((meal) => (
        <View key={meal.id} style={styles.food}>
          <View style={{ flex: 1 }}>
            <Txt numberOfLines={2}>{meal.name}</Txt>
            <View
              accessible
              accessibilityLabel={`Protein ${meal.protein} g, carbs ${meal.carbs} g, fats ${meal.fats} g`}
              style={styles.foodMacros}>
              <MacroDot grams={meal.protein} color={MacroColors.protein} />
              <MacroDot grams={meal.carbs} color={MacroColors.carbs} />
              <MacroDot grams={meal.fats} color={MacroColors.fats} />
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Txt variant="strong">{formatNumber(meal.calories)}</Txt>
            <Txt variant="small" color={Palette.inkMuted}>
              {meal.time}
            </Txt>
          </View>
          <Pressable
            nativeID={`delete-meal-${meal.id}`}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${meal.name}`}
            hitSlop={12}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onDelete(meal.id);
            }}>
            <Ionicons name="trash-outline" size={19} color={Palette.inkMuted} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Palette.band },
  figures: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goal: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  macros: { flexDirection: 'row', gap: 16 },
  meal: { paddingVertical: 14, gap: 12 },
  divided: { borderTopWidth: 1, borderTopColor: Palette.line },
  mealTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  food: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 56 },
  foodMacros: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  macroDot: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  panel: { borderRadius: Radius.lg, padding: 18, gap: 16 },
  panelTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12 },
  glasses: { flexDirection: 'row', justifyContent: 'space-between' },
  glassTouch: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  glass: {
    width: 27,
    height: 40,
    justifyContent: 'flex-end',
    padding: 2,
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: Palette.water,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  glassWater: { height: '78%', borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: '#4FA9D6' },
});
