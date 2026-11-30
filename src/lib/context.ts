// Builds the compact, consented summary that ALMAT AI receives. Only aggregated
// numbers from the last 7 days plus today — no raw photos, no identifiers.
import { dayKey } from "./calc";
import { dayTotals, rangeStats } from "./insights";
import { lastNDays } from "./calc";
import type { AppState } from "./types";

export function buildAIContext(s: AppState): string {
  const p = s.profile;
  if (!s.settings.shareWithAI || !p) return "The user has not consented to share their logs. Give general guidance only and say you can personalise if they enable sharing in Settings.";
  const today = dayTotals(s, dayKey());
  const week = rangeStats(s, lastNDays(7));
  const minor = p.age < 18;
  const lines = [
    `Preferred name: ${p.name}. Age group: ${minor ? "under 18 (youth wellness mode — no calorie targets, dieting or weight-loss advice)" : "adult"}.`,
    `Experience: ${p.experience}. Activity level: ${p.activity}. Goals: ${p.goals.join(", ") || "none set"}.`,
    `Diet: ${p.diet.join(", ") || "no restrictions"}. Allergies: ${p.allergies || "none stated"}. Limitations: ${p.limitations.join(", ") || "none"}. Equipment: ${p.equipment.join(", ") || "none"}. Sports: ${p.sports.join(", ") || "none"}.`,
    `TODAY (${today.day}): ${today.mealsLogged} meals logged${minor || !p.showCalories ? "" : `, ${today.nutrition.kcal} kcal`}, protein ${today.nutrition.protein} g, fibre ${today.nutrition.fibre} g, water ${today.waterMl} ml of ${s.settings.waterGoalMl} ml goal, ${today.activeMin} active min, ${today.workouts} workouts.`,
    `LAST 7 DAYS: records on ${week.daysWithAnyRecord}/7 days (days without records are MISSING DATA, not inactivity). Meals logged on ${week.daysWithMeals} days. ${minor || !p.showCalories ? "" : `Avg ${week.avgKcalOnLoggedDays ?? "n/a"} kcal on logged days. `}Avg protein ${week.avgProteinOnLoggedDays ?? "n/a"} g. Active minutes ${week.totalActiveMin}. Workouts ${week.workouts}.`,
  ];
  const lastWorkout = [...s.workouts].sort((a, b) => b.at - a.at)[0];
  if (lastWorkout) lines.push(`Last workout: ${lastWorkout.title} on ${lastWorkout.day}, RPE ${lastWorkout.rpe ?? "n/a"}, feedback ${lastWorkout.feedback ?? "n/a"}.`);
  return lines.join("\n");
}
