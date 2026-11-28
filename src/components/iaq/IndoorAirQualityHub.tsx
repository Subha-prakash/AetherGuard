import { memo, useCallback, useMemo, useState } from 'react';
import type { LiveAqiData } from '../../types/aetherguard';

interface IndoorAirQualityHubProps {
  aqiData: LiveAqiData | null;
}

type RoomId = 'living' | 'kitchen' | 'kids' | 'primary';

interface RoomHack {
  id: string;
  tier: 'TIER 1: FREE BEHAVIORAL' | 'TIER 2: LOW-COST DIY' | 'TIER 3: SMART AUTOMATION';
  costLabel: string;
  title: string;
  description: string;
  impact: string;
}

interface RoomConfig {
  id: RoomId;
  label: string;
  icon: string;
  indoorAqi: number;
  statusLabel: string;
  subtitle: string;
  hacks: RoomHack[];
}

const ROOMS: RoomConfig[] = [
  {
    id: 'living',
    label: 'Living Room',
    icon: 'weekend',
    indoorAqi: 22,
    statusLabel: 'Living Room Status: Good',
    subtitle: 'Low infiltration risk · Main living corridor',
    hacks: [
      {
        id: 'lv-1',
        tier: 'TIER 1: FREE BEHAVIORAL',
        costLabel: '$0 Cost',
        title: 'Seal Drafty Thresholds & Flue Damper',
        description:
          'Roll dense microfiber towels tightly along front patio door sills during inversion hours. Close the fireplace flue damper to block downdraft particulate settling.',
        impact: '-48% Infiltration · Halts particulate drift from garage entry',
      },
      {
        id: 'lv-2',
        tier: 'TIER 2: LOW-COST DIY',
        costLabel: '$55 Total',
        title: 'Build a 4-Filter Corsi-Rosenthal Box',
        description:
          'Four 20×20×2 MERV 13 furnace filters taped into a cube with a standard 20" box fan on top. Cleans 450 CFM comparable to commercial HEPA units.',
        impact: '94% PM2.5 Capture · Saves $480 vs commercial HEPA',
      },
      {
        id: 'lv-3',
        tier: 'TIER 3: SMART AUTOMATION',
        costLabel: '$12 Smart Plug',
        title: 'Automate Pre-Wake Purge Scheduling',
        description:
          'Schedule existing purifier via smart plug to spin up to Turbo at 05:00 AM—2 hours before morning movement.',
        impact: '0.82 kWh/day · Pre-scrubs overnight inversion seepage',
      },
    ],
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    icon: 'soup_kitchen',
    indoorAqi: 68,
    statusLabel: 'Kitchen Status: Moderate (68 AQI)',
    subtitle: 'Elevated PM2.5 & NO2 during gas burner & searing',
    hacks: [
      {
        id: 'kt-1',
        tier: 'TIER 1: FREE BEHAVIORAL',
        costLabel: '$0 Cost',
        title: 'Back-Burner Boiling & Lid Clamping',
        description:
          'Use back burners only—range hoods capture 70% more airborne volatile oils and NO2 from rear cooktops than front burners.',
        impact: '-54% ultrafine particle dispersion to dining areas',
      },
      {
        id: 'kt-2',
        tier: 'TIER 2: LOW-COST DIY',
        costLabel: '$18 Filter',
        title: 'Activated Carbon Range Hood Adapter',
        description:
          'Clip a cut-to-fit universal activated charcoal sheet behind your existing metal mesh hood screen to neutralize cooking VOCs.',
        impact: 'Captures acrolein & combustion odors before recirculation',
      },
      {
        id: 'kt-3',
        tier: 'TIER 3: SMART AUTOMATION',
        costLabel: 'Upgrade',
        title: 'Portable Induction Burner Swap',
        description:
          'Use a countertop single-burner induction unit for high-heat searing and boiling to eliminate indoor NO2 spikes completely.',
        impact: '-100% indoor gas NO2 emissions during meal prep',
      },
    ],
  },
  {
    id: 'kids',
    label: "Kid's Bedroom",
    icon: 'child_care',
    indoorAqi: 18,
    statusLabel: "Kid's Bedroom: Pristine (18 AQI)",
    subtitle: 'Asthma safeguard protocol enforced',
    hacks: [
      {
        id: 'kd-1',
        tier: 'TIER 1: FREE BEHAVIORAL',
        costLabel: '$0 Cost',
        title: 'Zero-Draft Door Seal & Micro-Zone Flow',
        description:
          'Keep bedroom door closed during inversion peaks and position a low-noise purifier 1.5m from the bed.',
        impact: 'Reduces nighttime coughing events by up to 86%',
      },
      {
        id: 'kd-2',
        tier: 'TIER 2: LOW-COST DIY',
        costLabel: '$14 Foam',
        title: 'Weatherstrip Window Perimeter',
        description:
          'Apply adhesive EPDM foam tape around older window sashes to stop cold winter smog seepage.',
        impact: '-38% overnight indoor PM2.5 drift',
      },
    ],
  },
  {
    id: 'primary',
    label: 'Primary Bedroom',
    icon: 'bed',
    indoorAqi: 30,
    statusLabel: 'Primary Bedroom: Good (30 AQI)',
    subtitle: 'Restful sleep optimization active',
    hacks: [
      {
        id: 'pr-1',
        tier: 'TIER 1: FREE BEHAVIORAL',
        costLabel: '$0 Cost',
        title: 'Pre-Sleep 15-Minute HEPA Boost',
        description:
          'Run purifier on high for 15 minutes before bedtime, then drop to whisper mode overnight.',
        impact: 'Maintains < 5 µg/m³ PM2.5 through 8 hours of sleep',
      },
      {
        id: 'pr-2',
        tier: 'TIER 2: LOW-COST DIY',
        costLabel: '$14 Shroud',
        title: 'Acoustic Shroud for Box Fan',
        description:
          'Line fan perimeter with corrugated cardboard baffles to drop noise from 48 dB to 36 dB while keeping full CFM.',
        impact: 'Whisper-quiet 36 dB operation all night',
      },
    ],
  },
];

