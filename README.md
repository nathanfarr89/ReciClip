# ReciClip

Paste a recipe URL, get back a clean, structured recipe — ingredients and steps
extracted automatically, saved to your phone, no account required. ReciClip is
a React Native / Expo app built for the iOS App Store.

This repo is also a portfolio piece. The sections below aren't just setup docs —
they walk through the real forks in the road during this project and why each
option won, so a reader can see the reasoning, not just the result.

<!-- TODO: screenshots / demo GIF once the UI is polished -->

## What it does

1. Copy a recipe URL (or paste one directly into the app).
2. ReciClip fetches the page and extracts the title, ingredients, and steps.
3. You review and (if needed) fix anything before saving.
4. It's saved locally in SQLite on your device. Nothing is uploaded anywhere,
   and no recipe data is ever persisted server-side — see [Extraction pipeline](#extraction-pipeline)
   for how the one network hop that *does* exist stays stateless.

## Architecture decisions

Every decision below was deliberately chosen from a short list of real
alternatives, not defaulted into. The trade-offs that mattered are spelled
out, not just the winner.

### Framework: Expo (Managed) + EAS Build

**Considered:** Expo Managed, bare React Native CLI, Expo + prebuild (dev client).

**Chosen:** Expo Managed with EAS Build.

For a single-developer portfolio project with a hard deadline of "get this on
the App Store," the bare RN CLI's payoff — deeper native project control —
wasn't worth its cost: manual Xcode signing/provisioning, CocoaPods babysitting,
slower iteration. EAS Build compiles in the cloud, which matters concretely on
this machine (Windows — there's no local Xcode to build against at all).
Expo's managed workflow covers everything this app needs (SQLite, WebView,
Clipboard, deep linking) via first-party or well-maintained modules, so the
usual "managed workflow can't do X" argument doesn't bite here. If a future
feature genuinely needs custom native code, `expo prebuild` is a one-way door
that's always available — it's not a decision that has to be made upfront.

### Extraction strategy: hybrid, on-device first

**Considered:** on-device only, stateless serverless proxy only, hybrid (on-device with proxy fallback).

**Chosen:** hybrid — see [Extraction pipeline](#extraction-pipeline) below.

Pure on-device extraction is the most private and the cheapest to run, but
recipe sites are inconsistent: some don't ship `schema.org/Recipe` JSON-LD at
all, and some block requests that don't look like a real browser. A
proxy-only design fixes reliability but makes every extraction depend on a
network service staying up, and throws away the "nothing leaves the device
unless it has to" property for the common case. The hybrid keeps the fast,
private, free path as the default and only reaches for the network fallback
when the on-device attempts actually fail — most extractions should never
touch the proxy at all.

### Local storage: SQLite + Drizzle ORM

**Considered:** SQLite + Drizzle, WatermelonDB, MMKV/AsyncStorage + JSON blobs.

**Chosen:** `expo-sqlite` + Drizzle ORM.

Recipes are naturally relational-ish data (a recipe has many ingredients, many
steps) even if this app only stores it as JSON columns today. Drizzle gives
typed schema, real migrations (see `apps/mobile/drizzle/`), and — as of recent
versions — a native `useLiveQuery` hook that keeps the UI in sync with the DB
without a separate state-management layer for server-ish data. WatermelonDB
solves problems (huge datasets, multi-device sync) this app doesn't have yet;
reaching for it now would be solving a future problem at the cost of today's
complexity. Plain JSON blobs in AsyncStorage/MMKV would've been faster to
build but gives up real querying — the moment this app wants search or tags,
you're loading the whole table into memory to filter it.

### State/data management: TanStack Query + Zustand

**Considered:** TanStack Query + Zustand, Redux Toolkit, plain Context + hooks.

**Chosen:** TanStack Query for the async extraction pipeline, Zustand for small UI state.

The extraction flow (fetch → maybe WebView → maybe proxy → success/error) is
exactly what TanStack Query is for: it gets loading/error/retry state for
free instead of hand-rolled `useState` juggling. Zustand covers the handful of
small cross-screen bits (the in-progress extraction draft, a dismissed-clipboard-URL
flag) without the ceremony Redux Toolkit would add for a data model this small.
Saved recipes themselves don't go through either — they're read reactively
straight from SQLite via Drizzle's `useLiveQuery` (see `src/hooks/useSavedRecipes.ts`),
which is a simpler and more direct path than caching DB rows in a query client.

### Proxy hosting: Cloudflare Workers

**Considered:** Cloudflare Workers, Vercel Functions, AWS Lambda.

**Chosen:** Cloudflare Workers, using Cheerio (which runs on `parse5` under the
`nodejs_compat` flag) for HTML parsing.

The proxy does one small, stateless thing — fetch a page, parse it, return
JSON — and Workers' V8-isolate cold starts make that fast and (at this scale)
free. AWS Lambda would be the most resume-recognizable choice but its setup
ceremony (IAM, Function URLs or API Gateway) is disproportionate to what a
single fetch-and-parse endpoint needs. See `apps/proxy/src/urlSafety.ts` for
why "fetch whatever URL the client sends" needed real SSRF guardrails before
it could ship at all.

### Supporting decisions (lower-stakes, decided rather than debated)

- **TypeScript everywhere**, strict mode, in the app, the worker, and the
  shared package.
- **Expo Router** (file-based routing) — the modern default for new Expo
  apps, and SDK 56+ forks the relevant `@react-navigation/*` internals anyway.
- **npm workspaces monorepo** (`apps/mobile`, `apps/proxy`, `packages/shared`)
  — one repo, one README, one place for an employer to see the whole system
  instead of stitching together multiple repos.
- **Zod** as the contract between extraction tiers: the on-device parser, the
  WebView heuristic, and the proxy all produce output validated against the
  same `ExtractedRecipe` schema (`packages/shared/src/recipeSchema.ts`), so
  the UI never has to know which tier a recipe came from.
- **Clipboard auto-detect + manual paste**, not an iOS Share Extension. A
  share extension is the slicker UX, but it's a separate native extension
  target — it would force this app out of the Expo managed workflow. Noted
  as a real future enhancement, not built now. See [Future enhancements](#things-id-do-differently--future-enhancements).
- **Vitest** for the pure-logic `packages/shared` and `apps/proxy` packages,
  **Jest + `jest-expo`** for `apps/mobile` — Vitest is faster for plain
  TypeScript with no RN environment involved; Jest is what `jest-expo`/RNTL
  expect for anything touching React Native.

## Extraction pipeline

```
paste/detect URL
       │
       ▼
┌─────────────────────────┐
│ 1. On-device: fetch()   │   RN's fetch isn't a browser context, so it's
│    + JSON-LD parse      │   not subject to CORS the way a website's own
└─────────┬────────────────┘  fetch would be. Looks for schema.org Recipe
          │ no valid JSON-LD  JSON-LD (packages/shared/src/parseJsonLd.ts).
          ▼
┌─────────────────────────┐
│ 2. On-device: hidden     │  A real WebView + DOM, so it survives simple
│    WebView + CSS/        │  bot-check JS challenges a bare fetch can't.
│    microdata heuristic   │  apps/mobile/src/extraction/
└─────────┬────────────────┘
          │ still nothing
          ▼
┌─────────────────────────┐
│ 3. Stateless Cloudflare  │  Same JSON-LD-first logic, plus a Cheerio
│    Worker proxy          │  heuristic fallback, run server-side. Persists
└─────────┬────────────────┘  nothing — no logs of recipe content, no
          │                   per-user data. apps/proxy/
          ▼
   editable review screen  ← every tier is best-effort; this is the safety net
          │
          ▼
     SQLite (on-device)
```

Every tier's output is validated against the same Zod `ExtractedRecipe` schema
(`packages/shared/src/recipeSchema.ts`) before it reaches the UI, so the review
screen doesn't need to know or care which tier produced it.

## Repo structure

```
apps/
  mobile/     Expo app (React Native, Expo Router, Drizzle/SQLite)
  proxy/      Cloudflare Worker — stateless extraction fallback
packages/
  shared/     Zod Recipe schema + JSON-LD parser, shared by mobile and proxy
```

## Setup

Requires Node 20+.

```sh
npm install
```

### Mobile app

```sh
cd apps/mobile
npx expo start
```

Scan the QR code with Expo Go, or press `i`/`a` for a simulator. A full
native iOS build (for TestFlight/App Store) goes through EAS:

```sh
npx eas login          # your own Expo account
npx eas build --platform ios --profile preview
```

Before building for real, update `apps/mobile/app.json`'s
`ios.bundleIdentifier` (currently a placeholder) and set
`EXPO_PUBLIC_PROXY_URL` in `apps/mobile/eas.json` once the proxy is deployed
(see below). `eas submit` requires your own Apple Developer account and is
intentionally a manual, explicit step — not something to automate blindly.

### Proxy worker

```sh
cd apps/proxy
npm run dev              # local dev server via wrangler
npm run deploy           # deploy to Cloudflare (requires `wrangler login`)
```

## Testing & CI

```sh
npm run typecheck   # strict TS across all workspaces
npm run lint         # ESLint (React/hooks rules) for the mobile app
npm run test          # Vitest (shared, proxy) + Jest (mobile)
```

`.github/workflows/ci.yml` runs all three on every PR.

## Things I'd do differently / future enhancements

Being upfront about scope trade-offs:

- **iOS Share Extension** for a "Share → ReciClip" flow instead of
  clipboard detection — better UX, but needs a native extension target
  (out of Expo managed workflow).
- **No cross-device sync.** Recipes live in one device's SQLite file by
  design (see [local storage decision](#local-storage-sqlite--drizzle-orm)).
  If that ever changes, it's a real architecture change, not a tweak —
  worth its own decision write-up rather than bolting on iCloud sync quietly.
- **No end-to-end tests yet.** Jest/Vitest cover the parsing and mapping
  logic; a Maestro flow (paste URL → extract → save → see it in the list)
  would close the gap between "the units work" and "the app works."
- **The WebView and proxy heuristics are independent implementations** of
  roughly the same CSS/microdata idea, because they run in different
  environments (real DOM vs. Cheerio's static parse). Site coverage will
  always be imperfect — the review screen exists specifically because no
  scraper is 100% reliable across the open web.
