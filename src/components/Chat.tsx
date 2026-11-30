"use client";
import { useEffect, useRef, useState } from "react";
import Almat from "./Almat";
import { Icon, Seg, haptic, speak, startDictation } from "./ui";
import { setState } from "@/lib/store";
import { now } from "@/lib/clock";
import { buildAIContext } from "@/lib/context";
import type { AppState, ChatMsg } from "@/lib/types";

const STARTERS = [
  "How did my week go?",
  "Suggest a high-protein Tanzanian dinner",
  "What should I eat after a football match?",
  "I'm feeling tired today — what should I do?",
  "Explain fibre and why it matters",
];

export default function Chat({ s, aiReady }: { s: AppState; aiReady: boolean | null }) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [style, setStyle] = useState<"warm" | "coach" | "brief">("warm");
  const [voiceOut, setVoiceOut] = useState(false);
  const [listening, setListening] = useState(false);
  const [session, setSession] = useState<ChatMsg[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const msgs = s.settings.aiMemory ? s.chat : session;
  const lang = s.profile?.language ?? "en";

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [msgs.length, busy]);

  function push(m: ChatMsg) {
    if (s.settings.aiMemory) setState((st) => ({ ...st, chat: [...st.chat, m].slice(-100) }));
    else setSession((x) => [...x, m]);
  }

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    setErr(null); setInput(""); haptic(8);
    const userMsg: ChatMsg = { role: "user", content: t, at: now() };
    push(userMsg);
    setBusy(true);
    try {
      const history = [...msgs, userMsg].slice(-20).map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
      const r = await fetch("/api/almat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: history, context: buildAIContext(s), style, language: lang }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "ALMAT couldn't reply.");
      push({ role: "assistant", content: j.text, at: now() });
      if (voiceOut) speak(j.text, lang);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Network error — check your connection.");
    } finally { setBusy(false); }
  }

  return (
    <div className="screen" style={{ display: "flex", flexDirection: "column", minHeight: "calc(100dvh - 140px)" }}>
      <div className="topbar">
        <div><div className="eyebrow">Companion</div><h1 className="title">ALMAT</h1></div>
        <Almat mood={busy ? "thinking" : msgs.length ? "happy" : "curious"} size={76} companion={s.companion} />
      </div>

      <div className="row wrap" style={{ marginBottom: 10 }}>
        <Seg label="Reply style" value={style} onChange={setStyle} options={[{ id: "warm", label: "Warm" }, { id: "coach", label: "Coach" }, { id: "brief", label: "Brief" }]} />
        <button className="chip" aria-pressed={voiceOut} onClick={() => setVoiceOut(!voiceOut)}>🔊 Read aloud</button>
        <button className="chip" aria-pressed={s.settings.shareWithAI} onClick={() => setState((st) => ({ ...st, settings: { ...st.settings, shareWithAI: !st.settings.shareWithAI } }))}>{s.settings.shareWithAI ? "✓ Using my logs" : "Use my logs"}</button>
      </div>
      {!s.settings.shareWithAI && <p className="tiny" style={{ marginTop: 0 }}>Turn on “Use my logs” to let ALMAT see a summary of your last 7 days (totals only — no photos). It&apos;s sent to the AI service only when you message.</p>}

      {aiReady === false && (
        <div className="card sunk" role="status">
          <div className="h3">ALMAT AI isn&apos;t connected yet</div>
          <p className="muted" style={{ marginBottom: 0 }}>The server has no ANTHROPIC_API_KEY configured, so conversations are unavailable. Everything else in the app works. See README → “Enable ALMAT AI”.</p>
        </div>
      )}

      <div className="stack" style={{ flex: 1, padding: "10px 0" }} aria-live="polite">
        {msgs.length === 0 && aiReady !== false && (
          <div className="stack" style={{ alignItems: "flex-start" }}>
            <div className="bubble ai">Hi {s.profile?.name}! Ask me about workouts, meals, hydration or recovery. I&apos;m a wellness companion, not a doctor — for medical concerns I&apos;ll point you to a professional.</div>
            <div className="row wrap">{STARTERS.map((q) => <button key={q} className="chip" onClick={() => send(q)}>{q}</button>)}</div>
          </div>
        )}
        {msgs.map((m, i) => <div key={i} className={`bubble ${m.role === "user" ? "me" : "ai"}`}>{m.content}</div>)}
        {busy && <div className="bubble ai row" style={{ gap: 8 }}><div className="spinner" style={{ width: 16, height: 16 }} /> Thinking…</div>}
        {err && <div className="bubble ai" role="alert" style={{ border: "1px solid var(--danger)" }}>{err}</div>}
        <div ref={endRef} />
      </div>

      <form className="row" style={{ position: "sticky", bottom: "calc(env(safe-area-inset-bottom) + 92px)", background: "var(--bg)", padding: "8px 0" }} onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <button type="button" className="btn" aria-label="Speak" disabled={listening || aiReady === false} onClick={() => { const ok = startDictation(lang, (t) => setInput(t), () => setListening(false)); setListening(ok); if (!ok) setErr("Voice input isn't supported in this browser."); }}>{Icon.mic}</button>
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={listening ? "Listening…" : "Message ALMAT"} maxLength={4000} disabled={aiReady === false} aria-label="Message" />
        <button className="btn primary" disabled={!input.trim() || busy || aiReady === false}>Send</button>
      </form>
      {msgs.length > 0 && <button className="btn sm ghost" style={{ alignSelf: "center" }} onClick={() => { if (confirm("Clear conversation?")) { setSession([]); setState((st) => ({ ...st, chat: [] })); } }}>Clear conversation</button>}
    </div>
  );
}
