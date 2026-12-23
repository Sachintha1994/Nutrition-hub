import * as Haptics from 'expo-haptics';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Platform, StyleSheet, View } from 'react-native';

import { BottomSheet } from '@/components/food/bottom-sheet';
import type { LoggedFood } from '@/components/food/food-sheet';
import { MealPicker, Totals } from '@/components/food/sheet-parts';
import { Button, ErrorText, Field, formatNumber, IconButton } from '@/components/ui/kit';
import { Txt } from '@/components/ui/text';
import { PHOTO_NOTE, SCAN_URL } from '@/constants/app';
import { Palette, Radius } from '@/constants/theme';
import { useAppState } from '@/hooks/useAppState';
import { mealTypeAt, type MealType } from '@/lib/dailyLog';
import { scanFood, ScanError, scannedNutrition, type FoodScan, type ScanProblem } from '@/lib/foodScan';
import { parseAmount, type Nutrition } from '@/lib/foodSearch';

const MAX_SIDE = 1024;

/** On Android 9 and older the camera needs the storage permission, which this app blocks. */
const HAS_CAMERA = Platform.OS !== 'android' || Number(Platform.Version) >= 29;

const PROBLEMS: Record<ScanProblem | 'camera' | 'photo' | 'empty', string> = {
  offline: 'Could not reach the scan service. Check your internet connection, or add the food by search.',
  limit: 'Photo scanning has reached its limit for today. Try again tomorrow, or add the food by search.',
  failed: 'The scan did not work this time. Try again, or add the food by search.',
  camera: 'KemaLog may not use the camera. Allow it in your phone’s settings, or choose a photo instead.',
  photo: 'This photo could not be opened. Try another one.',
  empty: 'No food was found in this photo. Try one taken from above, in good light.',
};

type Step =
  | { name: 'choose'; problem?: keyof typeof PROBLEMS }
  | { name: 'scanning'; photo: string }
  | { name: 'review'; photo: string; scan: FoodScan };

interface ScanSheetProps {
  initialMealType: MealType | null;
  onLog: (food: LoggedFood) => void;
  onClose: () => void;
}

/** Shrinks the photo to a JPEG. This also drops its location and other hidden details. */
async function prepare({ uri, width, height }: ImagePicker.ImagePickerAsset): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_SIDE) {
    context.resize(width > height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({ base64: true, compress: 0.8, format: SaveFormat.JPEG });
  if (!base64) throw new Error('No image data');
  return base64;
}

export function ScanSheet({ initialMealType, onLog, onClose }: ScanSheetProps) {
  const { state, setPhotoConsent } = useAppState();
  const [step, setStep] = useState<Step>({ name: 'choose' });
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const start = async (from: 'camera' | 'library') => {
    const controller = new AbortController();
    request.current = controller;
    let problem: keyof typeof PROBLEMS = 'photo';
    try {
      if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        setStep({ name: 'choose', problem: 'camera' });
        return;
      }
      const open = from === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      const picked = await open({ mediaTypes: ['images'] });
      if (picked.canceled || controller.signal.aborted) return;

      const photo = picked.assets[0].uri;
      setStep({ name: 'scanning', photo });
      const jpeg = await prepare(picked.assets[0]);
      // The sheet may have been closed while the photo was being prepared.
      if (controller.signal.aborted) return;
      problem = 'failed';
      const scan = await scanFood(SCAN_URL, jpeg, controller.signal);
      if (controller.signal.aborted) return;
      setStep(scan.foods.length > 0 ? { name: 'review', photo, scan } : { name: 'choose', problem: 'empty' });
    } catch (error) {
      if (controller.signal.aborted) return;
      setStep({ name: 'choose', problem: error instanceof ScanError ? error.problem : problem });
    }
  };

  if (!state.photoConsent) {
    return (
      <BottomSheet title="Before you scan" onClose={onClose}>
        <Txt>{PHOTO_NOTE}</Txt>
        <Txt>Only scan food. Keep people and papers out of the photo. You can turn this off in Settings.</Txt>
        <Button id="scan-agree" label="Agree and continue" onPress={() => setPhotoConsent(true)} />
        <Button label="Not now" look="soft" onPress={onClose} />
      </BottomSheet>
    );
  }

  if (step.name === 'review') {
    return (
      <Review
        photo={step.photo}
        scan={step.scan}
        initialMealType={initialMealType}
        onLog={onLog}
        onRetry={() => setStep({ name: 'choose' })}
        onClose={onClose}
      />
    );
  }

  if (step.name === 'scanning') {
    return (
      <BottomSheet title="Looking at your food" note="This can take a few seconds." onClose={onClose}>
        <Photo uri={step.photo} />
        <ActivityIndicator size="large" color={Palette.band} accessibilityLabel="Scanning" />
      </BottomSheet>
    );
  }

  return (
    <BottomSheet title="Scan a meal" note="Take the photo from above, with the whole plate in view." onClose={onClose}>
      {step.problem && <ErrorText>{PROBLEMS[step.problem]}</ErrorText>}
      {step.problem === 'camera' && Platform.OS !== 'web' && (
        <Button label="Open phone settings" look="soft" onPress={() => Linking.openSettings()} />
      )}
      {HAS_CAMERA && <Button id="scan-camera" label="Take a photo" icon="camera" onPress={() => start('camera')} />}
      <Button id="scan-library" label="Choose a photo" icon="images" look="soft" onPress={() => start('library')} />
    </BottomSheet>
  );
}

