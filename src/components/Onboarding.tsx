"use client";
import { useState } from "react";
import Almat from "./Almat";
import { haptic } from "./ui";
import { setState } from "@/lib/store";
import { suggestedWaterMl, type Goal } from "@/lib/calc";
import type { Profile } from "@/lib/types";
import type { Equipment } from "@/lib/exercises";

const GOALS: { id: Goal; label: string; adultOnly?: boolean }[] = [
  { id: "weight-management", label: "Sustainable weight management", adultOnly: true },
  { id: "maintenance", label: "Weight maintenance", adultOnly: true },
  { id: "muscle", label: "Build muscle" },
  { id: "cardio", label: "Cardio fitness" },
  { id: "strength", label: "Increase strength" },
  { id: "flexibility", label: "Improve flexibility" },
  { id: "endurance", label: "Improve endurance" },
  { id: "healthy", label: "Healthy lifestyle" },
];
const SPORTS = ["Football", "Basketball", "Running", "Cycling", "Swimming", "Tennis", "Boxing", "Dancing", "Yoga", "Gym", "Walking", "Hiking", "Volleyball", "Martial arts"];
const EQUIP: { id: Equipment; label: string }[] = [
  { id: "mat", label: "Mat" }, { id: "dumbbells", label: "Dumbbells" }, { id: "resistance-band", label: "Resistance band" },
  { id: "kettlebell", label: "Kettlebell" }, { id: "pull-up-bar", label: "Pull-up bar" }, { id: "bench", label: "Bench" },
];
const DIETS = ["Vegetarian", "Vegan", "Halal", "Pescatarian", "Lactose-free", "Gluten-free"];

const DEFAULT: Profile = {
  name: "", age: 25, sex: "unspecified", heightCm: 170, weightKg: undefined, units: "metric",
  experience: "beginner", activity: "light", sports: [], equipment: [], diet: [], allergies: "", limitations: [],
  location: "home", workoutMinutes: 20, wake: "06:30", sleep: "22:30", goals: ["healthy"], showCalories: true, language: "en",
};

function toggle<T>(arr: T[], v: T) { return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]; }

