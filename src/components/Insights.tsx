"use client";
import { useMemo, useState } from "react";
import Almat from "./Almat";
import { BarChart, Empty, Ring, Seg, Sheet } from "./ui";
import { badges, dayTotals, periodDays, rangeStats, weeklyReport, xp } from "@/lib/insights";
import { dayKey } from "@/lib/calc";
import type { AppState } from "@/lib/types";

type Period = "today" | "7" | "30" | "90" | "year" | "all" | "custom";

export default function Insights({ s }: { s: AppState }) {
  const [period, setPeriod] = useState<Period>("7");
  const [from, setFrom] = useState(() => dayKey(new Date(new Date().setDate(new Date().getDate() - 13))));
  const [to, setTo] = useState(dayKey());
  const [report, setReport] = useState(false);
  const [calDay, setCalDay] = useState<string | null>(null);
  const showKcal = (s.profile?.age ?? 0) >= 18 && s.profile?.showCalories !== false;

  const days = useMemo(() => {
    if (period !== "custom") return periodDays(period, s);
    const out: string[] = [];
    const a = new Date(from + "T12:00:00"), b = new Date(to + "T12:00:00");
    for (let d = a; d <= b && out.length < 3660; d = new Date(d.getTime() + 86400000)) out.push(dayKey(d));
    return out;
  }, [period, from, to, s]);
  const st = useMemo(() => rangeStats(s, days), [s, days]);

  // Aggregate long ranges by week so charts stay legible.
  const bucket = days.length > 60 ? 7 : 1;
  const series = (fn: (d: (typeof st.days)[number]) => number | null) => {
    const out: { label: string; value: number | null }[] = [];
    for (let i = 0; i < st.days.length; i += bucket) {
      const chunk = st.days.slice(i, i + bucket);
      const vals = chunk.map(fn).filter((v): v is number => v != null);
      const d = new Date(chunk[0].day + "T12:00:00");
      out.push({ label: bucket === 1 ? (days.length <= 7 ? d.toLocaleDateString(undefined, { weekday: "short" }) : String(d.getDate())) : d.toLocaleDateString(undefined, { day: "numeric", month: "short" }), value: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / (bucket === 1 ? 1 : vals.length)) : null });
    }
    return out;
  };

  const macro = st.macroTotals;
  const macroKcal = macro.protein * 4 + macro.carbs * 4 + macro.fat * 9 || 1;
  const b = badges(s);
  const lvl = xp(s);

  return (
    <div className="screen grid">
      <div className="topbar">
        <div><div className="eyebrow">Insights</div><h1 className="title">Your patterns</h1></div>
        <button className="btn primary" onClick={() => setReport(true)}>Weekly report</button>
      </div>

      <div className="scroll-x">
        <Seg<Period> label="Period" value={period} onChange={setPeriod} options={[{ id: "today", label: "Today" }, { id: "7", label: "7D" }, { id: "30", label: "30D" }, { id: "90", label: "90D" }, { id: "year", label: "Year" }, { id: "all", label: "All" }, { id: "custom", label: "Custom" }]} />
      </div>
      {period === "custom" && (
        <div className="row">
          <input className="input" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} aria-label="From" />
          <input className="input" type="date" value={to} min={from} max={dayKey()} onChange={(e) => setTo(e.target.value)} aria-label="To" />
        </div>
      )}

      {st.daysWithAnyRecord === 0 ? (
        <Empty title="No records in this period" text="Insights appear once you log meals, water or activities. Days without records are shown as missing — never as zero." />
      ) : (
        <>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
            <Stat label="Days with records" value={`${st.daysWithAnyRecord}/${days.length}`} />
            <Stat label="Active minutes" value={st.totalActiveMin} />
            <Stat label="Workouts" value={st.workouts} />
            <Stat label="Avg water (tracked days)" value={st.avgWater != null ? `${(st.avgWater / 1000).toFixed(1)} L` : "—"} />
            {showKcal && <Stat label="Avg kcal (logged days)" value={st.avgKcalOnLoggedDays ?? "—"} />}
            <Stat label="Avg protein (logged days)" value={st.avgProteinOnLoggedDays != null ? `${st.avgProteinOnLoggedDays} g` : "—"} />
          </div>

          <div className="grid-2">
            <div className="card"><h2 className="h2">{showKcal ? "Energy intake (kcal)" : "Protein (g)"}</h2>
              <BarChart data={series((d) => (d.mealsLogged ? (showKcal ? d.nutrition.kcal : d.nutrition.protein) : null))} />
              <p className="tiny">Grey ticks = no meals logged that day (missing data).</p>
            </div>
            <div className="card"><h2 className="h2">Water (ml)</h2><BarChart data={series((d) => (d.waterMl ? d.waterMl : null))} color="var(--water)" goal={bucket === 1 ? s.settings.waterGoalMl : undefined} /></div>
            <div className="card"><h2 className="h2">Active minutes</h2><BarChart data={series((d) => (d.hasAnyRecord ? d.activeMin : null))} color="var(--protein)" /></div>
            <div className="card">
              <h2 className="h2">Macronutrient split</h2>
              {st.daysWithMeals === 0 ? <p className="faint">No meals logged in this period.</p> : (
                <div className="row" style={{ gap: 18 }}>
                  <Ring value={macro.protein * 4} max={macroKcal} color="var(--protein)" size={110} label={`${Math.round((macro.protein * 400) / macroKcal)}%`} sub="protein" />
                  <div className="stack" style={{ gap: 6 }}>
                    {([["Protein", macro.protein * 4, "var(--protein)"], ["Carbs", macro.carbs * 4, "var(--carbs)"], ["Fat", macro.fat * 9, "var(--fat)"]] as const).map(([n, v, c]) => (
                      <div key={n} className="row"><span style={{ width: 10, height: 10, borderRadius: 3, background: c }} /> <span style={{ width: 60 }}>{n}</span><b>{Math.round((v / macroKcal) * 100)}%</b></div>
                    ))}
                    <span className="tiny">Share of energy from logged meals.</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <Calendar s={s} onPick={setCalDay} />

      <div className="card">
        <div className="row-between"><h2 className="h2">Achievements</h2><span className="badge accent">Level {lvl.level} · {lvl.total} XP</span></div>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
          {b.map((x) => (
            <div key={x.id} className="card flat" style={{ padding: 12, opacity: x.earned ? 1 : 0.5 }}>
              <div style={{ fontSize: 24 }}>{x.earned ? "🏅" : "🔒"}</div>
              <div className="h3">{x.name}</div><div className="tiny">{x.desc}</div>
            </div>
          ))}
        </div>
        <p className="tiny">XP rewards logging, movement, rest days and reflection. It never goes down.</p>
      </div>

      <Sheet open={!!calDay} onClose={() => setCalDay(null)} title={calDay ? new Date(calDay + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) : ""}>
        {calDay && <DayDetail s={s} day={calDay} showKcal={showKcal} />}
      </Sheet>
      {report && <WeeklyReport s={s} onClose={() => setReport(false)} showKcal={showKcal} />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="card" style={{ padding: 14 }}><div className="tiny">{label}</div><div style={{ fontSize: 24, fontWeight: 760, letterSpacing: "-0.02em" }}>{value}</div></div>;
}

function Calendar({ s, onPick }: { s: AppState; onPick: (d: string) => void }) {
  const [offset, setOffset] = useState(0);
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + offset);
  const first = (base.getDay() + 6) % 7; // Monday start
  const dim = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(first).fill(null), ...Array.from({ length: dim }, (_, i) => dayKey(new Date(base.getFullYear(), base.getMonth(), i + 1)))];
  return (
    <div className="card">
      <div className="row-between">
        <h2 className="h2" style={{ margin: 0 }}>{base.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
        <div className="row"><button className="btn sm ghost" onClick={() => setOffset(offset - 1)} aria-label="Previous month">‹</button><button className="btn sm ghost" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} aria-label="Next month">›</button></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginTop: 10 }}>
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={i} className="tiny" style={{ textAlign: "center" }}>{d}</div>)}
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const t = dayTotals(s, d);
          const future = d > dayKey();
          return (
            <button key={i} disabled={future} onClick={() => onPick(d)} style={{ aspectRatio: "1", borderRadius: 12, border: d === dayKey() ? "1.5px solid var(--accent)" : "1px solid var(--line)", background: t.hasAnyRecord ? "var(--accent-soft)" : "transparent", opacity: future ? 0.3 : 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, padding: 0 }} aria-label={`${d}${t.hasAnyRecord ? ", has records" : ""}`}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{Number(d.slice(8))}</span>
              <span style={{ display: "flex", gap: 2 }}>
                {t.mealsLogged > 0 && <i style={{ width: 4, height: 4, borderRadius: 4, background: "var(--carbs)" }} />}
                {t.waterMl > 0 && <i style={{ width: 4, height: 4, borderRadius: 4, background: "var(--water)" }} />}
                {t.activeMin > 0 && <i style={{ width: 4, height: 4, borderRadius: 4, background: "var(--protein)" }} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DayDetail({ s, day, showKcal }: { s: AppState; day: string; showKcal: boolean }) {
  const t = dayTotals(s, day);
  if (!t.hasAnyRecord) return <p className="muted">No records for this day.</p>;
  return (
    <div className="stack">
      <div className="faint">{showKcal ? `${t.nutrition.kcal} kcal · ` : ""}P {t.nutrition.protein} g · C {t.nutrition.carbs} g · F {t.nutrition.fat} g · Fibre {t.nutrition.fibre} g</div>
      <div className="faint">Water {t.waterMl} ml · Active {t.activeMin} min · {t.workouts} workout(s)</div>
      <div className="list">
        {s.meals.filter((m) => m.day === day).map((m) => <div key={m.id} className="list-item"><span className="badge">{m.slot}</span><span style={{ flex: 1 }}>{m.items.map((i) => i.name).join(", ")}</span></div>)}
        {s.activities.filter((a) => a.day === day).map((a) => <div key={a.id} className="list-item"><span className="badge accent">activity</span><span style={{ flex: 1 }}>{a.name} · {a.minutes} min</span></div>)}
      </div>
    </div>
  );
}

function WeeklyReport({ s, onClose, showKcal }: { s: AppState; onClose: () => void; showKcal: boolean }) {
  const r = weeklyReport(s);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" id="almat-report" role="dialog" aria-modal="true" aria-label="ALMAT Weekly Intelligence" onClick={(e) => e.stopPropagation()} style={{ width: "min(760px, 100%)" }}>
        <style>{`@media print { body * { visibility: hidden; } #almat-report, #almat-report * { visibility: visible; } #almat-report { position: absolute; inset: 0; max-height: none; overflow: visible; } .no-print { display: none !important; } }`}</style>
        <div className="row-between no-print"><span className="eyebrow">ALMAT Weekly Intelligence</span><button className="btn sm ghost" onClick={onClose}>✕</button></div>
        <div className="row" style={{ gap: 14, margin: "6px 0 14px" }}>
          <Almat mood="celebrating" size={80} companion={s.companion} />
          <div><h2 className="title" style={{ fontSize: 26 }}>Your week</h2><div className="faint">{r.days[0]} → {r.days[6]} · generated from your records</div></div>
        </div>

        <h3 className="h3">1. Overview</h3>
        <p className="muted">Records on {r.cur.daysWithAnyRecord} of 7 days{r.missingDays ? ` (${r.missingDays} day${r.missingDays > 1 ? "s" : ""} with no data)` : ""}. Meals logged on {r.cur.daysWithMeals} days{showKcal && r.cur.avgKcalOnLoggedDays ? `, averaging ${r.cur.avgKcalOnLoggedDays} kcal on those days` : ""}. {r.cur.totalActiveMin} active minutes, {r.cur.workouts} workouts. Hydration goal met on {r.waterGoalDays} day{r.waterGoalDays === 1 ? "" : "s"}.</p>
        <BarChart data={r.cur.days.map((d) => ({ label: new Date(d.day + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" }), value: d.hasAnyRecord ? d.activeMin : null }))} color="var(--protein)" height={90} unit=" min" />
        <p className="tiny">Sleep and steps will appear here once Apple Health is connected through the native iOS app.</p>

        <Section n={2} title="Achievements" items={r.achievements} empty="Nothing recorded yet this week — that's okay." />
        <Section n={3} title="Areas for improvement" items={r.improvements} empty="Nothing stands out. Keep doing what works for you." />
        <Section n={4} title="Interesting patterns" items={r.patterns} empty="Not enough data for patterns yet." />
        <Section n={5} title="Personalised recommendations" items={r.recommendations} />
        <Section n={6} title="Suggested for next week" items={r.nextWeek} />
        <h3 className="h3">7. From ALMAT</h3>
        <p className="muted">{r.message}</p>
        <p className="tiny">Patterns are associations in your logs, not medical conclusions. ALMAT is a wellness companion, not a medical service.</p>
        <div className="row no-print" style={{ marginTop: 12 }}>
          <button className="btn" onClick={() => window.print()}>Download PDF</button>
          <span className="tiny">Uses your browser&apos;s “Save as PDF”.</span>
        </div>
      </div>
    </div>
  );
}

function Section({ n, title, items, empty }: { n: number; title: string; items: string[]; empty?: string }) {
  return (
    <div style={{ marginTop: 12 }}>
      <h3 className="h3">{n}. {title}</h3>
      {items.length ? <ul style={{ margin: "4px 0 0 18px", padding: 0 }}>{items.map((x, i) => <li key={i} className="muted">{x}</li>)}</ul> : <p className="faint">{empty}</p>}
    </div>
  );
}
