"use client";
// ALMAT — an original companion: a small luminous droplet-shaped bot with a visor face,
// antenna "spark" and floating hands. All states are pure SVG + CSS (no licensed assets).
import type { Companion } from "@/lib/types";

export type Mood =
  | "happy" | "excited" | "motivational" | "curious" | "thinking" | "exercising" | "sleeping"
  | "celebrating" | "relaxing" | "encouraging" | "drinking" | "cooking";

const SCENES: Record<Companion["scene"], string> = {
  studio: "transparent",
  savanna: "linear-gradient(180deg,#ffb45a33,#f0884022 60%,#5a8a3a33)",
  ocean: "linear-gradient(180deg,#2f9bff33,#0b4d8a33)",
  night: "radial-gradient(circle at 70% 20%,#ffffff22 2px,transparent 3px),linear-gradient(180deg,#1b1f4a66,#05061a66)",
};

export default function Almat({
  mood = "happy", size = 140, companion, label,
}: { mood?: Mood; size?: number; companion?: Companion; label?: string }) {
  const color = companion?.color ?? "#10e39a";
  const acc = companion?.accessory ?? "none";
  const closed = mood === "sleeping" || mood === "relaxing";
  const anim =
    mood === "excited" || mood === "celebrating" ? "almat-bounce 0.9s ease-in-out infinite"
    : mood === "exercising" ? "almat-squat 1.1s ease-in-out infinite"
    : mood === "thinking" || mood === "curious" ? "almat-tilt 2.4s ease-in-out infinite"
    : mood === "sleeping" ? "almat-breathe 3.6s ease-in-out infinite"
    : "almat-float 3.2s ease-in-out infinite";

  return (
    <div
      role="img"
      aria-label={label ?? `ALMAT is ${mood}`}
      style={{ width: size, height: size, position: "relative", borderRadius: 28, background: SCENES[companion?.scene ?? "studio"], display: "grid", placeItems: "center" }}
    >
      <style>{`
        @keyframes almat-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6%)} }
        @keyframes almat-bounce { 0%,100%{transform:translateY(0) scale(1)} 40%{transform:translateY(-14%) scale(1.03,.97)} 60%{transform:translateY(0) scale(1.05,.95)} }
        @keyframes almat-squat { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(.86) translateY(7%)} }
        @keyframes almat-tilt { 0%,100%{transform:rotate(-5deg)} 50%{transform:rotate(6deg)} }
        @keyframes almat-breathe { 0%,100%{transform:scale(1)} 50%{transform:scale(1.035)} }
        @keyframes almat-glow { 0%,100%{opacity:.55} 50%{opacity:1} }
        @keyframes almat-blink { 0%,92%,100%{transform:scaleY(1)} 95%{transform:scaleY(.1)} }
        @keyframes almat-z { 0%{opacity:0;transform:translate(0,0)} 50%{opacity:1} 100%{opacity:0;transform:translate(10px,-18px)} }
        @keyframes almat-confetti { 0%{transform:translateY(-10px) rotate(0);opacity:1} 100%{transform:translateY(60px) rotate(260deg);opacity:0} }
      `}</style>
      <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ animation: anim, transformOrigin: "50% 90%", overflow: "visible" }}>
        <defs>
          <radialGradient id="almat-body" cx="45%" cy="35%" r="70%">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".9" />
            <stop offset=".25" stopColor={color} />
            <stop offset="1" stopColor={color} stopOpacity=".75" />
          </radialGradient>
          <filter id="almat-glowf" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" /></filter>
        </defs>
        {/* aura */}
        <ellipse cx="100" cy="112" rx="70" ry="66" fill={color} opacity=".35" filter="url(#almat-glowf)" style={{ animation: "almat-glow 3s ease-in-out infinite" }} />
        {/* shadow */}
        <ellipse cx="100" cy="186" rx="44" ry="7" fill="#000" opacity=".18" />
        {/* antenna */}
        <line x1="100" y1="44" x2="100" y2="26" stroke={color} strokeWidth="4" strokeLinecap="round" />
        <circle cx="100" cy="22" r="7" fill={color} style={{ animation: "almat-glow 1.6s ease-in-out infinite" }} />
        {/* body */}
        <path d="M100 40 C 52 40 34 82 34 116 C 34 152 62 176 100 176 C 138 176 166 152 166 116 C 166 82 148 40 100 40 Z" fill="url(#almat-body)" />
        {/* visor */}
        <rect x="56" y="80" width="88" height="54" rx="27" fill="#04110c" />
        {/* eyes */}
        <g style={{ animation: closed ? undefined : "almat-blink 4s infinite", transformOrigin: "100px 107px" }}>
          {closed ? (
            <>
              <path d="M70 108 q10 8 20 0" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d="M110 108 q10 8 20 0" stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" />
            </>
          ) : mood === "excited" || mood === "celebrating" || mood === "happy" ? (
            <>
              <path d="M70 112 q10 -14 20 0" stroke={color} strokeWidth="6" fill="none" strokeLinecap="round" />
              <path d="M110 112 q10 -14 20 0" stroke={color} strokeWidth="6" fill="none" strokeLinecap="round" />
            </>
          ) : mood === "thinking" || mood === "curious" ? (
            <>
              <ellipse cx="80" cy="106" rx="8" ry="11" fill={color} />
              <ellipse cx="122" cy="104" rx="10" ry="13" fill={color} />
              <circle cx="125" cy="100" r="3" fill="#fff" />
            </>
          ) : (
            <>
              <ellipse cx="80" cy="107" rx="9" ry="12" fill={color} />
              <ellipse cx="120" cy="107" rx="9" ry="12" fill={color} />
              <circle cx="83" cy="102" r="3" fill="#fff" />
              <circle cx="123" cy="102" r="3" fill="#fff" />
            </>
          )}
        </g>
        {/* mouth / cheeks */}
        {!closed && <path d="M92 146 q8 6 16 0" stroke="#04110c" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".55" />}
        <circle cx="62" cy="142" r="6" fill="#ff8fa3" opacity=".35" />
        <circle cx="138" cy="142" r="6" fill="#ff8fa3" opacity=".35" />
        {/* hands */}
        {(() => {
          const up = mood === "celebrating" || mood === "excited" || mood === "motivational" || mood === "encouraging";
          const ly = up ? 70 : 140, ry = up ? 70 : 140;
          return (
            <>
              <circle cx={up ? 28 : 26} cy={ly} r="11" fill={color} opacity=".95" />
              <circle cx={up ? 172 : 174} cy={ry} r="11" fill={color} opacity=".95" />
            </>
          );
        })()}
        {/* props */}
        {mood === "drinking" && (
          <g transform="translate(150 118)">
            <rect x="0" y="0" width="22" height="36" rx="6" fill="#2f9bff" opacity=".85" />
            <rect x="5" y="-6" width="12" height="7" rx="2" fill="#bcd" />
          </g>
        )}
        {mood === "cooking" && (
          <g transform="translate(138 136)">
            <ellipse cx="18" cy="10" rx="24" ry="8" fill="#9ea3a8" />
            <rect x="40" y="6" width="22" height="5" rx="2" fill="#6b7075" />
            <path d="M8 -6 q4 -8 0 -14 M18 -6 q4 -8 0 -14 M28 -6 q4 -8 0 -14" stroke="#ccc" strokeWidth="2" fill="none" />
          </g>
        )}
        {mood === "exercising" && (
          <g>
            <rect x="8" y="132" width="36" height="6" rx="3" fill="#8e9397" />
            <rect x="4" y="124" width="8" height="22" rx="2" fill="#4b524f" />
            <rect x="40" y="124" width="8" height="22" rx="2" fill="#4b524f" />
          </g>
        )}
        {mood === "thinking" && (
          <g fill={color} opacity=".8"><circle cx="160" cy="46" r="5" /><circle cx="172" cy="32" r="7" /><circle cx="188" cy="14" r="10" /></g>
        )}
        {mood === "sleeping" && (
          <g fill={color} fontWeight="800" fontFamily="system-ui">
            <text x="140" y="56" fontSize="18" style={{ animation: "almat-z 2.4s infinite" }}>z</text>
            <text x="152" y="40" fontSize="14" style={{ animation: "almat-z 2.4s .8s infinite" }}>z</text>
          </g>
        )}
        {mood === "celebrating" &&
          ["#ffb547", "#2f9bff", "#ff7a59", "#a77bff", color].map((c, i) => (
            <rect key={i} x={30 + i * 34} y={10} width="7" height="12" rx="2" fill={c} style={{ animation: `almat-confetti 1.4s ${i * 0.18}s infinite` }} />
          ))}
        {/* accessories */}
        {acc === "headband" && <rect x="44" y="62" width="112" height="12" rx="6" fill="#ff5a6e" />}
        {acc === "cap" && <path d="M54 66 Q100 22 146 66 Z M140 64 h34 a6 6 0 0 1 0 8 h-40 Z" fill="#1f2937" />}
        {acc === "crown" && <path d="M70 46 l10 -22 l20 16 l20 -16 l10 22 Z" fill="#f6b73c" stroke="#c78a10" strokeWidth="2" />}
        {acc === "headphones" && (
          <g fill="none" stroke="#2b2f33" strokeWidth="7">
            <path d="M40 104 Q40 40 100 40 Q160 40 160 104" />
            <rect x="28" y="96" width="18" height="30" rx="8" fill="#2b2f33" />
            <rect x="154" y="96" width="18" height="30" rx="8" fill="#2b2f33" />
          </g>
        )}
      </svg>
    </div>
  );
}
