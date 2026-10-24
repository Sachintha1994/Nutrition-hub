export interface FoodComponent {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  macroType: string;
  image: string;
  components: FoodComponent[];
}

export const FOOD_PRESETS: FoodItem[] = [
  {
    id: 'avocado_toast',
    name: 'Avocado Toast & Eggs',
    category: 'Healthy Breakfast',
    calories: 420,
    protein: 18,
    carbs: 36,
    fats: 22,
    macroType: 'Balanced',
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=600&q=80',
    components: [
      { label: 'Poached Eggs (2)', x: 15, y: 25, w: 32, h: 32, calories: 140, protein: 12, carbs: 1, fats: 10 },
      { label: 'Avocado Mash', x: 45, y: 20, w: 42, h: 35, calories: 160, protein: 2, carbs: 9, fats: 12 },
      { label: 'Sourdough Toast (1 slice)', x: 20, y: 55, w: 65, h: 35, calories: 120, protein: 4, carbs: 26, fats: 0 }
    ]
  },
  {
    id: 'salmon_salad',
    name: 'Grilled Salmon Quinoa Bowl',
    category: 'High Protein Lunch',
    calories: 580,
    protein: 42,
    carbs: 28,
    fats: 32,
    macroType: 'High Protein',
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80',
    components: [
      { label: 'Grilled Salmon (150g)', x: 12, y: 15, w: 50, h: 42, calories: 310, protein: 34, carbs: 0, fats: 18 },
      { label: 'Steamed Quinoa (100g)', x: 42, y: 50, w: 45, h: 38, calories: 120, protein: 4, carbs: 21, fats: 2 },
      { label: 'Olive Oil Avocado Dress', x: 10, y: 62, w: 30, h: 28, calories: 150, protein: 4, carbs: 7, fats: 12 }
    ]
  },
  {
    id: 'cheeseburger',
    name: 'Classic Double Cheeseburger',
    category: 'Cheat Meal / Dinner',
    calories: 820,
    protein: 48,
    carbs: 45,
    fats: 48,
    macroType: 'High Fat',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
    components: [
      { label: 'Double Beef Patties', x: 10, y: 32, w: 78, h: 36, calories: 460, protein: 38, carbs: 0, fats: 34 },
      { label: 'Cheddar Cheese Slice (2)', x: 15, y: 25, w: 68, h: 12, calories: 180, protein: 8, carbs: 1, fats: 14 },
      { label: 'Brioche Bun', x: 5, y: 5, w: 88, h: 22, calories: 180, protein: 2, carbs: 44, fats: 0 }
    ]
  },
  {
    id: 'quinoa_bowl',
    name: 'Mediterranean Salad Bowl',
    category: 'Vegan Lunch',
    calories: 390,
    protein: 12,
    carbs: 52,
    fats: 16,
    macroType: 'High Carb',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80',
    components: [
      { label: 'Hummus & Falafel (3)', x: 15, y: 15, w: 38, h: 38, calories: 180, protein: 6, carbs: 18, fats: 9 },
      { label: 'Chickpeas & Quinoa', x: 50, y: 22, w: 38, h: 42, calories: 150, protein: 4, carbs: 30, fats: 2 },
      { label: 'Cherry Tomatoes & Greens', x: 22, y: 58, w: 55, h: 32, calories: 60, protein: 2, carbs: 4, fats: 5 }
    ]
  },
  {
    id: 'pizza',
    name: 'Gourmet Pepperoni Pizza Slice',
    category: 'Casual Dinner',
    calories: 340,
    protein: 14,
    carbs: 38,
    fats: 15,
    macroType: 'Balanced',
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80',
    components: [
      { label: 'Mozzarella & Pepperoni', x: 25, y: 15, w: 55, h: 48, calories: 180, protein: 8, carbs: 2, fats: 15 },
      { label: 'Woodfired Crust', x: 8, y: 5, w: 84, h: 84, calories: 160, protein: 6, carbs: 36, fats: 0 }
    ]
  },
  {
    id: 'caesar_salad',
    name: 'Grilled Chicken Caesar Salad',
    category: 'Keto Friendly Lunch',
    calories: 450,
    protein: 34,
    carbs: 10,
    fats: 30,
    macroType: 'High Protein',
    image: 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=600&q=80',
    components: [
      { label: 'Grilled Chicken (120g)', x: 15, y: 20, w: 48, h: 36, calories: 190, protein: 28, carbs: 0, fats: 8 },
      { label: 'Parmesan & Croutons', x: 50, y: 48, w: 38, h: 32, calories: 110, protein: 4, carbs: 8, fats: 6 },
      { label: 'Creamy Caesar Dress', x: 25, y: 58, w: 32, h: 28, calories: 150, protein: 2, carbs: 2, fats: 16 }
    ]
  }
];

export const ANALYSIS_STEPS = [
  'Initializing neural vision models...',
  'Detecting meal boundaries & portion depth...',
  'Parsing nutritional density indexes...',
  'Calibrating active macronutrients volume...',
  'AI Analysis successfully verified!'
];

export const DEFAULT_FOOD_IMAGE =
  'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800&q=80';
