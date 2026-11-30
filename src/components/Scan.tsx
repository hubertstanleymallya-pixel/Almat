"use client";
import { useEffect, useRef, useState } from "react";
import Almat from "./Almat";
import { Empty, Sheet, haptic, startDictation, Icon } from "./ui";
import { setState, uid } from "@/lib/store";
import { FOODS, FOOD_SOURCE, UNIT_LABEL, findFood, searchFoods, type Food, type Nutrients, type Unit } from "@/lib/foods";
import { dayKey, gramsFor, round, scale, sum } from "@/lib/calc";
import { mealTotals } from "@/lib/insights";
import { MEAL_SLOTS, type AppState, type Meal, type MealItem, type MealSlot } from "@/lib/types";

type VisionItem = { name: string; referenceId: string; estimatedGrams: number; confidence: number; cookingMethod: string; per100: Nutrients };
type VisionOut = { isFood: boolean; items: VisionItem[]; questions: string[]; notes: string };

function defaultSlot(): MealSlot {
  const h = new Date().getHours();
  return h < 10 ? "breakfast" : h < 12 ? "morning-snack" : h < 15 ? "lunch" : h < 18 ? "afternoon-snack" : h < 21 ? "dinner" : "evening-snack";
}

function itemFromFood(f: Food, qty = 1, unit?: Unit): MealItem {
  const u: Unit = unit ?? ((Object.keys(f.units)[0] as Unit) || "g");
  const q = u === "g" || u === "ml" ? 100 : qty;
  return { id: uid(), name: f.name, foodId: f.id, qty: q, unit: u, grams: gramsFor(f, q, u), per100: f.per100, source: "reference-table" };
}

async function downscale(file: File, max = 1280): Promise<{ data: string; mediaType: "image/jpeg" }> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.85);
  return { data: url.split(",")[1], mediaType: "image/jpeg" };
}

