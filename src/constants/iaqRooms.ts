export type RoomId = 'living' | 'kitchen' | 'kids' | 'primary';

export interface RoomHack {
  id: string;
  tier: 'TIER 1: FREE BEHAVIORAL' | 'TIER 2: LOW-COST DIY' | 'TIER 3: SMART AUTOMATION';
  costLabel: string;
  title: string;
  description: string;
  impact: string;
}

export interface RoomConfig {
  id: RoomId;
  label: string;
  icon: string;
  indoorAqi: number;
  statusLabel: string;
  subtitle: string;
  hacks: RoomHack[];
}

export const IAQ_ROOMS: RoomConfig[] = [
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
