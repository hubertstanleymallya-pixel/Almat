import { describe, expect, it } from "vitest";
import { bmr, dailyTargets, gramsFor, metKcal, round, scale, sum, suggestedWaterMl, dayKey, lastNDays } from "../src/lib/calc";
import { FOODS, findFood, searchFoods } from "../src/lib/foods";
import { ACTIVITIES } from "../src/lib/activities";
import { EXERCISES, getExercise } from "../src/lib/exercises";
import { generatePlan, progressionLevel, planSequence } from "../src/lib/workout";
import { badges, dayTotals, weeklyReport, xp } from "../src/lib/insights";
import { INITIAL } from "../src/lib/store";
import { buildSchedule, withinWaking } from "../src/lib/schedule";
import type { AppState, Profile, WorkoutSession } from "../src/lib/types";

const profile: Profile = {
  name: "Asha", age: 28, sex: "female", heightCm: 165, weightKg: 60, units: "metric", experience: "beginner", activity: "light",
  sports: ["Football"], equipment: [], diet: [], allergies: "", limitations: [], location: "home", workoutMinutes: 20,
  wake: "06:30", sleep: "22:30", goals: ["healthy"], showCalories: true, language: "en",
};

describe("nutrition maths", () => {
  it("scales per-100 g values", () => {
    const ugali = findFood("ugali")!;
    const n = round(scale(ugali.per100, 350));
    expect(n.kcal).toBe(392);
    expect(n.carbs).toBeCloseTo(85.8, 1);
  });
  it("converts household units to grams", () => {
    expect(gramsFor(findFood("chapati")!, 2, "piece")).toBe(160);
    expect(gramsFor(findFood("wali")!, 150, "g")).toBe(150);
    expect(gramsFor(findFood("wali")!, -1, "g")).toBe(0);
    expect(() => gramsFor(findFood("wali")!, 1, "piece")).toThrow();
  });
  it("sums meals deterministically", () => {
    const a = scale(findFood("wali")!.per100, 200);
    const b = scale(findFood("maharage")!.per100, 250);
    const t = round(sum([a, b]));
    expect(t.kcal).toBe(Math.round(260 + 350));
    expect(t.fibre).toBeCloseTo(0.8 + 15, 1);
  });
  it("has the required Tanzanian foods with sane values", () => {
    for (const id of ["ugali", "pilau", "chapati", "mandazi", "nyama-choma", "chips-mayai", "wali", "maharage", "matoke", "mchicha", "supu-nyama", "mishkaki", "ndizi-nyama", "wali-maharage"]) {
      const f = findFood(id);
      expect(f, id).toBeDefined();
      const p = f!.per100;
      // Atwater consistency: macro energy within 25% of stated kcal
      const atwater = p.protein * 4 + p.carbs * 4 + p.fat * 9;
      expect(Math.abs(atwater - p.kcal) / p.kcal, id).toBeLessThan(0.25);
    }
    expect(searchFoods("mchicha")[0].id).toBe("mchicha");
    expect(new Set(FOODS.map((f) => f.id)).size).toBe(FOODS.length);
  });
});

describe("energy", () => {
  it("separates active and resting energy for MET estimates", () => {
    const r = metKcal(8, 70, 60);
    expect(r.gross).toBe(560);
    expect(r.resting).toBe(70);
    expect(r.active).toBe(490);
  });
  it("computes Mifflin–St Jeor", () => {
    expect(bmr("female", 60, 165, 28)).toBe(Math.round(600 + 1031.25 - 140 - 161));
  });
  it("returns no targets for under-18s", () => {
    expect(dailyTargets({ age: 16, sex: "male", weightKg: 60, heightCm: 170, activity: "moderate", goal: "weight-management" })).toBeNull();
  });
  it("never sets a weight-management target below BMR", () => {
    const t = dailyTargets({ age: 40, sex: "female", weightKg: 55, heightCm: 155, activity: "sedentary", goal: "weight-management" })!;
    expect(t.kcal).toBeGreaterThanOrEqual(bmr("female", 55, 155, 40) - 10);
  });
  it("suggests a bounded water goal", () => {
    expect(suggestedWaterMl()).toBe(2000);
    expect(suggestedWaterMl(200)).toBe(3500);
    expect(suggestedWaterMl(30)).toBe(1500);
  });
});

describe("libraries", () => {
  it("has at least 100 activities with unique ids", () => {
    expect(ACTIVITIES.length).toBeGreaterThanOrEqual(100);
    expect(new Set(ACTIVITIES.map((a) => a.id)).size).toBe(ACTIVITIES.length);
  });
  it("exercise alternatives reference real exercises", () => {
    for (const e of EXERCISES) {
      if (e.easier) expect(getExercise(e.easier), e.id).toBeDefined();
      if (e.harder) expect(getExercise(e.harder), e.id).toBeDefined();
      expect(e.steps.length).toBeGreaterThan(0);
      expect(e.mistakes.length).toBeGreaterThan(0);
    }
  });
});

