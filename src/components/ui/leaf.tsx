import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';

import { Palette } from '@/constants/theme';

/** A cut leaf: it runs off the left edge and ends in a blunt tip on the right. */
const LEAF =
  'M-30 66 C70 30 214 22 300 52 C346 68 374 92 384 118 C376 170 330 222 250 250 C160 280 50 284 -30 268 Z';
const MIDRIB = 'M-30 182 C110 168 270 146 384 118';
/** Tears along the edges, in the direction of the veins. */
const TEARS =
  'M36 20 L52 86 L56 20 Z M318 40 L300 92 L334 52 Z M70 290 L58 236 L88 290 Z M306 240 L282 196 L292 252 Z';

/** Vein pairs along the midrib, each leaning towards the tip. */
const VEINS = Array.from({ length: 17 }, (_, i) => {
  const x = -20 + i * 24;
  const y = 181 - i * i * 0.23;
  return `M${x} ${y} Q${x + 22} ${y - 62} ${x + 62} ${y - 128} M${x} ${y} Q${x + 30} ${y + 58} ${x + 78} ${y + 122}`;
}).join(' ');

/** A banana leaf lying across the green band. Children sit on top of it. */
export function BananaLeaf({ height, children }: { height: number; children?: React.ReactNode }) {
  return (
    <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
      <Svg
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        width="100%"
        height="100%"
        viewBox="0 20 390 270"
        preserveAspectRatio="none">
        <Defs>
          <ClipPath id="leafShape">
            <Path d={LEAF} />
          </ClipPath>
        </Defs>
        <Path d={LEAF} fill={Palette.bandDeep} transform="translate(0 12)" />
        <Path d={LEAF} fill={Palette.leaf} />
        <G clipPath="url(#leafShape)">
          <Path d="M-30 182 C110 168 270 146 384 118 L384 0 L-30 0 Z" fill={Palette.leafLight} />
          <Path d={VEINS} stroke={Palette.band} strokeOpacity={0.16} strokeWidth={2} fill="none" />
          <Path d={TEARS} fill={Palette.band} />
        </G>
        <Path d={MIDRIB} stroke="#BFE0B4" strokeWidth={5} fill="none" />
      </Svg>
      {children}
    </View>
  );
}

/** A white plate whose rim fills with turmeric as `progress` goes from 0 to 1. */
export function Plate({
  size,
  progress,
  over = false,
  children,
}: {
  size: number;
  progress: number;
  over?: boolean;
  children?: React.ReactNode;
}) {
  const p = Math.max(0, Math.min(1, progress || 0));
  const r = 88;
  const length = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg style={StyleSheet.absoluteFill} width={size} height={size} viewBox="0 0 200 206">
        <Circle cx={100} cy={106} r={99} fill={Palette.band} fillOpacity={0.35} />
        <Circle cx={100} cy={100} r={99} fill="#FFFFFF" />
        <Circle cx={100} cy={100} r={r} stroke="#E6EDE8" strokeWidth={13} fill="none" />
        {p > 0 && (
          <Circle
            cx={100}
            cy={100}
            r={r}
            stroke={over ? Palette.paprika : Palette.turmeric}
            strokeWidth={13}
            strokeLinecap="round"
            strokeDasharray={`${length} ${length}`}
            strokeDashoffset={length * (1 - p)}
            transform="rotate(-90 100 100)"
            fill="none"
          />
        )}
        <Circle cx={100} cy={100} r={74} stroke="#E6EDE8" strokeWidth={1.5} fill="#FFFFFF" />
      </Svg>
      {children}
    </View>
  );
}
