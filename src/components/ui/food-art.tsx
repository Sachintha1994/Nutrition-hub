import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/**
 * Small food drawings on a 64 x 64 canvas. Light comes from the top left, and each
 * drawing sits on the same soft shadow, so any of them can share a row or a leaf.
 */

const plate = (
  <>
    <Circle cx={32} cy={32} r={27} fill="#FFFFFF" />
    <Circle cx={32} cy={32} r={27} fill="none" stroke="#D8E3DB" strokeWidth={1.5} />
    <Circle cx={32} cy={32} r={21} fill="#F1F6F2" />
  </>
);

const bowl = (color: string, shade: string) => (
  <>
    <Path d="M6 31 H58 C58 47 47 57 32 57 C17 57 6 47 6 31 Z" fill={color} />
    <Path d="M58 31 C58 47 47 57 32 57 C28 57 24 56 21 55 C38 54 49 45 50 31 Z" fill={shade} />
    <Rect x={4} y={28.5} width={56} height={5} rx={2.5} fill="#FFFFFF" fillOpacity={0.9} />
  </>
);

const art = {
  /** Milk rice cut in diamonds, with lunu miris. */
  kiribath: (
    <>
      {plate}
      <Path d="M22 20 L34 28 L22 36 L10 28 Z" fill="#FFFDF4" stroke="#DCCFA6" strokeWidth={1.4} strokeLinejoin="round" />
      <Path d="M10 28 L22 36 L22 41 L10 33 Z" fill="#E9DDB6" />
      <Path d="M34 28 L22 36 L22 41 L34 33 Z" fill="#D9CB9C" />
      <Path d="M42 26 L54 34 L42 42 L30 34 Z" fill="#FFFDF4" stroke="#DCCFA6" strokeWidth={1.4} strokeLinejoin="round" />
      <Path d="M30 34 L42 42 L42 47 L30 39 Z" fill="#E9DDB6" />
      <Path d="M54 34 L42 42 L42 47 L54 39 Z" fill="#D9CB9C" />
      <Path d="M31 15 C36 10 46 13 45 19 C44 24 34 24 31 21 C29 19 29 17 31 15 Z" fill="#C7381F" />
      <Circle cx={36} cy={16.5} r={1.4} fill="#F59A6B" />
      <Circle cx={41} cy={19} r={1.2} fill="#F59A6B" />
    </>
  ),
  /** Rice in the middle with dhal, greens and a red curry around it. */
  riceCurry: (
    <>
      {plate}
      <Path d="M12 30 C12 18 22 11 32 11 C34 18 30 27 23 34 C17 36 13 35 12 30 Z" fill="#F2A71B" />
      <Path d="M17 26 C18 20 23 16 28 15" stroke="#FFD25E" strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M34 11 C45 12 53 21 53 31 C46 34 38 31 34 25 C32 20 32 15 34 11 Z" fill="#3E9A55" />
      <Path d="M39 17 L43 22 M45 20 L46 26 M39 23 L45 28" stroke="#8ED08F" strokeWidth={2} strokeLinecap="round" />
      <Path d="M52 34 C51 45 43 53 32 53 C30 46 34 38 41 34 C46 32 50 32 52 34 Z" fill="#B8391C" />
      <Circle cx={42} cy={42} r={4} fill="#E4693C" />
      <Circle cx={36} cy={48} r={2.6} fill="#E4693C" />
      <Path d="M12 36 C14 46 21 53 30 53 C34 47 38 40 36 33 C31 27 18 29 12 36 Z" fill="#FFFFFF" stroke="#DDE3D6" strokeWidth={1.4} />
      <Path d="M19 38 l3 1 M25 35 l3 -1 M24 42 l3 1 M29 39 l3 -1 M27 47 l3 -1 M20 43 l2 2" stroke="#CFC8A8" strokeWidth={1.8} strokeLinecap="round" />
    </>
  ),
  /** An egg hopper: a lacy bowl with an egg in it. */
  hopper: (
    <>
      <Circle cx={32} cy={32} r={27} fill="#C9812F" />
      <Circle cx={32} cy={32} r={24.5} fill="#EDB565" />
      <Circle cx={32} cy={32} r={19} fill="#FBE6BC" />
      <Path d="M20 30 C18 21 29 17 36 20 C45 20 48 29 44 36 C42 45 30 47 25 42 C20 40 18 35 20 30 Z" fill="#FFFFFF" />
      <Circle cx={33} cy={31} r={7.5} fill="#F6A81A" />
      <Circle cx={30.5} cy={28.5} r={2.2} fill="#FFD976" />
      <Circle cx={12} cy={27} r={1.5} fill="#C9812F" />
      <Circle cx={15} cy={43} r={1.5} fill="#C9812F" />
      <Circle cx={48} cy={16} r={1.5} fill="#C9812F" />
      <Circle cx={51} cy={40} r={1.5} fill="#C9812F" />
      <Circle cx={38} cy={54} r={1.5} fill="#C9812F" />
    </>
  ),
  banana: (
    <>
      <Path d="M14 12 C10 34 24 54 50 55 C54 55 56 51 53 49 C36 45 25 32 22 12 C21 8 15 8 14 12 Z" fill="#F0A90F" />
      <Path d="M18 11 C18 32 31 48 53 49 C36 45 25 32 22 12 C21 9 19 9 18 11 Z" fill="#FFD449" />
      <Path d="M24 10 C27 29 38 41 56 42 C60 42 61 38 58 37 C44 34 35 24 32 9 C30 5 24 6 24 10 Z" fill="#F6B91A" />
      <Path d="M28 9 C31 26 42 36 58 37 C44 34 35 24 32 9 C31 6 28 6 28 9 Z" fill="#FFE27A" />
      <Path d="M13 11 C14 5 27 1 33 8 L31 13 C27 9 20 10 17 15 Z" fill="#7A5A1E" />
    </>
  ),
  eggToast: (
    <>
      <Path d="M10 22 C5 13 16 8 32 8 C48 8 59 13 54 22 L54 50 C54 54 52 56 48 56 H16 C12 56 10 54 10 50 Z" fill="#B97432" />
      <Path d="M14 23 C10 16 19 12 32 12 C45 12 54 16 50 23 L50 49 C50 51 49 52 47 52 H17 C15 52 14 51 14 49 Z" fill="#F3D199" />
      <Path d="M17 27 C16 19 25 16 33 17 C43 16 49 22 47 31 C49 42 42 49 32 48 C21 50 15 42 17 27 Z" fill="#86B84A" />
      <Path d="M21 32 C20 24 29 21 35 24 C43 25 45 34 40 39 C35 45 23 42 21 32 Z" fill="#FFFFFF" />
      <Circle cx={32} cy={33} r={6.5} fill="#F6A81A" />
      <Circle cx={30} cy={31} r={2} fill="#FFD976" />
    </>
  ),
  salmonBowl: (
    <>
      <Ellipse cx={20} cy={26} rx={13} ry={9} fill="#5FAE5B" />
      <Ellipse cx={47} cy={27} rx={10} ry={7} fill="#F3E3B5" />
      <Path d="M19 29 C19 15 36 10 47 16 C51 18 50 23 46 25 L38 31 H20 Z" fill="#F47F55" />
      <Path d="M26 28 C27 21 32 16 38 14 M34 29 C35 23 40 19 45 17" stroke="#FFD1BA" strokeWidth={2.4} strokeLinecap="round" fill="none" />
      {bowl('#1F78A8', '#175F87')}
    </>
  ),
  burger: (
    <>
      <Path d="M8 27 C8 15 18 9 32 9 C46 9 56 15 56 27 Z" fill="#DE9138" />
      <Path d="M12 23 C14 16 21 13 28 12" stroke="#F6C27A" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M30 17 l3 1 M39 15 l3 1 M44 21 l3 1 M35 22 l3 0" stroke="#FFF1D6" strokeWidth={2} strokeLinecap="round" />
      <Path d="M6 30 Q11 25 16 30 T27 30 T38 30 T49 30 T58 30 V34 H6 Z" fill="#5FAE5B" />
      <Rect x={7} y={33} width={50} height={8} rx={4} fill="#6E3A1F" />
      <Path d="M9 40 H55 L46 46 L39 41 Z" fill="#FFCB3D" />
      <Rect x={7} y={42} width={50} height={6} rx={3} fill="#5C2E17" />
      <Path d="M8 49 H56 C56 54 53 56 49 56 H15 C11 56 8 54 8 49 Z" fill="#DE9138" />
    </>
  ),
  saladBowl: (
    <>
      <Circle cx={17} cy={24} r={9} fill="#5FAE5B" />
      <Circle cx={32} cy={19} r={11} fill="#4BA76C" />
      <Circle cx={47} cy={24} r={9} fill="#7CC06A" />
      <Circle cx={24} cy={24} r={5.5} fill="#D9412B" />
      <Circle cx={22.5} cy={22.5} r={1.6} fill="#F7A08F" />
      <Circle cx={40} cy={23} r={5.5} fill="#C98B3C" />
      <Circle cx={33} cy={14} r={2.6} fill="#F3E3B5" />
      <Circle cx={50} cy={20} r={2.6} fill="#F3E3B5" />
      {bowl('#DE622B', '#B94C1C')}
    </>
  ),
  pizza: (
    <>
      <Path d="M6 17 C20 5 44 5 58 17 L54 24 C42 15 22 15 10 24 Z" fill="#C97F32" />
      <Path d="M10 23 C22 14 42 14 54 23 L33 58 C32 60 31 60 30 58 Z" fill="#FFCB3D" />
      <Path d="M54 23 L33 58 C32 60 31 60 30 58 L29 56 C40 45 44 32 44 18.5 C48 20 51 21 54 23 Z" fill="#F2B01E" />
      <Circle cx={24} cy={27} r={5} fill="#C7381F" />
      <Circle cx={40} cy={28} r={5} fill="#C7381F" />
      <Circle cx={32} cy={41} r={5} fill="#C7381F" />
      <Path d="M31 25 l3 3 M27 36 l-2 2 M36 48 l-1 3" stroke="#3E9A55" strokeWidth={2.6} strokeLinecap="round" />
    </>
  ),
  caesar: (
    <>
      {plate}
      <Path d="M13 34 C10 22 19 13 28 17 C33 9 47 13 47 23 C56 27 54 41 45 42 C43 52 28 54 24 46 C16 47 11 41 13 34 Z" fill="#6DB85F" />
      <Path d="M19 33 C24 30 28 25 29 20 M44 27 C40 31 38 37 39 43" stroke="#BFE3A6" strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <G transform="rotate(-24 32 33)">
        <Rect x={18} y={24} width={28} height={6} rx={3} fill="#E7A95A" />
        <Rect x={18} y={32} width={28} height={6} rx={3} fill="#D9943F" />
        <Path d="M23 24 v6 M30 24 v6 M37 24 v6 M23 32 v6 M30 32 v6 M37 32 v6" stroke="#8E5219" strokeWidth={1.8} />
      </G>
      <Rect x={21} y={42} width={6} height={6} rx={1.5} fill="#F3D199" />
      <Rect x={43} y={33} width={6} height={6} rx={1.5} fill="#F3D199" />
    </>
  ),
  /** A clay curry pot, for foods the person made. */
  pot: (
    <>
      <Path d="M9 30 H55 C57 44 47 56 32 56 C17 56 7 44 9 30 Z" fill="#B85A2B" />
      <Path d="M55 30 C57 44 47 56 32 56 C28 56 25 55 22 54 C38 53 47 43 47 30 Z" fill="#96441C" />
      <Rect x={5} y={26} width={54} height={6.5} rx={3.2} fill="#D47A45" />
      <Path d="M12 26 C13 17 22 13 32 13 C42 13 51 17 52 26 Z" fill="#C56A36" />
      <Path d="M17 23 C19 19 24 17 28 16.5" stroke="#E9A077" strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <Circle cx={32} cy={11} r={4} fill="#96441C" />
    </>
  ),
} as const;

export type FoodArtName = keyof typeof art;

/** Decorative: the text beside it always names the food or the meal. */
export function FoodArt({ name, size }: { name: FoodArtName; size: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 64 68"
      accessible={false}
      aria-hidden
      importantForAccessibility="no-hide-descendants">
      <Ellipse cx={34} cy={60} rx={23} ry={6} fill="#0A2A1D" fillOpacity={0.22} />
      {art[name]}
    </Svg>
  );
}
