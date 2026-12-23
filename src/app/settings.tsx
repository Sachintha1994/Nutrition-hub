import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ConfirmButton } from '@/components/confirm-button';
import { DIETS } from '@/components/diet-picker';
import { BottomSheet } from '@/components/food/bottom-sheet';
import { GoalsSheet } from '@/components/goals-sheet';
import { Button, ErrorText, formatNumber, Screen, Section } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import { APP_NAME, FOOD_DATA_NOTE, HEALTH_NOTE, PHOTO_NOTE } from '@/constants/app';
import { Palette, Radius } from '@/constants/theme';
import policy from '@/data/privacyPolicy.json';
import { useAppState } from '@/hooks/useAppState';

export default function SettingsScreen() {
  const { state, resetDailyLogs, deleteAllData, setPhotoConsent } = useAppState();
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const { goalCalories, goalProtein, goalCarbs, goalFats, dietType, weight, targetWeight } = state.userProfile;

  return (
    <>
      <Screen title="Settings">
        <Section title="Your goals">
          <View>
            <GoalRow label="Calories a day" value={`${formatNumber(goalCalories)} kcal`} />
            <GoalRow label="Diet" value={DIETS.find((diet) => diet.value === dietType)?.label ?? ''} />
            <GoalRow label="Protein, carbs, fats" value={`${goalProtein}, ${goalCarbs}, ${goalFats} g`} />
            <GoalRow label="Weight now" value={weight ? `${weight} kg` : 'Not set'} />
            <GoalRow label="Target weight" value={targetWeight ? `${targetWeight} kg` : 'Not set'} />
            {weight && targetWeight ? (
              <GoalRow label="To go" value={`${Math.abs(weight - targetWeight).toFixed(1)} kg`} />
            ) : null}
          </View>
          <Button id="open-goals" label="Change goals" icon="pencil" onPress={() => setGoalsOpen(true)} />
        </Section>

        <Section title="Privacy">
          <Txt>{policy.sections[0].body[0]}</Txt>
          <Pressable
            nativeID="open-privacy"
            accessibilityRole="button"
            style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}
            onPress={() => setPolicyOpen(true)}>
            <Txt variant="strong" color={Palette.band} style={{ flex: 1 }}>
              Read the privacy policy
            </Txt>
            <Ionicons name="chevron-forward" size={20} color={Palette.band} />
          </Pressable>
        </Section>

        {state.photoConsent && (
          <Section title="Photo scan">
            <Txt>{PHOTO_NOTE}</Txt>
            <Button
              id="photo-consent-off"
              label="Stop sending photos"
              icon="close"
              look="soft"
              onPress={() => setPhotoConsent(false)}
            />
          </Section>
        )}

        <View style={styles.health}>
          <Txt variant="heading" accessibilityRole="header">
            Health note
          </Txt>
          <Txt>{HEALTH_NOTE}</Txt>
        </View>

        <Section title="Your data">
          <ConfirmButton
            id="reset-daily"
            label="Clear today"
            icon="refresh"
            question="Clear the meals, water and cardio you logged today?"
            confirmLabel="Clear today"
            onConfirm={resetDailyLogs}
          />
          <ConfirmButton
            id="delete-all"
            label="Delete all my data"
            icon="trash-outline"
            question="Delete your profile, goals, history and saved foods from this phone? This cannot be undone."
            confirmLabel="Delete all"
            onConfirm={async () => setDeleteFailed(!(await deleteAllData()))}
          />
          {deleteFailed && <ErrorText>Your data could not be deleted. Please try again.</ErrorText>}
        </Section>

        <Section title="About">
          <Txt>{FOOD_DATA_NOTE}</Txt>
          <Txt variant="small" color={Palette.inkMuted}>
            {APP_NAME} {Constants.expoConfig?.version}
          </Txt>
        </Section>
      </Screen>

      {goalsOpen && <GoalsSheet onClose={() => setGoalsOpen(false)} />}
      {policyOpen && <PrivacySheet onClose={() => setPolicyOpen(false)} />}
    </>
  );
}

function GoalRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.goalRow}>
      <Txt color={Palette.inkMuted}>{label}</Txt>
      <Txt variant="strong" style={{ flexShrink: 1, textAlign: 'right' }}>
        {value}
      </Txt>
    </View>
  );
}

function PrivacySheet({ onClose }: { onClose: () => void }) {
  return (
    <BottomSheet title={policy.title} note={`Last updated: ${policy.updated}`} onClose={onClose}>
      {policy.sections.map((section) => (
        <View key={section.title} style={{ gap: 6 }}>
          <Txt variant="strong">{section.title}</Txt>
          {section.body.map((text) => (
            <Txt key={text}>{text}</Txt>
          ))}
        </View>
      ))}
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(policy.contactUrl)}>
        <Txt variant="strong" color={Palette.water}>
          {policy.contactUrl}
        </Txt>
      </Pressable>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  goalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Palette.line,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    backgroundColor: Palette.mist,
  },
  health: { gap: 8, padding: 18, borderRadius: Radius.lg, backgroundColor: Palette.turmericSoft },
});
