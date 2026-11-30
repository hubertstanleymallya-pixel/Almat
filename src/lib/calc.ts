// Deterministic calculation functions. All arithmetic shown to users goes through here —
// never through the conversational model.
import type { Nutrients, Food, Unit } from "./foods";

export const ZERO: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0, satFat: 0, fibre: 0, sugar: 0, sodium: 0 };

export function gramsFor(food: Pick<Food, "units">, qty: number, unit: Unit): number {
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  if (unit === "g" || unit === "ml") return qty;
  const per = food.units[unit];
  if (!per) throw new Error(`Unit "${unit}" is not defined for this food`);
  return qty * per;
}

export function scale(per100: Nutrients, grams: number): Nutrients {
  const f = Math.max(0, grams) / 100;
  const out = { ...ZERO };
  (Object.keys(ZERO) as (keyof Nutrients)[]).forEach((k) => (out[k] = per100[k] * f));
  return out;
}

export function sum(list: Nutrients[]): Nutrients {
  const out = { ...ZERO };
  for (const x of list) (Object.keys(ZERO) as (keyof Nutrients)[]).forEach((k) => (out[k] += x[k] ?? 0));
  return out;
}

export function round(nut: Nutrients): Nutrients {
  return {
    kcal: Math.round(nut.kcal),
    protein: r1(nut.protein), carbs: r1(nut.carbs), fat: r1(nut.fat), satFat: r1(nut.satFat),
    fibre: r1(nut.fibre), sugar: r1(nut.sugar), sodium: Math.round(nut.sodium),
  };
}
const r1 = (x: number) => Math.round(x * 10) / 10;

// ——— Energy expenditure ———
// MET method: gross kcal = MET × kg × hours. Active (net) kcal subtracts the resting
// 1 MET so it can be shown separately from resting energy and is never double counted.
export function metKcal(met: number, weightKg: number, minutes: number) {
  const h = Math.max(0, minutes) / 60;
  const gross = met * weightKg * h;
  const resting = 1 * weightKg * h;
  return { gross: Math.round(gross), active: Math.round(Math.max(0, gross - resting)), resting: Math.round(resting) };
}

// Mifflin–St Jeor resting energy (adults only).
export function bmr(sex: "male" | "female" | "unspecified", kg: number, cm: number, age: number): number {
  const base = 10 * kg + 6.25 * cm - 5 * age;
  const adj = sex === "male" ? 5 : sex === "female" ? -161 : -78; // midpoint when unspecified
  return Math.round(base + adj);
}

export const ACTIVITY_FACTOR = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very: 1.9 } as const;
export type ActivityLevel = keyof typeof ACTIVITY_FACTOR;

export type Goal = "weight-management" | "maintenance" | "muscle" | "cardio" | "strength" | "flexibility" | "endurance" | "healthy";

// Optional adult targets. Deficits are capped at a gentle 10% and never below BMR.
export function dailyTargets(p: {
  age: number; sex: "male" | "female" | "unspecified"; weightKg: number; heightCm: number;
  activity: ActivityLevel; goal: Goal;
}): { kcal: number; protein: number; carbs: number; fat: number; fibre: number } | null {
  if (p.age < 18 || !p.weightKg || !p.heightCm) return null;
  const b = bmr(p.sex, p.weightKg, p.heightCm, p.age);
  let kcal = b * ACTIVITY_FACTOR[p.activity];
  if (p.goal === "weight-management") kcal = Math.max(b, kcal * 0.9);
  if (p.goal === "muscle") kcal *= 1.07;
  kcal = Math.round(kcal / 10) * 10;
  const proteinPerKg = p.goal === "muscle" || p.goal === "strength" ? 1.6 : p.goal === "weight-management" ? 1.4 : 1.1;
  const protein = Math.round(p.weightKg * proteinPerKg);
  const fat = Math.round((kcal * 0.3) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, fibre: Math.round((kcal / 1000) * 14) };
}

// Suggested hydration goal (fluids from drinks) — moderate, capped, user-overridable.
export function suggestedWaterMl(weightKg?: number): number {
  if (!weightKg) return 2000;
  return Math.min(3500, Math.max(1500, Math.round((weightKg * 30) / 250) * 250));
}

// ——— Dates (local time) ———
export function dayKey(d: Date | number | string = new Date()): string {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
export function lastNDays(n: number, end = new Date()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    out.push(dayKey(d));
  }
  return out;
}
