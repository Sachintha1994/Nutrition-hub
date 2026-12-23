import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { CustomFoodForm } from '@/components/food/custom-food-form';
import { FoodSheet, type LoggedFood, type Selection } from '@/components/food/food-sheet';
import { ScanSheet } from '@/components/food/scan-sheet';
import { BandColumn, Button, formatNumber, Screen, Section } from '@/components/ui/kit';
import { FoodArt, type FoodArtName } from '@/components/ui/food-art';
import { useToast } from '@/components/ui/toast';
import { Txt } from '@/components/ui/text';
import { SCAN_URL } from '@/constants/app';
import { FOOD_PRESETS } from '@/constants/foods';
import { Fonts, MealTypeStyle, Palette, Radius } from '@/constants/theme';
import { useAppState } from '@/hooks/useAppState';
import type { MealType } from '@/lib/dailyLog';
import { searchFoods } from '@/lib/foodSearch';

export default function AddFoodScreen() {
  const { state, logMeal, addCustomFood, deleteCustomFood } = useAppState();
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ mealType?: string }>();

  const [query, setQuery] = useState('');
  const [mealType, setMealType] = useState<MealType | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  // Today opens this screen for one meal. Clear it so the same one can be tapped again.
  useEffect(() => {
    if (!params.mealType) return;
    if (params.mealType in MealTypeStyle) setMealType(params.mealType as MealType);
    router.setParams({ mealType: undefined });
  }, [params.mealType, router]);

  const search = useDeferredValue(query.trim());
  const results = useMemo(() => searchFoods(search), [search]);
  const isSearching = search.length >= 2;
  const myFoods = state.customFoods.filter((food) => food.name.toLowerCase().includes(search.toLowerCase()));

  const handleLog = async (food: LoggedFood) => {
    setSelection(null);
    setIsScanning(false);
    setQuery('');
    setMealType(null);
    await logMeal(
      food.name,
      food.category,
      food.calories,
      food.protein,
      food.carbs,
      food.fats,
      food.portion,
      food.mealType
    );
    router.push('/');
    toast({ text: `Added to ${MealTypeStyle[food.mealType].label.toLowerCase()}` });
  };

  const band = (
    <BandColumn style={{ gap: 12 }}>
      <View style={[styles.searchBox, searchFocused && { borderColor: Palette.turmeric }]}>
        <Ionicons name="search" size={20} color={Palette.inkMuted} />
        <TextInput
          nativeID="food-search"
          style={styles.searchInput}
          placeholder="Search rice, egg, banana"
          accessibilityLabel="Search foods"
          placeholderTextColor={Palette.inkMuted}
          autoCorrect={false}
          returnKeyType="search"
          value={query}
          onChangeText={setQuery}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
        />
        {query.length > 0 && (
          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={21} color={Palette.inkMuted} />
          </Pressable>
        )}
      </View>
      {mealType && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Adding to ${MealTypeStyle[mealType].label}. Clear`}
          hitSlop={8}
          style={styles.mealTag}
          onPress={() => setMealType(null)}>
          <FoodArt name={MealTypeStyle[mealType].art} size={26} />
          <Txt variant="small">Adding to {MealTypeStyle[mealType].label.toLowerCase()}</Txt>
          <Ionicons name="close" size={16} color={Palette.ink} />
        </Pressable>
      )}
    </BandColumn>
  );

  return (
    <>
      <Screen title="Add food" band={band}>
        {SCAN_URL && !isSearching ? (
          <Button id="scan-food" label="Scan a meal" icon="camera" onPress={() => setIsScanning(true)} />
        ) : null}

        {myFoods.length > 0 && (
          <Section title="My foods" note="Calories in one serving">
            <View>
              {myFoods.map((food) => (
                <FoodRow
                  key={food.id}
                  art="pot"
                  name={food.name}
                  calories={food.calories}
                  onPress={() => setSelection({ kind: 'custom', food })}
                  onDelete={() => deleteCustomFood(food.id)}
                />
              ))}
            </View>
          </Section>
        )}

        {isSearching ? (
          <Section
            title="Results"
            note={results.length > 0 ? 'Calories in 100 g, from the USDA' : 'No foods match your search'}>
            <View>
              {results.map((food) => (
                <FoodRow
                  key={food.id}
                  name={food.name}
                  detail={food.group}
                  calories={food.calories}
                  onPress={() => setSelection({ kind: 'usda', food })}
                />
              ))}
            </View>
          </Section>
        ) : (
          <Section title="Quick meals" note="Typical values you can adjust">
            <View>
              {FOOD_PRESETS.map((meal) => (
                <FoodRow
                  key={meal.id}
                  art={meal.art}
                  name={meal.name}
                  detail={meal.macroType}
                  calories={meal.calories}
                  onPress={() => setSelection({ kind: 'meal', food: meal })}
                />
              ))}
            </View>
          </Section>
        )}

        <View style={styles.create}>
          <Txt variant="strong">Can’t find it?</Txt>
          <Button
            id="create-food"
            label={isSearching ? `Create “${search}”` : 'Create your own food'}
            icon="add"
            onPress={() => setIsCreating(true)}
          />
        </View>
      </Screen>

      {selection && (
        <FoodSheet
          key={`${selection.kind}-${selection.food.id}`}
          selection={selection}
          initialMealType={mealType}
          onLog={handleLog}
          onClose={() => setSelection(null)}
        />
      )}

      {isScanning && (
        <ScanSheet initialMealType={mealType} onLog={handleLog} onClose={() => setIsScanning(false)} />
      )}

      {isCreating && (
        <CustomFoodForm
          initialName={isSearching ? search : ''}
          onClose={() => setIsCreating(false)}
          onSave={async (food) => {
            const saved = await addCustomFood(food);
            setIsCreating(false);
            setSelection({ kind: 'custom', food: saved });
          }}
        />
      )}
    </>
  );
}

interface FoodRowProps {
  name: string;
  detail?: string;
  art?: FoodArtName;
  calories: number;
  onPress: () => void;
  onDelete?: () => void;
}

function FoodRow({ name, detail, art, calories, onPress, onDelete }: FoodRowProps) {
  return (
    <View style={styles.row}>
      <Pressable
        testID="food-row"
        accessibilityRole="button"
        style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.6 }]}
        onPress={onPress}>
        {art && <FoodArt name={art} size={54} />}
        <View style={{ flex: 1 }}>
          <Txt variant="strong" numberOfLines={2}>
            {name}
          </Txt>
          {detail ? (
            <Txt variant="small" color={Palette.inkMuted}>
              {detail}
            </Txt>
          ) : null}
        </View>
        <Txt variant="strong">{formatNumber(calories)} kcal</Txt>
      </Pressable>
      {onDelete && (
        <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel={`Delete ${name}`} onPress={onDelete}>
          <Ionicons name="trash-outline" size={19} color={Palette.inkMuted} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.paper,
    borderWidth: 3,
    borderColor: Palette.paper,
    borderRadius: Radius.md,
    paddingHorizontal: 16,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    color: Palette.ink,
    fontFamily: Fonts.medium,
    fontSize: 17,
    outlineWidth: 0,
  },
  mealTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: Palette.turmeric,
    borderRadius: Radius.pill,
    paddingLeft: 8,
    paddingRight: 14,
    paddingVertical: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: Palette.line,
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 11 },
  create: { gap: 12, padding: 18, borderRadius: Radius.lg, backgroundColor: Palette.mist },
});
