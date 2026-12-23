import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { GradientButton } from '@/components/ui/kit';
import { Palette } from '@/constants/theme';

interface ConfirmButtonProps {
  id: string;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  /** What will be lost, shown before the second tap. */
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
}

const RED = [Palette.red, Palette.red] as const;

/** A destructive button that asks once more before it acts. */
export function ConfirmButton({ id, label, icon, question, confirmLabel, onConfirm }: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <GradientButton id={id} label={label} icon={icon} variant="ghost" colors={RED} onPress={() => setAsking(true)} />
    );
  }
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.question} accessibilityLiveRegion="polite">
        {question}
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <GradientButton
          id={`${id}-cancel`}
          label="Cancel"
          variant="ghost"
          style={{ flex: 1 }}
          onPress={() => setAsking(false)}
        />
        <GradientButton
          id={`${id}-confirm`}
          label={confirmLabel}
          colors={RED}
          style={{ flex: 1 }}
          onPress={() => {
            setAsking(false);
            onConfirm();
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  question: { color: Palette.text, fontSize: 13, fontWeight: '600', lineHeight: 19 },
});
