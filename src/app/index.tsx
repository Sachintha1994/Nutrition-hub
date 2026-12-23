import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AmountSheet, type AmountSheetProps } from '@/components/amount-sheet';
import { LogAgain } from '@/components/food/log-again';
import { GoalsSheet } from '@/components/goals-sheet';
import { FoodArt } from '@/components/ui/food-art';
import { BandColumn, Bar, formatNumber, IconButton, Screen, Section } from '@/components/ui/kit';
import { LeafDishes } from '@/components/ui/leaf-dishes';
import { BananaLeaf, Plate } from '@/components/ui/leaf';
import { Fill, useCountTo } from '@/components/ui/motion';
import { Txt } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { WeightCard } from '@/components/weight/weight-card';
import { MacroColors, MealTypeStyle, Palette, Radius } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';
import { useAppState, type MealLog } from '@/hooks/useAppState';
import { dayKey, mealTypeAt, type MealType } from '@/lib/dailyLog';

const MEAL_TYPES = Object.keys(MealTypeStyle) as MealType[];
const WATER_GOAL_ML = 2000;

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const sumOf = (logs: MealLog[], key: 'calories' | 'protein' | 'carbs' | 'fats') =>
  logs.reduce((sum, meal) => sum + meal[key], 0);

export default function TodayScreen() {
  const { state, loading, deleteMeal, undoDeleteMeal } = useAppState();
  const { width, isTablet } = useResponsive();
  const router = useRouter();
  const toast = useToast();
  const [editingGoals, setEditingGoals] = useState(false);
  const [amountSheet, setAmountSheet] = useState<Pick<AmountSheetProps, 'kind' | 'remove'> | null>(null);

  const eaten = sumOf(state.logs, 'calories');
  const left = state.userProfile.goalCalories + state.activeBurn - eaten;
  const shownLeft = useCountTo(left);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Palette.turmeric} accessibilityLabel="Loading" />
      </View>
    );
  }

  const { logs, activeBurn, waterLogged, userProfile } = state;
  const { goalCalories, goalProtein, goalCarbs, goalFats } = userProfile;
  const firstName = userProfile.name.trim().split(' ')[0];
  const plateSize = isTablet ? 260 : Math.min(224, width * 0.56);

  const band = (
    <>
      <BananaLeaf height={plateSize + 44}>
        <LeafDishes types={MEAL_TYPES.filter((type) => logs.some((meal) => meal.type === type))} size={isTablet ? 104 : width * 0.17} />
        <Plate size={plateSize} progress={eaten / Math.max(1, goalCalories + activeBurn)} over={left < 0}>
          <Txt
            maxFontSizeMultiplier={1.2}
            variant="title"
            style={{ fontSize: plateSize * 0.2, lineHeight: plateSize * 0.23 }}>
            {formatNumber(Math.abs(shownLeft))}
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

  const remove = (meal: MealLog) => {
    const date = dayKey(new Date());
    deleteMeal(meal.id);
    toast({ text: `Deleted ${meal.name}`, onUndo: () => undoDeleteMeal(meal, date) });
  };

  const nextMeal = mealTypeAt(new Date().getHours());
  const meals = (
    <Section title="Meals">
      <View>
        {MEAL_TYPES.map((type, i) => (
          <MealGroup
            key={type}
            type={type}
            first={i === 0}
            isNext={type === nextMeal}
            logs={logs.filter((meal) => meal.type === type)}
            onAdd={() => router.push({ pathname: '/explore', params: { mealType: type } })}
            onDelete={remove}
          />
        ))}
      </View>
    </Section>
  );

  const extras = (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={[styles.tile, { backgroundColor: Palette.waterSoft }]}>
        <Fill axis="height" progress={(waterLogged / WATER_GOAL_ML) * 0.86} style={styles.waterFill}>
          <Svg style={styles.wave} width="100%" height={12} viewBox="0 0 200 12" preserveAspectRatio="none">
            <Path d="M0 12 V6 C25 -2 50 -2 75 5 S125 13 150 6 S185 0 200 4 V12 Z" fill={Palette.waterFill} />
          </Svg>
        </Fill>
        <TileText title="Water" value={waterLogged} unit={`of ${formatNumber(WATER_GOAL_ML)} ml`} />
        <Stepper
          id="water"
          color={Palette.water}
          canRemove={waterLogged > 0}
          addLabel="Add water"
          removeLabel="Take away water"
          onAdd={() => setAmountSheet({ kind: 'water', remove: false })}
          onRemove={() => setAmountSheet({ kind: 'water', remove: true })}
        />
      </View>
      <View style={[styles.tile, { backgroundColor: Palette.paprikaSoft }]}>
        <TileText title="Cardio" value={activeBurn} unit="kcal burned" />
        <Stepper
          id="cardio"
          color="#B4481B"
          canRemove={activeBurn > 0}
          addLabel="Add cardio calories"
          removeLabel="Take away cardio calories"
          onAdd={() => setAmountSheet({ kind: 'cardio', remove: false })}
          onRemove={() => setAmountSheet({ kind: 'cardio', remove: true })}
        />
      </View>
    </View>
  );

  return (
    <>
      <Screen
        kicker={firstName ? `${greeting()}, ${firstName}` : greeting()}
        title={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}
        plainBand
        action={
          state.streak > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${state.streak}-day streak. Open History`}
              hitSlop={6}
              style={styles.streak}
              onPress={() => router.push({ pathname: '/history', params: { show: 'calories' } })}>
              <Ionicons name="flame" size={18} color={Palette.turmeric} />
              <Txt variant="strong" color={Palette.onBand}>
                {state.streak}
              </Txt>
            </Pressable>
          ) : null
        }
        band={band}>
        {macros}
        <View style={{ flexDirection: isTablet ? 'row' : 'column', gap: 32 }}>
          <View style={isTablet && { flex: 1.3 }}>{meals}</View>
          <View style={[{ gap: 12 }, isTablet && { flex: 1 }]}>
            {extras}
            <WeightCard />
          </View>
        </View>
      </Screen>
      {amountSheet && <AmountSheet {...amountSheet} onClose={() => setAmountSheet(null)} />}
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

function TileText({ title, value, unit }: { title: string; value: number; unit: string }) {
  const shown = useCountTo(value);
  return (
    <View>
      <Txt variant="strong">{title}</Txt>
      <Txt variant="title" maxFontSizeMultiplier={1.3} accessibilityLabel={`${value} ${unit}`}>
        {formatNumber(shown)}
      </Txt>
      <Txt variant="small">{unit}</Txt>
    </View>
  );
}

interface StepperProps {
  id: string;
  color: string;
  canRemove: boolean;
  addLabel: string;
  removeLabel: string;
  onAdd: () => void;
  onRemove: () => void;
}

function Stepper({ id, color, canRemove, addLabel, removeLabel, onAdd, onRemove }: StepperProps) {
  return (
    <View style={styles.stepper}>
      {canRemove ? (
        <IconButton id={`remove-${id}`} icon="remove" label={removeLabel} color={color} background="#FFFFFF" onPress={onRemove} />
      ) : (
        <View />
      )}
      <IconButton id={`add-${id}`} icon="add" label={addLabel} color="#FFFFFF" background={color} onPress={onAdd} />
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
  /** The meal for this time of day gets the stronger button. */
  isNext: boolean;
  logs: MealLog[];
  onAdd: () => void;
  onDelete: (meal: MealLog) => void;
}

function MealGroup({ type, first, isNext, logs, onAdd, onDelete }: MealGroupProps) {
  const meta = MealTypeStyle[type];
  return (
    <View style={[styles.meal, !first && styles.divided]}>
      <View style={styles.mealTop}>
        <FoodArt name={meta.art} size={56} />
        <View style={{ flex: 1 }}>
          <Txt variant="strong" style={{ fontSize: 18 }}>
            {meta.label}
          </Txt>
          <Txt variant="small" color={Palette.inkMuted}>
            {logs.length > 0 ? `${formatNumber(sumOf(logs, 'calories'))} kcal` : 'Nothing yet'}
          </Txt>
        </View>
        <IconButton
          id={`add-${type}`}
          icon="add"
          label={`Add to ${meta.label.toLowerCase()}`}
          color={isNext ? '#FFFFFF' : Palette.band}
          background={isNext ? Palette.band : Palette.mist}
          onPress={onAdd}
        />
      </View>
      {/* Snacks have no set hour, so they are always offered. */}
      {(isNext || type === 'snack') && <LogAgain type={type} limit={3} style={styles.again} />}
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
            hitSlop={13}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onDelete(meal);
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
  food: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 68 },
  again: { paddingLeft: 68 },
  foodMacros: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  macroDot: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: Radius.pill,
    backgroundColor: Palette.bandDeep,
  },
  tile: { flex: 1, minHeight: 190, justifyContent: 'space-between', padding: 16, borderRadius: Radius.lg, overflow: 'hidden' },
  waterFill: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: Palette.waterFill },
  wave: { position: 'absolute', left: 0, right: 0, top: -11 },
  stepper: { flexDirection: 'row', justifyContent: 'space-between' },
});
