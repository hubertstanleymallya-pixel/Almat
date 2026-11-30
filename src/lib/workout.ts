// Deterministic workout generator. Same inputs → same plan, so it is testable.
import { EXERCISES, type Exercise, type Equipment, type Muscle } from "./exercises";
import type { WorkoutSession } from "./types";

export type Focus = "full-body" | "upper" | "lower" | "core" | "cardio" | "mobility";
export type Energy = "low" | "normal" | "high";

export type PlanInput = {
  minutes: 5 | 10 | 15 | 20 | 30 | 45 | 60;
  focus: Focus;
  equipment: Equipment[];
  experience: "beginner" | "intermediate" | "advanced";
  limitations: ("knees" | "back" | "shoulders" | "wrists")[];
  energy: Energy;
  unwell?: boolean; // pain, illness, dizziness, excessive fatigue
  lowImpact?: boolean;
  history?: WorkoutSession[];
  seed?: number;
};

export type PlanStep = {
  exercise: Exercise;
  phase: "warm-up" | "main" | "cool-down";
  sets: number;
  reps?: number;
  seconds?: number;
  restSeconds: number;
};

export type Plan = {
  title: string;
  minutes: number;
  steps: PlanStep[];
  notes: string[];
  intensity: "recovery" | "easy" | "standard" | "progressive";
};

const FOCUS_MUSCLES: Record<Focus, Muscle[]> = {
  "full-body": ["legs", "glutes", "chest", "back", "core", "shoulders", "arms", "full-body"],
  upper: ["chest", "back", "shoulders", "arms"],
  lower: ["legs", "glutes"],
  core: ["core"],
  cardio: ["full-body", "legs"],
  mobility: ["back", "legs", "glutes", "shoulders", "chest"],
};

