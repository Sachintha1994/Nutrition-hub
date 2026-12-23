import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CornerLeaf } from '@/components/ui/leaf';
import { Fill } from '@/components/ui/motion';
import { Txt } from '@/components/ui/text';
import { BottomTabInset, Fonts, Palette, Radius } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* -------------------------------- Screen --------------------------------- */

interface ScreenProps {
  title: string;
  /** A line above the title. */
  kicker?: string;
  /** Sits to the right of the title. */
  action?: React.ReactNode;
  /** Set when the band has its own leaf. */
  plainBand?: boolean;
  /** More content on the green band, under the title. */
  band?: React.ReactNode;
  children: React.ReactNode;
}

/** A tab screen: a green band at the top, then the white page. */
export function Screen({ title, kicker, action, plainBand, band, children }: ScreenProps) {
  const { gutter, maxWidth } = useResponsive();
  const insets = useSafeAreaInsets();
  const column = { width: '100%', maxWidth, alignSelf: 'center', paddingHorizontal: gutter } as const;

  return (
    <View style={styles.screen}>
      {/* Keeps the pull-down area at the top green. */}
      <View style={styles.pullArea} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[styles.band, { paddingTop: insets.top + 14 }]}>
          {!plainBand && <CornerLeaf />}
          <View style={[column, styles.titleRow]}>
            <View style={{ flex: 1 }}>
              {kicker ? (
                <Txt variant="small" color={Palette.onBandMuted}>
                  {kicker}
                </Txt>
              ) : null}
              <Txt variant="title" color={Palette.onBand} accessibilityRole="header">
                {title}
              </Txt>
            </View>
            {action}
          </View>
          {band}
        </View>
        <View style={styles.page}>
          <View style={[column, { paddingTop: 24, paddingBottom: BottomTabInset + 40, gap: 32 }]}>{children}</View>
        </View>
      </ScrollView>
    </View>
  );
}

/** Puts band content in the same column as the page. */
export function BandColumn({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { gutter, maxWidth } = useResponsive();
  return (
    <View style={[{ width: '100%', maxWidth, alignSelf: 'center', paddingHorizontal: gutter }, style]}>{children}</View>
  );
}

export function Section({
  title,
  note,
  children,
  style,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ gap: 12 }, style]}>
      <View>
        <Txt variant="heading" accessibilityRole="header">
          {title}
        </Txt>
        {note ? (
          <Txt variant="small" color={Palette.inkMuted}>
            {note}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/* -------------------------------- Buttons -------------------------------- */

const buttonLook = {
  primary: { backgroundColor: Palette.band, color: '#FFFFFF' },
  soft: { backgroundColor: Palette.mist, color: Palette.band },
  water: { backgroundColor: Palette.water, color: '#FFFFFF' },
  spice: { backgroundColor: '#B4481B', color: '#FFFFFF' },
  danger: { backgroundColor: Palette.danger, color: '#FFFFFF' },
  dangerSoft: { backgroundColor: Palette.dangerSoft, color: Palette.danger },
} as const;

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  look?: keyof typeof buttonLook;
  disabled?: boolean;
  id?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, icon, look = 'primary', disabled, id, style }: ButtonProps) {
  const { backgroundColor, color } = buttonLook[look];
  return (
    <Pressable
      nativeID={id}
      testID={id}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}>
      {icon && <Ionicons name={icon} size={19} color={color} />}
      <Txt variant="strong" color={color} style={styles.buttonText}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** A round icon button with a 44 point touch area. */
export function IconButton({
  icon,
  label,
  onPress,
  id,
  color = Palette.band,
  background = Palette.mist,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  id?: string;
  color?: string;
  background?: string;
}) {
  return (
    <Pressable
      nativeID={id}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: background, transform: [{ scale: pressed ? 0.92 : 1 }] }]}>
      <Ionicons name={icon} size={20} color={color} />
    </Pressable>
  );
}

/* --------------------------------- Forms --------------------------------- */

interface FieldProps extends TextInputProps {
  id: string;
  label: string;
  /** Shown after the number, such as kcal. */
  unit?: string;
  error?: string;
}

export function Field({ id, label, unit, error, style, ...input }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="small" color={Palette.inkMuted}>
        {label}
      </Txt>
      <View style={[
          styles.field,
          focused && { borderColor: Palette.band },
          error ? { borderColor: Palette.danger } : null,
        ]}>
        <TextInput
          nativeID={id}
          accessibilityLabel={unit ? `${label}, ${unit}` : label}
          placeholderTextColor={Palette.inkMuted}
          style={[styles.input, style]}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...input}
        />
        {unit && (
          <Txt variant="small" color={Palette.inkMuted}>
            {unit}
          </Txt>
        )}
      </View>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <Txt variant="small" color={Palette.danger} accessibilityLiveRegion="polite">
      {children}
    </Txt>
  );
}

/* --------------------------------- Bits ---------------------------------- */

export function Bar({ progress, color, track = Palette.mist }: { progress: number; color: string; track?: string }) {
  return (
    <View style={[styles.bar, { backgroundColor: track }]}>
      <Fill axis="width" progress={progress} style={[styles.barFill, { backgroundColor: color }]} />
    </View>
  );
}

/** 1234 as 1,234. */
export const formatNumber = (value: number) => Math.round(value).toLocaleString('en-US');

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Palette.paper },
  pullArea: { position: 'absolute', top: 0, left: 0, right: 0, height: '40%', backgroundColor: Palette.band },
  band: { overflow: 'hidden', backgroundColor: Palette.band, paddingBottom: 20, gap: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  page: { flex: 1, backgroundColor: Palette.paper },
  button: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: Radius.md,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  buttonText: { flexShrink: 1, textAlign: 'center' },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: '#819187',
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    backgroundColor: Palette.paper,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingVertical: 10,
    color: Palette.ink,
    fontFamily: Fonts.semibold,
    fontSize: 17,
    outlineWidth: 0,
  },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 5 },
});