describe("workout generator", () => {
  const base = { focus: "full-body" as const, equipment: [], experience: "intermediate" as const, limitations: [], energy: "normal" as const };
  it("builds warm-up, main and cool-down for every duration", () => {
    for (const minutes of [5, 10, 15, 20, 30, 45, 60] as const) {
      const p = generatePlan({ ...base, minutes });
      expect(p.steps.some((s) => s.phase === "warm-up"), `${minutes}`).toBe(true);
      expect(p.steps.some((s) => s.phase === "main"), `${minutes}`).toBe(true);
      expect(p.steps.some((s) => s.phase === "cool-down"), `${minutes}`).toBe(true);
      expect(planSequence(p).length).toBeGreaterThan(0);
    }
  });
  it("is deterministic for the same seed", () => {
    expect(generatePlan({ ...base, minutes: 20, seed: 7 })).toEqual(generatePlan({ ...base, minutes: 20, seed: 7 }));
  });
  it("respects equipment and limitations", () => {
    const p = generatePlan({ ...base, minutes: 45, limitations: ["knees", "wrists"] });
    for (const s of p.steps) {
      expect(s.exercise.equipment).toEqual([]);
      expect(s.exercise.avoidIf ?? []).not.toContain("knees");
      expect(s.exercise.avoidIf ?? []).not.toContain("wrists");
      expect(s.exercise.impact).toBe("low");
    }
  });
  const sess = (o: Partial<WorkoutSession>): WorkoutSession => ({ id: Math.random().toString(), day: "2026-01-01", title: "x", plannedMinutes: 20, actualSeconds: 1200, exercises: [], kcalActive: 100, at: Date.now(), ...o });
  it("never progresses after pain or when unwell", () => {
    expect(progressionLevel({ energy: "high", history: [sess({ feedback: "pain", rpe: 3 })] })).toBe("recovery");
    expect(progressionLevel({ energy: "high", unwell: true, history: [sess({ feedback: "too-easy" }), sess({ feedback: "too-easy" })] })).toBe("recovery");
    expect(generatePlan({ ...base, minutes: 20, unwell: true }).steps.every((s) => s.exercise.level === 1)).toBe(true);
  });
  it("progresses only after two easy sessions", () => {
    expect(progressionLevel({ energy: "normal", history: [sess({ feedback: "too-easy", at: 2 }), sess({ feedback: "too-easy", at: 1 })] })).toBe("progressive");
    expect(progressionLevel({ energy: "normal", history: [sess({ feedback: "too-easy" })] })).toBe("standard");
    expect(progressionLevel({ energy: "low", history: [sess({ feedback: "too-easy", at: 2 }), sess({ feedback: "too-easy", at: 1 })] })).toBe("easy");
  });
});

describe("insights & reports", () => {
  const today = dayKey();
  const state: AppState = {
    ...INITIAL,
    profile,
    meals: [{ id: "m1", day: today, slot: "lunch", createdAt: 1, updatedAt: 1, method: "manual", items: [{ id: "i1", name: "Ugali", foodId: "ugali", qty: 1, unit: "plate", grams: 350, per100: findFood("ugali")!.per100, source: "reference-table" }] }],
    water: [{ id: "w1", day: today, ml: 250, at: 1 }, { id: "w2", day: today, ml: 500, at: 2 }],
    activities: [{ id: "a1", day: today, activityId: "football", name: "Football", minutes: 60, kcalActive: 540, kcalGross: 600, source: "manual-estimate", at: 3 }],
  };
  it("totals a day from actual records", () => {
    const t = dayTotals(state, today);
    expect(t.nutrition.kcal).toBe(392);
    expect(t.waterMl).toBe(750);
    expect(t.activeMin).toBe(60);
    expect(t.hasAnyRecord).toBe(true);
  });
  it("distinguishes missing data from inactivity in the weekly report", () => {
    const r = weeklyReport(state);
    expect(r.cur.daysWithAnyRecord).toBe(1);
    expect(r.missingDays).toBe(6);
    expect(r.improvements.join(" ")).toMatch(/missing data, not inactivity/);
    expect(r.cur.totalActiveMin).toBe(60);
  });
  it("reports nothing fabricated for an empty week", () => {
    const r = weeklyReport({ ...INITIAL, profile });
    expect(r.achievements).toEqual([]);
    expect(r.cur.workouts).toBe(0);
    expect(r.message).toMatch(/No records/);
  });
  it("awards XP and badges only from records", () => {
    expect(xp({ ...INITIAL, profile }).total).toBe(0);
    expect(badges(state).find((b) => b.id === "first-workout")!.earned).toBe(false);
    expect(xp(state).total).toBeGreaterThan(0);
  });
  it("lastNDays returns consecutive local days ending today", () => {
    const d = lastNDays(7);
    expect(d).toHaveLength(7);
    expect(d[6]).toBe(today);
  });
});

describe("schedule", () => {
  it("fits inside waking hours", () => {
    const items = buildSchedule(profile);
    const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
    for (const i of items) expect(toMin(i.time)).toBeGreaterThanOrEqual(6 * 60 + 30);
    expect(items.find((i) => i.id === "workout")!.title).toMatch(/Football/);
  });
  it("respects quiet hours and sleep", () => {
    const at = (h: number) => { const d = new Date(); d.setHours(h, 0, 0, 0); return d; };
    expect(withinWaking(profile, "22:00", "07:00", at(12))).toBe(true);
    expect(withinWaking(profile, "22:00", "07:00", at(23))).toBe(false);
    expect(withinWaking(profile, "13:00", "14:00", at(13))).toBe(false);
    expect(withinWaking(profile, "22:00", "07:00", at(5))).toBe(false);
  });
});
