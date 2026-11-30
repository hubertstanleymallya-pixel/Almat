import type { Nutrients, Unit } from "./foods";
import type { ActivityLevel, Goal } from "./calc";
import type { Equipment } from "./exercises";

export type MealSlot = "breakfast" | "morning-snack" | "lunch" | "afternoon-snack" | "dinner" | "evening-snack" | "drinks";
export const MEAL_SLOTS: { id: MealSlot; label: string; sw: string }[] = [
  { id: "breakfast", label: "Breakfast", sw: "Kifungua kinywa" },
  { id: "morning-snack", label: "Morning snack", sw: "Kitafunio cha asubuhi" },
  { id: "lunch", label: "Lunch", sw: "Chakula cha mchana" },
  { id: "afternoon-snack", label: "Afternoon snack", sw: "Kitafunio cha mchana" },
  { id: "dinner", label: "Dinner", sw: "Chakula cha jioni" },
  { id: "evening-snack", label: "Evening snack", sw: "Kitafunio cha usiku" },
  { id: "drinks", label: "Drinks", sw: "Vinywaji" },
];

export type NutritionSource = "reference-table" | "ai-estimate" | "open-food-facts" | "user-entered";

export type MealItem = {
  id: string;
  name: string;
  foodId?: string;
  qty: number;
  unit: Unit;
  grams: number;
  per100: Nutrients; // basis used for the deterministic calculation
  source: NutritionSource;
  confidence?: number; // 0–1, AI recognition only
  note?: string;
};

export type Meal = {
  id: string;
  day: string; // YYYY-MM-DD local
  slot: MealSlot;
  items: MealItem[];
  createdAt: number;
  updatedAt: number;
  method: "manual" | "photo" | "text" | "voice" | "barcode" | "label" | "duplicate";
};

export type WaterEntry = { id: string; day: string; ml: number; at: number };

export type ActivityRecord = {
  id: string;
  day: string;
  activityId: string;
  name: string;
  minutes: number;
  kcalActive: number;
  kcalGross: number;
  source: "manual-estimate" | "workout" | "device";
  at: number;
};

export type WorkoutSession = {
  id: string;
  day: string;
  title: string;
  plannedMinutes: number;
  actualSeconds: number;
  exercises: { id: string; name: string; completed: boolean; skipped: boolean }[];
  rpe?: number; // 1–10
  feedback?: "too-easy" | "just-right" | "too-hard" | "pain";
  kcalActive: number;
  at: number;
};

export type Sex = "male" | "female" | "unspecified";

export type Profile = {
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg?: number;
  units: "metric" | "imperial";
  experience: "beginner" | "intermediate" | "advanced";
  activity: ActivityLevel;
  sports: string[];
  equipment: Equipment[];
  diet: string[]; // vegetarian, vegan, halal …
  allergies: string;
  limitations: ("knees" | "back" | "shoulders" | "wrists")[];
  location: "home" | "gym" | "outdoors";
  workoutMinutes: number;
  wake: string; // "06:30"
  sleep: string; // "22:30"
  goals: Goal[];
  showCalories: boolean; // adults may hide numbers entirely
  language: "en" | "sw";
};

export type Settings = {
  waterGoalMl: number;
  hydrationReminders: boolean;
  reminderEveryMin: number;
  quietStart: string;
  quietEnd: string;
  reportDay: number; // 0 Sun … 6 Sat
  shareWithAI: boolean; // consent: send summarised logs to ALMAT AI
  aiMemory: boolean; // consent: keep chat history on device
  reducedMotion: boolean;
  theme: "system" | "dark" | "light";
  notify: Record<"hydration" | "workout" | "meals" | "report" | "achievements" | "sleep", boolean>;
};

export type ChatMsg = { role: "user" | "assistant"; content: string; at: number };

export type Companion = { color: string; accessory: "none" | "headband" | "cap" | "crown" | "headphones"; scene: "studio" | "savanna" | "ocean" | "night" };

export type AppState = {
  version: 1;
  profile: Profile | null;
  settings: Settings;
  meals: Meal[];
  water: WaterEntry[];
  activities: ActivityRecord[];
  workouts: WorkoutSession[];
  favourites: { foods: string[]; activities: string[]; recipes: { id: string; name: string; items: MealItem[] }[] };
  chat: ChatMsg[];
  journal: { day: string; text: string; mood?: number }[];
  companion: Companion;
  lastHydrationPrompt?: number;
  schedule?: Record<string, Record<string, { status: "done" | "skipped"; } | { shiftMin: number }>>;
};