export default function Scan({ s, aiReady }: { s: AppState; aiReady: boolean | null }) {
  const [draft, setDraft] = useState<{ items: MealItem[]; method: Meal["method"]; questions: string[]; notes: string; editingId?: string; slot: MealSlot; day: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"none" | "describe" | "search" | "barcode">("none");
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [day, setDay] = useState(dayKey());
  const [preview, setPreview] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const labelRef = useRef<HTMLInputElement>(null);
  const showKcal = (s.profile?.age ?? 0) >= 18 && s.profile?.showCalories !== false;

  const open = (items: MealItem[], method: Meal["method"], questions: string[] = [], notes = "") =>
    setDraft({ items, method, questions, notes, slot: defaultSlot(), day });

  async function analyse(kind: "photo" | "label" | "text", file?: File) {
    setError(null);
    setBusy(kind === "text" ? "Reading your description…" : kind === "label" ? "Reading the label…" : "ALMAT Vision is looking at your plate…");
    try {
      let body: Record<string, string> = { mode: kind };
      if (file) {
        const img = await downscale(file);
        setPreview(`data:image/jpeg;base64,${img.data}`);
        body = { ...body, image: img.data, mediaType: img.mediaType };
        if (text.trim()) body.text = text.trim();
      } else body.text = text.trim();
      const r = await fetch("/api/vision", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Analysis failed");
      const out = j as VisionOut;
      if (!out.isFood || out.items.length === 0) { setError("I couldn't find food in that. Try another angle, or search manually."); return; }
      const items: MealItem[] = out.items.map((it) => {
        const ref = it.referenceId ? findFood(it.referenceId) : undefined;
        return {
          id: uid(), name: ref ? ref.name : it.name, foodId: ref?.id, qty: Math.round(it.estimatedGrams), unit: "g" as Unit,
          grams: Math.round(it.estimatedGrams), per100: ref ? ref.per100 : it.per100,
          source: ref ? "reference-table" : kind === "label" ? "user-entered" : "ai-estimate",
          confidence: it.confidence, note: it.cookingMethod || undefined,
        };
      });
      open(items, kind === "text" ? (text ? "text" : "voice") : kind, out.questions, out.notes);
      haptic([8, 30, 8]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setBusy(null); }
  }

  const meals = s.meals.filter((m) => m.day === day).sort((a, b) => MEAL_SLOTS.findIndex((x) => x.id === a.slot) - MEAL_SLOTS.findIndex((x) => x.id === b.slot));
  const dayTotal = round(sum(meals.map(mealTotals)));

  return (
    <div className="screen grid">
      <div className="topbar">
        <div><div className="eyebrow">ALMAT Vision</div><h1 className="title">Scan &amp; log</h1></div>
        <Almat mood={busy ? "thinking" : "cooking"} size={72} companion={s.companion} />
      </div>

      {aiReady === false && (
        <div className="card sunk faint">AI recognition is not configured on this server (no ANTHROPIC_API_KEY). Barcode lookup and manual search work fully.</div>
      )}

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
        <button className="card" style={{ textAlign: "left" }} disabled={!aiReady || !!busy} onClick={() => photoRef.current?.click()}>
          <div style={{ fontSize: 26 }}>📷</div><div className="h3">Take photo</div><div className="faint">Recognise foods on a plate</div>
        </button>
        <button className="card" style={{ textAlign: "left" }} disabled={!aiReady || !!busy} onClick={() => galleryRef.current?.click()}>
          <div style={{ fontSize: 26 }}>🖼️</div><div className="h3">From gallery</div><div className="faint">Upload a food photo</div>
        </button>
        <button className="card" style={{ textAlign: "left" }} disabled={!aiReady || !!busy} onClick={() => labelRef.current?.click()}>
          <div style={{ fontSize: 26 }}>🏷️</div><div className="h3">Nutrition label</div><div className="faint">Read printed values</div>
        </button>
        <button className="card" style={{ textAlign: "left" }} onClick={() => setMode("barcode")}>
          <div style={{ fontSize: 26 }}>▥</div><div className="h3">Barcode</div><div className="faint">Open Food Facts lookup</div>
        </button>
        <button className="card" style={{ textAlign: "left" }} disabled={!aiReady} onClick={() => setMode("describe")}>
          <div style={{ fontSize: 26 }}>🗣️</div><div className="h3">Describe</div><div className="faint">Type or speak your meal</div>
        </button>
        <button className="card" style={{ textAlign: "left" }} onClick={() => setMode("search")}>
          <div style={{ fontSize: 26 }}>🔎</div><div className="h3">Search foods</div><div className="faint">{FOODS.length} reference foods</div>
        </button>
      </div>
      <input ref={photoRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files?.[0] && analyse("photo", e.target.files[0])} />
      <input ref={galleryRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && analyse("photo", e.target.files[0])} />
      <input ref={labelRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files?.[0] && analyse("label", e.target.files[0])} />

      {busy && (
        <div className="card row" style={{ gap: 14 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- local data: URL preview */}
          {preview && <img src={preview} alt="Your photo" style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 14 }} />}
          <div className="spinner" /><div className="muted">{busy}</div>
        </div>
      )}
      {error && <div className="card" role="alert" style={{ borderColor: "var(--danger)" }}>{error}</div>}

      <div className="card">
        <div className="row-between wrap" style={{ marginBottom: 8 }}>
          <h2 className="h2" style={{ margin: 0 }}>Food diary</h2>
          <input className="input" type="date" value={day} max={dayKey()} onChange={(e) => setDay(e.target.value || dayKey())} style={{ width: "auto" }} aria-label="Diary date" />
        </div>
        <div className="faint" style={{ marginBottom: 10 }}>
          {showKcal ? `${dayTotal.kcal} kcal · ` : ""}P {dayTotal.protein} g · C {dayTotal.carbs} g · F {dayTotal.fat} g · Fibre {dayTotal.fibre} g
        </div>
        {MEAL_SLOTS.map((slot) => {
          const list = meals.filter((m) => m.slot === slot.id);
          return (
            <div key={slot.id} style={{ borderTop: "1px solid var(--line)", padding: "10px 0" }}>
              <div className="row-between">
                <div className="h3">{s.profile?.language === "sw" ? slot.sw : slot.label}</div>
                <button className="btn sm ghost" onClick={() => { setDraft({ items: [], method: "manual", questions: [], notes: "", slot: slot.id, day }); }} aria-label={`Add to ${slot.label}`}>+ Add</button>
              </div>
              {list.map((m) => {
                const t = round(mealTotals(m));
                return (
                  <div key={m.id} className="list-item" style={{ paddingLeft: 4 }}>
                    <div style={{ flex: 1 }}>
                      <div>{m.items.map((i) => i.name).join(", ")}</div>
                      <div className="tiny">{showKcal ? `${t.kcal} kcal · ` : ""}P {t.protein} · C {t.carbs} · F {t.fat} g {m.items.some((i) => i.source === "ai-estimate") && <span className="badge warn">AI estimate</span>}</div>
                    </div>
                    <div className="row" style={{ gap: 4 }}>
                      <button className="btn sm ghost" onClick={() => setDraft({ items: m.items.map((i) => ({ ...i })), method: m.method, questions: [], notes: "", editingId: m.id, slot: m.slot, day: m.day })}>Edit</button>
                      <button className="btn sm ghost" onClick={() => setState((st) => ({ ...st, meals: [...st.meals, { ...m, id: uid(), day: dayKey(), createdAt: Date.now(), updatedAt: Date.now(), method: "duplicate", items: m.items.map((i) => ({ ...i, id: uid() })) }] }))} aria-label="Duplicate to today">⧉</button>
                      <button className="btn sm ghost danger" onClick={() => confirm("Delete this meal?") && setState((st) => ({ ...st, meals: st.meals.filter((x) => x.id !== m.id) }))} aria-label="Delete meal">🗑</button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
        {meals.length === 0 && <p className="faint">Nothing logged for this day yet.</p>}
      </div>

      {s.favourites.recipes.length > 0 && (
        <div className="card">
          <h2 className="h2">Saved meals</h2>
          <div className="row wrap">
            {s.favourites.recipes.map((r) => (
              <button key={r.id} className="chip" onClick={() => open(r.items.map((i) => ({ ...i, id: uid() })), "manual")}>{r.name}</button>
            ))}
          </div>
        </div>
      )}

      <DescribeSheet open={mode === "describe"} onClose={() => setMode("none")} text={text} setText={setText} lang={s.profile?.language ?? "en"} onSubmit={() => { setMode("none"); analyse("text"); }} />
      <Sheet open={mode === "search"} onClose={() => setMode("none")} title="Search foods">
        <input className="input" placeholder="e.g. ugali, chapati, mango" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        <div className="list" style={{ marginTop: 8 }}>
          {searchFoods(q).map((f) => (
            <button key={f.id} className="list-item" style={{ background: "none", border: 0, textAlign: "left", width: "100%" }} onClick={() => { setMode("none"); open([itemFromFood(f)], "manual"); }}>
              <div><div>{f.name}</div><div className="tiny">{f.sw ? `${f.sw} · ` : ""}{showKcal ? `${f.per100.kcal} kcal / 100 g` : `P ${f.per100.protein} g / 100 g`}</div></div>
              <span className="badge">{f.region}</span>
            </button>
          ))}
        </div>
        <p className="tiny">{FOOD_SOURCE}. Can&apos;t find it? Use Describe, or add a custom item in the editor.</p>
      </Sheet>
      <BarcodeSheet open={mode === "barcode"} onClose={() => setMode("none")} onFound={(item) => { setMode("none"); open([item], "barcode"); }} />

      {draft && (
        <MealEditor
          draft={draft} setDraft={setDraft} showKcal={showKcal}
          onSave={() => {
            const items = draft.items.filter((i) => i.grams > 0);
            if (!items.length) return;
            const now = Date.now();
            setState((st) => draft.editingId
              ? { ...st, meals: st.meals.map((m) => (m.id === draft.editingId ? { ...m, items, slot: draft.slot, day: draft.day, updatedAt: now } : m)) }
              : { ...st, meals: [...st.meals, { id: uid(), day: draft.day, slot: draft.slot, items, createdAt: now, updatedAt: now, method: draft.method }] });
            haptic([10, 30, 10]);
            setDraft(null); setPreview(null); setText("");
          }}
          onSaveRecipe={(name) => setState((st) => ({ ...st, favourites: { ...st.favourites, recipes: [...st.favourites.recipes, { id: uid(), name, items: draft.items }] } }))}
        />
      )}
      {!draft && meals.length === 0 && !busy && <Empty title="Tip" text="Photos work best from above in good light. ALMAT will ask about oils and sauces it can't see." />}
    </div>
  );
}

function DescribeSheet({ open, onClose, text, setText, onSubmit, lang }: { open: boolean; onClose: () => void; text: string; setText: (t: string) => void; onSubmit: () => void; lang: string }) {
  const [listening, setListening] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} title="Describe your meal">
      <textarea className="input" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. A plate of ugali with beef stew and a cup of mchicha, plus a glass of passion juice" maxLength={2000} />
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn" onClick={() => { const ok = startDictation(lang, (t) => setText((text ? text + " " : "") + t), () => setListening(false)); setListening(ok); setNoVoice(!ok); }} disabled={listening}>
          {Icon.mic} {listening ? "Listening…" : "Speak"}
        </button>
        <div style={{ flex: 1 }} />
        <button className="btn primary" disabled={!text.trim()} onClick={onSubmit}>Analyse</button>
      </div>
      {noVoice && <p className="tiny">Voice input isn&apos;t supported in this browser. You can type instead, or use your keyboard&apos;s dictation.</p>}
    </Sheet>
  );
}

type BD = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
function BarcodeSheet({ open, onClose, onFound }: { open: boolean; onClose: () => void; onFound: (i: MealItem) => void }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const supported = typeof window !== "undefined" && "BarcodeDetector" in window;

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);
  const close = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); setScanning(false); onClose(); };

  async function lookup(c: string) {
    const clean = c.replace(/\D/g, "");
    if (clean.length < 8) { setMsg("Enter a valid barcode (8–14 digits)."); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=product_name,brands,nutriments,serving_quantity`);
      const j = await r.json();
      const nm = j?.product?.nutriments;
      if (j.status !== 1 || !nm || nm["energy-kcal_100g"] == null) { setMsg("Product not found or has no nutrition data. Try scanning the nutrition label instead."); return; }
      const per100: Nutrients = {
        kcal: +nm["energy-kcal_100g"] || 0, protein: +nm.proteins_100g || 0, carbs: +nm.carbohydrates_100g || 0, fat: +nm.fat_100g || 0,
        satFat: +nm["saturated-fat_100g"] || 0, fibre: +nm.fiber_100g || 0, sugar: +nm.sugars_100g || 0, sodium: Math.round((+nm.sodium_100g || 0) * 1000),
      };
      const g = Math.round(+j.product.serving_quantity || 100);
      onFound({ id: uid(), name: [j.product.brands, j.product.product_name].filter(Boolean).join(" — ") || `Product ${clean}`, qty: g, unit: "g", grams: g, per100, source: "open-food-facts", note: `Barcode ${clean}` });
    } catch {
      setMsg("Couldn't reach Open Food Facts. Check your connection.");
    } finally { setBusy(false); }
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream; setScanning(true);
      const v = videoRef.current!; v.srcObject = stream; await v.play();
      const det = new (window as unknown as { BarcodeDetector: new (o: object) => BD }).BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
      const tick = async () => {
        if (!streamRef.current?.active) return;
        const res = await det.detect(v).catch(() => []);
        if (res[0]) { stream.getTracks().forEach((t) => t.stop()); setScanning(false); setCode(res[0].rawValue); lookup(res[0].rawValue); return; }
        requestAnimationFrame(tick);
      };
      tick();
    } catch { setMsg("Camera permission was denied or unavailable. You can type the barcode number instead."); }
  }

  return (
    <Sheet open={open} onClose={close} title="Scan a barcode">
      {supported ? (
        <>
          <video ref={videoRef} playsInline muted style={{ width: "100%", borderRadius: 18, background: "#000", display: scanning ? "block" : "none" }} />
          {!scanning && <button className="btn primary block" onClick={startCamera}>Open camera</button>}
        </>
      ) : <p className="faint">Live barcode detection isn&apos;t available in this browser (e.g. iOS Safari). Type the number under the barcode — the native iOS app will scan with the camera.</p>}
      <div className="row" style={{ marginTop: 12 }}>
        <input className="input" inputMode="numeric" placeholder="Barcode number" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn" disabled={busy} onClick={() => lookup(code)}>{busy ? "…" : "Look up"}</button>
      </div>
      {msg && <p className="faint" role="status">{msg}</p>}
      <p className="tiny">Data from Open Food Facts (open database, community-maintained). Please check values against the package.</p>
    </Sheet>
  );
}

function MealEditor({ draft, setDraft, onSave, onSaveRecipe, showKcal }: {
  draft: { items: MealItem[]; method: Meal["method"]; questions: string[]; notes: string; editingId?: string; slot: MealSlot; day: string };
  setDraft: (d: typeof draft | null) => void; onSave: () => void; onSaveRecipe: (name: string) => void; showKcal: boolean;
}) {
  const [adding, setAdding] = useState("");
  const total = round(sum(draft.items.map((i) => scale(i.per100, i.grams))));
  const upd = (id: string, patch: Partial<MealItem>) => setDraft({ ...draft, items: draft.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  return (
    <Sheet open onClose={() => setDraft(null)} title={draft.editingId ? "Edit meal" : "Confirm your meal"}>
      <div className="row wrap" style={{ marginBottom: 12 }}>
        <select className="input" style={{ flex: 1, minWidth: 150 }} value={draft.slot} onChange={(e) => setDraft({ ...draft, slot: e.target.value as MealSlot })} aria-label="Meal">
          {MEAL_SLOTS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
        <input className="input" type="date" style={{ flex: 1, minWidth: 150 }} value={draft.day} max={dayKey()} onChange={(e) => setDraft({ ...draft, day: e.target.value || dayKey() })} aria-label="Date" />
      </div>

      {draft.questions.length > 0 && (
        <div className="card sunk" style={{ marginBottom: 12 }}>
          <div className="row" style={{ gap: 10 }}><Almat mood="curious" size={44} /><div className="h3">Help me get this right</div></div>
          <ul style={{ margin: "8px 0 0 18px", padding: 0 }}>{draft.questions.map((q, i) => <li key={i} className="muted">{q}</li>)}</ul>
          <p className="tiny" style={{ marginBottom: 0 }}>Adjust portions below or add items like oil (Search → &quot;Cooking oil&quot;).</p>
        </div>
      )}

      <div className="stack">
        {draft.items.map((it) => {
          const f = it.foodId ? findFood(it.foodId) : undefined;
          const units: Unit[] = ["g", ...((f ? Object.keys(f.units) : []) as Unit[])];
          const n = round(scale(it.per100, it.grams));
          return (
            <div key={it.id} className="card flat" style={{ padding: 12 }}>
              <div className="row-between">
                <input className="input" value={it.name} onChange={(e) => upd(it.id, { name: e.target.value })} aria-label="Food name" style={{ minHeight: 38, padding: "6px 10px" }} />
                <button className="btn sm ghost danger" onClick={() => setDraft({ ...draft, items: draft.items.filter((x) => x.id !== it.id) })} aria-label="Remove item">✕</button>
              </div>
              <div className="row" style={{ marginTop: 8 }}>
                <input className="input" type="number" inputMode="decimal" min={0} value={it.qty} style={{ width: 90 }} aria-label="Quantity"
                  onChange={(e) => { const qty = Math.max(0, parseFloat(e.target.value) || 0); upd(it.id, { qty, grams: f ? gramsFor(f, qty, it.unit) : it.unit === "g" || it.unit === "ml" ? qty : it.grams }); }} />
                <select className="input" value={it.unit} style={{ flex: 1, minWidth: 0 }} aria-label="Unit"
                  onChange={(e) => { const unit = e.target.value as Unit; const qty = unit === "g" ? Math.round(it.grams) : 1; upd(it.id, { unit, qty, grams: f ? gramsFor(f, qty, unit) : qty }); }}>
                  {units.map((u) => <option key={u} value={u}>{UNIT_LABEL[u]}{f && f.units[u] ? ` (${f.units[u]} g)` : ""}</option>)}
                </select>
                <span className="tiny">≈ {Math.round(it.grams)} g</span>
              </div>
              <div className="tiny" style={{ marginTop: 6 }}>
                {showKcal ? `${n.kcal} kcal · ` : ""}P {n.protein} g · C {n.carbs} g · F {n.fat} g · Sat {n.satFat} g · Fibre {n.fibre} g · Sugar {n.sugar} g · Sodium {n.sodium} mg
              </div>
              <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
                <span className={`badge ${it.source === "ai-estimate" ? "warn" : ""}`}>{it.source === "reference-table" ? "Reference table (estimate)" : it.source === "ai-estimate" ? "AI estimate — please check" : it.source === "open-food-facts" ? "Open Food Facts" : "Label / user entered"}</span>
                {it.confidence != null && <span className="badge">Confidence {Math.round(it.confidence * 100)}%</span>}
                {it.note && <span className="badge">{it.note}</span>}
                {f?.micros && <span className="badge accent">{f.micros}</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="row" style={{ marginTop: 10 }}>
        <input className="input" placeholder="Add a food (search)…" value={adding} onChange={(e) => setAdding(e.target.value)} list="almat-foods" />
        <datalist id="almat-foods">{FOODS.map((f) => <option key={f.id} value={f.name} />)}</datalist>
        <button className="btn" onClick={() => { const f = FOODS.find((x) => x.name.toLowerCase() === adding.toLowerCase()) ?? searchFoods(adding)[0]; if (f) { setDraft({ ...draft, items: [...draft.items, itemFromFood(f)] }); setAdding(""); } }}>Add</button>
      </div>

      <div className="card sunk" style={{ marginTop: 14 }}>
        <div className="row-between"><div className="h3">Meal total</div><span className="tiny">Estimate</span></div>
        <div style={{ fontSize: 22, fontWeight: 750, marginTop: 4 }}>{showKcal ? `${total.kcal} kcal` : `${total.protein} g protein`}</div>
        <div className="faint">P {total.protein} g · C {total.carbs} g · F {total.fat} g · Fibre {total.fibre} g</div>
      </div>
      {draft.notes && <p className="tiny">{draft.notes}</p>}

      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn ghost" disabled={!draft.items.length} onClick={() => { const name = prompt("Name this meal (e.g. My usual breakfast)"); if (name?.trim()) onSaveRecipe(name.trim().slice(0, 40)); }}>☆ Save as favourite</button>
        <div style={{ flex: 1 }} />
        <button className="btn primary" disabled={!draft.items.some((i) => i.grams > 0)} onClick={onSave}>{draft.editingId ? "Save changes" : "Log meal"}</button>
      </div>
    </Sheet>
  );
}
