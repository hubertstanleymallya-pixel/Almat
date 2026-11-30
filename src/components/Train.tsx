"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Almat from "./Almat";
import { Icon, Seg, Sheet, haptic, speak } from "./ui";
import { setState, uid } from "@/lib/store";
import { EXERCISES, youtubeSearchUrl, getExercise, type Exercise } from "@/lib/exercises";
import { ACTIVITIES, ACTIVITY_SOURCE, activityInfo, type ActivityCategory } from "@/lib/activities";
import { generatePlan, planSequence, type Energy, type Focus, type Plan, type PlanInput } from "@/lib/workout";
import { dayKey, metKcal } from "@/lib/calc";
import { now as clockNow } from "@/lib/clock";
import type { AppState, WorkoutSession } from "@/lib/types";

const DURATIONS = [5, 10, 15, 20, 30, 45, 60] as const;

export default function Train({ s }: { s: AppState }) {
  const p = s.profile!;
  const [tab, setTab] = useState<"plan" | "library" | "activities">("plan");
  const [minutes, setMinutes] = useState<PlanInput["minutes"]>((DURATIONS as readonly number[]).includes(p.workoutMinutes) ? (p.workoutMinutes as PlanInput["minutes"]) : 20);
  const [focus, setFocus] = useState<Focus>("full-body");
  const [energy, setEnergy] = useState<Energy>("normal");
  const [unwell, setUnwell] = useState(false);
  const [seed, setSeed] = useState(() => new Date().getDate());
  const [playing, setPlaying] = useState<Plan | null>(null);
  const weight = p.weightKg ?? 70;

  const plan = useMemo(() => generatePlan({
    minutes, focus, energy, unwell, seed, equipment: p.equipment, experience: p.experience, limitations: p.limitations, history: s.workouts,
  }), [minutes, focus, energy, unwell, seed, p.equipment, p.experience, p.limitations, s.workouts]);

  const lastWeek = s.workouts.filter((w) => clockNow() - w.at < 7 * 86400000).length;
  const restSuggested = lastWeek >= 5 || s.workouts.slice(-2).every((w) => w && (w.rpe ?? 0) >= 9) && s.workouts.length >= 2;

  return (
    <div className="screen grid">
      <div className="topbar">
        <div><div className="eyebrow">Train</div><h1 className="title">Move your way</h1></div>
        <Almat mood="exercising" size={72} companion={s.companion} />
      </div>
      <Seg label="Train section" value={tab} onChange={setTab} options={[{ id: "plan", label: "Today's plan" }, { id: "library", label: "Exercises" }, { id: "activities", label: "Sports & activities" }]} />

      {tab === "plan" && (
        <>
          {restSuggested && <div className="card sunk">You&apos;ve trained hard recently. A recovery day or gentle mobility session could help you come back stronger.</div>}
          <div className="card stack">
            <div className="field">Duration (minutes)</div>
            <div className="row wrap">{DURATIONS.map((d) => <button key={d} className="chip" aria-pressed={minutes === d} onClick={() => setMinutes(d)}>{d}</button>)}</div>
            <div className="field">Focus</div>
            <div className="row wrap">
              {(["full-body", "upper", "lower", "core", "cardio", "mobility"] as Focus[]).map((f) => <button key={f} className="chip" aria-pressed={focus === f} onClick={() => setFocus(f)} style={{ textTransform: "capitalize" }}>{f.replace("-", " ")}</button>)}
            </div>
            <div className="field">How&apos;s your energy?</div>
            <Seg label="Energy" value={energy} onChange={setEnergy} options={[{ id: "low", label: "Low" }, { id: "normal", label: "Okay" }, { id: "high", label: "Great" }]} />
            <label className="row"><input type="checkbox" checked={unwell} onChange={(e) => setUnwell(e.target.checked)} /> I have pain, feel ill, dizzy or unusually exhausted</label>
          </div>

          <div className="card">
            <div className="row-between">
              <div><h2 className="h2" style={{ margin: 0 }}>{plan.title}</h2><div className="faint">{plan.steps.filter((x) => x.phase === "main").length} main exercises · {plan.intensity}</div></div>
              <button className="btn sm ghost" onClick={() => setSeed(seed + 1)} aria-label="Shuffle exercises">↻ Shuffle</button>
            </div>
            {plan.notes.map((n, i) => <p key={i} className="faint" style={{ margin: "8px 0 0" }}>{n}</p>)}
            <div className="list" style={{ marginTop: 10 }}>
              {plan.steps.map((st, i) => (
                <div key={i} className="list-item">
                  <span className="badge" style={{ minWidth: 72, textAlign: "center" }}>{st.phase}</span>
                  <div style={{ flex: 1 }}>
                    <div className="h3">{st.exercise.name}</div>
                    <div className="tiny">{st.sets > 1 ? `${st.sets} × ` : ""}{st.reps ? `${st.reps} reps` : `${st.seconds}s`}{st.restSeconds && st.phase === "main" ? ` · rest ${st.restSeconds}s` : ""} · {st.exercise.muscles.join(", ")}</div>
                  </div>
                </div>
              ))}
            </div>
            <button className="btn primary block" style={{ marginTop: 14 }} onClick={() => { haptic([10, 40, 10]); setPlaying(plan); }}>{Icon.play} Start guided workout</button>
          </div>
        </>
      )}

      {tab === "library" && <Library />}
      {tab === "activities" && <Activities s={s} weight={weight} />}

      {playing && <WorkoutPlayer plan={playing} weight={weight} lang={p.language} reduced={s.settings.reducedMotion} onExit={() => setPlaying(null)} />}
    </div>
  );
}

