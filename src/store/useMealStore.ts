import { create } from 'zustand';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type DietaryPref = 'vegetarian' | 'vegan' | 'gluten-free' | 'fast';

export interface MealLocation {
  id: string;
  name: string;
  walkMinutes: number;
  recommended?: boolean;
  tags: DietaryPref[];
  rating: number;
}

export interface MealPlan {
  id: string;
  mealType: MealType;
  dayOfWeek: number; // 0=Mon...6=Sun
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  location?: string;
  completed: boolean;
  context?: string;
}

export interface MealRecommendation {
  id: string;
  mealType: MealType;
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  context: string;
  locations: MealLocation[];
}

export const mealLocations: MealLocation[] = [
  { id: 'ml1', name: 'Student Union Dining Hall', walkMinutes: 5, recommended: true, tags: ['vegetarian', 'vegan'], rating: 4.2 },
  { id: 'ml2', name: 'Subway', walkMinutes: 7, tags: ['vegetarian', 'fast'], rating: 3.8 },
  { id: 'ml3', name: 'Campus Café', walkMinutes: 3, tags: ['vegetarian', 'fast', 'gluten-free'], rating: 4.0 },
  { id: 'ml4', name: 'Green Bowl', walkMinutes: 10, tags: ['vegetarian', 'vegan', 'gluten-free'], rating: 4.5 },
  { id: 'ml5', name: 'Quick Bites', walkMinutes: 2, tags: ['fast'], rating: 3.5 },
];

export const mealTypeConfig: Record<MealType, { label: string; emoji: string; color: string; bgColor: string }> = {
  breakfast: { label: 'Breakfast', emoji: '🌅', color: 'text-accent', bgColor: 'bg-accent/10' },
  lunch: { label: 'Lunch', emoji: '🍴', color: 'text-cal-green', bgColor: 'bg-cal-green/10' },
  dinner: { label: 'Dinner', emoji: '🌙', color: 'text-cal-purple', bgColor: 'bg-cal-purple/10' },
  snack: { label: 'Snack', emoji: '🍎', color: 'text-cal-orange', bgColor: 'bg-cal-orange/10' },
};

// Generate AI recommendations based on schedule gaps
export function generateMealRecommendations(): MealRecommendation[] {
  return [
    {
      id: 'rec1',
      mealType: 'breakfast',
      startHour: 7,
      startMin: 15,
      endHour: 7,
      endMin: 45,
      context: '30 min before your first class',
      locations: mealLocations.filter(l => l.tags.includes('fast')),
    },
    {
      id: 'rec2',
      mealType: 'lunch',
      startHour: 11,
      startMin: 0,
      endHour: 11,
      endMin: 45,
      context: '45-minute gap between Chemistry Lab and Study block',
      locations: mealLocations.slice(0, 4),
    },
    {
      id: 'rec3',
      mealType: 'dinner',
      startHour: 18,
      startMin: 0,
      endHour: 18,
      endMin: 45,
      context: 'After your last class — perfect wind-down time',
      locations: mealLocations,
    },
  ];
}

interface MealState {
  mealPlans: MealPlan[];
  dietaryPrefs: DietaryPref[];
  hydrationReminder: boolean;
  mealReminderMin: number;
  addMealPlan: (plan: MealPlan) => void;
  removeMealPlan: (id: string) => void;
  toggleMealComplete: (id: string) => void;
  setDietaryPrefs: (prefs: DietaryPref[]) => void;
  toggleDietaryPref: (pref: DietaryPref) => void;
  setHydrationReminder: (v: boolean) => void;
  setMealReminderMin: (v: number) => void;
}

const defaultPlans: MealPlan[] = [
  { id: 'mp1', mealType: 'breakfast', dayOfWeek: 0, startHour: 7, startMin: 15, endHour: 7, endMin: 45, location: 'Campus Café', completed: true, context: 'Quick breakfast before Physics' },
  { id: 'mp2', mealType: 'lunch', dayOfWeek: 0, startHour: 11, startMin: 0, endHour: 11, endMin: 45, location: 'Student Union Dining Hall', completed: false, context: 'Gap after Chemistry Lab' },
  { id: 'mp3', mealType: 'dinner', dayOfWeek: 0, startHour: 18, startMin: 0, endHour: 18, endMin: 45, location: 'Green Bowl', completed: false, context: 'After office hours' },
  { id: 'mp4', mealType: 'breakfast', dayOfWeek: 1, startHour: 8, startMin: 0, endHour: 8, endMin: 30, location: 'Quick Bites', completed: true },
  { id: 'mp5', mealType: 'lunch', dayOfWeek: 1, startHour: 12, startMin: 0, endHour: 12, endMin: 45, location: 'Subway', completed: true },
  { id: 'mp6', mealType: 'dinner', dayOfWeek: 1, startHour: 18, startMin: 30, endHour: 19, endMin: 15, location: 'Student Union Dining Hall', completed: false },
  { id: 'mp7', mealType: 'lunch', dayOfWeek: 2, startHour: 11, startMin: 30, endHour: 12, endMin: 15, location: 'Campus Café', completed: false },
  { id: 'mp8', mealType: 'dinner', dayOfWeek: 2, startHour: 18, startMin: 0, endHour: 18, endMin: 45, completed: false },
  { id: 'mp9', mealType: 'lunch', dayOfWeek: 3, startHour: 12, startMin: 0, endHour: 12, endMin: 45, completed: false },
  { id: 'mp10', mealType: 'lunch', dayOfWeek: 4, startHour: 11, startMin: 30, endHour: 12, endMin: 30, completed: false },
];

export const useMealStore = create<MealState>((set) => ({
  mealPlans: defaultPlans,
  dietaryPrefs: [],
  hydrationReminder: true,
  mealReminderMin: 15,
  addMealPlan: (plan) => set((s) => ({ mealPlans: [...s.mealPlans, plan] })),
  removeMealPlan: (id) => set((s) => ({ mealPlans: s.mealPlans.filter((p) => p.id !== id) })),
  toggleMealComplete: (id) =>
    set((s) => ({
      mealPlans: s.mealPlans.map((p) =>
        p.id === id ? { ...p, completed: !p.completed } : p
      ),
    })),
  setDietaryPrefs: (prefs) => set({ dietaryPrefs: prefs }),
  toggleDietaryPref: (pref) =>
    set((s) => ({
      dietaryPrefs: s.dietaryPrefs.includes(pref)
        ? s.dietaryPrefs.filter((p) => p !== pref)
        : [...s.dietaryPrefs, pref],
    })),
  setHydrationReminder: (v) => set({ hydrationReminder: v }),
  setMealReminderMin: (v) => set({ mealReminderMin: v }),
}));
