import { memo } from 'react';
import type { ActiveTab } from '../../types/aetherguard';
import { BASE_ROUTINE_ACTIONS, type RoutineActionItem } from '../../utils/impactCalculator';

interface RoutineTimelineProps {
  completedRoutineIds: ReadonlySet<string>;
  onToggleRoutineAction: (id: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

const GOLDEN_STYLE = {
  card: 'bg-tertiary-container text-on-tertiary shadow-sm',
  sub: 'text-on-tertiary/90',
  activeBtn: 'bg-surface-container-lowest text-tertiary',
  idleBtn: 'bg-on-tertiary/15 text-on-tertiary',
};

const STANDARD_STYLE = {
  card: 'bg-surface-container-low text-on-surface',
  sub: 'text-on-surface-variant',
  activeBtn: 'bg-tertiary text-on-tertiary',
  idleBtn: 'bg-surface-container-highest text-on-surface',
};

function RoutineCard({
  action,
  checked,
  highlightBorder,
  onToggle,
}: {
  action: RoutineActionItem;
  checked: boolean;
  highlightBorder: boolean;
  onToggle: (id: string) => void;
}) {
  const theme = action.id === 'routine-window' ? GOLDEN_STYLE : STANDARD_STYLE;
  const btnStyle = checked ? theme.activeBtn : theme.idleBtn;

  return (
    <article
      className={`rounded-xl p-space-md flex flex-col gap-2 ${theme.card} ${highlightBorder ? 'border-l-4 border-error' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold">{action.label}</h3>
          <p className={`text-xs mt-1 tabular-nums ${theme.sub}`}>
            Saves {action.exposureSavedUgM3} µg/m³ PM2.5 · Avoids {action.emissionsAvoidedKg} kg
            CO₂e
          </p>
        </div>
        <button
          type="button"
          data-testid={`toggle-${action.id}`}
          aria-pressed={checked}
          onClick={() => onToggle(action.id)}
          className={`min-h-[44px] min-w-[44px] px-3 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0 transition-colors ${btnStyle}`}
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {checked ? 'check_circle' : 'radio_button_unchecked'}
          </span>
          <span>{checked ? 'Active' : 'Enable'}</span>
        </button>
      </div>
    </article>
  );
}

/**
 * Interactive daily smog defense routine checklist feeding the live impact simulator.
 */
export const RoutineTimeline = memo(function RoutineTimeline({
  completedRoutineIds,
  onToggleRoutineAction,
  onNavigateTab,
}: RoutineTimelineProps) {
  return (
    <section
      aria-label="Personalized Daily Environmental Routine"
      className="bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 flex flex-col gap-space-md shadow-sm"
      data-testid="routine-timeline"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
            schedule
          </span>
          <h2 className="font-display font-bold text-lg text-on-surface">Scheduled Smog Defense</h2>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-surface-container text-on-surface text-xs font-semibold">
          Interactive
        </span>
      </div>

      <div className="flex flex-col gap-space-sm">
        {BASE_ROUTINE_ACTIONS.map((action, idx) => (
          <RoutineCard
            key={action.id}
            action={action}
            checked={completedRoutineIds.has(action.id)}
            highlightBorder={idx === 0}
            onToggle={onToggleRoutineAction}
          />
        ))}
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={() => onNavigateTab('home-iaq-hub')}
          className="flex-1 min-h-[44px] px-3 rounded-xl bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors"
        >
          Open Home IAQ Hub
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('community-impact')}
          className="flex-1 min-h-[44px] px-3 rounded-xl bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors"
        >
          Clean Swaps Directory
        </button>
      </div>
    </section>
  );
});
