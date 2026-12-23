import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui/text';
import { Palette, Radius } from '@/constants/theme';

interface SegmentsProps<T extends string> {
  id: string;
  /** What is being chosen, for screen readers. */
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A choice between a few views, on the green band. */
export function Segments<T extends string>({ id, label, options, value, onChange }: SegmentsProps<T>) {
  return (
    <View style={styles.track} accessibilityRole="tablist" accessibilityLabel={label}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            nativeID={`${id}-${option.value}`}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            style={[styles.segment, selected && styles.selected]}
            onPress={() => {
              Haptics.selectionAsync();
              onChange(option.value);
            }}>
            <Txt variant="strong" maxFontSizeMultiplier={1.3} color={selected ? Palette.band : Palette.onBand}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 3, borderRadius: Radius.pill, backgroundColor: Palette.bandDeep },
  segment: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.pill },
  selected: { backgroundColor: Palette.onBand },
});
