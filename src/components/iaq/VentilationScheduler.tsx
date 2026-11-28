import { memo } from 'react';

interface VentilationSchedulerProps {
  goldenWindow: string;
}

/**
 * Displays the optimal cross-ventilation window and outdoor-vs-indoor AQI curve.
 */
export const VentilationScheduler = memo(function VentilationScheduler({
  goldenWindow,
}: VentilationSchedulerProps) {
  return (
    <section
      aria-labelledby="ventilation-scheduler-title"
      data-testid="ventilation-scheduler"
      className="p-space-md sm:p-space-lg rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-sm flex flex-col gap-space-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-secondary text-[20px]" aria-hidden="true">
            air
          </span>
          <h2
            id="ventilation-scheduler-title"
            className="font-display font-bold text-lg text-on-surface"
          >
            Ventilation Scheduler
          </h2>
        </div>
        <span className="text-xs text-primary font-semibold">Thermal Shift AI</span>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <span className="text-[11px] text-on-surface-variant uppercase tracking-wider block font-semibold">
            Target Air Exchange
          </span>
          <span className="font-display font-bold text-xl text-on-surface tabular-nums">
            {goldenWindow}
          </span>
        </div>
        <div className="flex items-center gap-1.5 bg-secondary-fixed text-on-secondary-fixed px-3 py-1.5 rounded-full">
          <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
            timer
          </span>
          <span className="text-xs font-bold">15-Min Flush Window</span>
        </div>
      </div>

      <div className="w-full aspect-[16/5] min-h-[96px]">
        <svg
          role="img"
          aria-label="Ventilation curve comparing outdoor AQI dip during afternoon against flat safe indoor AQI baseline"
          className="w-full h-full"
          fill="none"
          preserveAspectRatio="none"
          viewBox="0 0 320 90"
        >
          <rect fill="#39b8fd" fillOpacity="0.14" height="74" rx="4" width="60" x="160" y="6" />
          <line
            stroke="#006591"
            strokeDasharray="2 2"
            strokeWidth="1.5"
            x1="160"
            x2="160"
            y1="6"
            y2="80"
          />
          <line
            stroke="#006591"
            strokeDasharray="2 2"
            strokeWidth="1.5"
            x1="220"
            x2="220"
            y1="6"
            y2="80"
          />
          <path
            d="M 0,20 C 80,24 120,62 190,62 C 240,62 270,30 320,26"
            stroke="#ba1a1a"
            strokeLinecap="round"
            strokeWidth="2.5"
          />
          <line
            stroke="#006242"
            strokeDasharray="3 3"
            strokeWidth="2"
            x1="0"
            x2="320"
            y1="74"
            y2="74"
          />
          <circle cx="190" cy="62" fill="#006242" r="5" />
        </svg>
      </div>

      <div className="p-3 rounded-xl bg-surface-container flex items-start gap-2.5">
        <span
          className="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5"
          aria-hidden="true"
        >
          tips_and_updates
        </span>
        <div>
          <span className="text-xs font-bold text-on-surface block">
            Recommended 15-Minute Cross-Ventilation
          </span>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Open opposite windows during peak thermal lift to flush indoor CO₂ without letting
            particulate inversions settle.
          </p>
        </div>
      </div>
    </section>
  );
});
