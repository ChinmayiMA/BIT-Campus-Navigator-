import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CAMPUS_INFO,
  LOCATION_MAP,
  computeRoute,
} from './data/campusData';
import {
  CameraPresetId,
  CampusViewport3D,
} from './components/CampusViewport3D';
import { DirectionsPanel } from './components/DirectionsPanel';
import { BuildingDirectory } from './components/BuildingDirectory';
import { CampusShowcase } from './components/CampusShowcase';

function readInitialRoute(): { from: string; to: string } {
  const hash = window.location.hash.slice(1);
  if (hash && hash.includes('-')) {
    const [a, b] = hash.split('-');
    if (LOCATION_MAP[a] && LOCATION_MAP[b]) {
      return { from: a, to: b };
    }
  }
  return { from: 'entry', to: 'cse' };
}

export default function App() {
  const initial = useMemo(() => readInitialRoute(), []);
  const [fromId, setFromId] = useState<string>(initial.from);
  const [toId, setToId] = useState<string>(initial.to);
  const [preferLift, setPreferLift] = useState<boolean>(false);
  const [focusedFloor, setFocusedFloor] = useState<number | null>(null);
  const [pickPhase, setPickPhase] = useState<'from' | 'to'>('from');
  const [selectedInfoId, setSelectedInfoId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('aerial');
  const [presetTrigger, setPresetTrigger] = useState<number>(0);

  const route = useMemo(
    () => computeRoute(fromId, toId, preferLift),
    [fromId, toId, preferLift]
  );

  // Sync URL hash for shareable route links
  useEffect(() => {
    try {
      window.history.replaceState(null, '', `#${fromId}-${toId}`);
    } catch {
      // Ignore restricted history contexts
    }
  }, [fromId, toId]);

  const handleSwap = useCallback(() => {
    setFromId(toId);
    setToId(fromId);
  }, [fromId, toId]);

  const handlePickPlace = useCallback(
    (id: string) => {
      setSelectedInfoId(id);
      if (pickPhase === 'from') {
        setFromId(id);
        setPickPhase('to');
      } else {
        setToId(id);
        setPickPhase('from');
      }
    },
    [pickPhase]
  );

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectPreset = (preset: CameraPresetId) => {
    setActivePreset(preset);
    setPresetTrigger((n) => n + 1);
  };

  const handleFocusFloorIn3D = (floor: number) => {
    setFocusedFloor(floor);
    setActivePreset('aerial');
    setPresetTrigger((n) => n + 1);
    scrollToSection('explorer');
  };

  const handleFocus3DRoute = () => {
    setFocusedFloor(null);
    setActivePreset('aerial');
    setPresetTrigger((n) => n + 1);
    scrollToSection('explorer');
  };

  const handleMatchAtriumView = () => {
    setFocusedFloor(null);
    setActivePreset('atrium');
    setPresetTrigger((n) => n + 1);
    scrollToSection('explorer');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#111827]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#explorer"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('explorer');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          {CAMPUS_INFO.shortName}
        </a>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#explorer"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('explorer');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            3D Explorer
          </a>
          <a
            href="#directions"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('directions');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Directions
          </a>
          <a
            href="#directory"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('directory');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Directory
          </a>
          <a
            href="#campus-life"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('campus-life');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Campus Life
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => scrollToSection('directions')}
            className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Plan Route
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero 3D Interactive Courtyard Explorer */}
        <CampusViewport3D
          route={route}
          focusedFloor={focusedFloor}
          onSelectFloor={setFocusedFloor}
          onPickLocationIn3D={handlePickPlace}
          activePreset={activePreset}
          presetTrigger={presetTrigger}
          onSelectPreset={handleSelectPreset}
          onOpenDirections={() => scrollToSection('directions')}
        />

        {/* Workspace Container: Directions + Floor-by-Floor Directory + Campus Showcase */}
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-10 space-y-10">
          <div className="grid gap-6 lg:grid-cols-[380px_1fr] items-start">
            <DirectionsPanel
              fromId={fromId}
              toId={toId}
              preferLift={preferLift}
              route={route}
              onChangeFrom={setFromId}
              onChangeTo={setToId}
              onToggleLift={setPreferLift}
              onSwap={handleSwap}
              onFocus3DRoute={handleFocus3DRoute}
            />

            <BuildingDirectory
              fromId={fromId}
              toId={toId}
              route={route}
              focusedFloor={focusedFloor}
              pickPhase={pickPhase}
              selectedInfoId={selectedInfoId}
              onPickPlace={handlePickPlace}
              onFocusFloorIn3D={handleFocusFloorIn3D}
            />
          </div>

          <CampusShowcase onMatchAtriumView={handleMatchAtriumView} />
        </div>
      </main>

      {/* Architectural Footer with Verification Disclaimer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="max-w-3xl text-xs text-slate-500 leading-relaxed">
            {CAMPUS_INFO.disclaimer}
          </div>
          <div className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            BIT Bengaluru · K.R. Road, V.V. Puram
          </div>
        </div>
      </footer>
    </div>
  );
}
