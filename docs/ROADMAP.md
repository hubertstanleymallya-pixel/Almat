# ALMAT: build status and roadmap

This file tracks what actually works, so the product is never overstated.
✅ built and tested · 🟡 partly built (limits noted) · ⏳ not started (dependency noted)

## Phase 1: core experience (this delivery)
| Area | Status | Notes |
|---|---|---|
| Premium UI: OLED dark, ivory light, emerald, glass nav, rings, animations, reduced motion | ✅ | Checked with screenshots on an emulated iPhone 15 (393×659); safe-area aware |
| ALMAT companion: 12 animated states, colours, unlockable accessories and scenes | ✅ | Original SVG character |
| Onboarding (all fields), youth wellness mode for under-18s, editable later | ✅ | Under-18s get no calorie targets, deficits or weight-loss goals |
| Food diary: 7 sections, back-dating, edit, delete, duplicate, favourites | ✅ | |
| Deterministic nutrition maths, household units | ✅ | Unit-tested |
| Food reference table (51 foods, 31 East African) | 🟡 | Approximate values, labelled as estimates. Needs a licensed food-composition database |
| ALMAT Vision: photo, gallery, nutrition label, text description | 🟡 | Built. Needs `ANTHROPIC_API_KEY`; **not tested against the live model** in this environment |
| Voice meal logging and voice chat | 🟡 | Web Speech API; works in Chrome/Safari where supported, otherwise shows a fallback message |
| Barcode lookup (Open Food Facts) | ✅ | Live camera detection only where the browser supports `BarcodeDetector` (not iOS Safari); manual entry works everywhere |
| ALMAT AI chat: consented 7-day summary, safety rules, 3 reply styles, EN/SW replies | 🟡 | Needs `ANTHROPIC_API_KEY`; the not-configured state is tested, live replies are not |
| Workout generator (5–60 min, 6 focus areas, equipment, limitations, energy, progression) | ✅ | Never progresses after pain or illness; unit-tested |
| Exercise library (47) with technique, mistakes, easier/harder versions | ✅ | |
| Guided workout mode: timers, rest, reps, pause, skip, voice, beeps, haptics, wake lock, RPE | ✅ | Timer is timestamp-based, so it survives backgrounding |
| 116 activities and sports with MET estimates; active vs resting vs total energy | ✅ | |
| Hydration: amounts, custom, undo, goal, reminders with 4 actions, quiet hours | 🟡 | Reminders fire while the app is open. Background push needs the native app or web push (Phase 2) |
| Daily smart schedule: done, reschedule (+30 min), skip | ✅ | Built from wake and sleep times |
| Insights: Today, 7D, 30D, 90D, Year, All, Custom; charts; macro split; calendar history | ✅ | Missing days show as gaps, not zeros |
| Weekly Intelligence report (7 sections), PDF via print | ✅ | Built only from records; tested with full and empty weeks |
| XP, levels, 8 badges, unlocks | ✅ | Rest days and reflection earn XP; nothing ever lowers it |
| Wellness journal | ✅ | |
| Data export/import (JSON), delete all data | ✅ | |
| Offline logging | ✅ | Data is local-first; an offline banner shows. No service worker yet, so a first load needs network |
| Kiswahili | 🟡 | Navigation, greetings, meal sections and AI replies only |

## Phase 2: accounts and cloud (needs a Supabase project or other Postgres + auth provider)
- ⏳ Email/password sign-up, email verification, reset, remember-me, Sign in with Apple, Google. Schema in `supabase/migrations/0001_init.sql`, with row-level security on every table.
- ⏳ Sync local-first data using `client_id` idempotency keys; server-side account deletion and export.
- ⏳ Private storage bucket for food photos with retention (photos are currently not stored at all).
- ⏳ Web push for reminders and weekly reports (needs VAPID keys and a service worker). Scheduled weekly-report job.
- ⏳ Curated, verified YouTube exercise-video table (YouTube Data API key plus editorial review), embedded with the IFrame Player API. Today: a YouTube **search** link per exercise. No video IDs were invented.
- ⏳ Remote activity and food catalogue (tables already in the schema), so the library grows without an app update.
- ⏳ Licensed nutrition data: USDA FoodData Central API, Tanzania Food Composition Tables, Open Food Facts.
- ⏳ Meal-plan and grocery-list generator (the AI route is ready; needs prompt work and a recipe dataset).
- ⏳ Weight-trend tracking for adults who opt in.
- ⏳ Shared rate limiter (Redis/Upstash) instead of the per-instance in-memory one.

## Phase 3: native iOS (needs macOS, Xcode and an Apple Developer account)
- ⏳ SwiftUI app; HealthKit (`native/ios/HealthKitManager.swift`, untested); local notifications with actions.
- ⏳ Home Screen and Lock Screen widgets, Live Activities and Dynamic Island workout timer, Siri Shortcuts, Apple Watch companion.

## App Store preparation checklist
- [ ] Privacy policy URL and App Privacy "nutrition label" (Health & Fitness data, not linked to tracking)
- [ ] HealthKit usage strings; HealthKit features visible in the UI (Guideline 2.5.1)
- [ ] No Health data in iCloud or ads (5.1.3); account deletion available in-app (5.1.1(v))
- [ ] Sign in with Apple, if Google sign-in ships (4.8)
- [ ] Medical disclaimer: "general wellness, not medical advice"; no diagnostic claims
- [ ] Age rating and youth-mode review
- [ ] Screenshots for 6.7", 6.1" and iPad; app preview video
- [ ] TestFlight beta, crash reporting, accessibility audit (VoiceOver, Dynamic Type)
