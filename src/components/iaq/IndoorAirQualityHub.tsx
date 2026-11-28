import { memo, useCallback, useMemo, useState } from 'react';
import { IAQ_ROOMS, type RoomConfig, type RoomHack, type RoomId } from '../../constants/iaqRooms';
import type { LiveAqiData } from '../../types/aetherguard';
import { VentilationScheduler } from './VentilationScheduler';

interface IndoorAirQualityHubProps {
  aqiData: LiveAqiData | null;
}

function IaqSanctuaryCard({
  indoorAvg,
  outdoorAqi,
  smogContext,
  ratio,
}: {
  indoorAvg: number;
  outdoorAqi: number;
  smogContext: string;
  ratio: string;
}) {
  return (
    <section
      aria-labelledby="iaq-status-heading"
      className="p-space-md sm:p-space-lg rounded-2xl bg-surface-container border border-outline-variant/50 shadow-sm flex flex-col gap-space-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">
            shield
          </span>
          <h1 id="iaq-status-heading" className="font-display font-bold text-lg text-on-surface">
            Home IAQ Sanctuary
          </h1>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary text-on-tertiary text-[11px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-on-tertiary-container" aria-hidden="true" />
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
          <span className="font-display font-extrabold text-3xl text-tertiary tabular-nums mt-1">
            {indoorAvg} <span className="text-xs font-normal text-on-surface-variant">AQI</span>
          </span>
          <span className="text-xs text-tertiary font-medium">Clean Air Bubble</span>
        </div>
        <div className="flex flex-col p-3 rounded-xl bg-surface-container-lowest">
          <span className="text-xs text-on-surface-variant font-semibold flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-error" aria-hidden="true">
              cloud
            </span>
            Outdoor City
          </span>
          <span className="font-display font-extrabold text-3xl text-error tabular-nums mt-1">
            {outdoorAqi} <span className="text-xs font-normal text-on-surface-variant">AQI</span>
          </span>
          <span className="text-xs text-error font-medium">{smogContext}</span>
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
  );
}

function RoomHackCard({
  hack,
  checked,
  onToggle,
}: {
  hack: RoomHack;
  checked: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <article className="p-space-md rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-sm flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[11px] font-bold">
          {hack.tier}
        </span>
        <span className="text-xs text-primary font-bold">{hack.costLabel}</span>
      </div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base text-on-surface">{hack.title}</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed mt-1">{hack.description}</p>
        </div>
        <button
          type="button"
          data-testid={`toggle-hack-${hack.id}`}
          aria-pressed={checked}
          aria-label={`Mark ${hack.title} as ${checked ? 'incomplete' : 'complete'}`}
          onClick={() => onToggle(hack.id)}
          className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition-colors ${checked ? 'bg-tertiary text-on-tertiary' : 'bg-surface-container text-on-surface'}`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {checked ? 'check_box' : 'check_box_outline_blank'}
          </span>
          <span className="hidden sm:inline">{checked ? 'Done' : 'Check'}</span>
        </button>
      </div>
      <div className="p-2.5 rounded-lg bg-surface-container text-xs text-on-surface font-medium">
        <strong className="text-tertiary">Impact:</strong> {hack.impact}
      </div>
    </article>
  );
}

function RoomSelectorTabs({
  selectedRoom,
  onSelect,
}: {
  selectedRoom: RoomId;
  onSelect: (roomId: RoomId) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Select Room Diagnostics"
      className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
    >
      {IAQ_ROOMS.map((room) => (
        <button
          key={room.id}
          type="button"
          role="tab"
          data-testid={`room-tab-${room.id}`}
          aria-selected={room.id === selectedRoom}
          onClick={() => onSelect(room.id)}
          className={`min-h-[44px] px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-colors ${room.id === selectedRoom ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'}`}
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {room.icon}
          </span>
          <span>{room.label}</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-surface-container-lowest text-on-surface">
            {room.indoorAqi} AQI
          </span>
        </button>
      ))}
    </div>
  );
}

function RoomDiagnosticsPanel({
  currentRoom,
  checkedHacks,
  onToggleHack,
}: {
  currentRoom: RoomConfig;
  checkedHacks: Record<string, boolean>;
  onToggleHack: (id: string) => void;
}) {
  return (
    <div
      role="tabpanel"
      data-testid={`room-panel-${currentRoom.id}`}
      className="flex flex-col gap-space-sm"
    >
      <div className="p-space-md rounded-2xl bg-surface-container-lowest border border-outline-variant/50 shadow-sm flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-base text-on-surface">
            {currentRoom.statusLabel}
          </h3>
          <p className="text-xs text-on-surface-variant">{currentRoom.subtitle}</p>
        </div>
        <span className="material-symbols-outlined text-tertiary text-[24px]" aria-hidden="true">
          verified
        </span>
      </div>
      {currentRoom.hacks.map((hack) => (
        <RoomHackCard
          key={hack.id}
          hack={hack}
          checked={Boolean(checkedHacks[hack.id])}
          onToggle={onToggleHack}
        />
      ))}
    </div>
  );
}

/**
 * Indoor Air Quality & Home Hacks Hub displaying sanctuary differential,
 * ventilation window scheduler, and room-by-room diagnostic checklist.
 */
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
    () => IAQ_ROOMS.find((r) => r.id === selectedRoom) ?? IAQ_ROOMS[0],
    [selectedRoom]
  );
  const toggleHack = useCallback(
    (id: string) => setCheckedHacks((p) => ({ ...p, [id]: !p[id] })),
    []
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter" data-testid="indoor-iaq-hub">
      <div className="lg:col-span-5 flex flex-col gap-space-md">
        <IaqSanctuaryCard
          indoorAvg={indoorAvg}
          outdoorAqi={outdoorAqi}
          smogContext={aqiData?.smogContext ?? 'Inversion Smog'}
          ratio={ratio}
        />
        <VentilationScheduler goldenWindow={aqiData?.goldenWindow ?? '14:00 – 15:30'} />
      </div>

      <section
        aria-labelledby="room-diagnostics-title"
        className="lg:col-span-7 flex flex-col gap-space-md"
      >
        <div className="flex items-center justify-between">
          <h2
            id="room-diagnostics-title"
            className="font-display font-bold text-lg text-on-surface flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">
              tune
            </span>
            Room Diagnostics &amp; Budget-Tiered Hacks
          </h2>
          <span className="text-xs text-tertiary font-bold">3 Tiers Active</span>
        </div>
        <RoomSelectorTabs selectedRoom={selectedRoom} onSelect={setSelectedRoom} />
        <RoomDiagnosticsPanel
          currentRoom={currentRoom}
          checkedHacks={checkedHacks}
          onToggleHack={toggleHack}
        />
      </section>
    </div>
  );
});
