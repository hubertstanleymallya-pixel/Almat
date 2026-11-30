import type { AppState, Profile } from "./types";
import { dayKey } from "./calc";

export type ScheduleItem = { id: string; time: string; title: string; detail: string; kind: "hydration" | "move" | "meal" | "workout" | "reflect" | "sleep"; minutes: number };

const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); };
const toTime = (m: number) => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };

export function buildSchedule(p: Profile): ScheduleItem[] {
  const wake = toMin(p.wake);
  let sleep = toMin(p.sleep);
  if (sleep <= wake) sleep += 1440;
  const span = sleep - wake;
  const at = (frac: number) => wake + Math.round((span * frac) / 15) * 15;
  const minor = p.age < 18;
  const sport = p.sports[0];
  return [
    { id: "wake-water", time: toTime(wake + 15), title: "Morning hydration", detail: "A glass of water (about 250 ml) to start the day.", kind: "hydration" as const, minutes: wake + 15 },
    { id: "stretch", time: toTime(wake + 30), title: "Gentle movement", detail: "5 minutes of stretching or mobility.", kind: "move" as const, minutes: wake + 30 },
    { id: "breakfast", time: toTime(wake + 60), title: "Breakfast", detail: p.diet.includes("Vegan") ? "Try uji with peanuts and a banana." : "Try eggs with chapati or uji, plus fruit.", kind: "meal" as const, minutes: wake + 60 },
    { id: "lunch", time: toTime(at(0.4)), title: "Lunch", detail: "Aim for a plate with a starch, a protein and greens (e.g. wali, maharage, mchicha).", kind: "meal" as const, minutes: at(0.4) },
    { id: "walk", time: toTime(at(0.45)), title: "Walking break", detail: "Optional 10-minute walk after lunch.", kind: "move" as const, minutes: at(0.45) },
    { id: "workout", time: toTime(at(0.62)), title: sport ? `${sport} or workout` : "Your workout", detail: `${p.workoutMinutes}-minute session — adjust to how you feel.`, kind: "workout" as const, minutes: at(0.62) },
    { id: "dinner", time: toTime(at(0.78)), title: "Dinner", detail: "A balanced plate; include vegetables you enjoy.", kind: "meal" as const, minutes: at(0.78) },
    { id: "reflect", time: toTime(sleep - 75), title: "Daily reflection", detail: minor ? "Note one thing that felt good today." : "Note how you felt and one small win.", kind: "reflect" as const, minutes: sleep - 75 },
    { id: "sleep", time: toTime(sleep - 30), title: "Wind down", detail: "Screens down, gentle stretch, prepare for sleep.", kind: "sleep" as const, minutes: sleep - 30 },
  ];
}

export function scheduleWithState(s: AppState) {
  if (!s.profile) return [];
  const today = dayKey();
  const st = s.schedule?.[today] ?? {};
  return buildSchedule(s.profile)
    .map((it) => {
      const x = st[it.id];
      const shift = x && "shiftMin" in x ? x.shiftMin : 0;
      return { ...it, time: toTime(it.minutes + shift), minutes: it.minutes + shift, status: x && "status" in x ? x.status : undefined };
    })
    .sort((a, b) => a.minutes - b.minutes);
}

export function withinWaking(p: Profile | null, quietStart: string, quietEnd: string, now = new Date()): boolean {
  const m = now.getHours() * 60 + now.getMinutes();
  const inRange = (a: number, b: number) => (a <= b ? m >= a && m < b : m >= a || m < b);
  if (inRange(toMin(quietStart), toMin(quietEnd))) return false;
  if (p) {
    const wake = toMin(p.wake), sleep = toMin(p.sleep);
    if (!inRange(wake, sleep)) return false;
  }
  return true;
}
