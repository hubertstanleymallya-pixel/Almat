# ALMAT
**Your Body. Your Journey. Your ALMAT.**

ALMAT is an AI-powered fitness, nutrition, hydration and lifestyle companion. Its guide is ALMAT, an original animated character. This repository holds **Phase 1**, the full core experience as a responsive, installable web app (Next.js 16, React 19, TypeScript). Phases 2 and 3 are designed but not built yet.

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for what is built, what is partial, and what still needs outside services.

## Quick start
```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY to enable AI features
npm run dev                  # http://localhost:3000
```
Without an API key, everything except ALMAT chat and ALMAT Vision works. Those two show a "not configured" message instead of fake answers.

### Enable ALMAT AI
1. Create an API key at console.anthropic.com.
2. Put `ANTHROPIC_API_KEY=...` in `.env.local` locally, or in your host's environment variables.
3. Restart the server. `GET /api/status` should return `{"ai":true}`.

The key is only read on the server (`src/lib/server/ai.ts`, marked `server-only`).

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build && npm start` | Production build and server |
| `npm test` | Unit tests (Vitest): nutrition maths, energy, workout generator safety, reports, schedule |
| `npm run typecheck` / `npm run lint` | TypeScript / ESLint |
| `BASE=http://localhost:3000 node tests/e2e.mjs [shotsDir]` | End-to-end test on an emulated iPhone 15 (needs Playwright: `npm i -D playwright && npx playwright install chromium`) |

## Architecture
```
src/
  app/
    page.tsx              App shell: 5-tab glass nav, theming, offline banner, hydration reminders
    api/almat/route.ts    ALMAT chat (Claude, safety system prompt, consented context, refusal fallback)
    api/vision/route.ts   Photo/label/text recognition → structured output (Zod-validated)
    api/status/route.ts   Reports whether AI is configured
  components/             Home, Train (generator, library, activities, guided mode), Scan (vision,
                          barcode, search, meal editor, diary), Insights (charts, calendar, weekly
                          report, badges), Chat, Profile/Settings, Onboarding, Almat character, UI kit
  lib/
    calc.ts               Deterministic maths: nutrients, units, MET energy, BMR, targets, water
    foods.ts              Reference food table (East African + international), labelled estimates
    activities.ts         116 activities/sports with MET values (Compendium of Physical Activities)
    exercises.ts          47 exercises: muscles, equipment, technique, mistakes, easier/harder versions
    workout.ts            Seeded, testable plan generator and safe progression rules
    insights.ts           Totals, ranges, weekly report, badges, XP; all from records only
    schedule.ts           Daily plan from wake/sleep times; quiet-hours logic
    store.ts              Local-first on-device store (export/import/delete)
supabase/migrations/      Phase 2 Postgres schema with row-level security (not yet connected)
native/ios/               HealthKit bridge (Swift, untested)
docs/                     Roadmap/status, HealthKit setup, App Store checklist
```

### Key design decisions
- **The AI never does the maths.** The vision model identifies foods and estimates grams. It maps each item to the reference table where it can. Totals are computed by `calc.ts`. Unmatched items use the model's per-100 g estimate, marked "AI estimate — please check", and the user confirms or edits every item before saving.
- **Missing data is not inactivity.** Charts show gaps, reports count days with no records separately, and ALMAT's context says so explicitly.
- **Safety first.** No calorie targets for under-18s. Weight-management targets are capped at −10% and never fall below BMR. Workouts never progress after reported pain or illness. The AI system prompt forbids shaming, crash diets and "earning" food through exercise.
- **Privacy.** Phase 1 data lives only on the device. Log summaries reach the AI only after an explicit opt-in toggle, and only as aggregates. Food photos are downscaled, sent for analysis, and not stored.
- **Honest integrations.** Apple Health shows "Not connected" (browsers can't use HealthKit). Exercise videos open a YouTube search rather than embedding unverified IDs.

## Deployment
Any Node host works. On Vercel: import the repository, set `ANTHROPIC_API_KEY` under Environment Variables, and deploy. Install on iPhone with Safari → Share → **Add to Home Screen**. That gives standalone mode and web notifications on iOS 16.4 and later.

## Disclaimer
ALMAT is a general wellness companion, not a medical device, and does not diagnose or treat any condition. Nutrition and energy figures are estimates.
