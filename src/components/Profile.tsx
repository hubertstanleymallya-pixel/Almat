"use client";
import { useRef, useState } from "react";
import Almat from "./Almat";
import Onboarding from "./Onboarding";
import { Seg } from "./ui";
import { exportData, importData, resetAll, setState } from "@/lib/store";
import { UNLOCKS, xp } from "@/lib/insights";
import { dayKey, dailyTargets, suggestedWaterMl } from "@/lib/calc";
import type { AppState, Companion, Settings } from "@/lib/types";

const COLORS = ["#10e39a", "#2f9bff", "#a77bff", "#ff7a59", "#f6b73c", "#ff5a9e"];

export default function Profile({ s, back }: { s: AppState; back: () => void }) {
  const [editing, setEditing] = useState(false);
  const [journal, setJournal] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const p = s.profile!;
  const lvl = xp(s);
  const set = (patch: Partial<Settings>) => setState((st) => ({ ...st, settings: { ...st.settings, ...patch } }));
  const setC = (patch: Partial<Companion>) => setState((st) => ({ ...st, companion: { ...st.companion, ...patch } }));
  const targets = dailyTargets({ age: p.age, sex: p.sex, weightKg: p.weightKg ?? 0, heightCm: p.heightCm, activity: p.activity, goal: p.goals[0] ?? "healthy" });
  const unlocked = (k: "accessory" | "scene", v: string) => (UNLOCKS.find((u) => (u as Record<string, unknown>)[k] === v)?.level ?? 99) <= lvl.level;

  if (editing) return <Onboarding initial={p} onDone={() => setEditing(false)} />;

  async function enableNotifications() {
    if (!("Notification" in window)) { alert("Notifications aren't supported in this browser. On iPhone, add ALMAT to your Home Screen first (Share → Add to Home Screen)."); return; }
    const r = await Notification.requestPermission();
    if (r === "granted") set({ hydrationReminders: true });
    else alert("Notifications were not allowed. You'll still see in-app reminders while ALMAT is open.");
  }

  return (
    <div className="screen grid">
      <div className="topbar">
        <button className="btn ghost" onClick={back}>‹ Back</button>
        <h1 className="title" style={{ fontSize: 26 }}>Profile &amp; settings</h1>
        <span />
      </div>

      <div className="card hero row" style={{ gap: 16 }}>
        <Almat mood="happy" size={96} companion={s.companion} />
        <div style={{ flex: 1 }}>
          <div className="h3">{p.name}</div>
          <div className="faint">{p.age} yrs · {p.heightCm} cm{p.weightKg ? ` · ${p.weightKg} kg` : ""} · {p.experience}</div>
          <div className="faint">Goals: {p.goals.join(", ")}</div>
          {p.age < 18 && <span className="badge accent">Youth wellness mode</span>}
          <div style={{ marginTop: 8 }}><button className="btn sm" onClick={() => setEditing(true)}>Edit profile &amp; preferences</button></div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack">
          <h2 className="h2">Customise ALMAT</h2>
          <div className="row wrap">{COLORS.map((c) => <button key={c} onClick={() => setC({ color: c })} aria-label={`Colour ${c}`} aria-pressed={s.companion.color === c} style={{ width: 34, height: 34, borderRadius: 17, background: c, border: s.companion.color === c ? "3px solid var(--fg)" : "2px solid var(--line)" }} />)}</div>
          <div className="field">Accessory</div>
          <div className="row wrap">{(["none", "headband", "cap", "headphones", "crown"] as const).map((a) => (
            <button key={a} className="chip" disabled={!unlocked("accessory", a)} aria-pressed={s.companion.accessory === a} onClick={() => setC({ accessory: a })}>{unlocked("accessory", a) ? a : `🔒 ${a} (L${UNLOCKS.find((u) => (u as Record<string, unknown>).accessory === a)?.level})`}</button>
          ))}</div>
          <div className="field">Environment</div>
          <div className="row wrap">{(["studio", "savanna", "ocean", "night"] as const).map((a) => (
            <button key={a} className="chip" disabled={!unlocked("scene", a)} aria-pressed={s.companion.scene === a} onClick={() => setC({ scene: a })}>{unlocked("scene", a) ? a : `🔒 ${a} (L${UNLOCKS.find((u) => (u as Record<string, unknown>).scene === a)?.level})`}</button>
          ))}</div>
          <p className="tiny">Unlock more as you level up (Level {lvl.level}, {lvl.total} XP).</p>
        </div>

        <div className="card stack">
          <h2 className="h2">Hydration</h2>
          <label className="field">Daily goal (ml)<input className="input" type="number" min={500} max={6000} step={250} value={s.settings.waterGoalMl} onChange={(e) => set({ waterGoalMl: Math.min(6000, Math.max(500, parseInt(e.target.value) || 2000)) })} /></label>
          <p className="tiny">Suggested for you: {suggestedWaterMl(p.weightKg)} ml from drinks. Needs vary with heat and activity; food also provides water.</p>
          <label className="row"><input type="checkbox" checked={s.settings.hydrationReminders} onChange={(e) => (e.target.checked ? enableNotifications() : set({ hydrationReminders: false }))} /> Hydration reminders</label>
          <div className="row">
            <label className="field" style={{ flex: 1 }}>Every
              <select className="input" value={s.settings.reminderEveryMin} onChange={(e) => set({ reminderEveryMin: parseInt(e.target.value) })}>{[45, 60, 90, 120].map((m) => <option key={m} value={m}>{m} min</option>)}</select>
            </label>
            <label className="field" style={{ flex: 1 }}>Quiet from<input className="input" type="time" value={s.settings.quietStart} onChange={(e) => set({ quietStart: e.target.value })} /></label>
            <label className="field" style={{ flex: 1 }}>to<input className="input" type="time" value={s.settings.quietEnd} onChange={(e) => set({ quietEnd: e.target.value })} /></label>
          </div>
          <p className="tiny">Web reminders fire while ALMAT is open (or installed and running). Reliable background reminders arrive with the native iOS app (local notifications). Reminders pause outside your waking hours and once you reach your goal.</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack">
          <h2 className="h2">Notifications</h2>
          {(Object.keys(s.settings.notify) as (keyof Settings["notify"])[]).map((k) => (
            <label key={k} className="row-between"><span style={{ textTransform: "capitalize" }}>{k === "report" ? "Weekly report" : k}</span><input type="checkbox" checked={s.settings.notify[k]} onChange={(e) => set({ notify: { ...s.settings.notify, [k]: e.target.checked } })} /></label>
          ))}
          <label className="field">Weekly report day
            <select className="input" value={s.settings.reportDay} onChange={(e) => set({ reportDay: parseInt(e.target.value) })}>{["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
          </label>
        </div>

        <div className="card stack">
          <h2 className="h2">Appearance &amp; accessibility</h2>
          <Seg label="Theme" value={s.settings.theme} onChange={(v) => set({ theme: v })} options={[{ id: "system", label: "System" }, { id: "dark", label: "Dark" }, { id: "light", label: "Light" }]} />
          <label className="row-between"><span>Reduce motion</span><input type="checkbox" checked={s.settings.reducedMotion} onChange={(e) => set({ reducedMotion: e.target.checked })} /></label>
          <label className="row-between"><span>Language</span>
            <select className="input" style={{ width: 160 }} value={p.language} onChange={(e) => setState((st) => ({ ...st, profile: { ...st.profile!, language: e.target.value as "en" | "sw" } }))}><option value="en">English</option><option value="sw">Kiswahili (partial)</option></select>
          </label>
          {p.age >= 18 && <label className="row-between"><span>Show calorie numbers</span><input type="checkbox" checked={p.showCalories} onChange={(e) => setState((st) => ({ ...st, profile: { ...st.profile!, showCalories: e.target.checked } }))} /></label>}
          {targets && p.showCalories && <p className="tiny">Optional daily guide: ~{targets.kcal} kcal, {targets.protein} g protein, {targets.fibre} g fibre (Mifflin–St Jeor estimate). A guide, not a rule.</p>}
        </div>
      </div>

      <div className="card stack">
        <h2 className="h2">Wellness journal</h2>
        <textarea className="input" rows={3} value={journal} onChange={(e) => setJournal(e.target.value)} placeholder="How did today feel? One small win…" maxLength={2000} />
        <button className="btn" disabled={!journal.trim()} onClick={() => { setState((st) => ({ ...st, journal: [...st.journal, { day: dayKey(), text: journal.trim() }] })); setJournal(""); }}>Save entry</button>
        {[...s.journal].reverse().slice(0, 5).map((j, i) => <div key={i} className="card sunk" style={{ padding: 12 }}><div className="tiny">{j.day}</div>{j.text}</div>)}
      </div>

      <div className="grid-2">
        <div className="card stack">
          <h2 className="h2">Apple Health</h2>
          <span className="badge warn" style={{ alignSelf: "flex-start" }}>Not connected</span>
          <p className="muted" style={{ margin: 0 }}>Browsers can&apos;t access HealthKit. Steps, heart rate, sleep and Apple Watch workouts sync through the native ALMAT iOS app, which is in development (see docs/HEALTHKIT.md). ALMAT never simulates a connection.</p>
          <button className="btn" disabled>Sync now (requires iOS app)</button>
        </div>
        <div className="card stack">
          <h2 className="h2">Privacy &amp; data</h2>
          <label className="row-between"><span>Share log summaries with ALMAT AI</span><input type="checkbox" checked={s.settings.shareWithAI} onChange={(e) => set({ shareWithAI: e.target.checked })} /></label>
          <label className="row-between"><span>Remember conversations on this device</span><input type="checkbox" checked={s.settings.aiMemory} onChange={(e) => { set({ aiMemory: e.target.checked }); if (!e.target.checked) setState((st) => ({ ...st, chat: [] })); }} /></label>
          <p className="tiny">Your data is stored only on this device in this phase. Food photos are sent to the AI service for analysis and are not stored by ALMAT.</p>
          <div className="row wrap">
            <button className="btn" onClick={() => { const blob = new Blob([exportData()], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `almat-export-${dayKey()}.json`; a.click(); URL.revokeObjectURL(a.href); }}>Export my data</button>
            <button className="btn" onClick={() => fileRef.current?.click()}>Import</button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { importData(await f.text()); alert("Data imported."); } catch (err) { alert(err instanceof Error ? err.message : "Import failed"); } }} />
          </div>
          <button className="btn danger" onClick={() => { if (confirm("Delete ALL your ALMAT data from this device? This cannot be undone.") && confirm("Are you sure? Export first if you want a copy.")) resetAll(); }}>Delete all my data</button>
        </div>
      </div>

      <p className="tiny" style={{ textAlign: "center" }}>ALMAT is a general wellness companion, not a medical device. If you have a medical condition, injury, are pregnant, or live with an eating disorder, please consult a qualified professional. ALMAT — Become Your Better Self.</p>
    </div>
  );
}