interface ReviewProps extends ScanSheetProps {
  photo: string;
  scan: FoodScan;
  onRetry: () => void;
}

/** Nothing is logged until the person has seen the estimate and could correct it. */
function Review({ photo, scan, initialMealType, onLog, onRetry, onClose }: ReviewProps) {
  const [mealType, setMealType] = useState<MealType>(() => initialMealType ?? mealTypeAt(new Date().getHours()));
  const [foods, setFoods] = useState(() =>
    scan.foods.map((food, id) => ({ id, food, grams: String(Math.max(1, Math.round(food.grams))) }))
  );

  const rows = foods.map((row) => ({ ...row, now: scannedNutrition(row.food, parseAmount(row.grams)) }));
  const total = rows.reduce<Nutrition>(
    (sum, { now }) => ({
      calories: sum.calories + now.calories,
      protein: sum.protein + now.protein,
      carbs: sum.carbs + now.carbs,
      fats: sum.fats + now.fats,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );
  const canLog = foods.length > 0 && foods.every(({ grams }) => parseAmount(grams) > 0);

  const log = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onLog({ ...total, name: scan.name, category: 'Photo estimate', portion: 1, mealType });
  };

  return (
    <BottomSheet title={scan.name} note="An estimate from your photo. Correct it before you add it." onClose={onClose}>
      <Photo uri={photo} />
      <Totals total={total} />
      <View style={{ gap: 14 }}>
        {rows.map(({ id, food, grams, now }) => (
          <View key={id} style={styles.food}>
            <View style={{ flex: 1 }}>
              <Field
                id={`scan-food-${id}`}
                label={food.name}
                unit="g"
                keyboardType="decimal-pad"
                selectTextOnFocus
                value={grams}
                error={parseAmount(grams) > 0 ? undefined : 'Enter an amount above 0.'}
                onChangeText={(text) =>
                  setFoods((current) => current.map((row) => (row.id === id ? { ...row, grams: text } : row)))
                }
              />
            </View>
            <Txt variant="strong" style={styles.calories}>
              {formatNumber(now.calories)} kcal
            </Txt>
            <View style={styles.remove}>
              <IconButton
                icon="trash-outline"
                color={Palette.inkMuted}
                background="transparent"
                label={`Remove ${food.name}`}
                onPress={() => setFoods((current) => current.filter((row) => row.id !== id))}
              />
            </View>
          </View>
        ))}
      </View>
      <MealPicker value={mealType} onChange={setMealType} />
      <Button id="confirm-scan" label={`Add ${formatNumber(total.calories)} kcal`} disabled={!canLog} onPress={log} />
      <Button label="Try another photo" look="soft" icon="refresh" onPress={onRetry} />
    </BottomSheet>
  );
}

function Photo({ uri }: { uri: string }) {
  return <Image source={{ uri }} style={styles.photo} resizeMode="cover" accessibilityLabel="Your photo" />;
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 170, borderRadius: Radius.md, backgroundColor: Palette.mist },
  // The label sits above the field, so the calories and the bin line up with the field itself.
  food: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  calories: { minWidth: 76, marginTop: 40, textAlign: 'right' },
  remove: { marginTop: 28 },
});
