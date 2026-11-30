"use client";
import { useEffect, type ReactNode } from "react";

export function haptic(pattern: number | number[] = 10) {
  try { if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern); } catch {}
}

export function Ring({
  value, max, size = 120, stroke = 12, color = "var(--accent)", label, sub, children,
}: { value: number; max: number; size?: number; stroke?: number; color?: string; label?: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div style={{ position: "relative", width: size, height: size }} role="img" aria-label={typeof label === "string" ? label : undefined}>
      <svg className="ring" width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg-sunk)" strokeWidth={stroke} />
        <circle className="prog" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>
        {children ?? (
          <div>
            <div className="ring-label" style={{ fontWeight: 750, fontSize: size * 0.2, letterSpacing: "-0.03em" }}>{label}</div>
            {sub && <div className="tiny">{sub}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

export function Bar({ value, max, color }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return <div className="bar" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemax={max}><span style={{ width: `${pct}%`, background: color }} /></div>;
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 14 }}>
          <h2 className="h2" style={{ margin: 0 }}>{title}</h2>
          <button className="btn sm ghost" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} aria-pressed={value === o.id} onClick={() => { haptic(5); onChange(o.id); }}>{o.label}</button>
      ))}
    </div>
  );
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="card sunk" style={{ textAlign: "center", padding: 26 }}>
      <div className="h3">{title}</div>
      <p className="muted" style={{ margin: "6px 0 12px" }}>{text}</p>
      {action}
    </div>
  );
}

/** Simple accessible bar chart (SVG). Values of null render as "no data" gaps, not zeros. */
export function BarChart({ data, color = "var(--accent)", height = 140, unit = "", goal }: { data: { label: string; value: number | null }[]; color?: string; height?: number; unit?: string; goal?: number }) {
  const max = Math.max(goal ?? 0, ...data.map((d) => d.value ?? 0), 1);
  const w = 100 / data.length;
  const showEvery = Math.ceil(data.length / 10);
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 100 ${height / 3}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label={`Chart: ${data.map((d) => `${d.label} ${d.value ?? "no data"}${unit}`).join(", ")}`}>
        {goal ? <line x1="0" x2="100" y1={(height / 3) * (1 - goal / max)} y2={(height / 3) * (1 - goal / max)} stroke="var(--fg-3)" strokeDasharray="1 1" strokeWidth=".3" /> : null}
        {data.map((d, i) => {
          const h = d.value == null ? 0 : ((height / 3) * d.value) / max;
          return d.value == null ? (
            <rect key={i} x={i * w + w * 0.2} y={height / 3 - 0.8} width={w * 0.6} height={0.8} fill="var(--line)"><title>{d.label}: no data</title></rect>
          ) : (
            <rect key={i} x={i * w + w * 0.2} y={height / 3 - h} width={w * 0.6} height={Math.max(h, 0.4)} rx={Math.min(1.2, w * 0.2)} fill={color}><title>{`${d.label}: ${d.value}${unit}`}</title></rect>
          );
        })}
      </svg>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${data.length}, 1fr)`, marginTop: 4 }}>
        {data.map((d, i) => <span key={i} className="tiny" style={{ textAlign: "center", fontSize: 10 }}>{i % showEvery === 0 ? d.label : ""}</span>)}
      </div>
    </figure>
  );
}

export const Icon = {
  home: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>,
  train: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12" /></svg>,
  scan: <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><circle cx="12" cy="12" r="3.2" /></svg>,
  insights: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>,
  almat: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 4C7 4 5 8 5 12c0 4 3 7 7 7s7-3 7-7c0-4-2-8-7-8z" /><path d="M9 11.5v1M15 11.5v1M12 4V2" /></svg>,
  drop: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.5S5 10 5 14.5a7 7 0 0 0 14 0C19 10 12 2.5 12 2.5z" /></svg>,
  gear: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>,
  mic: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>,
  play: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 4.5v15l13-7.5z" /></svg>,
  pause: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>,
};

// Web Speech API (where the browser supports it). Returns null if unsupported.
type SR = { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onerror: () => void; onend: () => void; start: () => void };
export function startDictation(lang: string, onText: (t: string) => void, onEnd: () => void): boolean {
  const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  if (!Ctor) return false;
  const r = new Ctor();
  r.lang = lang === "sw" ? "sw-TZ" : "en-US";
  r.interimResults = false;
  r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(" "));
  r.onerror = onEnd;
  r.onend = onEnd;
  r.start();
  return true;
}

export function speak(text: string, lang = "en") {
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "sw" ? "sw-TZ" : "en-US";
    u.rate = 1.02;
    window.speechSynthesis.speak(u);
  } catch {}
}
