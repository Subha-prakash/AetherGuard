import { memo, useMemo, useState } from 'react';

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
  },
];

const CATEGORIES: { id: DirectoryCategory; label: string; icon: string }[] = [
  { id: 'all', label: 'All Verified', icon: 'all_inclusive' },
  { id: 'shelters', label: 'Clean-Air Shelters', icon: 'local_library' },
  { id: 'transit', label: 'Clean Transit', icon: 'electric_bolt' },
  { id: 'heating', label: 'Clean Heat Vendors', icon: 'heat_pump' },
  { id: 'workshops', label: 'DIY Workshops', icon: 'build' },
];

function DirectoryItemCard({ item }: { item: DirectoryItem }) {
  return (
    <article className="bg-surface-container-lowest rounded-2xl p-space-md border border-outline-variant/50 shadow-sm flex flex-col gap-3">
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
  );
}

function DirectorySearchBar({
  searchQuery,
  onChange,
}: {
  searchQuery: string;
  onChange: (value: string) => void;
}) {
  return (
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
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search shelters, heat pumps, bus lines, workshops..."
        className="w-full min-h-[44px] pl-10 pr-12 rounded-xl bg-surface-container-lowest border border-outline-variant/60 text-sm text-on-surface placeholder:text-on-surface-variant"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear directory search"
          className="min-h-[44px] min-w-[44px] absolute right-0 top-0 flex items-center justify-center text-on-surface-variant hover:text-on-surface"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            close
          </span>
        </button>
      )}
    </div>
  );
}

function DirectoryCategoryTabs({
  activeCategory,
  onSelect,
}: {
  activeCategory: DirectoryCategory;
  onSelect: (category: DirectoryCategory) => void;
}) {
  return (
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
            onClick={() => onSelect(cat.id)}
            className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors ${isSelected ? 'bg-primary text-on-primary shadow-sm' : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant/40'}`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {cat.icon}
            </span>
            <span>{cat.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Searchable and category-filterable directory of verified local clean-air resources.
 */
export const CleanSwapsDirectory = memo(function CleanSwapsDirectory() {
  const [activeCategory, setActiveCategory] = useState<DirectoryCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  return (
    <section
      className="lg:col-span-7 flex flex-col gap-space-md"
      aria-label="Clean Swaps Directory"
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-xl text-on-surface">Clean Swaps Directory</h2>
          <span className="text-xs text-primary font-semibold tabular-nums">
            {filteredItems.length} Verified Nearby
          </span>
        </div>
        <p className="text-xs text-on-surface-variant">
          Community-vetted clean-air shelters, non-polluting routes, and clean heating resources.
        </p>
      </div>
      <DirectorySearchBar searchQuery={searchQuery} onChange={setSearchQuery} />
      <DirectoryCategoryTabs activeCategory={activeCategory} onSelect={setActiveCategory} />
      <div className="flex flex-col gap-space-sm" data-testid="directory-card-list">
        {filteredItems.map((item) => (
          <DirectoryItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
});
