// Analytics, weekly report, achievements and XP — all computed from actual records.
import { round, scale, sum, ZERO, dayKey, lastNDays } from "./calc";
import type { AppState, Meal } from "./types";
import type { Nutrients } from "./foods";

export function mealTotals(m: Meal): Nutrients {
  return sum(m.items.map((i) => scale(i.per100, i.grams)));
}

export function dayTotals(s: AppState, day: string) {
  const meals = s.meals.filter((m) => m.day === day);
  const nutrition = round(sum(meals.map(mealTotals)));
  const waterMl = s.water.filter((w) => w.day === day).reduce((a, w) => a + w.ml, 0);
  const acts = s.activities.filter((a) => a.day === day);
  const workouts = s.workouts.filter((w) => w.day === day);
  const activeKcal = acts.reduce((a, x) => a + x.kcalActive, 0);
  const activeMin = acts.reduce((a, x) => a + x.minutes, 0);
  return {
    day,
    nutrition,
    mealsLogged: meals.length,
    waterMl,
    activeKcal,
    activeMin,
    workouts: workouts.length,
    hasAnyRecord: meals.length > 0 || waterMl > 0 || acts.length > 0 || workouts.length > 0,
  };
}

export type DayStats = ReturnType<typeof dayTotals>;

export function rangeStats(s: AppState, days: string[]) {
  const list = days.map((d) => dayTotals(s, d));
  const logged = list.filter((d) => d.mealsLogged > 0);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  return {
    days: list,
    daysWithAnyRecord: list.filter((d) => d.hasAnyRecord).length,
    daysWithMeals: logged.length,
    avgKcalOnLoggedDays: avg(logged.map((d) => d.nutrition.kcal)),
    avgProteinOnLoggedDays: avg(logged.map((d) => d.nutrition.protein)),
    avgWater: avg(list.filter((d) => d.waterMl > 0).map((d) => d.waterMl)),
    totalActiveMin: list.reduce((a, d) => a + d.activeMin, 0),
    totalActiveKcal: list.reduce((a, d) => a + d.activeKcal, 0),
    workouts: list.reduce((a, d) => a + d.workouts, 0),
    macroTotals: round(sum(logged.map((d) => d.nutrition))),
  };
}

export function periodDays(period: "today" | "7" | "30" | "90" | "year" | "all", s: AppState): string[] {
  if (period === "today") return [dayKey()];
  if (period === "7") return lastNDays(7);
  if (period === "30") return lastNDays(30);
  if (period === "90") return lastNDays(90);
  const now = new Date();
  let start: Date;
  if (period === "year") start = new Date(now.getFullYear(), 0, 1);
  else {
    const all = [...s.meals.map((m) => m.day), ...s.water.map((w) => w.day), ...s.activities.map((a) => a.day)].sort();
    start = all.length ? new Date(all[0] + "T00:00:00") : now;
  }
  const n = Math.max(1, Math.round((now.getTime() - start.getTime()) / 86400000) + 1);
  return lastNDays(Math.min(n, 3660));
}

// ——— Weekly Intelligence ———
export function weeklyReport(s: AppState, end = new Date()) {
  const days = lastNDays(7, end);
  const prevDays = lastNDays(7, new Date(end.getTime() - 7 * 86400000));
  const cur = rangeStats(s, days);
  const prev = rangeStats(s, prevDays);
  const goal = s.settings.waterGoalMl;
  const waterGoalDays = cur.days.filter((d) => d.waterMl >= goal).length;
  const sportCounts: Record<string, number> = {};
  s.activities.filter((a) => days.includes(a.day)).forEach((a) => (sportCounts[a.name] = (sportCounts[a.name] ?? 0) + a.minutes));
  const topActivity = Object.entries(sportCounts).sort((a, b) => b[1] - a[1])[0];
  const restDays = cur.days.filter((d) => d.hasAnyRecord && d.activeMin === 0).length;
  const missingDays = 7 - cur.daysWithAnyRecord;

  const achievements: string[] = [];
  if (cur.workouts > 0) achievements.push(`Completed ${cur.workouts} guided workout${cur.workouts > 1 ? "s" : ""}.`);
  if (cur.totalActiveMin > 0) achievements.push(`${cur.totalActiveMin} active minutes recorded.`);
  if (waterGoalDays > 0) achievements.push(`Reached your hydration goal on ${waterGoalDays} day${waterGoalDays > 1 ? "s" : ""}.`);
  if (cur.daysWithMeals >= 5) achievements.push(`Logged meals on ${cur.daysWithMeals} days — great awareness.`);
  if (restDays > 0 && cur.totalActiveMin > 0) achievements.push(`Took ${restDays} rest day${restDays > 1 ? "s" : ""} — recovery counts too.`);

  const improvements: string[] = [];
  if (cur.daysWithMeals > 0 && cur.days.some((d) => d.mealsLogged > 0 && d.nutrition.fibre < 20))
    improvements.push("Fibre was under 20 g on some logged days. Beans, mchicha, fruit or whole grains are easy add-ons.");
  if (cur.avgWater !== null && cur.avgWater < goal * 0.7) improvements.push("Water averaged below 70% of your goal on days you tracked it.");
  if (cur.totalActiveMin < 150 && cur.daysWithAnyRecord >= 4)
    improvements.push("Recorded activity was under the commonly recommended 150 minutes per week. Short walks add up.");
  if (missingDays > 0) improvements.push(`${missingDays} day${missingDays > 1 ? "s have" : " has"} no records at all — that is missing data, not inactivity.`);

  const patterns: string[] = [];
  const activeDays = cur.days.filter((d) => d.activeMin > 0);
  if (activeDays.length >= 2) {
    const actWater = avgOf(activeDays.map((d) => d.waterMl));
    const rest = cur.days.filter((d) => d.activeMin === 0 && d.waterMl > 0);
    if (rest.length >= 2 && actWater > avgOf(rest.map((d) => d.waterMl)) * 1.15)
      patterns.push("You tend to drink more water on active days. (A pattern in your logs, not a proven cause.)");
  }
  if (topActivity) patterns.push(`Your most-logged activity was ${topActivity[0]} (${topActivity[1]} min).`);
  if (prev.totalActiveMin > 0 && cur.totalActiveMin > 0) {
    const ch = Math.round(((cur.totalActiveMin - prev.totalActiveMin) / prev.totalActiveMin) * 100);
    patterns.push(`Active minutes ${ch >= 0 ? "up" : "down"} ${Math.abs(ch)}% vs the previous week.`);
  }

  const recommendations: string[] = [];
  if (cur.workouts === 0) recommendations.push("Try a 10-minute full-body session on two days next week.");
  else recommendations.push(`Aim to repeat ${cur.workouts} workout${cur.workouts > 1 ? "s" : ""} and add one gentle mobility session.`);
  if (waterGoalDays < 4) recommendations.push("Keep a bottle within reach and try the hourly hydration reminders.");
  recommendations.push("Include a protein source and a vegetable in at least two meals a day.");

  const nextWeek = topActivity
    ? [`${topActivity[0]} — you clearly enjoy it`, "One 20-min strength session", "One recovery/stretch day"]
    : ["Two 15-min walks", "One 10-min full-body session", "One stretch session"];

  const message =
    cur.daysWithAnyRecord === 0
      ? "No records this week yet — and that's okay. Whenever you're ready, log one meal or one glass of water and we'll start from there together."
      : `You showed up on ${cur.daysWithAnyRecord} day${cur.daysWithAnyRecord > 1 ? "s" : ""} this week. Every entry helps me understand your routine a little better. Proud to be on this journey with you.`;

  return { days, cur, prev, waterGoalDays, topActivity, achievements, improvements, patterns, recommendations, nextWeek, message, missingDays };
}
const avgOf = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

