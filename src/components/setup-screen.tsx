import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DietPicker } from '@/components/diet-picker';
import { formStyles } from '@/components/food/styles';
import { GlassCard, GradientButton } from '@/components/ui/kit';
import { APP_NAME, HEALTH_NOTE } from '@/constants/app';
import { Palette } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';
import { useAppState } from '@/hooks/useAppState';
import { fieldHint, macrosFor, parseField, type DietType, type NumberField } from '@/lib/profile';

const NUMBERS: { key: Extract<NumberField, 'goalCalories' | 'weight' | 'targetWeight'>; label: string }[] = [
  { key: 'goalCalories', label: 'Daily calorie goal (kcal)' },
  { key: 'weight', label: 'Current weight (kg), optional' },
  { key: 'targetWeight', label: 'Target weight (kg), optional' },
];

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
  const { fs } = useResponsive();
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
      style={{ flex: 1, backgroundColor: Palette.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + 28,
          paddingBottom: insets.bottom + 28,
          paddingHorizontal: 20,
          gap: 18,
          width: '100%',
          maxWidth: 560,
          alignSelf: 'center',
        }}>
        <View style={{ gap: 6 }}>
          <Text style={[formStyles.title, { fontSize: fs(28) }]}>Welcome to {APP_NAME}</Text>
          <Text style={[formStyles.hint, { fontSize: fs(14) }]}>
            Set your daily goals. You can change them later in Goals. Everything stays on your phone.
          </Text>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={formStyles.hint}>Name, optional</Text>
          <TextInput
            nativeID="setup-name"
            style={formStyles.input}
            accessibilityLabel="Name, optional"
            autoComplete="name"
            maxLength={40}
            value={name}
            onChangeText={setName}
          />
        </View>
        {NUMBERS.map(({ key, label }) => (
          <View key={key} style={{ gap: 6 }}>
            <Text style={formStyles.hint}>{label}</Text>
            <TextInput
              nativeID={`setup-${key}`}
              style={[formStyles.input, wrong === key && { borderColor: Palette.red }]}
              accessibilityLabel={label}
              keyboardType="decimal-pad"
              value={values[key]}
              onChangeText={(text) => setValues((current) => ({ ...current, [key]: text }))}
            />
            {wrong === key && <Text style={formStyles.error}>{fieldHint(key)}.</Text>}
          </View>
        ))}

        <View style={{ gap: 10 }}>
          <Text style={formStyles.sectionTitle}>Diet</Text>
          <DietPicker value={diet} onChange={setDiet} />
        </View>

        <GlassCard>
          <Text style={[formStyles.hint, { lineHeight: 18 }]}>
            {HEALTH_NOTE} If you are not sure about your calorie goal, ask them first.
          </Text>
        </GlassCard>
        <GradientButton id="finish-setup" label="Start" icon="checkmark" size="lg" onPress={start} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
