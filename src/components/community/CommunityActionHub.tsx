import { useMemo, useState } from 'react';

type DirectoryCategory = 'all' | 'shelters' | 'transit' | 'heating' | 'workshops';

interface DirectoryItem {
  id: string;
  category: Exclude<DirectoryCategory, 'all'>;
  title: string;
  subtitle: string;
  badge: string;
  distance: string;
  metricTitle: string;
  metricSub: string;
  tags: string[];
  actionLabel: string;
}

const DIRECTORY_ITEMS: DirectoryItem[] = [
  {
    id: 'dir-library',
    category: 'shelters',
    title: 'Central District Public Library',
    subtitle: 'Community Clean-Air Shelter · Open until 9:00 PM',
    badge: 'HEPA Oasis Verified',
    distance: '0.4 mi · Downtown',
    metricTitle: 'AQI 14 Inside',
    metricSub: 'vs 168 Ambient',
    tags: ['HEPA-Grade HVAC', 'Free N95 Masks', 'Full ADA Access'],
    actionLabel: 'Navigate',
  },
  {
    id: 'dir-transit',
    category: 'transit',
    title: 'Winter Electric Commute Line 8',
    subtitle: 'Shielded Transit Route · Maplewood Hub → Financial Core',
    badge: 'Zero-Emission Line',
    distance: 'Every 6 min',
    metricTitle: '-55% PM2.5',
    metricSub: 'vs Drive Alone',
    tags: ['Air-Curtained Stops', '4.2 kg CO₂ Saved/trip', 'Free on Inversion Days'],
    actionLabel: 'Timetable',
  },
  {
    id: 'dir-workshop',
    category: 'workshops',
    title: 'Corsi-Rosenthal Box Build Co-op',
    subtitle: 'Oakridge High Gym · Neighborhood Mutual Air Health',
    badge: 'Free DIY Assembly',
    distance: 'This Sat · 10:00 AM',
    metricTitle: '$0 Kit',
    metricSub: 'Sponsored',
    tags: ['Free for Low-Income Homes', '30-min Simple Build', 'Kid-Friendly'],
    actionLabel: 'RSVP Free',
  },
  {
    id: 'dir-heating',
    category: 'heating',
    title: 'Metro Clean Heat Pump Rebate Desk',
    subtitle: 'Municipal Electrification Advisory · Induction & Heat Pumps',
    badge: 'Zero-Combustion',
    distance: '0.8 mi · Civic Center',
    metricTitle: 'Up to $2,400',
    metricSub: 'Winter Rebate',
    tags: ['Induction Loaner Kits', 'Zero Indoor NO2', 'Renter Grants'],
    actionLabel: 'Check Eligibility',
  },
];

const CATEGORIES: { id: DirectoryCategory; label: string; icon: string }[] = [
  { id: 'all', label: 'All Verified', icon: 'all_inclusive' },
  { id: 'shelters', label: 'Clean-Air Shelters', icon: 'local_library' },
  { id: 'transit', label: 'Clean Transit', icon: 'electric_bolt' },
  { id: 'heating', label: 'Clean Heat Vendors', icon: 'heat_pump' },
  { id: 'workshops', label: 'DIY Workshops', icon: 'build' },
];

