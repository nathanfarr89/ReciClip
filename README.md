# ReciClip

Paste a recipe URL, get back a clean, structured recipe — ingredients and steps
extracted automatically, saved locally, no account required. ReciClip is built
with React Native / Expo and deployed as a static site on **GitHub Pages** —
[live demo](https://nathanfarr89.github.io/ReciClip/). It started as an iOS
App Store project; that's on hold for now (see [Deployment target](#deployment-target-github-pages-built-to-stay-cross-platform)
below for why the codebase is still built to support it later without a rewrite).

This repo is also a portfolio piece. The sections below aren't just setup docs —
they walk through the real forks in the road during this project and why each
option won, so a reader can see the reasoning, not just the result. That
includes the pivot itself: a couple of the earlier decisions had assumptions
baked in that stopped being true the moment the target changed from "native
app" to "web page," and that's called out explicitly rather than smoothed over.

<!-- TODO: screenshots / demo GIF once the UI is polished -->

## What it does

1. Copy a recipe URL (or paste one directly into the app).
2. ReciClip fetches the page and extracts the title, ingredients, and steps.
3. You review and (if needed) fix anything before saving.
4. It's saved locally — SQLite on native, `localStorage` in the browser (see
   [Storage on web](#storage-on-web-localstorage-not-sqlite-in-the-browser)) —
   and no recipe data is ever persisted server-side. See
   [Extraction pipeline](#extraction-pipeline) for how the one network hop
   that *does* exist stays stateless.

## Architecture decisions

Every decision below was deliberately chosen from a short list of real
alternatives, not defaulted into. The trade-offs that mattered are spelled
out, not just the winner.

### Deployment target: GitHub Pages, built to stay cross-platform

**Considered:** ship to the App Store as originally planned, pivot fully to a
web-only rewrite, or deploy the existing Expo app's web build to GitHub Pages
while keeping the mobile app buildable.

**Chosen:** GitHub Pages, cross-platform codebase kept intact.

The App Store distribution story (Apple Developer account, TestFlight review,
EAS submit) is more process than this project needs right now — a shareable
web link is a better fit for a portfolio piece that people should be able to
open in one click. A full rewrite as a web-only app was tempting (it would
delete some now-dead-weight complexity), but Expo's React Native Web support
meant the existing screens, routing, and most of the extraction logic could
just... run on the web, for the cost of platform-specific code only where the
two environments genuinely differ (storage, and one extraction tier — see
below). That's a better trade than throwing away working code, and it means
the iOS build isn't gone, just not the current priority — `eas build` still
works if that changes.

### Framework: Expo (Managed) + EAS Build

**Considered:** Expo Managed, bare React Native CLI, Expo + prebuild (dev client).

**Chosen:** Expo Managed with EAS Build.

For a single-developer portfolio project, the bare RN CLI's payoff — deeper
native project control — wasn't worth its cost: manual Xcode signing/
provisioning, CocoaPods babysitting, slower iteration. EAS Build compiles in
the cloud, which matters concretely on this machine (Windows — there's no
local Xcode to build against at all). Expo's managed workflow covers
everything this app needs (SQLite, WebView, Clipboard, deep linking, and now
web) via first-party or well-maintained modules, so the usual "managed
workflow can't do X" argument doesn't bite here. This choice paid off again
during the GitHub Pages pivot above: Expo's web target was a config change and
some platform-specific files, not a second project.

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

### Extraction on web: CORS changes the calculus

This is the one place the GitHub Pages pivot broke an assumption rather than
just adding a platform branch. Tier 1's whole premise was "fetch from the
device, not a browser, so CORS doesn't apply" — on the web build, the app
*is* the browser, so a plain `fetch()` to an arbitrary recipe site is now
subject to CORS, and most sites don't send the header that would allow it.
Tier 2 doesn't exist on web at all: `react-native-webview` has no web
implementation, full stop. So on web, tier 1 still gets attempted (harmless
when it fails fast, and it does work for the minority of sites with permissive
CORS headers), tier 2 is skipped outright (`useWebViewExtraction.web.ts`
resolves `null` immediately instead of rendering a WebView that could never
mount), and nearly every extraction ends up depending on the Cloudflare Worker
proxy. That's a real, honest trade-off — the web build is less "on-device by
default" than the native app — not a bug to paper over. It's called out here
instead of left for a reader to discover by reading the diff.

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

### Storage on web: localStorage, not SQLite-in-the-browser

**Considered:** SQLite-wasm (same Drizzle codepath as native) with a
service-worker hack to fake the cross-origin isolation it needs, or a
separate, simpler web storage implementation.

**Chosen:** a small platform-specific adapter — native keeps SQLite +
Drizzle untouched, web gets a `localStorage`-backed Zustand store
(`src/state/webRecipeStore.ts`, using `zustand/middleware`'s `persist`).

`expo-sqlite`'s web build needs `SharedArrayBuffer`, which needs
`Cross-Origin-Opener-Policy`/`Cross-Origin-Embedder-Policy` response headers —
and GitHub Pages can't set custom headers at all. There's a known workaround
(a service worker that fakes cross-origin isolation), but that's a permanent
dependency on a hack for a hosting limitation, in exchange for keeping one
"pure" storage codepath. A five-file platform split
(`useSavedRecipes.native.ts` / `.web.ts`, same for `useSaveRecipe`) resolved
automatically by Metro's platform-suffix convention was less code and less
fragile than that trade. The one cost worth naming: plain `tsc` doesn't know
about `.native`/`.web` suffixes the way Metro does, so `apps/mobile` now
typechecks twice — once per platform, via `moduleSuffixes` in `tsconfig.json`
and the added `tsconfig.web.json` — to make sure both variants actually compile.

### State/data management: TanStack Query + Zustand

**Considered:** TanStack Query + Zustand, Redux Toolkit, plain Context + hooks.

**Chosen:** TanStack Query for the async extraction pipeline, Zustand for small UI state.

The extraction flow (fetch → maybe WebView → maybe proxy → success/error) is
exactly what TanStack Query is for: it gets loading/error/retry state for
free instead of hand-rolled `useState` juggling. Zustand covers the handful of
small cross-screen bits (the in-progress extraction draft, a dismissed-clipboard-URL
flag) without the ceremony Redux Toolkit would add for a data model this small.
Saved recipes themselves don't go through either — they're read reactively
straight from storage (`src/hooks/useSavedRecipes.native.ts`/`.web.ts`), which
is a simpler and more direct path than caching rows in a query client.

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
- **Clipboard auto-detect + manual paste** on native, not an iOS Share
  Extension. A share extension is the slicker UX, but it's a separate native
  extension target — it would force this app out of the Expo managed
  workflow. Noted as a real future enhancement, not built now. See
  [Future enhancements](#things-id-do-differently--future-enhancements).
  On web, auto-detect is dropped entirely (`useClipboardRecipeUrl.web.ts`) —
  browsers gate programmatic clipboard reads behind a user gesture and often
  a permission prompt, so polling on a timer would mostly just throw. The
  manual URL field already gets Cmd/Ctrl+V for free from the browser.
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
│ 1. fetch() + JSON-LD     │  Native: not a browser context, so it isn't
│    parse                 │  subject to CORS. Web: it IS a browser fetch,
└─────────┬────────────────┘  so this mostly only works on CORS-permissive
          │ no valid JSON-LD  sites. Attempted on both platforms either way —
          ▼                   packages/shared/src/parseJsonLd.ts
┌─────────────────────────┐
│ 2. Hidden WebView + CSS/ │  NATIVE ONLY. A real WebView + DOM survives
│    microdata heuristic   │  simple bot-check JS challenges a bare fetch
└─────────┬────────────────┘  can't. No web implementation exists, so this
          │ still nothing     tier is skipped on web (resolves null instantly
          ▼                   instead of waiting out a timeout). apps/mobile/src/extraction/
┌─────────────────────────┐
│ 3. Stateless Cloudflare  │  Same JSON-LD-first logic, plus a Cheerio
│    Worker proxy          │  heuristic fallback, run server-side. Persists
└─────────┬────────────────┘  nothing — no logs of recipe content, no
          │                   per-user data. In practice this is where nearly
          ▼                   all web extractions end up. apps/proxy/
   editable review screen  ← every tier is best-effort; this is the safety net
          │
          ▼
  SQLite (native) / localStorage (web)
```

Every tier's output is validated against the same Zod `ExtractedRecipe` schema
(`packages/shared/src/recipeSchema.ts`) before it reaches the UI, so the review
screen doesn't need to know or care which tier — or which platform — produced it.

## Repo structure

```
apps/
  mobile/     Expo app (React Native + web, Expo Router)
  proxy/      Cloudflare Worker — stateless extraction fallback
packages/
  shared/     Zod Recipe schema + JSON-LD parser, shared by mobile and proxy
```

Inside `apps/mobile/src`, a handful of files exist as `*.native.ts`/`*.web.ts`
pairs — Metro resolves the right one per platform automatically, so the rest
of the app just imports `useSavedRecipes` (for example) and never branches on
platform itself. See [Storage on web](#storage-on-web-localstorage-not-sqlite-in-the-browser)
and [Extraction on web](#extraction-on-web-cors-changes-the-calculus) for why
each pair exists.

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

Before building for real, update `apps/mobile/app.config.ts`'s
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

## Web deployment (GitHub Pages)

Local dev: `cd apps/mobile && npx expo start --web`.

Production deploys are automatic: `.github/workflows/deploy-web.yml` runs on
every push to `main` — typecheck/lint/test, then `expo export -p web`, then
publishes `apps/mobile/dist` via `actions/deploy-pages`. Two one-time setup
steps aren't (and can't be) automated from this repo:

1. **Settings → Pages → Build and deployment → Source: "GitHub Actions"** on
   GitHub.com — this is what actually turns Pages on for the repo.
2. Once `apps/proxy` is deployed to Cloudflare, add its URL as a repo
   variable: **Settings → Secrets and variables → Actions → Variables →**
   `PROXY_URL`. Without it, the site still works — extraction just has no
   tier-3 fallback, so it only succeeds on sites tier 1's CORS-limited fetch
   can actually reach.

The site is served from a subpath (`https://nathanfarr89.github.io/ReciClip/`,
not a root domain), which is why `apps/mobile/app.config.ts` conditionally
sets `experiments.baseUrl` from an `EXPO_PUBLIC_BASE_PATH` env var — set only
by the deploy workflow, so local dev and native builds are unaffected.

## Testing & CI

```sh
npm run typecheck   # strict TS across all workspaces (mobile runs it twice — native + web, see below)
npm run lint         # ESLint (React/hooks rules) for the mobile app
npm run test          # Vitest (shared, proxy) + Jest (mobile)
```

`.github/workflows/ci.yml` runs all three on every PR.
`.github/workflows/deploy-web.yml` runs them again before every web deploy —
slightly redundant with CI on a normal PR-then-merge flow, but it means a
direct push to `main` still can't ship a broken build, which felt worth the
extra ~30 seconds of CI time for a one-person project.

## Things I'd do differently / future enhancements

Being upfront about scope trade-offs:

- **iOS Share Extension** for a "Share → ReciClip" flow instead of
  clipboard detection — better UX, but needs a native extension target
  (out of Expo managed workflow).
- **No cross-device (or native-to-web) sync.** A recipe saved in the iOS
  Simulator and one saved in the browser are in two different, unrelated
  stores by design (see [storage decisions](#local-storage-sqlite--drizzle-orm)).
  If that ever changes, it's a real architecture change, not a tweak — worth
  its own decision write-up rather than bolting on sync quietly.
- **No end-to-end tests yet.** Jest/Vitest cover the parsing and mapping
  logic; a Maestro flow (paste URL → extract → save → see it in the list)
  would close the gap between "the units work" and "the app works."
- **The WebView and proxy heuristics are independent implementations** of
  roughly the same CSS/microdata idea, because they run in different
  environments (real DOM vs. Cheerio's static parse). Site coverage will
  always be imperfect — the review screen exists specifically because no
  scraper is 100% reliable across the open web.
