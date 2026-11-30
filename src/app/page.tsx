"use client";
import { useEffect, useState } from "react";
import Onboarding from "@/components/Onboarding";
import Home, { addWater } from "@/components/Home";
import Train from "@/components/Train";
import Scan from "@/components/Scan";
import Insights from "@/components/Insights";
import Chat from "@/components/Chat";
import Profile from "@/components/Profile";
import Almat from "@/components/Almat";
import { Icon, haptic } from "@/components/ui";
import { setState, useAppState } from "@/lib/store";
import { dayKey } from "@/lib/calc";
import { withinWaking } from "@/lib/schedule";

type Tab = "home" | "train" | "scan" | "insights" | "almat" | "profile";
const LABELS: Record<"en" | "sw", Record<Exclude<Tab, "profile">, string>> = {
  en: { home: "Home", train: "Train", scan: "Scan", insights: "Insights", almat: "ALMAT" },
  sw: { home: "Nyumbani", train: "Mazoezi", scan: "Skani", insights: "Takwimu", almat: "ALMAT" },
};

export default function App() {
  const s = useAppState();
  const [tab, setTab] = useState<Tab>("home");
  const [mounted, setMounted] = useState(false);
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const [online, setOnline] = useState(true);
  const [reminder, setReminder] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMounted(true); setOnline(navigator.onLine); }, []);
  useEffect(() => {
    fetch("/api/status").then((r) => r.json()).then((j) => setAiReady(!!j.ai)).catch(() => setAiReady(false));
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  // Theme + reduced motion
  useEffect(() => {
    const root = document.documentElement;
    if (s.settings.theme === "system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", s.settings.theme);
    document.body.classList.toggle("reduce-motion", s.settings.reducedMotion);
    root.lang = s.profile?.language === "sw" ? "sw" : "en";
  }, [s.settings.theme, s.settings.reducedMotion, s.profile?.language]);

  // Hydration reminder engine (foreground). Respects waking hours, quiet hours and goal.
  useEffect(() => {
    if (!s.settings.hydrationReminders || !s.settings.notify.hydration) return;
    const check = () => {
      const st = s;
      const drank = st.water.filter((w) => w.day === dayKey()).reduce((a, w) => a + w.ml, 0);
      if (drank >= st.settings.waterGoalMl) return;
      if (!withinWaking(st.profile, st.settings.quietStart, st.settings.quietEnd)) return;
      const lastDrink = Math.max(0, ...st.water.map((w) => w.at));
      const last = Math.max(st.lastHydrationPrompt ?? 0, lastDrink);
      if (Date.now() - last < st.settings.reminderEveryMin * 60000) return;
      setState((x) => ({ ...x, lastHydrationPrompt: Date.now() }));
      setReminder(true);
      haptic([20, 60, 20]);
      if ("Notification" in window && Notification.permission === "granted" && document.visibilityState !== "visible") {
        try { new Notification("ALMAT", { body: "ALMAT here! Time for a little hydration break. 💧", icon: "/icon.svg", tag: "almat-hydration" }); } catch {}
      }
    };
    check();
    const t = setInterval(check, 60_000);
    return () => clearInterval(t);
  }, [s]);

  if (!mounted) {
    return <main className="app" style={{ display: "grid", placeItems: "center" }}><div className="spinner" aria-label="Loading" /></main>;
  }

  if (!s.profile) {
    return <main className="app"><Onboarding /></main>;
  }

  const L = LABELS[s.profile.language ?? "en"];
  const go = (t: string) => { haptic(6); setTab(t as Tab); window.scrollTo({ top: 0 }); };

  return (
    <main className="app">
      {!online && <div className="card sunk tiny" role="status" style={{ marginBottom: 10 }}>You&apos;re offline. Logging still works and is saved on this device; AI features and barcode lookup need a connection.</div>}
      {reminder && (
        <div className="toast" role="alertdialog" aria-label="Hydration reminder">
          <div className="row" style={{ gap: 12 }}>
            <Almat mood="drinking" size={56} companion={s.companion} />
            <div style={{ flex: 1 }}><b>ALMAT here!</b><div className="muted">Time for a little hydration break.</div></div>
          </div>
          <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
            <button className="btn sm primary" onClick={() => { addWater(250); setReminder(false); }}>Log 250 ml</button>
            <button className="btn sm" onClick={() => { setState((x) => ({ ...x, lastHydrationPrompt: Date.now() - (x.settings.reminderEveryMin - 15) * 60000 })); setReminder(false); }}>Remind me later</button>
            <button className="btn sm ghost" onClick={() => setReminder(false)}>Skip</button>
            <button className="btn sm ghost" onClick={() => { setState((x) => ({ ...x, settings: { ...x.settings, hydrationReminders: false } })); setReminder(false); }}>Disable</button>
          </div>
        </div>
      )}

      {tab === "home" && <Home s={s} go={go} />}
      {tab === "train" && <Train s={s} />}
      {tab === "scan" && <Scan s={s} aiReady={aiReady} />}
      {tab === "insights" && <Insights s={s} />}
      {tab === "almat" && <Chat s={s} aiReady={aiReady} />}
      {tab === "profile" && <Profile s={s} back={() => setTab("home")} />}

      <nav className="nav" aria-label="Main">
        <button aria-current={tab === "home" ? "page" : undefined} onClick={() => go("home")}>{Icon.home}{L.home}</button>
        <button aria-current={tab === "train" ? "page" : undefined} onClick={() => go("train")}>{Icon.train}{L.train}</button>
        <button aria-current={tab === "scan" ? "page" : undefined} onClick={() => go("scan")} aria-label={L.scan}><span className="scan">{Icon.scan}</span></button>
        <button aria-current={tab === "insights" ? "page" : undefined} onClick={() => go("insights")}>{Icon.insights}{L.insights}</button>
        <button aria-current={tab === "almat" ? "page" : undefined} onClick={() => go("almat")}>{Icon.almat}{L.almat}</button>
      </nav>
    </main>
  );
}
