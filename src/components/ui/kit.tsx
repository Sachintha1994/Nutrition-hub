import React, { useId } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Circle,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { Palette, Gradients, Radius } from '@/constants/theme';
import { useResponsive } from '@/hooks/use-responsive';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type GradientColors = readonly string[];

const useSvgId = (prefix: string) => prefix + useId().replace(/[^a-zA-Z0-9]/g, '');

/* -------------------------------------------------------------------------- */
/*                                 Gradients                                  */
/* -------------------------------------------------------------------------- */

interface GradientViewProps {
  colors: GradientColors;
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  opacity?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/** A View with an SVG linear gradient background (works universally on all platforms). */
export function GradientView({
  colors,
  start = { x: 0, y: 0 },
  end = { x: 1, y: 1 },
  opacity = 1,
  style,
  children,
}: GradientViewProps) {
  const id = useSvgId('lg');
  return (
    <View style={[styles.clip, style]}>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none" width="100%" height="100%">
        <Defs>
          <LinearGradient
            id={id}
            x1={`${start.x * 100}%`}
            y1={`${start.y * 100}%`}
            x2={`${end.x * 100}%`}
            y2={`${end.y * 100}%`}>
            {colors.map((c, i) => (
              <Stop
                key={i}
                offset={colors.length === 1 ? 0 : i / (colors.length - 1)}
                stopColor={c}
                stopOpacity={opacity}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {children}
    </View>
  );
}

/** Full-screen deep luxury backdrop with subtle ambient light accents */
export function ScreenBackground({
  accentA = Palette.emerald,
  accentB = Palette.cyan,
}: {
  accentA?: string;
  accentB?: string;
}) {
  const a = useSvgId('glowA');
  const b = useSvgId('glowB');
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: Palette.bg }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          {/* Top subtle ambient bloom */}
          <RadialGradient id={a} cx="25%" cy="0%" rx="80%" ry="45%">
            <Stop offset="0" stopColor={accentA} stopOpacity={0.14} />
            <Stop offset="50%" stopColor={accentA} stopOpacity={0.05} />
            <Stop offset="100%" stopColor={Palette.bg} stopOpacity={0} />
          </RadialGradient>
          {/* Bottom diagonal accent bloom */}
          <RadialGradient id={b} cx="90%" cy="40%" rx="70%" ry="45%">
            <Stop offset="0" stopColor={accentB} stopOpacity={0.10} />
            <Stop offset="60%" stopColor={accentB} stopOpacity={0.03} />
            <Stop offset="100%" stopColor={Palette.bg} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={Palette.bg} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${a})`} />
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${b})`} />
      </Svg>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Cards                                    */
/* -------------------------------------------------------------------------- */

interface GlassCardProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Optional tinted gradient wash behind the glass. */
  tint?: GradientColors;
  tintOpacity?: number;
  padded?: boolean;
}

export function GlassCard({ children, style, tint, tintOpacity = 0.08, padded = true }: GlassCardProps) {
  const { isSmall } = useResponsive();
  const padding = padded ? (isSmall ? 14 : 18) : 0;
  if (tint) {
    return (
      <GradientView
        colors={tint}
        opacity={tintOpacity}
        style={[styles.card, { padding }, style]}>
        {children}
      </GradientView>
    );
  }
  return <View style={[styles.card, { padding }, style]}>{children}</View>;
}

/* -------------------------------------------------------------------------- */
/*                                  Buttons                                   */
/* -------------------------------------------------------------------------- */

interface GradientButtonProps {
  label: string;
  icon?: IconName;
  onPress?: () => void;
  colors?: GradientColors;
  variant?: 'solid' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  textColor?: string;
  id?: string;
}

export function GradientButton({
  label,
  icon,
  onPress,
  colors = Gradients.primary,
  variant = 'solid',
  size = 'md',
  style,
  textColor,
  id,
}: GradientButtonProps) {
  const { fs } = useResponsive();
  const padV = size === 'sm' ? 8 : size === 'lg' ? 15 : 11;
  const fontSize = fs(size === 'sm' ? 12 : size === 'lg' ? 15 : 13);
  const color = textColor ?? (variant === 'solid' ? '#04121A' : colors[0]);

  const content = (
    <View style={[styles.btnInner, { paddingVertical: padV }]}>
      {icon && <Ionicons name={icon} size={fontSize + 3} color={color} />}
      <Text style={[styles.btnText, { fontSize, color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );

  return (
    <Pressable
      nativeID={id}
      testID={id}
      accessibilityRole="button"
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.97 : 1 }], opacity: pressed ? 0.92 : 1 }, style]}>
      {variant === 'solid' ? (
        <GradientView colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
          {content}
        </GradientView>
      ) : (
        <View style={[styles.btn, { borderWidth: 1, borderColor: colors[0] + '40', backgroundColor: colors[0] + '12' }]}>
          {content}
        </View>
      )}
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Progress Ring                                */
/* -------------------------------------------------------------------------- */

interface ProgressRingProps {
  size: number;
  stroke?: number;
  progress: number;
  colors?: GradientColors;
  trackColor?: string;
  children?: React.ReactNode;
}

export function ProgressRing({
  size,
  stroke = 12,
  progress,
  colors = Gradients.primary,
  trackColor = 'rgba(255,255,255,0.06)',
  children,
}: ProgressRingProps) {
  const id = useSvgId('ring');
  const p = Math.max(0, Math.min(1, progress || 0));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const center = size / 2;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
            {colors.map((col, i) => (
              <Stop key={i} offset={colors.length === 1 ? 0 : i / (colors.length - 1)} stopColor={col} />
            ))}
          </LinearGradient>
        </Defs>
        <Circle cx={center} cy={center} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
        {p > 0 && (
          <Circle
            cx={center}
            cy={center}
            r={r}
            stroke={`url(#${id})`}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={c * (1 - p)}
            strokeLinecap="round"
            transform={`rotate(-90 ${center} ${center})`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Headers & Labels                              */
/* -------------------------------------------------------------------------- */

export function ScreenHeader({
  eyebrow,
  title,
  icon,
  iconColors = Gradients.primary,
  right,
}: {
  eyebrow: string;
  title: string;
  icon?: IconName;
  iconColors?: GradientColors;
  right?: React.ReactNode;
}) {
  const { fs, sz } = useResponsive();
  const badge = sz(44);
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.eyebrow, { fontSize: fs(11) }]} numberOfLines={1}>
          {eyebrow}
        </Text>
        <Text style={[styles.title, { fontSize: fs(28) }]} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
      </View>
      {right ??
        (icon && (
          <GradientView colors={iconColors} style={[styles.headerBadge, { width: badge, height: badge, borderRadius: badge / 2 }]}>
            <Ionicons name={icon} size={badge * 0.46} color="#04121A" />
          </GradientView>
        ))}
    </View>
  );
}

export function SectionHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  const { fs } = useResponsive();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionTitle, { fontSize: fs(17) }]}>{title}</Text>
        {subtitle ? <Text style={[styles.sectionSubtitle, { fontSize: fs(12) }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function IconBadge({
  icon,
  color,
  size = 36,
  solid = false,
}: {
  icon: IconName;
  color: string;
  size?: number;
  solid?: boolean;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: solid ? color : color + '1A',
        borderWidth: 1,
        borderColor: color + '35',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Ionicons name={icon} size={size * 0.5} color={solid ? '#04121A' : color} />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Segmented Control                              */
/* -------------------------------------------------------------------------- */

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: readonly { key: T; label: string; icon: IconName }[];
  value: T;
  onChange: (key: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { fs, isSmall } = useResponsive();
  return (
    <View style={[styles.segment, style]}>
      {options.map((opt) => {
        const active = opt.key === value;
        const inner = (
          <View style={styles.segmentInner}>
            {!isSmall && (
              <Ionicons name={opt.icon} size={fs(14)} color={active ? '#04121A' : Palette.textSecondary} />
            )}
            <Text
              maxFontSizeMultiplier={1.3}
              style={[styles.segmentText, { fontSize: fs(13), color: active ? '#04121A' : Palette.textSecondary }]}
              numberOfLines={1}>
              {opt.label}
            </Text>
          </View>
        );
        return (
          <Pressable
            key={opt.key}
            nativeID={`segment-${opt.key}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={{ flex: 1 }}
            onPress={() => {
              Haptics.selectionAsync();
              onChange(opt.key);
            }}>
            {active ? (
              <GradientView colors={Gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.segmentBtn}>
                {inner}
              </GradientView>
            ) : (
              <View style={styles.segmentBtn}>{inner}</View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
  card: {
    backgroundColor: Palette.card,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 3,
  },
  btn: {
    borderRadius: Radius.md,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
  },
  btnText: {
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 6,
    paddingBottom: 16,
  },
  eyebrow: {
    color: Palette.textSecondary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  title: {
    color: Palette.text,
    fontWeight: '900',
    letterSpacing: -0.8,
    marginTop: 2,
  },
  headerBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 6,
    marginBottom: 10,
    gap: 12,
  },
  sectionTitle: {
    color: Palette.text,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    color: Palette.textSecondary,
    fontWeight: '500',
    marginTop: 2,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(21, 28, 44, 0.85)',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  segmentBtn: {
    borderRadius: Radius.pill,
  },
  segmentInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 4,
  },
  segmentText: {
    fontWeight: '700',
  },
});
