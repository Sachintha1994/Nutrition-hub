import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Animated,
  Dimensions,
  Easing,
  Platform,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

import { NutritionService } from '@/services/nutritionApi';
import { useAppState } from '@/hooks/useAppState';
import { useResponsive } from '@/hooks/use-responsive';
import { FOOD_PRESETS, ANALYSIS_STEPS, DEFAULT_FOOD_IMAGE, FoodItem } from '@/constants/foods';
import {
  Palette,
  Gradients,
  MacroColors,
  MealTypeStyle,
  Radius,
  BottomTabInset,
} from '@/constants/theme';
import {
  ScreenBackground,
  ScreenHeader,
  GlassCard,
  GradientView,
  GradientButton,
  IconBadge,
  SectionHeader,
} from '@/components/ui/kit';

export default function ScanScreen() {
  const { logMeal } = useAppState();
  const router = useRouter();
  const params = useLocalSearchParams<{ presetId?: string }>();
  const r = useResponsive();
  const { fs, sz, isSmall, isTablet, isWide, gutter, maxWidth, colWidth } = r;

  // Core scanner state
  const [scannerMode, setScannerMode] = useState<'idle' | 'scanning' | 'analyzed'>('idle');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [analysisStepIndex, setAnalysisStepIndex] = useState(0);

  // Bottom Sheet Form State
  const [showSheet, setShowSheet] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('breakfast');

  // Search & custom food creation state
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchingApi, setIsSearchingApi] = useState(false);
  const [isCustomMeal, setIsCustomMeal] = useState(false);
  const [customMealName, setCustomMealName] = useState('');

  // Multi-ingredient portion & custom lists
  const [ingredientPortions, setIngredientPortions] = useState<number[]>([]);
  const [activeComponents, setActiveComponents] = useState<FoodItem['components']>([]);

  // Custom ingredient inputs
  const [showAddCustomIngredient, setShowAddCustomIngredient] = useState(false);
  const [newIngredientLabel, setNewIngredientLabel] = useState('');
  const [newIngredientCals, setNewIngredientCals] = useState('');
  const [newIngredientProt, setNewIngredientProt] = useState('');
  const [newIngredientCarbs, setNewIngredientCarbs] = useState('');
  const [newIngredientFats, setNewIngredientFats] = useState('');

  // Animation values
  const laserAnim = useRef(new Animated.Value(0)).current;
  const sheetAnim = useRef(new Animated.Value(Dimensions.get('window').height)).current;
  const reticleScale = useRef(new Animated.Value(1)).current;

  // Camera & Image picker states
  const [permission, requestPermission] = useCameraPermissions();
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [capturedImageUri, setCapturedImageUri] = useState<string | null>(null);
  const cameraRef = useRef<any>(null);

  // Sync state when food is identified
  useEffect(() => {
    if (selectedFood) {
      setActiveComponents([...selectedFood.components]);
      setIngredientPortions(selectedFood.components.map(() => 1.0));
      setCustomMealName(selectedFood.name);
      setIsCustomMeal(selectedFood.id.startsWith('custom_'));
    } else {
      setActiveComponents([]);
      setIngredientPortions([]);
      setIsCustomMeal(false);
    }
  }, [selectedFood]);

  // Catch triggers from preset click
  useEffect(() => {
    if (params.presetId) {
      const match = FOOD_PRESETS.find((f) => f.id === params.presetId);
      if (match) triggerScan(match);
    }
  }, [params.presetId]);

  // Sweep laser loop animation
  useEffect(() => {
    if (scannerMode === 'scanning') {
      laserAnim.setValue(0);
      Animated.loop(
        Animated.sequence([
          Animated.timing(laserAnim, {
            toValue: 1,
            duration: 1500,
            easing: Easing.bezier(0.4, 0, 0.2, 1),
            useNativeDriver: true,
          }),
          Animated.timing(laserAnim, {
            toValue: 0,
            duration: 1500,
            easing: Easing.bezier(0.4, 0, 0.2, 1),
            useNativeDriver: true,
          }),
        ])
      ).start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(reticleScale, {
            toValue: 1.08,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(reticleScale, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      laserAnim.stopAnimation();
      reticleScale.stopAnimation();
    }
  }, [scannerMode]);

  // Slide Bottom Sheet
  useEffect(() => {
    if (showSheet) {
      Animated.spring(sheetAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(sheetAnim, {
        toValue: Dimensions.get('window').height,
        duration: 350,
        easing: Easing.bezier(0.25, 1, 0.5, 1),
        useNativeDriver: true,
      }).start();
    }
  }, [showSheet]);

  const triggerScan = (food: FoodItem) => {
    if (scannerMode === 'scanning') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setScannerMode('scanning');
    setSelectedFood(food);
    setAnalysisStepIndex(0);
    setShowSheet(false);

    const hour = new Date().getHours();
    if (hour < 11) setSelectedMealType('breakfast');
    else if (hour < 16) setSelectedMealType('lunch');
    else if (hour < 21) setSelectedMealType('dinner');
    else setSelectedMealType('snack');

    let currentStep = 0;
    const interval = setInterval(() => {
      currentStep++;
      if (currentStep < ANALYSIS_STEPS.length) {
        setAnalysisStepIndex(currentStep);
      } else {
        clearInterval(interval);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setScannerMode('analyzed');
        setTimeout(() => {
          setShowSheet(true);
        }, 900);
      }
    }, 500);
  };

  const handlePickImage = async () => {
    setIsCameraActive(false);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const pickedUri = result.assets[0].uri;
      setCapturedImageUri(pickedUri);
      const randomPreset = FOOD_PRESETS[Math.floor(Math.random() * FOOD_PRESETS.length)];
      triggerScan({
        ...randomPreset,
        id: 'photo_' + Date.now(),
        name: 'Scanned Meal Photo',
        image: pickedUri,
      });
    }
  };

  const handleStartCamera = async () => {
    setCapturedImageUri(null);
    if (!permission || !permission.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        alert('Camera permission is needed to scan meals in real time!');
        return;
      }
    }
    setIsCameraActive(true);
    setScannerMode('idle');
    setSelectedFood(null);
  };

  const handleTakePhoto = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          skipProcessing: true,
        });
        if (photo && photo.uri) {
          setCapturedImageUri(photo.uri);
          setIsCameraActive(false);
          const randomPreset = FOOD_PRESETS[Math.floor(Math.random() * FOOD_PRESETS.length)];
          triggerScan({
            ...randomPreset,
            id: 'camera_' + Date.now(),
            name: 'Camera Scanned Dish',
            image: photo.uri,
          });
        }
      } catch (err) {
        console.error('Error taking photo:', err);
      }
    }
  };

  const handlePortionChange = (idx: number, delta: number) => {
    const updated = [...ingredientPortions];
    updated[idx] = Math.max(0.1, Number(((updated[idx] ?? 1.0) + delta).toFixed(1)));
    setIngredientPortions(updated);
  };

  const handleDeleteIngredient = (idx: number) => {
    setActiveComponents(activeComponents.filter((_, i) => i !== idx));
    setIngredientPortions(ingredientPortions.filter((_, i) => i !== idx));
  };

  const handleAddIngredient = () => {
    if (!newIngredientLabel.trim() || !newIngredientCals.trim()) {
      alert('Please enter a label and calorie count!');
      return;
    }
    const cals = Math.max(0, parseInt(newIngredientCals) || 0);
    const prot = Math.max(0, parseInt(newIngredientProt) || 0);
    const carbs = Math.max(0, parseInt(newIngredientCarbs) || 0);
    const fats = Math.max(0, parseInt(newIngredientFats) || 0);

    const newComp = {
      label: newIngredientLabel.trim(),
      x: 20 + Math.random() * 50,
      y: 20 + Math.random() * 50,
      w: 30,
      h: 30,
      calories: cals,
      protein: prot,
      carbs: carbs,
      fats: fats,
    };

    setActiveComponents([...activeComponents, newComp]);
    setIngredientPortions([...ingredientPortions, 1.0]);

    setNewIngredientLabel('');
    setNewIngredientCals('');
    setNewIngredientProt('');
    setNewIngredientCarbs('');
    setNewIngredientFats('');
    setShowAddCustomIngredient(false);
  };

  const handleCreateCustomMeal = () => {
    const customFood: FoodItem = {
      id: 'custom_' + Date.now(),
      name: customMealName.trim() || 'Custom Meal',
      category: 'Custom Entry',
      calories: 250,
      protein: 20,
      carbs: 25,
      fats: 8,
      macroType: 'Custom',
      image: capturedImageUri || DEFAULT_FOOD_IMAGE,
      components: [
        { label: 'Base Portion', x: 25, y: 25, w: 50, h: 50, calories: 250, protein: 20, carbs: 25, fats: 8 },
      ],
    };
    setSelectedFood(customFood);
    setIsSearching(false);
    setShowSheet(true);
  };

  const handleSearchDatabase = async () => {
    if (!searchQuery.trim()) return;
    setIsSearchingApi(true);
    try {
      const results = await NutritionService.searchFood(searchQuery);
      if (results && results.length > 0) {
        const top = results[0];
        setSelectedFood({
          id: top.id,
          name: top.name,
          category: top.category || 'General Food',
          calories: top.calories,
          protein: top.protein,
          carbs: top.carbs,
          fats: top.fats,
          macroType: 'Database Result',
          image: top.image || DEFAULT_FOOD_IMAGE,
          components: [
            { label: top.name, x: 20, y: 20, w: 60, h: 60, calories: top.calories, protein: top.protein, carbs: top.carbs, fats: top.fats },
          ],
        });
        setIsSearching(false);
        setShowSheet(true);
      } else {
        alert('No matching items found. Try different search terms or use custom presets!');
      }
    } catch {
      alert('Could not connect to external nutrition database. Presets are always available offline!');
    } finally {
      setIsSearchingApi(false);
    }
  };

  // Live total macros
  let liveCals = 0;
  let liveProt = 0;
  let liveCarbs = 0;
  let liveFats = 0;
  activeComponents.forEach((comp, idx) => {
    const mult = ingredientPortions[idx] ?? 1.0;
    liveCals += comp.calories * mult;
    liveProt += comp.protein * mult;
    liveCarbs += comp.carbs * mult;
    liveFats += comp.fats * mult;
  });
  liveCals = Math.round(liveCals);
  liveProt = Math.round(liveProt);
  liveCarbs = Math.round(liveCarbs);
  liveFats = Math.round(liveFats);

  const handleConfirmLog = () => {
    if (!selectedFood) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    logMeal(
      isCustomMeal ? (customMealName.trim() || selectedFood.name) : selectedFood.name,
      selectedFood.category,
      liveCals,
      liveProt,
      liveCarbs,
      liveFats,
      1.0,
      selectedMealType
    );
    setShowSheet(false);
    setTimeout(() => {
      setScannerMode('idle');
      setSelectedFood(null);
      setIsSearching(false);
      router.push('/');
    }, 350);
  };

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 240],
  });

  const presetCardWidth = isTablet ? colWidth(isWide ? 4 : 3, 14) : sz(160);

  return (
    <View style={styles.root}>
      <ScreenBackground accentA={Palette.cyan} accentB={Palette.violet} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: gutter, maxWidth, paddingBottom: BottomTabInset + 40 },
          ]}
        >
          <ScreenHeader
            eyebrow="Vision AI Intelligence"
            title="Scan & Analyze"
            icon="scan"
            iconColors={Gradients.cool}
          />

          {/* Quick Actions (Camera / Upload) */}
          <View style={styles.controlsRow}>
            <Pressable
              nativeID="scan-live-camera"
              onPress={handleStartCamera}
              style={[
                styles.controlBtn,
                isCameraActive && styles.controlBtnActive
              ]}
            >
              <GradientView colors={Gradients.cool} style={styles.controlIconCircle}>
                <Ionicons name="camera" size={18} color="#04121A" />
              </GradientView>
              <View style={{ flex: 1 }}>
                <Text style={[styles.controlBtnTitle, { fontSize: fs(14) }]}>Live Camera</Text>
                <Text style={[styles.controlBtnSub, { fontSize: fs(11) }]}>Snap with viewport</Text>
              </View>
            </Pressable>

            <Pressable
              nativeID="scan-upload-photo"
              onPress={handlePickImage}
              style={styles.controlBtn}
            >
              <GradientView colors={Gradients.violet} style={styles.controlIconCircle}>
                <Ionicons name="image" size={18} color="#04121A" />
              </GradientView>
              <View style={{ flex: 1 }}>
                <Text style={[styles.controlBtnTitle, { fontSize: fs(14) }]}>Upload Photo</Text>
                <Text style={[styles.controlBtnSub, { fontSize: fs(11) }]}>Pick from gallery</Text>
              </View>
            </Pressable>
          </View>

          {/* Viewfinder Card */}
          <View style={styles.viewfinderCard}>
            <View style={[styles.viewfinderContainer, { height: sz(isTablet ? 320 : 250) }]}>
              {isCameraActive ? (
                <CameraView style={styles.viewfinderImg} ref={cameraRef} facing="back">
                  <Pressable style={styles.cameraShutterOverlay} onPress={handleTakePhoto}>
                    <View style={styles.cameraShutterOuter}>
                      <View style={styles.cameraShutterInner} />
                    </View>
                    <Text style={styles.cameraShutterText}>Tap shutter to capture & scan</Text>
                  </Pressable>
                </CameraView>
              ) : (
                <Image
                  source={{ uri: selectedFood ? selectedFood.image : (capturedImageUri || DEFAULT_FOOD_IMAGE) }}
                  style={styles.viewfinderImg}
                  contentFit="cover"
                  transition={300}
                />
              )}

              {/* Sweeping Laser Effect */}
              {scannerMode === 'scanning' && (
                <Animated.View
                  style={[styles.sweepLaser, { transform: [{ translateY: laserTranslateY }] }]}
                />
              )}

              {/* Reticle Overlay */}
              {(scannerMode === 'idle' || scannerMode === 'scanning') && (
                <Animated.View
                  style={[
                    styles.glowReticle,
                    scannerMode === 'scanning' && styles.glowReticleActive,
                    { transform: [{ scale: reticleScale }] },
                  ]}
                />
              )}

              {/* Identified Component Overlays */}
              {scannerMode === 'analyzed' &&
                selectedFood?.components &&
                selectedFood.components.map((comp, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.boundingBox,
                      {
                        left: `${comp.x}%`,
                        top: `${comp.y}%`,
                        width: `${comp.w}%`,
                        height: `${comp.h}%`,
                      },
                    ]}
                  >
                    <View style={styles.boundingDot} />
                    <View style={styles.boundingTag}>
                      <Text style={styles.boundingTagText}>{comp.label}</Text>
                    </View>
                  </View>
                ))}

              {/* Scanner Status Toast */}
              {scannerMode === 'scanning' && (
                <View style={styles.bannerOverlay}>
                  <ActivityIndicator size="small" color={Palette.cyan} />
                  <Text style={styles.bannerText}>{ANALYSIS_STEPS[analysisStepIndex]}</Text>
                </View>
              )}

              {scannerMode === 'analyzed' && (
                <View style={[styles.bannerOverlay, styles.bannerSuccess]}>
                  <Ionicons name="checkmark-circle" size={18} color={Palette.emerald} />
                  <Text style={[styles.bannerText, { color: '#ffffff' }]}>
                    {selectedFood?.name} identified!
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Quick Simulation Presets */}
          <SectionHeader
            title="Instant Simulation Presets"
            subtitle="Or choose a verified dish to run neural breakdown"
          />

          {isTablet ? (
            <View style={styles.wrapGrid}>
              {FOOD_PRESETS.map((food) => (
                <Pressable
                  key={food.id}
                  style={({ pressed }) => [
                    styles.presetCard,
                    { width: presetCardWidth, height: presetCardWidth * 0.85, transform: [{ scale: pressed ? 0.97 : 1 }] },
                    selectedFood?.id === food.id && styles.presetCardActive,
                  ]}
                  onPress={() => triggerScan(food)}
                >
                  <Image source={{ uri: food.image }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  <GradientView
                    colors={['rgba(6,10,19,0)', 'rgba(6,10,19,0.92)']}
                    start={{ x: 0, y: 0.2 }}
                    end={{ x: 0, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.presetBadge}>
                    <Text style={styles.presetBadgeText}>{food.calories} kcal</Text>
                  </View>
                  <View style={styles.presetInfo}>
                    <Text style={[styles.presetTitle, { fontSize: fs(13) }]} numberOfLines={2}>
                      {food.name}
                    </Text>
                    <Text style={[styles.presetSub, { fontSize: fs(11) }]}>{food.macroType}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -gutter }}
              contentContainerStyle={{ paddingHorizontal: gutter, gap: 12 }}
            >
              {FOOD_PRESETS.map((food) => (
                <Pressable
                  key={food.id}
                  style={({ pressed }) => [
                    styles.presetCard,
                    { width: presetCardWidth, height: presetCardWidth * 1.05, transform: [{ scale: pressed ? 0.97 : 1 }] },
                    selectedFood?.id === food.id && styles.presetCardActive,
                  ]}
                  onPress={() => triggerScan(food)}
                >
                  <Image source={{ uri: food.image }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  <GradientView
                    colors={['rgba(6,10,19,0)', 'rgba(6,10,19,0.92)']}
                    start={{ x: 0, y: 0.2 }}
                    end={{ x: 0, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.presetBadge}>
                    <Text style={styles.presetBadgeText}>{food.calories} kcal</Text>
                  </View>
                  <View style={styles.presetInfo}>
                    <Text style={[styles.presetTitle, { fontSize: fs(13) }]} numberOfLines={2}>
                      {food.name}
                    </Text>
                    <Text style={[styles.presetSub, { fontSize: fs(11) }]}>{food.macroType}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Floating Bottom Sheet Form */}
      {showSheet && selectedFood && (
        <Animated.View
          style={[
            styles.sheetContainer,
            { transform: [{ translateY: sheetAnim }] },
          ]}
        >
          <View style={styles.sheetHandle} />

          <ScrollView
            style={{ maxHeight: Dimensions.get('window').height * 0.72 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24, gap: 16 }}
          >
            {/* Sheet Header */}
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetCategory}>{selectedFood.category}</Text>
                {isCustomMeal ? (
                  <TextInput
                    style={[styles.sheetTitleInput, { fontSize: fs(22) }]}
                    value={customMealName}
                    onChangeText={setCustomMealName}
                    placeholder="Meal name..."
                    placeholderTextColor={Palette.textMuted}
                  />
                ) : (
                  <Text style={[styles.sheetTitle, { fontSize: fs(22) }]}>{selectedFood.name}</Text>
                )}
              </View>
              <Pressable
                hitSlop={10}
                style={styles.sheetCloseBtn}
                onPress={() => setShowSheet(false)}
              >
                <Ionicons name="close" size={20} color={Palette.text} />
              </Pressable>
            </View>

            {/* Quick Correction Search Toggle */}
            {!isSearching ? (
              <View style={styles.correctionBanner}>
                <Text style={styles.correctionText}>Incorrect food identification?</Text>
                <Pressable
                  style={styles.correctionPill}
                  onPress={() => {
                    setIsSearching(true);
                    setSearchQuery('');
                  }}
                >
                  <Ionicons name="search" size={12} color={Palette.cyan} />
                  <Text style={styles.correctionPillText}>Correct it</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.searchPanel}>
                <View style={styles.searchInputRow}>
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search foods (e.g., Grilled Chicken)..."
                    placeholderTextColor={Palette.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoFocus
                  />
                  <Pressable
                    style={styles.searchActionBtn}
                    onPress={handleSearchDatabase}
                    disabled={isSearchingApi}
                  >
                    {isSearchingApi ? (
                      <ActivityIndicator size="small" color="#04121A" />
                    ) : (
                      <Ionicons name="search" size={16} color="#04121A" />
                    )}
                  </Pressable>
                  <Pressable
                    style={styles.customActionBtn}
                    onPress={handleCreateCustomMeal}
                  >
                    <Ionicons name="create" size={16} color={Palette.violet} />
                  </Pressable>
                  <Pressable
                    style={styles.cancelSearchBtn}
                    onPress={() => setIsSearching(false)}
                  >
                    <Text style={styles.cancelSearchText}>Done</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Macronutrients Grid in Sheet */}
            <View style={styles.sheetMacroGrid}>
              <View style={styles.sheetMacroCard}>
                <Text style={[styles.sheetMacroVal, { color: Palette.emerald }]}>{liveCals}</Text>
                <Text style={styles.sheetMacroLabel}>Calories</Text>
              </View>
              <View style={styles.sheetMacroCard}>
                <Text style={[styles.sheetMacroVal, { color: Palette.cyan }]}>{liveProt}g</Text>
                <Text style={styles.sheetMacroLabel}>Protein</Text>
              </View>
              <View style={styles.sheetMacroCard}>
                <Text style={[styles.sheetMacroVal, { color: Palette.amber }]}>{liveCarbs}g</Text>
                <Text style={styles.sheetMacroLabel}>Carbs</Text>
              </View>
              <View style={styles.sheetMacroCard}>
                <Text style={[styles.sheetMacroVal, { color: Palette.pink }]}>{liveFats}g</Text>
                <Text style={styles.sheetMacroLabel}>Fats</Text>
              </View>
            </View>

            {/* Ingredients Editor List */}
            <View style={styles.sheetSectionHeader}>
              <Text style={styles.sheetSectionTitle}>Ingredients Breakdown</Text>
              <Text style={styles.sheetSectionSub}>Fine-tune portions or add items</Text>
            </View>

            <View style={{ gap: 8 }}>
              {activeComponents.map((comp, idx) => {
                const port = ingredientPortions[idx] ?? 1.0;
                const cals = Math.round(comp.calories * port);
                return (
                  <View key={idx} style={styles.ingredientCard}>
                    <Text style={styles.ingredientName} numberOfLines={1}>
                      {comp.label}
                    </Text>
                    <View style={styles.ingredientControls}>
                      <Pressable
                        style={styles.portionBtn}
                        onPress={() => handlePortionChange(idx, -0.1)}
                      >
                        <Text style={styles.portionBtnText}>−</Text>
                      </Pressable>
                      <Text style={styles.portionValue}>{port.toFixed(1)}x</Text>
                      <Pressable
                        style={styles.portionBtn}
                        onPress={() => handlePortionChange(idx, 0.1)}
                      >
                        <Text style={styles.portionBtnText}>+</Text>
                      </Pressable>
                      <Text style={styles.ingredientCalories}>{cals} kcal</Text>
                      <Pressable
                        hitSlop={6}
                        onPress={() => handleDeleteIngredient(idx)}
                      >
                        <Ionicons name="trash-outline" size={15} color={Palette.red} />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Add Custom Ingredient Toggle */}
            {!showAddCustomIngredient ? (
              <Pressable
                style={styles.addIngredientTrigger}
                onPress={() => setShowAddCustomIngredient(true)}
              >
                <Ionicons name="add" size={16} color={Palette.cyan} />
                <Text style={styles.addIngredientTriggerText}>Add Custom Ingredient</Text>
              </Pressable>
            ) : (
              <View style={styles.addIngredientBox}>
                <Text style={styles.addIngredientTitle}>New Ingredient</Text>
                <TextInput
                  style={styles.addInput}
                  placeholder="Ingredient name (e.g. Avocado)"
                  placeholderTextColor={Palette.textMuted}
                  value={newIngredientLabel}
                  onChangeText={setNewIngredientLabel}
                />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    style={[styles.addInput, { flex: 1 }]}
                    placeholder="Calories"
                    placeholderTextColor={Palette.textMuted}
                    keyboardType="numeric"
                    value={newIngredientCals}
                    onChangeText={setNewIngredientCals}
                  />
                  <TextInput
                    style={[styles.addInput, { flex: 1 }]}
                    placeholder="Protein (g)"
                    placeholderTextColor={Palette.textMuted}
                    keyboardType="numeric"
                    value={newIngredientProt}
                    onChangeText={setNewIngredientProt}
                  />
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    style={[styles.addInput, { flex: 1 }]}
                    placeholder="Carbs (g)"
                    placeholderTextColor={Palette.textMuted}
                    keyboardType="numeric"
                    value={newIngredientCarbs}
                    onChangeText={setNewIngredientCarbs}
                  />
                  <TextInput
                    style={[styles.addInput, { flex: 1 }]}
                    placeholder="Fats (g)"
                    placeholderTextColor={Palette.textMuted}
                    keyboardType="numeric"
                    value={newIngredientFats}
                    onChangeText={setNewIngredientFats}
                  />
                </View>
                <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                  <Pressable
                    style={styles.miniCancelBtn}
                    onPress={() => setShowAddCustomIngredient(false)}
                  >
                    <Text style={styles.miniCancelText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={styles.miniAddBtn}
                    onPress={handleAddIngredient}
                  >
                    <Text style={styles.miniAddText}>Add Item</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Select Meal Slot */}
            <View style={{ gap: 8 }}>
              <Text style={styles.sheetSectionTitle}>Select Meal Slot</Text>
              <View style={styles.mealSlotRow}>
                {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((type) => {
                  const meta = MealTypeStyle[type];
                  const active = selectedMealType === type;
                  return (
                    <Pressable
                      key={type}
                      style={[
                        styles.mealSlotBtn,
                        active && { backgroundColor: meta.color, borderColor: meta.color }
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setSelectedMealType(type);
                      }}
                    >
                      <Ionicons
                        name={meta.icon as any}
                        size={15}
                        color={active ? '#04121A' : Palette.textSecondary}
                      />
                      <Text
                        style={[
                          styles.mealSlotText,
                          { color: active ? '#04121A' : Palette.text }
                        ]}
                      >
                        {meta.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Final Action Button */}
            <GradientButton
              id="confirm-log-meal"
              label={`Log ${liveCals} kcal to Hub`}
              icon="checkmark-done"
              size="lg"
              colors={Gradients.primary}
              onPress={handleConfirmLog}
            />
          </ScrollView>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  scrollContent: {
    width: '100%',
    alignSelf: 'center',
    gap: 16,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  controlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Palette.card,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: 14,
  },
  controlBtnActive: {
    borderColor: Palette.cyan,
    backgroundColor: 'rgba(34, 211, 238, 0.08)',
  },
  controlIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlBtnTitle: {
    color: Palette.text,
    fontWeight: '800',
  },
  controlBtnSub: {
    color: Palette.textSecondary,
    fontWeight: '500',
    marginTop: 2,
  },
  viewfinderCard: {
    alignItems: 'center',
  },
  viewfinderContainer: {
    width: '100%',
    borderRadius: Radius.xl,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000000',
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
  },
  viewfinderImg: {
    width: '100%',
    height: '100%',
  },
  cameraShutterOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 20,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  cameraShutterOuter: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 4,
    borderColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  cameraShutterInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#ffffff',
  },
  cameraShutterText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 6,
  },
  sweepLaser: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: Palette.cyan,
    shadowColor: Palette.cyan,
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 4,
  },
  glowReticle: {
    position: 'absolute',
    alignSelf: 'center',
    top: '20%',
    width: 170,
    height: 170,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: Radius.lg,
  },
  glowReticleActive: {
    borderColor: Palette.cyan,
    shadowColor: Palette.cyan,
    shadowOpacity: 0.8,
    shadowRadius: 12,
  },
  boundingBox: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: Palette.cyan,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 211, 238, 0.1)',
  },
  boundingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffffff',
  },
  boundingTag: {
    position: 'absolute',
    bottom: -22,
    backgroundColor: 'rgba(6, 10, 19, 0.85)',
    borderColor: Palette.border,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  boundingTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  bannerOverlay: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    backgroundColor: 'rgba(6, 10, 19, 0.88)',
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerSuccess: {
    borderColor: 'rgba(52, 211, 153, 0.4)',
    backgroundColor: 'rgba(6, 10, 19, 0.94)',
  },
  bannerText: {
    color: Palette.text,
    fontSize: 12,
    fontWeight: '700',
  },
  wrapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  presetCard: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Palette.bgElevated,
    borderWidth: 1,
    borderColor: Palette.border,
    justifyContent: 'flex-end',
  },
  presetCardActive: {
    borderColor: Palette.cyan,
    borderWidth: 2,
  },
  presetBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(6, 10, 19, 0.75)',
    borderColor: 'rgba(52, 211, 153, 0.4)',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  presetBadgeText: {
    color: Palette.emerald,
    fontSize: 11,
    fontWeight: '800',
  },
  presetInfo: {
    padding: 12,
  },
  presetTitle: {
    color: '#ffffff',
    fontWeight: '800',
  },
  presetSub: {
    color: Palette.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  sheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Palette.sheet,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: 20,
    paddingTop: 12,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  sheetHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  sheetCategory: {
    color: Palette.cyan,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sheetTitle: {
    color: Palette.text,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  sheetTitleInput: {
    color: Palette.text,
    fontWeight: '900',
    letterSpacing: -0.5,
    borderBottomWidth: 1.5,
    borderBottomColor: Palette.cyan,
    paddingVertical: 2,
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  correctionBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 211, 238, 0.08)',
    borderColor: 'rgba(34, 211, 238, 0.2)',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  correctionText: {
    color: Palette.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  correctionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(34, 211, 238, 0.15)',
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  correctionPillText: {
    color: Palette.cyan,
    fontSize: 11,
    fontWeight: '800',
  },
  searchPanel: {
    gap: 8,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: Palette.bgElevated,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    color: Palette.text,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  searchActionBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Palette.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customActionBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    borderColor: Palette.violet,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelSearchBtn: {
    paddingHorizontal: 8,
  },
  cancelSearchText: {
    color: Palette.textSecondary,
    fontWeight: '700',
    fontSize: 12,
  },
  sheetMacroGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  sheetMacroCard: {
    flex: 1,
    backgroundColor: Palette.card,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  sheetMacroVal: {
    fontSize: 18,
    fontWeight: '900',
  },
  sheetMacroLabel: {
    color: Palette.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  sheetSectionHeader: {
    marginTop: 4,
  },
  sheetSectionTitle: {
    color: Palette.text,
    fontSize: 14,
    fontWeight: '800',
  },
  sheetSectionSub: {
    color: Palette.textSecondary,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  ingredientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.bgElevated,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  ingredientName: {
    flex: 1,
    color: Palette.text,
    fontSize: 13,
    fontWeight: '700',
  },
  ingredientControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  portionBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  portionBtnText: {
    color: Palette.text,
    fontSize: 15,
    fontWeight: '800',
  },
  portionValue: {
    color: Palette.text,
    fontSize: 12,
    fontWeight: '800',
    minWidth: 26,
    textAlign: 'center',
  },
  ingredientCalories: {
    color: Palette.cyan,
    fontSize: 12,
    fontWeight: '800',
  },
  addIngredientTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(34, 211, 238, 0.3)',
    borderRadius: Radius.md,
    paddingVertical: 11,
    backgroundColor: 'rgba(34, 211, 238, 0.06)',
  },
  addIngredientTriggerText: {
    color: Palette.cyan,
    fontSize: 13,
    fontWeight: '800',
  },
  addIngredientBox: {
    backgroundColor: Palette.bgElevated,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
    gap: 8,
  },
  addIngredientTitle: {
    color: Palette.text,
    fontSize: 13,
    fontWeight: '800',
  },
  addInput: {
    backgroundColor: Palette.card,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.sm,
    color: Palette.text,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
  },
  miniCancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  miniCancelText: {
    color: Palette.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  miniAddBtn: {
    backgroundColor: Palette.cyan,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  miniAddText: {
    color: '#04121A',
    fontSize: 12,
    fontWeight: '800',
  },
  mealSlotRow: {
    flexDirection: 'row',
    gap: 8,
  },
  mealSlotBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Palette.card,
    borderColor: Palette.border,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 10,
  },
  mealSlotText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
