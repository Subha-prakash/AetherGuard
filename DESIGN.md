# AetherGuard Design System — Atmospheric Clarity

> Extracted from Stitch Project `15431264923163836039` ("AetherGuard Air Quality Assistant")

## Brand & Style
**Atmospheric Clarity** is a visual and functional antidote to oppressive winter inversions and urban smog. Designed for city dwellers, vulnerable groups (asthma sufferers, elderly, children), urban commuters, and eco-conscious citizens, the aesthetic projects clinical precision softened by ambient calm:
- **Calm Authority:** Actionable, diagnostic lucidity over panic-driven alerts.
- **Purity & Breathability:** Generous atmospheric whitespace, crystalline contrast, and structural composure.
- **Proactive Intelligence:** Embedded GenAI insights transforming sensor data into behavioral adjustments.

## Color Palette

### Material / Stitch Surface & Brand Tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `surface` / `background` | `#faf8ff` | Base low-glare atmospheric canvas |
| `surface-container-lowest` | `#ffffff` | Primary card surface |
| `surface-container-low` | `#f2f3ff` | Recessed wells, nested metric tiles |
| `surface-container` | `#eaedff` | Secondary containers, subtle badges |
| `surface-container-high` | `#e2e7ff` | Interactive chips, inactive tabs |
| `surface-container-highest` | `#dae2fd` | Track backgrounds, elevated pills |
| `surface-dim` | `#d2d9f4` | Dimmed structural surface |
| `on-surface` / `on-background` | `#131b2e` | Primary headings & high-contrast text |
| `on-surface-variant` | `#434655` | Secondary body & axis labels |
| `outline` | `#737686` | Muted metadata & timestamps |
| `outline-variant` | `#c3c6d7` | Hairline structural borders |
| `primary` | `#004ac6` | Primary actions, active navigation |
| `primary-container` | `#2563eb` | Primary AI Cobalt buttons & banners |
| `on-primary` | `#ffffff` | Text on primary fills |
| `primary-fixed` | `#dbe1ff` | Soft cobalt tint badges |
| `on-primary-fixed` | `#00174b` | High-contrast text on `primary-fixed` |
| `secondary` | `#006591` | Airflow telemetry & secondary accents |
| `secondary-container` | `#39b8fd` | Atmospheric cyan highlights |
| `secondary-fixed` | `#c9e6ff` | Soft cyan badge background |
| `on-secondary-fixed` | `#001e2f` | High-contrast text on `secondary-fixed` |
| `tertiary` | `#006242` | Clean air, verified safe, emissions saved |
| `tertiary-container` | `#007d55` | Golden ventilation window & safe banners |
| `tertiary-fixed` | `#6ffbbe` | Emerald highlight pill |
| `on-tertiary-fixed` | `#002113` | High-contrast text on `tertiary-fixed` |
| `error` | `#ba1a1a` | Unhealthy AQI, inversion spikes |
| `error-container` | `#ffdad6` | High-AQI alert pill background |
| `on-error-container` | `#93000a` | High-contrast text on `error-container` |

### Semantic AQI Health Matrix (WCAG 2.1 AA+ >= 4.5:1)
Every AQI tier couples its accent hue with a high-contrast text pair, explicit text label, and status icon (never color alone):
- **Good (AQI 0–50):** Background `#ECFDF5`, Accent `#10B981`, Text `#065F46`
- **Moderate (AQI 51–100):** Background `#FFFBEB`, Accent `#F59E0B`, Text `#78350F`
- **Unhealthy for Sensitive Groups (AQI 101–150):** Background `#FFF7ED`, Accent `#F97316`, Text `#7C2D12`
- **Unhealthy / Severe Smog (AQI 151–200):** Background `#FEF2F2`, Accent `#EF4444`, Text `#7F1D1D`
- **Hazardous / Inversion Critical (AQI 201+):** Background `#F5F3FF`, Accent `#8B5CF6`, Text `#4C1D95`

## Typography & `tabular-nums`
- **Headline & Metric Font:** `Plus Jakarta Sans` (weights 600, 700, 800)
- **Body & Telemetry Label Font:** `Inter` (weights 400, 500, 600, 700)
- **Tabular Numerals (`font-variant-numeric: tabular-nums`):** Mandatory on all AQI indices, PM2.5/PM10 concentrations (`µg/m³`), temperatures, percentages, CO₂ savings, and forecast deltas to prevent layout jitter.

| Scale | Font | Size / Line-Height | Weight | Tracking |
| :--- | :--- | :--- | :--- | :--- |
| `display-hero` | Plus Jakarta Sans | `48px / 56px` | 700 | `-0.03em` |
| `metric-display` | Plus Jakarta Sans | `56px / 60px` | 800 | `-0.04em` |
| `metric-display-mobile` | Plus Jakarta Sans | `40px / 44px` | 800 | `-0.03em` |
| `headline-lg` | Plus Jakarta Sans | `32px / 40px` | 700 | `-0.02em` |
| `headline-lg-mobile` | Plus Jakarta Sans | `26px / 34px` | 700 | `-0.015em` |
| `headline-md` | Plus Jakarta Sans | `22px / 28px` | 600 | `-0.01em` |
| `headline-sm` | Plus Jakarta Sans | `18px / 24px` | 600 | `-0.005em` |
| `body-lg` | Inter | `16px / 26px` | 400 | `-0.01em` |
| `body-md` | Inter | `14px / 22px` | 400 | `0` |
| `body-sm` | Inter | `12px / 18px` | 400 | `0` |
| `label-lg` | Inter | `14px / 20px` | 600 | `0.01em` |
| `label-md` | Inter | `12px / 16px` | 600 | `0.02em` |
| `label-sm` | Inter | `10px / 14px` | 700 | `0.04em` |

## Spacing & Layout Grid
- **Base Rhythm:** 4px / 8px modular scale:
  - `space-xs`: `0.25rem` (4px)
  - `space-sm`: `0.5rem` (8px)
  - `space-md`: `1rem` (16px)
  - `space-lg`: `1.5rem` (24px)
  - `space-xl`: `2rem` (32px)
  - `space-2xl`: `3rem` (48px)
- **Responsive Grid:**
  - **Desktop (`1024px+`):** Max-width `1280px` (`max-w-7xl`), 12-column fluid grid with `1.5rem` gutters and `2rem` outer margins.
  - **Tablet (`768px–1023px`):** 8-column layout with `1.5rem` gutters and `1.5rem` margins.
  - **Mobile (`< 768px`):** 4-column layout with `1rem` gutters and `1rem` margins; bottom navigation bar with `44x44px` minimum touch targets.
- **Radii:** `DEFAULT: 0.5rem`, `lg: 0.75rem`, `xl: 1rem`, `2xl: 1.5rem`, `full: 9999px`.
- **Elevation:** Atmospheric layering (`Level 0` canvas `#faf8ff`, `Level 1` pure white cards with hairline `#e2e8f0` / subtle shadow, `Level 3` glassmorphic sticky header/nav `backdrop-blur-xl`).