// Progression decision from the last sessions. Never progresses after pain or when unwell.
export function progressionLevel(input: Pick<PlanInput, "history" | "energy" | "unwell">): Plan["intensity"] {
  if (input.unwell) return "recovery";
  const recent = [...(input.history ?? [])].sort((a, b) => b.at - a.at).slice(0, 3);
  if (recent.some((s) => s.feedback === "pain")) return "recovery";
  if (input.energy === "low") return "easy";
  const last = recent[0];
  if (last && (last.feedback === "too-hard" || (last.rpe ?? 0) >= 9)) return "easy";
  const easyStreak = recent.slice(0, 2);
  if (
    easyStreak.length === 2 &&
    easyStreak.every((s) => s.feedback === "too-easy" || ((s.rpe ?? 10) <= 5 && s.feedback !== "too-hard"))
  ) return "progressive";
  return "standard";
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function allowed(e: Exercise, input: PlanInput, maxLevel: number, lowImpact: boolean) {
  if (e.level > maxLevel) return false;
  if (lowImpact && e.impact === "high") return false;
  if (e.avoidIf?.some((l) => input.limitations.includes(l))) return false;
  return e.equipment.every((eq) => input.equipment.includes(eq));
}

export function generatePlan(input: PlanInput): Plan {
  const intensity = progressionLevel(input);
  const rand = rng(input.seed ?? 42);
  const expLevel = input.experience === "beginner" ? 1 : input.experience === "intermediate" ? 2 : 3;
  const maxLevel = intensity === "recovery" ? 1 : intensity === "easy" ? Math.max(1, expLevel - 1) : intensity === "progressive" ? Math.min(3, expLevel + 1) : expLevel;
  const lowImpact = !!input.lowImpact || intensity === "recovery" || input.limitations.includes("knees");
  const focus: Focus = intensity === "recovery" ? "mobility" : input.focus;

  const totalSec = input.minutes * 60;
  const warmSec = input.minutes <= 5 ? 60 : Math.min(300, Math.round(totalSec * 0.15));
  const coolSec = input.minutes <= 5 ? 45 : Math.min(300, Math.round(totalSec * 0.12));
  let mainSec = totalSec - warmSec - coolSec;

  const steps: PlanStep[] = [];
  const pick = (pool: Exercise[], budget: number, phase: PlanStep["phase"]) => {
    const shuffled = [...pool].sort(() => rand() - 0.5);
    let used = 0;
    for (const e of shuffled) {
      const dur = e.mode === "time" ? e.seconds! : (e.reps ?? 10) * 3;
      if (used + dur > budget && used > 0) continue;
      steps.push({ exercise: e, phase, sets: 1, reps: e.reps, seconds: e.seconds, restSeconds: phase === "main" ? 0 : 10 });
      used += dur + 10;
      if (used >= budget) break;
    }
  };

  pick(EXERCISES.filter((e) => e.category === "warm-up" && allowed(e, input, maxLevel, lowImpact)), warmSec, "warm-up");

  // Main block
  const mainCats = focus === "cardio" ? ["cardio", "strength"] : focus === "mobility" ? ["mobility", "core"] : focus === "core" ? ["core"] : ["strength", "core", "cardio"];
  const pool = EXERCISES.filter(
    (e) => mainCats.includes(e.category) && allowed(e, input, maxLevel, lowImpact) && e.muscles.some((m) => FOCUS_MUSCLES[focus].includes(m)),
  ).sort(() => rand() - 0.5);

  const rest = intensity === "recovery" ? 45 : intensity === "easy" ? 40 : intensity === "progressive" ? 25 : 30;
  const sets = input.minutes >= 30 ? 3 : input.minutes >= 15 ? 2 : 1;
  const repMul = intensity === "progressive" ? 1.15 : intensity === "easy" || intensity === "recovery" ? 0.8 : 1;
  const mainSteps: PlanStep[] = [];
  for (const e of pool) {
    const work = e.mode === "time" ? Math.round((e.seconds ?? 30) * repMul) : Math.max(4, Math.round((e.reps ?? 10) * repMul));
    const per = (e.mode === "time" ? work : work * 3) + rest;
    const cost = per * sets;
    if (cost > mainSec && mainSteps.length > 0) continue;
    mainSteps.push({ exercise: e, phase: "main", sets, reps: e.mode === "reps" ? work : undefined, seconds: e.mode === "time" ? work : undefined, restSeconds: rest });
    mainSec -= cost;
    if (mainSec < 40 || mainSteps.length >= 8) break;
  }
  steps.push(...mainSteps);

  pick(EXERCISES.filter((e) => e.category === "cool-down" && allowed(e, input, 3, true)), coolSec, "cool-down");

  const notes: string[] = [];
  if (intensity === "recovery") notes.push("You reported pain or feeling unwell, so this is a gentle mobility session. If pain is sharp or persistent, please rest and speak to a health professional.");
  if (intensity === "easy") notes.push("Kept a little lighter today based on your energy or last session feedback.");
  if (intensity === "progressive") notes.push("Your last sessions felt easy, so reps are slightly higher and rest a little shorter.");
  if (input.limitations.length) notes.push(`Exercises that commonly stress your ${input.limitations.join(", ")} were left out.`);

  const titleFocus = { "full-body": "Full Body", upper: "Upper Body", lower: "Lower Body", core: "Core", cardio: "Cardio Burst", mobility: "Mobility & Recovery" }[focus];
  return { title: `${input.minutes}-min ${titleFocus}`, minutes: input.minutes, steps, notes, intensity };
}

export function planSequence(plan: Plan) {
  // Expand sets into a flat list of timed/rep blocks for workout mode.
  const seq: { step: PlanStep; set: number; kind: "work" | "rest" }[] = [];
  for (const s of plan.steps) {
    for (let i = 1; i <= s.sets; i++) {
      seq.push({ step: s, set: i, kind: "work" });
      if (s.restSeconds > 0 && !(s.phase === "cool-down")) seq.push({ step: s, set: i, kind: "rest" });
    }
  }
  return seq;
}
