import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/food/bottom-sheet';
import { formStyles } from '@/components/food/styles';
import { GradientButton } from '@/components/ui/kit';
import { Palette } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';
import type { CustomFood } from '@/hooks/useAppState';
import { parseAmount } from '@/lib/foodSearch';

interface CustomFoodFormProps {
  initialName: string;
  onSave: (food: Omit<CustomFood, 'id'>) => void;
  onClose: () => void;
}

const FIELDS = [
  { key: 'calories', label: 'Calories (kcal)' },
  { key: 'protein', label: 'Protein (g)' },
  { key: 'carbs', label: 'Carbs (g)' },
  { key: 'fats', label: 'Fats (g)' },
] as const;

export function CustomFoodForm({ initialName, onSave, onClose }: CustomFoodFormProps) {
  const { fs } = useResponsive();
  const [name, setName] = useState(initialName);
  const [values, setValues] = useState({ calories: '', protein: '', carbs: '', fats: '' });
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const calories = parseAmount(values.calories);
    if (!name.trim() || calories <= 0) {
      setError('Enter a name and the calories in one serving.');
      return;
    }
    const wrong = FIELDS.find(({ key }) => values[key].trim() && !/^[\d.,\s]+$/.test(values[key]));
    if (wrong) {
      setError(`${wrong.label} must be a number.`);
      return;
    }
    onSave({
      name: name.trim(),
      calories,
      protein: parseAmount(values.protein),
      carbs: parseAmount(values.carbs),
      fats: parseAmount(values.fats),
    });
  };

  return (
    <BottomSheet onClose={onClose}>
      <View style={formStyles.row}>
        <Text style={[formStyles.title, { flex: 1, fontSize: fs(22) }]}>New food</Text>
        <Pressable style={formStyles.closeButton} hitSlop={8} onPress={onClose} accessibilityLabel="Close">
          <Ionicons name="close" size={20} color={Palette.text} />
        </Pressable>
      </View>
      <Text style={formStyles.hint}>Enter the values for one serving. They are often on the package.</Text>

      <TextInput
        nativeID="custom-food-name"
        style={formStyles.input}
        placeholder="Name"
        accessibilityLabel="Food name"
        placeholderTextColor={Palette.textMuted}
        value={name}
        onChangeText={setName}
      />
      {FIELDS.map(({ key, label }) => (
        <View key={key} style={{ gap: 6 }}>
          <Text style={formStyles.hint}>{key === 'calories' ? label : `${label}, optional`}</Text>
          <TextInput
            nativeID={`custom-food-${key}`}
            style={formStyles.input}
            accessibilityLabel={label}
            keyboardType="decimal-pad"
            value={values[key]}
            onChangeText={(text) => setValues((current) => ({ ...current, [key]: text }))}
          />
        </View>
      ))}
      {error && <Text style={formStyles.error}>{error}</Text>}
      <GradientButton id="save-custom-food" label="Save food" icon="checkmark" size="lg" onPress={save} />
    </BottomSheet>
  );
}
