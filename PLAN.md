# Lunchly rebuild — working plan

**Status: shipped and live** · Dec 13, 2026
**Decision:** one perfect loop, presented beautifully. The scanner is the product; the weekly plan is the second act that uses its answers. Mock where it helps the demo, but never call a mock “AI”.

Live target: <https://lunchly-flax.vercel.app> · Repo: <https://github.com/Abhinav-Prabhakar/Lunchly>

## The product

A parent photographs a packed lunch and gets, in under a minute:

1. A score out of 100 and a one-word verdict.
2. The two things most likely to come home untouched, and how to fix them.
3. One concrete change for tomorrow.
4. A place to record what actually came home.
5. A five-day plan and an aisle-grouped shopping list built from that history.

Portfolio-first: every screen looks intentional, works at 390px, and survives a click. No dead buttons, no fake “AI scan complete”, no raw JSON.

## Routes

| Route | Role |
| --- | --- |
| `/` | Scan, sample, latest result, week teaser |
| `/history` | Past checks, average, trend, “came home” answers |
| `/plan` | Five-day plan, allergy checks, shopping list |
| `/profile` | One child, allergies, diet, school rules, data controls |

`/welcome` was dropped: the sample CTA and the compact profile card do the onboarding. The 11 old routes redirect to the nearest new page in `next.config.ts`.

## What shipped

- One `Scan` type, one analyser, one `ScanResult` renderer, four screens, one shell.
- Gemini 3.1 Flash Lite vision for real photos. Strict JSON, normalised and clamped server-side. Duplicate model pin coordinates are spread automatically.
- Deterministic allergy word-list on top of model warnings. Nut-free-school rule adds peanut/tree-nut checks even without a listed allergy.
- “What came home?” saved on every scan and fed into plan context.
- Weekly plan from Gemini, re-checked locally. On any AI failure the client builds an allergy-safe **Starter plan** and labels it; no raw error and no false AI claim.
- Demo scan/history/week clearly labelled **Sample**. `sample-scan` style ids overwrite on repeat runs; the demo history is five dated lunchtime scans.
- IndexedDB for scans/images; localStorage for profile, plan and shopping ticks. Photos are compressed to 1280px JPEG q0.84 before upload/save.
- Empty, loading, storage-error and API-error states everywhere; sample CTA lives inside scan errors too.
- Mobile-first layout: sticky header, bottom nav, 44px-ish controls, no horizontal overflow at 390px.

## Audit fixes

| Audit issue | Fix |
| --- | --- |
| 12 page files / 6,259 lines of overlapping flows | 4 pages + one shared shell; old routes redirect |
| 82 buttons, many decorative or dead | Every control has a real action or was removed |
| 5 AI call sites, including client-side OpenAI | One `/api/analyze` + one `/api/plan`; key server-only |
| localStorage quota crash (`storage.ts:217`) | IndexedDB for scans/images; graceful “not saved” message |
| Raw JSON overflow at 390px | Structured result cards; verified no overflow |
| 0 tests | No test suite added (portfolio scope); `tsc`, ESLint, production build and browser smoke tests all pass |
| 11 MB `stitch/` assets and unused deps | Deleted; `openai`, `react-markdown`, `remark-gfm` removed |
| Old Vercel site’s broken 403 scanner | Rebuilt route tested with live Gemini; redeploy pending |

## Proof checklist

- [x] Sample → full result with score, pins, warnings, leftovers, one swap
- [x] Upload a real photo → Gemini → result saved → refresh keeps it
- [x] Allergy warning appears for a matching food (sample sesame rice)
- [x] “What came home?” persists across refresh
- [x] History shows checks, average, trend and feedback
- [x] Plan generates with Gemini; safe-plan line appears; shopping ticks persist
- [x] Keyless server: scan error says “Live scanning is off”, offers the sample; plan falls back to a labelled **Starter plan** with a clear notice
- [x] Profile saves, loads and survives refresh; data controls confirm twice
- [x] Scan failure path shows friendly error + sample CTA; no raw error text
- [x] No AI key → `/api/health` reports `ai:false`; analyze/plan return 503 with friendly copy
- [x] 390px and 1440px screenshots captured; `scrollWidth === innerWidth` at 390px
- [x] `npx tsc --noEmit`, `npm run lint`, `npm run build`
- [x] Vercel env set; production deploy verified (`/api/health` → `ai:true`; real scan 200 in 4.3s; plan 200 in 3.2s)
- [x] README with badges + screenshots
- [x] Commit + push (`1c3eebc`)

## AI setup

- Provider: Google Gemini (`GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.1-flash-lite`).
- Local key copied from the Teacher project into `.env.local` (gitignored). `.env.example` documents both variables.
- Free tier only. If Gemini is unavailable, the sample scan and starter plan keep the demo complete.
- Live verification: sample photo → HTTP 200 in ~2.9s, 5–6 foods, valid structured result; plan → HTTP 200 in ~2.5s.

## Design language

Cream `#faf7ec`, forest `#0b6b2e`, sunny yellow `#f7e34a`, warm white cards, 24–32px radii. Fraunces display, Inter body, custom SVG icon set. The score is the hero; everything else stays quiet.

## Live verification

- Production URL: <https://lunchly-flax.vercel.app>
- `/api/health` → `{"ok":true,"ai":true,"model":"gemini-3.1-flash-lite"}`
- Real sample photo → HTTP 200 in 4.3s, 6 foods, score 90, sesame warning
- Plan → HTTP 200 in 3.2s, five days, 21 shopping items, local sesame guardrail flagged Thursday's hummus
- Production page: fonts loaded, `scrollWidth === 1440`, title set correctly
