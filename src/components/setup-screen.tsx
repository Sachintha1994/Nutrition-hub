import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DietPicker } from '@/components/diet-picker';
import { Button, Field } from '@/components/ui/kit';
import { BananaLeaf, Plate } from '@/components/ui/leaf';
import { LeafDishes } from '@/components/ui/leaf-dishes';
import { Txt } from '@/components/ui/text';
import { APP_NAME, HEALTH_NOTE } from '@/constants/app';
import { Palette, Radius } from '@/constants/theme';
import { useAppState } from '@/hooks/useAppState';
import { fieldHint, macrosFor, parseField, type DietType, type NumberField } from '@/lib/profile';

const NUMBERS = [
  { key: 'goalCalories', label: 'Calories a day', unit: 'kcal' },
  { key: 'weight', label: 'Weight now, optional', unit: 'kg' },
  { key: 'targetWeight', label: 'Target weight, optional', unit: 'kg' },
] as const;

const COLUMN = { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 } as const;

/** Shown over the app until the person has set their goals. */
export function SetupScreen() {
  const { state, loading } = useAppState();
  const open = !loading && !state.setupDone;
  // Android's back button must not skip the setup.
  return open ? (
    <Modal animationType="fade" onRequestClose={() => {}} statusBarTranslucent navigationBarTranslucent>
      <SetupForm />
    </Modal>
  ) : null;
}

function SetupForm() {
  const { completeSetup } = useAppState();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [values, setValues] = useState({ goalCalories: '2000', weight: '', targetWeight: '' });
  const [diet, setDiet] = useState<DietType>('balanced');
  const [wrong, setWrong] = useState<NumberField | null>(null);

  const start = () => {
    const invalid = NUMBERS.find(({ key }) => parseField(key, values[key]) === undefined);
    setWrong(invalid?.key ?? null);
    if (invalid) return;
    const goalCalories = parseField('goalCalories', values.goalCalories)!;
    completeSetup({
      name: name.trim(),
      goalCalories,
      weight: parseField('weight', values.weight) ?? null,
      targetWeight: parseField('targetWeight', values.targetWeight) ?? null,
      dietType: diet,
      ...macrosFor(goalCalories, diet),
    });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Palette.paper }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        bounces={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
        <View style={{ backgroundColor: Palette.band, paddingTop: insets.top + 20, paddingBottom: 24, gap: 16 }}>
          <BananaLeaf height={190}>
            <LeafDishes types={['breakfast', 'lunch', 'dinner', 'snack']} size={56} />
            <Plate size={156} progress={0.7}>
              <Txt variant="heading">{APP_NAME}</Txt>
            </Plate>
          </BananaLeaf>
          <View style={[COLUMN, { gap: 6 }]}>
            <Txt variant="title" color={Palette.onBand} accessibilityRole="header">
              Set your daily goals
            </Txt>
            <Txt color={Palette.onBandMuted}>
              You can change them later in Settings. What you log stays on your phone.
            </Txt>
          </View>
        </View>

        <View style={[COLUMN, { paddingTop: 24, gap: 20 }]}>
          <Field
            id="setup-name"
            label="Name, optional"
            autoComplete="name"
            maxLength={40}
            value={name}
            onChangeText={setName}
          />
          {NUMBERS.map(({ key, label, unit }) => (
            <Field
              key={key}
              id={`setup-${key}`}
              label={label}
              unit={unit}
              keyboardType="decimal-pad"
              value={values[key]}
              error={wrong === key ? fieldHint(key) : undefined}
              onChangeText={(text) => setValues((current) => ({ ...current, [key]: text }))}
            />
          ))}

          <View style={{ gap: 8 }}>
            <Txt variant="strong">Diet</Txt>
            <DietPicker value={diet} onChange={setDiet} />
          </View>

          <View style={{ padding: 18, borderRadius: Radius.lg, backgroundColor: Palette.turmericSoft }}>
            <Txt>{HEALTH_NOTE} If you are not sure about your calorie goal, ask them first.</Txt>
          </View>
          <Button id="finish-setup" label="Start" onPress={start} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
