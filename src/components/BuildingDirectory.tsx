import React, { useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  ComputedRoute,
  FLOORS,
  LOCATIONS,
  LOCATION_MAP,
  floorName,
} from '../data/campusData';

interface BuildingDirectoryProps {
  fromId: string;
  toId: string;
  route: ComputedRoute;
  focusedFloor: number | null;
  pickPhase: 'from' | 'to';
  selectedInfoId: string | null;
  onPickPlace: (id: string) => void;
  onFocusFloorIn3D: (floor: number) => void;
}

export const BuildingDirectory: React.FC<BuildingDirectoryProps> = ({
  fromId,
  toId,
  route,
  focusedFloor,
  pickPhase,
  selectedInfoId,
  onPickPlace,
  onFocusFloorIn3D,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | CategoryId>('all');

  const normalizedQuery = query.trim().toLowerCase();
  const selectedPlace = selectedInfoId ? LOCATION_MAP[selectedInfoId] : null;

  const filteredFloors = useMemo(() => {
    return [...FLOORS]
      .reverse()
      .map((fl) => {
        const items = LOCATIONS.filter(
          (loc) =>
            loc.floor === fl.floor &&
            (activeCategory === 'all' || loc.category === activeCategory) &&
            (loc.name + ' ' + loc.description).toLowerCase().includes(normalizedQuery)
        );
        return { fl, items };
      })
      .filter(({ items }) => {
        if (normalizedQuery || activeCategory !== 'all') {
          return items.length > 0;
        }
        return true;
      });
  }, [normalizedQuery, activeCategory]);

  return (
    <div id="directory" className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Building map · floor by floor
        </h2>
        <span className="text-xs font-medium text-slate-600">
          Next tap sets:{' '}
          <span
            className={
              pickPhase === 'from' ? 'text-[#1D4ED8] font-semibold' : 'text-[#E04F3E] font-semibold'
            }
          >
            {pickPhase === 'from' ? 'Start location' : 'Destination'}
          </span>
        </span>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search library, CSE, placement, seminar…"
          aria-label="Search campus places"
          className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
        />
      </div>

      {/* Category Filters */}
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter places by category">
        {(
          [
            ['all', 'All'],
            ...Object.entries(CATEGORIES),
          ] as Array<['all' | CategoryId, string]>
        ).map(([key, label]) => {
          const active = activeCategory === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveCategory(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Tap a place to set your start, tap another for your destination. Route floors highlight in
        coral. Click <span className="font-medium text-slate-700">Inspect 3D</span> on any floor to
        isolate it above.
      </p>

      {/* Selected Location Detail Info Box */}
      {selectedPlace && (
        <div className="mt-3 rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-slate-900">{selectedPlace.name}</div>
            <div className="text-xs text-slate-500">
              {floorName(selectedPlace.floor)} · {CATEGORIES[selectedPlace.category]} ·{' '}
              {selectedPlace.wing} wing
            </div>
            <p className="mt-1 text-xs text-slate-700">{selectedPlace.description}</p>
          </div>
          <button
            type="button"
            onClick={() => onFocusFloorIn3D(selectedPlace.floor)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Inspect 3D
          </button>
        </div>
      )}

      {/* Floor-by-Floor Stack (7 down to Ground) */}
      <div className="mt-4 space-y-2">
        {filteredFloors.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No places match. Try another word or filter.
          </p>
        ) : (
          filteredFloors.map(({ fl, items }) => {
            const onRoute =
              !route.sameLocation &&
              fl.floor >= route.loFloor &&
              fl.floor <= route.hiFloor;
            const isTopOfRoute =
              onRoute && fl.floor === route.hiFloor && route.hiFloor > route.loFloor;
            const isFocused = focusedFloor === fl.floor;

            return (
              <div
                key={fl.floor}
                className={`grid grid-cols-[68px_1fr] rounded-lg border transition-colors overflow-hidden ${
                  onRoute
                    ? 'bg-[#FFF5F3] border-[#E04F3E]/50'
                    : isFocused
                    ? 'bg-blue-50/60 border-[#1D4ED8]/50'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                {/* Floor Number Column */}
                <div
                  className={`flex flex-col items-center justify-center px-2 py-3 border-r ${
                    onRoute
                      ? 'border-[#E04F3E]/40 text-[#B91C1C]'
                      : 'border-slate-200 text-slate-800'
                  }`}
                >
                  <span className="text-lg font-bold font-mono-tabular leading-none">
                    {fl.shortLabel}
                  </span>
                  <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                    {fl.floor === 0 ? 'Ground' : 'Floor'}
                  </span>
                  {isTopOfRoute && (
                    <span className="mt-1 text-[10px] font-semibold text-[#E04F3E]">
                      {route.direction === 'up' ? 'Dest' : 'Top'}
                    </span>
                  )}
                </div>

                {/* Floor Locations & Note */}
                <div className="p-2.5 flex flex-col justify-center gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {items.map((loc) => {
                        const isStart = loc.id === fromId;
                        const isDest = loc.id === toId && !route.sameLocation;

                        return (
                          <button
                            key={loc.id}
                            type="button"
                            onClick={() => onPickPlace(loc.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              isStart
                                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                : isDest
                                ? 'bg-[#E04F3E] text-white border-[#E04F3E]'
                                : 'bg-white text-slate-800 border-slate-200 hover:border-[#1D4ED8]'
                            }`}
                          >
                            {isStart && (
                              <span className="text-[10px] font-semibold opacity-90">Start:</span>
                            )}
                            {isDest && (
                              <span className="text-[10px] font-semibold opacity-90">Dest:</span>
                            )}
                            <span>{loc.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => onFocusFloorIn3D(fl.floor)}
                      className="text-[11px] font-medium text-slate-500 hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Inspect 3D
                    </button>
                  </div>

                  {fl.note && !normalizedQuery && activeCategory === 'all' && (
                    <p className="text-[11px] text-slate-500">{fl.note}</p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
