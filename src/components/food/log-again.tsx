import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { formatNumber } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import { useToast } from '@/components/ui/toast';
import { MealTypeStyle, Palette, Radius } from '@/constants/theme';
import { useAppState, type MealLog } from '@/hooks/useAppState';
import { dayKey, foodKey, type MealType } from '@/lib/dailyLog';

interface LogAgainProps {
  type: MealType;
  limit?: number;
  /** Stay on screen once every food here has been logged today. */
  keepLogged?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** The foods the person often has at this meal. One tap logs the same amount as last time. */
export function LogAgain({ type, limit, keepLogged, style }: LogAgainProps) {
  const { state, logMeal, deleteMeal } = useAppState();
  const toast = useToast();

  const foods = state.usualFoods[type].slice(0, limit);
  const loggedToday = new Set(state.logs.filter((meal) => meal.type === type).map((meal) => foodKey(meal.name)));
  const isLogged = (food: MealLog) => loggedToday.has(foodKey(food.name));
  if (foods.length === 0 || (!keepLogged && foods.every(isLogged))) return null;

  const mealLabel = MealTypeStyle[type].label.toLowerCase();

  const log = async (food: MealLog) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const date = dayKey(new Date());
    const { name, category, calories, protein, carbs, fats, portion } = food;
    const meal = await logMeal(name, category, calories, protein, carbs, fats, portion, type);
    toast({ text: `Added ${name} to ${mealLabel}`, onUndo: () => deleteMeal(meal.id, date) });
  };

  return (
    <View style={[styles.foods, style]}>
      {foods.map((food) => {
        // A logged food keeps its place, so a second tap can't land on the next one.
        const logged = isLogged(food);
        return (
          <Pressable
            key={food.id}
            testID="log-again"
            accessibilityRole="button"
            accessibilityLabel={
              logged
                ? `${food.name}, already in ${mealLabel}`
                : `Add ${food.name}, ${food.calories} kcal, to ${mealLabel}`
            }
            accessibilityState={{ disabled: logged }}
            disabled={logged}
            style={({ pressed }) => [styles.food, logged && styles.logged, pressed && { opacity: 0.6 }]}
            onPress={() => log(food)}>
            <Ionicons name={logged ? 'checkmark' : 'add'} size={18} color={logged ? Palette.onTrack : Palette.band} />
            <Txt variant="small" numberOfLines={1} style={{ flexShrink: 1 }}>
              {food.name}
            </Txt>
            <Txt variant="small" color={Palette.inkMuted} style={{ flexShrink: 0 }}>
              {formatNumber(food.calories)} kcal
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  foods: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  food: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    maxWidth: '100%',
    paddingLeft: 11,
    paddingRight: 15,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Palette.mist,
    backgroundColor: Palette.mist,
  },
  logged: { borderColor: Palette.line, backgroundColor: Palette.paper },
});
