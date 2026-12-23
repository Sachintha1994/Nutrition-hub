import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';

import { ConfirmButton } from '@/components/confirm-button';
import { BottomSheet } from '@/components/food/bottom-sheet';
import { formStyles } from '@/components/food/styles';
import { GlassCard, GradientButton, ScreenBackground, ScreenHeader, SectionHeader } from '@/components/ui/kit';
import { APP_NAME, FOOD_DATA_NOTE, HEALTH_NOTE } from '@/constants/app';
import { BottomTabInset, Palette } from '@/constants/theme';
import policy from '@/data/privacyPolicy.json';
import { useResponsive } from '@/hooks/use-responsive';
import { useAppState } from '@/hooks/useAppState';

export default function SettingsScreen() {
  const { resetDailyLogs, deleteAllData } = useAppState();
  const { gutter, maxWidth } = useResponsive();
  const [policyOpen, setPolicyOpen] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: Palette.bg }}>
      <ScreenBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            width: '100%',
            maxWidth,
            alignSelf: 'center',
            paddingHorizontal: gutter,
            paddingBottom: BottomTabInset + 40,
            gap: 22,
          }}>
          <ScreenHeader eyebrow={APP_NAME} title="Settings" icon="settings" />

          <View>
            <SectionHeader title="Privacy" />
            <GlassCard style={{ gap: 14 }}>
              <Text style={styles.body}>{policy.sections[0].body[0]}</Text>
              <GradientButton
                id="open-privacy"
                label="Read the privacy policy"
                icon="shield-checkmark-outline"
                variant="ghost"
                onPress={() => setPolicyOpen(true)}
              />
            </GlassCard>
          </View>

          <View>
            <SectionHeader title="Your data" />
            <GlassCard style={{ gap: 14 }}>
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
              {deleteFailed && (
                <Text style={formStyles.error}>Your data could not be deleted. Please try again.</Text>
              )}
            </GlassCard>
          </View>

          <View>
            <SectionHeader title="Health note" />
            <GlassCard>
              <Text style={styles.body}>{HEALTH_NOTE}</Text>
            </GlassCard>
          </View>

          <View>
            <SectionHeader title="About" />
            <GlassCard style={{ gap: 10 }}>
              <Text style={styles.body}>{FOOD_DATA_NOTE}</Text>
              <Text style={formStyles.hint}>
                {APP_NAME} {Constants.expoConfig?.version}
              </Text>
            </GlassCard>
          </View>
        </ScrollView>
      </SafeAreaView>

      {policyOpen && <PrivacySheet onClose={() => setPolicyOpen(false)} />}
    </View>
  );
}

function PrivacySheet({ onClose }: { onClose: () => void }) {
  const { fs } = useResponsive();
  return (
    <BottomSheet onClose={onClose}>
      <View style={formStyles.row}>
        <Text style={[formStyles.title, { flex: 1, fontSize: fs(22) }]}>{policy.title}</Text>
        <Pressable style={formStyles.closeButton} hitSlop={8} onPress={onClose} accessibilityLabel="Close">
          <Ionicons name="close" size={20} color={Palette.text} />
        </Pressable>
      </View>
      <Text style={formStyles.hint}>Last updated: {policy.updated}</Text>
      {policy.sections.map((section) => (
        <View key={section.title} style={{ gap: 6 }}>
          <Text style={formStyles.sectionTitle}>{section.title}</Text>
          {section.body.map((text) => (
            <Text key={text} style={styles.body}>
              {text}
            </Text>
          ))}
        </View>
      ))}
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(policy.contactUrl)}>
        <Text style={styles.link}>{policy.contactUrl}</Text>
      </Pressable>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { color: Palette.textSecondary, fontSize: 14, fontWeight: '500', lineHeight: 21 },
  link: { color: Palette.emerald, fontSize: 14, fontWeight: '700' },
});