export const IndoorAirQualityHub = memo(function IndoorAirQualityHub({
  aqiData,
}: IndoorAirQualityHubProps) {
  const [selectedRoom, setSelectedRoom] = useState<RoomId>('living');
  const [checkedHacks, setCheckedHacks] = useState<Record<string, boolean>>({
    'lv-1': true,
    'kd-1': true,
  });

  const outdoorAqi = aqiData?.aqi ?? 168;
  const indoorAvg = 25;
  const ratio = useMemo(() => (outdoorAqi / indoorAvg).toFixed(1), [outdoorAqi]);
  const currentRoom = useMemo(
    () => ROOMS.find((r) => r.id === selectedRoom) ?? ROOMS[0],
    [selectedRoom]
  );

  const toggleHack = useCallback((id: string) => {
    setCheckedHacks((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter" data-testid="indoor-iaq-hub">
      <div className="lg:col-span-5 flex flex-col gap-space-md">
        <section
          aria-labelledby="iaq-status-heading"
          className="p-space-md sm:p-space-lg rounded-2xl bg-surface-container border border-outline-variant/50 shadow-sm flex flex-col gap-space-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-primary text-[22px]"
                aria-hidden="true"
              >
                shield
              </span>
              <h1
                id="iaq-status-heading"
                className="font-display font-bold text-lg text-on-surface"
              >
                Home IAQ Sanctuary
              </h1>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary text-on-tertiary text-[11px] font-bold">
              <span
                className="w-1.5 h-1.5 rounded-full bg-on-tertiary-container"
                aria-hidden="true"
              />
              SEALED &amp; SAFE
            </span>
          </div>

          <div className="grid grid-cols-2 gap-space-sm">
            <div className="flex flex-col p-3 rounded-xl bg-surface-container-lowest">
              <span className="text-xs text-on-surface-variant font-semibold flex items-center gap-1">
                <span
                  className="material-symbols-outlined text-[15px] text-tertiary"
                  aria-hidden="true"
                >
                  home
                </span>
                Indoor Avg
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="font-display font-extrabold text-3xl text-tertiary tabular-nums">
                  {indoorAvg}
                </span>
                <span className="text-xs text-on-surface-variant">AQI</span>
              </div>
              <span className="text-xs text-tertiary font-medium">Clean Air Bubble</span>
            </div>

            <div className="flex flex-col p-3 rounded-xl bg-surface-container-lowest">
              <span className="text-xs text-on-surface-variant font-semibold flex items-center gap-1">
                <span
                  className="material-symbols-outlined text-[15px] text-error"
                  aria-hidden="true"
                >
                  cloud
                </span>
                Outdoor City
              </span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="font-display font-extrabold text-3xl text-error tabular-nums">
                  {outdoorAqi}
                </span>
                <span className="text-xs text-on-surface-variant">AQI</span>
              </div>
              <span className="text-xs text-error font-medium">
                {aqiData?.smogContext ?? 'Inversion Smog'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-tertiary-container text-on-tertiary">
            <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
              check_circle
            </span>
            <p className="text-xs leading-snug">
              <strong className="font-bold tabular-nums">Indoor is {ratio}x cleaner</strong> than
              outdoors right now. Maintain perimeter seal until the Golden Window.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="ventilation-scheduler-title"
          data-testid="ventilation-scheduler"
          className="p-space-md sm:p-space-lg rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-sm flex flex-col gap-space-md"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span
                className="material-symbols-outlined text-secondary text-[20px]"
                aria-hidden="true"
              >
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
                {aqiData?.goldenWindow ?? '14:00 – 15:30'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-secondary-fixed text-on-secondary-fixed px-3 py-1.5 rounded-full">
              <span
                className="material-symbols-outlined text-[16px] text-secondary"
                aria-hidden="true"
              >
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
      </div>

      <section
        aria-labelledby="room-diagnostics-title"
        className="lg:col-span-7 flex flex-col gap-space-md"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">
              tune
            </span>
            <h2
              id="room-diagnostics-title"
              className="font-display font-bold text-lg text-on-surface"
            >
              Room Diagnostics &amp; Budget-Tiered Hacks
            </h2>
          </div>
          <span className="text-xs text-tertiary font-bold">3 Tiers Active</span>
        </div>

        <div
          role="tablist"
          aria-label="Select Room Diagnostics"
          className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          {ROOMS.map((room) => {
            const isSelected = room.id === selectedRoom;
            return (
              <button
                key={room.id}
                type="button"
                role="tab"
                data-testid={`room-tab-${room.id}`}
                aria-selected={isSelected}
                onClick={() => setSelectedRoom(room.id)}
                className={`min-h-[44px] px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                  isSelected
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {room.icon}
                </span>
                <span>{room.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                    isSelected
                      ? 'bg-surface-container-lowest text-on-surface'
                      : 'bg-surface-container-lowest/70 text-on-surface-variant'
                  }`}
                >
                  {room.indoorAqi} AQI
                </span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          data-testid={`room-panel-${currentRoom.id}`}
          className="flex flex-col gap-space-sm"
        >
          <div className="p-space-md rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span
                className="material-symbols-outlined text-tertiary text-[26px]"
                aria-hidden="true"
              >
                energy_savings_leaf
              </span>
              <div>
                <h3 className="font-display font-bold text-base text-on-surface">
                  {currentRoom.statusLabel}
                </h3>
                <p className="text-xs text-on-surface-variant">{currentRoom.subtitle}</p>
              </div>
            </div>
            <span
              className="material-symbols-outlined text-tertiary text-[24px]"
              aria-hidden="true"
            >
              verified
            </span>
          </div>

          {currentRoom.hacks.map((hack) => {
            const isChecked = Boolean(checkedHacks[hack.id]);
            return (
              <article
                key={hack.id}
                className="p-space-md rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-sm flex flex-col gap-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold">
                    {hack.tier}
                  </span>
                  <span className="text-xs text-primary font-bold">{hack.costLabel}</span>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display font-bold text-base text-on-surface">
                      {hack.title}
                    </h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {hack.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid={`toggle-hack-${hack.id}`}
                    aria-pressed={isChecked}
                    aria-label={`Mark ${hack.title} as ${isChecked ? 'incomplete' : 'complete'}`}
                    onClick={() => toggleHack(hack.id)}
                    className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition-colors ${
                      isChecked
                        ? 'bg-tertiary text-on-tertiary'
                        : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {isChecked ? 'check_box' : 'check_box_outline_blank'}
                    </span>
                    <span className="hidden sm:inline">{isChecked ? 'Done' : 'Check'}</span>
                  </button>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-container text-xs text-on-surface font-medium">
                  <strong className="text-tertiary">Impact:</strong> {hack.impact}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
});
