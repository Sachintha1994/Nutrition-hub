import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import { Palette, Radius } from '@/constants/theme';

interface BottomSheetProps {
  title: string;
  /** A line under the title. */
  note?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** A sheet over the whole screen, tab bar included. Android's back button closes it. */
export function BottomSheet({ title, note, onClose, children }: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.header}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="heading" accessibilityRole="header">
                {title}
              </Txt>
              {note ? (
                <Txt variant="small" color={Palette.inkMuted}>
                  {note}
                </Txt>
              ) : null}
            </View>
            <IconButton icon="close" label="Close" onPress={onClose} />
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10, 40, 28, 0.55)' },
  sheet: {
    maxHeight: '90%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    backgroundColor: Palette.paper,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    paddingTop: 20,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 20, paddingBottom: 16 },
  content: { gap: 20, paddingHorizontal: 20, paddingBottom: 8 },
});