export function CommunityActionHub() {
  const [activeCategory, setActiveCategory] = useState<DirectoryCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pledged, setPledged] = useState(false);
  const [copiedBadge, setCopiedBadge] = useState(false);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return DIRECTORY_ITEMS.filter((item) => {
      const matchesCat = activeCategory === 'all' || item.category === activeCategory;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [activeCategory, searchQuery]);

  const handleShare = () => {
    setCopiedBadge(true);
    setTimeout(() => setCopiedBadge(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter" data-testid="community-action-hub">
      {/* Left 5 cols: Collective Impact Tracker + Vanguard Badge + Pledge */}
      <div className="lg:col-span-5 flex flex-col gap-space-md">
        <section
          data-testid="community-hero-banner"
          className="bg-gradient-to-br from-tertiary/10 via-surface-container-high to-surface-container rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 shadow-sm flex flex-col gap-space-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary text-on-tertiary text-xs font-bold">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                park
              </span>
              Collective Action
            </span>
            <span className="inline-flex items-center gap-1 text-on-surface-variant text-xs font-semibold tabular-nums">
              <span className="material-symbols-outlined text-[16px] text-tertiary" aria-hidden="true">
                group
              </span>
              3,420 Active Homes
            </span>
          </div>

          <div>
            <p className="text-xs font-semibold text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
                location_on
              </span>
              Maplewood &amp; Downtown District
            </p>
            <h1 className="font-display font-bold text-2xl text-on-surface tracking-tight mt-1">
              Neighborhood Smog Load Reduced by{' '}
              <span className="text-tertiary font-extrabold tabular-nums">-18.4%</span>
            </h1>
            <p className="text-xs text-on-surface-variant mt-1">
              Winter atmospheric inversion defense index across your micro-district.
            </p>
          </div>

          <div className="bg-surface-container-lowest/90 rounded-xl p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-on-surface font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-tertiary" aria-hidden="true">
                  target
                </span>
                Goal: -25% Peak January Smog
              </span>
              <span className="text-tertiary font-bold tabular-nums">73.6% Completed</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-surface-container-highest overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-tertiary to-secondary-container"
                style={{ width: '73.6%' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center p-2.5 rounded-xl bg-surface-container-lowest text-center">
              <span className="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">
                commute
              </span>
              <span className="font-display font-bold text-base text-on-surface tabular-nums">
                14,280
              </span>
              <span className="text-[10px] text-on-surface-variant">kg CO₂ Transit</span>
            </div>
            <div className="flex flex-col items-center p-2.5 rounded-xl bg-surface-container-lowest text-center">
              <span className="material-symbols-outlined text-tertiary text-[20px]" aria-hidden="true">
                heat_pump
              </span>
              <span className="font-display font-bold text-base text-tertiary tabular-nums">
                842
              </span>
              <span className="text-[10px] text-on-surface-variant">kg Smoke Avoided</span>
            </div>
            <div className="flex flex-col items-center p-2.5 rounded-xl bg-surface-container-lowest text-center">
              <span className="material-symbols-outlined text-secondary text-[20px]" aria-hidden="true">
                air_purifier
              </span>
              <span className="font-display font-bold text-base text-secondary tabular-nums">
                412
              </span>
              <span className="text-[10px] text-on-surface-variant">Safe Shelters</span>
            </div>
          </div>
        </section>

        {/* Personal Vanguard Badge */}
        <section
          data-testid="community-share-cards"
          className="bg-surface-container-lowest rounded-2xl p-space-md border border-outline-variant/50 shadow-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-tertiary/15 flex items-center justify-center text-tertiary shrink-0">
              <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                military_tech
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-tertiary">
                Personal Vanguard
              </span>
              <h2 className="font-display font-bold text-base text-on-surface">
                Top 8% Contributor
              </h2>
              <p className="text-xs text-on-surface-variant tabular-nums">
                Saved 68.4 kg emissions this month
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="share-badge-btn"
            onClick={handleShare}
            className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {copiedBadge ? 'done' : 'share'}
            </span>
            <span>{copiedBadge ? 'Copied' : 'Share'}</span>
          </button>
        </section>

        {/* Winter Inversion Mutual Pledge */}
        <section className="bg-surface-container-high rounded-2xl p-space-md flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-tertiary text-[22px]" aria-hidden="true">
                energy_savings_leaf
              </span>
              Winter Inversion Mutual Pledge
            </h2>
            <span className="text-xs text-tertiary font-bold tabular-nums">
              {pledged ? '1,895' : '1,894'} Pledged
            </span>
          </div>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Commit to zero wood-burning and switching two morning car trips to Electric Line 8 during
            temperature inversion advisories.
          </p>
          <button
            type="button"
            data-testid="pledge-toggle-btn"
            aria-pressed={pledged}
            onClick={() => setPledged((p) => !p)}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              pledged ? 'bg-tertiary-container text-on-tertiary' : 'bg-tertiary text-on-tertiary'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              handshake
            </span>
            <span>{pledged ? 'Pledge Active' : 'Join Community Pledge'}</span>
          </button>
        </section>
      </div>

      {/* Right 7 cols: Filterable Local Clean-Air Directory */}
      <section className="lg:col-span-7 flex flex-col gap-space-md" aria-label="Clean Swaps Directory">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-on-surface">
              Clean Swaps Directory
            </h2>
            <span className="text-xs text-primary font-semibold tabular-nums">
              {filteredItems.length} Verified Nearby
            </span>
          </div>
          <p className="text-xs text-on-surface-variant">
            Community-vetted clean-air shelters, non-polluting routes, and clean heating resources.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative">
          <label htmlFor="directory-search" className="visually-hidden">
            Search clean air shelters, transit, and workshops
          </label>
          <span
            className="material-symbols-outlined text-[20px] text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            id="directory-search"
            data-testid="directory-search-bar"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search shelters, heat pumps, bus lines, workshops..."
            className="w-full min-h-[44px] pl-10 pr-12 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-sm text-on-surface placeholder:text-on-surface-variant"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear directory search"
              className="min-h-[44px] min-w-[44px] absolute right-0 top-0 flex items-center justify-center text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Directory Categories"
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                data-testid={`filter-chip-${cat.id}`}
                aria-selected={isSelected}
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant/40'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {cat.icon}
                </span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Directory Cards */}
        <div className="flex flex-col gap-space-sm" data-testid="directory-card-list">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="bg-surface-container-lowest rounded-2xl p-space-md border border-outline-variant/50 shadow-sm flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary text-[11px] font-bold">
                  {item.badge}
                </span>
                <span className="text-xs text-on-surface-variant font-medium">{item.distance}</span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-base text-on-surface">{item.title}</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">{item.subtitle}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-bold text-tertiary tabular-nums block">
                    {item.metricTitle}
                  </span>
                  <span className="text-[11px] text-on-surface-variant">{item.metricSub}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-md bg-surface-container text-on-surface-variant text-[11px] font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