// ——— Gamification ———
export type Badge = { id: string; name: string; desc: string; earned: boolean };

export function badges(s: AppState): Badge[] {
  const waterDays = new Set<string>();
  const byDay: Record<string, number> = {};
  s.water.forEach((w) => (byDay[w.day] = (byDay[w.day] ?? 0) + w.ml));
  Object.entries(byDay).forEach(([d, ml]) => ml >= s.settings.waterGoalMl && waterDays.add(d));
  const weekendActs = s.activities.filter((a) => [0, 6].includes(new Date(a.day + "T12:00:00").getDay()));
  const football = s.activities.filter((a) => a.activityId.startsWith("football") || a.activityId === "futsal").length;
  const cyclingKm = s.activities.filter((a) => a.activityId.startsWith("cycling") || a.activityId === "mountain-biking").length;
  const recovery = s.workouts.filter((w) => /Mobility|Recovery/.test(w.title)).length;
  const loggedDays = new Set(s.meals.map((m) => m.day)).size;
  return [
    { id: "first-workout", name: "First Workout", desc: "Complete your first guided workout", earned: s.workouts.length >= 1 },
    { id: "hydration-hero", name: "Hydration Hero", desc: "Reach your water goal on 5 days", earned: waterDays.size >= 5 },
    { id: "weekend-warrior", name: "Weekend Warrior", desc: "Log 3 weekend activities", earned: weekendActs.length >= 3 },
    { id: "football-enthusiast", name: "Football Enthusiast", desc: "Log 5 football sessions", earned: football >= 5 },
    { id: "cycling-explorer", name: "Cycling Explorer", desc: "Log 5 rides", earned: cyclingKm >= 5 },
    { id: "consistency", name: "Consistency Champion", desc: "Log meals on 14 different days", earned: loggedDays >= 14 },
    { id: "recovery-master", name: "Recovery Master", desc: "Complete 3 mobility/recovery sessions", earned: recovery >= 3 },
    { id: "explorer", name: "Movement Explorer", desc: "Try 5 different activities", earned: new Set(s.activities.map((a) => a.activityId)).size >= 5 },
  ];
}

// XP rewards consistent, sustainable behaviour — never penalises eating or resting.
export function xp(s: AppState): { total: number; level: number; into: number; next: number } {
  const total =
    s.meals.length * 5 +
    new Set(s.water.map((w) => w.day)).size * 10 +
    s.activities.length * 15 +
    s.workouts.length * 30 +
    s.journal.length * 10 +
    badges(s).filter((b) => b.earned).length * 50;
  const level = Math.floor(Math.sqrt(total / 50)) + 1;
  const base = 50 * (level - 1) ** 2;
  const next = 50 * level ** 2;
  return { total, level, into: total - base, next: next - base };
}

export const UNLOCKS = [
  { level: 1, accessory: "none" as const, scene: "studio" as const },
  { level: 2, accessory: "headband" as const },
  { level: 3, scene: "savanna" as const },
  { level: 4, accessory: "cap" as const },
  { level: 5, scene: "ocean" as const },
  { level: 6, accessory: "headphones" as const },
  { level: 8, scene: "night" as const },
  { level: 10, accessory: "crown" as const },
];

export function zeroIfNull(n: number | null) { return n ?? 0; }
export { ZERO };