function Library() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [open, setOpen] = useState<Exercise | null>(null);
  const list = EXERCISES.filter((e) => (cat === "all" || e.category === cat) && e.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="card stack">
      <input className="input" placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="scroll-x">{["all", "warm-up", "strength", "core", "cardio", "mobility", "cool-down"].map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)} style={{ textTransform: "capitalize", flexShrink: 0 }}>{c}</button>)}</div>
      <div className="list">
        {list.map((e) => (
          <button key={e.id} className="list-item" style={{ background: "none", border: 0, textAlign: "left", width: "100%" }} onClick={() => setOpen(e)}>
            <div><div className="h3">{e.name}</div><div className="tiny">{e.muscles.join(", ")} · {e.equipment.length ? e.equipment.join(", ") : "no equipment"}</div></div>
            <span className="badge">{["", "Beginner", "Intermediate", "Advanced"][e.level]}</span>
          </button>
        ))}
      </div>
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""}>
        {open && <ExerciseDetail e={open} />}
      </Sheet>
    </div>
  );
}

function ExerciseDetail({ e }: { e: Exercise }) {
  const easier = e.easier ? getExercise(e.easier) : undefined;
  const harder = e.harder ? getExercise(e.harder) : undefined;
  return (
    <div className="stack">
      <div className="row wrap" style={{ gap: 6 }}>
        <span className="badge accent">{e.category}</span><span className="badge">{["", "Beginner", "Intermediate", "Advanced"][e.level]}</span>
        <span className="badge">{e.impact} impact</span><span className="badge">{e.mode === "reps" ? `${e.reps} reps` : `${e.seconds}s`}</span>
      </div>
      <div><div className="h3">Targets</div><p className="muted" style={{ margin: 0 }}>{e.muscles.join(", ")}</p></div>
      <div><div className="h3">Equipment</div><p className="muted" style={{ margin: 0 }}>{e.equipment.length ? e.equipment.join(", ") : "None"}</p></div>
      <div><div className="h3">How to</div><ol style={{ margin: "4px 0 0 18px", padding: 0 }}>{e.steps.map((s, i) => <li key={i}>{s}</li>)}</ol></div>
      <div><div className="h3">Common mistakes</div><ul style={{ margin: "4px 0 0 18px", padding: 0 }}>{e.mistakes.map((s, i) => <li key={i} className="muted">{s}</li>)}</ul></div>
      {(easier || harder) && <div className="faint">{easier && <>Easier: <b>{easier.name}</b>. </>}{harder && <>Harder: <b>{harder.name}</b>.</>}</div>}
      <a className="btn" href={youtubeSearchUrl(e.name)} target="_blank" rel="noopener noreferrer">▶ Find demonstration videos on YouTube</a>
      <p className="tiny">Opens YouTube search. Watching a video does not log a workout.</p>
    </div>
  );
}

