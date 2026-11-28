# AetherGuard — GenAI Winter Smog & Urban Air Quality Assistant

AetherGuard is a full-stack React + TypeScript + Node.js/Express web application designed around the **Atmospheric Clarity** design system ([`DESIGN.md`](./DESIGN.md)). It combines hyperlocal air quality telemetry, privacy-preserving coordinate fuzzing, a Gemini-powered smog lifestyle advisor, indoor air quality (IAQ) diagnostics, and neighborhood collective action tracking.

## Features

- **Hyperlocal Command Dashboard (`src/components/dashboard/HyperlocalDashboard.tsx`):**
  - Live AQI hero gauge with radial SVG arc, `tabular-nums` metrics, and triple-redundant severity indicators (color + text label + icon).
  - PM2.5, PM10, temperature, and humidity breakdown with 24-hour smog dispersion forecast.
  - Personalized Daily Routine Timeline and Daily Protected Health scorecards.
- **GenAI Smog & Lifestyle Advisor (`src/components/advisor/GenAISmogAdvisor.tsx`):**
  - Household profile context pills with an accessible native `<dialog>` editor.
  - Structured **Current Habit vs. Low-Emission Alternative** comparison cards powered by `POST /api/advisor` (`gemini-2.5-flash` via `@google/genai`), with `aria-live="polite"` announcements and `DOMPurify` output sanitization.
- **Indoor Air Quality Hub (`src/components/iaq/IndoorAirQualityHub.tsx`):**
  - Indoor vs. outdoor AQI differential, Ventilation Window Scheduler, and room-by-room diagnostic checklist across Free, Low-Cost DIY, and Smart Automation tiers.
- **Community Action Hub (`src/components/community/CommunityActionHub.tsx`):**
  - Neighborhood Collective Impact Tracker, Personal Vanguard badge, Mutual Pledge toggle, and searchable/filterable Clean Swaps Directory.
- **Privacy & Accessibility:**
  - Neighborhood-level coordinate fuzzing (2 decimal places, ~500m) toggleable in the header.
  - Explicit local-storage consent banner before saving household preferences.
  - WCAG 2.1 AA+ contrast pairs, skip-to-content link, visible `:focus-visible` outlines, and `44x44px` minimum touch targets.

## Tech Stack

- **Frontend:** Vite, React 18, TypeScript, Tailwind CSS, DOMPurify
- **Backend:** Node.js, Express, `@google/genai` (`gemini-2.5-flash`)
- **Testing:** Vitest, React Testing Library, jsdom

## Getting Started

1. **Install dependencies:**
   ```sh
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your keys:
   ```sh
   cp .env.example .env
   ```
   - `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to the client). If omitted, `/api/advisor` uses a calibrated deterministic fallback.
   - `VITE_AIR_QUALITY_API_KEY`: Optional Google Maps Air Quality or OpenWeatherMap Air Pollution API key. If omitted, the app uses realistic winter inversion mock telemetry.
   - `VITE_AIR_QUALITY_PROVIDER`: `openweather` (default) or `google`.

3. **Run the development servers (Express API + Vite):**
   ```sh
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001`

## Scripts

- `npm run dev` — Start both Express (`server/index.ts`) and Vite (`vite`) concurrently
- `npm run build` — Build production frontend bundle into `dist/`
- `npm run typecheck` — Run TypeScript typechecking (`tsc --noEmit`)
- `npm test` — Run Vitest unit tests
