# AetherGuard — GenAI Winter Smog & Urban Air Quality Assistant

AetherGuard is a full-stack React + TypeScript + Node.js/Express + Vercel Serverless application built on the **Atmospheric Clarity** design system ([`DESIGN.md`](./DESIGN.md)).

## Architecture

- **Frontend (`src/`):**
  - `src/App.tsx`: Lazy-loaded view orchestration (`React.lazy` + `<Suspense>` + `<ErrorBoundary>`), skip-to-content navigation, and local-storage consent banner.
  - `src/components/layout/TopStatusBar.tsx`: Live AQI badge (`AqiBadge`), neighborhood selector, emergency smog alert toggle, and ±500m coordinate fuzzing toggle.
  - `src/components/dashboard/`: `HyperlocalDashboard`, `AqiHeroCard`, `DispersionChart`, `ImpactSimulatorCard`, and `RoutineTimeline`.
  - `src/components/advisor/`: `GenAISmogAdvisor`, `RecommendationCard`, and accessible native `<dialog>` `ProfileDialog`.
  - `src/components/iaq/`: `IndoorAirQualityHub` and `VentilationScheduler` across Free, Low-Cost DIY, and Smart Automation tiers.
  - `src/components/community/`: `CommunityActionHub`, `CollectiveImpactBanner`, and `CleanSwapsDirectory`.
  - `src/hooks/`: `useAirQuality` (10-minute in-memory TTL cache, `AbortController`, 2-decimal-place coordinate fuzzing) and `useLocalProfile`.
- **Backend (`server/` & `api/`):**
  - `server/advisorService.ts`: Shared input sanitization, SHA-256-keyed 10-minute TTL cache, `@google/genai` (`gemini-2.5-flash`) structured JSON generation, and deterministic fallback.
  - `server/index.ts`: Express server with `helmet` CSP headers, strict CORS allowlisting, `express-rate-limit`, and `16kb` JSON payload limit.
  - `api/advisor.ts` & `api/health.ts`: Vercel Serverless Function endpoints for production deployment.

## Setup & Local Development

1. **Install dependencies:**
   ```sh
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env`:
   ```sh
   cp .env.example .env
   ```
   - `GEMINI_API_KEY`: Server-side Gemini API key (optional locally; deterministic fallback activates if unset).
   - `VITE_AIR_QUALITY_API_KEY`: Optional Google Maps Air Quality or OpenWeatherMap Air Pollution API key (falls back to winter inversion telemetry when unset).
   - `VITE_AIR_QUALITY_PROVIDER`: `openweather` (default) or `google`.
   - `CORS_ORIGIN`: Comma-separated allowed origins for the Express server (defaults to `http://localhost:5173,http://127.0.0.1:5173`).

3. **Run local dev servers (Express + Vite):**
   ```sh
   npm run dev
   ```

## Quality, Testing & Coverage

- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run lint` — Zero-warning ESLint check (`eslint . --max-warnings=0`)
- `npm run format:check` — Prettier formatting verification
- `npm test` — Run Vitest unit & integration suite
- `npm run test:coverage` — Run Vitest with v8 coverage report
- `npm run test:e2e` — Run Playwright Chromium end-to-end tests (desktop + mobile `375x812`)
- `npm run build` — Build production Vite bundle into `dist/`
