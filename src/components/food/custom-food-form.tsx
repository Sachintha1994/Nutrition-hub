import React, { useState } from 'react';

import { BottomSheet } from '@/components/food/bottom-sheet';
import { Button, ErrorText, Field } from '@/components/ui/kit';
import type { CustomFood } from '@/hooks/useAppState';
import { parseAmount } from '@/lib/foodSearch';

interface CustomFoodFormProps {
  initialName: string;
  onSave: (food: Omit<CustomFood, 'id'>) => void;
  onClose: () => void;
}

const FIELDS = [
  { key: 'calories', name: 'Calories', label: 'Calories', unit: 'kcal' },
  { key: 'protein', name: 'Protein', label: 'Protein, optional', unit: 'g' },
  { key: 'carbs', name: 'Carbs', label: 'Carbs, optional', unit: 'g' },
  { key: 'fats', name: 'Fats', label: 'Fats, optional', unit: 'g' },
] as const;

export function CustomFoodForm({ initialName, onSave, onClose }: CustomFoodFormProps) {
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
      setError(`${wrong.name} must be a number.`);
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
    <BottomSheet title="New food" note="Enter the values for one serving. They are often on the package." onClose={onClose}>
      <Field id="custom-food-name" label="Name" value={name} onChangeText={setName} />
      {FIELDS.map(({ key, label, unit }) => (
        <Field
          key={key}
          id={`custom-food-${key}`}
          label={label}
          unit={unit}
          keyboardType="decimal-pad"
          value={values[key]}
          onChangeText={(text) => setValues((current) => ({ ...current, [key]: text }))}
        />
      ))}
      {error && <ErrorText>{error}</ErrorText>}
      <Button id="save-custom-food" label="Save food" onPress={save} />
    </BottomSheet>
  );
}
