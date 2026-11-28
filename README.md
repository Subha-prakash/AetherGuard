# AetherGuard — GenAI Winter Smog & Urban Air Quality Assistant

AetherGuard is a full-stack React + TypeScript + Node.js/Express + Vercel Serverless application built on the **Atmospheric Clarity** design system ([`DESIGN.md`](./DESIGN.md)).

## Architecture

- **Frontend (`src/`):**
  - `src/App.tsx`: Lazy-loaded routes (`React.lazy` + `<Suspense>` + `<ErrorBoundary>`), `#main-content` skip link, and local-storage consent banner.
  - `src/components/layout/TopStatusBar.tsx`: Live AQI badge (`AqiBadge`), neighborhood selector, emergency smog alert toggle, and ±500m coordinate fuzzing toggle.
  - `src/components/dashboard/`: `HyperlocalDashboard`, `AqiHeroCard`, `DispersionChart`, `ImpactSimulatorCard`, and `RoutineTimeline`.
  - `src/components/advisor/`: `GenAISmogAdvisor`, `RecommendationCard`, `VoiceControls` (WCAG 2.1 AA+ dictation & user-initiated read-aloud), and native `<dialog>` `ProfileDialog`.
  - `src/components/iaq/`: `IndoorAirQualityHub` and `VentilationScheduler` across Free, Low-Cost DIY, and Smart Automation tiers.
  - `src/components/community/`: `CommunityActionHub`, `CollectiveImpactBanner`, and `CleanSwapsDirectory`.
  - `src/hooks/`: `useAirQuality` (10-minute TTL cache, `AbortController`, 2-decimal-place coordinate fuzzing), `useLocalProfile`, `useSpeechRecognition`, and `useSpeechSynthesis`.
- **Backend (`server/` & `api/`):**
  - `server/aiProvider.ts`: Dual-provider router (`AI_PROVIDER=gemini` via `@google/genai` `gemini-2.5-flash` or `AI_PROVIDER=local` via OpenAI-compatible `/chat/completions` with `AbortSignal.timeout(15000)` and deterministic fallback).
  - `server/advisorService.ts`: Input sanitization (`3–300` chars), SHA-256-keyed 10-minute TTL cache.
  - `server/index.ts`: Express server with `helmet` CSP headers, strict CORS allowlisting, `express-rate-limit`, and `16kb` JSON limit.
  - `api/advisor.ts` & `api/health.ts`: Vercel Serverless Function endpoints.

## Setup & Dual AI Configuration

1. **Install dependencies:**
   ```sh
   npm install
   ```

2. **Configure `.env`:**
   ```sh
   cp .env.example .env
   ```
   - **Option A — Google Gemini (default):**
     ```env
     AI_PROVIDER=gemini
     GEMINI_API_KEY=your_gemini_api_key
     ```
   - **Option B — Local OpenAI-Compatible LLM (Ollama, LM Studio, llama.cpp):**
     ```env
     AI_PROVIDER=local
     LOCAL_AI_BASE_URL=http://localhost:11434/v1
     LOCAL_AI_MODEL=llama3.1
     ```
   - **Optional Live Air Quality Telemetry:** Set `VITE_AIR_QUALITY_API_KEY` and `VITE_AIR_QUALITY_PROVIDER` (`openweather` or `google`). Leave blank for realistic winter inversion fallback data.

3. **Run local dev servers (Express + Vite):**
   ```sh
   npm run dev
   ```

## Voice Assistant (Web Speech API)
- Click the **microphone** button (`Dictate air quality question`) in the AI Advisor to dictate prompts (sanitized and capped at 300 characters).
- Click **Read Advice Aloud** on any recommendation card to hear the swap summary and physiological explanation (user-initiated per WCAG 1.4.2).

## Quality, Testing & Coverage

- `npm run typecheck` — Strict TypeScript (`tsc --noEmit`)
- `npm run lint` — Zero-warning ESLint (`eslint . --max-warnings=0`, max complexity 8, max 80 lines/function)
- `npm run format:check` — Prettier formatting check
- `npm run test:coverage` — Vitest unit & integration tests with v8 coverage
- `npm run test:e2e` — Playwright Chromium E2E tests (desktop + mobile `375x812`)
- `npm run build` — Production Vite bundle (`dist/`)
