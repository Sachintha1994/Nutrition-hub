import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CustomFoodForm } from '@/components/food/custom-food-form';
import { FoodSheet, type LoggedFood, type Selection } from '@/components/food/food-sheet';
import { GradientButton, ScreenBackground, ScreenHeader, SectionHeader } from '@/components/ui/kit';
import { FOOD_PRESETS } from '@/constants/foods';
import { BottomTabInset, Gradients, Palette, Radius } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';
import { useAppState } from '@/hooks/useAppState';
import { searchFoods } from '@/lib/foodSearch';

export default function AddFoodScreen() {
  const { state, logMeal, addCustomFood, deleteCustomFood } = useAppState();
  const { gutter, maxWidth } = useResponsive();
  const router = useRouter();
  const { presetId } = useLocalSearchParams<{ presetId?: string }>();

  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<Selection | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // The Hub opens this screen with a quick meal. Clear it so the same one can be tapped again.
  useEffect(() => {
    if (!presetId) return;
    const meal = FOOD_PRESETS.find((item) => item.id === presetId);
    if (meal) setSelection({ kind: 'meal', food: meal });
    router.setParams({ presetId: undefined });
  }, [presetId, router]);

  const search = useDeferredValue(query.trim());
  const results = useMemo(() => searchFoods(search), [search]);
  const isSearching = search.length >= 2;
  const myFoods = state.customFoods.filter((food) => food.name.toLowerCase().includes(search.toLowerCase()));

  const handleLog = async (food: LoggedFood) => {
    setSelection(null);
    setQuery('');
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
  };

  const createButton = (
    <GradientButton
      id="create-food"
      label={isSearching ? `Create "${search}"` : 'Create a food'}
      icon="create-outline"
      variant="ghost"
      onPress={() => setIsCreating(true)}
    />
  );

  return (
    <View style={styles.root}>
      <ScreenBackground accentA={Palette.cyan} accentB={Palette.violet} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingHorizontal: gutter, maxWidth, paddingBottom: BottomTabInset + 40 },
          ]}>
          <ScreenHeader eyebrow="Log a meal" title="Add Food" icon="restaurant" iconColors={Gradients.cool} />

          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={Palette.textSecondary} />
            <TextInput
              nativeID="food-search"
              style={styles.searchInput}
              placeholder="Search foods, such as rice or egg"
              accessibilityLabel="Search foods"
              placeholderTextColor={Palette.textMuted}
              autoCorrect={false}
              returnKeyType="search"
              value={query}
              onChangeText={setQuery}
            />
            {query.length > 0 && (
              <Pressable hitSlop={10} accessibilityLabel="Clear search" onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={Palette.textSecondary} />
              </Pressable>
            )}
          </View>

          {myFoods.length > 0 && (
            <View>
              <SectionHeader title="My Foods" subtitle="Calories per serving" />
              {myFoods.map((food) => (
                <FoodRow
                  key={food.id}
                  name={food.name}
                  detail="1 serving"
                  calories={food.calories}
                  onPress={() => setSelection({ kind: 'custom', food })}
                  onDelete={() => deleteCustomFood(food.id)}
                />
              ))}
            </View>
          )}

          {isSearching ? (
            <View>
              <SectionHeader
                title="Search Results"
                subtitle={results.length > 0 ? 'Calories per 100 g. Source: USDA' : 'No foods match your search'}
              />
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
          ) : (
            <View>
              <SectionHeader title="Quick Meals" subtitle="Typical values you can adjust" />
              {FOOD_PRESETS.map((meal) => (
                <FoodRow
                  key={meal.id}
                  name={meal.name}
                  detail={meal.category}
                  calories={meal.calories}
                  onPress={() => setSelection({ kind: 'meal', food: meal })}
                />
              ))}
            </View>
          )}

          {createButton}
        </ScrollView>
      </SafeAreaView>

      {selection && (
        <FoodSheet
          key={`${selection.kind}-${selection.food.id}`}
          selection={selection}
          onLog={handleLog}
          onClose={() => setSelection(null)}
        />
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
    </View>
  );
}

interface FoodRowProps {
  name: string;
  detail: string;
  calories: number;
  onPress: () => void;
  onDelete?: () => void;
}

function FoodRow({ name, detail, calories, onPress, onDelete }: FoodRowProps) {
  return (
    <View style={styles.row}>
      <Pressable
        testID="food-row"
        accessibilityRole="button"
        style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.6 }]}
        onPress={onPress}>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowName} numberOfLines={2}>
            {name}
          </Text>
          <Text style={styles.rowDetail}>{detail}</Text>
        </View>
        <Text style={styles.rowCalories}>{Math.round(calories)} kcal</Text>
      </Pressable>
      {onDelete && (
        <Pressable hitSlop={10} accessibilityLabel={`Delete ${name}`} onPress={onDelete}>
          <Ionicons name="trash-outline" size={17} color={Palette.red} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    gap: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.bgElevated,
    borderColor: Palette.borderStrong,
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    color: Palette.text,
    fontSize: 16,
    paddingVertical: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  rowName: {
    color: Palette.text,
    fontSize: 15,
    fontWeight: '600',
  },
  rowDetail: {
    color: Palette.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  rowCalories: {
    color: Palette.emerald,
    fontSize: 14,
    fontWeight: '800',
  },
});