function Activities({ s, weight }: { s: AppState; weight: number }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<ActivityCategory | "all" | "fav">("all");
  const [sel, setSel] = useState<(typeof ACTIVITIES)[number] | null>(null);
  const [mins, setMins] = useState(30);
  const [day, setDay] = useState(dayKey());
  const favs = s.favourites.activities;
  const cats = Array.from(new Set(ACTIVITIES.map((a) => a.category)));
  const list = ACTIVITIES.filter((a) => (cat === "all" || (cat === "fav" ? favs.includes(a.id) : a.category === cat)) && a.name.toLowerCase().includes(q.toLowerCase()));
  const est = sel ? metKcal(sel.met, weight, mins) : null;
  const recent = [...s.activities].sort((a, b) => b.at - a.at).slice(0, 6);

  return (
    <div className="grid">
      <div className="card stack">
        <input className="input" placeholder={`Search ${ACTIVITIES.length} activities & sports`} value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="scroll-x">
          {(["all", "fav", ...cats] as const).map((c) => <button key={c} className="chip" style={{ flexShrink: 0 }} aria-pressed={cat === c} onClick={() => setCat(c as typeof cat)}>{c === "fav" ? "★ Favourites" : c === "all" ? "All" : c}</button>)}
        </div>
        <div className="list" style={{ maxHeight: 420, overflow: "auto" }}>
          {list.map((a) => (
            <div key={a.id} className="list-item">
              <button style={{ background: "none", border: 0, textAlign: "left", flex: 1, padding: 0 }} onClick={() => setSel(a)}>
                <div>{a.name}</div><div className="tiny">{a.category} · {activityInfo(a).intensity} · ~{metKcal(a.met, weight, 30).active} active kcal / 30 min</div>
              </button>
              <button className="btn sm ghost" aria-label={favs.includes(a.id) ? "Remove favourite" : "Add favourite"} onClick={() => setState((st) => ({ ...st, favourites: { ...st.favourites, activities: favs.includes(a.id) ? favs.filter((x) => x !== a.id) : [...favs, a.id] } }))}>{favs.includes(a.id) ? "★" : "☆"}</button>
            </div>
          ))}
          {list.length === 0 && <p className="faint">No matches.</p>}
        </div>
      </div>

      {recent.length > 0 && (
        <div className="card">
          <h2 className="h2">Recent activity</h2>
          <div className="list">
            {recent.map((r) => (
              <div key={r.id} className="list-item">
                <div><div>{r.name}</div><div className="tiny">{r.day} · {r.minutes} min · {r.kcalActive} active kcal · {r.source === "workout" ? "guided workout" : "manual estimate"}</div></div>
                <button className="btn sm ghost danger" onClick={() => setState((st) => ({ ...st, activities: st.activities.filter((x) => x.id !== r.id) }))} aria-label="Delete activity">🗑</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Sheet open={!!sel} onClose={() => setSel(null)} title={sel?.name ?? ""}>
        {sel && est && (
          <div className="stack">
            <div className="row wrap" style={{ gap: 6 }}><span className="badge accent">{sel.category}</span><span className="badge">{activityInfo(sel).intensity}</span><span className="badge">{activityInfo(sel).difficulty}</span><span className="badge">MET {sel.met}</span></div>
            <p className="muted" style={{ margin: 0 }}><b>Benefits:</b> {activityInfo(sel).benefits}</p>
            <p className="muted" style={{ margin: 0 }}><b>Safety:</b> {activityInfo(sel).safety}</p>
            <div className="row">
              <label className="field" style={{ flex: 1 }}>Minutes<input className="input" type="number" min={1} max={600} value={mins} onChange={(e) => setMins(Math.min(600, Math.max(0, parseInt(e.target.value) || 0)))} /></label>
              <label className="field" style={{ flex: 1 }}>Date<input className="input" type="date" value={day} max={dayKey()} onChange={(e) => setDay(e.target.value || dayKey())} /></label>
            </div>
            <div className="card sunk">
              <div className="row-between"><span>Active energy (estimate)</span><b>{est.active} kcal</b></div>
              <div className="row-between tiny"><span>Resting energy during this time</span><span>{est.resting} kcal</span></div>
              <div className="row-between tiny"><span>Total estimated expenditure</span><span>{est.gross} kcal</span></div>
              <p className="tiny" style={{ marginBottom: 0 }}>Manual estimate: MET × {s.profile?.weightKg ? "your weight" : "a 70 kg reference weight"} × time. {ACTIVITY_SOURCE}. Device-recorded energy from Apple Health will take priority once connected.</p>
            </div>
            <button className="btn primary" disabled={mins <= 0} onClick={() => {
              setState((st) => ({ ...st, activities: [...st.activities, { id: uid(), day, activityId: sel.id, name: sel.name, minutes: mins, kcalActive: est.active, kcalGross: est.gross, source: "manual-estimate", at: Date.now() }] }));
              haptic([10, 30, 10]); setSel(null);
            }}>Log activity</button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function beep(freq = 880, ms = 120) {
  try {
    const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Ctx = W.AudioContext ?? W.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = freq; g.gain.value = 0.08; o.connect(g); g.connect(ctx.destination); o.start();
    setTimeout(() => { o.stop(); ctx.close(); }, ms);
  } catch {}
}

function WorkoutPlayer({ plan, weight, lang, onExit, reduced }: { plan: Plan; weight: number; lang: string; onExit: () => void; reduced: boolean }) {
  const seq = useMemo(() => planSequence(plan), [plan]);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [voice, setVoice] = useState(true);
  const [done, setDone] = useState<Record<number, "done" | "skipped">>({});
  const [finished, setFinished] = useState(false);
  const [rpe, setRpe] = useState(6);
  const [fb, setFb] = useState<WorkoutSession["feedback"]>("just-right");
  const startedAt = useRef(Date.now());
  const pausedTotal = useRef(0);
  const pauseStart = useRef<number | null>(null);
  // Timestamp-based timer survives backgrounding (browsers throttle intervals).
  const blockLen = (i: number) => { const b = seq[i]; if (!b) return null; const sec = b.kind === "rest" ? b.step.restSeconds : b.step.seconds; return sec != null ? sec : null; };
  const [blockEnd, setBlockEnd] = useState<number | null>(() => { const l = blockLen(0); return l != null ? clockNow() + l * 1000 : null; });
  const [now, setNow] = useState(clockNow);
  const cur = seq[idx];
  const timed = cur && (cur.kind === "rest" || cur.step.seconds != null);
  const blockSeconds = cur ? (cur.kind === "rest" ? cur.step.restSeconds : cur.step.seconds ?? 0) : 0;
  const remaining = blockEnd ? Math.max(0, Math.ceil((blockEnd - now) / 1000)) : blockSeconds;

  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<typeof lock> } }).wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => { lock?.release().catch(() => {}); window.speechSynthesis?.cancel(); };
  }, []);

  useEffect(() => {
    if (!cur || finished) return;
    if (voice) speak(cur.kind === "rest" ? `Rest. Next: ${seq[idx + 1]?.step.exercise.name ?? "cool down"}` : `${cur.step.exercise.name}. ${cur.step.reps ? `${cur.step.reps} reps` : `${cur.step.seconds} seconds`}`, lang);
    haptic(cur.kind === "rest" ? 20 : [15, 50, 15]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, finished]);

  useEffect(() => {
    if (paused || finished) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [paused, finished]);

  useEffect(() => {
    if (!timed || paused || finished || blockEnd == null) return;
    if (remaining <= 3 && remaining > 0 && voice) beep(660, 80);
    if (remaining === 0) next("done");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  function next(mark: "done" | "skipped") {
    if (cur?.kind === "work") setDone((d) => ({ ...d, [idx]: mark }));
    if (mark === "skipped" && cur?.kind === "work" && seq[idx + 1]?.kind === "rest") { advance(idx + 2); return; }
    advance(idx + 1);
  }
  function advance(i: number) {
    if (i >= seq.length) { beep(1046, 250); setFinished(true); return; }
    const l = blockLen(i);
    setBlockEnd(l != null ? Date.now() + l * 1000 : null);
    setNow(Date.now());
    setIdx(i);
  }
  function togglePause() {
    if (!paused) { pauseStart.current = Date.now(); setPaused(true); }
    else {
      const d = Date.now() - (pauseStart.current ?? Date.now());
      pausedTotal.current += d;
      setBlockEnd((e) => (e ? e + d : e));
      setNow(Date.now());
      setPaused(false);
    }
  }

  function save() {
    const actualSeconds = Math.round((Date.now() - startedAt.current - pausedTotal.current) / 1000);
    const workIdx = seq.map((x, i) => ({ x, i })).filter((o) => o.x.kind === "work");
    const byEx = new Map<string, { id: string; name: string; completed: boolean; skipped: boolean }>();
    workIdx.forEach(({ x, i }) => {
      const prev = byEx.get(x.step.exercise.id);
      const completed = done[i] === "done";
      byEx.set(x.step.exercise.id, { id: x.step.exercise.id, name: x.step.exercise.name, completed: (prev?.completed ?? false) || completed, skipped: !completed && (prev?.skipped ?? true) });
    });
    const completedWork = workIdx.filter(({ i }) => done[i] === "done").map(({ x }) => x);
    const avgMet = completedWork.length ? completedWork.reduce((a, x) => a + x.step.exercise.met, 0) / completedWork.length : 3;
    const kcal = metKcal(avgMet, weight, actualSeconds / 60);
    const day = dayKey();
    const id = uid();
    setState((st) => ({
      ...st,
      workouts: [...st.workouts, { id, day, title: plan.title, plannedMinutes: plan.minutes, actualSeconds, exercises: [...byEx.values()], rpe, feedback: fb, kcalActive: kcal.active, at: Date.now() }],
      activities: actualSeconds >= 60 ? [...st.activities, { id: uid(), day, activityId: "circuit", name: `Workout: ${plan.title}`, minutes: Math.round(actualSeconds / 60), kcalActive: kcal.active, kcalGross: kcal.gross, source: "workout", at: Date.now() }] : st.activities,
    }));
    onExit();
  }

  const progress = Math.round((idx / seq.length) * 100);
  const ex = cur?.step.exercise;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 90, background: "var(--bg)", overflow: "auto", padding: "calc(env(safe-area-inset-top) + 14px) 18px calc(env(safe-area-inset-bottom) + 20px)" }} className={reduced ? "reduce-motion" : undefined}>
      <div style={{ maxWidth: 620, margin: "0 auto" }} className="stack">
        <div className="row-between">
          <button className="btn sm ghost" onClick={() => (finished || confirm("End workout? Progress so far won't be saved.")) && onExit()}>✕ End</button>
          <span className="faint">{plan.title}</span>
          <button className="btn sm ghost" onClick={() => setVoice(!voice)} aria-pressed={voice}>{voice ? "🔊" : "🔇"}</button>
        </div>
        <div className="bar"><span style={{ width: `${finished ? 100 : progress}%` }} /></div>

        {!finished && cur && ex ? (
          <>
            <div className="stack" style={{ alignItems: "center", textAlign: "center", paddingTop: 10 }}>
              <span className="badge accent">{cur.kind === "rest" ? "Rest" : `${cur.step.phase}${cur.step.sets > 1 ? ` · set ${cur.set}/${cur.step.sets}` : ""}`}</span>
              <Almat mood={cur.kind === "rest" ? "relaxing" : "exercising"} size={150} />
              <h1 className="title" style={{ fontSize: 30 }}>{cur.kind === "rest" ? `Up next: ${seq[idx + 1]?.step.exercise.name ?? "finish"}` : ex.name}</h1>
              <div style={{ fontSize: 64, fontWeight: 800, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }} aria-live="polite">
                {timed ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}` : `${cur.step.reps} reps`}
              </div>
            </div>
            {cur.kind === "work" && (
              <div className="card sunk">
                <ol style={{ margin: "0 0 0 18px", padding: 0 }}>{ex.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
                <p className="tiny" style={{ marginBottom: 0 }}>Avoid: {ex.mistakes.join("; ")}. Stop if you feel sharp pain or dizziness.</p>
              </div>
            )}
            <div className="row" style={{ justifyContent: "center", gap: 12 }}>
              <button className="btn" onClick={() => next("skipped")}>Skip</button>
              {timed ? (
                <button className="btn primary" style={{ minWidth: 120 }} onClick={togglePause}>{paused ? <>{Icon.play} Resume</> : <>{Icon.pause} Pause</>}</button>
              ) : (
                <button className="btn primary" style={{ minWidth: 120 }} onClick={() => next("done")}>✓ Done</button>
              )}
              {timed && <button className="btn" onClick={() => next("done")}>Next</button>}
            </div>
          </>
        ) : (
          <div className="stack" style={{ alignItems: "center", textAlign: "center" }}>
            <Almat mood="celebrating" size={170} />
            <h1 className="title">Workout complete!</h1>
            <p className="muted">{Object.values(done).filter((x) => x === "done").length} of {seq.filter((x) => x.kind === "work").length} blocks completed · {Math.round((Date.now() - startedAt.current - pausedTotal.current) / 60000)} min</p>
            <div className="card" style={{ width: "100%", textAlign: "left" }}>
              <div className="field">How hard was it? (RPE {rpe}/10)</div>
              <input type="range" min={1} max={10} value={rpe} onChange={(e) => setRpe(parseInt(e.target.value))} style={{ width: "100%", accentColor: "var(--accent)" }} aria-label="Perceived exertion" />
              <div className="row wrap" style={{ marginTop: 10 }}>
                {(["too-easy", "just-right", "too-hard", "pain"] as const).map((f) => <button key={f} className="chip" aria-pressed={fb === f} onClick={() => setFb(f)}>{{ "too-easy": "Too easy", "just-right": "Just right", "too-hard": "Too hard", pain: "I felt pain" }[f]}</button>)}
              </div>
              {fb === "pain" && <p className="faint">Thanks for telling me. Your next plans will be gentle, recovery-focused sessions. If pain persists, please see a health professional.</p>}
            </div>
            <button className="btn primary block" onClick={save}>Save to history</button>
          </div>
        )}
      </div>
    </div>
  );
}