export default function Onboarding({ initial, onDone }: { initial?: Profile | null; onDone?: () => void }) {
  const [p, setP] = useState<Profile>(initial ?? DEFAULT);
  const [step, setStep] = useState(0);
  const [imperial, setImperial] = useState({ ft: 5, inch: 7, lb: "" });
  const minor = p.age < 18;
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));

  const steps = ["Welcome", "About you", "Body", "Movement", "Food", "Routine", "Goals"];
  const canNext = step !== 1 || (p.name.trim().length > 0 && p.age >= 13 && p.age <= 110);

  function finish() {
    let profile = { ...p, name: p.name.trim() };
    if (minor) profile = { ...profile, goals: profile.goals.filter((g) => !GOALS.find((x) => x.id === g)?.adultOnly), weightKg: profile.weightKg };
    if (!profile.goals.length) profile.goals = ["healthy"];
    setState((s) => ({ ...s, profile, settings: { ...s.settings, waterGoalMl: s.profile ? s.settings.waterGoalMl : suggestedWaterMl(profile.weightKg) } }));
    haptic([10, 40, 10]);
    onDone?.();
  }

  function applyImperial(next: typeof imperial) {
    setImperial(next);
    set("heightCm", Math.round((next.ft * 12 + next.inch) * 2.54));
    const lb = parseFloat(next.lb);
    set("weightKg", lb > 0 ? Math.round(lb * 0.4536 * 10) / 10 : undefined);
  }

  return (
    <div className="screen" style={{ maxWidth: 560, margin: "0 auto" }}>
      <div className="row" style={{ gap: 6, margin: "8px 0 20px" }} aria-label={`Step ${step + 1} of ${steps.length}`}>
        {steps.map((_, i) => <div key={i} style={{ flex: 1, height: 4, borderRadius: 4, background: i <= step ? "var(--accent)" : "var(--bg-sunk)", transition: "background .3s" }} />)}
      </div>

      {step === 0 && (
        <div className="stack" style={{ alignItems: "center", textAlign: "center", gap: 16, paddingTop: 20 }}>
          <Almat mood="excited" size={190} />
          <div className="eyebrow">Meet your companion</div>
          <h1 className="title">Hi, I&apos;m ALMAT.</h1>
          <p className="muted" style={{ maxWidth: 400 }}>Your Body. Your Journey. Your ALMAT. I&apos;ll learn your routine, help with meals, movement and hydration — and I&apos;ll never judge.</p>
          <p className="tiny" style={{ maxWidth: 420 }}>Everything you enter stays on this device unless you choose to share it. ALMAT is a wellness companion, not a medical service.</p>
        </div>
      )}

      {step === 1 && (
        <div className="stack">
          <h1 className="title">About you</h1>
          <label className="field">What should I call you?<input className="input" value={p.name} onChange={(e) => set("name", e.target.value)} placeholder="Your name" autoFocus maxLength={40} /></label>
          <label className="field">Age<input className="input" type="number" inputMode="numeric" min={13} max={110} value={p.age} onChange={(e) => set("age", parseInt(e.target.value) || 0)} /></label>
          {p.age > 0 && p.age < 13 && <p className="badge warn">ALMAT is designed for ages 13 and up.</p>}
          {minor && p.age >= 13 && <p className="card sunk faint">Youth wellness mode is on: no calorie targets, dieting or weight-loss goals — just enjoyable movement, balanced meals, sleep and hydration.</p>}
          <label className="field">Sex (used only for energy estimates)
            <select className="input" value={p.sex} onChange={(e) => set("sex", e.target.value as Profile["sex"])}>
              <option value="unspecified">Prefer not to say</option><option value="female">Female</option><option value="male">Male</option>
            </select>
          </label>
          <label className="field">Language
            <select className="input" value={p.language} onChange={(e) => set("language", e.target.value as "en" | "sw")}>
              <option value="en">English</option><option value="sw">Kiswahili</option>
            </select>
          </label>
        </div>
      )}

      {step === 2 && (
        <div className="stack">
          <h1 className="title">Your body</h1>
          <div className="seg" role="group" aria-label="Units">
            <button aria-pressed={p.units === "metric"} onClick={() => set("units", "metric")}>Metric</button>
            <button aria-pressed={p.units === "imperial"} onClick={() => set("units", "imperial")}>Imperial</button>
          </div>
          {p.units === "metric" ? (
            <>
              <label className="field">Height (cm)<input className="input" type="number" inputMode="decimal" value={p.heightCm} onChange={(e) => set("heightCm", parseFloat(e.target.value) || 0)} /></label>
              <label className="field">Weight (kg) — optional<input className="input" type="number" inputMode="decimal" value={p.weightKg ?? ""} onChange={(e) => set("weightKg", parseFloat(e.target.value) || undefined)} placeholder="Skip if you prefer" /></label>
            </>
          ) : (
            <>
              <div className="row">
                <label className="field" style={{ flex: 1 }}>Feet<input className="input" type="number" value={imperial.ft} onChange={(e) => applyImperial({ ...imperial, ft: parseInt(e.target.value) || 0 })} /></label>
                <label className="field" style={{ flex: 1 }}>Inches<input className="input" type="number" value={imperial.inch} onChange={(e) => applyImperial({ ...imperial, inch: parseInt(e.target.value) || 0 })} /></label>
              </div>
              <label className="field">Weight (lb) — optional<input className="input" type="number" value={imperial.lb} onChange={(e) => applyImperial({ ...imperial, lb: e.target.value })} /></label>
            </>
          )}
          <p className="faint">Weight is only used to estimate energy use and a hydration suggestion. You can leave it out.</p>
          {!minor && (
            <label className="row"><input type="checkbox" checked={!p.showCalories} onChange={(e) => set("showCalories", !e.target.checked)} /> Hide calorie numbers — show food and habits only</label>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="stack">
          <h1 className="title">How you move</h1>
          <label className="field">Experience
            <select className="input" value={p.experience} onChange={(e) => set("experience", e.target.value as Profile["experience"])}>
              <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
            </select>
          </label>
          <label className="field">Typical activity level
            <select className="input" value={p.activity} onChange={(e) => set("activity", e.target.value as Profile["activity"])}>
              <option value="sedentary">Mostly sitting</option><option value="light">Lightly active</option><option value="moderate">Moderately active</option><option value="active">Very active</option><option value="very">Athlete / physical job</option>
            </select>
          </label>
          <div className="field">Sports you enjoy</div>
          <div className="row wrap">{SPORTS.map((s) => <button key={s} className="chip" aria-pressed={p.sports.includes(s)} onClick={() => set("sports", toggle(p.sports, s))}>{s}</button>)}</div>
          <div className="field">Equipment you have</div>
          <div className="row wrap">{EQUIP.map((e) => <button key={e.id} className="chip" aria-pressed={p.equipment.includes(e.id)} onClick={() => set("equipment", toggle(p.equipment, e.id))}>{e.label}</button>)}</div>
          <div className="field">Areas to protect</div>
          <div className="row wrap">{(["knees", "back", "shoulders", "wrists"] as const).map((l) => <button key={l} className="chip" aria-pressed={p.limitations.includes(l)} onClick={() => set("limitations", toggle(p.limitations, l))}>{l}</button>)}</div>
          <div className="row">
            <label className="field" style={{ flex: 1 }}>Where
              <select className="input" value={p.location} onChange={(e) => set("location", e.target.value as Profile["location"])}><option value="home">Home</option><option value="gym">Gym</option><option value="outdoors">Outdoors</option></select>
            </label>
            <label className="field" style={{ flex: 1 }}>Minutes per session
              <select className="input" value={p.workoutMinutes} onChange={(e) => set("workoutMinutes", parseInt(e.target.value))}>{[5, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m}</option>)}</select>
            </label>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="stack">
          <h1 className="title">Food preferences</h1>
          <div className="row wrap">{DIETS.map((d) => <button key={d} className="chip" aria-pressed={p.diet.includes(d)} onClick={() => set("diet", toggle(p.diet, d))}>{d}</button>)}</div>
          <label className="field">Allergies or foods to avoid<input className="input" value={p.allergies} onChange={(e) => set("allergies", e.target.value)} placeholder="e.g. peanuts, shellfish" maxLength={200} /></label>
          <p className="faint">If you live with an eating disorder or a medical condition affecting diet, please plan changes with a health professional. You can hide calorie numbers at any time.</p>
        </div>
      )}

      {step === 5 && (
        <div className="stack">
          <h1 className="title">Your routine</h1>
          <div className="row">
            <label className="field" style={{ flex: 1 }}>Wake up<input className="input" type="time" value={p.wake} onChange={(e) => set("wake", e.target.value)} /></label>
            <label className="field" style={{ flex: 1 }}>Bedtime<input className="input" type="time" value={p.sleep} onChange={(e) => set("sleep", e.target.value)} /></label>
          </div>
          <p className="faint">I&apos;ll keep reminders inside your waking hours and build your daily schedule around this.</p>
        </div>
      )}

      {step === 6 && (
        <div className="stack">
          <h1 className="title">What matters to you?</h1>
          <div className="row wrap">
            {GOALS.filter((g) => !(minor && g.adultOnly)).map((g) => <button key={g.id} className="chip" aria-pressed={p.goals.includes(g.id)} onClick={() => set("goals", toggle(p.goals, g.id))}>{g.label}</button>)}
          </div>
          <Almat mood="motivational" size={120} />
        </div>
      )}

      <div className="row" style={{ marginTop: 28 }}>
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Back</button>}
        <div style={{ flex: 1 }} />
        {step < steps.length - 1 ? (
          <button className="btn primary" disabled={!canNext} onClick={() => { haptic(); setStep(step + 1); }}>{step === 0 ? "Let's begin" : "Continue"}</button>
        ) : (
          <button className="btn primary" disabled={p.age < 13} onClick={finish}>{initial ? "Save changes" : "Create my plan"}</button>
        )}
      </div>
    </div>
  );
}
