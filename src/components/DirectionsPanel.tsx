import React, { useState } from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  Compass,
  ExternalLink,
  Footprints,
  Info,
  Link2,
  MapPin,
  MoveVertical,
  Navigation,
} from 'lucide-react';
import {
  CAMPUS_INFO,
  ComputedRoute,
  FLOORS,
  LOCATIONS,
  RouteStep,
  floorName,
} from '../data/campusData';

interface DirectionsPanelProps {
  fromId: string;
  toId: string;
  preferLift: boolean;
  route: ComputedRoute;
  onChangeFrom: (id: string) => void;
  onChangeTo: (id: string) => void;
  onToggleLift: (val: boolean) => void;
  onSwap: () => void;
  onFocus3DRoute: () => void;
}

const StepIcon: React.FC<{ type: RouteStep['iconType'] }> = ({ type }) => {
  switch (type) {
    case 'start':
      return <MapPin className="w-4 h-4 text-[#1D4ED8]" />;
    case 'walk':
      return <Footprints className="w-4 h-4 text-slate-700" />;
    case 'lift':
    case 'stairs':
      return <MoveVertical className="w-4 h-4 text-[#E04F3E]" />;
    case 'tip':
      return <Info className="w-4 h-4 text-amber-700" />;
    case 'arrive':
      return <CheckCircle2 className="w-4 h-4 text-emerald-700" />;
  }
};

export const DirectionsPanel: React.FC<DirectionsPanelProps> = ({
  fromId,
  toId,
  preferLift,
  route,
  onChangeFrom,
  onChangeTo,
  onToggleLift,
  onSwap,
  onFocus3DRoute,
}) => {
  const [copyStatus, setCopyStatus] = useState<string>('');

  const handleCopyShareLink = async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopyStatus('Link copied');
      } else {
        setCopyStatus('Copy the address bar link instead.');
      }
    } catch {
      setCopyStatus('Copy the address bar link instead.');
    }
    window.setTimeout(() => setCopyStatus(''), 3000);
  };

  return (
    <div id="directions" className="space-y-5">
      {/* Get Directions Card */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Get directions</h2>
          <span className="text-xs font-mono-tabular text-slate-500">
            {route.sameLocation ? 'Same spot' : `~${route.minutes} min walk`}
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="from-select"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              From
            </label>
            <select
              id="from-select"
              value={fromId}
              onChange={(e) => onChangeFrom(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
            >
              {FLOORS.map((fl) => (
                <optgroup key={fl.floor} label={floorName(fl.floor)}>
                  {LOCATIONS.filter((l) => l.floor === fl.floor).map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="to-select"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              To
            </label>
            <select
              id="to-select"
              value={toId}
              onChange={(e) => onChangeTo(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
            >
              {FLOORS.map((fl) => (
                <optgroup key={fl.floor} label={floorName(fl.floor)}>
                  {LOCATIONS.filter((l) => l.floor === fl.floor).map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-sm text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={preferLift}
              onChange={(e) => onToggleLift(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            <span>Prefer lift (step-free route)</span>
          </label>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onFocus3DRoute}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              View route in 3D
            </button>
            <button
              type="button"
              onClick={onSwap}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowUpDown className="w-4 h-4" />
              Swap
            </button>
          </div>
        </div>

        {/* Route Summary & Steps */}
        <div className="mt-5 pt-5 border-t border-slate-200">
          <div className="text-base font-bold text-emerald-700 font-mono-tabular">
            {route.summary}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">{route.meta}</div>

          <ol className="mt-4 space-y-3" aria-label="Step-by-step walking directions">
            {route.steps.map((step, idx) => (
              <li key={idx} className="relative flex items-start gap-3">
                {idx < route.steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute left-4 top-8 -bottom-3 w-px border-l border-dashed border-slate-300"
                  />
                )}
                <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 border border-slate-200">
                  <StepIcon type={step.iconType} />
                </span>
                <span className="pt-1 text-sm text-slate-800 leading-snug">
                  {step.text}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Open on a Real Map Card */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Open on a real map</h2>
        <p className="mt-1 text-xs text-slate-500">
          Lat <span className="font-mono-tabular">{CAMPUS_INFO.coordinates.lat}</span> · Lng{' '}
          <span className="font-mono-tabular">{CAMPUS_INFO.coordinates.lng}</span>
        </p>

        <div className="mt-3 flex flex-col gap-2">
          <a
            href={CAMPUS_INFO.mapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-[#1D4ED8] hover:bg-slate-100 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Navigation className="w-4 h-4" />
              Navigate to campus gate
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>

          <a
            href={CAMPUS_INFO.mapsSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-[#1D4ED8] hover:bg-slate-100 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              View campus on Google Maps
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200 flex items-center gap-3">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Link2 className="w-3.5 h-3.5" />
            Copy route link
          </button>
          {copyStatus && (
            <span className="text-xs font-medium text-emerald-700">{copyStatus}</span>
          )}
        </div>
      </div>
    </div>
  );
};
