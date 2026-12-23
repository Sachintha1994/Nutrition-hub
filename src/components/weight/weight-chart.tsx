import React, { useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { Txt } from '@/components/ui/text';
import { dayName, shortDate } from '@/components/weight/weight-sheet';
import { Palette } from '@/constants/theme';
import { formatKg, weightChart, type WeightEntry } from '@/lib/weight';

const HEIGHT = 180;
const AXIS_WIDTH = 40;
/** Room for half a dot at each edge. */
const INSET = 8;
/** With more points than this, dots would touch, so only the picked one is drawn. */
const MAX_DOTS = 31;

interface WeightChartProps {
  /** At least one, oldest first. */
  entries: WeightEntry[];
  target: number | null;
  todayKey: string;
}

/** The weight line on the green band. Touch or slide along it to read any day. */
export function WeightChart({ entries, target, todayKey }: WeightChartProps) {
  const [width, setWidth] = useState(0);
  const [pickedKey, setPickedKey] = useState<string | null>(null);

  const { points, ticks, targetY } = weightChart(entries, target);
  const picked = points.find((point) => point.entry.key === pickedKey) ?? points[points.length - 1];
  const px = (x: number) => INSET + x * (width - INSET * 2);
  const py = (y: number) => INSET + (1 - y) * (HEIGHT - INSET * 2);

  const pick = (event: GestureResponderEvent) => {
    const at = event.nativeEvent.locationX;
    const nearest = points.reduce((best, point) =>
      Math.abs(px(point.x) - at) < Math.abs(px(best.x) - at) ? point : best
    );
    setPickedKey(nearest.entry.key);
  };

  const first = entries[0];
  const last = entries[entries.length - 1];
  const summary =
    entries.length > 1
      ? `Weight chart, from ${formatKg(first.kg)} on ${shortDate(first.key)} to ${formatKg(last.kg)} on ${shortDate(last.key)}`
      : `Weight chart, ${formatKg(last.kg)} on ${shortDate(last.key)}`;

  return (
    <View style={{ gap: 12 }}>
      <View>
        <Txt nativeID="picked-weight" variant="title" color={Palette.onBand}>
          {formatKg(picked.entry.kg)}
        </Txt>
        <Txt variant="small" color={Palette.onBandMuted}>
          {dayName(picked.entry.key, todayKey)}
        </Txt>
      </View>

      <View accessible accessibilityRole="image" accessibilityLabel={summary}>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ width: AXIS_WIDTH, height: HEIGHT }}>
            {ticks.map((tick) => (
              <Txt
                key={tick.kg}
                variant="small"
                maxFontSizeMultiplier={1.1}
                color={Palette.onBandMuted}
                style={[styles.tick, { top: py(tick.y) - 9.5 }]}>
                {tick.kg}
              </Txt>
            ))}
          </View>
          <View
            nativeID="weight-chart"
            style={{ flex: 1, height: HEIGHT }}
            onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
            onStartShouldSetResponder={() => true}
            onResponderGrant={pick}
            onResponderMove={pick}>
            {width > 0 && (
              <Svg width={width} height={HEIGHT} pointerEvents="none">
                {ticks.map((tick) => (
                  <Line key={tick.kg} x1={0} x2={width} y1={py(tick.y)} y2={py(tick.y)} stroke="#2A6650" strokeWidth={1} />
                ))}
                {targetY !== null && (
                  <Line
                    x1={0}
                    x2={width}
                    y1={py(targetY)}
                    y2={py(targetY)}
                    stroke={Palette.onBandMuted}
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                  />
                )}
                <Line x1={px(picked.x)} x2={px(picked.x)} y1={0} y2={HEIGHT} stroke={Palette.onBandMuted} strokeWidth={1} />
                <Path
                  d={points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${px(x)} ${py(y)}`).join(' ')}
                  fill="none"
                  stroke={Palette.turmeric}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {points.length <= MAX_DOTS &&
                  points.map(({ entry, x, y }) => (
                    <Circle key={entry.key} cx={px(x)} cy={py(y)} r={4} fill={Palette.turmeric} stroke={Palette.band} strokeWidth={2} />
                  ))}
                <Circle cx={px(picked.x)} cy={py(picked.y)} r={7} fill={Palette.turmeric} stroke={Palette.onBand} strokeWidth={2} />
              </Svg>
            )}
          </View>
        </View>
        {entries.length > 1 && (
          <View style={styles.dates}>
            <Txt variant="small" color={Palette.onBandMuted}>
              {shortDate(first.key)}
            </Txt>
            <Txt variant="small" color={Palette.onBandMuted}>
              {last.key === todayKey ? 'Today' : shortDate(last.key)}
            </Txt>
          </View>
        )}
      </View>
      {targetY !== null && target !== null && (
        <View style={styles.key}>
          <Svg width={26} height={2}>
            <Line x1={0} x2={26} y1={1} y2={1} stroke={Palette.onBandMuted} strokeWidth={1.5} strokeDasharray="6 4" />
          </Svg>
          <Txt variant="small" color={Palette.onBandMuted}>
            Target {formatKg(target)}
          </Txt>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tick: { position: 'absolute', left: 0, right: 8, textAlign: 'right' },
  dates: { flexDirection: 'row', justifyContent: 'space-between', marginLeft: AXIS_WIDTH, marginTop: 6 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
