"use client";
import { useMemo } from "react";
import Almat, { type Mood } from "./Almat";
import { Bar, Icon, Ring, haptic } from "./ui";
import { setState, uid } from "@/lib/store";
import { dayKey, dailyTargets } from "@/lib/calc";
import { dayTotals, xp } from "@/lib/insights";
import { scheduleWithState } from "@/lib/schedule";
import type { AppState } from "@/lib/types";

export function addWater(ml: number) {
  haptic(12);
  setState((s) => ({ ...s, water: [...s.water, { id: uid(), day: dayKey(), ml, at: Date.now() }] }));
}

const AMOUNTS = [100, 150, 250, 330, 500, 750];

export default function Home({ s, go }: { s: AppState; go: (tab: string) => void }) {
  const p = s.profile!;
  const t = dayTotals(s, dayKey());
  const targets = dailyTargets({ age: p.age, sex: p.sex, weightKg: p.weightKg ?? 0, heightCm: p.heightCm, activity: p.activity, goal: p.goals[0] ?? "healthy" });
  const showKcal = p.age >= 18 && p.showCalories && targets;
  const hour = new Date().getHours();
  const sw = p.language === "sw";
  const greet = sw ? (hour < 12 ? "Habari za asubuhi" : hour < 17 ? "Habari za mchana" : "Habari za jioni") : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const level = xp(s);
  const schedule = useMemo(() => scheduleWithState(s), [s]);
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const upcoming = schedule.filter((x) => !x.status && x.minutes >= nowMin - 30).slice(0, 4);

  const mood: Mood =
    hour >= 22 || hour < 5 ? "sleeping"
    : t.workouts > 0 ? "celebrating"
    : t.waterMl >= s.settings.waterGoalMl ? "excited"
    : t.mealsLogged === 0 && t.waterMl === 0 ? "curious"
    : "happy";
  const message =
    mood === "sleeping" ? "Rest well — recovery is part of the plan."
    : t.workouts > 0 ? "Workout done today. That's a real win!"
    : t.waterMl >= s.settings.waterGoalMl ? "Hydration goal reached. Nicely done."
    : !t.hasAnyRecord ? "Fresh day. Log a meal or a glass of water whenever you're ready."
    : `You've logged ${t.mealsLogged} meal${t.mealsLogged === 1 ? "" : "s"} and ${t.waterMl} ml water so far.`;

  function mark(id: string, v: { status: "done" | "skipped" } | { shiftMin: number }) {
    haptic(8);
    setState((st) => {
      const today = dayKey();
      const cur = st.schedule?.[today] ?? {};
      const prev = cur[id];
      const next = "shiftMin" in v && prev && "shiftMin" in prev ? { shiftMin: prev.shiftMin + v.shiftMin } : v;
      return { ...st, schedule: { ...(st.schedule ?? {}), [today]: { ...cur, [id]: next } } };
    });
  }

  return (
    <div className="screen grid">
      <div className="topbar">
        <div>
          <div className="eyebrow">{new Date().toLocaleDateString(sw ? "sw-TZ" : undefined, { weekday: "long", day: "numeric", month: "long" })}</div>
          <h1 className="title">{greet}, {p.name}</h1>
        </div>
        <button className="btn ghost" onClick={() => go("profile")} aria-label="Profile and settings">{Icon.gear}</button>
      </div>

      <div className="card hero row" style={{ gap: 16, alignItems: "center" }}>
        <Almat mood={mood} size={104} companion={s.companion} />
        <div style={{ flex: 1 }}>
          <div className="h3">ALMAT</div>
          <p className="muted" style={{ margin: "4px 0 10px" }}>{message}</p>
          <div className="row" style={{ gap: 8 }}>
            <span className="badge accent">Level {level.level}</span>
            <div style={{ flex: 1 }}><Bar value={level.into} max={level.next} /></div>
          </div>
        </div>
      </div>

      <div className="grid-3">
        <div className="card row" style={{ gap: 14 }}>
          {showKcal ? (
            <Ring value={t.nutrition.kcal} max={targets!.kcal} label={String(t.nutrition.kcal)} sub={`of ${targets!.kcal} kcal`} />
          ) : (
            <Ring value={t.mealsLogged} max={4} label={String(t.mealsLogged)} sub="meals logged" />
          )}
          <div className="stack" style={{ flex: 1, gap: 8 }}>
            <div className="h3">Nutrition</div>
            {(["protein", "carbs", "fat", "fibre"] as const).map((k) => (
              <div key={k}>
                <div className="row-between tiny"><span style={{ textTransform: "capitalize" }}>{k}</span><span>{t.nutrition[k]} g{targets && p.age >= 18 ? ` / ${targets[k]}` : ""}</span></div>
                <Bar value={t.nutrition[k]} max={targets && p.age >= 18 ? targets[k] : 100} color={k === "protein" ? "var(--protein)" : k === "carbs" ? "var(--carbs)" : k === "fat" ? "var(--fat)" : "var(--accent)"} />
              </div>
            ))}
            <span className="tiny">Estimates based on your confirmed entries.</span>
          </div>
        </div>

        <div className="card">
          <div className="row" style={{ gap: 14 }}>
            <Ring value={t.waterMl} max={s.settings.waterGoalMl} color="var(--water)" label={`${(t.waterMl / 1000).toFixed(2)} L`} sub={`of ${(s.settings.waterGoalMl / 1000).toFixed(1)} L`} />
            <div className="stack" style={{ flex: 1 }}>
              <div className="h3 row" style={{ gap: 6, color: "var(--water)" }}>{Icon.drop}<span style={{ color: "var(--fg)" }}>Hydration</span></div>
              <div className="row wrap" style={{ gap: 6 }}>
                {AMOUNTS.map((a) => <button key={a} className="chip" onClick={() => addWater(a)}>+{a}</button>)}
                <button className="chip" onClick={() => { const v = parseInt(prompt("Custom amount (ml)") ?? ""); if (v > 0 && v <= 2000) addWater(v); }}>Custom</button>
              </div>
            </div>
          </div>
          {t.waterMl > 0 && (
            <button className="btn sm ghost" style={{ marginTop: 8 }} onClick={() => setState((st) => { const last = [...st.water].reverse().find((w) => w.day === dayKey()); return last ? { ...st, water: st.water.filter((w) => w.id !== last.id) } : st; })}>Undo last</button>
          )}
        </div>

        <div className="card row" style={{ gap: 14 }}>
          <Ring value={t.activeMin} max={30} color="var(--protein)" label={`${t.activeMin}`} sub="active min" />
          <div className="stack" style={{ flex: 1 }}>
            <div className="h3">Activity</div>
            <div className="muted">{t.workouts} workout{t.workouts === 1 ? "" : "s"} · {t.activeKcal} active kcal (est.)</div>
            <div className="tiny">Apple Health data appears here once the native iOS app is connected.</div>
            <button className="btn sm" onClick={() => go("train")}>Log or start a workout</button>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="row-between"><h2 className="h2">Up next</h2><span className="tiny">Your daily plan</span></div>
          {upcoming.length === 0 ? <p className="muted">All done for today. Enjoy your evening.</p> : (
            <div className="list">
              {upcoming.map((it) => (
                <div key={it.id} className="list-item">
                  <div style={{ minWidth: 48, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{it.time}</div>
                  <div style={{ flex: 1 }}>
                    <div className="h3">{it.title}</div>
                    <div className="faint">{it.detail}</div>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    <button className="btn sm" onClick={() => { mark(it.id, { status: "done" }); if (it.kind === "hydration") addWater(250); if (it.kind === "meal") go("scan"); if (it.kind === "workout") go("train"); }} aria-label={`Do ${it.title}`}>✓</button>
                    <button className="btn sm ghost" onClick={() => mark(it.id, { shiftMin: 30 })} aria-label={`Move ${it.title} 30 minutes later`}>+30m</button>
                    <button className="btn sm ghost" onClick={() => mark(it.id, { status: "skipped" })} aria-label={`Skip ${it.title}`}>✕</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="h2">Quick actions</h2>
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <button className="btn" onClick={() => go("scan")}>📷 Scan a meal</button>
            <button className="btn" onClick={() => go("train")}>⚡ Start workout</button>
            <button className="btn" onClick={() => go("almat")}>💬 Ask ALMAT</button>
            <button className="btn" onClick={() => go("insights")}>📈 Weekly report</button>
          </div>
        </div>
      </div>
    </div>
  );
}
